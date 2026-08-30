// Registra un historial volátil de los códigos leídos durante la sesión.
(function defineScanHistory(app) {
  "use strict";

  var dom = {};
  var entries = [];
  var currentPage = 1;
  var maximumEntries = 1000;
  var pageSize = 20;

  // Guarda las referencias DOM utilizadas por el historial.
  function cacheElements() {
    dom.list = app.Utils.byId("scan-history-list");
    dom.empty = app.Utils.byId("history-empty");
    dom.copyAll = app.Utils.byId("history-copy-all");
    dom.clear = app.Utils.byId("history-clear");
    dom.pagination = app.Utils.byId("history-pagination");
    dom.previous = app.Utils.byId("history-previous");
    dom.pageInfo = app.Utils.byId("history-page-info");
    dom.next = app.Utils.byId("history-next");
  }

  // Formatea la hora local de una lectura reciente.
  function formatTime(date) {
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  // Crea una acción compacta accesible para cada entrada.
  function createAction(label, symbol) {
    var action = document.createElement("button");
    action.type = "button";
    action.className = "history-action";
    action.textContent = symbol;
    action.title = label;
    action.setAttribute("aria-label", label);
    return action;
  }

  // Copia una entrada y confirma brevemente la operación.
  async function copyEntry(entry, button) {
    try {
      await app.Utils.copyText(entry.data);
      button.textContent = "✓ COPIADO";
      // Recupera el icono después de que el usuario vea la confirmación.
      window.setTimeout(function restoreCopyIcon() {
        button.textContent = "▣ COPIAR";
      }, 1200);
    } catch (error) {
      button.textContent = "! ERROR";
    }
  }

  // Une todo el historial, incluidas las entradas de páginas no visibles.
  function allText() {
    return entries.map(function selectEntryData(entry) { return entry.data; }).join("\n");
  }

  // Copia todos los códigos y confirma la operación en el botón global.
  async function copyAll() {
    if (!entries.length) return;
    try {
      await app.Utils.copyText(allText());
      dom.copyAll.textContent = "✓ COPIADOS";
      window.setTimeout(function restoreCopyAllLabel() {
        dom.copyAll.textContent = "▣ COPIAR TODOS";
      }, 1200);
    } catch (error) {
      dom.copyAll.textContent = "! ERROR AL COPIAR";
    }
  }

  // Construye el bloque de texto y metadatos de una lectura.
  function createContent(entry) {
    var content = document.createElement("div");
    var preview = document.createElement("strong");
    var metadata = document.createElement("small");
    content.className = "history-content";
    preview.textContent = entry.data;
    preview.title = entry.data;
    metadata.textContent = formatTime(entry.time) + " · " + entry.source + " · " + entry.format + (entry.isGs1 ? " · GS1" : "") + (entry.count > 1 ? " · ×" + entry.count : "");
    content.append(preview, metadata);
    return content;
  }

  // Construye las acciones de copia y apertura segura.
  function createActions(entry) {
    var actions = document.createElement("div");
    var copy = createAction("Copiar este código", "▣ COPIAR");
    copy.classList.add("history-copy-action");
    actions.className = "history-actions";
    // Conserva la entrada correcta dentro del callback de copia.
    copy.addEventListener("click", function copyHistoryEntry() {
      copyEntry(entry, copy);
    });
    actions.appendChild(copy);
    if (app.Utils.isHttpUrl(entry.data)) {
      var open = document.createElement("a");
      open.className = "history-action";
      open.href = entry.data;
      open.target = "_blank";
      open.rel = "noopener noreferrer";
      open.textContent = "↗";
      open.title = "Abrir enlace";
      open.setAttribute("aria-label", "Abrir enlace escaneado");
      actions.appendChild(open);
    }
    return actions;
  }

  // Crea un elemento visual completo para una lectura.
  function createItem(entry) {
    var item = document.createElement("li");
    item.className = "history-item";
    item.append(createContent(entry), createActions(entry));
    return item;
  }

  // Calcula cuántas páginas necesita el historial actual.
  function totalPages() {
    return Math.max(1, Math.ceil(entries.length / pageSize));
  }

  // Devuelve únicamente las entradas pertenecientes a la página actual.
  function pageEntries() {
    var start = (currentPage - 1) * pageSize;
    return entries.slice(start, start + pageSize);
  }

  // Actualiza el estado y la información de los controles de paginación.
  function renderPagination() {
    var pages = totalPages();
    currentPage = Math.min(currentPage, pages);
    dom.pagination.hidden = entries.length <= pageSize;
    dom.previous.disabled = currentPage === 1;
    dom.next.disabled = currentPage === pages;
    dom.pageInfo.textContent = "PÁGINA " + currentPage + " / " + pages + " · " + entries.length + " / " + maximumEntries;
  }

  // Redibuja la lista a partir del estado en memoria.
  function render() {
    dom.list.replaceChildren();
    // Añade la página seleccionada en orden de más reciente a más antigua.
    pageEntries().forEach(function appendHistoryEntry(entry) {
      dom.list.appendChild(createItem(entry));
    });
    dom.empty.hidden = entries.length > 0;
    dom.copyAll.hidden = entries.length === 0;
    dom.clear.hidden = entries.length === 0;
    renderPagination();
  }

  // Avanza o retrocede una página sin salir de los límites disponibles.
  function changePage(offset) {
    currentPage = Math.max(1, Math.min(totalPages(), currentPage + offset));
    render();
  }

  // Añade una lectura o agrupa repeticiones consecutivas idénticas.
  function add(result, source) {
    var normalized = String(result && result.text || "");
    if (!normalized) return;
    var latest = entries[0];
    if (latest && latest.data === normalized && latest.format === result.formatLabel && latest.source === source) {
      latest.count += 1;
      latest.time = new Date();
    } else {
      entries.unshift({
        data: normalized,
        source: source,
        format: result.formatLabel || result.format || "Código",
        isGs1: Boolean(result.isGs1),
        time: new Date(),
        count: 1
      });
      entries = entries.slice(0, maximumEntries);
    }
    currentPage = 1;
    render();
  }

  // Vacía inmediatamente todas las lecturas de la sesión.
  function clear() {
    entries = [];
    currentPage = 1;
    render();
  }

  // Devuelve el número total de entradas almacenadas para las pruebas.
  function size() {
    return entries.length;
  }

  // Registra el botón de limpieza y pinta el estado inicial.
  function init() {
    cacheElements();
    dom.copyAll.addEventListener("click", copyAll);
    dom.clear.addEventListener("click", clear);
    dom.previous.addEventListener("click", function showPreviousPage() { changePage(-1); });
    dom.next.addEventListener("click", function showNextPage() { changePage(1); });
    render();
  }

  app.ScanHistory = {
    init: init,
    add: add,
    copyAll: copyAll,
    allText: allText,
    clear: clear,
    size: size
  };
}(window.QRTool));
