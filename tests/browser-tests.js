// Ejecuta las pruebas integradas dentro de un navegador real.
(function runBrowserTests(app, global) {
  "use strict";

  var results = [];

  // Registra el resultado de una condición comprobable.
  function assert(name, condition, detail) {
    results.push({ name: name, passed: Boolean(condition), detail: detail || "" });
  }

  // Crea la configuración visual segura usada en las pruebas.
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
      quietZone: 4,
      logo: null,
      logoRatio: 0.16
    };
  }

  // Lee el QR dibujado en el canvas de pruebas.
  function decodeCanvas(canvas) {
    var context = canvas.getContext("2d");
    var pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return global.jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: "attemptBoth" });
  }

  // Crea un logo sintético para verificar la protección central.
  function createTestLogo() {
    var logo = document.createElement("canvas");
    var context = logo.getContext("2d");
    logo.width = 96;
    logo.height = 96;
    context.fillStyle = "#8b5cf6";
    context.fillRect(0, 0, 96, 96);
    context.fillStyle = "#a3e635";
    context.fillRect(28, 18, 40, 60);
    return logo;
  }

  // Ejecuta pruebas de formatos de contenido guiado.
  function testPayloads() {
    assert("Texto Unicode", app.Payloads.build("text", { text: "¡Hola, hormiga! 🐜" }) === "¡Hola, hormiga! 🐜");
    assert("URL con HTTPS automático", app.Payloads.build("url", { url: "example.com" }).indexOf("https://example.com") === 0);
    assert("Wi-Fi escapa separadores", app.Payloads.build("wifi", { ssid: "Lab;42", security: "WPA", password: "a:b", hidden: true }).indexOf("S:Lab\\;42;P:a\\:b") > -1);
    assert("Email guiado", app.Payloads.build("email", { to: "qr@example.com", subject: "Hola", body: "Test" }).indexOf("mailto:qr@example.com?") === 0);
    assert("Teléfono guiado", app.Payloads.build("phone", { number: "+34 600" }) === "tel:+34 600");
    assert("SMS guiado", app.Payloads.build("sms", { number: "+34600", message: "Hola" }) === "SMSTO:+34600:Hola");
  }

  // Comprueba un ciclo completo de generación y lectura.
  function testRoundTrip() {
    var canvas = document.getElementById("test-canvas");
    var payload = "HormiDev QR Tool · offline · 🐜";
    app.Renderer.render(canvas, payload, defaultConfig(640));
    var decoded = decodeCanvas(canvas);
    assert("Ciclo generar → escanear", decoded && decoded.data === payload, decoded ? decoded.data : "Sin lectura");
    assert("Exportación PNG disponible", canvas.toDataURL("image/png").indexOf("data:image/png") === 0);
    assert("Exportación JPEG disponible", canvas.toDataURL("image/jpeg", 0.9).indexOf("data:image/jpeg") === 0);
    var webp = canvas.toDataURL("image/webp", 0.9);
    assert("WebP detectado o degradado de forma explícita", webp.indexOf("data:image/webp") === 0 || webp.indexOf("data:image/png") === 0);
  }

  // Comprueba diseños personalizados que deben seguir siendo legibles.
  function testCustomDesigns() {
    var canvas = document.getElementById("test-canvas");
    var payload = "Personalización segura";
    var rounded = defaultConfig(640);
    rounded.moduleStyle = "rounded";
    rounded.eyeStyle = "rounded";
    app.Renderer.render(canvas, payload, rounded);
    var roundedResult = decodeCanvas(canvas);
    assert("Diseño redondeado legible", roundedResult && roundedResult.data === payload);

    var branded = defaultConfig(640);
    branded.logo = createTestLogo();
    app.Renderer.render(canvas, payload, branded);
    var brandedResult = decodeCanvas(canvas);
    assert("Logo central legible con corrección H", brandedResult && brandedResult.data === payload);

    var dotted = defaultConfig(640);
    dotted.moduleStyle = "dots";
    app.Renderer.render(canvas, payload, dotted);
    var dottedResult = decodeCanvas(canvas);
    assert("Diseño circular legible", dottedResult && dottedResult.data === payload);

    var transparent = defaultConfig(640);
    transparent.transparent = true;
    app.Renderer.render(canvas, payload, transparent);
    var transparentPixels = canvas.getContext("2d").getImageData(0, 0, 1, 1).data;
    assert("Fondo PNG realmente transparente", transparentPixels[3] === 0);
  }

  // Comprueba el cálculo preventivo de contraste.
  function testContrast() {
    assert("Contraste alto aceptado", app.Renderer.contrastRatio("#000000", "#ffffff") > 20);
    assert("Contraste bajo detectado", app.Renderer.contrastRatio("#777777", "#888888") < 1.5);
  }

  // Convierte un canvas sintético en una imagen equivalente a una subida.
  function canvasToImage(canvas) {
    return new Promise(function createImagePromise(resolve, reject) {
      var image = new Image();
      // Entrega la imagen cuando el navegador termina de decodificarla.
      image.onload = function resolveImage() {
        resolve(image);
      };
      // Informa de un fallo inesperado en la imagen de prueba.
      image.onerror = function rejectImage() {
        reject(new Error("No se pudo crear la imagen del visor."));
      };
      image.src = canvas.toDataURL("image/png");
    });
  }

  // Comprueba la carga y el zoom del visor interactivo de imágenes.
  async function testImageViewer() {
    var source = document.createElement("canvas");
    var qrCanvas = document.createElement("canvas");
    source.width = 1200;
    source.height = 900;
    var context = source.getContext("2d");
    context.fillStyle = "#d7dbe4";
    context.fillRect(0, 0, source.width, source.height);
    app.Renderer.render(qrCanvas, "Visor interactivo", defaultConfig(360));
    context.drawImage(qrCanvas, 720, 420, 360, 360);
    var image = await canvasToImage(source);
    // Evita reescaneos asíncronos durante esta comprobación aislada.
    app.ImageViewer.init({ onViewChange: function ignoreViewChange() {} });
    app.ImageViewer.load(image);
    var viewerCanvas = document.getElementById("scan-canvas");
    var initialCode = decodeCanvas(viewerCanvas);
    assert("Visor carga y conserva un QR legible", initialCode && initialCode.data === "Visor interactivo");
    var zoomControl = document.getElementById("image-zoom");
    zoomControl.value = "200";
    zoomControl.dispatchEvent(new Event("input"));
    assert("Zoom interactivo hasta 200%", document.getElementById("image-zoom-output").textContent === "200%");
    assert("Controles del visor visibles", !document.getElementById("image-tools").hidden);
  }

  // Comprueba el límite, agrupación y limpieza del historial volátil.
  function testScanHistory() {
    app.ScanHistory.init();
    app.ScanHistory.add("Código repetido", "imagen", 2);
    app.ScanHistory.add("Código repetido", "imagen", 2);
    app.ScanHistory.add("https://example.com", "cámara", 3);
    assert("Historial agrupa lecturas consecutivas", app.ScanHistory.size() === 2);
    assert("Historial muestra contador de repetición", document.getElementById("scan-history-list").textContent.indexOf("×2") > -1);
    for (var index = 0; index < 10; index += 1) {
      app.ScanHistory.add("Código " + index, "imagen", 1);
    }
    assert("Historial conserva como máximo 8 entradas", app.ScanHistory.size() === 8);
    app.ScanHistory.clear();
    assert("Historial se puede borrar", app.ScanHistory.size() === 0 && !document.getElementById("history-empty").hidden);
  }

  // Publica los resultados en la página de pruebas.
  function report() {
    var list = document.getElementById("results");
    // Cuenta únicamente las aserciones satisfactorias.
    var passed = results.filter(function selectPassed(result) {
      return result.passed;
    }).length;
    // Añade una fila visual por cada aserción.
    results.forEach(function appendResult(result) {
      var item = document.createElement("li");
      item.className = result.passed ? "pass" : "fail";
      item.textContent = (result.passed ? "PASS · " : "FAIL · ") + result.name + (result.detail ? " — " + result.detail : "");
      list.appendChild(item);
    });
    document.getElementById("summary").textContent = passed + "/" + results.length + " pruebas superadas.";
    document.title = (passed === results.length ? "PASS" : "FAIL") + " · HormiDev QR Tool";
  }

  // Ejecuta el conjunto completo sin depender de frameworks.
  async function run() {
    try {
      testPayloads();
      testRoundTrip();
      testCustomDesigns();
      testContrast();
      await testImageViewer();
      testScanHistory();
    } catch (error) {
      assert("Ejecución del banco", false, error.message);
    }
    report();
  }

  run();
}(window.QRTool, window));
