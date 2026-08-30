# HormiDev QR Tool

[![Probar HormiDev QR Tool online](https://img.shields.io/badge/%E2%96%B6_PROBAR_ONLINE-8B5CF6?style=for-the-badge&logo=github&logoColor=white)](https://hormidev.github.io/QR_tool/)

Aplicación web retro gaming para **crear y escanear 17 formatos de códigos 1D y 2D** dentro del navegador. No necesita backend, no sube contenido y funciona offline porque sus motores están versionados en el repositorio.

> El frontend publicable está íntegramente en [`docs/`](docs/) y puede abrirse directamente o desplegarse con GitHub Pages, Docker o cualquier servidor estático.

## Formatos incluidos

| Códigos de barras 1D | Códigos bidimensionales 2D |
|---|---|
| EAN-13, EAN-8, UPC-A y UPC-E | QR Code y Data Matrix |
| Code 128, Code 39 y GS1-128 | PDF417 y Aztec Code |
| ITF-14, Codabar e Interleaved 2 of 5 | GS1 DataMatrix, GS1 QR Code y MaxiCode |

DotCode no se anuncia ni aparece en los selectores porque no existe un lector web offline mantenido que cumpla las restricciones del proyecto.

## Funciones

- Lectura múltiple desde imagen, con filtro de formato, zoom, desplazamiento y contornos localizados.
- Cámara opcional con selección de dispositivo, análisis controlado y deduplicación temporal.
- Historial volátil paginado de hasta 1000 lecturas con formato, hora, copia individual o global y apertura explícita de enlaces.
- Editores avanzados por simbología, checksums comerciales y editor guiado GS1.
- MaxiCode 2–6, Data Matrix cuadrado/rectangular, PDF417 configurable y Aztec automático/compacto/completo.
- Editor QR artístico con presets, colores, módulos, patrones de referencia y logo protegido.
- Exportación local a PNG, JPG y WebP en 512, 1024 o 2048 píxeles.
- Interfaz responsive, accesible, sin telemetría ni almacenamiento persistente.

## Inicio rápido

Sin instalar nada:

1. Clona o descarga el repositorio.
2. Abre [`docs/index.html`](docs/index.html) con un navegador moderno.
3. Elige **SCAN CODE** o **CREATE CODE**.

La lectura desde archivo, generación y exportación funcionan mediante `file://`. Para disponer de cámara de forma consistente usa HTTPS o el servidor local:

```bash
make
```

Abre <http://localhost:8080>. Para cambiar el puerto:

```bash
make up PORT=9090
```

Consulta los comandos con `make help` y ejecuta la validación portable con `make validate`.

## Arquitectura

```mermaid
flowchart LR
    UI[HTML + CSS retro] --> CREATE[Creador multiformato]
    UI --> SCAN[Lector multiformato]
    CREATE --> QR[qrcode-generator]
    CREATE --> BWIP[bwip-js / BWIPP]
    QR --> CANVAS[Canvas local]
    BWIP --> CANVAS
    CANVAS --> EXPORT[PNG / JPG / WebP]
    SCAN --> SOURCE[Imagen / Cámara]
    SOURCE --> PIXELS[Canvas + ImageData]
    PIXELS --> ZXING[zxing-wasm / ZXing-C++]
    ZXING --> RESULTS[Resultados + historial volátil]
```

El WASM del lector se incluye como binario verificable y como recurso Base64 local para conservar la apertura directa mediante `file://`. La única petición externa prevista es el avatar dinámico de HormiDev; sin conexión falta esa imagen decorativa, pero la herramienta continúa funcionando.

## Pruebas

```bash
make validate
```

El banco principal está en [`tests/index.html`](tests/index.html) y se puede abrir directamente. Comprueba ciclos generar→leer de los 17 formatos, GS1, checksums, MaxiCode 2–6, detección múltiple, visor, historial y exportaciones.

## Documentación

- [Manual de usuario](docs/guides/USER_GUIDE.md)
- [Arquitectura y flujo de datos](docs/guides/ARCHITECTURE.md)
- [Desarrollo y organización](docs/guides/DEVELOPMENT.md)
- [Docker y GitHub Pages](docs/guides/DEPLOYMENT.md)
- [Privacidad, seguridad y compatibilidad](docs/guides/PRIVACY_SECURITY.md)
- [Dependencias y licencias](THIRD_PARTY_NOTICES.md)

## Tecnologías y licencias

El código propio usa HTML, CSS y JavaScript clásico sin compilación y se distribuye bajo [MIT](LICENSE). Los motores locales son [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), [bwip-js](https://github.com/metafloor/bwip-js) y [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), todos documentados en [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
