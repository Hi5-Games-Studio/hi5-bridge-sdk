# Setup (Phaser 3)

One build of your game, published by Hi5 Games to many web portals. You call the Hi5 SDK; Hi5 adds each portal's SDK
when it packages your build. Never add a portal SDK to your game yourself.

Requires Phaser 3.60 or newer.

## 1. Install

Download the latest release of this repository (or `git clone` it) and copy these files from `dist/` next to your game: `hi5-sdk.js` and `hi5-sdk-phaser.js`. If you use a bundler, copy
`hi5-sdk.esm.js` and `hi5-sdk-phaser.esm.js` instead. TypeScript definitions are in the `.d.ts` files.

Add the two markers to `index.html`. The first goes in `<head>`, before your scripts. The second goes at the end of
`<body>`. Hi5 puts the portal code at the markers when it packages your game.

```html
<head>
  <!-- H5:HEAD -->
  <script src="./phaser.min.js"></script>
  <script src="./hi5-sdk.js"></script>
  <script src="./hi5-sdk-phaser.js"></script>
</head>
<body>
  <script src="./game.js"></script>
  <!-- H5:BODY_END -->
</body>
```

With a bundler (Vite, webpack):

```js
import * as Phaser from 'phaser';
import { Hi5 } from './hi5/hi5-sdk.esm.js';
import { hi5PluginConfig } from './hi5/hi5-sdk-phaser.esm.js';
```

## 2. Start

Add the plugin to the game config. It starts the SDK and pauses and mutes the game while an ad is on screen or the tab
is hidden.

```js
new Phaser.Game({
  // ...your config
  plugins: { global: [Hi5Phaser.pluginConfig()] }   // ESM: hi5PluginConfig(Phaser)
});
```

In your first scene:

```js
preload() {
  this.hi5.trackLoading(this);          // shows your loading progress on the portal
  // this.load.image(...), this.load.audio(...)
}
async create() {
  const saved = await Hi5.load('mygame_v1');  // read saves before the game is ready
  // ...build the first playable screen
  Hi5.gameReady();                            // once, when the player can start playing
}
```

Report levels: `Hi5.levelStarted('3')`, `Hi5.levelCompleted('3')`, `Hi5.levelFailed('3')`.

## 3. Ads

```js
// Between levels or at another natural break. Never during loading or gameplay.
await Hi5.showInterstitial('level_end');

// Only when the player asks for a reward.
if (await Hi5.showRewarded('extra_coins')) {
  coins += 10;   // give the reward only when this returns true
}
```

Both calls always resolve, including when no ad is available, so the game never waits forever. Do not pause or mute the
game yourself around an ad. The plugin does it.

The plugin's default pause puts the game loop to sleep and stops the audio. If your game pauses another way, pass
your own functions:
`Hi5Phaser.pluginConfig({ pause: (paused, game) => { ... }, mute: (muted, game) => { ... } })`.
For your own sound on/off button, call `Hi5.setAudioMute(true/false)`.

## 4. Save data

Always use the SDK. Portals keep saves in their own storage.

```js
await Hi5.save('mygame_v1', JSON.stringify({ v: 1, level, coins }));   // strings only
const raw = await Hi5.load('mygame_v1');                               // null when there is no save yet
```

- Use a key that names your game (`mygame_v1`, not `progress` or `save`). Some portals host many games on one
  site, so a generic key can return another game's data.
- Check what you load before using it: parse inside `try`, check the version and every field's type, and start a
  new game when anything is wrong. The sample's `parseSave()` in [`samples/phaser-basic/src/game.js`](../samples/phaser-basic/src/game.js) shows how. See [Storage](api/storage.md).

Other calls: `await Hi5.locale()` returns a language code such as `'en'`. `await Hi5.playerName()` returns the player's
name.

## 5. Build for Hi5

Build the game as usual. The output folder must meet these rules:

- `index.html` at the top level, with both markers.
- Only relative paths (`./`), never `/...`. With Vite, set `base: './'`.
- Every file is inside the folder: no scripts loaded from other sites and no portal SDKs.
- A `hi5-build.json` file at the top level:

```json
{ "name": "My Game", "engine": "phaser", "engineVersion": "3.80.1", "sdkVersion": "1.0.0", "buildVersion": "1.0.0" }
```

`name` keeps your saves apart from other games on the same portal domain. Saves are stored per game, so check the saved data when you load it (old or unexpected data must not crash the game).

Send Hi5 this folder (zipped). Hi5 packages it for each portal.

## 6. Test before you send

From this repository's folder, run the Hi5 tools (Node 18+) on your build folder:

```bash
node tools/h5-packager/bin/h5-packager.js validate --in path/to/your/dist   # checks the rules above
node tools/h5-packager/bin/h5-packager.js qa --in path/to/your/dist --open  # opens the QA tool in your browser
```

The QA tool runs your game in a fake portal. It walks you through each check: loading, `gameReady`, saves after a
reload, interstitial and rewarded ads (filled, no fill, closed early), silence during ads and while the tab is hidden,
and the screen sizes. Fix everything it reports, then click **Export report** and send the report with your build. See the [QA tool guide](QA-Tool.md).

Without the packager (for example, on your dev server), the SDK simulates everything: ads return at once, rewarded
returns `true`, and saves go to `localStorage`.

See [`samples/phaser-basic`](../samples/phaser-basic) for a complete minimal game, and the [API reference](API-Reference.md) for every call.
