// Registra el visor interactivo de imágenes con zoom y desplazamiento.
(function defineImageViewer(app) {
  "use strict";

  var dom = {};
  var image = null;
  var zoom = 1;
  var baseScale = 1;
  var offsetX = 0;
  var offsetY = 0;
  var dragging = false;
  var lastPointerX = 0;
  var lastPointerY = 0;
  var enabled = false;
  var onViewChange = null;

  // Guarda las referencias DOM que forman el visor interactivo.
  function cacheElements() {
    dom.canvas = app.Utils.byId("scan-canvas");
    dom.tools = app.Utils.byId("image-tools");
    dom.zoom = app.Utils.byId("image-zoom");
    dom.zoomOutput = app.Utils.byId("image-zoom-output");
    dom.center = app.Utils.byId("image-center");
    dom.rescan = app.Utils.byId("image-rescan");
  }

  // Calcula la escala necesaria para mostrar la imagen completa.
  function calculateBaseScale() {
    baseScale = Math.min(dom.canvas.width / image.naturalWidth, dom.canvas.height / image.naturalHeight);
  }

  // Devuelve las dimensiones actuales de la imagen dibujada.
  function drawnSize() {
    return {
      width: image.naturalWidth * baseScale * zoom,
      height: image.naturalHeight * baseScale * zoom
    };
  }

  // Mantiene la imagen cubriendo el visor o centrada si es más pequeña.
  function clampPosition() {
    var size = drawnSize();
    if (size.width <= dom.canvas.width) offsetX = (dom.canvas.width - size.width) / 2;
    else offsetX = app.Utils.clamp(offsetX, dom.canvas.width - size.width, 0);
    if (size.height <= dom.canvas.height) offsetY = (dom.canvas.height - size.height) / 2;
    else offsetY = app.Utils.clamp(offsetY, dom.canvas.height - size.height, 0);
  }

  // Dibuja el encuadre actual sobre un fondo blanco apto para el lector.
  function render() {
    if (!image) return;
    var context = dom.canvas.getContext("2d", { willReadFrequently: true });
    var size = drawnSize();
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, dom.canvas.width, dom.canvas.height);
    context.drawImage(image, offsetX, offsetY, size.width, size.height);
  }

  // Coloca la imagen en el centro conservando el zoom actual.
  function centerImage() {
    if (!image) return;
    var size = drawnSize();
    offsetX = (dom.canvas.width - size.width) / 2;
    offsetY = (dom.canvas.height - size.height) / 2;
    clampPosition();
    render();
  }

  // Notifica al escáner que debe analizar el nuevo encuadre.
  var scheduleViewScan = app.Utils.debounce(function notifyViewChange() {
    if (enabled && onViewChange) onViewChange(false);
  }, 220);

  // Aplica un zoom conservando el punto central de la vista.
  function applyZoom(nextZoom) {
    if (!image) return;
    var centerX = dom.canvas.width / 2;
    var centerY = dom.canvas.height / 2;
    var oldScale = baseScale * zoom;
    var imageX = (centerX - offsetX) / oldScale;
    var imageY = (centerY - offsetY) / oldScale;
    zoom = app.Utils.clamp(nextZoom, 1, 5);
    var newScale = baseScale * zoom;
    offsetX = centerX - imageX * newScale;
    offsetY = centerY - imageY * newScale;
    clampPosition();
    dom.zoom.value = String(Math.round(zoom * 100));
    dom.zoomOutput.textContent = Math.round(zoom * 100) + "%";
    render();
    scheduleViewScan();
  }

  // Responde al control deslizante de ampliación.
  function handleZoomInput() {
    applyZoom(Number(dom.zoom.value) / 100);
  }

  // Amplía o reduce la imagen usando la rueda del ratón.
  function handleWheel(event) {
    if (!enabled || !image) return;
    event.preventDefault();
    applyZoom(zoom + (event.deltaY < 0 ? 0.2 : -0.2));
  }

  // Inicia el desplazamiento desde un puntero de ratón o táctil.
  function startDrag(event) {
    if (!enabled || !image) return;
    dragging = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    dom.canvas.setPointerCapture(event.pointerId);
    dom.canvas.classList.add("is-dragging");
  }

  // Desplaza la imagen según el movimiento real dentro del canvas.
  function moveDrag(event) {
    if (!dragging || !enabled) return;
    var bounds = dom.canvas.getBoundingClientRect();
    var ratioX = dom.canvas.width / bounds.width;
    var ratioY = dom.canvas.height / bounds.height;
    offsetX += (event.clientX - lastPointerX) * ratioX;
    offsetY += (event.clientY - lastPointerY) * ratioY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    clampPosition();
    render();
  }

  // Termina el desplazamiento y programa un nuevo análisis.
  function finishDrag(event) {
    if (!dragging) return;
    dragging = false;
    if (dom.canvas.hasPointerCapture(event.pointerId)) dom.canvas.releasePointerCapture(event.pointerId);
    dom.canvas.classList.remove("is-dragging");
    scheduleViewScan();
  }

  // Restablece zoom y posición a la vista completa inicial.
  function resetView() {
    if (!image) return;
    zoom = 1;
    dom.zoom.value = "100";
    dom.zoomOutput.textContent = "100%";
    centerImage();
    scheduleViewScan();
  }

  // Solicita manualmente el análisis del encuadre actual.
  function rescanView() {
    if (enabled && onViewChange) onViewChange(true);
  }

  // Carga una imagen nueva y prepara un lienzo estable de trabajo.
  function load(nextImage) {
    image = nextImage;
    enabled = true;
    zoom = 1;
    dom.canvas.width = 800;
    dom.canvas.height = 600;
    calculateBaseScale();
    dom.zoom.value = "100";
    dom.zoomOutput.textContent = "100%";
    dom.tools.hidden = false;
    dom.canvas.classList.add("is-interactive");
    centerImage();
  }

  // Activa o pausa los controles al alternar imagen y cámara.
  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled && image);
    dom.tools.hidden = !enabled;
    dom.canvas.classList.toggle("is-interactive", enabled);
    if (enabled) render();
  }

  // Indica si existe una imagen cargada para restaurar.
  function hasImage() {
    return Boolean(image);
  }

  // Registra eventos y recibe el callback de análisis del lector.
  function init(options) {
    cacheElements();
    onViewChange = options.onViewChange;
    dom.zoom.addEventListener("input", handleZoomInput);
    dom.center.addEventListener("click", resetView);
    dom.rescan.addEventListener("click", rescanView);
    dom.canvas.addEventListener("wheel", handleWheel, { passive: false });
    dom.canvas.addEventListener("pointerdown", startDrag);
    dom.canvas.addEventListener("pointermove", moveDrag);
    dom.canvas.addEventListener("pointerup", finishDrag);
    dom.canvas.addEventListener("pointercancel", finishDrag);
  }

  app.ImageViewer = {
    init: init,
    load: load,
    render: render,
    setEnabled: setEnabled,
    hasImage: hasImage
  };
}(window.QRTool));
