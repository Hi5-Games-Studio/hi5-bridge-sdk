/*! Hi5 web SDK 2.2.0 */
(function (root, factory) {
  var Hi5 = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = Hi5;
  root.Hi5 = Hi5;
})(typeof window !== 'undefined' ? window : globalThis, function (window) {
/* Hi5 web SDK core: engine-agnostic client for HTML5 games (Phaser, Cocos, plain JS).
 * Speaks the same protocol as the Unity SDK's h5sdk.jslib: H5.attach(sink) / H5.call(method, args, id) / sink(msg).
 * The page runtime (h5-bridge.js + one portal adapter) is injected by the packager at <!-- H5:HEAD -->; without it
 * (dev server, raw build) every call degrades to a harmless simulation, like the Unity NullBridge.
 * Built into dist/ (UMD global `Hi5` + ESM) by scripts/build.js. ES5 on purpose: no transpiler in the partner's way. */
function createHi5(win) {
  'use strict';
  if (win.__hi5Sdk) return win.__hi5Sdk;   // UMD and ESM copies on one page share one client

  var VERSION = '2.2.0';
  var TIMEOUT = { showInterstitial: 180000, showRewarded: 180000, showBanner: 15000, hideBanner: 15000, showAdvancedBanners: 15000, hideAdvancedBanners: 15000 };
  var DEFAULT_TIMEOUT = 15000;
  var EVENTS = ['ready', 'pause', 'mute'];

  var opts = { debug: false };
  var started = null;        // Promise<info> once init() ran
  var info = null;           // ready info
  var sink = null;
  var nextId = 1;
  var pending = {};          // id -> {resolve, timer, method}
  var listeners = { ready: [], pause: [], mute: [] };
  // Pause/mute are the OR of several sources, so one source clearing its flag never resumes a game another source holds.
  var src = { portalPause: false, portalMute: false, ad: false, hidden: false, gameMute: false };
  var out = { paused: false, muted: false };
  var visibilityOn = true;   // off when the adapter owns pause (ready.flag), as in the Unity SDK
  var progressDone = false;
  var qaHooks = {};
  var qaStateFn = null;
  var traceStateFn = null;

  function log() { if (opts.debug && win.console) win.console.log.apply(win.console, ['[Hi5]'].concat([].slice.call(arguments))); }
  function warn() { if (win.console) win.console.warn.apply(win.console, ['[Hi5]'].concat([].slice.call(arguments))); }
  function H5() { return win.H5 && typeof win.H5.attach === 'function' && typeof win.H5.call === 'function' ? win.H5 : null; }

  function fire(name, value) {
    var l = listeners[name].slice();
    for (var i = 0; i < l.length; i++) { try { l[i](value); } catch (e) { warn(name + ' listener failed', e); } }
  }

  function recompute() {
    var paused = src.portalPause || src.ad || src.hidden;
    var muted = src.portalMute || src.ad || src.hidden || src.gameMute;
    if (paused !== out.paused) { out.paused = paused; log('pause', paused); fire('pause', paused); }
    if (muted !== out.muted) { out.muted = muted; log('mute', muted); fire('mute', muted); }
  }

  // ---------------------------------------------------------------- page visibility (fallback when the adapter does not own pause)
  function onVisibility() {
    if (!visibilityOn) return;
    var hidden = !!win.document.hidden;
    if (hidden === src.hidden) return;
    src.hidden = hidden;
    recompute();
  }
  if (win.document && win.addEventListener) {
    win.document.addEventListener('visibilitychange', onVisibility);
    win.addEventListener('pagehide', onVisibility);
    win.addEventListener('pageshow', onVisibility);
  }

  // ---------------------------------------------------------------- messages from the runtime
  var lastQaReason = null;
  function qaReport() {
    // QA tool only: what the game actually did, sampled 0.5s after a pause/mute/ad signal (same as the Unity SDK).
    if (!info || info.platform !== 'qa' || !lastQaReason) return;
    var reason = lastQaReason; lastQaReason = null;
    setTimeout(function () {
      var s = { timeScale: out.paused ? 0 : 1, audioPaused: out.muted, volume: out.muted ? 0 : 1, sdkPaused: out.paused, sdkMuted: out.muted };
      if (qaStateFn) { try { var g = qaStateFn() || {}; for (var k in g) s[k] = g[k]; } catch (e) { warn('qa state failed', e); } }
      send('qaState', { type: reason, json: JSON.stringify(s) });
    }, 500);
  }

  var DEVICES = ['desktop', 'mobile', 'tablet', 'tv'];
  function device(v) { v = String(v || '').toLowerCase(); return DEVICES.indexOf(v) >= 0 ? v : 'desktop'; }

  function onMessage(m) {
    if (!m || !m.type) return;
    switch (m.type) {
      case 'ready':
        if (info) return;
        info = { platform: m.platform || 'none', banner: !!m.banner, advancedBanner: !!m.advancedBanner, adblock: !!m.adblock, iap: !!m.iap, analytics: !!m.analytics, device: device(m.device) };
        if (m.flag) { visibilityOn = false; if (src.hidden) { src.hidden = false; recompute(); } }
        send('trace', { type: opts.debug ? 'on' : 'off' });
        log('ready', info);
        fire('ready', info);
        break;
      case 'result': {
        var p = pending[m.id];
        if (!p) return;
        delete pending[m.id];
        clearTimeout(p.timer);
        p.resolve({ ok: !!m.ok, value: m.value == null ? '' : String(m.value) });
        break;
      }
      case 'pause': src.portalPause = !!m.flag; lastQaReason = 'pause:' + (m.flag ? '1' : '0'); recompute(); qaReport(); break;
      case 'mute': src.portalMute = !!m.flag; lastQaReason = 'mute:' + (m.flag ? '1' : '0'); recompute(); qaReport(); break;
      case 'adStart': src.ad = true; lastQaReason = 'adStart'; recompute(); qaReport(); break;
      case 'adEnd': src.ad = false; lastQaReason = 'adEnd'; recompute(); qaReport(); try { win.focus(); } catch (e) {} onVisibility(); break;
      case 'traceRequest': send('trace', { type: 'state', json: traceState() }); break;
      case 'qaCommand': if (info && info.platform === 'qa') runQa(m.id, m.value); break;
    }
  }

  function traceState() {
    var s = 'web sdk ' + VERSION + ' | sdk paused ' + out.paused + ' muted ' + out.muted +
      ' | device ' + (info ? info.device : '?') + ' | screen ' + win.innerWidth + 'x' + win.innerHeight;
    if (traceStateFn) { try { s += ' | ' + traceStateFn(); } catch (e) {} }
    return s;
  }

  function runQa(id, command) {
    command = String(command || '');
    var c = command.indexOf(':'), name = c < 0 ? command : command.slice(0, c), arg = c < 0 ? '' : command.slice(c + 1);
    var reply = function (ok, v) { send('qaResult', { key: String(id), type: ok ? '1' : '0', json: v == null ? '' : String(v) }); };
    var fn = qaHooks[name] || (name === 'timeScale' ? function () { return out.paused ? '0' : '1'; } : null);
    if (!fn) { reply(false, "unknown QA command '" + name + "'"); return; }
    try { Promise.resolve(fn(arg)).then(function (v) { reply(true, v); }, function (e) { reply(false, e && e.message || String(e)); }); }
    catch (e) { reply(false, e && e.message || String(e)); }
  }

  // ---------------------------------------------------------------- calls to the runtime
  // Fire-and-forget (no id): the runtime sends no result.
  function send(method, args) {
    var h = H5();
    if (h && sink) { try { h.call(method, args || {}, 0); } catch (e) { warn(method + ' failed', e); } }
  }

  // Resolves {ok, value}; never rejects. A call that gets no answer resolves {ok:false} after a timeout so the game never hangs.
  function request(method, args) {
    return start().then(function () {
      var h = H5();
      if (!h) return simulate(method, args || {});
      return new Promise(function (resolve) {
        var id = nextId++;
        var ms = TIMEOUT[method] || DEFAULT_TIMEOUT;
        pending[id] = {
          resolve: resolve, method: method,
          timer: setTimeout(function () {
            if (!pending[id]) return;
            delete pending[id];
            warn(method + ' got no answer in ' + ms / 1000 + 's, continuing');
            if (method === 'showInterstitial' || method === 'showRewarded') { src.ad = false; recompute(); }
            resolve({ ok: false, value: '' });
          }, ms)
        };
        try { h.call(method, args || {}, id); }
        catch (e) { warn(method + ' failed', e); clearTimeout(pending[id].timer); delete pending[id]; resolve({ ok: false, value: '' }); }
      });
    });
  }

  // No runtime on the page (dev server / raw build): behave like the runtime's 'none' adapter (saves under 'h5:dev:<key>').
  function simulate(method, a) {
    var ls = null; try { ls = win.localStorage; } catch (e) {}
    switch (method) {
      case 'showRewarded': return { ok: true, value: '1' };
      case 'save': try { ls.setItem('h5:dev:' + a.key, a.json); return { ok: true, value: '' }; } catch (e) { return { ok: false, value: '' }; }
      case 'load': try { var v = ls.getItem('h5:dev:' + a.key); return v == null ? { ok: false, value: '' } : { ok: true, value: v }; } catch (e) { return { ok: false, value: '' }; }
      case 'playerName': return { ok: true, value: 'Player' };
      case 'locale': return { ok: true, value: ((win.navigator && win.navigator.language) || 'en').split('-')[0] };
      default: return { ok: true, value: '' };
    }
  }

  function start(options) {
    if (options) for (var k in options) opts[k] = options[k];
    if (started) return started;
    started = new Promise(function (resolve) {
      var h = H5();
      if (!h) {
        var q = ((win.location && win.location.search || '').match(/[?&]h5device=([^&]+)/) || [])[1];
        info = { platform: 'none', banner: false, advancedBanner: false, adblock: false, iap: false, analytics: false, device: device(q) };
        log('no H5 runtime on the page, simulating');
        fire('ready', info);
        resolve(info);
        return;
      }
      listeners.ready.push(function once(i) { listeners.ready.splice(listeners.ready.indexOf(once), 1); resolve(i); });
      // The page may have booted the runtime already (Unity template does it before the engine); boot() is not idempotent in
      // runtimes before 2.2, so only call it when no adapter was chosen yet.
      if (!h.adapter && typeof h.boot === 'function') { try { h.boot(); } catch (e) { warn('H5.boot failed', e); } }
      sink = onMessage;
      h.attach(onMessage);
    });
    return started;
  }

  var str = function (v) { return v == null ? undefined : String(v); };
  var event = function (type, name) { start(); return request('event', { type: type, name: str(name) }).then(function () {}); };

  // ---------------------------------------------------------------- IAP and analytics
  // Same on every portal: where the portal has no IAP the answers are "unsupported" (empty catalog, no purchases,
  // purchase -> {ok:false,status:'unsupported'}); nothing throws or hangs. The runtime decides (ready.iap).
  function parse(v) { try { return JSON.parse(v); } catch (e) { return null; } }
  function list(r, pick) {
    var o = r.ok ? parse(r.value) : null, a = o && o.items instanceof Array ? o.items : [], out = [];
    for (var i = 0; i < a.length; i++) out.push(pick(a[i]));
    return out;
  }
  function iapRequest(method, args) {
    return start().then(function () { return info && info.iap ? request(method, args) : { ok: true, value: JSON.stringify({ status: 'unsupported' }) }; });
  }
  function status(r) { var o = r.ok ? parse(r.value) : null; return o && o.status ? o.status : 'error'; }
  var iap = {
    get isSupported() { return !!(info && info.iap); },
    /** [{id, title, description, priceText, priceValue, priceCurrency}]; [] when unsupported or on error. Never rejects. */
    getCatalog: function () {
      return iapRequest('iapCatalog', {}).then(function (r) {
        return list(r, function (p) { return { id: p.id, title: p.title || '', description: p.description || '', priceText: p.priceText || '', priceValue: Number(p.priceValue) || 0, priceCurrency: p.priceCurrency || '' }; });
      });
    },
    /** Purchases bought but not consumed yet: [{id}]. Call at start-up to grant what a lost connection left open. */
    getPurchases: function () { return iapRequest('iapPurchases', {}).then(function (r) { return list(r, function (p) { return { id: p.id }; }); }); },
    /** Only from a player action. Resolves {ok, status: 'success'|'cancelled'|'unsupported'|'error', id}. Never rejects. */
    purchase: function (id) {
      id = String(id);
      return iapRequest('iapPurchase', { key: id }).then(function (r) { var st = status(r); return { ok: st === 'success', status: st, id: id }; });
    },
    /** After the item was granted, for consumable products only. Resolves true on success. */
    consume: function (id) { return iapRequest('iapConsume', { key: String(id) }).then(function (r) { return status(r) === 'success'; }); }
  };
  var analytics = {
    get isSupported() { return !!(info && info.analytics); },
    /** Fire and forget: name (snake_case), data = flat object of string/number/boolean. No-op where unsupported. Never throws. */
    track: function (name, data) {
      try {
        if (name == null || String(name) === '') return;
        var json = data && typeof data === 'object' ? JSON.stringify(data) : undefined;
        start().then(function () { if (info && info.analytics) send('analytics', { name: String(name), json: json }); });
      } catch (e) { warn('analytics.track failed', e); }
    }
  };

  var Hi5 = {
    version: VERSION,
    /** Connects to the page runtime. Safe to call many times; every other method also waits for it. */
    init: function (options) { return start(options || {}); },
    get platform() { return info ? info.platform : null; },
    get isReady() { return !!info; },
    get isPaused() { return out.paused; },
    get isMuted() { return out.muted; },
    get isBannerSupported() { return !!(info && info.banner); },
    get isAdvancedBannersSupported() { return !!(info && info.advancedBanner); },
    get isIapSupported() { return !!(info && info.iap); },
    get isAnalyticsSupported() { return !!(info && info.analytics); },
    /** 'desktop' | 'mobile' | 'tablet' | 'tv'. Valid once ready; 'desktop' before that and when the runtime does not say. */
    get deviceType() { return info ? info.device : 'desktop'; },
    /** True for 'mobile' and 'tablet' (touch-first device). */
    get isMobile() { return !!info && (info.device === 'mobile' || info.device === 'tablet'); },

    on: function (name, cb) {
      if (EVENTS.indexOf(name) < 0) throw new Error('Hi5.on: unknown event ' + name);
      listeners[name].push(cb);
      if (name === 'ready' && info) { try { cb(info); } catch (e) { warn(e); } }
      return function () { var i = listeners[name].indexOf(cb); if (i >= 0) listeners[name].splice(i, 1); };
    },
    off: function (name, cb) { var l = listeners[name] || [], i = l.indexOf(cb); if (i >= 0) l.splice(i, 1); },

    /** Loading progress 0..1 (shown by portals that have their own loading bar). */
    loadingProgress: function (p) {
      p = Math.max(0, Math.min(1, Number(p) || 0));
      if (p >= 1) progressDone = true;
      start();
      var h = H5(); if (h && typeof h.progress === 'function') { try { h.progress(p); } catch (e) {} }
    },
    /** Call once when the first playable screen is shown (after loading). */
    gameReady: function () { if (!progressDone) Hi5.loadingProgress(1); return event('game_ready'); },
    levelStarted: function (name) { return event('level_started', name); },
    levelCompleted: function (name) { return event('level_completed', name); },
    levelFailed: function (name) { return event('level_failed', name); },
    levelPaused: function () { return event('level_paused'); },
    levelResumed: function () { return event('level_resumed'); },

    /** Resolves when the ad closed, was skipped by the cooldown, or failed. Never rejects. */
    showInterstitial: function (placement) { return request('showInterstitial', { placement: str(placement) }).then(function () {}); },
    /** Resolves true only when the player earned the reward. */
    showRewarded: function (placement) { return request('showRewarded', { placement: str(placement) }).then(function (r) { return r.ok && r.value === '1'; }); },
    showBanner: function (position) { return request('showBanner', { position: position === 'top' ? 'top' : 'bottom' }).then(function () {}); },
    hideBanner: function () { return request('hideBanner', {}).then(function () {}); },
    showAdvancedBanners: function (placement) { return request('showAdvancedBanners', { placement: str(placement) }).then(function () {}); },
    hideAdvancedBanners: function () { return request('hideAdvancedBanners', {}).then(function () {}); },

    /** Saves a string (serialize objects yourself). Resolves true on success. */
    save: function (key, value) {
      if (typeof value !== 'string') return Promise.reject(new TypeError('Hi5.save: value must be a string (use JSON.stringify)'));
      return request('save', { key: String(key), json: value }).then(function (r) { return r.ok; });
    },
    /** Resolves the saved string, or null when there is none. */
    load: function (key) { return request('load', { key: String(key) }).then(function (r) { return r.ok ? r.value : null; }); },
    playerName: function () { return request('playerName', {}).then(function (r) { return r.ok && r.value ? r.value : 'Player'; }); },
    locale: function () { return request('locale', {}).then(function (r) { return r.value || 'en'; }); },

    iap: iap,
    analytics: analytics,

    /** The game's own mute toggle. Combined with platform mute: the 'mute' event and isMuted reflect both. */
    setAudioMute: function (muted) { src.gameMute = !!muted; recompute(); },

    /** Engine plugins: extra game state for the trace report and the QA tool. */
    setTraceState: function (fn) { traceStateFn = fn; },
    qa: {
      register: function (name, fn) { qaHooks[name] = fn; },
      setStateProvider: function (fn) { qaStateFn = fn; }
    }
  };

  win.__hi5Sdk = Hi5;
  return Hi5;
}

return createHi5(window);
});
