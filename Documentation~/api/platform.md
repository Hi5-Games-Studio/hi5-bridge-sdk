# Platform

Start the SDK and follow the portal's pause and mute. This page is **required**.

```js
Hi5.init(options?)            // Promise<{ platform, banner, advancedBanner, adblock, iap, analytics, device }>
Hi5.isReady                   // true after init finished
Hi5.platform                  // portal id, 'none' without a portal (dev server)
Hi5.deviceType                // 'desktop' | 'mobile' | 'tablet' | 'tv'
Hi5.isMobile                  // true for 'mobile' and 'tablet'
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

## Device type

Use it to show or hide touch controls (for example the on-screen joystick must not show on desktop). Valid once `Hi5.isReady` is `true` (after `await Hi5.init()` or the `ready` event); before that it is `'desktop'`.

```js
await Hi5.init();
touchHud.visible = Hi5.isMobile;     // or switch on Hi5.deviceType
```

- **Where the value comes from:** the portal, when its own SDK reports the device type. Otherwise it is worked out from the browser (user agent, touch support, pointer type). If nothing says otherwise it is `'desktop'`.
- **Test in a browser:** add `?h5device=mobile` (or `tablet`, `desktop`, `tv`) to the page URL. This works on a dev server too.
- The value is read once, when the SDK becomes ready. It does not change if the player rotates the device or resizes the window.
- **Re-package your build** with the current tools to get the portal and browser value; a build packaged with an older tool always reports `'desktop'`.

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
