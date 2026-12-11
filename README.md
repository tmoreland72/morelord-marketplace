# Morelord Marketplace

Optional reporting: with a compatible Core and fresh GM consent, marketplace/shop opens and buy/sell service attempts, returns and failures are reported without account linking. Core owns privacy, transport and sanitized errors; see [Core telemetry](../morelord-core/TELEMETRY.md). Existing Core versions keep working without reporting. The website endpoint must be deployed before release.

A modern, immersive marketplace for **Foundry Virtual Tabletop** that allows characters to buy and sell items directly from their inventories using configurable compendiums, dynamic pricing, and an intuitive shopping experience.

---

## Features

### 🛒 Buy Items

- Purchase items directly from selected compendiums
- Supports any number of configured item compendiums
- Dynamic search and filtering
- Filter by:
  - Item Type
  - Category
  - Weapon Class
  - Weapon Range
  - Rarity
  - Source Book
  - Weapon Properties
  - Weapon Masteries
  - Attunement
  - Price Range
- Show only items the current character can afford
- Amazon-style sidebar filters
- Tri-state filters
  - □ Any
  - ☑ Include
  - ⊟ Exclude

---

### 💰 Sell Items

- Sell items directly from character inventory
- Sell one
- Sell all
- Configurable sell percentage
- Sort inventory by name, type, quantity, list price, or sell price
- Linked item names on transaction and approval chat cards
- Automatically deposits currency into the character sheet

---

### 👤 Actor and Funding Aware

Buy and Sell provide explicit Core portrait selectors in both the global Marketplace and shops:

- **Shopping As** determines which player character receives purchased items.

