# In-app purchases and analytics

One API for every portal. A portal without in-app purchases answers "unsupported" safely: nothing throws, nothing hangs, and the build stays one neutral build (no per-portal code).

```js
Hi5.iap.isSupported                          // also Hi5.isIapSupported; valid once ready
await Hi5.iap.getCatalog()                   // [{ id, title, description, priceText, priceValue, priceCurrency }]
await Hi5.iap.getPurchases()                 // bought, not consumed yet: [{ id }]
await Hi5.iap.purchase('coins_100')          // { ok, status: 'success' | 'cancelled' | 'unsupported' | 'error', id }
await Hi5.iap.consume('coins_100')           // true on success
Hi5.analytics.isSupported                    // also Hi5.isAnalyticsSupported
Hi5.analytics.track('item_bought', { item_id: 'coins_100', price_usd: 0.99 })
```

Promises never reject; `track` never throws. Where the portal does not support a call you get an empty list, `status: 'unsupported'` or `false`.

## Rules for the game
1. Check `Hi5.iap.isSupported` (after `await Hi5.init()`) before showing the shop or any real-money button. `false`: hide it completely (no greyed button, no link to an outside store).
2. Show prices from `getCatalog()` (`priceText`); never hardcode them.
3. Grant the item and save first, then `consume`. Consume consumable products only, never permanent ones. Never grant twice.
4. At start-up call `getPurchases()` and grant what is missing (a lost connection can leave a purchase open). If the item is already granted, only consume again.
5. Call `purchase` only from a player action.
6. Free content must stay fully playable on portals without purchases.

```js
await Hi5.init();
shopTab.visible = Hi5.iap.isSupported;
if (Hi5.iap.isSupported) {
  for (const p of await Hi5.iap.getPurchases()) grantOnce(p.id);
  for (const i of await Hi5.iap.getCatalog()) shop.bind(i.id, i.priceText);
}
async function onBuyClicked(id) {
  const r = await Hi5.iap.purchase(id);
  if (r.ok) grantOnce(id); else if (r.status !== 'cancelled') showToast('Purchase failed');
}
```

## Declaring your products
Put `h5-iap.json` at the root of the build folder:

```json
{ "products": [
  { "id": "coins_100", "type": "consumable", "priceUsd": 0.99, "title": "100 Coins", "description": "Buy 100 in-game coins" },
  { "id": "remove_ads", "type": "non_consumable", "priceUsd": 2.99, "title": "Remove Ads", "description": "No more ads" } ] }
```

`id`: 1-64 characters of letters, digits, `_` `.` `-`. `type`: `consumable` or `non_consumable`. `priceUsd`: a number above 0. Only some portals sell items; the same ids must exist in that portal's console, which we set up with you. Packages for the other portals ignore the file and print a warning, because they have no purchases: your game must hide its shop there.

## Analytics
`Hi5.analytics.track('tutorial_step', { step: 3, name: 'move' })`. Fire and forget. Names are `snake_case` and stable; variable values go in the data, not in the name. Values are string, number or boolean. Limits: name 64 characters, 20 values, strings 256 characters, 120 events per minute; the rest is dropped. Do not send personal data. Do not track `game_ready` or level start, complete and fail: `Hi5.gameReady()` and the `level*` calls already report them.

Events reach the portal's analytics where it has them. Elsewhere `track` does nothing and `isSupported` is `false`.

### Standard event set
Use these names and values so the dashboards of all games read the same way. Send only the events your game really has (about 10 types at most).

| Event | Values | When |
|---|---|---|
| `tutorial_step` | `step` (number), `name` | a tutorial step is done |
| `level_failed_reason` | `level`, `reason` | next to `levelFailed`, to say why |
| `ad_offer_shown` | `placement`, `type` (`rewarded` / `interstitial`) | the game offers an ad (before the ad call) |
| `shop_opened` | `source` | the shop screen opens |
| `item_bought` | `item_id`, `price_usd` | an item is bought with soft currency or real money |
| `currency_earned` | `currency`, `amount`, `source` | the player gains currency |
| `currency_spent` | `currency`, `amount`, `sink` | the player spends currency |
| `feature_used` | `feature`, `value` | a feature is used for the first time or each time |
| `settings_changed` | `setting`, `value` | a setting changes |

## Testing
The QA tool's game page has a fake store, off by default (then it behaves like a portal without purchases, so you can check that your game hides the shop). Open the game page with `?h5qa_iap=on` to turn it on: products `remove_ads` (permanent) and `coins_100` (consumable), every purchase succeeds. Analytics events appear in the QA log.
