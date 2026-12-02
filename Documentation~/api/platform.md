# Platform

Start the SDK and follow the portal's pause and mute. This page is **required**.

```js
Hi5.init(options?)            // Promise<{ platform, banner, advancedBanner, adblock }>
Hi5.isReady                   // true after init finished
Hi5.platform                  // portal id, 'none' without a portal (dev server)
Hi5.on('ready' | 'pause' | 'mute', callback)   // returns a function that removes the callback
Hi5.off(event, callback)
Hi5.isPaused                  // the game must be paused
Hi5.isMuted                   // the game must be silent
Hi5.setAudioMute(muted)       // your own sound on/off button
```

## Pause and mute

The game must pause and go silent while:

- an ad is on screen,
- the portal asks (for example when its own menu opens),
- the browser tab is hidden.

`isPaused` and `isMuted` combine all of these. The `pause` and `mute` events fire only when the combined value changes, so one source ending never resumes a game that another source still holds. Your own sound button goes through `Hi5.setAudioMute(true / false)`, so the portal's unmute never turns on sound the player switched off.

Do not pause or mute the game yourself around ads. The SDK does it.

## Phaser plugin

```js
plugins: { global: [Hi5Phaser.pluginConfig(options)] }     // script tags
plugins: { global: [hi5PluginConfig(Phaser, options)] }     // ES modules
```

In a scene the plugin is `this.hi5` (`this.hi5.trackLoading(this)`, `this.hi5.sdk`, `this.hi5.muted`).

| Option | Default | What it does |
|---|---|---|
| `pause` | `'loop'` | `'loop'` puts the game loop to sleep while paused. `'none'` leaves it to you. A function `(paused, game) => {}` replaces it. |
| `mute` | `true` | `true` sets `game.sound.mute`. `false` leaves it to you. A function `(muted, game) => {}` replaces it. |
| `suspendAudioOnPause` | `true` | Suspends the WebAudio context while paused. |
| `keepPauseOnBlur` | `false` | Keeps Phaser's `sound.pauseOnBlur`. Off by default: inside portal frames it can leave the game silent after an ad. |
| `init` | `true` | Calls `Hi5.init()` when the plugin starts. |
| `debug` | `false` | Logs SDK activity to the console and shows an **H5 log** button. Test builds only. |

## Other engines

```js
Hi5.init();
Hi5.on('pause', (paused) => paused ? engine.pause() : engine.resume());
Hi5.on('mute', (muted) => engine.setMasterVolume(muted ? 0 : 1));
```

## Diagnostics

`Hi5.init({ debug: true })` (or the plugin's `debug: true`) logs every call and shows an **H5 log** button with a report you can send us. Do not ship it in the release build.
