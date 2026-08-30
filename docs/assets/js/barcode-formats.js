// Define formatos, validadores y payloads compartidos por creador y lector.
(function defineBarcodeFormats(app) {
  "use strict";

  var definitions = {
    qrcode: { label: "QR Code", group: "matrix", reader: "QRCode", bcid: "qrcode" },
    ean13: { label: "EAN-13", group: "linear", reader: "EAN13", bcid: "ean13", inputExample: "590123412345", inputHint: "12 dígitos, o 13 incluyendo el control · Ej.: 590123412345 / 5901234123457" },
    ean8: { label: "EAN-8", group: "linear", reader: "EAN8", bcid: "ean8", inputExample: "5512345", inputHint: "7 dígitos, u 8 incluyendo el control · Ej.: 5512345 / 55123457" },
    upca: { label: "UPC-A", group: "linear", reader: "UPCA", bcid: "upca", inputExample: "01234567890", inputHint: "11 dígitos, o 12 incluyendo el control · Ej.: 01234567890 / 012345678905" },
    upce: { label: "UPC-E", group: "linear", reader: "UPCE", bcid: "upce", inputExample: "0123450", inputHint: "7 u 8 dígitos; debe empezar por 0 o 1 · Ej.: 0123450 / 01234505" },
    code128: { label: "Code 128", group: "linear", reader: "Code128", bcid: "code128" },
    code39: { label: "Code 39", group: "linear", reader: "Code39Std", bcid: "code39", inputExample: "HORMI-39", inputHint: "Mayúsculas A–Z, números, espacio y . - $ / + % · Ej.: HORMI-39" },
    gs1128: { label: "GS1-128", group: "linear", reader: "Code128", bcid: "gs1-128", gs1: true },
    itf14: { label: "ITF-14", group: "linear", reader: "ITF14", bcid: "itf14", inputExample: "1001234500001", inputHint: "13 dígitos, o 14 incluyendo el control · Ej.: 1001234500001 / 10012345000017" },
    codabar: { label: "Codabar", group: "linear", reader: "Codabar", bcid: "rationalizedCodabar", inputExample: "1234-56", inputHint: "Cuerpo con números y - $ : / . +; el inicio y fin se eligen debajo · Ej.: A 1234-56 B" },
    itf: { label: "Interleaved 2 of 5", group: "linear", reader: "ITF", bcid: "interleaved2of5", inputExample: "123456", inputHint: "Solo números: cantidad par sin checksum o impar al añadirlo · Ej.: 123456" },
    datamatrix: { label: "Data Matrix", group: "matrix", reader: "DataMatrix", bcid: "datamatrix" },
    pdf417: { label: "PDF417", group: "matrix", reader: "PDF417", bcid: "pdf417" },
    aztec: { label: "Aztec Code", group: "matrix", reader: "Aztec", bcid: "azteccode" },
    gs1datamatrix: { label: "GS1 DataMatrix", group: "matrix", reader: "DataMatrix", bcid: "gs1datamatrix", gs1: true },
    gs1qrcode: { label: "GS1 QR Code", group: "matrix", reader: "QRCode", bcid: "gs1qrcode", gs1: true },
    maxicode: { label: "MaxiCode", group: "matrix", reader: "MaxiCode", bcid: "maxicode" }
  };

  var applicationIdentifiers = {
    "00": { label: "SSCC", length: 18, numeric: true, example: "123456789012345675" },
    "01": { label: "GTIN", length: 14, numeric: true, example: "09501101530003" },
    "10": { label: "Lote", maximum: 20, example: "LOTE-ABC123" },
    "11": { label: "Fecha producción (AAMMDD)", length: 6, numeric: true, example: "260830" },
    "15": { label: "Consumo preferente (AAMMDD)", length: 6, numeric: true, example: "261231" },
    "17": { label: "Caducidad (AAMMDD)", length: 6, numeric: true, example: "270101" },
    "21": { label: "Número de serie", maximum: 20, example: "SERIE-000123" },
    "30": { label: "Cantidad variable", maximum: 8, numeric: true, example: "25" },
    "37": { label: "Unidades", maximum: 8, numeric: true, example: "12" },
    "410": { label: "GLN de destino", length: 13, numeric: true, example: "8421234567890" },
    "414": { label: "GLN de ubicación", length: 13, numeric: true, example: "8421234567890" }
  };

  // Devuelve una copia de la definición solicitada.
  function get(format) {
    return definitions[format] || definitions.qrcode;
  }

  // Lista los nombres canónicos que el lector debe buscar.
  function readerFormats(filter) {
    var entries = Object.keys(definitions).map(function mapReaderName(key) {
      return definitions[key];
    });
    if (filter === "linear") entries = entries.filter(function onlyLinear(item) { return item.group === "linear"; });
    if (filter === "matrix") entries = entries.filter(function onlyMatrix(item) { return item.group === "matrix"; });
    if (definitions[filter]) entries = [definitions[filter]];
    var names = entries.map(function selectReaderName(item) { return item.reader; });
    if (filter === "itf14") names.push("ITF");
    return names.filter(function uniqueName(name, index, list) {
      return list.indexOf(name) === index;
    });
  }

  // Calcula el dígito de control GS1 desde la derecha.
  function calculateCheckDigit(value) {
    var sum = 0;
    for (var index = value.length - 1, weight = 3; index >= 0; index -= 1, weight = weight === 3 ? 1 : 3) {
      sum += Number(value.charAt(index)) * weight;
    }
    return String((10 - (sum % 10)) % 10);
  }

  // Completa o valida un identificador numérico con checksum final.
  function normalizeCheckedNumber(value, baseLength, label) {
    var normalized = String(value || "").replace(/[\s-]/g, "");
    if (!/^\d+$/.test(normalized) || (normalized.length !== baseLength && normalized.length !== baseLength + 1)) {
      throw new Error(label + " requiere " + baseLength + " dígitos, o " + (baseLength + 1) + " incluyendo el control.");
    }
    var expected = calculateCheckDigit(normalized.slice(0, baseLength));
    if (normalized.length === baseLength) return normalized + expected;
    if (normalized.charAt(baseLength) !== expected) throw new Error("El dígito de control de " + label + " no es válido; debería ser " + expected + ".");
    return normalized;
  }

  // Expande UPC-E para calcular su checksum según la representación UPC-A.
  function normalizeUpce(value) {
    var normalized = String(value || "").replace(/[\s-]/g, "");
    if (!/^[01]\d{6,7}$/.test(normalized)) throw new Error("UPC-E requiere 7 dígitos, u 8 incluyendo el control, y sistema numérico 0 o 1.");
    var body = normalized.slice(1, 7);
    var last = body.charAt(5);
    var expanded;
    if (/[012]/.test(last)) expanded = normalized.charAt(0) + body.slice(0, 2) + last + "0000" + body.slice(2, 5);
    else if (last === "3") expanded = normalized.charAt(0) + body.slice(0, 3) + "00000" + body.slice(3, 5);
    else if (last === "4") expanded = normalized.charAt(0) + body.slice(0, 4) + "00000" + body.charAt(4);
    else expanded = normalized.charAt(0) + body.slice(0, 5) + "0000" + last;
    var expected = calculateCheckDigit(expanded);
    if (normalized.length === 7) return normalized + expected;
    if (normalized.charAt(7) !== expected) throw new Error("El dígito de control de UPC-E no es válido; debería ser " + expected + ".");
    return normalized;
  }

  // Valida el contenido principal de un formato lineal.
  function buildLinear(format, values) {
    var text = String(values.text || "").trim();
    if (format === "ean13") text = normalizeCheckedNumber(text, 12, "EAN-13");
    if (format === "ean8") text = normalizeCheckedNumber(text, 7, "EAN-8");
    if (format === "upca") text = normalizeCheckedNumber(text, 11, "UPC-A");
    if (format === "upce") text = normalizeUpce(text);
    if (format === "itf14") text = normalizeCheckedNumber(text, 13, "ITF-14");
    if (format === "code39") {
      text = text.toUpperCase();
      if (!/^[0-9A-Z .\-$\/+%]+$/.test(text)) throw new Error("Code 39 solo admite A–Z, números, espacio y . - $ / + %.");
    }
    if (format === "codabar") {
      var body = text.toUpperCase();
      if (!/^[0-9\-$:/.+]+$/.test(body)) throw new Error("Codabar solo admite números y los símbolos - $ : / . +.");
      text = String(values.codabarStart || "A") + body + String(values.codabarStop || "B");
    }
    if (format === "itf") {
      if (!/^\d+$/.test(text)) throw new Error("Interleaved 2 of 5 solo admite números.");
      var resultingLength = text.length + (values.includeCheck ? 1 : 0);
      if (resultingLength % 2 !== 0) throw new Error("Interleaved 2 of 5 necesita un número par de dígitos contando el checksum.");
    }
    if (!text) throw new Error("Introduce contenido para generar el código.");
    return text;
  }

  // Valida una fila del editor guiado GS1.
  function validateAi(ai, value) {
    var definition = applicationIdentifiers[ai];
    var normalized = String(value || "").trim();
    if (!definition) throw new Error("El identificador de aplicación " + ai + " no está soportado por el editor guiado.");
    if (!normalized) throw new Error("Completa el valor del AI (" + ai + ").");
    if (definition.numeric && !/^\d+$/.test(normalized)) throw new Error("El AI (" + ai + ") solo admite números.");
    if (definition.length && normalized.length !== definition.length) throw new Error("El AI (" + ai + ") requiere exactamente " + definition.length + " caracteres.");
    if (definition.maximum && normalized.length > definition.maximum) throw new Error("El AI (" + ai + ") admite como máximo " + definition.maximum + " caracteres.");
    if (/[()]/.test(normalized)) throw new Error("Los valores GS1 no pueden contener paréntesis.");
    return normalized;
  }

  // Convierte las filas guiadas en una cadena de elementos GS1.
  function buildGs1(rows) {
    if (!rows || !rows.length) throw new Error("Añade al menos un identificador de aplicación GS1.");
    return rows.map(function serializeAi(row) {
      return "(" + row.ai + ")" + validateAi(row.ai, row.value);
    }).join("");
  }

  // Construye la cabecera primaria y el mensaje secundario de MaxiCode.
  function buildMaxiCode(values) {
    var mode = Number(values.mode || 4);
    var message = String(values.text || "").trim();
    if (mode >= 4) {
      if (!message) throw new Error("Introduce el mensaje de MaxiCode.");
      return { payload: message, mode: mode };
    }
    var postal = String(values.postal || "").trim().toUpperCase();
    var country = String(values.country || "").trim();
    var service = String(values.service || "").trim();
    if (mode === 2 && !/^\d{1,9}$/.test(postal)) throw new Error("El modo 2 requiere un código postal numérico de hasta 9 dígitos.");
    if (mode === 3 && !/^[0-9A-Z ]{1,6}$/.test(postal)) throw new Error("El modo 3 requiere un código postal alfanumérico de hasta 6 caracteres.");
    if (!/^\d{3}$/.test(country) || !/^\d{3}$/.test(service)) throw new Error("País y clase de servicio deben tener exactamente 3 dígitos.");
    if (!message) throw new Error("Introduce el mensaje secundario de MaxiCode.");
    return { payload: [postal, country, service, message].join(String.fromCharCode(29)), mode: mode };
  }

  // Distingue variantes GS1 usando el identificador AIM del lector.
  function detectedLabel(result) {
    var identifier = result.symbologyIdentifier || "";
    if (result.format === "Code128" && identifier === "]C1") return "GS1-128";
    if (result.format === "DataMatrix" && identifier === "]d2") return "GS1 DataMatrix";
    if (result.format.indexOf("QRCode") > -1 && identifier === "]Q3") return "GS1 QR Code";
    var match = Object.keys(definitions).find(function matchDefinition(key) {
      return !definitions[key].gs1 && (definitions[key].reader === result.format || definitions[key].reader === result.symbology);
    });
    return match ? definitions[match].label : result.format;
  }

  app.BarcodeFormats = {
    definitions: definitions,
    applicationIdentifiers: applicationIdentifiers,
    get: get,
    readerFormats: readerFormats,
    calculateCheckDigit: calculateCheckDigit,
    normalizeCheckedNumber: normalizeCheckedNumber,
    normalizeUpce: normalizeUpce,
    buildLinear: buildLinear,
    buildGs1: buildGs1,
    buildMaxiCode: buildMaxiCode,
    detectedLabel: detectedLabel
  };
}(window.QRTool));
