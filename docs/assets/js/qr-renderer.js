// Registra el generador visual basado en matriz y Canvas.
(function defineRenderer(app, global) {
  "use strict";

  // Genera una matriz QR usando bytes UTF-8 y versión automática.
  function createMatrix(payload, level) {
    global.qrcode.stringToBytes = global.qrcode.stringToBytesFuncs["UTF-8"];
    var matrix = global.qrcode(0, level);
    matrix.addData(payload, "Byte");
    matrix.make();
    return matrix;
  }

  // Convierte un color hexadecimal CSS en canales RGB.
  function hexToRgb(hex) {
    var normalized = hex.replace("#", "");
    if (normalized.length === 3) {
      // Duplica cada dígito de la notación hexadecimal corta.
      normalized = normalized.split("").map(function doubleDigit(digit) {
        return digit + digit;
      }).join("");
    }
    return {
      r: parseInt(normalized.slice(0, 2), 16),
      g: parseInt(normalized.slice(2, 4), 16),
      b: parseInt(normalized.slice(4, 6), 16)
    };
  }

  // Calcula la luminancia relativa de un color según WCAG.
  function luminance(hex) {
    var rgb = hexToRgb(hex);
    // Convierte cada canal sRGB a luminancia lineal.
    var channels = [rgb.r, rgb.g, rgb.b].map(function linearize(channel) {
      var value = channel / 255;
      return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return (0.2126 * channels[0]) + (0.7152 * channels[1]) + (0.0722 * channels[2]);
  }

  // Calcula el contraste entre los módulos y el fondo.
  function contrastRatio(foreground, background) {
    var light = Math.max(luminance(foreground), luminance(background));
    var dark = Math.min(luminance(foreground), luminance(background));
    return (light + 0.05) / (dark + 0.05);
  }

  // Añade un rectángulo redondeado compatible con navegadores antiguos.
  function roundedRect(context, x, y, width, height, radius) {
    var safeRadius = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + safeRadius, y);
    context.arcTo(x + width, y, x + width, y + height, safeRadius);
    context.arcTo(x + width, y + height, x, y + height, safeRadius);
    context.arcTo(x, y + height, x, y, safeRadius);
    context.arcTo(x, y, x + width, y, safeRadius);
    context.closePath();
  }

  // Indica si una celda pertenece a uno de los patrones de referencia.
  function isFinderCell(row, column, count) {
    var top = row < 7;
    var left = column < 7;
    var right = column >= count - 7;
    var bottom = row >= count - 7;
    return (top && left) || (top && right) || (bottom && left);
  }

  // Dibuja un módulo de datos con el estilo solicitado.
  function drawModule(context, x, y, unit, style) {
    if (style === "dots") {
      context.beginPath();
      context.arc(x + unit / 2, y + unit / 2, unit * 0.48, 0, Math.PI * 2);
      context.fill();
      return;
    }
    if (style === "rounded") {
      roundedRect(context, x + unit * 0.05, y + unit * 0.05, unit * 0.9, unit * 0.9, unit * 0.3);
      context.fill();
      return;
    }
    context.fillRect(x, y, unit + 0.05, unit + 0.05);
  }

  // Dibuja todos los módulos salvo los tres patrones personalizados.
  function drawDataModules(context, matrix, config, unit, offset) {
    var count = matrix.getModuleCount();
    context.fillStyle = config.foreground;
    for (var row = 0; row < count; row += 1) {
      for (var column = 0; column < count; column += 1) {
        if (matrix.isDark(row, column) && !isFinderCell(row, column, count)) {
          drawModule(context, offset + column * unit, offset + row * unit, unit, config.moduleStyle);
        }
      }
    }
  }

  // Dibuja un patrón de referencia exterior e interior.
  function drawFinder(context, column, row, unit, offset, config) {
    var x = offset + column * unit;
    var y = offset + row * unit;
    var radius = config.eyeStyle === "rounded" ? unit * 1.35 : 0;
    context.fillStyle = config.eyeColor;
    roundedRect(context, x, y, unit * 7, unit * 7, radius);
    context.fill();
    if (config.transparent) {
      context.save();
      context.globalCompositeOperation = "destination-out";
      roundedRect(context, x + unit, y + unit, unit * 5, unit * 5, Math.max(0, radius - unit * 0.25));
      context.fill();
      context.restore();
    } else {
      context.fillStyle = config.background;
      roundedRect(context, x + unit, y + unit, unit * 5, unit * 5, Math.max(0, radius - unit * 0.25));
      context.fill();
    }
    context.fillStyle = config.eyeInnerColor;
    roundedRect(context, x + unit * 2, y + unit * 2, unit * 3, unit * 3, radius * 0.55);
    context.fill();
  }

  // Dibuja los tres patrones de referencia del QR.
  function drawFinders(context, count, unit, offset, config) {
    drawFinder(context, 0, 0, unit, offset, config);
    drawFinder(context, count - 7, 0, unit, offset, config);
    drawFinder(context, 0, count - 7, unit, offset, config);
  }

  // Coloca un logo central con una zona protectora clara.
  function drawLogo(context, image, size, ratio) {
    if (!image) return;
    var logoSize = size * ratio;
    var padding = Math.max(4, logoSize * 0.09);
    var x = (size - logoSize) / 2;
    var y = (size - logoSize) / 2;
    context.fillStyle = "rgba(255,255,255,0.96)";
    roundedRect(context, x - padding, y - padding, logoSize + padding * 2, logoSize + padding * 2, padding * 1.4);
    context.fill();
    context.save();
    roundedRect(context, x, y, logoSize, logoSize, logoSize * 0.12);
    context.clip();
    context.drawImage(image, x, y, logoSize, logoSize);
    context.restore();
  }

  // Renderiza el QR completo en el canvas y devuelve su matriz.
  function render(canvas, payload, config) {
    var matrix = createMatrix(payload, config.errorLevel);
    var count = matrix.getModuleCount();
    var totalUnits = count + config.quietZone * 2;
    var unit = config.size / totalUnits;
    var offset = config.quietZone * unit;
    var context = canvas.getContext("2d", { alpha: true });
    canvas.width = config.size;
    canvas.height = config.size;
    context.clearRect(0, 0, config.size, config.size);
    if (!config.transparent) {
      context.fillStyle = config.background;
      context.fillRect(0, 0, config.size, config.size);
    }
    drawDataModules(context, matrix, config, unit, offset);
    drawFinders(context, count, unit, offset, config);
    drawLogo(context, config.logo, config.size, config.logoRatio);
    return matrix;
  }

  app.Renderer = {
    render: render,
    createMatrix: createMatrix,
    contrastRatio: contrastRatio
  };
}(window.QRTool, window));
