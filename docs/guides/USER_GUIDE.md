# Manual de usuario

[← Volver al README](../../README.md) · [Arquitectura](ARCHITECTURE.md) · [Despliegue](DEPLOYMENT.md)

## Abrir la herramienta

Puedes abrir `docs/index.html` directamente o visitar la aplicación mediante GitHub Pages/Docker. Ningún modo necesita un backend.

La navegación superior tiene dos modos:

- **SCAN QR** para leer códigos.
- **CREATE QR** para generar y descargar códigos.

La ruta queda reflejada como `#scan` o `#create`, por lo que cada modo puede enlazarse directamente.

## Escanear una imagen

1. Pulsa la zona **Arrastra o selecciona** o suelta una imagen sobre ella.
2. Espera al primer análisis local.
3. Si el QR es pequeño o queda fuera del centro, utiliza el control de zoom y arrastra la imagen con el ratón o el dedo.
4. Pulsa **Centrar** para recuperar la vista completa o **Escanear vista** para analizar el encuadre actual.
5. Si se encuentra un QR, aparecerán el contenido, la versión y las acciones disponibles.
6. Usa **Copiar** para llevar el texto al portapapeles. Si es una URL HTTP/HTTPS, también aparecerá **Abrir enlace**.

Se admiten los formatos que pueda decodificar el navegador, normalmente PNG, JPEG, WebP y GIF. El límite preventivo es 20 MB. Para mejorar una lectura difícil usa una imagen nítida, completa y con buen contraste.

## Historial de sesión

Cada lectura correcta se añade al minihistorial situado bajo el resultado. Conserva hasta ocho entradas con hora, origen, versión, copia y apertura segura de URLs. Las repeticiones consecutivas se agrupan con un contador. **Borrar todo** lo vacía manualmente; recargar o cerrar la página lo elimina automáticamente porque nunca se guarda en almacenamiento persistente.

## Escanear con cámara

1. Despliega **Activar opción de cámara**; abrirla todavía no solicita permisos.
2. Selecciona una cámara o conserva la preferencia por la trasera.
3. Pulsa **Iniciar cámara** y concede permiso al navegador.
4. Centra el QR dentro del marco.
5. Pulsa **Detener** o cierra la opción de cámara cuando termines.

La cámara se detiene automáticamente al cambiar a **CREATE QR** o al ocultar la pestaña. Si está bloqueada al abrir el HTML directamente, usa `make` y entra por `http://localhost:8080`, o utiliza GitHub Pages mediante HTTPS.

## Crear un QR

Selecciona el tipo de contenido y completa sus campos:

- **Texto:** cualquier texto, incluido Unicode.
- **URL:** añade `https://` automáticamente cuando falta un esquema.
- **Wi-Fi:** nombre, seguridad, contraseña y opción de red oculta.
- **Email:** destinatario, asunto y cuerpo.
- **Teléfono:** crea un enlace `tel:`.
- **SMS:** número y mensaje en formato `SMSTO`.

La vista previa se actualiza mientras escribes. Si el contenido excede la capacidad de un QR, la aplicación lo indicará sin generar una imagen incompleta.

## Personalización segura

- Usa colores oscuros para los módulos y claros para el fondo. El aviso de contraste aparece por debajo de 4.5:1.
- Conserva un margen de cuatro módulos para máxima compatibilidad.
- Los módulos pueden ser cuadrados, redondeados o circulares.
- Los patrones de referencia admiten color exterior, centro y forma cuadrada o redondeada.
- Un logo ocupa entre el 10% y el 20% del lienzo. Al añadirlo se selecciona corrección **H** automáticamente.
- Los fondos transparentes son apropiados para PNG/WebP; JPG los sustituye por el color de fondo elegido.

Los diseños extremos pueden ser menos legibles para cámaras antiguas. Comprueba siempre el resultado con **SCAN QR** antes de imprimirlo.

## Descargar

Elige 512, 1024 o 2048 píxeles y, para JPG/WebP, la calidad. Después pulsa el formato deseado. Los archivos usan un nombre como `hormidev-qr-2026-08-30T12-00-00.png`.
