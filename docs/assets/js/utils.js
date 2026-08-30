// Registra las utilidades comunes sin añadir nombres globales sueltos.
(function defineUtils(app) {
  "use strict";

  // Devuelve un elemento por su identificador.
  function byId(id) {
    return document.getElementById(id);
  }

  // Limita un número al intervalo indicado.
  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  // Actualiza un mensaje de estado y su variante visual.
  function setStatus(element, message, type) {
    element.textContent = message;
    element.className = "status status-" + (type || "idle");
  }

  // Retrasa llamadas repetidas hasta que termina la interacción.
  function debounce(callback, delay) {
    var timer;

    // Reinicia el temporizador y conserva los argumentos recibidos.
    return function debouncedCallback() {
      var args = arguments;
      var context = this;
      window.clearTimeout(timer);
      // Ejecuta la llamada más reciente cuando vence la espera.
      timer = window.setTimeout(function invokeCallback() {
        callback.apply(context, args);
      }, delay);
    };
  }

  // Convierte texto a su longitud real en bytes UTF-8.
  function byteLength(value) {
    if (window.TextEncoder) {
      return new TextEncoder().encode(value).length;
    }
    return unescape(encodeURIComponent(value)).length;
  }

  // Comprueba que un resultado sea un enlace HTTP seguro de ofrecer.
  function isHttpUrl(value) {
    try {
      var parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (error) {
      return false;
    }
  }

  // Carga un archivo de imagen en memoria sin enviarlo a ningún servidor.
  function loadImageFile(file) {
    // Encapsula los eventos de Image en una promesa.
    return new Promise(function loadImagePromise(resolve, reject) {
      var objectUrl = URL.createObjectURL(file);
      var image = new Image();

      // Libera la URL temporal y entrega la imagen decodificada.
      image.onload = function handleImageLoad() {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };

      // Libera la URL temporal si el navegador no reconoce la imagen.
      image.onerror = function handleImageError() {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("No se pudo abrir la imagen."));
      };
      image.src = objectUrl;
    });
  }

  // Crea una marca temporal compacta para nombres de descarga.
  function timestamp() {
    return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  }

  // Descarga localmente un Blob con un nombre controlado.
  function downloadBlob(blob, filename) {
    var link = document.createElement("a");
    var objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoca la URL cuando el navegador ya inició la descarga.
    window.setTimeout(function revokeDownloadUrl() {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }

  // Copia texto con la API moderna o un campo temporal compatible.
  async function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return;
    }
    var fallback = document.createElement("textarea");
    fallback.value = value;
    fallback.setAttribute("readonly", "");
    fallback.className = "clipboard-fallback";
    document.body.appendChild(fallback);
    fallback.select();
    var copied = document.execCommand("copy");
    fallback.remove();
    if (!copied) throw new Error("No se pudo copiar el texto.");
  }

  app.Utils = {
    byId: byId,
    clamp: clamp,
    setStatus: setStatus,
    debounce: debounce,
    byteLength: byteLength,
    isHttpUrl: isHttpUrl,
    loadImageFile: loadImageFile,
    timestamp: timestamp,
    downloadBlob: downloadBlob,
    copyText: copyText
  };
}(window.QRTool));
