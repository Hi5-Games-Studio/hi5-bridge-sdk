# Banner

Banner ads. Optional: not every portal has them.

```js
Hi5.isBannerSupported                 // true when this portal shows banners (after init)
await Hi5.showBanner(position?)       // 'top' or 'bottom' (default)
await Hi5.hideBanner()

Hi5.isAdvancedBannersSupported        // portal-managed banner placements
await Hi5.showAdvancedBanners(placement?)
await Hi5.hideAdvancedBanners()
```

## Rules

- Check `isBannerSupported` after `init` (or in the `ready` event). When it is `false`, the calls do nothing.
- Leave room for the banner (about 50 px high, up to 320 px wide) so it never covers buttons or gameplay.
- Hide the banner during gameplay if it could cover the game.
