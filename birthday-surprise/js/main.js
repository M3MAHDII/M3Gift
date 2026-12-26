/* =====================================================
   main.js — App bootstrap & interaction wiring
   ===================================================== */

(function (global) {
  'use strict';

  var BS = global.BS;
  var Nav = BS.Navigation;
  var gsap = global.gsap;

  var eyeAnim = null;
  var heartAnim = null;
  var message = null;
  var sparkles = null;

  // Track whether the user has already started the scene (guards double clicks)
  var sceneStarted = false;
  var giftEntered = false;

  // ---------- Welcome stage ----------
  function animateWelcome() {
    var stage = Nav.getStageEl('welcome');
    if (!stage) return;

    var eyebrow = stage.querySelector('.eyebrow-en');
    var title = stage.querySelector('.welcome-title');
    var sub = stage.querySelector('.welcome-sub');
    var btn = stage.querySelector('#btn-start');

    if (!gsap) return;

    gsap.set([eyebrow, title, sub], { opacity: 0, y: 14 });
    gsap.set(btn, { opacity: 0, scale: 0.85, transformOrigin: 'center' });

    var tl = gsap.timeline({ delay: 0.2 });
    tl.to(eyebrow, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' })
      .to(title, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 0.35)
      .to(sub, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 0.7)
      .to(btn, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' }, 1.05);
  }

  function animateQuestion() {
    var stage = Nav.getStageEl('question');
    if (!stage || !gsap) return;

    var eyebrow = stage.querySelector('.eyebrow-en');
    var lead = stage.querySelector('.question-lead');
    var main = stage.querySelector('.question-main');
    var actions = stage.querySelector('.question-actions');

    gsap.set([eyebrow, lead, main, actions], { opacity: 0, y: 12 });

    var tl = gsap.timeline({ delay: 0.15 });
    tl.to(eyebrow, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' })
      .to(lead, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.15)
      .to(main, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 0.3)
      .to(actions, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: 'power2.out',
        onComplete: function () {
          // Clear the GSAP transform on the actions container. A transformed
          // ancestor becomes the containing block for position:fixed children,
          // which would break the escaped "No" button and the arrow.
          gsap.set(actions, { clearProps: 'transform' });
        }
      }, 0.6);
  }

  function animateGift() {
    var stage = Nav.getStageEl('gift');
    if (!stage || !gsap) return;

    var heart = stage.querySelector('#gift-heart');
    var text = stage.querySelector('.gift-text');
    var btn = stage.querySelector('#btn-gift');

    gsap.set(heart, { opacity: 0, scale: 0.3, transformOrigin: 'center' });
    gsap.set([text, btn], { opacity: 0, y: 14 });

    var tl = gsap.timeline({ delay: 0.1 });
    tl.to(heart, { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.7)' })
      .to(text, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 0.45)
      .to(btn, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.85);
  }

  // ---------- Escaping "No" button (4-step gag) ----------
  function setupNoButton() {
    var btnNo = document.getElementById('btn-no');
    var btnYes = document.getElementById('btn-yes');
    if (!btnNo || !btnYes) return;

    var actions = document.getElementById('question-actions');
    var clickCount = 0;
    var escaped = false;
    var noDisabled = false;
    var arrowEl = null;
    var yesScale = 1;

    // Create the arrow pointing at the Yes button (hidden until 1st "No" click).
    // Appended to <body> so it is not affected by any transform on the actions row.
    arrowEl = document.createElement('div');
    arrowEl.className = 'yes-arrow';
    arrowEl.setAttribute('aria-hidden', 'true');
    arrowEl.innerHTML = '&#8594;';
    arrowEl.style.opacity = '0';
    document.body.appendChild(arrowEl);

    // Calculate the lowest safe Y for the No button: below the question text block,
    // so the buttons never overlap the main texts.
    function getSafeMinY() {
      var stage = Nav.getStageEl('question');
      var main = stage ? stage.querySelector('.question-main') : null;
      var bottom = window.innerHeight * 0.52;
      if (main) {
        var r = main.getBoundingClientRect();
        bottom = Math.max(bottom, r.bottom + 24);
      }
      return bottom;
    }

    function pickSafePosition() {
      var rect = btnNo.getBoundingClientRect();
      var w = rect.width || 80;
      var h = rect.height || 44;
      var margin = 16;
      var minY = getSafeMinY();
      var maxX = Math.max(margin, window.innerWidth - w - margin);
      var maxY = Math.max(minY, window.innerHeight - h - margin);

      // Avoid the Yes button
      var yesRect = btnYes.getBoundingClientRect();
      var targetX, targetY, tries = 0;
      do {
        targetX = margin + Math.random() * (maxX - margin);
        targetY = minY + Math.random() * (maxY - minY);
        tries++;
      } while (
        tries < 14 &&
        !(targetX + w < yesRect.left - 24 ||
          targetX > yesRect.right + 24 ||
          targetY + h < yesRect.top - 24 ||
          targetY > yesRect.bottom + 24)
      );
      return { x: targetX, y: targetY };
    }

    function escapeFromFlow() {
      if (escaped) return;
      escaped = true;

      // Reparent to <body> so position:fixed is truly relative to the viewport,
      // even if the actions container still has a GSAP transform.
      var rect = btnNo.getBoundingClientRect();
      if (btnNo.parentNode !== document.body) {
        document.body.appendChild(btnNo);
      }
      btnNo.classList.add('is-escaped');
      document.body.classList.add('no-escaping');

      btnNo.style.width = rect.width + 'px';
      btnNo.style.height = rect.height + 'px';
      btnNo.style.left = rect.left + 'px';
      btnNo.style.top = rect.top + 'px';
      btnNo.style.margin = '0';
      btnNo.style.padding = '0';
      btnNo.style.minHeight = '0';
      btnNo.style.display = 'flex';
      btnNo.style.alignItems = 'center';
      btnNo.style.justifyContent = 'center';
      btnNo.style.transformOrigin = 'center';
    }

    function shrinkNo(factor) {
      var cur = parseFloat(btnNo.dataset.scale || '1');
      var next = cur * factor;
      btnNo.dataset.scale = String(next);
      btnNo.style.transform = 'scale(' + next + ')';
    }

    function moveNo() {
      var pos = pickSafePosition();
      btnNo.style.left = pos.x + 'px';
      btnNo.style.top = pos.y + 'px';
    }

    function growYes(factor) {
      yesScale = yesScale * factor;
      // Keep the Yes button anchored at its bottom so it grows upward
      // but never covers the question text (cap the scale).
      var maxScale = 1.55;
      var s = Math.min(yesScale, maxScale);
      btnYes.style.transformOrigin = 'bottom center';
      if (gsap) {
        gsap.to(btnYes, {
          scale: s,
          duration: 0.35,
          ease: 'back.out(2)'
        });
      } else {
        btnYes.style.transform = 'scale(' + s + ')';
      }
    }

    function showArrow() {
      if (!arrowEl) return;
      // Position the arrow just to the right (RTL: before) the Yes button
      var r = btnYes.getBoundingClientRect();
      var size = 28;
      arrowEl.style.position = 'fixed';
      arrowEl.style.left = (r.left - size - 6) + 'px';
      arrowEl.style.top = (r.top + r.height / 2 - size / 2) + 'px';
      arrowEl.style.fontSize = size + 'px';
      arrowEl.style.opacity = '0';
      arrowEl.style.color = '#FF78A8';
      arrowEl.style.pointerEvents = 'none';
      arrowEl.style.zIndex = '60';
      arrowEl.style.textShadow = '0 0 18px rgba(255,120,168,0.8)';

      if (gsap) {
        gsap.fromTo(arrowEl,
          { opacity: 0, x: -14 },
          { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out' }
        );
        gsap.to(arrowEl, {
          x: 6,
          duration: 0.6,
          repeat: 3,
          yoyo: true,
          ease: 'sine.inOut'
        });
        // Keep visible until the user presses Yes or No again
      } else {
        arrowEl.style.opacity = '1';
      }
    }

    function hideArrow() {
      if (!arrowEl) return;
      if (gsap) {
        gsap.to(arrowEl, { opacity: 0, duration: 0.3, ease: 'power1.in' });
      } else {
        arrowEl.style.opacity = '0';
      }
    }

    function onNoClick() {
      if (noDisabled) return;
      clickCount++;

      if (clickCount === 1) {
        // 1st: show the arrow pointing at آره
        showArrow();
        return;
      }

      if (clickCount === 2) {
        // 2nd: escape from flow, shrink a bit, move to a new spot
        escapeFromFlow();
        shrinkNo(0.85);
        moveNo();
        return;
      }

      if (clickCount === 3) {
        // 3rd: shrink more, move again, and grow آره
        shrinkNo(0.82);
        moveNo();
        growYes(1.22);
        return;
      }

      if (clickCount === 4) {
        // 4th: نه disappears; آره grows bigger
        hideArrow();
        btnNo.style.transition = 'opacity 0.45s ease, transform 0.45s ease';
        btnNo.style.opacity = '0';
        btnNo.style.pointerEvents = 'none';
        btnNo.disabled = true;
        btnNo.setAttribute('aria-hidden', 'true');
        noDisabled = true;
        growYes(1.3);
        return;
      }
    }

    btnNo.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      onNoClick();
    });

    // NOTE: no touchstart preventDefault here — it would swallow the click
    // event on mobile browsers (iOS Safari / Android Chrome).

    btnYes.addEventListener('click', function () {
      // Soft light-up effect on the Yes button
      hideArrow();
      if (gsap) {
        gsap.to(btnYes, {
          scale: 0.94,
          duration: 0.12,
          yoyo: true,
          repeat: 1,
          ease: 'power1.inOut'
        });
        gsap.to(btnYes, {
          boxShadow: '0 0 0 6px rgba(255,63,117,0.25), 0 0 60px 10px rgba(255,63,117,0.55)',
          duration: 0.5,
          ease: 'power2.out'
        });
      }

      // Reset the No button (it may still be flying) — keep it disabled
      if (escaped) {
        btnNo.style.pointerEvents = 'none';
      }

      window.setTimeout(function () {
        Nav.showStage('gift', { onEnter: animateGift });
      }, 260);
    });
  }

  // ---------- Scene orchestration ----------
  function startScene() {
    if (sceneStarted) return;
    sceneStarted = true;

    Nav.showStage('scene', {
      onEnter: function () {
        // The scene canvas must be laid out before we measure it.
        window.requestAnimationFrame(function () {
          if (!eyeAnim) {
            var canvas = document.getElementById('scene-canvas');
            eyeAnim = new BS.EyeAnimation();
            eyeAnim.init(canvas, {
              onSceneComplete: onEyeSceneComplete
            });
          } else {
            eyeAnim.stop();
            eyeAnim.init(document.getElementById('scene-canvas'), {
              onSceneComplete: onEyeSceneComplete
            });
          }
          eyeAnim.start();
        });
      }
    });
  }

  function onEyeSceneComplete() {
    // Transition to the final message stage.
    // The heart that the eye scene formed is re-rendered on the final canvas
    // and then lifted to the top of the screen.
    Nav.showStage('message', {
      onEnter: function () {
        // Give the browser a beat to lay out the message canvas.
        window.requestAnimationFrame(function () {
          startHeartLiftAndMessage();
        });
      }
    });
  }

  function startHeartLiftAndMessage() {
    var finalCanvas = document.getElementById('final-canvas');
    if (!heartAnim) {
      heartAnim = new BS.HeartAnimation();
    }
    heartAnim.init(finalCanvas);
    heartAnim.start();

    // Cinematic star/spark layer behind the heart and the texts
    var sparkleCanvas = document.getElementById('sparkle-canvas');
    if (sparkleCanvas && BS.Sparkles) {
      if (!sparkles) {
        sparkles = new BS.Sparkles(sparkleCanvas);
      }
      sparkles.intensity = 0.9;
      sparkles.start();
    }

    // Start the typewriter message (guarded so it runs exactly once).
    var messageStarted = false;
    function startMessage() {
      if (messageStarted) return;
      messageStarted = true;

      if (!message) {
        message = new BS.BirthdayMessage();
        message.init(
          document.getElementById('line-1'),
          document.getElementById('line-2')
        );
      } else {
        message.reset();
      }

      // Slight extra pause after the heart settles, then type
      window.setTimeout(function () {
        message.play();
      }, 500);
    }

    // Lift the heart to the top; when settled, type the birthday message.
    heartAnim.lift(startMessage);

    // Safety net: if the lift timeline's onComplete does not fire for any
    // reason, still start the message after the lift has surely finished.
    window.setTimeout(startMessage, 4800);
  }

  // ---------- Event bindings ----------
  function bindStartButton() {
    var btn = document.getElementById('btn-start');
    if (!btn) return;
    btn.addEventListener('click', function () {
      Nav.showStage('question', { onEnter: animateQuestion });
    });
  }

  function bindGiftButton() {
    var btn = document.getElementById('btn-gift');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (giftEntered) return;
      giftEntered = true;
      startScene();
    });
  }

  // ---------- Boot ----------
  function boot() {
    Nav.init();

    // Audio player is initialized but stays hidden until a source exists.
    if (BS.Audio && typeof BS.Audio.init === 'function') {
      BS.Audio.init();
    }

    bindStartButton();
    setupNoButton();
    bindGiftButton();

    // Show the welcome stage instantly (no previous stage to fade out)
    Nav.showStage('welcome', { instant: true, onEnter: animateWelcome });

    // Prevent accidental double-tap zoom on iOS
    document.addEventListener('gesturestart', function (e) {
      e.preventDefault();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})(window);
