// Adapta zxing-wasm a una interfaz pequeña y completamente offline.
(function defineBarcodeReader(app, global) {
  "use strict";

  var modulePromise = null;

  // Convierte el recurso Base64 local en bytes WASM.
  function decodeWasmBinary() {
    var encoded = global.ZXING_READER_WASM_BASE64;
    if (!encoded) throw new Error("No se encontró el motor local del lector.");
    var binary = global.atob(encoded);
    var bytes = new Uint8Array(binary.length);
    for (var index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    global.ZXING_READER_WASM_BASE64 = null;
    return bytes;
  }

  // Inicializa una sola vez el módulo WebAssembly con bytes locales.
  function prepare() {
    if (modulePromise) return modulePromise;
    if (!global.ZXingWASM) return Promise.reject(new Error("El lector multiformato no está disponible."));
    try {
      modulePromise = global.ZXingWASM.prepareZXingModule({
        overrides: { wasmBinary: decodeWasmBinary() },
        fireImmediately: true
      });
    } catch (error) {
      modulePromise = Promise.reject(error);
    }
    return modulePromise;
  }

  // Identifica las variantes GS1 mediante su identificador AIM.
  function gs1Key(result) {
    var identifier = result.symbologyIdentifier || "";
    if (result.symbology === "Code128" && identifier === "]C1") return "gs1128";
    if (result.symbology === "DataMatrix" && identifier === "]d2") return "gs1datamatrix";
    if (result.symbology === "QRCode" && identifier === "]Q3") return "gs1qrcode";
    return "";
  }

  // Relaciona el resultado canónico con el identificador usado en la interfaz.
  function formatKey(result, extra) {
    var gs1 = gs1Key(result);
    if (gs1) return gs1;
    if (extra.UPCE) return "upce";
    if (result.symbology === "ITF" && /^\d{14}$/.test(result.text)) return "itf14";
    var keys = Object.keys(app.BarcodeFormats.definitions);
    return keys.find(function findFormatKey(key) {
      var definition = app.BarcodeFormats.definitions[key];
      return !definition.gs1 && (definition.reader === result.format || definition.reader === result.symbology);
    }) || result.format.toLowerCase();
  }

  // Convierte un resultado de ZXing al contrato interno estable.
  function normalizeResult(result) {
    var extra = {};
    try { extra = JSON.parse(result.extra || "{}"); } catch (error) { extra = {}; }
    var key = formatKey(result, extra);
    var text = extra.UPCE || result.text;
    if (key === "upca" && text.length === 13 && text.charAt(0) === "0") text = text.slice(1);
    return {
      text: text,
      format: result.format,
      formatKey: key,
      formatLabel: app.BarcodeFormats.definitions[key] ? app.BarcodeFormats.get(key).label : app.BarcodeFormats.detectedLabel(result),
      symbology: result.symbology,
      symbologyIdentifier: result.symbologyIdentifier || "",
      isGs1: Boolean(gs1Key(result)),
      position: result.position,
      orientation: Number(result.orientation || 0),
      isInverted: Boolean(result.isInverted),
      isMirrored: Boolean(result.isMirrored),
      extra: extra
    };
  }

  // Comprueba los filtros GS1 que comparten simbología con códigos normales.
  function matchesFilter(result, filter) {
    if (!filter || filter === "all") return true;
    if (filter === "linear" || filter === "matrix") return app.BarcodeFormats.get(result.formatKey).group === filter;
    return result.formatKey === filter;
  }

  // Lee todos los símbolos permitidos de una imagen de píxeles.
  async function read(imageData, filter, maximum) {
    await prepare();
    var formats = app.BarcodeFormats.readerFormats(filter || "all");
    var results = await global.ZXingWASM.readBarcodes(imageData, {
      formats: formats,
      tryHarder: true,
      tryRotate: true,
      tryInvert: true,
      tryDownscale: true,
      maxNumberOfSymbols: Number(maximum || 0),
      textMode: "Plain"
    });
    return results.filter(function onlyValid(result) {
      return result.isValid && result.text;
    }).map(normalizeResult).filter(function applyRequestedFilter(result) {
      return matchesFilter(result, filter);
    });
  }

  // Lee directamente los píxeles actuales de un canvas.
  function readCanvas(canvas, filter, maximum) {
    var context = canvas.getContext("2d", { willReadFrequently: true });
    return read(context.getImageData(0, 0, canvas.width, canvas.height), filter, maximum);
  }

  app.BarcodeReader = {
    prepare: prepare,
    read: read,
    readCanvas: readCanvas,
    normalizeResult: normalizeResult
  };
}(window.QRTool, window));