Filled-container purchases (for example, Explorer's Pack) include their source compendium contents at the listed pack price. Each copy retains its own nested contents; description-only lists do not create items. When Buy lists that container, it does not also list the items stored inside it. A loose item of the same name stays listed.
- **Paying From** determines which player character or Group actor supplies the currency.

This allows a character to receive an item while a shared party Group actor pays for it.

Shop Manager's **New Shop** button beside **Import Shop** opens templates, prefabs, and the full settings in a popup. Only **Save New Shop** adds the draft to Existing Stores. **Add Item** opens Core's item-picker popup. The GM guide explains every field, Stock Plan, and Restock Now; the editor has no helper paragraphs. Random selection always chooses distinct products. Products supports mutually exclusive **Exclude magical items** and **Exclusively magical items** policies based on the Magical property.

---

### 📖 Item Information

Every marketplace item includes:

- artwork
- rarity
- source book
- purchase price
- compendium link

Clicking an item opens the original compendium entry.

---

### 👑 Optional Premium Features

With an active **Morelord Tools Premium** or **Tools Champion** membership:

- Require GM approval for player purchases in the global Marketplace
- Require GM approval for player sales in the global Marketplace
- Use **Shop Manager** to create, configure, restock, place, import, and export scene vendors
- Manage access through the shared Morelord Core module
- Continue using cached access during temporary website outages

The global Marketplace remains Standard. Existing world data is never removed when premium access expires.

---

### ⚙️ Configurable

Game Masters can configure:

- Global Marketplace buying enabled/disabled
- Global Marketplace selling enabled/disabled
- Sell percentage
- Default global buy rate (minimum `1`; `1.5` charges 150% of list price)
- Catalog sources follow D&D5e Configure Sources
- Shop pricing, reputation, inventory, stock, and manual restocking *(Shop Manager premium feature)*

Shop definitions are stored in the Foundry world setting `morelord-marketplace.shops`. Shop Manager can export a shop to a portable JSON definition and import that definition into another world. Actor/token UUIDs are intentionally excluded from exported definitions and are recreated in the destination world.

---

## Installation

### Manifest URL

```
https://raw.githubusercontent.com/tmoreland72/morelord-marketplace/main/module.json
```

Install this URL using:

**Foundry → Add-on Modules → Install Module → Manifest URL**

---

## Requirements

- Foundry VTT v14
- Morelord Core 0.9.2 or later
- dnd5e System compatible with Foundry v14

---

## Usage

### Players

Open the global Marketplace from **Morelord Tools** with the Marketplace store button, or interact with a placed shop token to browse that vendor.

The global Marketplace can be used for buying, selling, or lookup depending on the GM's world settings. **Enable Locations** can require the current place's Marketplace capability. Buy then lists only items of that tier or lower, and the item count, rarity counts, and pages follow that shorter list. Sell still lists owned items above the tier and disables their sell buttons; the tooltip title is **Over this location's rarity limit**. Disabled Purchase, Sell Cart, quantity, and Wishlist Buy controls name their own reason the same way. A shop's own stock and purchase rules override that rarity limit. The player manual's Shared Locations section describes what shoppers see.

---

### Game Masters

Use the global Marketplace for unrestricted catalog access, or open **Manage Marketplace Shops** from **Morelord Tools** to create and manage premium scene vendors.

Configure global buy/sell behavior under:

```
Game Settings
→ Configure Settings
→ Module Settings
→ Morelord Marketplace
```

Configure catalog compendiums under **D&D5e → Configure Sources**. That selection is the only source list: a compendium turned off there is not browsed, searched, purchased, approved, or opened from an item link, and shop filters only narrow it.

### Shared Locations

**Enable Locations** is off by default in **Configure Marketplace**. While it is on, buying and selling require a Marketplace capability at the shopper's current place. An active Downtime session with a chosen location uses that location. A session set to No Location uses the location linked to the scene the shopper is viewing. **On the Road** applies only when that session has no location and the viewed scene has none either. The highest Marketplace tier at that place limits the global catalog to that rarity or lower. Common, Uncommon, Rare, Very Rare, and Legendary are the tiers. An item with no rarity counts as Common. Artifact is above Legendary.

**Buy** leaves higher rarities out of the list, the item count, the rarity counts, and the pages. **Sell** keeps those owned items on the list and disables **Add one to sell cart** and **Add all to sell cart**. The button tooltip says the place's Marketplace trades that tier and lower. A scene shop still offers the items in its own stock, including items above the location tier, and its own purchase rules still apply. A place with no Marketplace capability blocks shop trading as well. **Transfer** ignores the current place.

Create places, add the Marketplace capability, and associate scenes in Morelord Core. Those steps are in Core's [Shared Locations](https://morelordgaming.com/docs/morelord-core#shared-locations) guide. **Manage Locations** in the Marketplace window opens the same editor. The [Game Master Manual](docs/gm-manual.md#shared-locations) covers Marketplace's rules in full, including the separate **Morelord Location** and **Maximum Normal Rarity** settings that limit a shop's generated stock.

---

## Shop Manager

Shop Manager is a premium Marketplace feature for building reusable scene vendors without duplicating Marketplace item data. Shops use the same configured catalog as the global Buy tab, then apply vendor-specific filters and rules.

A shop can define:

- product types and rarities
- prefab inventories generated from the Shop Compendium when at least 8 listed products match enabled Player's Handbook, Dungeon Master's Guide, SRD 5.1, or SRD 5.2 item compendiums
- unlimited, limited, or hybrid inventory
- randomized stock and restocking rules
- buy and sell price modifiers
- party reputation pricing
- whether buying and/or selling is allowed
- separate shopper and funding actors

Limited-stock shops support shared cart reservations. Restocks and stock-changing purchases advance the shop revision; stale open shops must be refreshed before another purchase can complete. Refreshing also clears the local cart so the player is always working from current stock.

Shop definitions are world data stored in `morelord-marketplace.shops`. Use **Export Shop** and **Import Shop** to move configured shops between worlds. Exported definitions intentionally omit world-specific Actor and token UUIDs.

### Global Marketplace vs. Shops

The global Marketplace remains available as the Standard catalog/lookup experience. GMs can independently disable global buying and global selling while leaving catalog browsing available to players. Shop Manager is premium and provides constrained scene vendors with stock, pricing, reputation, and manual restocking.

### Marketplace pagination and transaction carts

The global Buy catalog is paginated at 50 results per page and uses lightweight compendium indexes whenever indexed pricing is available. Buy and Sell tabs both use carts, allowing quantities and multiple item types to be submitted together. When GM approval is enabled, the whole cart is represented by one approval request and is revalidated before funds or inventory change.

The cart implementation includes compensating rollback for partial inventory failures. Chat-card creation is intentionally non-fatal after a transaction commits, preventing a successful transaction from appearing failed or leaving a cart available for accidental resubmission.

Before publishing the next release, smoke-test these scenarios in Foundry:

- Browse a catalog with multiple pages, change filters, and confirm the page resets and result range remains correct.
- Add Buy items on different pages, adjust quantities, clear the cart, and complete a purchase.
- Add one and all quantities to the Sell cart, remove quantities, clear the cart, and complete a sale.
- As a player, submit multi-item Buy and Sell carts with GM approval enabled; approve and deny each request from a GM client.
- Before approval, change funds, prices, availability, or owned quantities and confirm revalidation rejects the stale cart without partial changes.
- Confirm scene-shop stock reservations, stale-shop refresh behavior, wishlists, and shopper/funding actor selection still work.
- Disable transaction chat cards and confirm completed carts still clear normally.

## Morelord Modules

- Morelord Marketplace
- Morelord Craftworks
- Morelord Character Export
- Morelord Character Manager *(in development)*

---

## Support

Questions, feature requests, and bug reports are welcome.

GitHub Issues:

https://github.com/tmoreland72/morelord-marketplace/issues

---

## License

MIT License

---

Created by **Morelord Gaming**
## Standard release workflow

Production Morelord Foundry modules use the same `release.ps1`. Character Export and Downtime follow these release steps. Project-specific values are stored in `release.config.json`, so improvements to the workflow can be copied between repositories without editing module logic.

Dispatch **Release** from the `main` branch (`.github/workflows/release.yml`) to run that script in GitHub Actions. The workflow uses the repository secrets `RELEASE_PUBLISH_TOKEN` and `FOUNDRY_RELEASE_TOKEN`. A normal run checks out Morelord Core beside this repository, passes each `test/*.test.mjs` file to `node --test`, then calls `release.ps1`. The zip contents stay the `requiredPaths` and existing `optionalPaths` in `release.config.json`. `publish_only` republishes an existing version to the website and then to Foundry, and does not create a commit, tag, or GitHub Release. See `RELEASING.md`.

Before a normal release, create `release-notes/RELEASE-NOTES-x.y.z.md`. The same Markdown file is used for the GitHub Release and parsed into the public Morelord Gaming `/releases` feed. Recognized headings are `Added`, `Features`, `Improvements`, `Changed`, `Fixed`, `Breaking Changes`, and `Security`. Prefix a bullet with `[Premium]` or `[Champion]` when the change is tier-specific; otherwise it is treated as Standard.

`release.ps1` rebuilds the root `CHANGELOG.md` from `release-notes/RELEASE-NOTES-*.md` before it stages the archive, then commits `CHANGELOG.md` with `module.json`. Versions are newest first. The file uses `#` / `##` / `###` headings with a space after each hash and `- ` bullets, and it omits verification sections and `---` rules so in-Foundry viewers such as Big Bad Module Manager can read it. `CHANGELOG.md` is a required release path and ships at the root of the module `.zip`. The per-version notes stay out of the archive.

Set the website publishing token once in your PowerShell environment:

```powershell
$env:RELEASE_PUBLISH_TOKEN = "<release publish token>"
```

Validate packaging and refresh `CHANGELOG.md` without committing, tagging, or publishing:

```powershell
.\release.ps1 -Version x.y.z -ValidateOnly
```

`-ValidateOnly` leaves Git clean when `CHANGELOG.md` is already current. `-DryRun` still runs the full release checks and does not write project files:

```powershell
.\release.ps1 -Version x.y.z -DryRun
```

Publish the normal release:

```powershell
.\release.ps1 -Version x.y.z
```

The normal workflow validates the repository, updates `module.json`, rebuilds `CHANGELOG.md`, builds and verifies the Foundry ZIP, commits and tags the release, pushes it, creates the GitHub Release from the same release-notes file, and publishes the release to `https://morelordgaming.com/releases`. Draft and prerelease builds intentionally skip the public website feed.

If GitHub release creation succeeds but website publication fails, retry only the idempotent website step:

```powershell
.\release.ps1 -Version x.y.z -WebsiteOnly
```

If the GitHub Release exists but Foundry publication fails, retry only the Foundry step. `module.json` must already equal that version, and the `v` tag must already exist on origin. Set `FOUNDRY_RELEASE_TOKEN` in the environment or pass `-FoundryToken`:

```powershell
.\release.ps1 -Version x.y.z -FoundryOnly
```

`-FoundryOnly` does not change the manifest, tag, or GitHub Release. Pass `-WebsiteOnly` or `-FoundryOnly`, not both.

Use `-SkipWebsitePublish` only when intentionally creating a normal GitHub/Foundry release that should not appear on the Morelord website.


### Limited-stock quantities

Random inventory rarity settings control how many distinct products are selected during creation or restocking; a smaller eligible pool yields fewer. Set a rarity to zero to select none. Stock quantity is randomized separately from these selection counts. Legacy repeat-selection settings are ignored without changing existing inventory.

### Release documentation check

Production releases require the `docs` directory in the archive. Before releasing, update the manuals and set `docs/README.md` frontmatter to the target version; the shared release script rejects a missing or mismatched documentation landing page. Review all manuals as part of each code change, including behavior and compatibility requirements.


Shopping As and Paying From use Core’s shared character eligibility: player-owned characters and character members of the primary party. Existing actor permissions, currency checks, and Group inventory choices still apply.


Marketplace Settings uses Core’s standard page footer so Save stays visible below the scrolling settings.


Settings use Morelord Core’s shared headers, sections, content cards, settings rows, and footer. Descriptions remain beside checkboxes at narrow widths.


The Morelord Account section above Trading shows account connection, membership, and GM approval access, with Connect/Manage Account and Refresh controls.

### Temporary global rates and shop defaults

The GM can enable **Temporarily ignore buy and sell rates (both ×1)** in the global Marketplace. Everyone then buys and sells there at list price until the GM switches it off. Configured rates and shop prices are preserved. Rate changes refresh open windows in the background and clear global carts so totals can be reviewed again, without bringing those windows to the front. This is a world toggle, so it remains active across reloads until disabled.

New template and prefab shops copy the buy and sell rates from Marketplace settings; the GM can edit each shop’s values. Existing shops retain their saved rates. Shop Manager uses Core’s standard header and keeps **Restock Now**; the Restocking editor section is removed without erasing saved restock metadata. Prefab names are deduplicated in the picker, preserving old IDs and saved shops. Configure Sources applies to copied SRD items as well as their containing packs.

## Release dependency

This release requires Morelord Core 0.9.2 or newer. Prices and purses use Core's currency API, and completed purchase, sale, and transfer chat cards use Core's item card. Marketplace and Shop Manager open from Morelord Tools. Optional integrations remain optional.

## Manually configured shop items

**Player can sell** enables selling to the vendor. Under **Items the shop will buy**, use **Add Item** to search enabled Item compendiums. Once this list contains an item, it is exclusive: the Sell tab shows only matching owned items, and checkout checks the current list again. Removing the last entry restores the shop's normal Item Options filtering. This list is independent of inventory offered for sale.

Items match their compendium origin (including renamed copies). Items without a recorded origin match by name and item type; copies from a different compendium origin require their own entry. Usual supported-type, positive-price, unsellable-flag, and reputation restrictions still apply.

**Only sell manually added items** is off by default. Enable it to offer only manually added inventory in any inventory mode. **Restock Now** restores those listings to their configured quantities and never selects additional products. Adding a listing or adjusting its quantity sets that restock quantity; purchases reduce remaining stock without changing the target. Sold-out manual listings remain visible to the GM. Existing manual listings without a saved target use their remaining quantity, or one if sold out, on their first manual-only restock.

Turning off **Generate limited stock randomly** only stops random stock generation. It does not remove existing generated stock or restrict Unlimited/Hybrid catalogs to manually added items, and it does not replenish manual stock.

**Common** includes both mundane items (no rarity) and common magic items. It is not a mundane-only filter. Enable **Exclude magical items** under Products to reject the D&D5e Magical (`mgc`) property regardless of rarity. This also filters manually added and prefab listings, restock candidates, and checkout. The option defaults to off and does not alter the purchase list or player-selling rules. It depends on items having their Magical property correctly set.

The purchase list and Current Inventory use the same Core section headings, count badges, Add Item actions, and item rows. Both show item artwork, a document link, available source details, and removal controls; inventory also has stock quantity controls.

### Unpriced items

Items with no positive source price use their known rarity's standard base value: Common 100 gp, Uncommon 400 gp, Rare 4,000 gp, Very Rare 40,000 gp, and Legendary 200,000 gp ([2024 SRD rarity table](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.pdf)). Marketplace uses the full rarity value as its fallback, including consumables. Blank or mundane rarity uses Common (100 gp), including Grenade, Fragmentation. Explicit positive source prices and GM custom prices take priority. Artifacts and unknown rarities require an explicit price. Global/shop rates then apply consistently to browsing, purchases, approvals, and sales. Source and purchase restrictions still apply; source documents are not modified.

Regression: in Dev1, import `rarityPricingCheck` and `fragmentationGrenadeCheck` from `modules/morelord-marketplace/scripts/testing/rarity-pricing.mjs` and pass it to Core's `runInGameTests({ checks: [rarityPricingCheck, fragmentationGrenadeCheck] })`. It checks actual configured-source index entries against the catalog and full-document transaction pricing without buying or changing world data.

Catalogs and purchase validation accept only supported physical item types (weapons, equipment, consumables, tools, loot, and containers); price fallback does not turn spells or character features into products.

## Transfer inventory items

Open **Transfer** in Marketplace. **Shopping As** selects the inventory to send from. Use the coin icon to add one item or the sack icon to add its stack to the **Shopping Cart**. Choose another player character or Group as **Recipient**, adjust quantities with minus/plus (zero removes a line), then click **Transfer Items**.

A connected, non-ignored GM is required to apply the transfer automatically, including recipients whose inventories you cannot edit. Transfers need no buy/sell approval, move no currency, and always post a Marketplace transaction chat card. Player-owned characters and primary-party characters use Core's shared eligibility; Group actors are also available, except shop actors and the sender. Physical inventory items can be sent even if unpriced or marked unsellable. Containers travel with all their contents, including nested containers, and preserve their organization. Items transferred individually arrive outside their former container. Received items are unequipped and unattuned. Source quantities are checked again when submitting, and failed item changes are rolled back.

Marketplace tabs use Core’s tab strip in Sell → Transfer → Buy → Wishlist order. All three carts use 30% of the desktop layout and stack below inventory in narrow windows. Buy’s Filters column collapses with Core’s saved disclosure state; Source names have fixed-width ellipsis and full-name tooltips. Recipient uses Core’s inline actor portrait selector, and Transfer cart quantities share Shop Manager’s Core minus/quantity/plus controls.

Per-version release notes live in `release-notes/` and are excluded from the module package. The packaged `CHANGELOG.md` is the cumulative history that Foundry changelog viewers and GitHub users read from the module root. Foundry also links to the GitHub Releases page through the manifest `changelog` URL. Use the module-local `/tmp/` directory for working files; it is ignored by Git and excluded from release packages.

## Craft material wishes

The integration with Craftworks adds purchasable shortages from a character's **Craft Plan** to their **Wishlist** automatically. **Craft: N missing** shows the current shortage after counting that character and member-party inventory and materials already set aside. A generated entry clears when its shortage is filled or the recipe leaves the plan. A manually saved wish remains independently. Generated-only entries have a disabled Remove button explaining that the material must be acquired or its recipe removed from Craft; there is no additional setting or configuration.

These entries use the existing wishlist preference during random shop restocks: eligible products receive 25% extra selection weight, with no guaranteed slot and no change to stock quantities or rarity limits. Shop restrictions and D&D 5e Configure Sources remain authoritative. Craftworks is optional; without it, manual wishlists behave as before. See [Craft Plan and Acquisition](https://morelordgaming.com/docs/morelord-craftworks/craft-plan).

The Buy, Sell, and Wishlist item actions and quantity controls use the same standard Core icon-button treatment as Transfer. Their actions and disabled explanations remain the same.

## Catalog corrections and price variance (next update)

GM Buy-tab item overrides set exact-UUID prices, rarity, and availability without editing source packs. Catalog Review surfaces incomplete records, blocks unresolved templates/variants, and exports/imports validated corrections with a reviewed merge. Optional world-scoped rarity dice prices remain stable between restocks; manual prices win. See website documentation source `docs/gm-manual.md` and repeatable Dev1 regression `scripts/testing/catalog-overrides.mjs`.

Dev1 follow-up passed nine shared-runner checks on Foundry 14.371 / D&D5e 6.1.2. Source item classifications, native previews and transactions, restock quotes, override save/export/import, and dark/light normal/narrow layouts are verified. No world was switched and no release/deployment workflow was run.


### Compact carts and location refresh

Core supplies a 240px maximum cart column for Buy, Sell, and Transfer, stacking it below listings at narrow widths. Item links retain their natural clickable width; their surrounding item-cell space expands while variants stay right aligned. Open Marketplace windows refresh their shared location, catalog, limits, and trade buttons on scene view, Locations edits, and Downtime Session changes. Buy pagination resets to page 1. An explicit active Session Location continues to take priority over the viewed scene; no Session Location falls back to that scene.

Buy sorts the displayed item names globally after grouping variants, including after variant selection. Available-Marketplace callouts use Core's info tone with a bold italic rarity limit; missing-Marketplace callouts remain warnings.
