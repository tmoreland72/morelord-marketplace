# Morelord Marketplace 0.13.3

## What Changed

### Fixed

- Fix Shop Manager and Buy catalog loading failures caused by boolean-map item properties in D&D5e compendium indexes.
- Normalize Set, array, boolean-map, and missing properties consistently when checking variant eligibility, matching enchantment restrictions, projecting catalog variants, and evaluating merchandise. Disabled properties stay disabled.
- Restore player variant purchases without changing source compendiums, shop stock, prices, or stored campaign data.

## Compatibility

- Verified in Dev1 on Foundry VTT 14.371 / D&D5e 6.1.2, including a separate player client purchase with GM approval and native enchantment delivery.
- Existing Foundry, game-system, and Morelord Core support requirements are unchanged.
