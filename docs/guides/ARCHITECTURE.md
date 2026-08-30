# Arquitectura y flujo de datos

[← Volver al README](../../README.md) · [Desarrollo](DEVELOPMENT.md) · [Privacidad](PRIVACY_SECURITY.md)

## Principios

La aplicación es estática y no tiene compilación. Los scripts IIFE clásicos se cargan en orden para funcionar desde `file://` y se agrupan bajo `window.QRTool`. Los datos cruzan interfaces internas pequeñas: configuración validada → Canvas, e `ImageData` → colección de resultados.

```text
docs/index.html
 ├── assets/css/        Base, componentes y responsive
 ├── assets/js/         Código propio por responsabilidad
 ├── assets/vendor/     Motores, WASM y licencias locales
 └── guides/            Documentación publicada
```

## Componentes propios

- `barcode-formats.js`: catálogo de 17 formatos, checksums, GS1 y MaxiCode.
- `barcode-generator.js`: adaptador común sobre QR artístico y bwip-js.
- `barcode-reader.js`: carga local de zxing-wasm y normalización de resultados.
- `gs1-editor.js`: filas accesibles de identificadores de aplicación.
- `creator.js`: estado de formularios, previsualización y exportación.
- `qr-renderer.js`: módulos, referencias, logo y contraste del QR artístico.
- `image-viewer.js`: zoom y desplazamiento del encuadre cargado.
- `scanner.js`: archivos, filtros, cámara y planificación asíncrona.
- `scanner-results.js`: tarjetas de resultado y acciones seguras.
- `scan-history.js`: hasta 1000 lecturas en memoria, paginación, copia global y agrupación de repeticiones.
- `navigation.js` y `app.js`: rutas por hash, liberación de cámara y arranque.

## Flujo de generación

```text
Formulario
   ├─ QR normal ─> payloads ─> qrcode-generator ─> render QR artístico
   └─ Resto ─────> validadores ─> bwip-js/BWIPP ─> Canvas estándar
                                                  │
                                                  └─> ajuste sin deformar
                                                           └─> PNG/JPG/WebP
```

El adaptador devuelve `payload`, motor y metadatos. La exportación vuelve a renderizar con la resolución seleccionada. Para JPEG se fuerza un fondo sólido. El logo QR se dibuja solo en memoria y no modifica el payload.

Los formatos GS1 reciben cadenas de elementos como `(01)…(10)…`; BWIPP valida los AIs e inserta FNC1. MaxiCode 2/3 concatena mensaje primario y secundario con separadores ASCII 29.

## Flujo de lectura

```text
Archivo local ─┐
               ├─> Canvas ─> ImageData ─> barcode-reader ─> zxing-wasm
Cámara WebRTC ─┘                                      │
                                                     └─> Result[]
                                                          ├─ contornos
                                                          ├─ tarjetas
                                                          └─ historial
```

Cada resultado interno contiene texto, formato, etiqueta, identificador AIM, clasificación GS1, posición, orientación e indicadores de inversión/reflejo. UPC-E se recupera desde los metadatos de ZXing; ITF de 14 dígitos se clasifica como ITF-14.

Las imágenes usan un visor de 800 × 600 y se analizan completas o en el encuadre de zoom. La cámara limita el Canvas a 1100 píxeles, no solapa llamadas WASM y busca hasta cuatro símbolos por fotograma; publica como máximo uno nuevo por ciclo y deduplica durante 2,5 segundos.

## WASM offline y `file://`

El IIFE oficial de zxing-wasm normalmente resuelve su binario mediante URL. `barcode-reader.js` entrega `wasmBinary` explícitamente a partir de `zxing-reader-3.1.3-base64.js`, por lo que nunca ejecuta `fetch()`. El `.wasm` original también se conserva para verificación de hash y futuras estrategias bajo servidor.

La conversión Base64 se realiza una vez al primer escaneo; después se libera la cadena y se reutiliza la misma instancia WebAssembly.

## Estado y privacidad

Solo se mantienen en memoria el stream, logo, imagen del visor, módulo WASM y hasta 1000 lecturas. No hay localStorage, IndexedDB, cookies, service worker, backend ni analítica. La única petición externa prevista es el avatar dinámico de GitHub; sin conexión solo falta esa imagen decorativa.
