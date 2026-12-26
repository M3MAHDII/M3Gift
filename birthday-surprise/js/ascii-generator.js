/* =====================================================
   ascii-generator.js — Character-cell rendering engine
   Renders a procedural "image function" as colored monospace characters.
   ===================================================== */

(function (global) {
  'use strict';

  var CHARS =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ' +
    'abcdefghijklmnopqrstuvwxyz' +
    '0123456789' +
    '@#$%&*+=-:;!?/|()[]{}<>';

  // Characters whose visual density suits darker / lighter areas
  var DENSE = 'MW@#%&8B0QODbagpqdbr'; // bright, heavy glyphs
  var LIGHT = '.:-,;!\'\"`~_^ ';        // sparse glyphs

  var INSTANCE_ID = 0;

  function AsciiRenderer(canvas, options) {
    options = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });

    this.id = ++INSTANCE_ID;
    this.cellW = options.cellW || 0;
    this.cellH = options.cellH || 0;
    this.cellSize = options.cellSize || 0;
    this.fontFamily = options.fontFamily || 'monospace';
    this.cellAspect = options.cellAspect || 0.62; // width / height ratio of a monospace cell
    this.quality = options.quality || 1; // 0..1 quality factor

    this.cols = 0;
    this.rows = 0;
    this.dpr = 1;

    // Scratch buffers
    this._chars = null;
    this._colorR = null;
    this._colorG = null;
    this._colorB = null;
    this._alpha = null;

    this._grid = null; // Float32Array of source samples (per cell)
    this._gridPrev = null;

    this._bound = {};

    this.resize();
  }

  AsciiRenderer.prototype.resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.dpr = dpr;

    var rect = this.canvas.getBoundingClientRect();
    var cssW = Math.max(1, rect.width);
    var cssH = Math.max(1, rect.height);

    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.cssW = cssW;
    this.cssH = cssH;
  };

  /* Recompute the character grid resolution from a desired cell size (in CSS px).
     Larger cells => fewer characters => faster. */
  AsciiRenderer.prototype.setCellSize = function (cssCellSize) {
    this.cellSize = Math.max(3, cssCellSize);
    this.cellH = this.cellSize;
    this.cellW = this.cellSize * this.cellAspect;

    this.cols = Math.max(1, Math.ceil(this.cssW / this.cellW));
    this.rows = Math.max(1, Math.ceil(this.cssH / this.cellH));

    // Recompute cell sizes so grid exactly covers canvas
    this.cellW = this.cssW / this.cols;
    this.cellH = this.cssH / this.rows;

    var n = this.cols * this.rows;
    this._chars = new Array(n);
    this._colorR = new Float32Array(n);
    this._colorG = new Float32Array(n);
    this._colorB = new Float32Array(n);
    this._alpha = new Float32Array(n);
    this._grid = new Float32Array(n);
    this._gridPrev = new Float32Array(n);

    this.ctx.font = '700 ' + (this.cellH * 1.04).toFixed(2) + 'px ' + this.fontFamily;
    this.ctx.textBaseline = 'middle';
    this.ctx.textAlign = 'center';
  };

  /* Pick a character deterministically-ish for a cell, weighted by brightness.
     Brightness b in [0,1]. Bright areas -> dense glyphs; dark -> sparse. */
  AsciiRenderer.prototype._pickChar = function (col, row, brightness) {
    // Deterministic hash so the same cell keeps the same char between frames
    var h = (col * 73856093) ^ (row * 19349663) ^ (this.id * 83492791);
    h = (h ^ (h >>> 13)) * 1274126177;
    h = (h ^ (h >>> 16)) >>> 0;
    var rnd = h / 4294967295;

    var set;
    if (brightness > 0.62) {
      set = DENSE;
    } else if (brightness < 0.22) {
      set = LIGHT;
    } else {
      set = CHARS;
    }
    var idx = Math.floor(rnd * set.length) % set.length;
    return set.charAt(idx);
  };

  /*
    sampleFn(u, v, out) -> writes out.r, out.g, out.b (0..255) and out.a (0..1)
    u,v are normalized [0..1] screen coordinates.
    Called once per cell.

    We render by filling a character grid and then drawing each glyph.
  */
  AsciiRenderer.prototype.render = function (sampleFn, time) {
    var cols = this.cols;
    var rows = this.rows;
    if (!cols || !rows || !this._chars) return;

    var cw = this.cellW;
    var ch = this.cellH;
    var ctx = this.ctx;
    var sample = { r: 0, g: 0, b: 0, a: 0 };

    var chars = this._chars;
    var cR = this._colorR, cG = this._colorG, cB = this._colorB, cA = this._alpha;

    var n = cols * rows;
    for (var i = 0; i < n; i++) {
      var col = i % cols;
      var row = (i - col) / cols;
      var u = (col + 0.5) / cols;
      var v = (row + 0.5) / rows;

      sample.r = 0; sample.g = 0; sample.b = 0; sample.a = 0;
      sampleFn(u, v, sample, time);

      cR[i] = sample.r;
      cG[i] = sample.g;
      cB[i] = sample.b;
      cA[i] = sample.a;

      var lum = (0.299 * sample.r + 0.587 * sample.g + 0.114 * sample.b) / 255;
      // Combined brightness used for glyph choice
      var brightness = lum * sample.a;
      if (brightness > 0.85) brightness = 0.85;
      chars[i] = this._pickChar(col, row, brightness);
    }

    // ---- Draw ----
    ctx.clearRect(0, 0, this.cssW, this.cssH);

    // Batch draw: group by character? Simpler: draw per cell with fillText.
    // To keep it fast we set fillStyle per cell only when it changes.
    var lastStyle = null;
    for (var j = 0; j < n; j++) {
      var a = cA[j];
      if (a <= 0.02) continue;

      var rr = cR[j] | 0;
      var gg = cG[j] | 0;
      var bb = cB[j] | 0;
      var style = 'rgba(' + rr + ',' + gg + ',' + bb + ',' + a.toFixed(3) + ')';
      if (style !== lastStyle) {
        ctx.fillStyle = style;
        lastStyle = style;
      }

      var c = j % cols;
      var r = (j - c) / cols;
      ctx.fillText(chars[j], c * cw + cw * 0.5, r * ch + ch * 0.52);
    }
  };

  /* Convenience: draw a pure-black background cell pass (for clearing).
     We rely on CSS background instead; nothing needed. */

  global.BS = global.BS || {};
  global.BS.AsciiRenderer = AsciiRenderer;
  global.BS.ASCII_CHARS = CHARS;
})(window);
