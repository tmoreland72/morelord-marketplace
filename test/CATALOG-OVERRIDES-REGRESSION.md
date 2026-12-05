# Catalog overrides regression

Only run in Dev1 as GM. Import `verifyCatalogOverrides` from `scripts/testing/catalog-overrides.mjs` and pass it to Core's `runInGameTests`. It creates a disposable Item compendium, confirms source eligibility without enabling it, reproduces incomplete/variable entries, saves a correction through the native editor, checks pricing and original document preservation, exports through the real file helper, cancels and confirms file imports, and cleans up only its own pack/overrides. Existing overrides remain intact. Optional `onRendered` captures the native review/editor with Core styles loaded.

Offline `node --test test/*.test.mjs` includes metadata classification, exact formula ranges, stable quotes/restock epochs, priority of manual prices, export/import round trips, malformed input, duplicate identities, stale snapshots, and player edit rejection. Core's design-system scan is also required.

December 4, 2026: live testing skipped because the loaded world is `drakkenheim-fridays`, not Dev1. No world was switched. Live visual, import interaction, real template examples, and checkout/approval verification remain outstanding; offline checks do not establish live UI compliance.
