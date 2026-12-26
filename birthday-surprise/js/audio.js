/* =====================================================
   audio.js — Background music player (structure ready)
   No audio file is loaded yet; the player stays hidden until
   a source is configured via BS.Audio.configure(src).
   Requirements covered:
     - MP3 support
     - play / pause
     - volume control
     - mobile playback after user gesture
     - never auto-plays on first load
   ===================================================== */

(function (global) {
  'use strict';

  function AudioPlayer() {
    this.el = null;          // <audio>
    this.playerEl = null;    // .audio-player
    this.toggleBtn = null;
    this.volumeInput = null;
    this.src = null;
    this.isPlaying = false;
    this.ready = false;
  }

  AudioPlayer.prototype.init = function () {
    this.el = document.getElementById('audio-el');
    this.playerEl = document.getElementById('audio-player');
    this.toggleBtn = document.getElementById('audio-toggle');
    this.volumeInput = document.getElementById('audio-volume');

    if (!this.el || !this.playerEl) return;

    var self = this;

    // Default volume
    this.el.volume = 0.6;
    this.el.loop = true;
    this.el.preload = 'none';

    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', function () {
        self.toggle();
      });
    }

    if (this.volumeInput) {
      this.volumeInput.addEventListener('input', function () {
        var v = parseFloat(self.volumeInput.value);
        if (!isNaN(v)) self.setVolume(v);
      });
    }

    this.el.addEventListener('play', function () {
      self.isPlaying = true;
      self._updateToggleUI();
    });

    this.el.addEventListener('pause', function () {
      self.isPlaying = false;
      self._updateToggleUI();
    });

    this.el.addEventListener('ended', function () {
      self.isPlaying = false;
      self._updateToggleUI();
    });
  };

  /* Configure and reveal the player. Call this once an audio file exists. */
  AudioPlayer.prototype.configure = function (src) {
    if (!src || !this.el) return;
    this.src = src;
    this.el.src = src;
    this.ready = true;
    if (this.playerEl) {
      this.playerEl.hidden = false;
    }
  };

  AudioPlayer.prototype._updateToggleUI = function () {
    if (!this.toggleBtn) return;
    this.toggleBtn.textContent = this.isPlaying ? '❚❚' : '▶';
    this.toggleBtn.setAttribute(
      'aria-label',
      this.isPlaying ? 'توقف موسیقی' : 'پخش موسیقی'
    );
  };

  AudioPlayer.prototype.play = function () {
    if (!this.ready || !this.el) return Promise.resolve();
    var p = this.el.play();
    if (p && typeof p.catch === 'function') {
      return p.catch(function () { /* blocked by autoplay policy */ });
    }
    return Promise.resolve();
  };

  AudioPlayer.prototype.pause = function () {
    if (!this.el) return;
    this.el.pause();
  };

  AudioPlayer.prototype.toggle = function () {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  };

  AudioPlayer.prototype.setVolume = function (v) {
    v = Math.max(0, Math.min(1, v));
    if (this.el) this.el.volume = v;
    if (this.volumeInput) this.volumeInput.value = String(v);
  };

  global.BS = global.BS || {};
  global.BS.Audio = new AudioPlayer();
})(window);
