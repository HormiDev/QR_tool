// Registra el controlador de creación y exportación de códigos QR.
(function defineCreator(app) {
  "use strict";

  var dom = {};
  var currentPayload = "";
  var hasGeneratedCode = false;

  // Guarda las referencias DOM usadas por el creador.
  function cacheElements() {
    dom.form = app.Utils.byId("qr-form");
    dom.type = app.Utils.byId("content-type");
    dom.canvas = app.Utils.byId("qr-canvas");
    dom.placeholder = app.Utils.byId("qr-placeholder");
    dom.status = app.Utils.byId("creator-status");
    dom.counter = app.Utils.byId("payload-count");
    dom.capacity = app.Utils.byId("capacity-label");
    dom.level = app.Utils.byId("error-level");
    dom.logoFile = app.Utils.byId("logo-file");
    dom.logoSize = app.Utils.byId("logo-size");
    dom.logoSizeOutput = app.Utils.byId("logo-size-output");
    dom.removeLogo = app.Utils.byId("remove-logo");
    dom.quietZone = app.Utils.byId("quiet-zone");
    dom.quietZoneOutput = app.Utils.byId("quiet-zone-output");
    dom.quality = app.Utils.byId("export-quality");
    dom.qualityOutput = app.Utils.byId("quality-output");
    dom.contrastWarning = app.Utils.byId("contrast-warning");
    dom.wifiSecurity = app.Utils.byId("wifi-security");
    dom.wifiPasswordGroup = app.Utils.byId("wifi-password-group");
    dom.downloadButtons = Array.prototype.slice.call(document.querySelectorAll("[data-format]"));
  }

  // Obtiene el valor de un campo a partir de su identificador.
  function valueOf(id) {
    return app.Utils.byId(id).value;
  }

  // Recoge los campos relevantes para el preset seleccionado.
  function readPayloadValues() {
    switch (dom.type.value) {
      case "url": return { url: valueOf("payload-url") };
      case "wifi": return {
        ssid: valueOf("wifi-ssid"),
        security: valueOf("wifi-security"),
        password: valueOf("wifi-password"),
        hidden: app.Utils.byId("wifi-hidden").checked
      };
      case "email": return { to: valueOf("email-to"), subject: valueOf("email-subject"), body: valueOf("email-body") };
      case "phone": return { number: valueOf("phone-number") };
      case "sms": return { number: valueOf("sms-number"), message: valueOf("sms-message") };
      default: return { text: valueOf("payload-text") };
    }
  }

  // Recoge todas las opciones visuales del renderizador.
  function readRenderConfig(size) {
    return {
      size: size,
      foreground: valueOf("foreground-color"),
      background: valueOf("background-color"),
      eyeColor: valueOf("eye-color"),
      eyeInnerColor: valueOf("eye-inner-color"),
      transparent: app.Utils.byId("transparent-background").checked,
      moduleStyle: valueOf("module-style"),
      eyeStyle: valueOf("eye-style"),
      errorLevel: dom.level.value,
      quietZone: Number(dom.quietZone.value),
      logo: app.state.logoImage,
      logoRatio: Number(dom.logoSize.value) / 100
    };
  }

  // Muestra únicamente el formulario del preset activo.
  function updatePayloadPanel() {
    // Cambia la visibilidad de cada grupo sin destruir sus valores.
    document.querySelectorAll("[data-payload]").forEach(function togglePayloadPanel(panel) {
      panel.hidden = panel.getAttribute("data-payload") !== dom.type.value;
    });
  }

  // Oculta la contraseña cuando la red no está protegida.
  function updateWifiFields() {
    var hasPassword = dom.wifiSecurity.value !== "nopass";
    dom.wifiPasswordGroup.hidden = !hasPassword;
  }

  // Actualiza contadores y etiquetas de los controles deslizantes.
  function updateLabels(payload) {
    dom.counter.textContent = app.Utils.byteLength(payload || "") + " bytes";
    dom.capacity.textContent = "Nivel " + dom.level.value;
    dom.logoSizeOutput.textContent = dom.logoSize.value + "%";
    dom.quietZoneOutput.textContent = dom.quietZone.value;
    dom.qualityOutput.textContent = dom.quality.value + "%";
  }

  // Avisa cuando la combinación de colores tiene poco contraste.
  function updateContrastWarning(config) {
    var background = config.transparent ? "#ffffff" : config.background;
    // Compara módulos y ambas partes de los patrones con el fondo.
    var ratios = [config.foreground, config.eyeColor, config.eyeInnerColor].map(function compareQrColor(color) {
      return app.Renderer.contrastRatio(color, background);
    });
    dom.contrastWarning.hidden = Math.min.apply(Math, ratios) >= 4.5;
  }

  // Activa o desactiva todas las opciones de descarga.
  function setDownloadsEnabled(enabled) {
    // Conserva WebP desactivado cuando el navegador no lo codifica.
    dom.downloadButtons.forEach(function updateDownloadButton(button) {
      if (button.dataset.format !== "webp" || supportsWebp()) {
        button.disabled = !enabled;
      }
    });
  }

  // Detecta si el navegador puede codificar imágenes WebP.
  function supportsWebp() {
    var probe = document.createElement("canvas");
    return probe.toDataURL("image/webp").indexOf("data:image/webp") === 0;
  }

  // Limpia el canvas y devuelve el creador a su estado vacío.
  function clearPreview(message) {
    var context = dom.canvas.getContext("2d");
    context.clearRect(0, 0, dom.canvas.width, dom.canvas.height);
    dom.placeholder.hidden = false;
    currentPayload = "";
    hasGeneratedCode = false;
    setDownloadsEnabled(false);
    app.Utils.setStatus(dom.status, message || "Preparado.", "idle");
  }

  // Genera la previsualización con el contenido y diseño actuales.
  function generate(showErrors) {
    var payload;
    try {
      payload = app.Payloads.build(dom.type.value, readPayloadValues());
      var config = readRenderConfig(768);
      updateLabels(payload);
      updateContrastWarning(config);
      var matrix = app.Renderer.render(dom.canvas, payload, config);
      var version = (matrix.getModuleCount() - 17) / 4;
      currentPayload = payload;
      hasGeneratedCode = true;
      dom.placeholder.hidden = true;
      setDownloadsEnabled(true);
      dom.capacity.textContent = "Nivel " + config.errorLevel + " · versión " + version + "/40";
      app.Utils.setStatus(dom.status, "QR generado · " + app.Utils.byteLength(payload) + " bytes · Corrección " + config.errorLevel, "success");
    } catch (error) {
      updateLabels("");
      clearPreview(showErrors ? error.message : "Introduce contenido para comenzar.");
      if (showErrors) app.Utils.setStatus(dom.status, error.message, "error");
    }
  }

  // Programa una generación tras cambios rápidos del formulario.
  var scheduleGeneration = app.Utils.debounce(function refreshGeneration() {
    generate(false);
  }, 130);

  // Gestiona el envío explícito del formulario.
  function handleSubmit(event) {
    event.preventDefault();
    generate(true);
  }

  // Refresca la interfaz cuando cambia cualquier ajuste.
  function handleFormInput(event) {
    if (event.target === dom.type) updatePayloadPanel();
    if (event.target === dom.wifiSecurity) updateWifiFields();
    updateLabels(currentPayload);
    scheduleGeneration();
  }

  // Carga y valida la imagen elegida como logo central.
  async function handleLogoFile(event) {
    var file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      app.Utils.setStatus(dom.status, "El logo debe ser una imagen de hasta 5 MB.", "error");
      event.target.value = "";
      return;
    }
    try {
      app.state.logoImage = await app.Utils.loadImageFile(file);
      dom.logoSize.disabled = false;
      dom.removeLogo.disabled = false;
      dom.level.value = "H";
      generate(true);
    } catch (error) {
      app.Utils.setStatus(dom.status, error.message, "error");
    }
  }

  // Elimina el logo y conserva el resto de la configuración.
  function removeLogo() {
    app.state.logoImage = null;
    dom.logoFile.value = "";
    dom.logoSize.disabled = true;
    dom.removeLogo.disabled = true;
    generate(false);
  }

  // Restaura estado adicional después del reset nativo del formulario.
  function handleReset() {
    // Espera a que el navegador restaure los valores por defecto.
    window.setTimeout(function finishReset() {
      app.state.logoImage = null;
      dom.logoSize.disabled = true;
      dom.removeLogo.disabled = true;
      updatePayloadPanel();
      updateWifiFields();
      updateLabels("");
      clearPreview("Configuración reiniciada.");
    }, 0);
  }

  // Convierte un canvas en Blob y rechaza formatos no disponibles.
  function canvasToBlob(canvas, mime, quality) {
    // Adapta la API basada en callback para usar async/await.
    return new Promise(function createBlobPromise(resolve, reject) {
      // Resuelve únicamente cuando el formato produjo datos válidos.
      canvas.toBlob(function receiveBlob(blob) {
        if (blob) resolve(blob);
        else reject(new Error("El navegador no pudo crear este formato."));
      }, mime, quality);
    });
  }

  // Renderiza y descarga el QR en el formato seleccionado.
  async function downloadQr(event) {
    if (!hasGeneratedCode || !currentPayload) return;
    var format = event.currentTarget.dataset.format;
    var mime = "image/" + format;
    var extension = format === "jpeg" ? "jpg" : format;
    var size = Number(valueOf("export-size"));
    var quality = Number(dom.quality.value) / 100;
    var exportCanvas = document.createElement("canvas");
    var config = readRenderConfig(size);
    if (format === "jpeg" && config.transparent) {
      config.transparent = false;
      config.background = valueOf("background-color") || "#ffffff";
    }
    try {
      app.Utils.setStatus(dom.status, "Preparando " + extension.toUpperCase() + "...", "working");
      app.Renderer.render(exportCanvas, currentPayload, config);
      var blob = await canvasToBlob(exportCanvas, mime, quality);
      app.Utils.downloadBlob(blob, "hormidev-qr-" + app.Utils.timestamp() + "." + extension);
      app.Utils.setStatus(dom.status, extension.toUpperCase() + " descargado a " + size + " × " + size + ".", "success");
    } catch (error) {
      app.Utils.setStatus(dom.status, error.message, "error");
    }
  }

  // Configura el aviso del formato WebP cuando no está disponible.
  function configureWebpButton() {
    var button = document.querySelector('[data-format="webp"]');
    if (!supportsWebp()) {
      button.disabled = true;
      button.title = "Este navegador no puede exportar WebP.";
    }
  }

  // Registra los eventos y prepara el creador de QR.
  function init() {
    cacheElements();
    dom.form.addEventListener("submit", handleSubmit);
    dom.form.addEventListener("input", handleFormInput);
    dom.form.addEventListener("change", handleFormInput);
    dom.form.addEventListener("reset", handleReset);
    dom.logoFile.addEventListener("change", handleLogoFile);
    dom.removeLogo.addEventListener("click", removeLogo);
    // Conecta cada formato con el mismo exportador.
    dom.downloadButtons.forEach(function bindDownloadButton(button) {
      button.addEventListener("click", downloadQr);
    });
    updatePayloadPanel();
    updateWifiFields();
    updateLabels("");
    configureWebpButton();
    clearPreview();
  }

  app.Creator = {
    init: init,
    generate: generate,
    readRenderConfig: readRenderConfig
  };
}(window.QRTool));
