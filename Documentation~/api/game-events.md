# Game events

Tell the portal where the player is. `gameReady` is **required**.

```js
Hi5.loadingProgress(p)        // 0..1 while loading
Hi5.gameReady()               // once, when the player can start playing
Hi5.levelStarted(name?)
Hi5.levelCompleted(name?)
Hi5.levelFailed(name?)
Hi5.levelPaused()
Hi5.levelResumed()
```

## Loading

With Phaser, call `this.hi5.trackLoading(this)` in the `preload()` of each scene that loads assets: the plugin reports the loader's progress. Other engines: call `Hi5.loadingProgress(p)` as loading advances.

## gameReady

Call it **once**, when loading is done, saves are loaded and the first screen the player can use is shown. It also reports loading as complete. Do not call it before saves are loaded: the QA tool fails the build.

## Levels

Call `levelStarted` when a level (or a round) begins and `levelCompleted` or `levelFailed` when it ends. Use the same `name` for both, for example the level number as a string. Call `levelPaused` and `levelResumed` when the player opens and closes your pause menu. Portals use these events for their own features (for example, to know when the player is in gameplay).
