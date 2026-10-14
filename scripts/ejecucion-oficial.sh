#!/usr/bin/env bash
# Ejecución oficial de la etapa de Pruebas: genera TODA la evidencia de forma trazable
# (commit exacto, fecha, versiones y duración) y la presentación con esos resultados.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh

# La evidencia debe corresponder a código confirmado en Git (sin cambios locales)
if [ -n "$(git status --porcelain -- pom.xml src e2e/tests e2e/playwright.config.js postman/generar-coleccion.js scripts)" ]; then
  echo "Hay cambios sin confirmar en el código o en los scripts. Haga commit antes de la ejecución oficial."
  git status --short -- pom.xml src e2e postman scripts
  exit 1
fi

INICIO=$(date +%s)
export EJECUCION_COMMIT=$(git rev-parse --short HEAD)
export EJECUCION_FECHA=$(date '+%Y-%m-%d %H:%M:%S')
mkdir -p evidencias/logs

{
  echo "######################################################"
  echo "  EJECUCIÓN OFICIAL · commit $EJECUCION_COMMIT · $EJECUCION_FECHA"
  echo "######################################################"
  ./scripts/ejecutar-pruebas.sh
  echo ""
  echo ">> Inyección de defectos (verifica que las pruebas detectan errores)"
  ./scripts/inyectar-defecto.sh inventario
  echo ""
  ./scripts/inyectar-defecto.sh seguridad
  echo ""
  echo ">> Monitoreo: ataques simulados contra el CRM en Docker y alertas de Prometheus"
  if curl -sf localhost:9090/-/ready > /dev/null && curl -sf localhost:8080/api/salud > /dev/null; then
    ./scripts/simular-ataques.sh http://localhost:8080 > evidencias/logs/simulacion-ataques.txt
    echo "   Ataques simulados (evidencias/logs/simulacion-ataques.txt). Esperando la evaluación de Prometheus..."
    sleep 30
    curl -s localhost:9090/api/v1/alerts > evidencias/logs/prometheus-alertas.json
    python3 -c "import json; [print('   ALERTA', a['labels']['alertname'], a['state'].upper()) for a in json.load(open('evidencias/logs/prometheus-alertas.json'))['data']['alerts']]"
  else
    echo "   Docker no está encendido (docker compose up -d): se omite esta parte"
    rm -f evidencias/logs/prometheus-alertas.json
  fi
} 2>&1 | tee evidencias/logs/ejecucion-oficial.txt

export EJECUCION_DURACION=$(( $(date +%s) - INICIO ))
echo ""
echo ">> Generando capturas, informe y presentación con los resultados de esta ejecución"
node scripts/capturar-reportes.js > /dev/null
node scripts/generar-informe.js
./presentacion/generar-pdf.sh
echo ""
echo "Ejecución oficial terminada en ${EJECUCION_DURACION} s. Informe: evidencias/informe-ejecucion.md"
