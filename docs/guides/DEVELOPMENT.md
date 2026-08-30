# Desarrollo y organización

[← Volver al README](../../README.md) · [Arquitectura](ARCHITECTURE.md) · [Despliegue](DEPLOYMENT.md)

## Requisitos

Para editar el frontend basta un navegador moderno. Node.js ejecuta la validación portable y Docker es opcional. No hay `package.json`, gestor de paquetes, bundler ni paso de compilación.

## Convenciones

- Mantén todo el frontend publicable dentro de `docs/` y usa rutas relativas.
- Encapsula cada script propio en una IIFE bajo `window.QRTool`.
- Coloca un comentario breve y descriptivo sobre cada función propia.
- Separa catálogo, validación, renderizado, lectura, UI y estado antes de crear archivos o funciones kilométricos.
- No insertes contenido de usuario mediante `innerHTML`; utiliza `textContent`, `value` y nodos DOM.
- No añadas CDN, fuentes remotas, telemetría ni persistencia.
- No edites artefactos de `assets/vendor/`; sustitúyelos desde su distribución oficial junto con versión, hash y licencia.

## Contratos internos

`BarcodeGenerator.render(canvas, format, values, config)` valida, renderiza y devuelve:

```text
{ engine, payload, version?, symbolWidth?, symbolHeight?, options }
```

`BarcodeReader.read(imageData, filter, maximum)` devuelve una promesa de:

```text
[{ text, format, formatKey, formatLabel, symbologyIdentifier,
   isGs1, position, orientation, isInverted, isMirrored, extra }]
```

Los identificadores públicos de formato están centralizados en `barcode-formats.js`. Añadir uno exige catálogo de lectura, `bcid` de generación, validador, opción de UI, documentación y ciclo de prueba.

## Pruebas

Ejecuta la parte portable:

```bash
make validate
```

Este objetivo comprueba sintaxis, recursos locales, hashes WASM, generación de las 17 simbologías y validadores. El banco real del navegador está en `tests/index.html` y puede abrirse con doble clic. Cubre:

- 17 ciclos generar→leer con zxing-wasm.
- Checksums EAN, UPC e ITF-14.
- GS1 guiado e identificadores AIM.
- MaxiCode 2–6.
- Imagen con varios símbolos, QR artístico, visor e historial.
- PNG, JPEG, WebP, dimensiones y transparencia.

Para automatizarlo con Chrome instalado:

```bash
google-chrome --headless=new --no-sandbox --disable-gpu \
  --allow-file-access-from-files --virtual-time-budget=60000 \
  --dump-dom "file://$PWD/tests/index.html"
```

El título final debe comenzar por `PASS` y el resumen indicar `51/51`.

## Revisión manual

1. Prueba `docs/index.html` mediante `file://` y desde una subruta HTTP.
2. Genera cada formato y vuelve a cargar su PNG en el lector.
3. Prueba una fotografía con varios símbolos, rotación e inversión.
4. Revisa cámara aceptada, denegada, cambio de dispositivo y parada automática.
5. Comprueba teclado, lector de pantalla básico, 200% de zoom y movimiento reducido.
6. Verifica nombres, MIME y transparencia de las tres exportaciones.

## Actualizar motores

1. Revisa versión, changelog, licencia y procedencia oficial.
2. Sustituye IIFE/minificado y binario bajo un nombre versionado.
3. Si cambia zxing-wasm, regenera el contenedor Base64 desde exactamente el mismo `.wasm`.
4. Actualiza `THIRD_PARTY_NOTICES.md`, hashes y orden de carga.
5. Ejecuta Node, banco de navegador, `file://`, Docker y GitHub Pages.
