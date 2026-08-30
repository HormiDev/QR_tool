// Ejecuta pruebas integradas de generación, lectura, visor e historial.
(function runBrowserTests(app) {
  "use strict";

  var results = [];

  // Registra el resultado de una condición comprobable.
  function assert(name, condition, detail) {
    results.push({ name: name, passed: Boolean(condition), detail: detail || "" });
  }

  // Crea la configuración visual segura usada por las pruebas.
  function defaultConfig(size) {
    return {
      size: size,
      foreground: "#12151f",
      background: "#ffffff",
      eyeColor: "#6d28d9",
      eyeInnerColor: "#12151f",
      transparent: false,
      moduleStyle: "square",
      eyeStyle: "square",
      errorLevel: "H",
      quietZone: 6,
      logo: null,
      logoRatio: 0.16
    };
  }

  // Devuelve valores avanzados por defecto para cualquier formato.
  function defaultValues(text) {
    return {
      payload: text,
      text: text,
      gs1Rows: [{ ai: "01", value: "09501101530003" }, { ai: "10", value: "ABC123" }],
      includeText: true,
      includeCheck: false,
      codabarStart: "A",
      codabarStop: "B",
      scaleX: 4,
      scaleY: 4,
      barHeight: 22,
      rotation: "N",
      dataMatrixShape: "square",
      dataMatrixVersion: "",
      pdfColumns: 0,
      pdfRows: 0,
      pdfEcLevel: 3,
      pdfCompact: false,
      aztecFormat: "auto",
      aztecLayers: 0,
      aztecEcLevel: 30,
      mode: 4,
      postal: "",
      country: "",
      service: ""
    };
  }

  // Crea los casos de los 17 formatos públicos.
  function formatCases() {
    return [
      ["qrcode", "HormiDev QR Tool · 🐜"], ["ean13", "590123412345"], ["ean8", "5512345"],
      ["upca", "01234567890"], ["upce", "0123450"], ["code128", "HORMIDEV-128"],
      ["code39", "HORMI-39"], ["gs1128", "GS1"], ["itf14", "1001234500001"],
      ["codabar", "12345"], ["itf", "123456"], ["datamatrix", "Data Matrix HormiDev"],
      ["pdf417", "PDF417 HormiDev"], ["aztec", "Aztec HormiDev"], ["gs1datamatrix", "GS1"],
      ["gs1qrcode", "GS1"], ["maxicode", "MAXICODE HORMIDEV"]
    ];
  }

  // Renderiza un caso en un canvas nuevo.
  function renderCase(format, text, overrides) {
    var canvas = document.createElement("canvas");
    var values = Object.assign(defaultValues(text), overrides || {});
    var metadata = app.BarcodeGenerator.render(canvas, format, values, defaultConfig(900));
    return { canvas: canvas, metadata: metadata, values: values };
  }

  // Ejecuta un ciclo completo para cada formato anunciado.
  async function testAllRoundTrips() {
    var cases = formatCases();
    for (var index = 0; index < cases.length; index += 1) {
      var format = cases[index][0];
      var rendered = renderCase(format, cases[index][1]);
      var decoded = await app.BarcodeReader.readCanvas(rendered.canvas, format, 0);
      var samePayload = decoded.some(function matchPayload(result) {
        if (app.BarcodeFormats.get(format).gs1) return result.isGs1 && result.text === rendered.metadata.payload.replace(/[()]/g, "");
        return result.text === rendered.metadata.payload;
      });
      assert("Ciclo " + app.BarcodeFormats.get(format).label, samePayload, decoded.map(function showRead(result) { return result.text; }).join(" | ") || "Sin lectura");
    }
  }

  // Comprueba dígitos de control y validaciones lineales.
  function testLinearValidation() {
    assert("Checksum EAN-13 calculado", app.BarcodeFormats.normalizeCheckedNumber("590123412345", 12, "EAN-13") === "5901234123457");
    assert("Checksum EAN-8 calculado", app.BarcodeFormats.normalizeCheckedNumber("5512345", 7, "EAN-8") === "55123457");
    assert("Checksum UPC-A calculado", app.BarcodeFormats.normalizeCheckedNumber("01234567890", 11, "UPC-A") === "012345678905");
    assert("Checksum UPC-E expandido", app.BarcodeFormats.normalizeUpce("0123450") === "01234505");
    assert("Checksum ITF-14 calculado", app.BarcodeFormats.normalizeCheckedNumber("1001234500001", 13, "ITF-14") === "10012345000017");
    try {
      app.BarcodeFormats.normalizeCheckedNumber("5901234123458", 12, "EAN-13");
      assert("Checksum erróneo rechazado", false);
    } catch (error) {
      assert("Checksum erróneo rechazado", true);
    }
  }

  // Comprueba el editor GS1 y sus identificadores AIM.
  async function testGs1() {
    var payload = app.BarcodeFormats.buildGs1([{ ai: "01", value: "09501101530003" }, { ai: "10", value: "LOT42" }]);
    assert("GS1 guiado normaliza AIs", payload === "(01)09501101530003(10)LOT42");
    var rendered = renderCase("gs1datamatrix", "GS1", { gs1Rows: [{ ai: "01", value: "09501101530003" }, { ai: "10", value: "LOT42" }] });
    var decoded = await app.BarcodeReader.readCanvas(rendered.canvas, "gs1datamatrix", 1);
    assert("GS1 DataMatrix identificado", decoded.length === 1 && decoded[0].isGs1 && decoded[0].symbologyIdentifier === "]d2", decoded[0] && decoded[0].symbologyIdentifier);
  }

  // Genera y lee todos los modos MaxiCode seleccionados.
  async function testMaxiModes() {
    for (var mode = 2; mode <= 6; mode += 1) {
      var overrides = mode < 4
        ? { mode: mode, postal: mode === 2 ? "28013" : "A1B2C3", country: "724", service: "001", text: "ENVIO HORMIDEV" }
        : { mode: mode, text: "MAXICODE MODE " + mode };
      var rendered = renderCase("maxicode", overrides.text, overrides);
      var decoded = await app.BarcodeReader.readCanvas(rendered.canvas, "maxicode", 1);
      assert("MaxiCode modo " + mode + " genera y se lee", decoded.length === 1, decoded[0] && decoded[0].text);
    }
  }

  // Comprueba diseños QR personalizados que deben seguir siendo legibles.
  async function testCustomQr() {
    var canvas = document.getElementById("test-canvas");
    var config = defaultConfig(700);
    config.moduleStyle = "rounded";
    config.eyeStyle = "rounded";
    app.Renderer.render(canvas, "QR artístico HormiDev", config);
    var decoded = await app.BarcodeReader.readCanvas(canvas, "qrcode", 1);
    assert("QR artístico redondeado legible", decoded.length === 1 && decoded[0].text === "QR artístico HormiDev");
    config.transparent = true;
    app.Renderer.render(canvas, "QR transparente", config);
    var alpha = canvas.getContext("2d").getImageData(0, 0, 1, 1).data[3];
    assert("PNG permite fondo transparente", alpha === 0);
  }

  // Comprueba detección múltiple dentro de una sola imagen.
  async function testMultipleDetection() {
    var qr = renderCase("qrcode", "MULTI QR").canvas;
    var dataMatrix = renderCase("datamatrix", "MULTI DM").canvas;
    var combined = document.createElement("canvas");
    var context = combined.getContext("2d");
    combined.width = 1800;
    combined.height = 900;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, combined.width, combined.height);
    context.drawImage(qr, 0, 0, 900, 900);
    context.drawImage(dataMatrix, 900, 0, 900, 900);
    var decoded = await app.BarcodeReader.readCanvas(combined, "all", 0);
    assert("Imagen con varios códigos", decoded.some(function hasQr(item) { return item.text === "MULTI QR"; }) && decoded.some(function hasDm(item) { return item.text === "MULTI DM"; }), String(decoded.length));
  }

  // Comprueba lectura automática de símbolos rotados e invertidos.
  async function testTransforms() {
    var source = renderCase("qrcode", "TRANSFORM QR").canvas;
    var rotated = document.createElement("canvas");
    var rotatedContext = rotated.getContext("2d");
    rotated.width = source.height;
    rotated.height = source.width;
    rotatedContext.translate(rotated.width, 0);
    rotatedContext.rotate(Math.PI / 2);
    rotatedContext.drawImage(source, 0, 0);
    var rotatedResults = await app.BarcodeReader.readCanvas(rotated, "qrcode", 1);
    assert("Código rotado 90°", rotatedResults.length === 1 && rotatedResults[0].text === "TRANSFORM QR");

    var pixels = source.getContext("2d").getImageData(0, 0, source.width, source.height);
    for (var index = 0; index < pixels.data.length; index += 4) {
      pixels.data[index] = 255 - pixels.data[index];
      pixels.data[index + 1] = 255 - pixels.data[index + 1];
      pixels.data[index + 2] = 255 - pixels.data[index + 2];
    }
    source.getContext("2d").putImageData(pixels, 0, 0);
    var invertedResults = await app.BarcodeReader.readCanvas(source, "qrcode", 1);
    assert("Código con colores invertidos", invertedResults.length === 1 && invertedResults[0].text === "TRANSFORM QR");
  }

  // Convierte un canvas sintético en una imagen cargable por el visor.
  function canvasToImage(canvas) {
    return new Promise(function createImagePromise(resolve, reject) {
      var image = new Image();
      image.onload = function resolveImage() { resolve(image); };
      image.onerror = function rejectImage() { reject(new Error("No se pudo crear la imagen del visor.")); };
      image.src = canvas.toDataURL("image/png");
    });
  }

  // Comprueba la carga, el zoom y el desplazamiento del visor.
  async function testImageViewer() {
    var source = renderCase("qrcode", "Visor interactivo").canvas;
    var image = await canvasToImage(source);
    app.ImageViewer.init({ onViewChange: function ignoreViewChange() {} });
    app.ImageViewer.load(image);
    var viewerCanvas = document.getElementById("scan-canvas");
    var decoded = await app.BarcodeReader.readCanvas(viewerCanvas, "qrcode", 1);
    assert("Visor conserva un código legible", decoded.length === 1 && decoded[0].text === "Visor interactivo");
    var zoomControl = document.getElementById("image-zoom");
    zoomControl.value = "200";
    zoomControl.dispatchEvent(new Event("input"));
    assert("Zoom interactivo hasta 200%", document.getElementById("image-zoom-output").textContent === "200%");
  }

  // Comprueba agrupación, copia y limpieza del historial volátil.
  async function testScanHistory() {
    var entry = { text: "Código repetido", formatLabel: "QR Code", isGs1: false };
    var originalCopyText = app.Utils.copyText;
    var copiedText = "";
    app.ScanHistory.init();
    app.ScanHistory.add(entry, "imagen");
    app.ScanHistory.add(entry, "imagen");
    app.ScanHistory.add({ text: "https://example.com", formatLabel: "Data Matrix", isGs1: false }, "cámara");
    assert("Historial agrupa lecturas consecutivas", app.ScanHistory.size() === 2);
    assert("Historial muestra formato y repetición", document.getElementById("scan-history-list").textContent.indexOf("Data Matrix") > -1 && document.getElementById("scan-history-list").textContent.indexOf("×2") > -1);
    app.Utils.copyText = function captureCopiedText(value) {
      copiedText = value;
      return Promise.resolve();
    };
    try {
      var copyButtons = document.querySelectorAll(".history-copy-action");
      assert("Historial ofrece copia individual", copyButtons.length === 2 && copyButtons[0].textContent.indexOf("COPIAR") > -1);
      copiedText = "";
      copyButtons[0].click();
      await Promise.resolve();
      assert("Historial copia una entrada concreta", copiedText === "https://example.com");
      for (var index = 0; index < 23; index += 1) {
        app.ScanHistory.add({ text: "Código paginado " + index, formatLabel: "Code 128", isGs1: false }, "imagen");
      }
      assert("Historial pagina de veinte en veinte", document.getElementById("scan-history-list").children.length === 20 && !document.getElementById("history-pagination").hidden);
      copiedText = "";
      document.getElementById("history-copy-all").click();
      await Promise.resolve();
      assert("Copiar todos incluye páginas no visibles", copiedText.split("\n").length === 25 && copiedText.indexOf("Código repetido") > -1);
      document.getElementById("history-next").click();
      assert("Historial permite recorrer sus páginas", document.getElementById("scan-history-list").children.length === 5 && document.getElementById("scan-history-list").textContent.indexOf("Código repetido") > -1);
      for (var limitIndex = 23; limitIndex < 1024; limitIndex += 1) {
        app.ScanHistory.add({ text: "Código límite " + limitIndex, formatLabel: "QR Code", isGs1: false }, "imagen");
      }
      assert("Historial limita el total a mil entradas", app.ScanHistory.size() === 1000 && app.ScanHistory.allText().split("\n").length === 1000);
    } finally {
      app.Utils.copyText = originalCopyText;
    }
    app.ScanHistory.clear();
    assert("Historial se puede borrar", app.ScanHistory.size() === 0);
  }

  // Comprueba los formatos de exportación disponibles en Canvas.
  function testExports() {
    var canvas = renderCase("code128", "EXPORT-128").canvas;
    assert("Exportación PNG", canvas.toDataURL("image/png").indexOf("data:image/png") === 0);
    assert("Exportación JPEG", canvas.toDataURL("image/jpeg", 0.9).indexOf("data:image/jpeg") === 0);
    var webp = canvas.toDataURL("image/webp", 0.9);
    assert("WebP explícito o fallback PNG", webp.indexOf("data:image/webp") === 0 || webp.indexOf("data:image/png") === 0);
    assert("Dimensiones de exportación", canvas.width === 900 && canvas.height === 900);
  }

  // Publica los resultados en la página de pruebas.
  function report() {
    var list = document.getElementById("results");
    var passed = results.filter(function selectPassed(result) { return result.passed; }).length;
    results.forEach(function appendResult(result) {
      var item = document.createElement("li");
      item.className = result.passed ? "pass" : "fail";
      item.textContent = (result.passed ? "PASS · " : "FAIL · ") + result.name + (result.detail ? " — " + result.detail : "");
      list.appendChild(item);
    });
    document.getElementById("summary").textContent = passed + "/" + results.length + " pruebas superadas.";
    document.title = (passed === results.length ? "PASS" : "FAIL") + " · HormiDev QR Tool";
    document.body.dataset.testsComplete = "true";
  }

  // Ejecuta el conjunto completo sin frameworks externos.
  async function run() {
    try {
      testLinearValidation();
      await testAllRoundTrips();
      await testGs1();
      await testMaxiModes();
      await testCustomQr();
      await testMultipleDetection();
      await testTransforms();
      await testImageViewer();
      await testScanHistory();
      testExports();
      assert("Contraste bajo detectado", app.Renderer.contrastRatio("#777777", "#888888") < 1.5);
    } catch (error) {
      assert("Ejecución del banco", false, error.stack || error.message);
    }
    report();
  }

  run();
}(window.QRTool));
