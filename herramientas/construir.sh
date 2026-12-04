#!/bin/sh
# Compila src/ en assets/js/. three.js se empaqueta solo con lo que se usa
# y se carga aparte, cuando hace falta la escena 3D.
set -e
cd "$(dirname "$0")/.."
rm -rf assets/js/partes
npx esbuild src/inicio.js src/checkin.js src/staff.js src/estado.js src/portal.js src/marca.js \
  --bundle --splitting --format=esm --minify --target=es2022 \
  --outdir=assets/js --chunk-names=partes/[name]-[hash] --legal-comments=none
