#!/usr/bin/env bash
# ==========================================================
#  ETAPA 8 · MONITOR
# ==========================================================
#  Qué es:     Vigilar el sistema en producción y detectar problemas o ataques.
#  Herramientas:
#    - Prometheus: lee las métricas cada 5 s y dispara alertas
#    - Grafana: tablero en vivo (http://localhost:3000)
#    - Auditoría y panel de monitoreo del CRM
#  Muestra:    Un ataque simulado contra producción y las alertas de Prometheus activándose.
#
#  Ejecutar en la terminal de VS Code:   ./ciclo/8-Monitor.sh
# ==========================================================
exec "$(dirname "$0")/../scripts/ciclo.sh" monitor
