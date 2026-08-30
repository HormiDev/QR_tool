// Gestiona las filas del editor guiado de identificadores GS1.
(function defineGs1Editor(app) {
  "use strict";

  var dom = {};

  // Guarda los elementos raíz del editor.
  function cacheElements() {
    dom.rows = app.Utils.byId("gs1-rows");
    dom.add = app.Utils.byId("gs1-add-row");
    dom.preview = app.Utils.byId("gs1-preview");
  }

  // Crea el selector con los identificadores admitidos.
  function createAiSelect(selected) {
    var select = document.createElement("select");
    select.className = "gs1-ai";
    select.setAttribute("aria-label", "Identificador de aplicación GS1");
    Object.keys(app.BarcodeFormats.applicationIdentifiers).forEach(function appendAi(ai) {
      var definition = app.BarcodeFormats.applicationIdentifiers[ai];
      var option = document.createElement("option");
      option.value = ai;
      option.textContent = "(" + ai + ") · " + definition.label;
      option.selected = ai === selected;
      select.appendChild(option);
    });
    return select;
  }

  // Elimina una fila conservando siempre una entrada disponible.
  function removeRow(row) {
    if (dom.rows.children.length === 1) {
      row.querySelector(".gs1-value").value = "";
    } else {
      row.remove();
    }
    updatePreview();
    dom.rows.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // Ajusta el ejemplo, teclado y longitud al identificador GS1 elegido.
  function updateRowExample(row) {
    var select = row.querySelector(".gs1-ai");
    var input = row.querySelector(".gs1-value");
    var definition = app.BarcodeFormats.applicationIdentifiers[select.value];
    input.placeholder = "Ej.: " + definition.example;
    input.inputMode = definition.numeric ? "numeric" : "text";
    input.maxLength = definition.length || definition.maximum;
    input.title = definition.label + " · Ejemplo: " + definition.example;
  }

  // Construye una fila accesible del editor GS1.
  function createRow(ai, value) {
    var row = document.createElement("div");
    var select = createAiSelect(ai || "01");
    var input = document.createElement("input");
    var remove = document.createElement("button");
    row.className = "gs1-row";
    input.className = "gs1-value";
    input.value = value || "";
    input.setAttribute("aria-label", "Valor del identificador GS1");
    remove.type = "button";
    remove.className = "history-action";
    remove.textContent = "×";
    remove.title = "Eliminar identificador";
    remove.setAttribute("aria-label", "Eliminar identificador GS1");
    remove.addEventListener("click", function removeCurrentRow() { removeRow(row); });
    select.addEventListener("change", function refreshCurrentExample() { updateRowExample(row); });
    row.append(select, input, remove);
    updateRowExample(row);
    return row;
  }

  // Devuelve las filas actuales como datos simples.
  function readRows() {
    return Array.prototype.map.call(dom.rows.children, function mapAiRow(row) {
      return { ai: row.querySelector(".gs1-ai").value, value: row.querySelector(".gs1-value").value };
    });
  }

  // Actualiza la cadena GS1 normalizada sin bloquear la edición.
  function updatePreview() {
    try {
      dom.preview.value = app.BarcodeFormats.buildGs1(readRows());
    } catch (error) {
      dom.preview.value = readRows().map(function showIncompleteRow(row) {
        return "(" + row.ai + ")" + row.value;
      }).join("");
    }
  }

  // Añade una nueva fila vacía al final.
  function addRow() {
    dom.rows.appendChild(createRow("10", ""));
    dom.rows.lastElementChild.querySelector(".gs1-value").focus();
    updatePreview();
    dom.rows.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // Restaura el editor a una fila GTIN inicial.
  function reset() {
    dom.rows.replaceChildren(createRow("01", ""));
    updatePreview();
  }

  // Inicializa eventos y estado del editor guiado.
  function init() {
    cacheElements();
    dom.add.addEventListener("click", addRow);
    dom.rows.addEventListener("input", updatePreview);
    dom.rows.addEventListener("change", updatePreview);
    reset();
  }

  app.Gs1Editor = {
    init: init,
    readRows: readRows,
    reset: reset,
    updatePreview: updatePreview
  };
}(window.QRTool));
