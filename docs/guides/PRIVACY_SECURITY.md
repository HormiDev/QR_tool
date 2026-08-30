# Privacidad, seguridad y compatibilidad

[← Volver al README](../../README.md) · [Manual](USER_GUIDE.md) · [Arquitectura](ARCHITECTURE.md)

## Privacidad por diseño

La aplicación no contiene backend, analítica, anuncios ni telemetría. Los textos, contraseñas Wi-Fi, imágenes, logos y fotogramas de cámara se procesan exclusivamente en el navegador. La única petición externa prevista carga el avatar público de `github.com/HormiDev.png`.

- Los archivos se cargan mediante URLs temporales `blob:` y se revocan tras decodificarse.
- Las descargas se generan con Canvas y URLs temporales locales.
- Los fotogramas de cámara se mantienen en memoria y se sobrescriben en cada análisis.
- El minihistorial conserva como máximo ocho lecturas solo en memoria y desaparece al recargar.
- Al cambiar de vista u ocultar la pestaña se detienen las pistas de cámara.
- No hay almacenamiento persistente ni historial.

## Enlaces leídos

El contenido de un QR nunca se abre automáticamente. La acción **Abrir enlace** solo aparece si el texto es una URL válida con protocolo `http:` o `https:` y usa `noopener noreferrer`. Esto no garantiza que el destino sea confiable: revisa siempre la dirección antes de abrirla.

## Cámara

`getUserMedia` requiere permiso explícito y un contexto considerado seguro. HTTPS y `http://localhost` son los métodos recomendados. Algunos navegadores pueden permitir o bloquear `file://` según plataforma y configuración; la carga de imagen permanece disponible como alternativa.

## Protección del servidor

La configuración Nginx incluye:

- `Content-Security-Policy` sin conexiones de datos y con imágenes externas limitadas a GitHub.
- `Permissions-Policy` limitada a cámara del mismo origen.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: no-referrer`.
- Bloqueo de objetos, frames, micrófono y geolocalización.

## Compatibilidad esperada

Se priorizan versiones modernas de Firefox, Chromium, Edge y Safari. Las capacidades pueden variar:

- WebP se habilita tras una prueba real de codificación del navegador.
- El portapapeles usa la API moderna en contexto seguro y un fallback al abrir archivos.
- La selección de cámaras depende de que el navegador revele dispositivos después del permiso.
- GIF se analiza como una imagen estática según el fotograma que decodifique el navegador.

## Límites

Un QR muy decorado, con poco contraste o impreso a tamaño reducido puede fallar aunque sea técnicamente válido. El aviso de contraste y los límites del logo reducen el riesgo, pero no sustituyen una prueba con el dispositivo final.
