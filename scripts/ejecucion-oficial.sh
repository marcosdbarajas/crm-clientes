#!/usr/bin/env bash
# Ejecución oficial de la etapa de Pruebas: genera TODA la evidencia de forma trazable
# (commit exacto, fecha, versiones y duración) y la presentación con esos resultados.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh

# La evidencia debe corresponder a código confirmado en Git (sin cambios locales)
if [ -n "$(git status --porcelain -- pom.xml src e2e/tests e2e/playwright.config.js postman/generar-coleccion.js scripts)" ]; then
  echo "Hay cambios sin confirmar en el código o en los scripts. Haga commit antes de la ejecución oficial."
  git status --short -- pom.xml src e2e postman scripts
  exit 1
fi

INICIO=$(date +%s)
export EJECUCION_COMMIT=$(git rev-parse --short HEAD)
export EJECUCION_FECHA=$(date '+%Y-%m-%d %H:%M:%S')
mkdir -p evidencias/logs

{
  echo "######################################################"
  echo "  EJECUCIÓN OFICIAL · commit $EJECUCION_COMMIT · $EJECUCION_FECHA"
  echo "######################################################"
  ./scripts/ejecutar-pruebas.sh
  echo ""
  echo ">> Inyección de defectos (verifica que las pruebas detectan errores)"
  ./scripts/inyectar-defecto.sh inventario
  echo ""
  ./scripts/inyectar-defecto.sh seguridad
} 2>&1 | tee evidencias/logs/ejecucion-oficial.txt

export EJECUCION_DURACION=$(( $(date +%s) - INICIO ))
echo ""
echo ">> Generando capturas, informe y presentación con los resultados de esta ejecución"
node scripts/capturar-reportes.js > /dev/null
node scripts/generar-informe.js
./presentacion/generar-pdf.sh
echo ""
echo "Ejecución oficial terminada en ${EJECUCION_DURACION} s. Informe: evidencias/informe-ejecucion.md"
