#!/usr/bin/env bash
# ==========================================================
#  ETAPA 4 · TEST
# ==========================================================
#  Qué es:     Comprobar automáticamente que el sistema hace lo que debe y no lo que no debe.
#  Herramientas:
#    - JUnit 5 + JaCoCo: 121 pruebas unitarias y de integración, 93.4 % de cobertura
#    - Postman + Newman: 21 peticiones y 42 validaciones contra la API
#    - Playwright: 17 pruebas en un navegador real
#  Muestra:    El resultado de cada herramienta: pruebas, fallos y cobertura.
#
#  Ejecutar en la terminal de VS Code:   ./ciclo/4-Test.sh
# ==========================================================
exec "$(dirname "$0")/../scripts/ciclo.sh" test
