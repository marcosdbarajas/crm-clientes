#!/usr/bin/env bash
# Demostración para la exposición: se introduce un error a propósito y las pruebas lo detectan.
# Defecto simulado: un desarrollador "olvida" validar el correo duplicado en ClienteService.
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh
ARCHIVO=src/main/java/com/pymes/crm/servicio/ClienteService.java
mkdir -p evidencias

cp "$ARCHIVO" /tmp/ClienteService.java.respaldo
restaurar() { cp /tmp/ClienteService.java.respaldo "$ARCHIVO"; echo ""; echo ">> 3. Código restaurado: el defecto se corrigió."; }
trap restaurar EXIT

echo ">> 1. Introduciendo el defecto: se elimina la validación de correo duplicado..."
sed -i 's/if (repositorio.buscarPorEmail(cliente.email()).isPresent())/if (false)/' "$ARCHIVO"
diff /tmp/ClienteService.java.respaldo "$ARCHIVO" || true

echo ""
echo ">> 2. Ejecutando las pruebas con el defecto (deben FALLAR):"
mvn -B -ntp test 2>&1 | grep -v "^WARNING" | tee evidencias/log-falla-detectada.txt \
  | grep -E "<<< FAIL|Tests run: 42|AssertionFailed|BUILD" | head -15
