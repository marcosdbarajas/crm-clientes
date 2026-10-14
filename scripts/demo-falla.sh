#!/usr/bin/env bash
# Demostración para la exposición: se introduce un error a propósito, las pruebas lo detectan,
# se corrige y las pruebas vuelven a pasar.
# Defecto simulado: un desarrollador "olvida" validar el correo duplicado en ClienteService.
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh
ARCHIVO=src/main/java/com/pymes/crm/servicio/ClienteService.java
RESPALDO=/tmp/ClienteService.java.respaldo
mkdir -p evidencias/logs

cp "$ARCHIVO" "$RESPALDO"
# Pase lo que pase (incluso Ctrl+C), el código original se restaura al salir
trap 'cp "$RESPALDO" "$ARCHIVO"' EXIT

resumen() { grep -E "<<< FAIL|AssertionFailed|Tests run: 42|BUILD" | grep -v "Time elapsed: [0-9.]* s -- in" ; }

echo ">> 1. Se introduce el defecto: se elimina la validación de correo duplicado"
sed -i 's/if (repositorio.buscarPorEmail(cliente.email()).isPresent())/if (false)/' "$ARCHIVO"
diff "$RESPALDO" "$ARCHIVO" || true

echo ""
echo ">> 2. Se ejecutan las pruebas con el defecto (deben FALLAR)"
mvn -B -ntp test 2>&1 | grep -v "^WARNING" > evidencias/logs/log-falla-detectada.txt
resumen < evidencias/logs/log-falla-detectada.txt

echo ""
echo ">> 3. Se corrige el código y se vuelven a ejecutar las pruebas (deben PASAR)"
cp "$RESPALDO" "$ARCHIVO"
mvn -B -ntp test 2>&1 | grep -v "^WARNING" > evidencias/logs/log-falla-corregida.txt
resumen < evidencias/logs/log-falla-corregida.txt
