/* =====================================================
   navigation.js — Stage state machine
   Strict stage order: welcome -> question -> gift -> scene -> message
   ===================================================== */

(function (global) {
  'use strict';

  var ORDER = ['welcome', 'question', 'gift', 'scene', 'message'];

  var stageEls = {};
  var currentIndex = -1;
  var transitioning = false;

  function cacheStages() {
    ORDER.forEach(function (name) {
      stageEls[name] = document.querySelector('[data-stage="' + name + '"]');
    });
  }

  function showStage(name, opts) {
    opts = opts || {};
    var index = ORDER.indexOf(name);
    if (index === -1) return;

    var el = stageEls[name];
    if (!el) return;

    var previous = currentIndex >= 0 ? stageEls[ORDER[currentIndex]] : null;

    transitioning = true;

    function activate() {
      el.classList.add('is-active');
      el.style.opacity = '1';
      el.style.visibility = 'visible';
      el.style.pointerEvents = 'auto';
      document.body.setAttribute('data-stage', name);
      currentIndex = index;

      if (typeof opts.onEnter === 'function') {
        opts.onEnter(el);
      }

      transitioning = false;
      if (typeof opts.onComplete === 'function') {
        opts.onComplete(el);
      }
    }

    if (previous && previous !== el && !opts.instant) {
      // Fade out previous stage
      previous.style.transition = 'opacity 0.45s cubic-bezier(0.22,1,0.36,1), visibility 0.45s';
      previous.style.opacity = '0';
      previous.style.pointerEvents = 'none';
      window.setTimeout(function () {
        previous.classList.remove('is-active');
        previous.style.visibility = 'hidden';
        activate();
      }, 450);
    } else {
      activate();
    }
  }

  function currentStageName() {
    return currentIndex >= 0 ? ORDER[currentIndex] : null;
  }

  function isTransitioning() {
    return transitioning;
  }

  function init() {
    cacheStages();
    // Mark all stages as inactive initially
    ORDER.forEach(function (name) {
      var el = stageEls[name];
      if (!el) return;
      el.classList.remove('is-active');
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
      el.style.pointerEvents = 'none';
    });
  }

  global.BS = global.BS || {};
  global.BS.Navigation = {
    ORDER: ORDER,
    init: init,
    showStage: showStage,
    currentStageName: currentStageName,
    isTransitioning: isTransitioning,
    getStageEl: function (name) { return stageEls[name]; }
  };
})(window);
