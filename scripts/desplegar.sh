#!/usr/bin/env bash
# Etapa 6 - Deploy: despliega en PRODUCCIÓN (puerto 8081) una versión publicada en el registro.
#   ./scripts/desplegar.sh              -> despliega la última versión publicada
#   ./scripts/desplegar.sh 1.0.0-45     -> despliega esa versión (sirve también para volver atrás)
# Tras desplegar hace pruebas de humo; si fallan, vuelve automáticamente a la versión anterior.
set -euo pipefail
cd "$(dirname "$0")/.."

PROD="docker compose -f docker-compose.produccion.yml"
URL="http://localhost:8081"
HISTORIAL="releases/despliegues.log"
mkdir -p releases

docker compose up -d --wait registro > /dev/null 2>&1      # el registro y la red de monitoreo deben existir

VERSION="${1:-$(git tag --list 'v*' --sort=-creatordate | head -1 | sed 's/^v//')}"
if [ -z "$VERSION" ]; then echo "ERROR: no hay versiones publicadas. Ejecuta primero ./scripts/release.sh"; exit 1; fi
ACTUAL=$(docker inspect --format '{{.Config.Image}}' crm-produccion 2>/dev/null | sed 's/.*://' || true)

echo "=============================================="
echo " DESPLIEGUE A PRODUCCIÓN · versión $VERSION"
echo " Versión actual en producción: ${ACTUAL:-ninguna}"
echo "=============================================="

echo ""
echo ">> [1/4] Descargar la imagen publicada desde el registro"
docker pull -q "localhost:5000/crm-pymes:$VERSION" > /dev/null || { echo "ERROR: la versión $VERSION no está en el registro."; exit 1; }
echo "   localhost:5000/crm-pymes:$VERSION"

echo ""
echo ">> [2/4] Reemplazar el contenedor de producción y esperar a que esté sano"
VERSION="$VERSION" $PROD up -d --wait 2>&1 | grep -E "Started|Healthy|Running|Recreated" | sed 's/^ */   /' || true

echo ""
echo ">> [3/4] Pruebas de humo contra producción ($URL)"
fallo=0
humo() {  # descripción, código esperado, comando curl
  local desc="$1" esperado="$2"; shift 2
  local obtenido; obtenido=$(curl -s -o /dev/null -w '%{http_code}' "$@" || echo 000)
  if [ "$obtenido" = "$esperado" ]; then echo "   OK    $desc -> $obtenido"; else echo "   FALLA $desc -> $obtenido (esperado $esperado)"; fallo=1; fi
}
humo "La aplicación responde (/api/salud)"        200 "$URL/api/salud"
humo "Login del administrador"                     200 -d "usuario=admin&contrasena=marcos123" "$URL/api/login"
humo "Credenciales incorrectas son rechazadas"     401 -d "usuario=noexiste&contrasena=hola123" "$URL/api/login"
humo "Sin sesión no se pueden leer datos"          401 "$URL/api/clientes"

echo ""
echo ">> [4/4] Resultado"
if [ "$fallo" = 0 ]; then
  echo "$(date '+%Y-%m-%d %H:%M:%S') OK       $VERSION (antes: ${ACTUAL:-ninguna})" >> "$HISTORIAL"
  echo "   Producción quedó en la versión $VERSION · $URL"
else
  echo "$(date '+%Y-%m-%d %H:%M:%S') FALLIDO  $VERSION" >> "$HISTORIAL"
  if [ -n "$ACTUAL" ] && [ "$ACTUAL" != "$VERSION" ]; then
    echo "   Las pruebas de humo fallaron: volviendo a la versión $ACTUAL"
    VERSION="$ACTUAL" $PROD up -d --wait > /dev/null 2>&1
    echo "$(date '+%Y-%m-%d %H:%M:%S') ROLLBACK $ACTUAL" >> "$HISTORIAL"
  fi
  exit 1
fi
echo ""
echo "Historial de despliegues:"
tail -5 "$HISTORIAL" | sed 's/^/   /'
