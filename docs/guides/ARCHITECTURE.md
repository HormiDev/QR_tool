# Arquitectura y flujo de datos

[← Volver al README](../../README.md) · [Desarrollo](DEVELOPMENT.md) · [Privacidad](PRIVACY_SECURITY.md)

## Principios

HormiDev QR Tool es una aplicación estática sin fase de compilación. Los scripts se cargan en orden mediante etiquetas clásicas para que funcionen tanto desde `file://` como desde un servidor web. Todo se agrupa bajo el espacio global `window.QRTool` para evitar nombres globales dispersos.

## Componentes

```text
docs/index.html
 ├── assets/css/        Diseño base, componentes y responsive
 ├── assets/js/         Lógica propia por responsabilidad
 ├── assets/vendor/     Dependencias y licencias locales
 └── guides/            Documentación servida con el proyecto
```

Los scripts propios se reparten así:

- `utils.js`: DOM, estados, bytes, imágenes y descargas.
- `payloads.js`: formatos de texto, URL, Wi-Fi, email, teléfono y SMS.
- `qr-renderer.js`: matriz, dibujo de módulos, referencias, logo y contraste.
- `creator.js`: formulario, previsualización y exportación.
- `image-viewer.js`: zoom, arrastre táctil/ratón y encuadre de imágenes.
- `scan-history.js`: últimas lecturas en memoria, agrupación y acciones locales.
- `scanner.js`: archivos, cámara, decodificación y resultados.
- `navigation.js`: vistas enlazables por hash y liberación de cámara.
- `app.js`: arranque coordinado.

## Flujo de creación

1. El formulario convierte el preset en una cadena estándar.
2. `qrcode-generator` convierte los bytes UTF-8 en una matriz QR.
3. El renderizador dibuja la matriz y sus opciones sobre Canvas.
4. La vista previa reutiliza el mismo renderizador que la exportación.
5. `canvas.toBlob()` crea el archivo local y una URL temporal inicia la descarga.
6. La URL temporal se revoca después de usarla.

El logo no se incorpora al contenido: se dibuja sobre el centro con una protección clara y un tamaño limitado. La corrección H permite recuperar parte de los módulos cubiertos.

## Flujo de lectura

```text
Archivo local ─┐
               ├─> Canvas ─> ImageData RGBA ─> jsQR ─> texto/URL
Cámara WebRTC ─┘
```

Las imágenes se dibujan en un visor estable de 800 × 600 píxeles. El usuario puede ampliar hasta 5× y desplazar el original antes de volver a analizar el encuadre visible, mejorando los QR pequeños. La cámara se muestrea aproximadamente cada 140 ms; los fotogramas no se guardan. El resultado solo habilita un enlace cuando `URL` confirma que el protocolo es HTTP o HTTPS.

## Estado y datos

Solo se conservan en memoria el stream activo, la imagen de logo decodificada y un máximo de ocho lecturas recientes. No se usa almacenamiento local, IndexedDB, cookies, service worker, backend ni analítica. Recargar la página elimina todo el estado. El avatar de cabecera se solicita al perfil público de GitHub para reflejar automáticamente sus cambios; sin conexión, únicamente faltará esa imagen decorativa.

## Compatibilidad con `file://`

Los módulos ES suelen estar sujetos a restricciones CORS al abrir archivos locales. Por eso los scripts son IIFE clásicos ordenados en `index.html`. Todas las rutas a CSS, JavaScript e imágenes son relativas y no dependen del dominio o subruta.
