/* =====================================================
   birthday-message.js — Typewriter reveal of the final message
   Exact texts (do not modify):
     Line 1: «تولدتتت مبارککک زهراا ❤️»
     Line 2: «ایشالا بمونی براممم»
   Name «زهراا» is highlighted in pink/red.
   ===================================================== */

(function (global) {
  'use strict';

  var LINE_1 = 'تولدتتت مبارککک زهراا ❤️';
  var LINE_2 = 'ایشالا بمونی براممم';

  // The name segment inside line 1 that must be highlighted.
  var NAME_SEGMENT = 'زهراا';

  function BirthdayMessage() {
    this.line1El = null;
    this.line2El = null;
    this.running = false;
    this.timers = [];
  }

  BirthdayMessage.prototype.init = function (line1El, line2El) {
    this.line1El = line1El;
    this.line2El = line2El;
    this.reset();
  };

  BirthdayMessage.prototype.reset = function () {
    this.clearTimers();
    if (this.line1El) this.line1El.innerHTML = '';
    if (this.line2El) this.line2El.innerHTML = '';
    this.running = false;
  };

  BirthdayMessage.prototype.clearTimers = function () {
    this.timers.forEach(function (t) { clearTimeout(t); });
    this.timers = [];
  };

  /* Build the HTML for a full line with the name highlighted.
     Returns an array of "tokens": [{ char, html }] where each token is a
     single character to be revealed, with its wrapping markup. */
  function tokenizeLine(text, highlightSegment) {
    var tokens = [];
    var hiStart = -1;
    var hiEnd = -1;
    if (highlightSegment) {
      hiStart = text.indexOf(highlightSegment);
      if (hiStart !== -1) hiEnd = hiStart + highlightSegment.length;
    }

    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var inHi = hiStart !== -1 && i >= hiStart && i < hiEnd;
      tokens.push({ ch: ch, hi: inHi });
    }
    return { tokens: tokens, hiStart: hiStart, hiEnd: hiEnd };
  }

  /* Reveal tokens one by one into the element using DOM nodes.
     Highlighted characters are wrapped in a <span class="name">. */
  function typeLine(el, tokens, onDone, intervalMs) {
    el.innerHTML = '';
    var i = 0;
    var nameSpan = null;

    function step() {
      if (i >= tokens.length) {
        // remove caret
        var caret = el.querySelector('.caret');
        if (caret) caret.remove();
        if (typeof onDone === 'function') onDone();
        return;
      }

      var tok = tokens[i];
      var node;

      if (tok.hi) {
        if (!nameSpan) {
          nameSpan = document.createElement('span');
          nameSpan.className = 'name';
          el.appendChild(nameSpan);
        }
        node = document.createTextNode(tok.ch);
        nameSpan.appendChild(node);
      } else {
        // If we were in the name span and now leaving, reset so later chars are normal
        nameSpan = null;
        node = document.createTextNode(tok.ch);
        // Insert before caret
        el.appendChild(node);
      }

      // Move caret to the end
      var existingCaret = el.querySelector('.caret');
      if (existingCaret) existingCaret.remove();
      var caret = document.createElement('span');
      caret.className = 'caret';
      el.appendChild(caret);

      i++;

      // Natural typing speed with tiny variation
      var jitter = (Math.random() - 0.5) * 0.55;
      var delay = Math.max(35, intervalMs + jitter * intervalMs);
      setTimeout(step, delay);
    }

    // initial caret
    var caret0 = document.createElement('span');
    caret0.className = 'caret';
    el.appendChild(caret0);

    step();
  }

  /*
    Play the full message sequence:
      - wait for line 1 to type
      - pause 1.5s
      - type line 2
    onComplete fires when both lines are fully shown.
  */
  BirthdayMessage.prototype.play = function (onComplete) {
    if (this.running) return;
    this.running = true;
    this.reset();
    this.running = true;

    var self = this;

    var l1 = tokenizeLine(LINE_1, NAME_SEGMENT);
    var l2 = tokenizeLine(LINE_2, null);

    // Line 1 typing speed (ms per char)
    var typeSpeed1 = 95;
    var typeSpeed2 = 80;

    typeLine(this.line1El, l1.tokens, function () {
      // Pause ~1.5s after line 1
      var t = setTimeout(function () {
        typeLine(self.line2El, l2.tokens, function () {
          self.running = false;
          if (typeof onComplete === 'function') onComplete();
        }, typeSpeed2);
      }, 1500);
      self.timers.push(t);
    }, typeSpeed1);
  };

  global.BS = global.BS || {};
  global.BS.BirthdayMessage = BirthdayMessage;
  global.BS.BIRTHDAY_TEXTS = { LINE_1: LINE_1, LINE_2: LINE_2, NAME: NAME_SEGMENT };
})(window);
