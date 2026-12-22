#!/usr/bin/env bash
# Simula un rato de ventas para ver a los agentes en acción: el stock baja, el Vigía lo detecta,
# le avisa al Asesor y el Asesor prepara un plan de compra (que tú apruebas en http://localhost:8094).
# Uso: ./scripts/simular-ventas.sh [segundos] [url]   (por defecto 150 s contra http://localhost:8080)
set -uo pipefail
DURACION="${1:-150}"
BASE="${2:-http://localhost:8080}"
token() { curl -s -d "usuario=$1&contrasena=$2" "$BASE/api/login" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p'; }

USUARIO=vendedor
TV=$(token vendedor marcos123)
if [ -z "$TV" ]; then
  # Si antes se corrió simular-ataques.sh, la cuenta del vendedor queda bloqueada 15 minutos
  echo "El vendedor no pudo entrar (¿cuenta bloqueada por simular-ataques.sh?). Se vende como admin."
  USUARIO=admin
  TV=$(token admin marcos123)
fi
if [ -z "$TV" ]; then
  echo "No se pudo iniciar sesión en $BASE. ¿Está encendido el CRM?"
  exit 1
fi

# Producto (id) y probabilidad: el teclado y el mouse se venden más que el monitor y la impresora
PESOS=(1 1 1 1 2 2 2 3 4)
echo "Simulando ventas durante $DURACION s contra $BASE · $(date '+%H:%M:%S')"
FIN=$((SECONDS + DURACION))
N=0
while [ $SECONDS -lt $FIN ]; do
  ID=${PESOS[$((RANDOM % ${#PESOS[@]}))]}
  CANT=$((RANDOM % 2 + 1))
  COD=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $TV" \
        -d "productoId=$ID&cantidad=$CANT" "$BASE/api/ventas")
  N=$((N + 1))
  case "$COD" in
    201) echo "   venta $N: producto $ID x$CANT -> 201 vendida" ;;
    409) echo "   venta $N: producto $ID x$CANT -> 409 sin stock (el Vigía ya debería haberlo detectado)" ;;
    401) TV=$(token $USUARIO marcos123); echo "   sesión renovada" ;;
    *)   echo "   venta $N: producto $ID x$CANT -> $COD" ;;
  esac
  sleep 4
done
echo "Listo. Revisa el Vigía (http://localhost:8093), el Asesor (http://localhost:8094) y Grafana (http://localhost:3000)."
