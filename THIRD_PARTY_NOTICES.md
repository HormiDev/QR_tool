# Dependencias y avisos de terceros

[← Volver al README](README.md)

HormiDev QR Tool no utiliza CDN para sus funciones. Las distribuciones, binarios y licencias se guardan en `docs/assets/vendor/` para que un clon del repositorio sea autosuficiente.

## qrcode-generator 2.0.4

- Proyecto: <https://github.com/kazuhikoarase/qrcode-generator>
- Uso: creación de la matriz del QR artístico.
- Licencia: MIT.
- SHA-256: `79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c`.
- Licencia local: [`LICENSE-qrcode-generator.txt`](docs/assets/vendor/LICENSE-qrcode-generator.txt).

## bwip-js 4.11.2 y BWIPP

- Proyecto: <https://github.com/metafloor/bwip-js>.
- Distribución: `dist/bwip-js-min.js` del paquete npm `bwip-js@4.11.2`.
- Uso: generación Canvas de las 16 simbologías estándar adicionales y de QR GS1.
- Licencias: MIT para bwip-js y MIT para Barcode Writer in Pure PostScript.
- SHA-256: `c5087ee23256b991be1a14f67e5d92c4d37fe148b54830f57c8a096a2e1f4196`.
- Licencias locales: [`LICENSE-bwip-js.txt`](docs/assets/vendor/LICENSE-bwip-js.txt) y [`LICENSE-bwipp.txt`](docs/assets/vendor/LICENSE-bwipp.txt).

## zxing-wasm 3.1.3 y ZXing-C++

- Proyectos: <https://github.com/Sec-ant/zxing-wasm> y <https://github.com/zxing-cpp/zxing-cpp>.
- Distribución: lector IIFE y `zxing_reader.wasm` del paquete npm `zxing-wasm@3.1.3`.
- ZXing-C++ fijado por esa distribución al commit `a17fd9dc65d6aa0dd2f660fdfca7a6a6613d938f`.
- Uso: detección, localización y decodificación multiformato desde `ImageData`.
- Licencias: MIT para el wrapper JavaScript y Apache-2.0 para ZXing-C++ y su binding.
- SHA-256 del IIFE: `98e44c8063b9aa75b31562f6b64b2cead420842ac3e4f57a791c01cd8f450a7a`.
- SHA-256 del WASM: `2ebda08a93eea3efcd8399cda6b276e6a0b1de4fec60b4d8988a047de4c6d1ba`.
- SHA-256 del contenedor Base64 local: `74eca817a67ffc816b3b240bb98ce82b4f926b1150cefb1d60b89e804b2f740c`.
- Licencias locales: [`LICENSE-zxing-wasm.txt`](docs/assets/vendor/LICENSE-zxing-wasm.txt) y [`LICENSE-zxing-cpp.txt`](docs/assets/vendor/LICENSE-zxing-cpp.txt).

## Zint

ZXing-C++ incluye Zint como submódulo para capacidades de escritura. HormiDev QR Tool usa el binario de solo lectura, pero conserva el aviso de su distribución de origen por completitud.

- Proyecto: <https://github.com/zint/zint>.
- Licencia: BSD 3-Clause.
- Licencia local: [`LICENSE-zint.txt`](docs/assets/vendor/LICENSE-zint.txt).

Los archivos minificados y WASM son artefactos oficiales sin modificaciones manuales. `zxing-reader-3.1.3-base64.js` es una transformación mecánica del mismo WASM para evitar `fetch()` y mantener la compatibilidad con `file://`.
