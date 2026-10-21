#!/usr/bin/env bash
# ==========================================================
#  ETAPA 5 · RELEASE
# ==========================================================
#  Qué es:     Generar una versión publicable y trazable.
#  Herramientas:
#    - Maven (puerta de calidad: si una prueba falla, no hay versión)
#    - Docker + registro privado (localhost:5000): publica la imagen
#    - Git: etiqueta v<versión>; releases/: jar, huella SHA-256 y notas
#  Muestra:    La versión creada, su imagen publicada, la etiqueta Git y los archivos de la versión.
#
#  Ejecutar en la terminal de VS Code:   ./ciclo/5-Release.sh
# ==========================================================
exec "$(dirname "$0")/../scripts/ciclo.sh" release
