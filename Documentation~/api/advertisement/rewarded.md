# Rewarded

Ads the player chooses to watch for a reward.

```js
await Hi5.showRewarded(placement?)   // Promise<boolean>
```

Resolves `true` **only** when the player watched the ad to the end and earned the reward. `false` when the player closed it early, no ad was available, or it failed.

## Rules

- Show it only after the player presses a button that clearly offers the reward ("Watch an ad for 10 coins").
- Give the reward only when the call returned `true`.
- When it returns `false`, keep the game going and do not give the reward. You may tell the player that no ad is available.
- Disable the button while the call runs, so the player cannot start two ads.

## Example

```js
async onExtraCoins() {
  button.disableInteractive();
  if (await Hi5.showRewarded('extra_coins')) {
    coins += 10;
    Hi5.save('mygame_v1', JSON.stringify(state));
  }
  button.setInteractive();
}
```

The QA tool tests both cases: closed early (no reward) and watched to the end (reward).
