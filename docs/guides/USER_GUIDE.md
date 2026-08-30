# Manual de usuario

[← Volver al README](../../README.md) · [Arquitectura](ARCHITECTURE.md) · [Despliegue](DEPLOYMENT.md)

## Abrir la herramienta

Abre `docs/index.html` directamente o usa GitHub Pages/Docker. La navegación superior ofrece **SCAN CODE** (`#scan`) y **CREATE CODE** (`#create`); ninguno necesita backend.

## Formatos

- 1D: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, GS1-128, ITF-14, Codabar e Interleaved 2 of 5.
- 2D: QR Code, Data Matrix, PDF417, Aztec Code, GS1 DataMatrix, GS1 QR Code y MaxiCode.

DotCode no está incluido. La interfaz muestra únicamente formatos que puede generar y leer offline con los motores versionados.

## Escanear una imagen

1. Selecciona **Todos**, una familia 1D/2D o un formato concreto.
2. Pulsa **Arrastra o selecciona** o suelta una imagen sobre la zona.
3. Si el código es pequeño, amplía hasta 5× y arrastra la imagen con ratón o dedo.
4. Usa **Centrar** para recuperar la vista completa o **Escanear vista** para repetir el análisis.
5. Cada código encontrado aparece en una tarjeta con simbología, identificador GS1, orientación, contenido y acciones.

Una imagen puede producir varios resultados. Los contornos alternan verde y cian. **Abrir** solo aparece para URLs `http:` o `https:` y nunca se ejecuta automáticamente.

Se admiten los formatos de imagen que decodifique el navegador, normalmente PNG, JPEG, WebP y GIF, hasta 20 MB.

## Historial volátil

Las últimas 1000 lecturas se mantienen en memoria con hora, origen, formato y clasificación GS1. Se muestran 20 por página, desde la más reciente. Cada entrada tiene su botón **Copiar** y **Copiar todos** lleva al portapapeles el historial completo —también las páginas no visibles— en orden, separado por saltos de línea. Las repeticiones consecutivas se agrupan. **Borrar todo** lo vacía; recargar o cerrar la página lo elimina porque no se usa almacenamiento persistente.

## Escanear con cámara

1. Despliega **Activar opción de cámara**; hacerlo todavía no pide permisos.
2. Elige el dispositivo y pulsa **Iniciar cámara**.
3. Centra el símbolo y mantén la imagen estable.
4. Pulsa **Detener** o cierra el bloque al terminar.

El lector limita el trabajo por fotograma y evita registrar el mismo contenido repetidamente. La cámara se detiene al cambiar de vista u ocultar la pestaña. Para permisos consistentes usa HTTPS o `http://localhost`; la carga de archivos sigue disponible bajo `file://`.

MaxiCode requiere una captura frontal, monocroma, sin rotación ni inclinación y con borde blanco suficiente.

## Crear un código

Selecciona la simbología antes de escribir. El formulario cambia para mostrar únicamente las reglas relevantes:

- EAN, UPC e ITF-14 aceptan el contenido sin checksum y lo calculan, o validan el dígito proporcionado.
- Code 39 valida su alfabeto; Codabar permite seleccionar inicio y fin A–D.
- Code 39 e Interleaved 2 of 5 ofrecen checksum opcional.
- GS1-128, GS1 DataMatrix y GS1 QR usan filas guiadas de identificadores de aplicación y muestran el payload normalizado.
- Data Matrix permite forma y tamaño; PDF417 ofrece filas, columnas, corrección y modo compacto.
- Aztec ofrece selección automática, compacta o completa, capas y porcentaje de corrección.
- MaxiCode incluye los modos 2–6. Los modos 2 y 3 piden código postal, país ISO numérico, servicio y mensaje secundario.
- QR normal conserva presets de texto, URL, Wi-Fi, email, teléfono y SMS.

Los campos con reglas estrictas muestran el patrón y un ejemplo válido debajo. EAN, UPC e ITF-14 indican las variantes con o sin dígito de control; Code 39, Codabar e Interleaved 2 of 5 muestran el alfabeto o la paridad que admiten. Estos ejemplos son orientativos y no se añaden al código generado.

La previsualización se actualiza en vivo. Los errores de longitud, caracteres, checksum o capacidad aparecen sin producir un símbolo incompleto.

## GS1 guiado

Cada fila contiene un identificador de aplicación y su valor. Están disponibles los AIs habituales `00`, `01`, `10`, `11`, `15`, `17`, `21`, `30`, `37`, `410` y `414`. Las longitudes fijas, campos numéricos y separadores FNC1 se validan antes de generar.

El ejemplo cambia al seleccionar cada AI. Las fechas GS1 usan `AAMMDD`: por ejemplo, el 30/08/2026 se introduce como `260830`. MaxiCode también adapta el ejemplo de código postal y mensaje al modo seleccionado.

El lector muestra el contenido GS1 normalizado; los paréntesis son una ayuda de introducción y no forman parte de los datos codificados.

## Diseño y exportación

- Todos los formatos permiten color, fondo transparente, margen, escala y rotación cuando son compatibles.
- Los códigos 1D permiten altura y texto legible.
- QR normal añade módulos cuadrados/redondeados/circulares, referencias independientes y logo central protegido con corrección H automática.
- Conserva código oscuro, fondo claro y margen suficiente; el aviso aparece con contraste inferior a 4.5:1.

Elige 512, 1024 o 2048 píxeles y descarga PNG, JPG o WebP. JPG sustituye la transparencia por el color de fondo. WebP se desactiva si el navegador no puede codificarlo. El nombre incluye formato y fecha, por ejemplo `hormidev-code128-2026-08-30T12-00-00.png`.
