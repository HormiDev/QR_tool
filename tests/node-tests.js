"use strict";

var assert = require("node:assert/strict");
var path = require("node:path");
var root = path.resolve(__dirname, "..");
var qrcode = require(path.join(root, "docs/assets/vendor/qrcode-generator-2.0.4.js"));
var bwip = require(path.join(root, "docs/assets/vendor/bwip-js-4.11.2.js"));

global.window = { QRTool: {} };
require(path.join(root, "docs/assets/js/payloads.js"));
require(path.join(root, "docs/assets/js/barcode-formats.js"));

// Genera una matriz QR UTF-8 para comprobar el motor artístico.
function createMatrix(payload) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
  var matrix = qrcode(0, "H");
  matrix.addData(payload, "Byte");
  matrix.make();
  return matrix;
}

// Comprueba las reglas de checksum de los formatos comerciales.
function testChecksums(formats) {
  assert.equal(formats.normalizeCheckedNumber("590123412345", 12, "EAN-13"), "5901234123457");
  assert.equal(formats.normalizeCheckedNumber("5512345", 7, "EAN-8"), "55123457");
  assert.equal(formats.normalizeCheckedNumber("01234567890", 11, "UPC-A"), "012345678905");
  assert.equal(formats.normalizeUpce("0123450"), "01234505");
  assert.equal(formats.normalizeCheckedNumber("1001234500001", 13, "ITF-14"), "10012345000017");
  assert.throws(function rejectBadChecksum() { formats.normalizeCheckedNumber("5901234123458", 12, "EAN-13"); });
}

// Comprueba que los formatos restringidos y los campos GS1 ofrecen ejemplos.
function testInputExamples(formats) {
  ["ean13", "ean8", "upca", "upce", "code39", "itf14", "codabar", "itf"].forEach(function requireFormatExample(format) {
    assert.ok(formats.get(format).inputExample);
    assert.ok(formats.get(format).inputHint);
  });
  ["11", "15", "17"].forEach(function requireDateExample(ai) {
    assert.match(formats.applicationIdentifiers[ai].example, /^\d{6}$/);
  });
}

// Comprueba payloads guiados QR y GS1.
function testPayloads(formats) {
  var payloads = global.window.QRTool.Payloads;
  assert.equal(payloads.escapeWifi("Lab;42:a"), "Lab\\;42\\:a");
  assert.match(payloads.normalizeUrl("example.com"), /^https:\/\/example\.com/);
  assert.throws(function rejectEmptyText() { payloads.build("text", { text: "  " }); });
  assert.equal(formats.buildGs1([{ ai: "01", value: "09501101530003" }, { ai: "10", value: "LOT42" }]), "(01)09501101530003(10)LOT42");
  assert.throws(function rejectBadAiLength() { formats.buildGs1([{ ai: "01", value: "123" }]); });
}

// Crea un SVG con bwip-js y verifica que contiene geometría.
function verifySvg(options) {
  var svg = bwip.toSVG(options);
  assert.match(svg, /^<svg/);
  assert.match(svg, /viewBox=/);
}

// Comprueba que las 16 simbologías estándar están presentes localmente.
function testStandardGenerators() {
  var cases = [
    { bcid: "ean13", text: "5901234123457" }, { bcid: "ean8", text: "55123457" },
    { bcid: "upca", text: "012345678905" }, { bcid: "upce", text: "01234505" },
    { bcid: "code128", text: "HORMIDEV-128" }, { bcid: "code39", text: "HORMI-39" },
    { bcid: "gs1-128", text: "(01)09501101530003(10)LOT42" }, { bcid: "itf14", text: "10012345000017" },
    { bcid: "rationalizedCodabar", text: "A12345B" }, { bcid: "interleaved2of5", text: "123456" },
    { bcid: "datamatrix", text: "DATA MATRIX" }, { bcid: "pdf417", text: "PDF417" },
    { bcid: "azteccode", text: "AZTEC" }, { bcid: "gs1datamatrix", text: "(01)09501101530003" },
    { bcid: "gs1qrcode", text: "(01)09501101530003" }, { bcid: "maxicode", text: "MAXICODE", mode: 4 }
  ];
  cases.forEach(verifySvg);
}

// Comprueba payloads estructurados y libres de MaxiCode 2–6.
function testMaxiModes(formats) {
  for (var mode = 2; mode <= 6; mode += 1) {
    var values = mode < 4
      ? { mode: mode, postal: mode === 2 ? "28013" : "A1B2C3", country: "724", service: "001", text: "ENVIO" }
      : { mode: mode, text: "MODO " + mode };
    var built = formats.buildMaxiCode(values);
    verifySvg({ bcid: "maxicode", text: built.payload, mode: mode });
  }
}

// Ejecuta las comprobaciones portables del proyecto.
function run() {
  var formats = global.window.QRTool.BarcodeFormats;
  testChecksums(formats);
  testInputExamples(formats);
  testPayloads(formats);
  testStandardGenerators();
  testMaxiModes(formats);
  assert.ok(createMatrix("Unicode: áéíóú · 🐜").getModuleCount() > 20);
  process.stdout.write("PASS · validadores, payloads y 17 generadores locales\n");
}

run();
