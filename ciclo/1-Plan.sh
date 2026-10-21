#!/usr/bin/env bash
# ==========================================================
#  ETAPA 1 · PLAN
# ==========================================================
#  Qué es:     Qué se va a construir y probar, y cómo se organiza el trabajo.
#  Herramientas:
#    - Trello: tablero con las 8 etapas del ciclo
#    - docs/plan-de-pruebas.md: objetivos, alcance y casos de prueba (SEG-01..., INV-01...)
#  Muestra:    El tablero, el índice del plan de pruebas y los casos de seguridad e inventario.
#
#  Ejecutar en la terminal de VS Code:   ./ciclo/1-Plan.sh
# ==========================================================
exec "$(dirname "$0")/../scripts/ciclo.sh" plan
