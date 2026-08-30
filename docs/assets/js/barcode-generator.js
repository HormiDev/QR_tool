// Unifica la generación artística de QR y los símbolos estándar de bwip-js.
(function defineBarcodeGenerator(app, global) {
  "use strict";

  // Elimina el prefijo hexadecimal que bwip-js no utiliza.
  function bwipColor(value) {
    return String(value || "#000000").replace("#", "");
  }

  // Construye y valida el payload adecuado para cada familia.
  function buildPayload(format, values) {
    var definition = app.BarcodeFormats.get(format);
    if (format === "qrcode") return { payload: values.payload, mode: null };
    if (definition.gs1) return { payload: app.BarcodeFormats.buildGs1(values.gs1Rows), mode: null };
    if (format === "maxicode") return app.BarcodeFormats.buildMaxiCode(values);
    if (definition.group === "linear") return { payload: app.BarcodeFormats.buildLinear(format, values), mode: null };
    var text = String(values.text || "").trim();
    if (!text) throw new Error("Introduce contenido para generar el código.");
    return { payload: text, mode: null };
  }

  // Añade opciones avanzadas específicas de la simbología.
  function addFormatOptions(options, format, values, built) {
    if (format === "code39" || format === "itf") {
      options.includecheck = Boolean(values.includeCheck);
      options.includecheckintext = Boolean(values.includeCheck && values.includeText);
    }
    if (format === "datamatrix" || format === "gs1datamatrix") {
      options.format = values.dataMatrixShape || "square";
      if (values.dataMatrixVersion) options.version = values.dataMatrixVersion;
    }
    if (format === "pdf417") {
      options.bcid = values.pdfCompact ? "pdf417compact" : "pdf417";
      options.eclevel = Number(values.pdfEcLevel);
      if (Number(values.pdfColumns)) options.columns = Number(values.pdfColumns);
      if (Number(values.pdfRows)) options.rows = Number(values.pdfRows);
    }
    if (format === "aztec") {
      options.format = values.aztecFormat === "auto"
        ? (app.Utils.byteLength(built.payload) <= 32 ? "compact" : "full")
        : (values.aztecFormat || "full");
      options.eclevel = Number(values.aztecEcLevel);
      if (Number(values.aztecLayers)) options.layers = Number(values.aztecLayers);
    }
    if (format === "maxicode") options.mode = built.mode;
  }

  // Crea las opciones comunes aceptadas por el renderizador estándar.
  function createBwipOptions(format, built, values, config) {
    var definition = app.BarcodeFormats.get(format);
    var options = {
      bcid: definition.bcid,
      text: built.payload,
      scaleX: Number(values.scaleX || 3),
      scaleY: Number(values.scaleY || 3),
      rotate: values.rotation || "N",
      paddingwidth: Number(config.quietZone || 4),
      paddingheight: Number(config.quietZone || 4),
      barcolor: bwipColor(config.foreground)
    };
    if (!config.transparent) options.backgroundcolor = bwipColor(config.background);
    if (definition.group === "linear") {
      options.height = Number(values.barHeight || 18);
      options.includetext = Boolean(values.includeText);
      options.textcolor = bwipColor(config.foreground);
      options.textxalign = "center";
    }
    addFormatOptions(options, format, values, built);
    return options;
  }

  // Ajusta el símbolo natural dentro del canvas final sin deformarlo.
  function fitCanvas(source, target, config) {
    var size = Number(config.size);
    var inset = Math.max(8, Math.round(size * 0.025));
    var available = size - inset * 2;
    var ratio = Math.min(available / source.width, available / source.height);
    var width = Math.max(1, Math.floor(source.width * ratio));
    var height = Math.max(1, Math.floor(source.height * ratio));
    var context = target.getContext("2d", { alpha: true });
    target.width = size;
    target.height = size;
    context.clearRect(0, 0, size, size);
    if (!config.transparent) {
      context.fillStyle = config.background;
      context.fillRect(0, 0, size, size);
    }
    context.imageSmoothingEnabled = false;
    context.drawImage(source, Math.round((size - width) / 2), Math.round((size - height) / 2), width, height);
    return { width: width, height: height };
  }

  // Renderiza un formato estándar mediante la copia local de bwip-js.
  function renderStandard(canvas, format, built, values, config) {
    if (!global.bwipjs) throw new Error("El motor de códigos de barras no está disponible.");
    var source = document.createElement("canvas");
    var options = createBwipOptions(format, built, values, config);
    global.bwipjs.toCanvas(source, options);
    var fitted = fitCanvas(source, canvas, config);
    return {
      engine: "bwip-js",
      payload: built.payload,
      symbolWidth: fitted.width,
      symbolHeight: fitted.height,
      options: options
    };
  }

  // Renderiza cualquier formato y devuelve metadatos homogéneos.
  function render(canvas, format, values, config) {
    var built = buildPayload(format, values);
    if (!built.payload) throw new Error("Introduce contenido para generar el código.");
    if (format !== "qrcode") return renderStandard(canvas, format, built, values, config);
    var matrix = app.Renderer.render(canvas, built.payload, config);
    return {
      engine: "qrcode-generator",
      payload: built.payload,
      version: (matrix.getModuleCount() - 17) / 4,
      options: config
    };
  }

  app.BarcodeGenerator = {
    buildPayload: buildPayload,
    createBwipOptions: createBwipOptions,
    render: render
  };
}(window.QRTool, window));
