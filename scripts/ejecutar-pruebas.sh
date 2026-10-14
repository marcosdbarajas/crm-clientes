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
echo ">> [1/3] Pruebas unitarias y de integración (JUnit 5 + JaCoCo)"
mvn -B -ntp clean verify 2>&1 | grep -v "^WARNING" | tee evidencias/logs/log-junit.txt | grep -E "Tests run:|BUILD|ERROR" || true

echo ""
echo ">> [2/3] Reporte HTML de pruebas (Surefire)"
mvn -B -ntp -q surefire-report:report-only 2>&1 | grep -v "^WARNING" || true
awk -F, 'NR>1{m+=$8; c+=$9} END{printf "   Cobertura de líneas: %.1f%%\n", 100*c/(m+c)}' target/site/jacoco/jacoco.csv | tee evidencias/logs/cobertura.txt

echo ""
echo ">> [3/3] Pruebas end-to-end en el navegador (Playwright)"
cd e2e
[ -d node_modules ] || npm ci --no-fund --no-audit
npx playwright test 2>&1 | tee ../evidencias/logs/log-e2e.txt | tail -14
cd ..

echo ""
echo "Reportes generados:"
echo "  - JUnit (HTML):      target/reports/surefire.html"
echo "  - Cobertura JaCoCo:  target/site/jacoco/index.html"
echo "  - Playwright (HTML): e2e/reportes/playwright/index.html"
echo "  - Capturas E2E:      evidencias/e2e/"
echo "  - Videos E2E:        e2e/reportes/artefactos/"
