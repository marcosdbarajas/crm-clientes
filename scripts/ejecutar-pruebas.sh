#!/usr/bin/env bash
# Ejecuta TODA la etapa de pruebas y guarda la evidencia en evidencias/
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh
mkdir -p evidencias/logs

echo "=============================================="
echo " CRM PyMEs - Etapa 4: Pruebas"
echo " $(date '+%Y-%m-%d %H:%M:%S')"
echo "=============================================="

echo ""
echo ">> [1/4] Pruebas unitarias y de integración (JUnit 5 + JaCoCo)"
mvn -B -ntp clean verify 2>&1 | grep -v "^WARNING" | tee evidencias/logs/log-junit.txt \
  | grep -E "Tests run: [0-9]+, Failures: [0-9]+, Errors: [0-9]+, Skipped: [0-9]+$|BUILD|ERROR" || true
awk -F, 'NR>1{m+=$8; c+=$9} END{printf "   Cobertura de líneas: %.1f%%\n", 100*c/(m+c)}' target/site/jacoco/jacoco.csv \
  | tee evidencias/logs/cobertura.txt

echo ""
echo ">> [2/4] Reporte HTML de pruebas (Surefire)"
mvn -B -ntp -q surefire-report:report-only 2>&1 | grep -v "^WARNING" || true
echo "   target/reports/surefire.html"

echo ""
echo ">> [3/4] Pruebas de API con Postman + Newman"
./scripts/ejecutar-postman.sh > /dev/null
grep -E "requests|assertions" evidencias/logs/log-postman.txt | sed 's/[│├┤─┬┴┼┌┐└┘]//g' \
  | awk '{printf "   %s: %s ejecutadas, %s fallidas\n", ($1 == "requests" ? "Peticiones" : "Validaciones"), $2, $3}'

echo ""
echo ">> [4/4] Pruebas end-to-end en el navegador (Playwright)"
cd e2e
[ -d node_modules ] || npm ci --no-fund --no-audit
npx playwright test 2>&1 | tee ../evidencias/logs/log-e2e.txt | grep -E "passed|failed|flaky"
cd ..

echo ""
echo "Reportes generados:"
echo "  - JUnit (HTML):      target/reports/surefire.html"
echo "  - Cobertura JaCoCo:  target/site/jacoco/index.html"
echo "  - Postman/Newman:    postman/reportes/newman.html"
echo "  - Playwright (HTML): e2e/reportes/playwright/index.html"
echo "  - Pantallas E2E:     evidencias/e2e/"
echo "  - Videos E2E:        e2e/reportes/artefactos/"
