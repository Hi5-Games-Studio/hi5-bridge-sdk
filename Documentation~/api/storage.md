# Storage

Save and load player progress. This page is **required**.

```js
Hi5.save(key, value)   // Promise<boolean>: true when stored
Hi5.load(key)          // Promise<string | null>: null when there is no save (or storage failed)
```

## Rules

- Values are **strings**. Use `JSON.stringify` and `JSON.parse`. `save` rejects a value that is not a string.
- Both calls are **asynchronous**. `await` them.
- Treat `null` as "no save, start fresh".
- Load your saves **before** you call `gameReady()`. The QA tool fails the build if saves are read after it.
- Always use `Hi5.save` for progress, not `localStorage` directly: some portals keep saves in their own storage.
- Saves must survive a page reload. The QA tool tests this with its **Reload game** button.

## Saves per game

Some portals host many games on one site. The SDK keeps each game's saves apart, using the portal's id for your game or, when there is none, the `name` in your `hi5-build.json`. Two games never read each other's data, even when they use the same key.

- Set `name` in `hi5-build.json` and keep it the same in every version of your game.
- Still use a key that names your game and its save format (`mygame_v1`, not `save` or `progress`).

## Check what you load

A save can be old, damaged, or edited by the player. The game must never crash or get stuck because of it.

- Parse inside `try` / `catch`.
- Store a version number and check it.
- Check that every field has the type and range you expect.
- When anything is wrong, start a new game (or migrate an older version you know).

```js
function parseSave(raw) {
  let d;
  try { d = JSON.parse(raw); } catch (e) { return null; }
  if (!d || typeof d !== 'object' || d.v !== 1) return null;
  if (!Number.isInteger(d.level) || d.level < 1) return null;
  if (!Number.isInteger(d.coins) || d.coins < 0) return null;
  return { v: 1, level: d.level, coins: d.coins };
}

const raw = await Hi5.load('mygame_v1');
const state = (raw && parseSave(raw)) || { v: 1, level: 1, coins: 0 };
```

Test it in the QA tool: in **Game Storage**, edit or delete the save, then reload the game.

## Without a portal

On your dev server saves go to the browser's `localStorage`. Clear site data to start fresh.
