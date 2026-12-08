# Morelord Marketplace 0.13.0

## What Changed

### Improvements

- Integrate Core health review to remove only confirmed missing shop-token associations while preserving inventory and Actors.
- Add GM item price, rarity, and availability overrides directly from Buy, preserving source compendium data.
- Add Catalog Review for incomplete products; exclude enchantment templates and unresolved variants instead of selling them as generic items.
- Stop assigning Common/100 GP when rarity and price are missing.
- Add validated override export/import with current-versus-imported review, exact-UUID merging, and stale-data protection.
- Add optional stable rarity-based price variance, refreshed for shops on restock, with manual prices taking precedence and checkout/approval quote validation.
- Link Catalog Review item names to guarded read-only item previews.
- Show compact thumbnails beside outlined item-name links in Catalog Review using Core item rows.

- Offer Standard, +1/+2/+3, and compatible Adamantine/Mithral armor variants with native mechanics and separate stock, carts, and overrides.
- Price and trade ammunition as twenty-piece bundles, preserving loose sale leftovers and rejecting legacy pending ammunition requests.
- Export variant-specific corrections in version-2 files while accepting earlier version-1 imports.

- Consume Core’s shared catalog template and presentation alongside Game Master reward selection; preserve Buy pricing, availability and purchase actions.

## Compatibility

- Verified Foundry build: 14.371. Existing supported minimum and maximum bounds are preserved.
- Requires Morelord Core 0.10.0 or later.
