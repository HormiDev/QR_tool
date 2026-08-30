# Desarrollo y organización

[← Volver al README](../../README.md) · [Arquitectura](ARCHITECTURE.md) · [Despliegue](DEPLOYMENT.md)

## Requisitos

Para modificar el frontend basta un editor y un navegador moderno. Node.js se usa únicamente para la validación automatizada; Docker es opcional para servir la aplicación.

## Convenciones

- Mantén el frontend dentro de `docs/`.
- Usa rutas relativas y no añadas CDN ni fuentes remotas.
- Encapsula cada archivo JavaScript en una IIFE bajo `window.QRTool`.
- Coloca un comentario breve y descriptivo sobre cada función propia.
- Divide una responsabilidad nueva en un archivo propio antes de hacer crecer funciones existentes.
- No modifiques los archivos de `assets/vendor/`; actualízalos desde su distribución oficial junto con versión, checksum y licencia.
- Evita insertar contenido del usuario mediante `innerHTML`. Los resultados se escriben con `textContent` o propiedades de formulario.

## Validación automática

Ejecuta:

```bash
make validate
```

La validación comprueba sintaxis JavaScript, presencia de archivos esenciales, ausencia de recursos remotos accidentales y ciclos generar→leer normales, Unicode e invertidos.

También puedes abrir `tests/index.html` directamente. Este banco sin frameworks prueba los payloads, el renderizador real, la lectura mediante jsQR y los formatos que soporte el navegador.

## Lista manual antes de publicar

1. Abre `docs/index.html` mediante `file://` y prueba creación, lectura, zoom/arrastre de imagen y descargas.
2. Ejecuta `make` y prueba permisos, selección y parada de cámara en móvil y escritorio.
3. Genera cada preset y vuelve a escanearlo con la propia herramienta.
4. Repite con módulos redondeados, circulares, referencias personalizadas y un logo.
5. Comprueba teclado, foco visible, zoom al 200% y reducción de movimiento.
6. Verifica PNG transparente, JPG con fondo sólido y WebP cuando esté disponible.

## Actualizar una dependencia

1. Revisa la licencia y los cambios de seguridad del proyecto original.
2. Sustituye el archivo versionado en `docs/assets/vendor/`.
3. Guarda la licencia correspondiente y actualiza `THIRD_PARTY_NOTICES.md`.
4. Revisa el orden de carga en `docs/index.html`.
5. Ejecuta las pruebas Node y navegador.
