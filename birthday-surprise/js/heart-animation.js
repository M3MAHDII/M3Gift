/* =====================================================
   heart-animation.js — After the eye scene forms the heart,
   lift it to the top of the screen and render a pulsing
   character heart with a soft red glow behind it.
   ===================================================== */

(function (global) {
  'use strict';

  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  var HEART = [
    [255, 63, 117],
    [190, 24, 60],
    [255, 120, 168],
    [255, 96, 64]
  ];

  // Heart sampling in normalized centered coords.
  // Returns { inside, edge }.
  function heartField(nx, ny) {
    // The classic heart equation works in math coords (y up).
    // Screen coords are y-down, so flip y before evaluating.
    var fy = -ny;
    var q = nx * nx + fy * fy - 1.0;
    var val = q * q * q - nx * nx * fy * fy * fy;
    var inside = val <= 0.0;
    var dist = Math.sqrt(nx * nx + ny * ny);
    var edge = inside ? smoothstep(1.35, 0.55, dist) : 0;
    return { inside: inside, edge: edge, dist: dist };
  }

  function HeartAnimation() {
    this.canvas = null;
    this.renderer = null;
    this.raf = null;
    this.active = false;
    this.time = 0;
    this._lastTs = 0;
    this._resizeBound = null;
    this._tickBound = null;

    // Animated state driven by GSAP
    this.state = {
      centerX: 0.5,   // normalized screen x (0..1)
      centerY: 0.5,   // normalized screen y (0..1)
      size: 0.30,     // heart radius as fraction of min(screen w, h)
      pulse: 0,       // extra pulse scale 0..1
      glow: 0.5,      // glow intensity 0..1
      alpha: 1
    };

    this._quality = 1;
    this._frameCount = 0;
    this.tl = null;
  }

  HeartAnimation.prototype.init = function (canvas) {
    this.canvas = canvas;
    this.renderer = new global.BS.AsciiRenderer(canvas, {
      cellAspect: 0.62,
      fontFamily: 'monospace'
    });
    this._applyQuality();

    this._resizeBound = this._onResize.bind(this);
    window.addEventListener('resize', this._resizeBound);
    this._tickBound = this._tick.bind(this);
  };

  HeartAnimation.prototype._applyQuality = function () {
    var area = window.innerWidth * window.innerHeight;
    var base;
    if (area < 300000) base = 6.5;
    else if (area < 700000) base = 6.0;
    else if (area < 1600000) base = 5.6;
    else base = 5.2;
    this.renderer.setCellSize(base / this._quality);
  };

  HeartAnimation.prototype._onResize = function () {
    if (!this.renderer) return;
    this.renderer.resize();
    this._applyQuality();
  };

  HeartAnimation.prototype._tick = function (ts) {
    if (!this.active) return;

    var dt = this._lastTs ? Math.min(0.05, (ts - this._lastTs) / 1000) : 0.016;
    this._lastTs = ts;
    this.time += dt;

    // Adaptive quality
    this._frameCount++;
    var fps = 1 / Math.max(dt, 0.001);
    if (this._frameCount % 45 === 0) {
      if (fps < 38 && this._quality > 0.55) {
        this._quality = Math.max(0.55, this._quality - 0.1);
        this._applyQuality();
      } else if (fps > 55 && this._quality < 1) {
        this._quality = Math.min(1, this._quality + 0.05);
        this._applyQuality();
      }
    }

    var self = this;
    var st = this.state;
    var t = this.time;

    // Natural breathing pulse
    var pulsePhase = Math.sin(t * 2.2);
    var pulseScale = 1 + pulsePhase * 0.035 + st.pulse * 0.08;

    var rw = this.renderer.cssW;
    var rh = this.renderer.cssH;
    var minDim = Math.min(rw, rh);
    var radiusPx = minDim * st.size * pulseScale;

    // Glow center in normalized screen coords (same as heart)
    var gx = st.centerX;
    var gy = st.centerY;

    // Compute glow radius in world units
    var glowRadius = st.size * 1.9;

    this.renderer.render(function (u, v, out) {
      // Convert to centered coords, preserving aspect so heart stays round
      var aspect = rw / rh;
      var cx = (u - gx) * aspect;
      var cy = (v - gy);

      // Scale so that "1" = heart radius
      var nx = cx / st.size;
      var ny = cy / st.size;

      // Heart field (note: we flip ny inside heartField's equation using the standard formula)
      var h = heartField(nx, ny);

      if (h.inside) {
        // Character color variation
        var ang = Math.atan2(ny, nx);
        var band = Math.sin(ang * 6.0 + nx * 4.0 + ny * 3.0) * 0.5 + 0.5;
        var glow = Math.exp(-h.dist * h.dist * 0.9);
        var cr, cg, cb;
        if (band > 0.66) {
          cr = HEART[2][0]; cg = HEART[2][1]; cb = HEART[2][2];
        } else if (band > 0.33) {
          cr = HEART[0][0]; cg = HEART[0][1]; cb = HEART[0][2];
        } else {
          cr = HEART[1][0]; cg = HEART[1][1]; cb = HEART[1][2];
        }
        var bright = 0.62 + glow * 0.6;
        out.r = clamp(cr * bright, 0, 255);
        out.g = clamp(cg * bright, 0, 255);
        out.b = clamp(cb * bright, 0, 255);
        out.a = (0.72 + h.edge * 0.28) * st.alpha;
        return;
      }

      // Soft red glow behind the heart
      var dist = Math.sqrt(cx * cx + cy * cy) / glowRadius;
      if (dist < 1.0) {
        var g = (1 - dist);
        g = g * g * st.glow;
        out.r = 255;
        out.g = 60;
        out.b = 110;
        out.a = g * 0.22;
        return;
      }

      // Black background (transparent so the stage bg shows)
      out.r = 2; out.g = 2; out.b = 4;
      out.a = 0;
    });

    this.raf = requestAnimationFrame(this._tickBound);
  };

  HeartAnimation.prototype.start = function () {
    if (this.active) return;
    this.active = true;
    this._lastTs = 0;
    this.time = 0;
    this._applyQuality();
    this.raf = requestAnimationFrame(this._tickBound);
  };

  HeartAnimation.prototype.stop = function () {
    this.active = false;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    if (this.tl) {
      this.tl.kill();
      this.tl = null;
    }
  };

  HeartAnimation.prototype.destroy = function () {
    this.stop();
    if (this._resizeBound) {
      window.removeEventListener('resize', this._resizeBound);
    }
  };

  /*
    Run the lift animation: heart starts centered (where the eye scene ended),
    grows a bit, then travels to the upper area of the screen and stays there.
    onComplete is called when the heart has settled at the top.
  */
  HeartAnimation.prototype.lift = function (onComplete) {
    var gsap = global.gsap;
    var self = this;

    // Ensure the heart starts centered where the eye-scene heart was
    this.state.centerX = 0.5;
    this.state.centerY = 0.52;
    this.state.size = 0.26;
    this.state.glow = 0.5;
    this.state.alpha = 1;

    if (!gsap) {
      // Fallback: jump straight to final position
      this.state.centerY = 0.24;
      this.state.size = 0.30;
      if (typeof onComplete === 'function') onComplete();
      return;
    }

    var tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onComplete: function () {
        if (typeof onComplete === 'function') onComplete();
      }
    });

    // 1) slight enlargement at center (0.9s)
    tl.to(this.state, {
      size: 0.26,
      glow: 0.75,
      duration: 0.9,
      ease: 'power2.out'
    }, 0);

    // 2) travel upward to top area (2.1s) — keep the whole heart inside the frame:
    //    the heart spans roughly ±1.1 × size vertically, so top = centerY - 1.1*size.
    //    With centerY 0.30 and size 0.215, top ≈ 0.064 (safe margin below the top edge).
    tl.to(this.state, {
      centerY: 0.27,
      size: 0.215,
      duration: 2.2,
      ease: 'power2.inOut'
    }, 0.9);

    // 3) settle + subtle glow (0.8s)
    tl.to(this.state, {
      glow: 0.55,
      duration: 0.8,
      ease: 'power1.inOut'
    }, 3.1);

    this.tl = tl;
  };

  global.BS = global.BS || {};
  global.BS.HeartAnimation = HeartAnimation;
})(window);
