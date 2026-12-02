# Getting started

## How it works

1. Your game calls one SDK, `Hi5`, for ads, saves, pause and mute. It never calls a portal SDK.
2. You build the game once: a **neutral build**, a folder with `index.html` and the two markers `<!-- H5:HEAD -->` and `<!-- H5:BODY_END -->`.
3. You test that folder with the QA tool in this repository and send it to us with the QA report.
4. We package the same folder for each portal. Packaging puts the portal's code at the markers, so `Hi5` talks to that portal.

Without our packaging (your dev server, a plain build) the SDK simulates a portal: ads return at once, rewarded ads return `true`, and saves go to `localStorage`. You can develop and play the game normally.

## Requirements

- Any HTML5 engine for the core SDK (`hi5-sdk.js`). The Phaser plugin (`hi5-sdk-phaser.js`) needs Phaser 3.60 or newer.
- Node.js 18 or newer to run `validate` and the QA tool.
- The build folder must work from any sub-folder of any site: relative paths only (`./`), every file inside the folder, no scripts loaded from other sites.

## What the game must do

These steps are required. The QA tool checks them.

| Step | Call |
|---|---|
| Show loading progress | `this.hi5.trackLoading(this)` in `preload()` (Phaser), or `Hi5.loadingProgress(0..1)` |
| Load saves before the game starts | `await Hi5.load(key)` |
| Tell us when the player can play | `Hi5.gameReady()`, once |
| Show interstitials at natural breaks | `await Hi5.showInterstitial(placement)` |
| Pause and go silent when asked | Phaser plugin (automatic), or `Hi5.on('pause')` and `Hi5.on('mute')` |
| Keep progress | `Hi5.save(key, string)` |

Details: [API reference](API-Reference.md).

## What to send us

1. The build folder, zipped, with `index.html` and `hi5-build.json` at the top.
2. The QA report exported from the QA tool (`qa-report-<game name>.json`).

Before you send, go through the [submission checklist](Submission-Checklist.md).
