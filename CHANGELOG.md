# Changelog

Changes that matter when you integrate the SDK and prepare your build.

## 1.0.0

First release.

- **SDK (`Hi5`).** Ads (interstitial, rewarded, banners), saves, loading progress, `gameReady`, level events, pause and mute, language and player name. Every call resolves, including when no ad is available or the portal does not answer.
- **Phaser 3 plugin.** Pauses the game loop and suspends audio during ads, portal pauses and when the tab is hidden; mutes and restores sound; reports loader progress with `this.hi5.trackLoading(this)`.
- **Saves per game.** Saves are stored per game, so games hosted on the same site never read each other's data. Set `name` in `hi5-build.json`.
- **Tools.** `validate` checks your build folder; `qa` opens the H5 QA tool with guided checks, scenario tests and an exportable report.
- **Sample.** `samples/phaser-basic` shows every required step.
