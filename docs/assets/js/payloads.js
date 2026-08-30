// Registra los constructores de contenido estándar para códigos QR.
(function definePayloads(app) {
  "use strict";

  // Escapa los caracteres reservados por el formato Wi-Fi QR.
  function escapeWifi(value) {
    return String(value || "").replace(/([\\;,:"])/g, "\\$1");
  }

  // Exige contenido no vacío y devuelve su valor original.
  function requireValue(value, message) {
    if (!String(value || "").trim()) {
      throw new Error(message);
    }
    return String(value);
  }

  // Normaliza una URL y añade HTTPS cuando falta el protocolo.
  function normalizeUrl(value) {
    var candidate = requireValue(value, "Introduce una dirección web.").trim();
    if (!/^[a-z][a-z\d+.-]*:/i.test(candidate)) {
      candidate = "https://" + candidate;
    }
    try {
      return new URL(candidate).href;
    } catch (error) {
      throw new Error("La dirección web no es válida.");
    }
  }

  // Construye un payload compatible con lectores de redes Wi-Fi.
  function buildWifi(values) {
    var ssid = requireValue(values.ssid, "Introduce el nombre de la red Wi-Fi.");
    var security = values.security || "WPA";
    var password = security === "nopass" ? "" : requireValue(values.password, "Introduce la contraseña Wi-Fi.");
    return "WIFI:T:" + security + ";S:" + escapeWifi(ssid) + ";P:" + escapeWifi(password) + ";H:" + (values.hidden ? "true" : "false") + ";;";
  }

  // Construye un enlace mailto con asunto y cuerpo opcionales.
  function buildEmail(values) {
    var recipient = requireValue(values.to, "Introduce un destinatario.").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      throw new Error("El destinatario de email no es válido.");
    }
    var params = new URLSearchParams();
    if (values.subject) params.set("subject", values.subject);
    if (values.body) params.set("body", values.body);
    return "mailto:" + recipient + (params.toString() ? "?" + params.toString() : "");
  }

  // Construye el contenido final según el preset elegido.
  function build(type, values) {
    switch (type) {
      case "url": return normalizeUrl(values.url);
      case "wifi": return buildWifi(values);
      case "email": return buildEmail(values);
      case "phone": return "tel:" + requireValue(values.number, "Introduce un número de teléfono.").trim();
      case "sms": return "SMSTO:" + requireValue(values.number, "Introduce un número de teléfono.").trim() + ":" + (values.message || "");
      default: return requireValue(values.text, "Introduce el texto que quieres codificar.");
    }
  }

  app.Payloads = {
    build: build,
    escapeWifi: escapeWifi,
    normalizeUrl: normalizeUrl
  };
}(window.QRTool));
