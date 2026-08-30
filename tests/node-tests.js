"use strict";

var assert = require("node:assert/strict");
var path = require("node:path");
var root = path.resolve(__dirname, "..");
var qrcode = require(path.join(root, "docs/assets/vendor/qrcode-generator-2.0.4.js"));
var jsQR = require(path.join(root, "docs/assets/vendor/jsQR-1.4.0.js"));

global.window = { QRTool: {} };
require(path.join(root, "docs/assets/js/payloads.js"));

// Convierte una matriz QR en píxeles RGBA sin usar Canvas.
function rasterize(matrix, scale, margin, inverted) {
  var count = matrix.getModuleCount();
  var size = (count + margin * 2) * scale;
  var pixels = new Uint8ClampedArray(size * size * 4);
  for (var y = 0; y < size; y += 1) {
    for (var x = 0; x < size; x += 1) {
      var row = Math.floor(y / scale) - margin;
      var column = Math.floor(x / scale) - margin;
      var dark = row >= 0 && column >= 0 && row < count && column < count && matrix.isDark(row, column);
      var value = dark !== inverted ? 0 : 255;
      var index = (y * size + x) * 4;
      pixels[index] = value;
      pixels[index + 1] = value;
      pixels[index + 2] = value;
      pixels[index + 3] = 255;
    }
  }
  return { data: pixels, size: size };
}

// Genera una matriz QR UTF-8 con corrección alta.
function createMatrix(payload) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
  var matrix = qrcode(0, "H");
  matrix.addData(payload, "Byte");
  matrix.make();
  return matrix;
}

// Verifica la lectura normal e invertida de un payload.
function verifyRoundTrip(payload, inverted) {
  var raster = rasterize(createMatrix(payload), 8, 4, inverted);
  var result = jsQR(raster.data, raster.size, raster.size, { inversionAttempts: "attemptBoth" });
  assert.ok(result, "jsQR debe localizar el código");
  assert.equal(result.data, payload);
}

// Ejecuta las comprobaciones portables del proyecto.
function run() {
  var payloads = global.window.QRTool.Payloads;
  assert.equal(payloads.escapeWifi("Lab;42:a"), "Lab\\;42\\:a");
  assert.match(payloads.normalizeUrl("example.com"), /^https:\/\/example\.com/);
  // Confirma que el creador rechaza contenido vacío.
  assert.throws(function rejectEmptyText() {
    payloads.build("text", { text: "  " });
  });
  verifyRoundTrip("HormiDev QR Tool", false);
  verifyRoundTrip("Unicode: áéíóú · 🐜", false);
  verifyRoundTrip("QR invertido", true);
  process.stdout.write("PASS · payloads y 3 ciclos generar → leer\n");
}

run();
