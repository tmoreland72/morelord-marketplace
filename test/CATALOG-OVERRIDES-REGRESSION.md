# Catalog overrides regression

Only run in Dev1 as GM. Import `verifyCatalogOverrides` from `scripts/testing/catalog-overrides.mjs` and pass it to Core's `runInGameTests`. It creates a disposable Item compendium, confirms source eligibility without enabling it, reproduces incomplete/variable entries, saves a correction through the native editor, checks pricing and original document preservation, exports through the real file helper, cancels and confirms file imports, and cleans up only its own pack/overrides. Existing overrides remain intact. Optional `onRendered` captures the native review/editor with Core styles loaded.

Offline `node --test test/*.test.mjs` includes metadata classification, exact formula ranges, stable quotes/restock epochs, priority of manual prices, export/import round trips, malformed input, duplicate identities, stale snapshots, and player edit rejection. Core's design-system scan is also required.

December 4, 2026: live testing skipped because the loaded world is `drakkenheim-fridays`, not Dev1. No world was switched. Live visual, import interaction, real template examples, and checkout/approval verification remain outstanding; offline checks do not establish live UI compliance.


## Dev1 follow-up

December 4: nine checks passed on Foundry 14.371 / D&D5e 6.1.2 as Chuck. Import `verifyCatalogOverrides`, `verifyReportedCatalogItems`, and `verifyLivePricing` from the owning regression, plus Core's `itemPreviewReadOnlyCheck`, into the shared runner. The combined launcher also cleans verified stale test packs left by interrupted runs. Report/captures: `in-game-reports/2026-12-04-catalog-overrides.json` and matching Catalog Review/Item Override images. The earlier live-skip note and initial failures are superseded by this evidence. Native Buy/shop checkout, approvals, restock quote parity, readonly previews, real source examples, override save/export, import cancellation/confirmation, and theme/width checks passed. Player-client and other Foundry versions remain outside this pass. Documentation source was updated but not deployed.
