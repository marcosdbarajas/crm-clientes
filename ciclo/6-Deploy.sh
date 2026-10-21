#!/usr/bin/env bash
# ==========================================================
#  ETAPA 6 · DEPLOY
# ==========================================================
#  Qué es:     Poner la versión publicada en producción.
#  Herramientas:
#    - Docker Compose (docker-compose.produccion.yml): producción en el puerto 8081
#    - Pruebas de humo con curl y vuelta atrás automática si fallan
#  Muestra:    La versión desplegada, las 4 pruebas de humo y el historial de despliegues.
#
#  Ejecutar en la terminal de VS Code:   ./ciclo/6-Deploy.sh
# ==========================================================
exec "$(dirname "$0")/../scripts/ciclo.sh" deploy
