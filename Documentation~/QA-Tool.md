# Test your build with the QA tool

The QA tool opens your build in the browser, the way a portal would, so you can check the SDK integration and the game's layout before you send the build to us. It runs from this repository with Node.js 18 or newer.

## Check the build folder

```bash
node tools/h5-packager/bin/h5-packager.js validate --in path/to/your/dist
```

`validate` checks the folder: `index.html` at the top with both markers, relative paths only, no scripts from other sites or portal SDKs, and a valid `hi5-build.json`. Fix every error before you continue.

## Open it

```bash
node tools/h5-packager/bin/h5-packager.js qa --in path/to/your/dist --open
```

Your browser opens the tool at `http://localhost:8080` (`--port` to change it). To test on a phone on the same Wi-Fi, add `--host 0.0.0.0` and open the LAN address it prints. Press `Ctrl+C` in the terminal when you are done.

`qa` never changes your build folder: it tests a copy with a fake portal. Do not send us that copy, send your own build folder.

## What to look at

The tool starts in **guided steps**: the game on the left, one test card on the right. Follow the card: do what it says, answer if it asks. When it detects something (a save, an ad, a mute) the card says so and waits for you to press **Continue**. **Can't trigger it** records the step as a finding when you cannot make the game do it. The reload button at the bottom left of the game restarts the game and keeps your results. Every step must pass before you send the build.

1. **Build startup** - the tool waits for the SDK to start and `gameReady()`, then asks whether the game is actually ready at that moment.
2. **Game saves** - required. Play until the game saves, press **Reload game**, then answer whether your progress is restored.
3. **Rewarded ads** - if the game has them, two cases: *closed early* (the game must not give the reward) and *watched to the end* (the game must give it).
4. **Interstitial ads** - play until the game shows one, then answer whether the game paused and went silent during the ad and carried on afterwards.
5. **System events** - required: **Send mute signal**, **Mute and reload**, **Hide the tab**. The game must go silent each time. Click inside the game first so audio can start.
6. **Scale test** - 16:9, 9:16 and 1:1. Nothing cut off or overlapping, popups can be closed.

When all steps pass, press **Export report**.

**Switch to manual testing** (top) leaves the game free to play. Use the icons under the game (pause, platform mute, hide tab, reload, full screen) and **Select tool**:

- **Advertisement**: choose what the next ad does (*Show*, *No fill*, *Watched to the end*, *Closed early*). The game must never freeze, and must give a reward only when the ad was watched to the end.
- **Game Storage**: see this game's saved data, delete it or edit it, then reload to see how the game loads a fresh, old or damaged save. See [Storage](api/storage.md).
- **Platform Settings**: send a platform pause and resume, switch the language.
- **Scaling test**: landscape, portrait, square, phone, tablet, and **Resize test**.

Browsers only start sound after a click, so click inside the game once before checking audio.

## Automatic run

```bash
node tools/h5-packager/bin/h5-packager.js qa --in path/to/your/dist --headless [--report qa-report.json]
```

Opens the build in headless Chrome (or Edge; `--chrome <path>`), checks start-up, one interstitial, the hidden tab, platform mute and a reload, takes a screenshot at every screen size, then writes the report and `qa-screens/*.png` next to it. Exit code `1` when a check fails. Checks that need real gameplay stay pending: do those in the browser.

## Scenario tests

Scenario tests jump straight to a situation (a seeded save, then calls into the game) instead of playing. Register test hooks in your game:

```js
Hi5.qa.register('next', () => { goToNextLevel(); return 'ok'; });
Hi5.qa.register('level', () => String(state.level));
```

Hooks only answer inside the QA tool. Then describe the tests in `h5-tests.json` and run them:

```bash
node tools/h5-packager/bin/h5-packager.js qa --in path/to/your/dist --headless --tests h5-tests.json [--only id1,id2]
```

```json
{ "saveKey": "mygame_v1", "saveFormat": "raw",
  "tests": [
    { "id": "inter_next_level", "save": { "v": 1, "coins": 0, "level": 1 }, "settings": { "interstitial": "success" },
      "steps": ["wait:500", "hook:next", "waitfor:ad:interstitial:close:level_end"],
      "expect": ["paused@ad", "silent@ad", "hook:level=2", "noerrors"] }
  ] }
```

- **save**: written to the game's storage under `saveKey` before the game loads (`raw` = the object as JSON).
- **steps**: `hook:<cmd>` · `wait:<ms>` · `waitfor:<expect>` · `settings:<key>=<value>` · `reload` · `screenshot:<name>` · `hide:<ms>` · `mute:<ms>`
- **expect**: `ad:<interstitial|rewarded>:<open|close|completed|skipped|nofill>[:placement]` · `paused@ad` · `silent@ad` · `noerrors` · `gameready` · `event:<type>` · `hook:<cmd>=<value>`
- **settings**: `interstitial` and `rewarded` = `success`, `nofill` or `skip` (closed early).

The sample's [`h5-tests.json`](../samples/phaser-basic/h5-tests.json) has a complete set: interstitial, no fill, rewarded watched and closed early, save after reload, and a foreign save that must be ignored.

## Before you send the build

1. Run the checks once more on the **final build**.
2. Press **Export report** and keep the downloaded `qa-report-<game name>.json` file.
3. Send us the build folder and the report.
