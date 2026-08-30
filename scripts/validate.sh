#!/bin/sh
set -eu

# Resuelve la raíz del repositorio desde la ubicación del script.
project_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$project_root"

# Comprueba la sintaxis de cada script propio del frontend.
for script in docs/assets/js/*.js tests/*.js; do
  node --check "$script"
done

# Evita dependencias de red accidentales en recursos ejecutables.
if grep -R -n -E '(src|href)="https?://' docs/index.html docs/assets/css docs/assets/js \
  | grep -v -E 'github.com/HormiDev(/QR_tool|\.png)'; then
  echo "ERROR · Se encontró un recurso remoto en el frontend." >&2
  exit 1
fi

# Confirma los archivos imprescindibles para los tres modos de uso.
for required in \
  docs/index.html docs/.nojekyll Dockerfile nginx.conf Makefile \
  docs/assets/vendor/bwip-js-4.11.2.js \
  docs/assets/vendor/zxing-wasm-reader-3.1.3.js \
  docs/assets/vendor/zxing-reader-3.1.3.wasm \
  docs/assets/vendor/zxing-reader-3.1.3-base64.js; do
  test -f "$required"
done

# Verifica que el binario oficial del lector no haya cambiado.
wasm_hash=$(sha256sum docs/assets/vendor/zxing-reader-3.1.3.wasm | cut -d ' ' -f 1)
test "$wasm_hash" = "2ebda08a93eea3efcd8399cda6b276e6a0b1de4fec60b4d8988a047de4c6d1ba"

node tests/node-tests.js
echo "PASS · validación estática completada"
