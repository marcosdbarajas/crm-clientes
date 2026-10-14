#!/usr/bin/env bash
# Genera la presentación en .pptx (fuentes de Windows) y en .pdf (fuentes DejaVu incluidas).
# Requiere LibreOffice portátil en ~/.local/opt/libreoffice (sin sudo).
set -euo pipefail
cd "$(dirname "$0")"
source ../scripts/entorno.sh
node generar.js
PARA_PDF=1 node generar.js > /dev/null
rm -f Etapa4-Pruebas-CRM-PyMEs.pdf
"$HOME/.local/opt/libreoffice/AppRun" --headless --convert-to pdf --outdir "$PWD" /tmp/Etapa4-Pruebas-CRM-PyMEs.pptx > /dev/null 2>&1
rm -f /tmp/Etapa4-Pruebas-CRM-PyMEs.pptx
echo "PDF generado: $PWD/Etapa4-Pruebas-CRM-PyMEs.pdf"
