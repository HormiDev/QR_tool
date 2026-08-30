// Registra la lectura desde archivos y dispositivos de cámara.
(function defineScanner(app, global) {
  "use strict";

  var dom = {};
  var lastFrameTime = 0;
  var lastCameraResult = "";

  // Guarda las referencias DOM usadas por el escáner.
  function cacheElements() {
    dom.file = app.Utils.byId("scan-file");
    dom.dropZone = app.Utils.byId("drop-zone");
    dom.cameraSelect = app.Utils.byId("camera-select");
    dom.cameraOptions = app.Utils.byId("camera-options");
    dom.startButton = app.Utils.byId("camera-start");
    dom.stopButton = app.Utils.byId("camera-stop");
    dom.video = app.Utils.byId("camera-video");
    dom.canvas = app.Utils.byId("scan-canvas");
    dom.placeholder = app.Utils.byId("scan-placeholder");
    dom.status = app.Utils.byId("scan-status");
    dom.result = app.Utils.byId("scan-result");
    dom.resultText = app.Utils.byId("result-text");
    dom.resultVersion = app.Utils.byId("result-version");
    dom.copyButton = app.Utils.byId("copy-result");
    dom.copyFeedback = app.Utils.byId("copy-feedback");
    dom.openLink = app.Utils.byId("open-result");
  }

  // Ajusta el canvas a la imagen sin exceder el límite de proceso.
  function fitDimensions(width, height, maximum) {
    var ratio = Math.min(1, maximum / Math.max(width, height));
    return {
      width: Math.max(1, Math.round(width * ratio)),
      height: Math.max(1, Math.round(height * ratio))
    };
  }

  // Decodifica los píxeles actuales del canvas con soporte de inversión.
  function decodeCanvas() {
    var context = dom.canvas.getContext("2d", { willReadFrequently: true });
    var imageData = context.getImageData(0, 0, dom.canvas.width, dom.canvas.height);
    return global.jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });
  }

  // Dibuja el contorno localizado alrededor del QR de una imagen.
  function drawLocation(code) {
    if (!code || !code.location) return;
    var context = dom.canvas.getContext("2d");
    var points = [
      code.location.topLeftCorner,
      code.location.topRightCorner,
      code.location.bottomRightCorner,
      code.location.bottomLeftCorner
    ];
    context.save();
    context.strokeStyle = "#a3e635";
    context.lineWidth = Math.max(3, dom.canvas.width / 220);
    context.shadowBlur = 8;
    context.shadowColor = "#a3e635";
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    // Une las esquinas restantes del contorno localizado.
    points.slice(1).forEach(function addOutlinePoint(point) {
      context.lineTo(point.x, point.y);
    });
    context.closePath();
    context.stroke();
    context.restore();
  }

  // Presenta un resultado y habilita acciones apropiadas a su contenido.
  function showResult(code, source) {
    dom.result.hidden = false;
    dom.resultText.value = code.data;
    dom.resultVersion.textContent = "QR versión " + code.version + " · " + source;
    dom.copyFeedback.textContent = "";
    if (app.Utils.isHttpUrl(code.data)) {
      dom.openLink.href = code.data;
      dom.openLink.hidden = false;
    } else {
      dom.openLink.removeAttribute("href");
      dom.openLink.hidden = true;
    }
    app.Utils.setStatus(dom.status, "Código QR detectado correctamente.", "success");
  }

  // Limpia el resultado antes de iniciar un análisis nuevo.
  function clearResult() {
    dom.result.hidden = true;
    dom.resultText.value = "";
    dom.openLink.hidden = true;
    dom.copyFeedback.textContent = "";
  }

  // Analiza únicamente el encuadre visible después de zoom o arrastre.
  function scanCurrentView(showNotFound) {
    if (!app.ImageViewer.hasImage() || app.state.cameraStream) return;
    clearResult();
    app.ImageViewer.render();
    var code = decodeCanvas();
    if (code) {
      drawLocation(code);
      showResult(code, "vista ajustada");
      return;
    }
    var message = showNotFound
      ? "No se encontró un QR en esta vista. Amplía y arrastra la imagen para centrarlo."
      : "Ajusta el zoom o desplaza la imagen para centrar el QR dentro del visor.";
    app.Utils.setStatus(dom.status, message, showNotFound ? "error" : "idle");
  }

  // Procesa una imagen subida y muestra su primer código QR.
  async function scanImageFile(file) {
    if (!file) return;
    clearResult();
    stopCamera(true);
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
      app.Utils.setStatus(dom.status, "Selecciona una imagen válida de hasta 20 MB.", "error");
      return;
    }
    try {
      app.Utils.setStatus(dom.status, "Analizando imagen...", "working");
      var image = await app.Utils.loadImageFile(file);
      app.ImageViewer.load(image);
      dom.canvas.hidden = false;
      dom.placeholder.hidden = true;
      scanCurrentView(true);
    } catch (error) {
      app.Utils.setStatus(dom.status, error.message || "No se pudo analizar la imagen.", "error");
    } finally {
      dom.file.value = "";
    }
  }

  // Copia el resultado usando la API moderna o un fallback compatible.
  async function copyResult() {
    if (!dom.resultText.value) return;
    try {
      if (navigator.clipboard && global.isSecureContext) {
        await navigator.clipboard.writeText(dom.resultText.value);
      } else {
        dom.resultText.focus();
        dom.resultText.select();
        document.execCommand("copy");
      }
      dom.copyFeedback.textContent = "¡COPIADO!";
    } catch (error) {
      dom.copyFeedback.textContent = "No se pudo copiar";
    }
  }

  // Traduce errores de cámara a mensajes comprensibles.
  function cameraErrorMessage(error) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") return "Permiso de cámara denegado. Usa una imagen o revisa los permisos del navegador.";
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") return "No se encontró ninguna cámara disponible.";
    if (error.name === "NotReadableError") return "La cámara está siendo usada por otra aplicación.";
    if (!navigator.mediaDevices) return "La cámara no está disponible aquí. Abre la app mediante HTTPS o localhost.";
    return "No se pudo iniciar la cámara: " + (error.message || error.name);
  }

  // Actualiza el selector con las cámaras que permite ver el navegador.
  async function refreshCameraList() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    var devices = await navigator.mediaDevices.enumerateDevices();
    // Conserva únicamente entradas de vídeo.
    var cameras = devices.filter(function selectVideoInputs(device) {
      return device.kind === "videoinput";
    });
    var activeTrack = app.state.cameraStream && app.state.cameraStream.getVideoTracks()[0];
    var activeId = activeTrack && activeTrack.getSettings ? activeTrack.getSettings().deviceId : "";
    dom.cameraSelect.innerHTML = "";
    // Añade una opción legible para cada dispositivo encontrado.
    cameras.forEach(function appendCamera(camera, index) {
      var option = document.createElement("option");
      option.value = camera.deviceId;
      option.textContent = camera.label || "Cámara " + (index + 1);
      option.selected = camera.deviceId === activeId;
      dom.cameraSelect.appendChild(option);
    });
    if (!cameras.length) {
      var emptyOption = document.createElement("option");
      emptyOption.textContent = "No hay cámaras disponibles";
      emptyOption.value = "";
      dom.cameraSelect.appendChild(emptyOption);
    }
  }

  // Construye las restricciones adecuadas para la cámara seleccionada.
  function cameraConstraints() {
    if (dom.cameraSelect.value) {
      return { video: { deviceId: { exact: dom.cameraSelect.value } }, audio: false };
    }
    return { video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
  }

  // Analiza fotogramas de cámara a intervalos controlados.
  function scanCameraFrame(timestamp) {
    if (!app.state.cameraStream) return;
    if (dom.video.readyState >= 2 && timestamp - lastFrameTime > 140) {
      lastFrameTime = timestamp;
      var dimensions = fitDimensions(dom.video.videoWidth, dom.video.videoHeight, 960);
      var context = dom.canvas.getContext("2d", { willReadFrequently: true });
      dom.canvas.width = dimensions.width;
      dom.canvas.height = dimensions.height;
      context.drawImage(dom.video, 0, 0, dimensions.width, dimensions.height);
      var code = decodeCanvas();
      if (code && code.data !== lastCameraResult) {
        lastCameraResult = code.data;
        showResult(code, "cámara");
      }
    }
    app.state.cameraFrame = global.requestAnimationFrame(scanCameraFrame);
  }

  // Solicita permiso e inicia el vídeo de la cámara elegida.
  async function startCamera() {
    clearResult();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      app.Utils.setStatus(dom.status, "La cámara no está disponible aquí. Usa Docker/localhost, GitHub Pages o sube una imagen.", "error");
      return;
    }
    stopCamera(true);
    try {
      app.Utils.setStatus(dom.status, "Solicitando acceso a la cámara...", "working");
      app.state.cameraStream = await navigator.mediaDevices.getUserMedia(cameraConstraints());
      app.ImageViewer.setEnabled(false);
      dom.video.srcObject = app.state.cameraStream;
      await dom.video.play();
      dom.video.hidden = false;
      dom.placeholder.hidden = true;
      dom.startButton.disabled = true;
      dom.stopButton.disabled = false;
      lastCameraResult = "";
      await refreshCameraList();
      app.Utils.setStatus(dom.status, "Cámara activa. Centra un código dentro del marco.", "working");
      app.state.cameraFrame = global.requestAnimationFrame(scanCameraFrame);
    } catch (error) {
      stopCamera(true);
      app.Utils.setStatus(dom.status, cameraErrorMessage(error), "error");
    }
  }

  // Detiene todas las pistas y el bucle de análisis de cámara.
  function stopCamera(silent) {
    if (app.state.cameraFrame) {
      global.cancelAnimationFrame(app.state.cameraFrame);
      app.state.cameraFrame = null;
    }
    if (app.state.cameraStream) {
      // Libera físicamente cada pista concedida por el navegador.
      app.state.cameraStream.getTracks().forEach(function stopMediaTrack(track) {
        track.stop();
      });
      app.state.cameraStream = null;
    }
    if (dom.video) {
      dom.video.pause();
      dom.video.srcObject = null;
      dom.video.hidden = true;
      dom.startButton.disabled = false;
      dom.stopButton.disabled = true;
    }
    if (app.ImageViewer && app.ImageViewer.hasImage()) {
      app.ImageViewer.setEnabled(true);
    } else if (dom.canvas) {
      var context = dom.canvas.getContext("2d");
      context.clearRect(0, 0, dom.canvas.width, dom.canvas.height);
      dom.placeholder.hidden = false;
    }
    if (!silent && dom.status) {
      var message = app.ImageViewer.hasImage() ? "Cámara detenida. Se ha restaurado la imagen cargada." : "Cámara detenida.";
      app.Utils.setStatus(dom.status, message, "idle");
    }
  }

  // Reinicia la captura al escoger otro dispositivo.
  function changeCamera() {
    if (app.state.cameraStream) startCamera();
  }

  // Procesa la imagen elegida mediante el campo de archivo.
  function handleFileSelection(event) {
    scanImageFile(event.target.files[0]);
  }

  // Evita que el navegador abra el archivo arrastrado.
  function preventFileNavigation(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  // Marca visualmente la zona durante el arrastre.
  function showDragState(event) {
    preventFileNavigation(event);
    dom.dropZone.classList.add("is-dragging");
  }

  // Retira el estado visual al abandonar la zona.
  function hideDragState(event) {
    preventFileNavigation(event);
    dom.dropZone.classList.remove("is-dragging");
  }

  // Recibe el primer archivo soltado sobre la zona.
  function handleDrop(event) {
    hideDragState(event);
    scanImageFile(event.dataTransfer.files[0]);
  }

  // Libera la cámara cuando la pestaña deja de estar visible.
  function handleVisibilityChange() {
    if (document.hidden) stopCamera(true);
  }

  // Detiene la cámara cuando el usuario cierra su opción desplegable.
  function handleCameraOptionToggle() {
    if (!dom.cameraOptions.open && app.state.cameraStream) stopCamera(false);
  }

  // Registra los eventos y prepara el lector QR.
  function init() {
    cacheElements();
    app.ImageViewer.init({ onViewChange: scanCurrentView });
    dom.file.addEventListener("change", handleFileSelection);
    dom.dropZone.addEventListener("dragenter", showDragState);
    dom.dropZone.addEventListener("dragover", showDragState);
    dom.dropZone.addEventListener("dragleave", hideDragState);
    dom.dropZone.addEventListener("drop", handleDrop);
    dom.startButton.addEventListener("click", startCamera);
    // Distingue la parada manual para mostrar confirmación.
    dom.stopButton.addEventListener("click", function stopFromButton() {
      stopCamera(false);
    });
    dom.cameraSelect.addEventListener("change", changeCamera);
    dom.cameraOptions.addEventListener("toggle", handleCameraOptionToggle);
    dom.copyButton.addEventListener("click", copyResult);
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  app.Scanner = {
    init: init,
    startCamera: startCamera,
    stopCamera: stopCamera,
    scanImageFile: scanImageFile,
    scanCurrentView: scanCurrentView,
    decodeCanvas: decodeCanvas
  };
}(window.QRTool, window));
