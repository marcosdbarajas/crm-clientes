#!/usr/bin/env bash
# Ejecuta la colección de Postman con Newman contra el CRM real (en modo pruebas).
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh
PUERTO=8086
mkdir -p postman/reportes evidencias/logs

[ -f target/crm-pymes-1.0.0.jar ] || mvn -B -ntp -q package -DskipTests
CRM_MODO_PRUEBAS=1 java -jar target/crm-pymes-1.0.0.jar $PUERTO > /tmp/crm-postman.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT
for i in $(seq 1 30); do curl -sf "http://localhost:$PUERTO/api/salud" > /dev/null && break; sleep 0.5; done

cd postman
[ -d node_modules ] || npm ci --no-fund --no-audit
node generar-coleccion.js > /dev/null
npx newman run crm-pymes.postman_collection.json \
  --env-var "baseUrl=http://localhost:$PUERTO" \
  --reporters cli,htmlextra,junit \
  --reporter-htmlextra-export reportes/newman.html \
  --reporter-htmlextra-title "CRM PyMEs - Pruebas de API (Postman/Newman)" \
  --reporter-junit-export reportes/newman-junit.xml \
  --color off | tee ../evidencias/logs/log-postman.txt
