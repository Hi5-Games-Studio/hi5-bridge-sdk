<p align="center">
  <img src="Documentation~/Images/hi5-games-logo.jpg" alt="Hi5 Games" width="320">
</p>

# Hi5 Games Bridge SDK

**Build your HTML5 game once. We take it to every H5 portal.**

![Release](https://img.shields.io/github/v/tag/Hi5-Games-Studio/hi5-bridge-sdk?label=release)
![Phaser](https://img.shields.io/badge/Phaser-3.60%2B-8a2be2)
![Node](https://img.shields.io/badge/Node.js-18%2B-339933)

[Documentation](Documentation~/README.md) · [Setup](Documentation~/Setup.md) · [API reference](Documentation~/API-Reference.md) · [QA tool](Documentation~/QA-Tool.md)

## Quick start

1. Get the SDK: download the latest release of this repository, or clone it:

   ```
   git clone https://github.com/Hi5-Games-Studio/hi5-bridge-sdk.git
   ```

   Copy `dist/hi5-sdk.js` and `dist/hi5-sdk-phaser.js` next to your game (with a bundler: the `.esm.js` files; TypeScript definitions are the `.d.ts` files).

2. Add the two markers and the scripts to your `index.html`:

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

3. Add the plugin and call the SDK. Never add a portal SDK yourself:

   ```js
   new Phaser.Game({ /* your config */ plugins: { global: [Hi5Phaser.pluginConfig()] } });

   // first scene
   preload() { this.hi5.trackLoading(this); }
   async create() {
     const raw = await Hi5.load('mygame_v1');   // read saves first; check what you load
     // ...build the first playable screen
     Hi5.gameReady();                           // once, when the player can start playing
   }

   // at a natural break
   await Hi5.showInterstitial('level_end');
   // when the player asks for a reward
   if (await Hi5.showRewarded('extra_coins')) coins += 10;
   ```

   The plugin pauses and mutes the game while an ad is on screen, when the portal asks, and when the tab is hidden.

4. Build your game into a folder with `index.html` at the top, relative paths only, and a `hi5-build.json` file:

   ```json
   { "name": "My Game", "engine": "phaser", "engineVersion": "3.80.1", "sdkVersion": "1.0.0", "buildVersion": "1.0.0" }
   ```

5. Test it with the tools in this repository (Node 18+):

   ```
   node tools/h5-packager/bin/h5-packager.js validate --in path/to/your/dist
   node tools/h5-packager/bin/h5-packager.js qa --in path/to/your/dist --open
   ```

   Go through every step of the QA tool, then press **Export report**. See the [QA tool guide](Documentation~/QA-Tool.md).

6. Zip the build folder and send it to us together with the exported QA report (`qa-report-<game name>.json`). Check the [submission checklist](Documentation~/Submission-Checklist.md) first.

### Next steps

Every call is listed in the [API reference](Documentation~/API-Reference.md). A complete minimal game is in [`samples/phaser-basic`](samples/phaser-basic).

## What is in this repository

| Path | What |
|---|---|
| `dist/hi5-sdk.js`, `dist/hi5-sdk.esm.js` | The SDK (global `Hi5`, or ES module). Engine-agnostic: works with any HTML5 engine. |
| `dist/hi5-sdk-phaser.js`, `dist/hi5-sdk-phaser.esm.js` | Phaser 3 plugin (global `Hi5Phaser`, or ES module) |
| `dist/*.d.ts` | TypeScript definitions |
| `samples/phaser-basic` | Minimal Phaser game: loading, saves, interstitial, rewarded, pause and mute, QA scenario tests |
| `tools/h5-packager` | Build checker (`validate`) and the H5 QA tool (`qa`) |
| `Documentation~` | Guides and API reference |

## Features

- **One API for every portal.** Ads, saves, pause and mute, language and player name. We add each portal's SDK when we package your build.
- **Never stuck.** Every call resolves, including when no ad is available or the portal does not answer.
- **Saves per game.** Each game's saves are kept apart, even on portals that host many games on one site.
- **Works without a portal.** On your dev server the SDK simulates everything: ads return at once, rewarded returns `true`, saves go to `localStorage`.
- **QA tool.** Runs your build in a fake portal and walks you through every check before you send it.

## Requirements

- Phaser 3.60 or newer for the plugin. The core SDK works with any engine.
- Node.js 18 or newer for the build checker and the QA tool.
- A recent Chrome, Edge or Firefox for the QA tool.

## Support

Questions and bug reports: contact your Hi5 Games producer.
