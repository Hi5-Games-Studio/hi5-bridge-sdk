# Submission checklist

Check every item before you send the build. The QA tool checks most of them; the rest you check by playing.

## Build folder

- [ ] `index.html` at the top of the folder, with `<!-- H5:HEAD -->` in `<head>` before your scripts and `<!-- H5:BODY_END -->` at the end of `<body>`.
- [ ] Only relative paths (`./`), never `/...`. With Vite: `base: './'`.
- [ ] Every file inside the folder: no scripts, fonts or images loaded from other sites.
- [ ] No portal SDKs, ad tags or analytics in the game.
- [ ] `hi5-build.json` at the top with `name` (the same in every version), `engine`, `engineVersion`, `sdkVersion`, `buildVersion`.
- [ ] `validate` reports no errors.
- [ ] No debug options left on (`debug: true`), no test hooks that change the game outside the QA tool.

## SDK

- [ ] Loading progress reported (`trackLoading` or `loadingProgress`).
- [ ] Saves loaded before `gameReady()`.
- [ ] `gameReady()` called once, when the player can play.
- [ ] Interstitials only at natural breaks; the game continues after every ad, including no fill.
- [ ] Rewarded: reward only when `showRewarded` returned `true`.
- [ ] The game pauses and goes silent during ads, on platform pause and mute, and when the tab is hidden; it resumes correctly afterwards.
- [ ] Your own sound button uses `Hi5.setAudioMute`.

## Saves

- [ ] Progress uses `Hi5.save` / `Hi5.load`, not `localStorage` directly.
- [ ] The key names your game and its format (`mygame_v1`).
- [ ] Progress survives a page reload.
- [ ] An old, damaged or unexpected save does not crash the game or get it stuck (edit it in the QA tool's **Game Storage**, then reload).

## Game

- [ ] No real-money purchases, external links or login prompts.
- [ ] Playable in landscape, portrait and while the window is resized: nothing cut off, popups can be closed.
- [ ] No errors in the browser console.
- [ ] Works on a phone (touch) as well as with a mouse.

## Send

- [ ] The build folder, zipped.
- [ ] The QA report exported after every step passed (`qa-report-<game name>.json`).
