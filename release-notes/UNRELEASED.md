# Unreleased
- Integrate Core health review to remove only confirmed missing shop-token associations while preserving inventory and Actors.
- Add GM item price, rarity, and availability overrides directly from Buy, preserving source compendium data.
- Add Catalog Review for incomplete products; exclude enchantment templates and unresolved variants instead of selling them as generic items.
- Stop assigning Common/100 GP when rarity and price are missing.
- Add validated override export/import with current-versus-imported review, exact-UUID merging, and stale-data protection.
- Add optional stable rarity-based price variance, refreshed for shops on restock, with manual prices taking precedence and checkout/approval quote validation.
- Link Catalog Review item names to guarded read-only item previews.
- Use Core’s outlined image-and-name item-row component for Catalog Review previews.
