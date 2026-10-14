#!/usr/bin/env bash
# Inyección de defectos (verificación de la eficacia de las pruebas): se introduce un defecto a
# propósito, se comprueba que las pruebas lo detectan, se restaura el código y se verifica que
# vuelven a pasar.
#
# Uso: ./scripts/inyectar-defecto.sh [inventario|seguridad|correo]
#   inventario (por defecto): se quita el control de stock -> se podrían vender 8 con 6 en bodega
#   seguridad:                se quita la verificación de contraseña -> cualquiera podría entrar
#   correo:                   se quita la validación de correo duplicado
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh
DEFECTO="${1:-inventario}"
BASE=src/main/java/com/pymes/crm

case "$DEFECTO" in
  inventario)
    ARCHIVO=$BASE/servicio/InventarioService.java
    BUSCAR='if (cantidad > producto.stock())'
    DESCRIPCION="se elimina el control de stock (se podría vender más de lo que hay en bodega)" ;;
  seguridad)
    ARCHIVO=$BASE/seguridad/AuthService.java
    BUSCAR='if (encontrado.isEmpty() || !HashContrasena.verificar(contrasena, encontrado.get().hashContrasena()))'
    DESCRIPCION="se elimina la verificación de la contraseña (cualquiera podría entrar)" ;;
  correo)
    ARCHIVO=$BASE/servicio/ClienteService.java
    BUSCAR='if (repositorio.buscarPorEmail(cliente.email()).isPresent())'
    DESCRIPCION="se elimina la validación de correo duplicado" ;;
  *) echo "Defecto desconocido: $DEFECTO (use inventario, seguridad o correo)"; exit 1 ;;
esac
# En seguridad, el defecto deja pasar a cualquier usuario existente sin revisar su contraseña
REEMPLAZO='if (false)'
[ "$DEFECTO" = seguridad ] && REEMPLAZO='if (encontrado.isEmpty())'

RESPALDO=/tmp/inyectar-defecto-respaldo.java
LOG=evidencias/logs/defecto-$DEFECTO
mkdir -p evidencias/logs
cp "$ARCHIVO" "$RESPALDO"
# Pase lo que pase (incluso Ctrl+C), el código original se restaura al salir
trap 'cp "$RESPALDO" "$ARCHIVO"; rm -f "$RESPALDO"' EXIT

# Resumen legible del log de Maven: las primeras pruebas que fallan y el total
fallas() { grep -E "<<< FAIL|AssertionFailed" "$1" | grep -vE "Time elapsed: [0-9.]+ s <<< FAILURE! -- in|Suppressed|^[[:space:]]" | head -6; }
total() { grep -E "Tests run: [0-9]+, Failures: [0-9]+, Errors: [0-9]+, Skipped: [0-9]+$" "$1" | tail -1; grep -E "BUILD (SUCCESS|FAILURE)" "$1"; }

echo ">> 1. Se introduce el defecto: $DESCRIPCION"
python3 -c "import sys; p,b,r=sys.argv[1:]; s=open(p).read(); assert b in s, 'patron no encontrado'; open(p,'w').write(s.replace(b,r,1))" \
  "$ARCHIVO" "$BUSCAR" "$REEMPLAZO" || exit 1
diff "$RESPALDO" "$ARCHIVO" || true

echo ""
echo ">> 2. Se ejecutan las pruebas con el defecto (deben FALLAR)"
mvn -B -ntp test 2>&1 | grep -v "^WARNING" > "$LOG-detectada.txt"
fallas "$LOG-detectada.txt"
total "$LOG-detectada.txt"

echo ""
echo ">> 3. Se corrige el código y se vuelven a ejecutar las pruebas (deben PASAR)"
cp "$RESPALDO" "$ARCHIVO"
mvn -B -ntp test 2>&1 | grep -v "^WARNING" > "$LOG-corregida.txt"
total "$LOG-corregida.txt"
