// Presenta colecciones de códigos detectados y sus acciones locales.
(function defineScannerResults(app) {
  "use strict";

  var dom = {};

  // Guarda las referencias del panel de resultados.
  function cacheElements() {
    dom.panel = app.Utils.byId("scan-result");
    dom.summary = app.Utils.byId("scan-result-summary");
    dom.list = app.Utils.byId("scan-results-list");
  }

  // Copia un resultado y muestra confirmación en el botón pulsado.
  async function copyResult(result, button) {
    try {
      await app.Utils.copyText(result.text);
      button.textContent = "✓ COPIADO";
      window.setTimeout(function restoreCopyLabel() { button.textContent = "▣ COPIAR"; }, 1200);
    } catch (error) {
      button.textContent = "ERROR";
    }
  }

  // Resume la orientación y propiedades especiales del símbolo.
  function metadata(result, source) {
    var parts = [result.formatLabel, source];
    if (result.symbologyIdentifier) parts.push(result.symbologyIdentifier);
    if (result.orientation) parts.push(result.orientation + "°");
    if (result.extra && result.extra.Version) parts.push("V" + result.extra.Version);
    if (result.isInverted) parts.push("invertido");
    if (result.isMirrored) parts.push("reflejado");
    return parts.join(" · ");
  }

  // Construye las acciones seguras para un resultado.
  function createActions(result) {
    var actions = document.createElement("div");
    var copy = document.createElement("button");
    actions.className = "button-row";
    copy.type = "button";
    copy.className = "button button-primary compact-button";
    copy.textContent = "▣ COPIAR";
    copy.addEventListener("click", function copyCurrentResult() { copyResult(result, copy); });
    actions.appendChild(copy);
    if (app.Utils.isHttpUrl(result.text)) {
      var open = document.createElement("a");
      open.className = "button button-secondary compact-button";
      open.href = result.text;
      open.target = "_blank";
      open.rel = "noopener noreferrer";
      open.textContent = "↗ ABRIR";
      actions.appendChild(open);
    }
    return actions;
  }

  // Crea una tarjeta independiente para un código detectado.
  function createCard(result, source, index) {
    var card = document.createElement("article");
    var heading = document.createElement("h3");
    var textarea = document.createElement("textarea");
    var meta = document.createElement("p");
    card.className = "detected-code";
    heading.textContent = String(index + 1).padStart(2, "0") + " · " + result.formatLabel;
    textarea.rows = 3;
    textarea.readOnly = true;
    textarea.value = result.text;
    textarea.setAttribute("aria-label", "Contenido detectado en " + result.formatLabel);
    meta.className = "detected-meta";
    meta.textContent = metadata(result, source);
    card.append(heading, textarea, meta, createActions(result));
    return card;
  }

  // Oculta todos los resultados antes de un análisis nuevo.
  function clear() {
    dom.list.replaceChildren();
    dom.panel.hidden = true;
    dom.summary.textContent = "";
  }

  // Dibuja todos los resultados y los registra en el historial volátil.
  function render(results, source) {
    clear();
    results.forEach(function appendDetectedResult(result, index) {
      dom.list.appendChild(createCard(result, source, index));
      app.ScanHistory.add(result, source);
    });
    dom.summary.textContent = results.length === 1 ? "1 código detectado" : results.length + " códigos detectados";
    dom.panel.hidden = false;
  }

  // Inicializa el panel vacío.
  function init() {
    cacheElements();
    clear();
  }

  app.ScannerResults = {
    init: init,
    clear: clear,
    render: render
  };
}(window.QRTool));
