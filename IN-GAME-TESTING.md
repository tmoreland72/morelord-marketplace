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


## Compact carts, scene refresh, alphabetical Buy, and location notices — December 10, 2026

In verified Dev1 as GM, import `{cartLayoutCheck,sceneLocationCheck,alphabeticalBuyCheck}` from `scripts/testing/cart-location.mjs` and `buyVariantLayoutCheck` from `scripts/testing/buy-variant-layout.mjs`. Pass `[cartLayoutCheck(),buyVariantLayoutCheck,sceneLocationCheck,alphabeticalBuyCheck]` to Core's `runInGameTests`.

The tests render real Core-styled Buy/Sell/Transfer tabs in both themes at 1480/850/650px, verify the 240px cart cap (or narrow stacking), opaque/readable totals, natural-width item links, compact right-aligned variants, and retained native variant selection. The scene check creates two temporary Scenes and associated Locations, views them on the testing GM client, verifies automatic location/pagination refresh, blue info notices with bold italic rarity, and warning state after removing a Marketplace capability. It restores the original viewed Scene and removes its fixtures. Existing active Session precedence is preserved; the scene test intercepts only its own client's Session reads and forwards Foundry's `document` option.

The alphabetical check uses read-only catalog fixtures from multiple sources with a variant whose name would previously put its base group in the wrong position. It verifies sorting after grouping and selection, including ignoring doubled source whitespace for comparison. All interceptors are restored. Repeatable combined launcher and reports are in Core: `node tools/verify-shopping-research.mjs` and `test/in-game-reports/2026-12-10-shopping-research.json`. The website GM/player guides cover these behaviors and current development versions. Marketplace's 102 automated tests passed; Core's seven-module design-system scan passed. No module release was run.
