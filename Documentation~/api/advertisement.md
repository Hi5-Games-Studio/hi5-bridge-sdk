# Advertisement

Rules for every ad type. Pages: [Interstitial](advertisement/interstitial.md) (required), [Rewarded](advertisement/rewarded.md), [Banner](advertisement/banner.md).

## Rules

- Never add a portal's ad SDK or ad tags to your game. We add the portal's SDK when we package the build.
- Ad calls always resolve: when the ad was shown, skipped, not available ("no fill"), blocked by an ad blocker, or failed. Continue the game after the call in every case.
- Do not pause or mute the game yourself around an ad. The SDK pauses and mutes it while the ad is on screen and restores it afterwards.
- Some portals limit how often ads may show. A call that is too early resolves at once without an ad. Do not count on an ad being shown.
- Name each placement (`'level_end'`, `'extra_coins'`). Names help us tune ads per portal.
- No ads during loading, during gameplay, or right after the game starts.
