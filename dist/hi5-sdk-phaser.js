/*! Hi5 web SDK 2.2.0 */
(function (root) {
/* Hi5 plugin for Phaser 3 (3.60+). Global plugin: applies the SDK's pause/mute to the game and reports loading progress.
 *
 *   new Phaser.Game({ ..., plugins: { global: [Hi5Phaser.pluginConfig()] } });   // UMD (script tags)
 *   plugins: { global: [hi5PluginConfig(Phaser)] }                                // ESM: import { hi5PluginConfig } from '.../hi5-sdk-phaser.esm.js'
 *
 * Scenes get `this.hi5` (the plugin); the SDK itself is `Hi5` (global) / `import { Hi5 }`.
 * Options (data): pause 'loop' (default: sleep the game loop) | 'none' | function(paused, game)
 *                 mute  true (default: game.sound.mute) | false | function(muted, game)
 *                 suspendAudioOnPause true (default: suspend the WebAudio context while paused)
 *                 keepPauseOnBlur false (default: sound.pauseOnBlur = false; see below)
 *                 init true (default: call Hi5.init() when the plugin starts), debug false */
function createHi5PhaserPlugin(Phaser, Hi5) {
  'use strict';
  if (!Phaser || !Phaser.Plugins || !Phaser.Plugins.BasePlugin) throw new Error('Hi5 Phaser plugin: Phaser 3 not found');

  function Hi5Plugin(pluginManager) {
    Phaser.Plugins.BasePlugin.call(this, pluginManager);
    this.sdk = Hi5;
    this.options = { pause: 'loop', mute: true, suspendAudioOnPause: true, keepPauseOnBlur: false, init: true, debug: false };
    this._off = [];
    this._slept = false;
    this._suspended = false;
    /** Mute state the plugin applied. Read this, not game.sound.mute: Phaser's WebAudio getter reads the gain node, which only
     *  changes once the audio thread runs (never while the context is suspended). */
    this.muted = false;
  }
  Hi5Plugin.prototype = Object.create(Phaser.Plugins.BasePlugin.prototype);
  Hi5Plugin.prototype.constructor = Hi5Plugin;

  Hi5Plugin.prototype.init = function (data) {
    if (data) for (var k in data) this.options[k] = data[k];
  };

  Hi5Plugin.prototype.start = function () {
    if (this._off.length) return;   // already started
    var self = this, game = this.game, o = this.options;
    // Phaser suspends its AudioContext on window blur and resumes it on focus. Inside a portal iframe an ad in the parent page
    // takes the focus and the browser only gives it back on a real click, so the game stayed silent after the ad until the
    // player clicked. The SDK already pauses/mutes on ads and on a hidden tab, so blur handling is off unless asked for.
    if (game.sound && !o.keepPauseOnBlur) game.sound.pauseOnBlur = false;

    this._off.push(Hi5.on('pause', function (p) { self.applyPause(p); }));
    this._off.push(Hi5.on('mute', function (m) { self.applyMute(m); }));
    // A pause that arrives while the game boots is applied on the first frame ('ready' fires before the loop starts).
    var onFirst = function () { self.applyPause(Hi5.isPaused); self.applyMute(Hi5.isMuted); };
    game.events.once('prestep', onFirst);
    this._off.push(function () { game.events.off('prestep', onFirst); });

    Hi5.setTraceState(function () {
      var s = game.scene.getScenes(true).map(function (x) { return x.sys.settings.key; }).join(',');
      return 'Phaser ' + Phaser.VERSION + ' | scenes ' + (s || '-') + ' | loop ' + (game.loop.running ? 'running' : 'asleep') +
        ' fps ' + Math.round(game.loop.actualFps) + ' | sound ' + (game.sound ? (self.muted ? 'muted' : 'on') + (game.sound.context ? ' ctx ' + game.sound.context.state : ' html5') : 'none');
    });
    Hi5.qa.setStateProvider(function () {
      var snd = game.sound;
      return {
        timeScale: game.loop.running ? 1 : 0,
        audioPaused: !!(snd && ((snd.context && snd.context.state !== 'running') || self.muted)),
        volume: snd ? (self.muted ? 0 : snd.volume) : 0
      };
    });
    Hi5.qa.register('scene', function () { return game.scene.getScenes(true).map(function (x) { return x.sys.settings.key; }).join(','); });
    Hi5.qa.register('timeScale', function () { return game.loop.running ? '1' : '0'; });

    if (o.init) Hi5.init({ debug: !!o.debug });
    if (Hi5.isPaused) this.applyPause(true);
    if (Hi5.isMuted) this.applyMute(true);
  };

  Hi5Plugin.prototype.applyPause = function (paused) {
    var game = this.game, o = this.options;
    if (!game) return;
    if (typeof o.pause === 'function') o.pause(paused, game);
    else if (o.pause === 'loop' && game.loop) {
      if (paused && game.loop.running) { game.loop.sleep(); this._slept = true; }
      else if (!paused && this._slept) {
        this._slept = false;
        // Fresh delta: no catch-up jump for the time spent asleep.
        game.loop.resetDelta();
        game.loop.wake();
      }
    }
    var ctx = game.sound && game.sound.context;
    if (o.suspendAudioOnPause && ctx && ctx.suspend) {
      if (paused && ctx.state === 'running') { this._suspended = true; ctx.suspend(); }
      else if (!paused && this._suspended) { this._suspended = false; ctx.resume(); }
    }
  };

  Hi5Plugin.prototype.applyMute = function (muted) {
    var game = this.game, o = this.options;
    if (!game) return;
    this.muted = !!muted;
    if (typeof o.mute === 'function') o.mute(muted, game);
    else if (o.mute && game.sound) game.sound.mute = !!muted;
  };

  /** Reports a scene's loader progress to the SDK. Call in preload(): this.hi5.trackLoading(this). */
  Hi5Plugin.prototype.trackLoading = function (scene) {
    var load = scene.load;
    load.on('progress', function (p) { Hi5.loadingProgress(Math.min(p, 0.99)); });
    load.once('complete', function () { Hi5.loadingProgress(1); });
  };

  Hi5Plugin.prototype.stop = function () {
    this._off.forEach(function (f) { f(); });
    this._off = [];
    if (this._slept) this.applyPause(false);
  };

  Hi5Plugin.prototype.destroy = function () {
    this.stop();
    Phaser.Plugins.BasePlugin.prototype.destroy.call(this);
  };

  return Hi5Plugin;
}

/** Entry for `plugins.global` in the game config. */
function createHi5PluginConfig(Phaser, Hi5, options) {
  return { key: 'Hi5', plugin: createHi5PhaserPlugin(Phaser, Hi5), start: true, mapping: 'hi5', data: options || {} };
}

  function need(name) { if (!root[name]) throw new Error('Hi5Phaser: load ' + (name === 'Hi5' ? 'hi5-sdk.js' : 'phaser.js') + ' first'); return root[name]; }
  root.Hi5Phaser = {
    /** Plugin class for the given Phaser namespace (default: global Phaser). */
    createPlugin: function (Phaser) { return createHi5PhaserPlugin(Phaser || need('Phaser'), need('Hi5')); },
    /** Entry for plugins.global in the game config. */
    pluginConfig: function (options, Phaser) { return createHi5PluginConfig(Phaser || need('Phaser'), need('Hi5'), options); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
