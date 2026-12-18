# API reference

Everything goes through one object, `Hi5` (global from `hi5-sdk.js`, or `import { Hi5 } from './hi5-sdk.esm.js'`). Every method that talks to the portal returns a Promise that **always resolves**: when the portal does not answer, the call resolves with a safe default after a timeout, so the game never waits forever.

## Required steps

1. **Start the SDK.** Add the Phaser plugin (`plugins: { global: [Hi5Phaser.pluginConfig()] }`); it calls `Hi5.init()`. Other engines: call `Hi5.init()` once at start. Every other call waits for it, so you do not need to `await` it.
2. **Report loading.** `this.hi5.trackLoading(this)` in your first scene's `preload()`, or `Hi5.loadingProgress(p)` with `p` from 0 to 1.
3. **Load saves** with `await Hi5.load(key)` before the first playable screen. See [Storage](api/storage.md).
4. **Call `Hi5.gameReady()` once**, when the player can start playing.
5. **Show interstitials** with `await Hi5.showInterstitial(placement)` at natural breaks. See [Interstitial](api/advertisement/interstitial.md).
6. **Obey pause and mute.** The Phaser plugin does it. Other engines: see [Platform](api/platform.md).
7. **Save progress** with `Hi5.save(key, string)`.

## Modules

| Module | Calls |
|---|---|
| [Platform](api/platform.md) | `init`, `isReady`, `platform`, `deviceType`, `isMobile`, `on('ready' / 'pause' / 'mute')`, `off`, `isPaused`, `isMuted`, `setAudioMute` |
| [Storage](api/storage.md) | `save`, `load` |
| [Interstitial](api/advertisement/interstitial.md) | `showInterstitial` |
| [Rewarded](api/advertisement/rewarded.md) | `showRewarded` |
| [Banner](api/advertisement/banner.md) | `isBannerSupported`, `showBanner`, `hideBanner`, `isAdvancedBannersSupported`, `showAdvancedBanners`, `hideAdvancedBanners` |
| [In-app purchases and analytics](api/iap-analytics.md) | `iap.isSupported`, `iap.getCatalog`, `iap.getPurchases`, `iap.purchase`, `iap.consume`, `analytics.isSupported`, `analytics.track` |
| [Player](api/player.md) | `playerName`, `locale` |
| [Game events](api/game-events.md) | `loadingProgress`, `gameReady`, `levelStarted`, `levelCompleted`, `levelFailed`, `levelPaused`, `levelResumed` |

`Hi5.version` is the SDK version. `Hi5.qa` (`register`, `setStateProvider`) is for QA scenario tests; see the [QA tool](QA-Tool.md).

## Timing

| Call | Resolves | Timeout |
|---|---|---|
| `showInterstitial`, `showRewarded` | When the ad is over (shown, skipped, not available or failed) | 180 s |
| Banners | When the portal answered | 15 s |
| `save`, `load`, `playerName`, `locale`, events | When the portal answered | 15 s |

## Minimal example (Phaser 3)

```js
const SAVE_KEY = 'mygame_v1';
let state = { v: 1, level: 1, coins: 0 };

function parseSave(raw) {
  let d; try { d = JSON.parse(raw); } catch (e) { return null; }
  if (!d || d.v !== 1 || !Number.isInteger(d.level) || !Number.isInteger(d.coins)) return null;
  return d;
}

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() { this.hi5.trackLoading(this); /* this.load... */ }
  async create() {
    const raw = await Hi5.load(SAVE_KEY);
    state = (raw && parseSave(raw)) || state;
    this.scene.start('Main');
  }
}

class Main extends Phaser.Scene {
  constructor() { super('Main'); }
  create() { Hi5.gameReady(); /* ... */ }
  async levelEnd() {
    Hi5.levelCompleted(String(state.level));
    state.level++;
    await Hi5.save(SAVE_KEY, JSON.stringify(state));
    await Hi5.showInterstitial('level_end');
  }
  async extraCoins() {
    if (await Hi5.showRewarded('extra_coins')) { state.coins += 10; Hi5.save(SAVE_KEY, JSON.stringify(state)); }
  }
}

new Phaser.Game({ type: Phaser.AUTO, scene: [Boot, Main], plugins: { global: [Hi5Phaser.pluginConfig()] } });
```
