// Coordina lectura multiformato desde imágenes y dispositivos de cámara.
(function defineScanner(app, global) {
  "use strict";

  var dom = {};
  var lastFrameTime = 0;
  var cameraBusy = false;
  var scanGeneration = 0;
  var recentCameraResults = {};

  // Guarda las referencias DOM usadas por el escáner.
  function cacheElements() {
    dom.file = app.Utils.byId("scan-file");
    dom.dropZone = app.Utils.byId("drop-zone");
    dom.filter = app.Utils.byId("scan-format-filter");
    dom.cameraSelect = app.Utils.byId("camera-select");
    dom.cameraOptions = app.Utils.byId("camera-options");
    dom.startButton = app.Utils.byId("camera-start");
    dom.stopButton = app.Utils.byId("camera-stop");
    dom.video = app.Utils.byId("camera-video");
    dom.canvas = app.Utils.byId("scan-canvas");
    dom.placeholder = app.Utils.byId("scan-placeholder");
    dom.status = app.Utils.byId("scan-status");
  }

  // Ajusta el canvas a la cámara sin exceder el límite de proceso.
  function fitDimensions(width, height, maximum) {
    var ratio = Math.min(1, maximum / Math.max(width, height));
    return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
  }

  // Devuelve los puntos ordenados de un contorno detectado.
  function resultPoints(result) {
    if (!result.position) return [];
    return [result.position.topLeft, result.position.topRight, result.position.bottomRight, result.position.bottomLeft];
  }

  // Dibuja los contornos localizados sin borrar el encuadre actual.
  function drawLocations(results) {
    var context = dom.canvas.getContext("2d");
    results.forEach(function drawResultOutline(result, index) {
      var points = resultPoints(result);
      if (!points.length) return;
      context.save();
      context.strokeStyle = index % 2 ? "#22d3ee" : "#a3e635";
      context.lineWidth = Math.max(3, dom.canvas.width / 220);
      context.shadowBlur = 8;
      context.shadowColor = context.strokeStyle;
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach(function addOutlinePoint(point) { context.lineTo(point.x, point.y); });
      context.closePath();
      context.stroke();
      context.restore();
    });
  }

  // Publica una colección de resultados y su estado accesible.
  function showResults(results, source) {
    drawLocations(results);
    app.ScannerResults.render(results, source);
    var message = results.length === 1 ? "Código detectado correctamente." : results.length + " códigos detectados correctamente.";
    app.Utils.setStatus(dom.status, message, "success");
  }

  // Limpia el panel antes de iniciar un análisis nuevo.
  function clearResults() {
    app.ScannerResults.clear();
  }

  // Ejecuta el lector sobre los píxeles visibles.
  function decodeCanvas(maximum) {
    return app.BarcodeReader.readCanvas(dom.canvas, dom.filter.value, maximum);
  }

  // Analiza únicamente el encuadre visible tras zoom o arrastre.
  async function scanCurrentView(showNotFound) {
    if (!app.ImageViewer.hasImage() || app.state.cameraStream) return [];
    var generation = ++scanGeneration;
    clearResults();
    app.ImageViewer.render();
    app.Utils.setStatus(dom.status, "Analizando vista con el lector multiformato...", "working");
    try {
      var results = await decodeCanvas(0);
      if (generation !== scanGeneration || app.state.cameraStream) return [];
      if (results.length) {
        showResults(results, "imagen");
        return results;
      }
      var message = showNotFound
        ? "No se encontró ningún código compatible. Ajusta el zoom o centra mejor la imagen."
        : "Ajusta el zoom o desplaza la imagen para centrar el código dentro del visor.";
      app.Utils.setStatus(dom.status, message, showNotFound ? "error" : "idle");
      return [];
    } catch (error) {
      if (generation === scanGeneration) app.Utils.setStatus(dom.status, "No se pudo analizar la imagen: " + error.message, "error");
      return [];
    }
  }

  // Procesa una imagen subida y conserva el visor interactivo.
  async function scanImageFile(file) {
    if (!file) return;
    clearResults();
    stopCamera(true);
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
      app.Utils.setStatus(dom.status, "Selecciona una imagen válida de hasta 20 MB.", "error");
      return;
    }
    try {
      app.Utils.setStatus(dom.status, "Preparando imagen...", "working");
      var image = await app.Utils.loadImageFile(file);
      app.ImageViewer.load(image);
      dom.canvas.hidden = false;
      dom.placeholder.hidden = true;
      await scanCurrentView(true);
    } catch (error) {
      app.Utils.setStatus(dom.status, error.message || "No se pudo analizar la imagen.", "error");
    } finally {
      dom.file.value = "";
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

  // Actualiza el selector con las cámaras visibles para el navegador.
  async function refreshCameraList() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    var devices = await navigator.mediaDevices.enumerateDevices();
    var cameras = devices.filter(function selectVideoInputs(device) { return device.kind === "videoinput"; });
    var activeTrack = app.state.cameraStream && app.state.cameraStream.getVideoTracks()[0];
    var activeId = activeTrack && activeTrack.getSettings ? activeTrack.getSettings().deviceId : "";
    dom.cameraSelect.innerHTML = "";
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

  // Construye las restricciones para la cámara seleccionada.
  function cameraConstraints() {
    if (dom.cameraSelect.value) return { video: { deviceId: { exact: dom.cameraSelect.value } }, audio: false };
    return { video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
  }

  // Indica si un resultado de cámara se mostró recientemente.
  function isRecentCameraResult(result) {
    var now = Date.now();
    var key = result.formatKey + "\n" + result.text;
    var recent = recentCameraResults[key] && now - recentCameraResults[key] < 2500;
    recentCameraResults[key] = now;
    Object.keys(recentCameraResults).forEach(function discardOldResult(oldKey) {
      if (now - recentCameraResults[oldKey] > 10000) delete recentCameraResults[oldKey];
    });
    return recent;
  }

  // Procesa un fotograma sin solapar llamadas asíncronas al WASM.
  async function analyzeCameraFrame() {
    if (cameraBusy || dom.video.readyState < 2) return;
    cameraBusy = true;
    var dimensions = fitDimensions(dom.video.videoWidth, dom.video.videoHeight, 1100);
    var context = dom.canvas.getContext("2d", { willReadFrequently: true });
    dom.canvas.width = dimensions.width;
    dom.canvas.height = dimensions.height;
    context.drawImage(dom.video, 0, 0, dimensions.width, dimensions.height);
    try {
      var results = await decodeCanvas(4);
      var fresh = results.filter(function removeRecentResult(result) { return !isRecentCameraResult(result); });
      if (fresh.length && app.state.cameraStream) showResults([fresh[0]], "cámara");
    } catch (error) {
      app.Utils.setStatus(dom.status, "Error del lector: " + error.message, "error");
    } finally {
      cameraBusy = false;
    }
  }

  // Programa análisis de cámara a intervalos controlados.
  function scanCameraFrame(timestamp) {
    if (!app.state.cameraStream) return;
    if (timestamp - lastFrameTime > 180) {
      lastFrameTime = timestamp;
      analyzeCameraFrame();
    }
    app.state.cameraFrame = global.requestAnimationFrame(scanCameraFrame);
  }

  // Solicita permiso e inicia el vídeo de la cámara elegida.
  async function startCamera() {
    clearResults();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      app.Utils.setStatus(dom.status, "La cámara no está disponible aquí. Usa Docker/localhost, GitHub Pages o sube una imagen.", "error");
      return;
    }
    stopCamera(true);
    try {
      app.Utils.setStatus(dom.status, "Cargando lector y solicitando acceso a la cámara...", "working");
      await app.BarcodeReader.prepare();
      app.state.cameraStream = await navigator.mediaDevices.getUserMedia(cameraConstraints());
      app.ImageViewer.setEnabled(false);
      dom.video.srcObject = app.state.cameraStream;
      await dom.video.play();
      dom.video.hidden = false;
      dom.canvas.hidden = false;
      dom.placeholder.hidden = true;
      dom.startButton.disabled = true;
      dom.stopButton.disabled = false;
      recentCameraResults = {};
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
    scanGeneration += 1;
    if (app.state.cameraFrame) {
      global.cancelAnimationFrame(app.state.cameraFrame);
      app.state.cameraFrame = null;
    }
    if (app.state.cameraStream) {
      app.state.cameraStream.getTracks().forEach(function stopMediaTrack(track) { track.stop(); });
      app.state.cameraStream = null;
    }
    cameraBusy = false;
    if (!dom.video) return;
    dom.video.pause();
    dom.video.srcObject = null;
    dom.video.hidden = true;
    dom.startButton.disabled = false;
    dom.stopButton.disabled = true;
    if (app.ImageViewer && app.ImageViewer.hasImage()) {
      app.ImageViewer.setEnabled(true);
    } else {
      dom.canvas.getContext("2d").clearRect(0, 0, dom.canvas.width, dom.canvas.height);
      dom.placeholder.hidden = false;
    }
    if (!silent) {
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

  // Repite la lectura al cambiar el filtro activo.
  function handleFilterChange() {
    if (app.ImageViewer.hasImage() && !app.state.cameraStream) scanCurrentView(true);
  }

  // Libera la cámara cuando la pestaña deja de estar visible.
  function handleVisibilityChange() {
    if (document.hidden) stopCamera(true);
  }

  // Detiene la cámara cuando se cierra su bloque opcional.
  function handleCameraOptionToggle() {
    if (!dom.cameraOptions.open && app.state.cameraStream) stopCamera(false);
  }

  // Registra los eventos y prepara el lector multiformato.
  function init() {
    cacheElements();
    app.ImageViewer.init({ onViewChange: scanCurrentView });
    dom.file.addEventListener("change", handleFileSelection);
    dom.dropZone.addEventListener("dragenter", showDragState);
    dom.dropZone.addEventListener("dragover", showDragState);
    dom.dropZone.addEventListener("dragleave", hideDragState);
    dom.dropZone.addEventListener("drop", handleDrop);
    dom.filter.addEventListener("change", handleFilterChange);
    dom.startButton.addEventListener("click", startCamera);
    dom.stopButton.addEventListener("click", function stopFromButton() { stopCamera(false); });
    dom.cameraSelect.addEventListener("change", changeCamera);
    dom.cameraOptions.addEventListener("toggle", handleCameraOptionToggle);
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
