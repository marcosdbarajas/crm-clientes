#!/usr/bin/env bash
# Etapa 5 - Release: genera una versión publicable y trazable del CRM PyMEs.
#   1. Exige que el código esté guardado en Git (sin cambios pendientes).
#   2. Puerta de calidad: compila y corre las 121 pruebas + cobertura (mvn verify).
#   3. Construye la imagen Docker y la publica en el registro privado (localhost:5000).
#   4. Marca el commit con una etiqueta de Git (v<versión>-<compilación>).
#   5. Deja en releases/<versión>/ el jar, su huella SHA-256 y las notas de la versión.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/entorno.sh

titulo() { echo ""; echo ">> $1"; }

# Las evidencias que regenera la etapa de pruebas no cuentan como cambios de código
if [ -n "$(git status --porcelain -- . ':!evidencias')" ]; then
  echo "ERROR: hay cambios sin guardar en Git. Una versión solo se genera desde código confirmado (git commit)."
  git status --short -- . ':!evidencias'
  exit 1
fi

BASE=$(grep -m1 -oP '(?<=<version>)[^<]+' pom.xml)
COMPILACION=$(git rev-list --count HEAD)
VERSION="$BASE-$COMPILACION"
COMMIT=$(git rev-parse --short HEAD)
ETIQUETA="v$VERSION"
IMAGEN="localhost:5000/crm-pymes:$VERSION"
DESTINO="releases/$VERSION"

echo "=============================================="
echo " RELEASE CRM PyMEs $VERSION  (commit $COMMIT)"
echo "=============================================="

titulo "[1/5] Puerta de calidad: compilar, 121 pruebas y cobertura (mvn verify)"
if ! mvn -B -ntp -q clean verify > /tmp/release-mvn.log 2>&1; then
  grep -E "FAIL|ERROR" /tmp/release-mvn.log | head -15
  echo "ERROR: las pruebas fallaron; no se publica la versión."; exit 1
fi
PRUEBAS=$(cat target/surefire-reports/TEST-*.xml | grep -o 'testsuite [^>]*' | grep -o ' tests="[0-9]*"' | grep -o '[0-9]*' | paste -sd+ | bc)
FALLOS=$(cat target/surefire-reports/TEST-*.xml | grep -o 'testsuite [^>]*' | grep -o ' failures="[0-9]*"' | grep -o '[0-9]*' | paste -sd+ | bc)
COBERTURA=$(awk -F, 'NR>1{m+=$8; c+=$9} END{printf "%.1f", 100*c/(m+c)}' target/site/jacoco/jacoco.csv)
echo "   Pruebas: $PRUEBAS · fallos: $FALLOS · cobertura de líneas: $COBERTURA %"

titulo "[2/5] Empaquetar en una imagen Docker el mismo jar que pasó las pruebas"
docker compose up -d --wait registro > /dev/null 2>&1
docker build -q -f Dockerfile.release -t "$IMAGEN" . > /dev/null 2>&1
echo "   Imagen: $IMAGEN"

titulo "[3/5] Publicar la imagen en el registro privado"
docker push -q "$IMAGEN" > /dev/null
DIGEST=$(docker inspect --format '{{index .RepoDigests 0}}' "$IMAGEN" | cut -d@ -f2)
echo "   Publicada en localhost:5000 · huella $DIGEST"
echo "   Versiones en el registro: $(curl -s localhost:5000/v2/crm-pymes/tags/list)"

titulo "[4/5] Etiquetar el commit en Git"
ANTERIOR=$(git describe --tags --abbrev=0 --match 'v*' 2>/dev/null || true)
if git rev-parse -q --verify "refs/tags/$ETIQUETA" > /dev/null; then
  echo "   La etiqueta $ETIQUETA ya existía para este commit"
else
  git tag -a "$ETIQUETA" -m "Release $VERSION: $PRUEBAS pruebas, $FALLOS fallos, cobertura $COBERTURA %"
  echo "   Etiqueta creada: $ETIQUETA"
fi

titulo "[5/5] Artefactos y notas de la versión"
mkdir -p "$DESTINO"
cp "target/crm-pymes-$BASE.jar" "$DESTINO/"
( cd "$DESTINO" && sha256sum "crm-pymes-$BASE.jar" > SHA256SUMS )
{
  echo "# CRM PyMEs $VERSION"
  echo ""
  echo "- Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
  echo "- Commit: $COMMIT · etiqueta Git: $ETIQUETA"
  echo "- Imagen: $IMAGEN"
  echo "- Huella de la imagen: $DIGEST"
  echo "- Pruebas: $PRUEBAS ejecutadas, $FALLOS fallos · cobertura de líneas: $COBERTURA %"
  echo "- Jar: crm-pymes-$BASE.jar · SHA-256 $(cut -d' ' -f1 "$DESTINO/SHA256SUMS")"
  echo ""
  if [ -n "$ANTERIOR" ] && [ "$ANTERIOR" != "$ETIQUETA" ]; then
    echo "## Cambios desde $ANTERIOR"
    git log --format='- %s (%h)' "$ANTERIOR..HEAD"
  else
    echo "## Cambios (últimos 10 commits)"
    git log -10 --format='- %s (%h)'
  fi
} > "$DESTINO/NOTAS.md"
ls -1 "$DESTINO" | sed 's/^/   /'

echo ""
echo "Versión $VERSION lista para desplegar:  ./scripts/desplegar.sh $VERSION"
