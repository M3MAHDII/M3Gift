/* =====================================================
   eye-animation.js — Cinematic procedural eye scene
   All visuals are produced by colored monospace characters.
   ===================================================== */

(function (global) {
  'use strict';

  // ---------- small math helpers ----------
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function hash2(x, y) {
    var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  // ---------- color helpers ----------
  function setRGB(out, r, g, b, a) {
    out.r = r; out.g = g; out.b = b; out.a = (a === undefined ? 1 : a);
  }
  function mixRGB(out, c1, c2, t, a) {
    out.r = c1[0] + (c2[0] - c1[0]) * t;
    out.g = c1[1] + (c2[1] - c1[1]) * t;
    out.b = c1[2] + (c2[2] - c1[2]) * t;
    out.a = (a === undefined ? 1 : a);
  }
  function rgba(out, c, a) {
    out.r = c[0]; out.g = c[1]; out.b = c[2]; out.a = a;
  }

  // ---------- Palettes ----------
  // Skin tones (beige, cream, light brown, medium brown, natural pink, dark brown)
  var SKIN = [
    [238, 205, 170],  // light beige
    [246, 226, 200],  // cream
    [214, 170, 126],  // light brown
    [186, 132, 92],   // medium brown
    [232, 176, 160],  // natural pink
    [130, 88, 62]     // dark brown
  ];
  // Iris tones (brown, honey, hazel, gold, reddish brown)
  var IRIS = [
    [92, 54, 30],     // brown
    [176, 122, 46],   // honey
    [124, 82, 44],    // hazel
    [214, 168, 72],   // gold
    [126, 52, 34]     // reddish brown
  ];
  // Pupil
  var PUPIL_DEEP = [4, 3, 6];
  var PUPIL_SHADE = [16, 12, 20];
  // Heart colors (light red, dark red, pink, orange-red)
  var HEART = [
    [255, 63, 117],   // main red
    [190, 24, 60],    // dark red
    [255, 120, 168],  // pink
    [255, 96, 64]     // orange-red
  ];

  // ---------- The procedural eye ----------
  // Scene coordinates: we work in a normalized "world" where the eye is centered at (0,0),
  // with the eye opening roughly from x:-1.0..1.0 and y:-0.55..0.55.
  // The camera maps screen (u,v) -> world (wx, wy) with a zoom factor and offset.

  var EyeScene = {
    // camera state (animated by GSAP)
    cam: {
      zoom: 0.32,     // 0.32 = wide (see skin), 1.0 = full eye, ~1.95 = iris, ~4.6 = pupil
      x: 0.02,
      y: 0.02,
      rot: 0
    },
    // phase: 0 = normal eye, 1 = red point, 2 = heart
    redPoint: 0,
    heart: 0,
    heartScale: 1,
    time: 0,

    // screen-space aspect helper (so the eye isn't stretched on tall screens)
    aspect: 1,

    // sample function
    sample: function (u, v, out, time) {
      var self = EyeScene;
      // Map to world coords
      // We keep aspect so the eye is circular-ish: use height-based scaling.
      var aspect = self.aspect;
      // center of screen in world
      var cx = (u - 0.5);
      var cy = (v - 0.5) * (1 / aspect);

      // camera
      var z = self.cam.zoom;
      var wx = cx / z + self.cam.x;
      var wy = cy / z + self.cam.y;

      // subtle breathing motion
      var t = time || 0;
      var breath = Math.sin(t * 1.3) * 0.004;
      wx += breath;
      wy += Math.cos(t * 1.1) * 0.003;

      // ---- Eye geometry ----
      // Eye opening: an almond shape approximated by a superellipse
      // Horizontal half-width of the eye
      var eyeHalfW = 0.95;
      // Vertical half-height (max at center, tapering at corners)
      var eyeHalfH = 0.46;

      // normalized eye coords
      var ex = wx / eyeHalfW;
      var ey = wy / eyeHalfH;

      // Almond shape: |ey| <= (1 - |ex|^p)^(1/q) — use a lens/almond profile
      // Use a shape function: top/bottom boundary as function of ex
      var ax = clamp(Math.abs(ex), 0, 1);
      // almond lid profile: fat in middle, pointed at ends
      var lid = Math.pow(1 - Math.pow(ax, 2.2), 0.72);
      // Slight upward tilt for a natural look
      var lidTop = lid * 1.0;
      var lidBottom = lid * 0.92;

      var insideEye = ax <= 1 && ey <= lidTop && ey >= -lidBottom;

      // Distance to eyelid edges (for lash/skin blend)
      var dTop = lidTop - ey;         // >0 inside, 0 on top lid
      var dBot = ey + lidBottom;      // >0 inside, 0 on bottom lid
      var edgeD = Math.min(dTop, dBot);

      // ---- Iris / pupil ----
      // Iris centered slightly up
      var irisCenterX = 0.0;
      var irisCenterY = -0.02;
      var irisR = 0.36;             // iris radius in world units
      var pupilR = 0.125;           // pupil radius (~35% of iris)

      var dx = wx - irisCenterX;
      var dy = wy - irisCenterY;
      var dr = Math.sqrt(dx * dx + dy * dy);

      // ---- HIGHLIGHT ----
      var hlX = irisCenterX - 0.10;
      var hlY = irisCenterY - 0.10;
      var hdx = wx - hlX, hdy = wy - hlY;
      var hlR = 0.055;
      var hlD = Math.sqrt(hdx * hdx + hdy * hdy);

      // =================== PHASE 2: HEART ===================
      if (self.heart > 0.001) {
        // Heart equation in centered coords, scaled
        var hScale = self.heartScale;
        var hx = wx * 1.0;
        var hy = (wy + 0.02) * 1.0;
        // standard heart curve: (x^2 + y^2 - 1)^3 - x^2*y^3 <= 0
        // evaluated in math coords (y up), so we flip the screen-down y.
        // Keep the heart at a roughly constant screen size regardless of zoom.
        var heartR = (0.18 / self.cam.zoom) * hScale;
        var nx = hx / heartR;
        var ny = -hy / heartR; // ny is now math-coords (y up)
        var q = nx * nx + ny * ny - 1.0;
        var hval = q * q * q - nx * nx * ny * ny * ny;
        var insideHeart = hval <= 0.0;

        // Soft edge factor
        var heartEdge = insideHeart ? 1 : 0;
        if (insideHeart) {
          // distance to boundary approximation
          var dist = Math.sqrt(nx * nx + ny * ny);
          heartEdge = smoothstep(1.35, 0.55, dist);
        }

        if (self.heart >= 0.999) {
          // fully formed heart — black background, heart from chars
          if (insideHeart) {
            // color variation across the heart
            var ang = Math.atan2(ny, nx);
            var band = Math.sin(ang * 6.0 + nx * 4.0 + ny * 3.0) * 0.5 + 0.5;
            var glow = Math.exp(-(nx * nx + ny * ny) * 0.9);
            var cA = HEART[0], cB = HEART[1], cC = HEART[2];
            var rr, gg, bb;
            if (band > 0.66) {
              rr = cC[0]; gg = cC[1]; bb = cC[2];
            } else if (band > 0.33) {
              rr = cA[0]; gg = cA[1]; bb = cA[2];
            } else {
              rr = cB[0]; gg = cB[1]; bb = cB[2];
            }
            // center brighter
            var bright = 0.65 + glow * 0.55;
            out.r = clamp(rr * bright, 0, 255);
            out.g = clamp(gg * bright, 0, 255);
            out.b = clamp(bb * bright, 0, 255);
            out.a = 0.72 + heartEdge * 0.28;
          } else {
            // black background
            out.r = 2; out.g = 2; out.b = 4; out.a = 0.0;
          }
          return;
        } else {
          // Morphing from red point -> heart
          // Blend: red point at center with growing heart
          var mix = self.heart;
          // heart grows from center
          var heartAlpha = insideHeart ? heartEdge * mix : 0;
          // red point at center
          var rpR = lerp(0.02, 0.0, mix);
          var rpAlpha = (dr < rpR ? 1 : 0) * (1 - mix);
          if (heartAlpha > 0.01) {
            var c1 = HEART[0];
            out.r = c1[0]; out.g = c1[1]; out.b = c1[2];
            out.a = clamp(heartAlpha, 0, 1);
            return;
          }
          if (rpAlpha > 0.01) {
            var c2 = HEART[1];
            out.r = 255; out.g = 60; out.b = 100;
            out.a = rpAlpha;
            return;
          }
          out.r = 2; out.g = 2; out.b = 4; out.a = 0;
          return;
        }
      }

      // =================== PHASE 1: RED POINT ===================
      if (self.redPoint > 0.001) {
        // While red point is active, the eye is mostly black (we are at the pupil)
        // Show a small red point growing at center
        var rp = self.redPoint;
        var pointR = lerp(0.012, 0.045, rp);
        // Color goes from dark red -> bright red
        var col = [lerp(140, 255, rp), lerp(20, 70, rp), lerp(40, 110, rp)];

        // hard center point
        if (dr < pointR) {
          // soft edge
          var edge = smoothstep(pointR, pointR * 0.55, dr);
          out.r = col[0]; out.g = col[1]; out.b = col[2];
          out.a = clamp(edge * (0.55 + rp * 0.45), 0, 1);
          return;
        }
        // background: dark pupil
        out.r = 2; out.g = 2; out.b = 4; out.a = 0;
        return;
      }

      // =================== NORMAL EYE ===================

      // ---- Sclera (white of the eye) ----
      if (insideEye && dr > irisR) {
        // white with subtle pink near edges, shading near lids
        var scleraShade = smoothstep(0.0, 0.14, edgeD);
        var rr2 = lerp(232, 250, scleraShade);
        var gg2 = lerp(210, 246, scleraShade);
        var bb2 = lerp(205, 248, scleraShade);
        // reddish/pink corner
        var corner = smoothstep(0.55, 1.0, ax);
        rr2 = lerp(rr2, 226, corner * 0.5);
        gg2 = lerp(gg2, 186, corner * 0.5);
        bb2 = lerp(bb2, 176, corner * 0.5);
        // veins faint
        var vein = hash2(Math.floor(wx * 9), Math.floor(wy * 9));
        if (vein > 0.86) {
          rr2 = lerp(rr2, 210, 0.35);
          gg2 = lerp(gg2, 150, 0.35);
          bb2 = lerp(bb2, 150, 0.35);
        }
        out.r = rr2; out.g = gg2; out.b = bb2;
        out.a = 0.92;
        return;
      }

      // ---- Iris ----
      if (insideEye && dr <= irisR && dr > pupilR) {
        // radial fibers
        var ang = Math.atan2(dy, dx);
        var rnorm = (dr - pupilR) / (irisR - pupilR); // 0 at pupil, 1 at iris edge

        // Choose iris color bands (radial)
        var bands = Math.sin(ang * 26.0 + rnorm * 7.0) * 0.5 + 0.5;
        var bands2 = Math.sin(ang * 13.0 - rnorm * 4.0) * 0.5 + 0.5;
        var radial = Math.pow(rnorm, 0.75);

        // Base iris color: blend between dark brown center and honey/gold edge
        var cCenter = IRIS[0];
        var cMid = IRIS[2];
        var cEdge = (bands > 0.55) ? IRIS[3] : IRIS[1];
        var cr, cg, cb;
        if (radial < 0.45) {
          var tt = radial / 0.45;
          cr = lerp(cCenter[0], cMid[0], tt);
          cg = lerp(cCenter[1], cMid[1], tt);
          cb = lerp(cCenter[2], cMid[2], tt);
        } else {
          var tt2 = (radial - 0.45) / 0.55;
          cr = lerp(cMid[0], cEdge[0], tt2);
          cg = lerp(cMid[1], cEdge[1], tt2);
          cb = lerp(cMid[2], cEdge[2], tt2);
        }

        // fiber brightness
        var fiber = 0.72 + bands * 0.4 + bands2 * 0.16;
        // limbal ring (dark ring at outer iris)
        var limb = smoothstep(1.0, 0.86, rnorm);
        fiber *= 0.55 + limb * 0.45;

        cr *= fiber; cg *= fiber; cb *= fiber;

        // slight reddish glow toward pupil edge
        var redGlow = smoothstep(0.35, 0.0, rnorm) * 0.25;
        cr = lerp(cr, 150, redGlow);

        out.r = clamp(cr, 0, 255);
        out.g = clamp(cg, 0, 255);
        out.b = clamp(cb, 0, 255);
        out.a = 0.96;
        return;
      }

      // ---- Pupil ----
      if (insideEye && dr <= pupilR) {
        // deep black with very subtle blue-ish shading
        var pr = smoothstep(pupilR, 0.0, dr);
        var rr3 = lerp(PUPIL_SHADE[0], PUPIL_DEEP[0], pr);
        var gg3 = lerp(PUPIL_SHADE[1], PUPIL_DEEP[1], pr);
        var bb3 = lerp(PUPIL_SHADE[2], PUPIL_DEEP[2], pr);
        out.r = rr3; out.g = gg3; out.b = bb3;
        out.a = 1;
        return;
      }

      // ---- Highlight (on pupil/iris) ----
      if (hlD < hlR && insideEye) {
        var hAlpha = smoothstep(hlR, hlR * 0.4, hlD);
        out.r = 255; out.g = 255; out.b = 255;
        out.a = hAlpha * 0.95;
        return;
      }

      // ---- Eyelid / lash line ----
      if (insideEye) {
        // thin dark rim just inside lid
        var rim = smoothstep(0.05, 0.0, edgeD);
        if (rim > 0.02) {
          var c = [22, 12, 18];
          out.r = c[0]; out.g = c[1]; out.b = c[2];
          out.a = rim * 0.9;
          return;
        }
      }

      // ---- Lashes (outside eye, above top lid) ----
      if (ax <= 1.05 && ey > lidTop && ey < lidTop + 0.22) {
        var lashD = ey - lidTop;
        // lash strands: periodically spaced
        var strand = Math.sin(wx * 46.0 + Math.sin(wx * 9.0) * 2.0);
        if (strand > 0.55 && lashD < 0.13) {
          var lashFade = smoothstep(0.13, 0.0, lashD);
          var lc = [30, 16, 22];
          out.r = lc[0]; out.g = lc[1]; out.b = lc[2];
          out.a = lashFade * 0.9;
          return;
        }
      }

      // ---- Skin (everything else) ----
      // Build skin with soft shading around the eye socket
      // shade darker toward eye (orbital socket), lighter at top-left key light
      var distToEye = 0;
      if (insideEye) {
        distToEye = 0;
      } else if (ax <= 1 && ey > lidTop) {
        distToEye = ey - lidTop;
      } else if (ax <= 1 && ey < -lidBottom) {
        distToEye = -lidBottom - ey;
      } else {
        // outside horizontally
        var ddx = Math.max(0, Math.abs(ex) - 1) * eyeHalfW;
        var ddy = Math.max(0, Math.max(ey - lidTop, -lidBottom - ey)) * eyeHalfH;
        distToEye = Math.sqrt(ddx * ddx + ddy * ddy);
      }

      // socket shadow near eye
      var socket = smoothstep(0.42, 0.0, distToEye); // 0 far, 1 at eye
      // key light from upper-left
      var key = (0.5 - (wx * 0.35)) + (0.45 - wy * 0.5) * 0.55;
      key = clamp(key, 0, 1);

      // base skin tone: pick between light brown / medium brown / beige
      var toneT = clamp(0.35 + key * 0.55 - socket * 0.4, 0, 1);
      var baseA = SKIN[0]; // light beige
      var baseB = SKIN[3]; // medium brown
      var rr4 = lerp(baseB[0], baseA[0], toneT);
      var gg4 = lerp(baseB[1], baseA[1], toneT);
      var bb4 = lerp(baseB[2], baseA[2], toneT);

      // pink flush around eye
      var flush = smoothstep(0.55, 0.0, distToEye) * 0.32;
      rr4 = lerp(rr4, SKIN[4][0], flush * 0.55);
      gg4 = lerp(gg4, SKIN[4][1], flush * 0.55);
      bb4 = lerp(bb4, SKIN[4][2], flush * 0.55);

      // socket darkening (dark brown)
      rr4 = lerp(rr4, SKIN[5][0], socket * 0.42);
      gg4 = lerp(gg4, SKIN[5][1], socket * 0.42);
      bb4 = lerp(bb4, SKIN[5][2], socket * 0.42);

      // fine skin texture (pores / freckles) using hash noise
      var tex = (hash2(Math.floor(wx * 60), Math.floor(wy * 60)) - 0.5) * 12;
      rr4 = clamp(rr4 + tex, 0, 255);
      gg4 = clamp(gg4 + tex, 0, 255);
      bb4 = clamp(bb4 + tex, 0, 255);

      // eyebrow: soft band above the eye
      var browY = lidTop + 0.42;
      if (ax <= 0.95 && ey > browY && ey < browY + 0.16) {
        var browT = smoothstep(0.16, 0.0, Math.abs(ey - (browY + 0.08)));
        var browHair = hash2(Math.floor(wx * 80), Math.floor(wy * 30));
        if (browHair > 0.42) {
          var browColor = [58, 34, 22];
          var bt = browT * 0.85;
          rr4 = lerp(rr4, browColor[0], bt);
          gg4 = lerp(gg4, browColor[1], bt);
          bb4 = lerp(bb4, browColor[2], bt);
        }
      }

      // overall vignette to keep focus on eye
      var vign = 1 - smoothstep(0.55, 1.35, Math.sqrt(wx * wx + wy * wy * 1.3)) * 0.55;
      rr4 *= vign; gg4 *= vign; bb4 *= vign;

      out.r = clamp(rr4, 0, 255);
      out.g = clamp(gg4, 0, 255);
      out.b = clamp(bb4, 0, 255);
      out.a = 0.96;
    }
  };

  // =====================================================
  //  Controller: runs the cinematic GSAP timeline
  // =====================================================
  function EyeAnimation() {
    this.renderer = null;
    this.canvas = null;
    this.raf = null;
    this.tl = null;
    this.active = false;
    this.time = 0;
    this.onHeartFormed = null;
    this.onSceneComplete = null;
    this._resizeBound = null;
    this._tickBound = null;
    this._quality = 1;
    this._qualityTick = 0;
    this._frameCount = 0;
    this._lastTs = 0;
  }

  EyeAnimation.prototype.init = function (canvas, callbacks) {
    this.canvas = canvas;
    callbacks = callbacks || {};
    this.onHeartFormed = callbacks.onHeartFormed || null;
    this.onSceneComplete = callbacks.onSceneComplete || null;

    this.renderer = new global.BS.AsciiRenderer(canvas, {
      cellAspect: 0.62,
      fontFamily: 'monospace'
    });

    // initial cell size — adapt to screen
    this._applyQuality();

    this._resizeBound = this._onResize.bind(this);
    window.addEventListener('resize', this._resizeBound);

    this._tickBound = this._tick.bind(this);

    // reset camera
    EyeScene.cam.zoom = 0.32;
    EyeScene.cam.x = 0.02;
    EyeScene.cam.y = 0.02;
    EyeScene.redPoint = 0;
    EyeScene.heart = 0;
    EyeScene.heartScale = 1;
    EyeScene.aspect = 1;
  };

  EyeAnimation.prototype._applyQuality = function () {
    // Base cell size in CSS px. Smaller = denser = slower.
    var area = window.innerWidth * window.innerHeight;
    var base;
    if (area < 300000) {         // small phone
      base = 6.5;
    } else if (area < 700000) {  // large phone / small tablet
      base = 6.0;
    } else if (area < 1600000) { // laptop
      base = 5.6;
    } else {                     // large desktop
      base = 5.2;
    }
    // scale inversely with quality factor (lower quality -> larger cells)
    var cell = base / this._quality;
    this.renderer.setCellSize(cell);
    this._updateAspect();
  };

  EyeAnimation.prototype._updateAspect = function () {
    // aspect = width/height; we want vertical world coords scaled so the eye stays round
    var w = this.renderer.cssW || window.innerWidth;
    var h = this.renderer.cssH || window.innerHeight;
    EyeScene.aspect = w / h;
  };

  EyeAnimation.prototype._onResize = function () {
    if (!this.renderer) return;
    this.renderer.resize();
    this._applyQuality();
  };

  EyeAnimation.prototype._tick = function (ts) {
    if (!this.active) return;

    var dt = this._lastTs ? Math.min(0.05, (ts - this._lastTs) / 1000) : 0.016;
    this._lastTs = ts;
    this.time += dt;
    EyeScene.time = this.time;

    // Adaptive quality: if frame time is too high, reduce density.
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

    this.renderer.render(EyeScene.sample, this.time);

    this.raf = requestAnimationFrame(this._tickBound);
  };

  EyeAnimation.prototype.start = function () {
    if (this.active) return;
    this.active = true;
    this._lastTs = 0;
    this.time = 0;

    // Reset
    EyeScene.cam.zoom = 0.32;
    EyeScene.cam.x = 0.02;
    EyeScene.cam.y = 0.02;
    EyeScene.redPoint = 0;
    EyeScene.heart = 0;
    EyeScene.heartScale = 1;

    this._applyQuality();
    this.raf = requestAnimationFrame(this._tickBound);

    this._buildTimeline();
  };

  EyeAnimation.prototype.stop = function () {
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

  EyeAnimation.prototype.destroy = function () {
    this.stop();
    if (this._resizeBound) {
      window.removeEventListener('resize', this._resizeBound);
    }
  };

  EyeAnimation.prototype._buildTimeline = function () {
    var self = this;
    var gsap = global.gsap;
    if (!gsap) return;

    var tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' }
    });

    // 0.0 -> 3.2s : zoom from skin (wide) to full eye
    tl.to(EyeScene.cam, {
      zoom: 1.0,
      x: 0.0,
      y: 0.0,
      duration: 3.4,
      ease: 'power2.inOut'
    }, 0);

    // 3.4 -> 6.4s : zoom into iris
    tl.to(EyeScene.cam, {
      zoom: 1.95,
      x: 0.0,
      y: -0.012,
      duration: 3.2,
      ease: 'power2.inOut'
    }, 3.4);

    // 6.6 -> 9.6s : zoom into pupil
    tl.to(EyeScene.cam, {
      zoom: 4.6,
      x: 0.0,
      y: -0.02,
      duration: 3.2,
      ease: 'power2.inOut'
    }, 6.6);

    // 9.8 -> 11.0s : red point appears & grows
    tl.to(EyeScene, {
      redPoint: 1,
      duration: 1.4,
      ease: 'power1.inOut'
    }, 9.8);

    // 11.2 -> 12.4s : red point shrinks into heart seed
    tl.to(EyeScene, {
      heart: 1,
      duration: 1.5,
      ease: 'power2.inOut'
    }, 11.2);

    tl.add(function () {
      if (typeof self.onHeartFormed === 'function') {
        self.onHeartFormed();
      }
    }, 12.75);

    tl.add(function () {
      if (typeof self.onSceneComplete === 'function') {
        self.onSceneComplete();
      }
    }, 13.0);

    this.tl = tl;
    tl.play(0);
  };

  // Expose the scene for other modules (heart animation stage can reuse sample state)
  global.BS = global.BS || {};
  global.BS.EyeScene = EyeScene;
  global.BS.EyeAnimation = EyeAnimation;
})(window);
