// Coordina los editores avanzados, la previsualización y la exportación.
(function defineCreator(app) {
  "use strict";

  var dom = {};
  var currentPayload = "";
  var currentValues = null;
  var hasGeneratedCode = false;

  // Guarda las referencias DOM usadas por el creador.
  function cacheElements() {
    dom.form = app.Utils.byId("code-form");
    dom.format = app.Utils.byId("barcode-format");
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
    dom.qrEditor = app.Utils.byId("qr-content-editor");
    dom.standardEditor = app.Utils.byId("standard-content-editor");
    dom.gs1Editor = app.Utils.byId("gs1-content-editor");
    dom.maxiEditor = app.Utils.byId("maxicode-content-editor");
    dom.qrDesign = app.Utils.byId("qr-design-options");
    dom.standardDesign = app.Utils.byId("standard-design-options");
    dom.linearDesign = app.Utils.byId("linear-design-options");
    dom.logoSettings = app.Utils.byId("logo-settings");
    dom.maxiStructured = app.Utils.byId("maxicode-structured-fields");
    dom.checksumOption = app.Utils.byId("checksum-option");
    dom.genericLabel = app.Utils.byId("barcode-text-label");
    dom.genericInput = app.Utils.byId("barcode-text");
    dom.genericExample = app.Utils.byId("barcode-format-example");
    dom.formatHelp = app.Utils.byId("format-help");
    dom.downloadButtons = Array.prototype.slice.call(document.querySelectorAll("[data-format]"));
  }

  // Obtiene el valor de un campo a partir de su identificador.
  function valueOf(id) {
    return app.Utils.byId(id).value;
  }

  // Recoge los campos del preset QR seleccionado.
  function readQrPayloadValues() {
    switch (dom.type.value) {
      case "url": return { url: valueOf("payload-url") };
      case "wifi": return { ssid: valueOf("wifi-ssid"), security: valueOf("wifi-security"), password: valueOf("wifi-password"), hidden: app.Utils.byId("wifi-hidden").checked };
      case "email": return { to: valueOf("email-to"), subject: valueOf("email-subject"), body: valueOf("email-body") };
      case "phone": return { number: valueOf("phone-number") };
      case "sms": return { number: valueOf("sms-number"), message: valueOf("sms-message") };
      default: return { text: valueOf("payload-text") };
    }
  }

  // Recoge todas las opciones de contenido y simbología.
  function readGeneratorValues() {
    var format = dom.format.value;
    return {
      payload: format === "qrcode" ? app.Payloads.build(dom.type.value, readQrPayloadValues()) : "",
      text: format === "maxicode" ? valueOf("maxicode-text") : valueOf("barcode-text"),
      gs1Rows: app.Gs1Editor.readRows(),
      includeText: app.Utils.byId("include-text").checked,
      includeCheck: app.Utils.byId("include-check").checked,
      codabarStart: valueOf("codabar-start"),
      codabarStop: valueOf("codabar-stop"),
      scaleX: valueOf("barcode-scale-x"),
      scaleY: valueOf("barcode-scale-y"),
      barHeight: valueOf("bar-height"),
      rotation: valueOf("barcode-rotation"),
      dataMatrixShape: valueOf("datamatrix-shape"),
      dataMatrixVersion: valueOf("datamatrix-version"),
      pdfColumns: valueOf("pdf-columns"),
      pdfRows: valueOf("pdf-rows"),
      pdfEcLevel: valueOf("pdf-ec-level"),
      pdfCompact: app.Utils.byId("pdf-compact").checked,
      aztecFormat: valueOf("aztec-format"),
      aztecLayers: valueOf("aztec-layers"),
      aztecEcLevel: valueOf("aztec-ec-level"),
      mode: valueOf("maxicode-mode"),
      postal: valueOf("maxicode-postal"),
      country: valueOf("maxicode-country"),
      service: valueOf("maxicode-service")
    };
  }

  // Recoge las opciones visuales comunes y artísticas de QR.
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

  // Muestra únicamente el formulario del preset QR activo.
  function updatePayloadPanel() {
    document.querySelectorAll("[data-payload]").forEach(function togglePayloadPanel(panel) {
      panel.hidden = panel.getAttribute("data-payload") !== dom.type.value;
    });
  }

  // Oculta la contraseña cuando la red no está protegida.
  function updateWifiFields() {
    dom.wifiPasswordGroup.hidden = dom.wifiSecurity.value === "nopass";
  }

  // Muestra los campos estructurados solo en MaxiCode 2 y 3.
  function updateMaxiFields() {
    var mode = Number(valueOf("maxicode-mode"));
    var structured = mode < 4;
    var postal = app.Utils.byId("maxicode-postal");
    var postalExample = app.Utils.byId("maxicode-postal-example");
    var message = app.Utils.byId("maxicode-text");
    var messageExample = app.Utils.byId("maxicode-message-example");
    dom.maxiStructured.hidden = !structured;
    app.Utils.byId("maxicode-postal-label").textContent = mode === 2 ? "Código postal numérico" : "Código postal alfanumérico";
    postal.placeholder = mode === 2 ? "Ej.: 28013" : "Ej.: A1B2C3";
    postal.inputMode = mode === 2 ? "numeric" : "text";
    postal.maxLength = mode === 2 ? 9 : 6;
    postalExample.textContent = mode === 2 ? "Hasta 9 dígitos · Ej.: 28013" : "Hasta 6 letras, números o espacios · Ej.: A1B2C3";
    message.placeholder = structured ? "Ej.: ENVÍO HORMIDEV" : "Ej.: MENSAJE MODO " + mode;
    messageExample.textContent = structured ? "Mensaje secundario del envío · Ej.: ENVÍO HORMIDEV" : "Contenido libre especializado · Ej.: MENSAJE MODO " + mode;
  }

  // Presenta el patrón y un ejemplo válido para la simbología restringida.
  function updateFormatExample(definition) {
    var hasExample = Boolean(definition.inputHint);
    dom.genericInput.placeholder = definition.inputExample ? "Ej.: " + definition.inputExample : "Introduce los datos del símbolo";
    dom.genericExample.textContent = hasExample ? "FORMATO · " + definition.inputHint : "";
    dom.genericExample.hidden = !hasExample;
  }

  // Limita las capas manuales cuando se selecciona Aztec compacto.
  function updateAztecFields() {
    var layers = app.Utils.byId("aztec-layers");
    layers.max = valueOf("aztec-format") === "compact" ? "4" : "32";
    if (Number(layers.value) > Number(layers.max)) layers.value = layers.max;
  }

  // Alterna los editores y ajustes relevantes para el formato actual.
  function updateFormatInterface() {
    var format = dom.format.value;
    var definition = app.BarcodeFormats.get(format);
    var isQr = format === "qrcode";
    var isGs1 = Boolean(definition.gs1);
    var isMaxi = format === "maxicode";
    dom.qrEditor.hidden = !isQr;
    dom.standardEditor.hidden = isQr || isGs1 || isMaxi;
    dom.gs1Editor.hidden = !isGs1;
    dom.maxiEditor.hidden = !isMaxi;
    dom.qrDesign.hidden = !isQr;
    dom.standardDesign.hidden = isQr;
    dom.linearDesign.hidden = definition.group !== "linear";
    dom.logoSettings.hidden = !isQr;
    dom.checksumOption.hidden = format !== "code39" && format !== "itf";
    document.querySelectorAll("[data-format-options]").forEach(function toggleSpecificOptions(panel) {
      panel.hidden = panel.getAttribute("data-format-options").split(" ").indexOf(format) === -1;
    });
    dom.genericLabel.textContent = definition.group === "linear" ? "Datos de " + definition.label : "Contenido de " + definition.label;
    dom.formatHelp.textContent = definition.label + " · " + (definition.group === "linear" ? "código de barras 1D" : "código bidimensional 2D");
    updateFormatExample(definition);
    updateMaxiFields();
    updateAztecFields();
  }

  // Actualiza contadores y etiquetas de controles deslizantes.
  function updateLabels(payload) {
    dom.counter.textContent = app.Utils.byteLength(payload || "") + " bytes";
    dom.capacity.textContent = app.BarcodeFormats.get(dom.format.value).label;
    dom.logoSizeOutput.textContent = dom.logoSize.value + "%";
    dom.quietZoneOutput.textContent = dom.quietZone.value;
    dom.qualityOutput.textContent = dom.quality.value + "%";
    app.Utils.byId("bar-height-output").textContent = valueOf("bar-height") + " mm";
    app.Utils.byId("aztec-ec-output").textContent = valueOf("aztec-ec-level") + "%";
  }

  // Avisa cuando los colores tienen poco contraste.
  function updateContrastWarning(config) {
    var background = config.transparent ? "#ffffff" : config.background;
    var colors = dom.format.value === "qrcode" ? [config.foreground, config.eyeColor, config.eyeInnerColor] : [config.foreground];
    var ratios = colors.map(function compareSymbolColor(color) { return app.Renderer.contrastRatio(color, background); });
    dom.contrastWarning.hidden = Math.min.apply(Math, ratios) >= 4.5;
  }

  // Activa o desactiva todas las opciones de descarga.
  function setDownloadsEnabled(enabled) {
    dom.downloadButtons.forEach(function updateDownloadButton(button) {
      if (button.dataset.format !== "webp" || supportsWebp()) button.disabled = !enabled;
    });
  }

  // Detecta si el navegador puede codificar imágenes WebP.
  function supportsWebp() {
    var probe = document.createElement("canvas");
    return probe.toDataURL("image/webp").indexOf("data:image/webp") === 0;
  }

  // Limpia el canvas y devuelve el creador al estado vacío.
  function clearPreview(message) {
    dom.canvas.getContext("2d").clearRect(0, 0, dom.canvas.width, dom.canvas.height);
    dom.placeholder.hidden = false;
    currentPayload = "";
    currentValues = null;
    hasGeneratedCode = false;
    setDownloadsEnabled(false);
    app.Utils.setStatus(dom.status, message || "Preparado.", "idle");
  }

  // Genera la previsualización con contenido y diseño actuales.
  function generate(showErrors) {
    try {
      var values = readGeneratorValues();
      var config = readRenderConfig(768);
      var metadata = app.BarcodeGenerator.render(dom.canvas, dom.format.value, values, config);
      currentPayload = metadata.payload;
      currentValues = values;
      hasGeneratedCode = true;
      dom.placeholder.hidden = true;
      setDownloadsEnabled(true);
      updateLabels(metadata.payload);
      updateContrastWarning(config);
      if (metadata.version) dom.capacity.textContent += " · versión " + metadata.version + "/40";
      app.Utils.setStatus(dom.status, app.BarcodeFormats.get(dom.format.value).label + " generado · " + app.Utils.byteLength(metadata.payload) + " bytes", "success");
    } catch (error) {
      updateLabels("");
      clearPreview(showErrors ? error.message : "Introduce contenido válido para comenzar.");
      if (showErrors) app.Utils.setStatus(dom.status, error.message, "error");
    }
  }

  // Programa una generación tras cambios rápidos del formulario.
  var scheduleGeneration = app.Utils.debounce(function refreshGeneration() { generate(false); }, 150);

  // Gestiona el envío explícito del formulario.
  function handleSubmit(event) {
    event.preventDefault();
    generate(true);
  }

  // Refresca interfaz y previsualización al editar el formulario.
  function handleFormInput(event) {
    if (event.target === dom.format) updateFormatInterface();
    if (event.target === dom.type) updatePayloadPanel();
    if (event.target === dom.wifiSecurity) updateWifiFields();
    if (event.target.id === "maxicode-mode") updateMaxiFields();
    if (event.target.id === "aztec-format") updateAztecFields();
    hasGeneratedCode = false;
    setDownloadsEnabled(false);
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

  // Elimina el logo conservando el resto de la configuración.
  function removeLogo() {
    app.state.logoImage = null;
    dom.logoFile.value = "";
    dom.logoSize.disabled = true;
    dom.removeLogo.disabled = true;
    generate(false);
  }

  // Restaura estado adicional después del reset nativo.
  function handleReset() {
    window.setTimeout(function finishReset() {
      app.state.logoImage = null;
      dom.logoSize.disabled = true;
      dom.removeLogo.disabled = true;
      app.Gs1Editor.reset();
      updatePayloadPanel();
      updateWifiFields();
      updateFormatInterface();
      updateLabels("");
      clearPreview("Configuración reiniciada.");
    }, 0);
  }

  // Convierte un canvas en Blob y rechaza formatos no disponibles.
  function canvasToBlob(canvas, mime, quality) {
    return new Promise(function createBlobPromise(resolve, reject) {
      canvas.toBlob(function receiveBlob(blob) {
        if (blob) resolve(blob);
        else reject(new Error("El navegador no pudo crear este formato."));
      }, mime, quality);
    });
  }

  // Renderiza y descarga el símbolo en el formato seleccionado.
  async function downloadCode(event) {
    if (!hasGeneratedCode || !currentPayload || !currentValues) return;
    var imageFormat = event.currentTarget.dataset.format;
    var mime = "image/" + imageFormat;
    var extension = imageFormat === "jpeg" ? "jpg" : imageFormat;
    var size = Number(valueOf("export-size"));
    var quality = Number(dom.quality.value) / 100;
    var exportCanvas = document.createElement("canvas");
    var config = readRenderConfig(size);
    if (imageFormat === "jpeg" && config.transparent) {
      config.transparent = false;
      config.background = valueOf("background-color") || "#ffffff";
    }
    try {
      app.Utils.setStatus(dom.status, "Preparando " + extension.toUpperCase() + "...", "working");
      app.BarcodeGenerator.render(exportCanvas, dom.format.value, currentValues, config);
      var blob = await canvasToBlob(exportCanvas, mime, quality);
      var slug = dom.format.value.replace(/[^a-z0-9]+/g, "-");
      app.Utils.downloadBlob(blob, "hormidev-" + slug + "-" + app.Utils.timestamp() + "." + extension);
      app.Utils.setStatus(dom.status, extension.toUpperCase() + " descargado a " + size + " × " + size + ".", "success");
    } catch (error) {
      app.Utils.setStatus(dom.status, error.message, "error");
    }
  }

  // Configura el aviso de WebP cuando no está disponible.
  function configureWebpButton() {
    var button = document.querySelector('[data-format="webp"]');
    if (!supportsWebp()) {
      button.disabled = true;
      button.title = "Este navegador no puede exportar WebP.";
    }
  }

  // Registra eventos y prepara el creador multiformato.
  function init() {
    cacheElements();
    app.Gs1Editor.init();
    dom.form.addEventListener("submit", handleSubmit);
    dom.form.addEventListener("input", handleFormInput);
    dom.form.addEventListener("change", handleFormInput);
    dom.form.addEventListener("reset", handleReset);
    dom.logoFile.addEventListener("change", handleLogoFile);
    dom.removeLogo.addEventListener("click", removeLogo);
    dom.downloadButtons.forEach(function bindDownloadButton(button) { button.addEventListener("click", downloadCode); });
    updatePayloadPanel();
    updateWifiFields();
    updateFormatInterface();
    updateLabels("");
    configureWebpButton();
    clearPreview();
  }

  app.Creator = {
    init: init,
    generate: generate,
    readRenderConfig: readRenderConfig,
    readGeneratorValues: readGeneratorValues
  };
}(window.QRTool));
