# Privacidad, seguridad y compatibilidad

[← Volver al README](../../README.md) · [Manual](USER_GUIDE.md) · [Arquitectura](ARCHITECTURE.md)

## Privacidad por diseño

No hay backend, analítica, anuncios ni telemetría. Textos, identificadores GS1, contraseñas Wi-Fi, imágenes, logos y fotogramas se procesan exclusivamente en el navegador. La única petición externa prevista carga el avatar público de `github.com/HormiDev.png`; sin conexión la aplicación conserva todas sus funciones.

- Los archivos usan URLs `blob:` temporales que se revocan tras decodificarse.
- El WASM y los generadores se cargan desde el propio repositorio.
- Las descargas se crean mediante Canvas y URLs temporales locales.
- Los fotogramas se sobrescriben y nunca se guardan.
- El historial mantiene hasta 1000 entradas únicamente en memoria y las presenta en páginas de 20.
- Cambiar de vista, ocultar la pestaña o cerrar la cámara detiene las pistas.
- No se usa almacenamiento persistente ni se transmiten payloads.

## Contenido leído

Un código puede contener enlaces maliciosos, comandos de configuración o texto engañoso. La aplicación nunca abre resultados automáticamente. **Abrir** solo aparece para URLs válidas `http:`/`https:` y usa `noopener noreferrer`; revisa el destino antes de continuar.

Los resultados se insertan mediante propiedades de texto y formulario, no como HTML. Esto evita que un payload se ejecute dentro de la aplicación.

## Cámara

`getUserMedia` requiere permiso explícito y un contexto considerado seguro. HTTPS y `http://localhost` son las opciones recomendadas. La política de `file://` depende del navegador; la carga de imágenes permanece como alternativa.

## Protección del servidor

Nginx envía:

- `Content-Security-Policy` sin conexiones de datos, con imágenes externas limitadas al avatar y permiso `wasm-unsafe-eval` acotado a la compilación WebAssembly; `eval()` de JavaScript sigue bloqueado.
- `Permissions-Policy` con cámara solo para el propio origen.
- `X-Content-Type-Options: nosniff` y `Referrer-Policy: no-referrer`.
- Bloqueo de objetos, frames, micrófono y geolocalización.
- MIME explícito `application/wasm` para el artefacto WebAssembly.

## Compatibilidad

Se priorizan Firefox, Chromium, Edge y Safari modernos con WebAssembly y Canvas:

- WebP se habilita después de una prueba real de codificación.
- El portapapeles usa API moderna en contexto seguro y un fallback bajo `file://`.
- La lista de cámaras suele revelar nombres después de conceder permiso.
- GIF se analiza según el fotograma estático que decodifique el navegador.
- La creación y lectura desde archivo funcionan offline; la cámara requiere las políticas del navegador.

## Límites de simbología

- MaxiCode se lee únicamente de forma fiable si es monocromo, frontal, no está rotado ni deformado y conserva borde blanco.
- Los códigos 1D requieren suficiente resolución horizontal; no recortes las zonas silenciosas.
- QR con logo, colores claros, módulos circulares o impresión pequeña puede perder legibilidad.
- GS1 exige AIs y longitudes correctas; el editor guiado cubre los identificadores más comunes, no todo el catálogo GS1.
- DotCode no está soportado ni se muestra porque no hay un lector web offline mantenido compatible con el proyecto.

El aviso de contraste y las validaciones reducen errores, pero cualquier código destinado a producción debe probarse con el dispositivo, material y tamaño finales.
