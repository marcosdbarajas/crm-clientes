#!/usr/bin/env bash
# ==========================================================
#  ETAPA 3 · BUILD
# ==========================================================
#  Qué es:     Convertir el código en algo ejecutable.
#  Herramientas:
#    - Maven: compila y empaqueta el jar (pom.xml)
#    - Docker: construye la imagen de la aplicación (Dockerfile)
#  Muestra:    El jar generado y la imagen Docker crm-pymes:1.0.0.
#
#  Ejecutar en la terminal de VS Code:   ./ciclo/3-Build.sh
# ==========================================================
exec "$(dirname "$0")/../scripts/ciclo.sh" build
