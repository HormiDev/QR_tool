# Despliegue

[← Volver al README](../../README.md) · [Manual](USER_GUIDE.md) · [Privacidad](PRIVACY_SECURITY.md)

## Apertura directa

Abre `docs/index.html` con doble clic. No requiere instalación ni conexión. Los dos generadores JavaScript y el lector WASM se cargan localmente; creación, exportación y lectura de imágenes funcionan sin servidor. El acceso a cámara desde `file://` depende de la política del navegador.

## Docker y Makefile

El Dockerfile copia únicamente `docs/` sobre una imagen oficial Alpine de Nginx. La configuración añade cabeceras de privacidad, restringe orígenes mediante CSP, sirve `.wasm` con su MIME correcto y autoriza la cámara solo al propio origen.

```bash
make                 # construir y arrancar en localhost:8080
make up PORT=9090    # usar otro puerto al crear el contenedor
make status          # consultar estado
make logs            # seguir logs
make down            # detener sin borrar
make restart         # volver a iniciar
make clean           # borrar el contenedor del proyecto
make fclean          # borrar contenedor e imagen local
make re              # reconstruir desde cero
```

`make up` recrea únicamente el contenedor de este proyecto, por lo que aplica cambios del frontend y del puerto sin conservar una instancia obsoleta.

## GitHub Pages

1. Sube la rama principal a GitHub.
2. En **Settings → Pages**, selecciona **Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/docs`.
4. Guarda y espera el despliegue.

Para este repositorio la URL esperada es:

```text
https://hormidev.github.io/QR_tool/
```

El archivo `.nojekyll` evita procesamiento innecesario. Las rutas relativas permiten que los recursos funcionen dentro de `/QR_tool/` y la navegación por hash no requiere reglas de reescritura.

## Servidor alternativo

Como el contenido es estático, cualquier servidor puede publicar la carpeta `docs`. Para una prueba local sin Docker:

```bash
python3 -m http.server 8080 --directory docs
```

En producción usa HTTPS para que el navegador considere seguro el origen y permita solicitar cámara.
