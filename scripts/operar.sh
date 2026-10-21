#!/usr/bin/env bash
# Etapa 7 - Operate: tareas de operación del CRM PyMEs en producción.
#   ./scripts/operar.sh estado              estado de los servicios, salud, versión y uso de recursos
#   ./scripts/operar.sh logs [n]            últimas n líneas del registro de auditoría de producción
#   ./scripts/operar.sh respaldo            copia de seguridad de la auditoría de producción
#   ./scripts/operar.sh restaurar <archivo> restaura una copia de seguridad
#   ./scripts/operar.sh reiniciar           reinicia producción y comprueba que vuelve sana
set -euo pipefail
cd "$(dirname "$0")/.."
VOLUMEN="crm-produccion_registros"
mkdir -p respaldos

version() { docker inspect --format '{{.Config.Image}}' crm-produccion 2>/dev/null | sed 's/.*://' || echo "no desplegada"; }
imagen()  { docker inspect --format '{{.Config.Image}}' crm-produccion; }
salud()   { curl -s -m 3 "$1/api/salud" || echo "sin respuesta"; }

case "${1:-estado}" in
  estado)
    echo ">> Servicios"
    docker ps -a --filter name=crm- --format '   {{.Names}}|{{.Status}}|{{.Ports}}' | column -t -s '|'
    echo ""
    echo ">> Salud"
    echo "   Desarrollo (8080): $(salud http://localhost:8080)"
    echo "   Producción (8081): $(salud http://localhost:8081) · versión $(version)"
    echo "   Encendida hace:    $(curl -s -m 3 localhost:8081/metrics | grep '^crm_tiempo_activo_segundos' | awk '{print $2}') segundos"
    echo ""
    echo ">> Recursos (CPU y memoria)"
    docker stats --no-stream $(docker ps --filter name=crm- --format '{{.Names}}') --format '   {{.Name}}|CPU {{.CPUPerc}}|RAM {{.MemUsage}}' | column -t -s '|'
    echo ""
    echo ">> Últimos despliegues"
    tail -3 releases/despliegues.log 2>/dev/null | sed 's/^/   /' || echo "   (ninguno)"
    ;;
  logs)
    docker exec crm-produccion grep -v '"ruta":"/api/salud"' /datos/logs/auditoria.jsonl | tail -n "${2:-10}"   # sin los chequeos de salud
    ;;
  respaldo)
    ARCHIVO="auditoria-produccion-$(date '+%Y%m%d-%H%M%S').tar.gz"
    docker run --rm --user 0 --entrypoint sh -v "$VOLUMEN":/datos:ro -v "$PWD/respaldos":/respaldo "$(imagen)" \
      -c "tar czf /respaldo/$ARCHIVO -C /datos . && chown $(id -u):$(id -g) /respaldo/$ARCHIVO"
    echo ">> Respaldo creado: respaldos/$ARCHIVO ($(du -h "respaldos/$ARCHIVO" | cut -f1))"
    echo "   Eventos guardados: $(tar xzf "respaldos/$ARCHIVO" -O ./logs/auditoria.jsonl | wc -l)"
    ls -1t respaldos | head -5 | sed 's/^/   /'
    ;;
  restaurar)
    ARCHIVO="${2:?indica el archivo, por ejemplo: respaldos/auditoria-produccion-20261020-200000.tar.gz}"
    docker stop crm-produccion > /dev/null
    docker run --rm --user 0 --entrypoint sh -v "$VOLUMEN":/datos -v "$PWD/$(dirname "$ARCHIVO")":/respaldo:ro "$(imagen)" \
      -c "rm -rf /datos/logs && tar xzf /respaldo/$(basename "$ARCHIVO") -C /datos && chown -R crm:crm /datos"
    docker start crm-produccion > /dev/null
    echo ">> Restaurado $ARCHIVO; esperando a que producción esté sana..."
    for i in $(seq 30); do curl -fs -m 2 localhost:8081/api/salud > /dev/null && break; sleep 1; done
    echo "   Producción: $(salud http://localhost:8081)"
    ;;
  reiniciar)
    docker restart crm-produccion > /dev/null
    echo ">> Producción reiniciada; esperando a que esté sana..."
    for i in $(seq 30); do curl -fs -m 2 localhost:8081/api/salud > /dev/null && break; sleep 1; done
    echo "   Producción: $(salud http://localhost:8081) · versión $(version)"
    ;;
  *)
    sed -n '2,8p' "$0" | sed 's/^# //'; exit 1 ;;
esac
