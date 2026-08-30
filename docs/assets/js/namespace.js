// Crea el espacio de nombres y el estado compartido de la aplicación.
(function initializeNamespace(global) {
  "use strict";

  global.QRTool = global.QRTool || {};
  global.QRTool.state = {
    activeView: "scan",
    cameraStream: null,
    cameraFrame: null,
    logoImage: null
  };
}(window));
