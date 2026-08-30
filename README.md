# HormiDev QR Tool

[![Probar HormiDev QR Tool online](https://img.shields.io/badge/%E2%96%B6_PROBAR_ONLINE-8B5CF6?style=for-the-badge&logo=github&logoColor=white)](https://hormidev.github.io/QR_tool/)

Una herramienta web retro gaming para **crear y escanear códigos QR directamente en el navegador**. No necesita backend, no envía archivos y sigue funcionando sin conexión porque sus dependencias funcionales están incluidas en el repositorio. El avatar se obtiene dinámicamente desde el perfil público de GitHub.

> El frontend publicable está íntegramente en [`docs/`](docs/), listo para GitHub Pages.

## Funciones

- Escaneo desde imagen con zoom/desplazamiento, arrastrar y soltar o cámara opcional.
- Minihistorial volátil con las últimas ocho lecturas de la sesión.
- Creación guiada de texto, URL, Wi-Fi, email, teléfono y SMS.
- Colores, fondo transparente, margen, corrección de errores y estilos de módulos.
- Patrones de referencia personalizables y logo central protegido.
- Descarga en PNG, JPG y WebP hasta 2048 × 2048.
- Responsive, accesible, sin telemetría y completamente local.

## Inicio rápido

La opción más sencilla no requiere instalación:

1. Clona o descarga el repositorio.
2. Abre [`docs/index.html`](docs/index.html) con un navegador moderno.
3. Usa **SCAN QR** o **CREATE QR**.

La creación, exportación y lectura de archivos funcionan así sin conexión. Algunos navegadores limitan la cámara en páginas `file://`; en ese caso usa el servidor Docker:

```bash
make
```

Abre <http://localhost:8080>. Para otro puerto:

```bash
make up PORT=9090
```

Consulta todos los comandos con `make help` y ejecuta las comprobaciones con `make validate`.

## Arquitectura

```mermaid
flowchart LR
    UI[HTML + CSS retro] --> CREATE[Creador]
    UI --> SCAN[Lector]
    CREATE --> MATRIX[qrcode-generator]
    MATRIX --> CANVAS[Canvas local]
    CANVAS --> EXPORT[PNG / JPG / WebP]
    SCAN --> SOURCE[Imagen / Cámara]
    SOURCE --> PIXELS[Canvas + ImageData]
    PIXELS --> DECODE[jsQR]
    DECODE --> RESULT[Resultado local]
```

No hay API, base de datos, cookies ni peticiones de datos durante el uso; la única carga externa es el avatar público de GitHub. Más detalles en la [arquitectura técnica](docs/guides/ARCHITECTURE.md).

## Documentación

- [Manual de usuario](docs/guides/USER_GUIDE.md)
- [Arquitectura y flujo de datos](docs/guides/ARCHITECTURE.md)
- [Desarrollo y organización](docs/guides/DEVELOPMENT.md)
- [Docker y GitHub Pages](docs/guides/DEPLOYMENT.md)
- [Privacidad, seguridad y compatibilidad](docs/guides/PRIVACY_SECURITY.md)
- [Dependencias y licencias](THIRD_PARTY_NOTICES.md)

## Tecnologías y licencias

El proyecto usa JavaScript, HTML y CSS sin compilación. Incluye localmente [jsQR](https://github.com/cozmo/jsQR) bajo Apache-2.0 y [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) bajo MIT. Los avisos y copias de licencia están en [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

El código propio de HormiDev QR Tool se distribuye bajo la [licencia MIT](LICENSE).
