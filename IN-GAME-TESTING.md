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


## Property-map catalog and purchase regression — December 11, 2026

`node tools/verify-item-properties.mjs` runs only in Dev1 and uses Core's shared `runChecks`. The owning checks are `itemPropertyShapesCheck` and `catalogPropertyShapesCheck()` in `scripts/testing/item-property-shapes.mjs`. By default the launcher uses the files served by Foundry, without browser code overrides, and fully refreshes the GM and player pages before testing. The optional `--overlay` flag serves local fix files only to the isolated test clients. Production files and other connected clients are unchanged.

Before the fix, the new unit fixtures reproduced `TypeError: properties.includes is not a function` for boolean-map and empty-object properties. The fixed 106-test Marketplace suite passes. Regression coverage includes Set, string-array, value-array, boolean-map, and missing properties; enabled and disabled magical flags; native property restrictions; projection; and unchanged source items.

In Dev1 on Foundry 14.371 / D&D5e 6.1.2, all three live checks passed: property representations, real configured catalog/Shop Manager/existing shops, and native variant checkout. The real catalog contained 2,959 products. Native checks exercised weapons, shields, +3 armor, ammunition bundles, Adamantine and Mithral variants, price agreement, stacking, approval validation, and unchanged source documents.

A separate player client (Graypes) selected Mithral in Buy, added it to the cart, submitted checkout, and had the request approved by the GM. Exactly one Mithral Splint Armor with one native enchantment effect arrived, with the expected funds deduction. No browser errors occurred. Only marked disposable fixture Actors/inventory and their transaction messages were written, then removed; existing shop configuration/stock remained unchanged. Existing Core catalog UI, native-enchantment helper, and shared test runner were reused without Core changes.

Evidence: `test/in-game-reports/2026-12-11-item-property-shapes.json` and the inspected `2026-12-11-item-property-player.png`. The authorized production world was identified as drakkenheim-fridays, but Troy brought up Dev1 before code testing; no production campaign data was changed. Website GM/player shop and buying guides were reviewed: the correction restores their documented behavior and introduces no new fields, settings, dependencies, or user workflow, so no guide prose change is needed. Production has not been patched or released by this verification.


Refresh-sensitive follow-up: `node tools/verify-item-property-refresh.mjs` adds a controlled negative comparison. In a fresh Dev1 browser, the pre-fix variant code reproduces exactly `properties.includes is not a function` after the real catalog pipeline is fed cloned boolean-map index rows. The same map representation loads 2,959 products and renders Shop Manager and Buy with the fix after a full page reload, then passes again after a second reload. Every run clears Marketplace's catalog/index/variant caches. The underlying compendium index entries and saved shops are checked unchanged. Only the old-code negative control is browser-supplied; both fixed-code passes load the actual variant file served by Foundry. Both fixed responses' SHA-256 hashes match the local fixed file. Evidence: `test/in-game-reports/2026-12-11-item-property-refresh-ab.json`. This directly distinguishes a fixed implementation from a working warm cache or a session that never encounters the problematic property shape.

The full GM/player launcher was then rerun with `overlay: false` and `refreshedBeforeTests: true`: Shop Manager/catalog and all native-variant checks passed, and Graypes again bought exactly one Mithral Splint Armor through GM approval after a full player-page reload. The resulting item had one native enchantment effect and the expected currency deduction. No browser errors occurred. The latest `2026-12-11-item-property-shapes.json` supersedes the earlier overlay-only report. No package or production code was published by these checks.
