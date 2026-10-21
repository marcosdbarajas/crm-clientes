#!/usr/bin/env bash
# Ejecuta los comandos reales de la etapa Operate y guarda su salida como evidencia (guia/operate/salidas/).
set -uo pipefail
cd "$(dirname "$0")/../.."
S=guia/operate/salidas
rm -rf "$S" && mkdir -p "$S"
corre() {  # archivo, comando...
  local f="$S/$1"; shift
  { echo "\$ $*"; bash -c "$*" 2>&1; echo ""; } >> "$f"
}

corre 1-instalacion.txt "docker --version"
corre 1-instalacion.txt "docker compose version"
corre 1-instalacion.txt "zgrep -h Commandline /var/log/apt/history.log* | grep docker"
corre 1-instalacion.txt "groups"

corre 2-configuracion.txt "grep -v '^#' docker-compose.produccion.yml | sed '/^$/d'"

corre 3-estado.txt "./scripts/operar.sh estado"

corre 4-salud.txt "docker inspect -f '{{.HostConfig.RestartPolicy.Name}}' crm-produccion"
corre 4-salud.txt "docker inspect -f '{{json .State.Health.Status}}' crm-produccion"
corre 4-salud.txt "docker inspect -f '{{range .State.Health.Log}}{{.Start.Format \"15:04:05\"}} código {{.ExitCode}}  {{.Output}}{{println}}{{end}}' crm-produccion | tail -4"

echo "\$ docker inspect -f 'estado={{.State.Status}} salud={{.State.Health.Status}} reinicios={{.RestartCount}}' crm-produccion" >> "$S/5-caida.txt"
docker inspect -f 'estado={{.State.Status}} salud={{.State.Health.Status}} reinicios={{.RestartCount}}' crm-produccion >> "$S/5-caida.txt"
echo "" >> "$S/5-caida.txt"
echo "\$ docker exec crm-produccion kill 1        # simular que la aplicación se cae" >> "$S/5-caida.txt"
antes=$(docker inspect -f '{{.RestartCount}}' crm-produccion)
docker exec crm-produccion kill 1
for i in $(seq 30); do
  linea=$(docker inspect -f 'estado={{.State.Status}} salud={{.State.Health.Status}} reinicios={{.RestartCount}}' crm-produccion)
  echo "$(date '+%H:%M:%S')  $linea" >> "$S/5-caida.txt"
  [ "$(docker inspect -f '{{.RestartCount}}' crm-produccion)" -gt "$antes" ] && [ "$(docker inspect -f '{{.State.Health.Status}}' crm-produccion)" = healthy ] && break
  sleep 2
done
echo "" >> "$S/5-caida.txt"
corre 5-caida.txt "curl -s localhost:8081/api/salud"

corre 6-respaldo.txt "./scripts/operar.sh respaldo"
ULTIMO=$(ls -1t respaldos/*.tar.gz | head -1)
corre 6-respaldo.txt "./scripts/operar.sh restaurar $ULTIMO"

corre 7-logs.txt "./scripts/operar.sh logs 4"
corre 7-logs.txt "docker logs --tail 4 crm-produccion"
corre 7-logs.txt "docker volume ls --filter name=crm-produccion"

corre 8-despliegue.txt "./scripts/operar.sh reiniciar"
corre 8-despliegue.txt "tail -4 releases/despliegues.log"
echo "listo: $(ls $S | wc -l) archivos"
