#!/usr/bin/env bash
# Ciclo de vida DevOps del CRM PyMEs: ejecuta y muestra la evidencia de cada etapa.
#   ./scripts/ciclo.sh plan | code | build | test | release | deploy | operate | monitor | todo
# En VS Code: Terminal > Ejecutar tarea... > "Etapa N · ..."
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh

banner() { echo ""; echo "######################################################"; echo "#  ETAPA $1"; echo "#  $2"; echo "######################################################"; }

plan() {
  banner "1 · PLAN" "Qué se va a construir y probar, y cómo se organiza el trabajo"
  echo "Tablero de trabajo (8 etapas): https://trello.com/b/jA0Wg09k/mi-tablero-de-trello"
  echo "Plan de pruebas: docs/plan-de-pruebas.md"
  echo ""
  grep '^## ' docs/plan-de-pruebas.md | sed 's/^## /   /'
  echo ""
  echo "Casos de prueba planeados para los dos riesgos principales:"
  awk '/^## 4\./,/^## 6\./' docs/plan-de-pruebas.md | grep -E '^\| *(SEG|INV)' | cut -d'|' -f2,3 | tr -d '*' | sed 's/^ */   /'
}

code() {
  banner "2 · CODE" "El código fuente, versionado con Git"
  echo "Commits: $(git rev-list --count HEAD) · rama: $(git branch --show-current) · último: $(git log -1 --format='%h %s')"
  echo ""
  git log -6 --format='   %h %ad %s' --date=short
  echo ""
  echo "Líneas de código por parte:"
  printf '   %-34s %6s\n' "Aplicación Java (src/main)" "$(find src/main/java -name '*.java' | xargs cat | wc -l)"
  printf '   %-34s %6s\n' "Pruebas JUnit (src/test)" "$(find src/test/java -name '*.java' | xargs cat | wc -l)"
  printf '   %-34s %6s\n' "Pantalla web (HTML, CSS, JS)" "$(cat src/main/resources/public/*.html src/main/resources/public/*.css src/main/resources/public/*.js | wc -l)"
  printf '   %-34s %6s\n' "Pruebas Playwright (e2e/tests)" "$(cat e2e/tests/*.js | wc -l)"
  echo ""
  echo "Capas de la aplicación (src/main/java/com/pymes/crm):"
  for d in src/main/java/com/pymes/crm/*/; do printf '   %-14s %s\n' "$(basename "$d")" "$(ls "$d" | sed 's/.java//' | paste -sd' ')"; done
}

build() {
  banner "3 · BUILD" "Compilar y empaquetar: jar con Maven e imagen con Docker"
  mvn -B -ntp -q -DskipTests clean package 2>&1 | grep -v "^WARNING" || true
  echo "Jar:    $(ls -lh target/crm-pymes-*.jar | awk '{print $9, "(" $5 ")"}')"
  COMPOSE_BAKE=false docker compose build -q crm
  echo "Imagen: $(docker images crm-pymes:1.0.0 --format '{{.Repository}}:{{.Tag}} ({{.Size}}, creada {{.CreatedSince}})')"
}

test_() {
  banner "4 · TEST" "JUnit + JaCoCo, Postman/Newman y Playwright"
  ./scripts/ejecutar-pruebas.sh
}

release() {
  banner "5 · RELEASE" "Versión trazable: pruebas, imagen publicada, etiqueta Git y notas"
  ./scripts/release.sh
}

deploy() {
  banner "6 · DEPLOY" "Desplegar la versión publicada en producción (puerto 8081)"
  ./scripts/desplegar.sh
}

operate() {
  banner "7 · OPERATE" "Operación: estado, recursos y copia de seguridad"
  ./scripts/operar.sh estado
  echo ""
  ./scripts/operar.sh respaldo
}

monitor() {
  banner "8 · MONITOR" "Simular ataques contra producción y ver las alertas de Prometheus"
  ./scripts/simular-ataques.sh http://localhost:8081
  echo ""
  echo ">> Esperando a que Prometheus dispare las alertas (hasta 90 s)..."
  for i in $(seq 18); do
    activas=$(curl -s localhost:9090/api/v1/alerts | grep -o '"state":"firing"' | wc -l || true)
    [ "$activas" -ge 2 ] && break
    sleep 5
  done
  curl -s localhost:9090/api/v1/alerts | python3 -c '
import json, sys
for a in json.load(sys.stdin)["data"]["alerts"]:
    print("   {:<24} {:<8} {}".format(a["labels"]["alertname"], a["state"].upper(), a["labels"].get("job", "")))'
  echo ""
  echo "Ver en vivo: Grafana http://localhost:3000 · Alertas http://localhost:9090/alerts · Panel http://localhost:8081"
}

case "${1:-}" in
  plan) plan ;; code) code ;; build) build ;; test) test_ ;;
  release) release ;; deploy) deploy ;; operate) operate ;; monitor) monitor ;;
  todo) plan; code; build; test_; release; deploy; operate; monitor ;;
  *) sed -n '2,4p' "$0" | sed 's/^# //'; exit 1 ;;
esac
