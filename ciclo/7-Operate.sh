#!/usr/bin/env bash
# ==========================================================
#  ETAPA 7 · OPERATE
# ==========================================================
#  Qué es:     Mantener el sistema funcionando en el día a día.
#  Herramientas:
#    - Docker: estado, salud (healthcheck) y uso de CPU y RAM
#    - Copias de seguridad de la auditoría (scripts/operar.sh)
#  Muestra:    El estado de todos los servicios, sus recursos y una copia de seguridad nueva.
#
#  Ejecutar en la terminal de VS Code:   ./ciclo/7-Operate.sh
# ==========================================================
exec "$(dirname "$0")/../scripts/ciclo.sh" operate
