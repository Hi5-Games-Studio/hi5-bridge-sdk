# Changelog

Changes that matter when you integrate the SDK and prepare your build.

## 2.2.0

Version numbers now follow the Hi5 Unity SDK (the web SDK jumps from 1.0.0 to 2.2.0). Nothing was removed or changed: a game built with 1.0.0 keeps working.

- **Device type (new, additive).** `Hi5.deviceType` (`'desktop'`, `'mobile'`, `'tablet'`, `'tv'`) and `Hi5.isMobile`, also `device` in the `init()` result. Use it to hide touch controls on desktop. The portal gives the value when its SDK reports it; otherwise it is worked out from the browser. Add `?h5device=mobile` to the page URL to test. Re-package the build to get it. Guide: `Documentation~/api/platform.md`.
- **In-app purchases and analytics (documented).** `Hi5.iap` (`isSupported`, `getCatalog`, `getPurchases`, `purchase`, `consume`) and `Hi5.analytics` (`isSupported`, `track`) are in the SDK, with TypeScript types. Only some portals sell items; everywhere else purchase calls answer "unsupported" safely, so build your shop to hide itself when `Hi5.iap.isSupported` is `false`. Declare products in `h5-iap.json` at the root of the build. Guide: `Documentation~/api/iap-analytics.md`.
- **Packager and runtime fixes that reach your build when you re-package:** long ads keep the game muted until they close and the reward is not lost; sound stops when the tab is hidden; a mute that was on survives a reload; sound that iOS leaves "interrupted" comes back on the next tap; the game starts faster (the portal SDK loads in parallel); landscape-only games (`orientation: "landscape"` in `hi5-build.json`) show a "Please rotate your device" screen when held upright.
- **QA tool:** guided certification steps, *Initial Load Size* (shown, never blocks), `qa --headless` for containers.

## 1.0.0

First release.

- **SDK (`Hi5`).** Ads (interstitial, rewarded, banners), saves, loading progress, `gameReady`, level events, pause and mute, language and player name. Every call resolves, including when no ad is available or the portal does not answer.
- **Phaser 3 plugin.** Pauses the game loop and suspends audio during ads, portal pauses and when the tab is hidden; mutes and restores sound; reports loader progress with `this.hi5.trackLoading(this)`.
- **Saves per game.** Saves are stored per game, so games hosted on the same site never read each other's data. Set `name` in `hi5-build.json`.
- **Tools.** `validate` checks your build folder; `qa` opens the H5 QA tool with guided checks, scenario tests and an exportable report.
- **Sample.** `samples/phaser-basic` shows every required step.
