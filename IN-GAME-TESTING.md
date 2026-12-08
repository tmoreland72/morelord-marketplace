# Marketplace in-game regression tests

Follow Morelord Core's IN-GAME-TESTING.md. Verify `game.world.id === 'dev1'` before testing; never switch worlds to run a check.

## Buy variant label layout

As GM in Dev1, with an allowed Splint armor source and native armor variants available, run:

```js
const {runInGameTests} = await import('/modules/morelord-core/scripts/testing/in-game.js');
const {buyVariantLayoutCheck} = await import('/modules/morelord-marketplace/scripts/testing/buy-variant-layout.mjs');
await runInGameTests({checks: [buyVariantLayoutCheck]});
```

Before Core 0.10.1, the check fails because the variant selector consumes the item-name space. The corrected layout keeps the selector compact and right-aligned, gives the name more width, and preserves the Mithral selection and resulting item name after rerendering. Checks run at 1480px and 850px in dark and light themes, using the real Buy window and configured sources. The test closes its own window and changes no inventory, funds, settings, or source configuration.

December 8, 2026: reproduced the failure before the fix and passed after it on Foundry 14.371 / D&D5e 6.1.2. Shared Game Master reward-picker rendering also passed. Reports and screenshots are under `test/in-game-reports/2026-12-08-buy-variant-*`.
