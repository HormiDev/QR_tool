// Registra la navegación entre lector y creador mediante hash.
(function defineNavigation(app, global) {
  "use strict";

  // Obtiene una ruta permitida a partir del hash actual.
  function currentRoute() {
    return global.location.hash === "#create" ? "create" : "scan";
  }

  // Activa la vista solicitada y actualiza pestañas y recursos.
  function activate(route) {
    var isScan = route === "scan";
    app.Utils.byId("scan-view").hidden = !isScan;
    app.Utils.byId("create-view").hidden = isScan;
    app.Utils.byId("tab-scan").setAttribute("aria-current", isScan ? "page" : "false");
    app.Utils.byId("tab-create").setAttribute("aria-current", isScan ? "false" : "page");
    app.state.activeView = route;
    if (!isScan && app.Scanner) app.Scanner.stopCamera(true);
  }

  // Sincroniza la interfaz cuando cambia el hash.
  function handleHashChange() {
    activate(currentRoute());
  }

  // Registra la navegación por hash y abre la vista inicial.
  function init() {
    global.addEventListener("hashchange", handleHashChange);
    activate(currentRoute());
  }

  app.Navigation = {
    init: init,
    activate: activate
  };
}(window.QRTool, window));
