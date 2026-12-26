/* =====================================================
   sparkles.js — Cinematic twinkling star/spark particles
   Drawn on a transparent 2D canvas behind the heart and texts.
   ===================================================== */

(function (global) {
  'use strict';

  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }

  function Sparkles(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.w = 0;
    this.h = 0;
    this.particles = [];
    this.raf = null;
    this.active = false;
    this.lastTs = 0;
    this.time = 0;
    this._tickBound = this._tick.bind(this);
    this._resizeBound = this.resize.bind(this);
    this.intensity = 1; // 0..1
  }

  Sparkles.prototype.resize = function () {
    if (!this.canvas) return;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  Sparkles.prototype._makeParticle = function (init) {
    var area = this.w * this.h;
    // Density: one particle per ~5500 px², capped for performance
    var count = clamp(Math.round(area / 5500), 30, 160);

    var p = {
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      // drift
      vx: (Math.random() - 0.5) * 6,      // px/sec
      vy: (Math.random() - 0.5) * 6 - 4,  // slight upward bias
      // twinkle
      twinkleSpeed: 1.2 + Math.random() * 2.8,
      twinklePhase: Math.random() * Math.PI * 2,
      size: 0.7 + Math.random() * 1.8,
      baseAlpha: 0.35 + Math.random() * 0.6,
      // color: white or warm gold
      warm: Math.random() < 0.35,
      // cross-flare for some
      flare: Math.random() < 0.22
    };

    if (init) {
      // Spread initial twinkle phases so they don't blink in sync
      p.twinklePhase = Math.random() * Math.PI * 2;
    }
    return p;
  };

  Sparkles.prototype._buildParticles = function () {
    this.particles = [];
    var area = this.w * this.h;
    var count = clamp(Math.round(area / 5500), 30, 160);
    for (var i = 0; i < count; i++) {
      this.particles.push(this._makeParticle(true));
    }
  };

  Sparkles.prototype.start = function () {
    if (this.active) return;
    this.active = true;
    this.resize();
    this._buildParticles();
    this.lastTs = 0;
    this.time = 0;
    global.addEventListener('resize', this._resizeBound);
    this.raf = global.requestAnimationFrame(this._tickBound);
  };

  Sparkles.prototype.stop = function () {
    this.active = false;
    if (this.raf) {
      global.cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    global.removeEventListener('resize', this._resizeBound);
  };

  Sparkles.prototype._tick = function (ts) {
    if (!this.active) return;
    var dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 0.016;
    this.lastTs = ts;
    this.time += dt;

    var ctx = this.ctx;
    var w = this.w, h = this.h;
    ctx.clearRect(0, 0, w, h);

    var t = this.time;
    var intensity = this.intensity;
    var parts = this.particles;

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];

      // Move
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Wrap around edges
      if (p.x < -4) p.x = w + 4;
      else if (p.x > w + 4) p.x = -4;
      if (p.y < -4) p.y = h + 4;
      else if (p.y > h + 4) p.y = -4;

      // Twinkle alpha
      var tw = 0.5 + 0.5 * Math.sin(t * p.twinkleSpeed + p.twinklePhase);
      var alpha = p.baseAlpha * (0.35 + tw * 0.65) * intensity;
      if (alpha <= 0.01) continue;

      var col = p.warm ? '255, 214, 170' : '255, 255, 255';

      // Soft glow halo
      var glowR = p.size * 5;
      var grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
      grad.addColorStop(0, 'rgba(' + col + ',' + (alpha * 0.55).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Core dot
      ctx.fillStyle = 'rgba(' + col + ',' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      // Cross flare for some stars
      if (p.flare) {
        var fl = p.size * (4 + tw * 4);
        ctx.strokeStyle = 'rgba(' + col + ',' + (alpha * 0.55).toFixed(3) + ')';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(p.x - fl, p.y);
        ctx.lineTo(p.x + fl, p.y);
        ctx.moveTo(p.x, p.y - fl);
        ctx.lineTo(p.x, p.y + fl);
        ctx.stroke();
      }
    }

    this.raf = global.requestAnimationFrame(this._tickBound);
  };

  global.BS = global.BS || {};
  global.BS.Sparkles = Sparkles;
})(window);
