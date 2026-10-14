#!/usr/bin/env bash
# Simula tráfico normal y ataques contra el CRM para verificar que el monitoreo los detecta.
# Uso: ./scripts/simular-ataques.sh [url]     (por defecto http://localhost:8080)
# Después, revise el panel "Monitoreo en tiempo real" (admin) o Grafana / Prometheus.
set -uo pipefail
BASE="${1:-http://localhost:8080}"
paso() { echo ""; echo ">> $1"; }
codigo() { curl -s -o /dev/null -w "%{http_code}" "$@"; }
token() { curl -s -d "usuario=$1&contrasena=$2" "$BASE/api/login" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p'; }

echo "Simulación contra $BASE · $(date '+%Y-%m-%d %H:%M:%S')"

paso "1. Tráfico normal: el vendedor entra, consulta y registra una venta válida"
TV=$(token vendedor marcos123)
echo "   login vendedor -> $( [ -n "$TV" ] && echo 200 || echo FALLÓ )"
for r in clientes productos resumen; do echo "   GET /api/$r -> $(codigo -H "Authorization: Bearer $TV" "$BASE/api/$r")"; done
echo "   venta de 1 mouse -> $(codigo -H "Authorization: Bearer $TV" -d "productoId=2&cantidad=1" "$BASE/api/ventas")"

paso "2. Ataque de fuerza bruta: 6 contraseñas al azar contra la cuenta del vendedor"
for i in 1 2 3 4 5 6; do echo "   intento $i -> $(codigo -d "usuario=vendedor&contrasena=clave$RANDOM" "$BASE/api/login")"; done

paso "3. Recorrido de rutas: intentar leer archivos del sistema"
echo "   GET /../../etc/passwd -> $(codigo --path-as-is "$BASE/../../etc/passwd")"
echo "   GET /%2e%2e/pom.xml -> $(codigo --path-as-is "$BASE/%2e%2e/pom.xml")"

paso "4. Acceso a datos sin sesión y con un token falsificado"
echo "   GET /api/clientes sin token -> $(codigo "$BASE/api/clientes")"
echo "   GET /api/ventas token falso -> $(codigo -H "Authorization: Bearer eyJhbGciOiJub25lIn0.falso" "$BASE/api/ventas")"

paso "5. Escalada de privilegios: el vendedor intenta eliminar un cliente y ver el monitoreo"
echo "   DELETE /api/clientes/1 -> $(codigo -X DELETE -H "Authorization: Bearer $TV" "$BASE/api/clientes/1")"
echo "   GET /api/monitoreo/eventos -> $(codigo -H "Authorization: Bearer $TV" "$BASE/api/monitoreo/eventos")"

paso "6. Manejo de datos: vender más de lo que hay en bodega"
echo "   vender 8 teclados (hay 6) -> $(codigo -H "Authorization: Bearer $TV" -d "productoId=1&cantidad=8" "$BASE/api/ventas")"

echo ""
echo "Listo. Esperado: 401 en los ataques de login (y 401 'cuenta bloqueada' en el 6.º),"
echo "400/404 en el recorrido de rutas, 401 sin token, 403 sin permiso y 409 en la venta sin stock."
