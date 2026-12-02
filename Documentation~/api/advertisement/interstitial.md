# Interstitial

Full-screen ads between game moments. This page is **required**.

```js
await Hi5.showInterstitial(placement?)   // Promise<void>
```

Resolves when the ad is over, whatever happened (shown, not available, failed). Continue the game after it.

## Where to show

- At natural breaks: level end, game over, returning to the menu.
- Not during loading, not in the middle of gameplay, not on the first screen.
- Not more often than the game's rhythm allows (for example, once per level).

## Example

```js
async onLevelEnd() {
  Hi5.levelCompleted(String(level));
  await Hi5.save('mygame_v1', JSON.stringify(state));   // save first
  await Hi5.showInterstitial('level_end');
  this.scene.start('Main');                              // continue in every case
}
```
