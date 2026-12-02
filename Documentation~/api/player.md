# Player

```js
await Hi5.playerName()   // the player's name on the portal, or 'Player'
await Hi5.locale()       // two-letter language code, for example 'en', or 'en' when unknown
```

- Use `locale()` to pick the game's language at start. Fall back to English for languages the game does not have.
- `playerName()` is for display only (for example a greeting). Do not use it as an id.
