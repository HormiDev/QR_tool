// Coordina el arranque de todos los subsistemas.
(function startApplication(app) {
  "use strict";

  // Inicializa cada subsistema cuando el documento está disponible.
  function init() {
    app.Creator.init();
    app.ScanHistory.init();
    app.ScannerResults.init();
    app.Scanner.init();
    app.Navigation.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}(window.QRTool));
