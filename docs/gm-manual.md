---
title: Morelord Marketplace Game Master Manual
description: Install, configure, and operate Morelord Marketplace, including premium approvals and scene shops.
slug: morelord-marketplace/gm
product: morelord-marketplace
audience: game-master
version: 0.13.1
foundry: 14
---

# Morelord Marketplace Game Master Manual

This guide covers Morelord Marketplace 0.12.3, Foundry VTT v14, dnd5e, and Morelord Core 0.9.2 or later. Open Marketplace and Shop Manager from **Token Controls**. The global tabs run **Sell → Transfer → Buy → Wishlist**. Sell eligible inventory items at rates set by the GM; wishlists save desired items without reserving stock.

## Inventory transfers

The **Transfer** tab lets players move physical inventory quantities or whole stacks to another eligible character or Group, including inventories they cannot edit. An active, non-ignored GM client must be connected to apply transfers automatically through Core. Transfers require no approval or premium access, do not change currency, and post a transaction chat card. Containers include all their contents and nested containers, with containment preserved at the recipient. The player selects **Sender**, adds one item or a whole stack to the cart, adjusts quantities, selects **Recipient**, and chooses **Transfer Items**. A character source requires ownership; a Group source requires only membership through the player's assigned or owned character. Recipient edit permission is not required. Transfer the whole container stack to include its contents. Overlapping individual and container selections move each item only once. Individual contents can be sent separately. If inventory rollback is incomplete, review both actors before retrying.

Morelord Marketplace gives a Foundry VTT world a global catalog for buying and selling dnd5e items. With Tools Premium or Tools Champion access, it also provides GM transaction approvals and Shop Manager for configurable scene vendors.

This manual applies to Morelord Marketplace 0.12.3, Foundry VTT v14, and the dnd5e system.

## Contents

- [Inventory transfers](#inventory-transfers)
- [Feature access](#feature-access)
- [Install and activate](#install-and-activate)
- [Configure the global Marketplace](#configure-the-global-marketplace)
- [Shared Locations](#shared-locations)
- [Open and test the Marketplace](#open-and-test-the-marketplace)
- [Manage GM approvals](#manage-gm-approvals)
- [Set up premium access](#set-up-premium-access)
- [Create and configure shops](#create-and-configure-shops)
- [Place and operate scene shops](#place-and-operate-scene-shops)
- [Manage stock and restocking](#manage-stock-and-restocking)
- [Import, export, and delete shops](#import-export-and-delete-shops)
- [Troubleshooting](#troubleshooting)

## Feature access

| Feature | Standard | Tools Premium / Champion |
| --- | :---: | :---: |
| Browse the global catalog | Yes | Yes |
| Buy and sell in the global Marketplace | Yes | Yes |
| Transfer inventory items with a connected GM | Yes | Yes |
| Save shopper wishlists | Yes | Yes |
| Configure allowed item compendiums | Yes | Yes |
| Configure the default buy and sell rates | Yes | Yes |
| Post transaction cards to chat | Yes | Yes |
| Require GM approval for global purchases and sales | No | Yes |
| Create and manage scene shops | No | Yes |
| Import, export, place, and restock shops | No | Yes |

The global Marketplace remains usable if premium access expires. Saved premium settings and shop data are retained, but premium controls remain locked until access returns.

## Install and activate

### Requirements

- Foundry Virtual Tabletop v14
- The dnd5e game system
- Morelord Core 0.9.2 or later
- Morelord Marketplace v0.12.3

### Install with the manifest

1. On Foundry's Setup screen, open **Add-on Modules**.
2. Select **Install Module**.
3. Paste this manifest URL into **Manifest URL**:

   `https://raw.githubusercontent.com/tmoreland72/morelord-marketplace/main/module.json`

4. Install the module.
5. Open the intended world and choose **Manage Modules**.
6. Enable **Morelord Core** and **Morelord Marketplace**.
7. Save module settings and reload when Foundry requests it.

## Configure the global Marketplace

Open **Game Settings → Configure Settings → Module Settings → Morelord Marketplace → Configure Marketplace**.

![Morelord Marketplace world settings in Foundry VTT](assets/marketplace-configuration.png)

*The Marketplace world settings control global trading, approval requirements, transaction cards, and access to compendium configuration.*

### World settings

| Setting | Default | Effect |
| --- | --- | --- |
| **Default Buy Rate** | `1` | Multiplier of list price for global purchases, at least `1`. Enter `1.5` for 150%. Applies to catalog prices, checkout, and approvals; shops retain their own pricing. |
| **Default Sell Rate** | `1` | Fraction of an item's list price paid for global sales, from `0` to `1`. Enter `0.5` for 50% or `1` for 100%. Shops can override this value. |
| **Enable Global Marketplace Selling** | On | Enables selling in the global Marketplace. It does not affect shop-specific selling. |
| **Enable Global Marketplace Buying** | On | Enables direct global purchases. If off, players can still browse the catalog as a reference. It does not affect shop-specific buying. |
| **Enable Locations** | Off | When on, buying and selling require the shopper's current place to have a Marketplace capability. [Shared Locations](#shared-locations) explains the current place, the rarity limit, Buy, Sell, and shop stock. Off leaves buying and selling unchanged. |
| **Require GM Approval for Sales** | Off | Holds player-initiated global sales for a GM decision. Premium or Champion access is required. |
| **Require GM Approval for Purchases** | Off | Holds player-initiated global purchases for a GM decision. Premium or Champion access is required. |
| **Post Transaction Cards** | On | Posts pending and completed Marketplace transactions to chat. |

GM-initiated global transactions do not wait for approval. Shop cart purchases are processed through the shop checkout workflow rather than the global approval settings.

The settings page is GM-only. Number inputs accept steps of `0.05`; buying requires at least `1`, while selling accepts `0` through `1`. **Save Changes** persists the world settings and closes the window only after the save succeeds. A failed save leaves the window open for retry. Closing without saving discards unsaved edits. Changes apply to subsequent global transactions, not individual shops' stored rates.

Changing **Configure Sources** or the buy and sell rates refreshes open Marketplace windows in the background, so the window where the change was made stays in front. **Enable Locations** is covered in [Shared Locations](#shared-locations).

| Account control or value | Explanation |
| --- | --- |
| **Morelord Account / Connected with** | Shows whether Core has an account connection and its current membership tier. |
| **GM Approval Workflow** | Shows whether the connected account grants Premium/Champion access to approvals. |
| **Access last checked** | Time Core last validated account access. |
| **Connect Account / Manage Account** | Opens Core's shared account connection and management window. |
| **Refresh** | Revalidates connected account access; does not change trading settings. |

### Choose catalog sources

Marketplace uses the D&D5e system's **Configure Sources** selection. Enable or disable compendiums there; Marketplace does not maintain a separate source list. Catalog browsing, shop search, prefab matching, checkout, GM approval, and compendium item links all use that selection. A compendium that is turned off is not listed, purchased, previewed, or used as a fallback. Shop product filters only narrow this set.

## Shared Locations

Marketplace can require a Marketplace capability at the shopper's current place before anyone buys or sells. Places, scenes, and capabilities are shared records in Morelord Core. Create a place, add a capability with type **Marketplace**, choose its tier, and associate the scenes that use that place by following [Shared Locations](https://morelordgaming.com/docs/morelord-core#shared-locations) in the Morelord Core Game Master guide. In the Marketplace window, **Manage Locations** opens the same editor.

### Enable Locations

**Enable Locations** is a GM-only world setting in **Configure Marketplace**. It is off by default. While it is off, the current place has no effect on buying or selling.

While it is on, Marketplace uses the place Morelord Core reports for that shopper:

- An active Downtime session with a chosen location uses that location, even when the shopper is viewing a different scene.
- A session set to No Location uses the location linked to the scene that shopper is viewing. Phandalin stays the current place when the open scene is associated with Phandalin.
- **On the Road** is used only when that session has no location and the viewed scene has no linked location. On the Road has no Marketplace capability, so buying and selling are blocked. The notice is titled **No Marketplace here** and reads "On the Road has no Marketplace, so nothing can be bought or sold here."
- With no active Downtime session, Marketplace uses the location linked to the scene that shopper is viewing. A scene with no linked location has no Marketplace. The notice then reads "The current location has no Marketplace, so nothing can be bought or sold here."

A cart, shop checkout, or GM approval runs this check again for the shopper's place. **Transfer** ignores the current place. The location notice appears on Buy, Sell, and Wishlist, and stays off the Transfer tab.

Only a **Marketplace** capability allows trade. When a place lists more than one, the highest tier is the limit. Tiers are Common, Uncommon, Rare, Very Rare, and Legendary. A tier allows that rarity and every lower rarity. Mundane gear with no rarity counts as Common for location limits. Incomplete magic items require catalog review rather than being offered as Common. Artifact is above Legendary, so it stays outside every Marketplace tier. A place with no Marketplace capability blocks buying and selling. The notice is titled **No Marketplace here**, and the message names the place. For example: "Emberwood has no Marketplace, so nothing can be bought or sold here."

If Core's location records cannot be read, the notice is titled **Locations unavailable** and reads "Morelord Locations is unavailable. Update and enable Morelord Core, or turn off Enable Locations."

### Global Buy and Sell

When the place has a Marketplace, the notice is titled **Location Marketplace**. It names the place and tier, for example "Emberwood's Marketplace trades Common items and lower."

**Buy** lists items of that tier or lower. Higher rarities are left out of the catalog. The item count, the rarity filter counts, and the pages all use that shorter list.

**Sell** still lists every owned item that can otherwise be sold, including items above the tier. **Add one to sell cart** and **Add all to sell cart** are disabled for those items. Hovering either button shows a tooltip titled **Over this location's rarity limit**, with a short line such as "Emberwood trades Common items and lower." **Sell Cart** stays unavailable while the cart contains an item above the limit, and its tooltip uses that same reason. **Purchase**, **Sell Cart**, quantity steppers, and **Wishlist** Buy use the same kind of tooltip whenever they are disabled: a bold title and one short line, for example **Cart empty**, **Not enough gold**, or **No Marketplace** ("This location has no Marketplace capability.").

**Wishlist** keeps saved items. An item above the tier shows the status **Above location limit** and cannot be added to the Buy cart. A place with no Marketplace shows the status **No Marketplace**.

### Scene shops

A scene shop uses the shopper's current place, the same place as the global Marketplace. With no Marketplace capability there, the shop's Buy list is empty, its sell buttons are disabled, and the notice is titled **No Marketplace here**.

When the place has a Marketplace, the shop's own stock and purchase rules decide which items it trades. The location tier leaves that stock in place. While the shopper's current place has a Common Marketplace, a shop can still sell a Rare item that is in its stock, and it can still buy an item its purchase rules accept. The notice is titled **Shop stock overrides this location**. It names the shop, the place, and the tier, for example "Curios follows its own stock and purchase rules. Emberwood's Common Marketplace does not remove items this shop trades." An item the shop's own rules refuse is still refused, for example "Curios does not trade this item."

The shop's **Morelord Location** and **Maximum Normal Rarity** are a separate stock-generation limit. **Inherit from Location** uses the Marketplace capability of the location assigned to that shop. When that location lists more than one Marketplace capability, the highest tier is the limit, the same rule buying and selling use. An explicit shop tier overrides the assigned location. Items added by hand may be rarer than that limit; the **Manual** badge marks them. That assigned location is the one used when generating stock. **Enable Locations** uses the shopper's current place instead.

## Open and test the Marketplace

The player guide's **Marketplace field and action reference** covers all shared shopper, payer, transfer, filter, table, wishlist, and cart controls. Additional GM controls:

| Control | Explanation |
| --- | --- |
| **Manage Shops** | Opens the premium Shop Manager. |
| **Documentation** | Opens the appropriate Marketplace guide. |
| **Temporarily ignore buy and sell rates** | Uses list prices for global purchases and sales until cleared. Does not alter stored default rates or shop prices. |
| **Approve / Deny** on a pending transaction card | Resolves the player's pending request after current permissions, item availability, and prices are checked. Approval applies inventory/currency changes once; denial leaves them unchanged. |

![The global Morelord Marketplace open for a selected character](assets/global-marketplace-overview.png)

*The global Marketplace shows the active character, available coin, Sell, Transfer, Buy, and Wishlist tabs, and—when available—the GM-only Manage Shops control. The screenshot predates the Transfer tab.*

1. Open a scene and select **Token Controls**.
2. Select the **Morelord Marketplace** store icon.
3. Select a character token or assign a user character before testing a transaction.
4. Open **Buy** and confirm that items from the enabled compendiums load.
5. Open **Sell** and confirm that priced, sellable inventory appears.

The Buy sidebar separates weapon class (Martial or Simple) from weapon range (Melee or Ranged), exposes weapon mastery filters when weapons are in scope, and preserves its scroll position after filter changes. Sell inventory is always alphabetical in global and shop views.

For the global Marketplace, the selected token's actor is used when the user owns it. Otherwise, Marketplace uses the character assigned to that user. GMs may operate an eligible selected actor directly.

## Manage GM approvals

Approvals apply only to player-initiated transactions in the unrestricted global Marketplace.

![Pending Marketplace purchase cards with Approve and Deny controls](assets/gm-approval-card.png)

*A pending approval card identifies the requester, item, total, and current status before the GM approves or denies the transaction.*

### Enable approvals

1. Confirm that premium access is active.
2. Open the Morelord Marketplace module settings.
3. Enable **Require GM Approval for Purchases**, **Require GM Approval for Sales**, or both.
4. Keep **Post Transaction Cards** enabled so the approval controls appear in chat.

### Resolve a request

1. A player starts a purchase or sale.
2. Marketplace posts a pending transaction card to chat.
3. A GM selects **Approve** or **Deny**.
4. Marketplace validates the transaction again before completing it.
5. The chat card changes to **Approved**, **Denied**, or **Unable to Complete**.

Item names on Marketplace transaction and approval cards are Foundry document links when an item UUID is available. Sale cards prefer the item's original compendium source so links can remain valid after the final owned copy is sold.

Revalidation protects against changed currency, inventory, item prices, disabled settings, unavailable compendiums, and other world changes made while a request was pending.

## Set up premium access

Premium access is managed through Morelord Core.

1. Open **Configure Marketplace**.
2. In the premium-access panel, select **Connect Account** or **Manage Account**.
3. Complete the Morelord Gaming account connection through Morelord Core.
4. Return to Marketplace settings and select **Refresh Access** if necessary.

The panel reports the current tier and the most recent access check. Marketplace can continue using cached access during a temporary website outage. Disconnecting an account or losing entitlement locks the premium controls without deleting existing shop data.

## Create and configure shops

Shop Manager requires Tools Premium or Tools Champion access.

![Shop Manager with the vendor library, store templates, and selected-shop editor](assets/shop-manager-overview.png)

*Shop Manager combines existing vendors, quick-start templates, import controls, and detailed identity, pricing, product, inventory, and restocking settings.*

### Open Shop Manager

As a GM, use either method:

- Select **Manage Marketplace Shops** in **Token Controls**.
- Open Marketplace and select **Manage Shops**.

### Create from a store template

1. Click **New Shop** beside **Import Shop**.
2. In the popup, choose a Store Template and adjust its settings.
3. Click **Save New Shop** to create it and perform the initial restock.
4. The popup closes and the saved shop appears under **Existing Stores**. Closing without saving discards the draft.

Templates provide starting product categories, rarities, and price multipliers. They do not prevent later customization.

### Create from a prefab store

Prefab stores use curated definitions from the Shop Compendium.

1. Enable relevant Player's Handbook, Dungeon Master's Guide, SRD 5.1, or SRD 5.2 Item compendiums.
2. Open Shop Manager.
3. Click **New Shop**, choose a prefab under **Prefab Stores**, adjust its settings, and click **Save New Shop**.

A prefab appears only when at least eight of its listed products match supported, enabled compendiums. Prefab shops use their matched product list as unlimited inventory.

### Identity and access

| Control | Effect |
| --- | --- |
| **Name** | Sets the shop, generated actor, prototype token, and placed-token name. |
| **Token Image** | Sets the generated actor and token artwork. Use the folder button to browse Foundry files. |
| **Players can buy** | Enables the shop's Buy workflow independently of global buying. |
| **Player can sell** | Enables selling to this shop independently of global selling. |

### Pricing and reputation

The final purchase price is the item price multiplied by the shop's **Buy Multiplier**, then by the reputation modifier. The final sale price uses the shop's **Base Sell Rate**, then the reputation modifier.

| Reputation | Purchase-price multiplier | Sale-payout multiplier |
| --- | ---: | ---: |
| Hostile | No trade | No trade |
| Unfriendly | 1.25 | 0.70 |
| Neutral | 1.00 | 1.00 |
| Friendly | 0.90 | 1.20 |
| Honored | 0.80 | 1.40 |

Example: a shop with a `1.10` Buy Multiplier and Friendly reputation sells a 100 gp item for 99 gp: `100 × 1.10 × 0.90`.

### Product filters

Choose any combination of:

- Weapons
- Armor
- Other Equipment
- Potions
- Spell Scrolls
- Other Consumables
- Artisan Tools
- Other Tools
- Loot
- Containers

Then select permitted rarities: Common, Uncommon, Rare, Very Rare, Legendary, or Artifact. Product and rarity settings affect the shop's catalog and random stock. Item Options control accepted player sales unless a specific purchase list is configured.

### Stock Plan

| Mode | Behavior |
| --- | --- |
| **Manually added items only** | Restock restores configured manual quantities without random additions. |
| **Unlimited catalog** | Eligible catalog products are unlimited; remaining manual stock is preserved. |
| **Random stock** | Restock selects limited products by rarity, replaces generated stock, and preserves remaining manual stock. |
| **Unlimited common + random rarer stock** | Common products are unlimited; restock randomizes uncommon and rarer stock and preserves manual stock. |

Existing shops with generation disabled show **Keep existing stock (previous setup)**; restocking leaves quantities unchanged. Legacy top-up shops retain generated listings not selected this time. Existing stored settings and stock targets are preserved. Shop Manager contains no helper paragraphs; this guide explains the fields and plans.

## Place and operate scene shops

### Shop Manager field reference

These fields are the same in the saved-shop editor and the New Shop popup. Explanations live here instead of beneath the controls.

| Field | Explanation |
| --- | --- |
| **Name** | Shop name used by its actor and tokens. |
| **Token Image** | Image path for the shop actor and token. The folder button opens Foundry's file browser. |
| **Players can buy** | Allows purchases from this shop. |
| **Player can sell** | Allows player inventory sales to this shop. |
| **Party Reputation** | Adjusts purchase prices and sale payouts using the reputation table above. Hostile disables trading. |
| **Buy Multiplier** | Multiplies the item's list price before the reputation adjustment. New shops initially use the global purchase multiplier. |
| **Base Sell Rate** | Fraction of list price paid for player sales before reputation adjustment. New shops initially use the global sale rate. |
| **Morelord Location** | Optional association with Core's shared Location registry. The Location's Marketplace capability supplies the rarity limit when inherited; assigning a Location does not place a token. |
| **Maximum Normal Rarity** | Limits generated catalog items and random restocks to the chosen rarity or lower. An explicit shop tier overrides its Location. Inherit from Location uses that Location's Marketplace capability, and the highest Marketplace tier when the Location has more than one. Without either limit, Products rarity selections apply. Manual additions may exceed the capability limit; prefab stores retain their matched product lists. |
| **Stock Plan** | Controls unlimited, manual, or random inventory and what Restock Now does. Every option is explained in the Stock Plan table above, including the legacy Keep existing stock option. |
| **Common** | Number of distinct Common products selected for random stock. Hidden and unused when common products are unlimited. |
| **Uncommon** | Number of distinct Uncommon products selected for random stock. |
| **Rare** | Number of distinct Rare products selected for random stock. |
| **Very Rare** | Number of distinct Very Rare products selected for random stock. |
| **Legendary** | Number of distinct Legendary products selected for random stock. |
| **Exclude magical items** | Excludes products with the Magical property from shop inventory and restocking, including manual and prefab products. Does not restrict player sales to the shop. |
| **Exclusively magical items** | Requires the Magical property for inventory and restocks, including manual and prefab products. Mutually exclusive with Exclude magical items; does not restrict player sales. |
| **Item Options** | Selects permitted product categories: Weapons, Armor, Other Equipment, Potions, Spell Scrolls, Other Consumables, Artisan Tools, Other Tools, Loot, and Containers. Filters normal stock and accepted player sales unless a specific purchase list is configured. |
| **Rarities** | Common, Uncommon, Rare, Very Rare, Legendary, and Artifact filters narrow normal stock alongside the capability limit. |
| **Items the shop will buy** | Explicit accepted-product list. A nonempty list restricts player sales to matching items; an empty list uses Item Options. Player can sell must also be enabled. Independent of inventory sold by the shop. |
| **Current Inventory quantities** | Plus and minus change finite stock. For manual items, changes also set the quantity restored by the manual-only plan. Purchases reduce remaining stock without changing that target. Unlimited listings have no quantity controls. |

Random counts are nonnegative; zero selects no products at that rarity. Selection always chooses distinct products and stops when the eligible pool is exhausted. Product filters, magical policy, capability, and removed-item exclusions determine eligibility. Unit quantities are randomized separately using the table in Random inventory.

| Action or displayed value | Explanation |
| --- | --- |
| **Documentation** | Opens this guide. |
| **New Shop** | Opens an unsaved draft with the full settings, Store Templates, and Prefab Stores. Closing without saving creates no store. |
| **Store Templates** | Initializes the draft with a chosen shop type's defaults. Changing the template replaces the unsaved draft. |
| **Prefab Stores** | Initializes a draft from a curated matched product list. A prefab appears only with at least eight matches in enabled supported PHB, DMG, SRD 5.1, or SRD 5.2 compendiums. |
| **Existing Stores** | Selects a saved shop for editing; the count shows saved shops in this world. |
| **Save / Save New Shop** | Saves settings. Saving a draft adds it to Existing Stores and closes the popup; initial inventory is generated according to the plan. |
| **Place on Scene** | Creates the linked vendor token on the current scene. Available after the shop is saved. |
| **Restock Now** | Saves current visible settings, then applies the selected plan. Removed products remain excluded. Manual stock is replenished only by the manual-only plan. |
| **Add Item** | Opens Core's searchable item-picker popup for the purchase list or inventory. Requires a saved shop; inventory additions must satisfy the magical policy. |
| **Item name / artwork / source details** | Identifies a listing; the name opens its source item. Source, rarity, and type describe the matched catalog product. |
| **Manual badge** | Marks GM-managed inventory. Capability limits may be exceeded; applicable magical policy is still enforced. |
| **Unlimited badge** | This product has no finite stock limit. |
| **List count badges** | Number of configured purchase products or currently displayed inventory listings. |
| **Remove item** | Removes a purchase-list restriction or excludes an inventory listing from future restocks. |
| **Import Shop** | Imports a portable definition into this world. See the import steps below. |
| **Export Shop** | Downloads the selected portable definition without world actor/token references. |
| **Delete Shop** | Deletes the definition, generated shop actor, and associated tokens after confirmation. Export first to retain a copy. |

Examples: an Uncommon capability permits Common and Uncommon normal products, but excludes Rare and higher; a manually added Rare item is the capability exception. A Common product count of three selects up to three distinct eligible products, each receiving 1–6 units. Repeating Restock Now rerolls those products in the Random stock plan; it restores configured manual quantities in the manual-only plan.

1. Select a shop in Shop Manager.
2. Select **Save** after making configuration changes.
3. Open the scene where the vendor should appear.
4. Select **Place on Scene**.
5. Move the new token from the center of the scene to its intended location.

Marketplace creates a linked shop actor with Observer access for players. A player opens the shop by double-clicking its token. Users who can open the token's HUD—normally a GM—also receive a Marketplace cart control there.

![A selected scene-shop token with the Marketplace cart control in its Token HUD](assets/scene-shop-token.png)

*The Marketplace cart button appears in the Token HUD for GMs and other users allowed to open that HUD. Players normally open the same vendor by double-clicking its token.*

Opening the generated shop actor also redirects to the Marketplace shop interface instead of showing an NPC sheet.

Within a shop, **Shopping As** controls which character or Group receives purchased items. **Paying From** controls which character or Group supplies the coins. Character inventories require Owner permission. A Group requires only membership through the player's assigned or owned character; no Group Owner grant is needed. A connected GM applies restricted Group mutations after validating membership. Group actors are listed first as eligible funding sources.

![A scene shop showing reputation, shopper, funding actor, funds, stock, and cart](assets/shop-shopping-context.png)

*A vendor keeps the receiving character and payment source explicit while showing current reputation, funds, stock, and cart state.*

## Manage stock and restocking

![Shop Manager product, inventory, random-stock, and restocking controls](assets/shop-manager-products-stock.png)

*Older screenshots show the previous inventory controls. The current editor uses Stock Plan and distinct product counts, without repeat-selection or separate Restocking controls.*

### Random inventory

Choose a random Stock Plan, then set **Different products per rarity**. Counts select distinct products up to the eligible pool size, rather than units. Common counts are unused with unlimited common stock. Each selected listing receives a random quantity:

| Rarity | Units per selected listing |
| --- | ---: |
| Common | 1–6 |
| Uncommon | 1–4 |
| Rare | 1–2 |
| Very Rare | 1 |
| Legendary | 1 |

Selections always choose distinct products. If fewer eligible products exist than the configured count, all available products are selected once. Legacy repeat-selection settings are ignored; existing inventory remains intact.

### Manual restocking

Select **Restock Now** to save the visible settings and apply the Stock Plan. New random shops replace generated stock; existing replacement/top-up metadata remains intact. Manual stock is preserved except in the manual-only plan, which restores configured quantities. Restocking advances the revision, so older open shops must be refreshed before purchase.

### Carts, reservations, and stale shops

![A scene shop warning that its configuration or stock changed after opening](assets/shop-stale-warning.png)

*A stale shop disables the old transaction state and directs the shopper to Refresh, which reloads current data and clears the cart.*

Adding a limited item to a cart temporarily reserves it for that user's active shop session. Other shoppers see the reduced unreserved availability. Closing the shop or clearing the cart releases its reservations.

Stock changes and saved configuration changes advance the shop revision. If a shop changes while someone is browsing, Marketplace displays a stale-shop warning. The shopper must select **Refresh**, which clears the cart and reloads current prices and stock.

Checkout validates actor access, funds, enabled compendiums, current prices, product filters, stock, reservations, and shop revision. A failed checkout reports an error and is designed not to keep partial changes.

## Import, export, and delete shops

### Export

1. Select the shop in Shop Manager.
2. Select **Export Shop**.
3. Store the downloaded `morelord-marketplace-shop-*.json` file safely.

Exports contain the portable shop definition but omit the world-specific actor and token UUIDs.

### Import

1. Select **Import Shop**.
2. Choose a Marketplace shop JSON file.
3. Review the imported shop and select **Save** if you make changes.
4. Use **Place on Scene** to create its actor and token in the destination world.

An imported shop receives a new internal ID, a new revision, and no pre-existing actor or scene-token links.

### Delete

1. Select the shop.
2. Select **Delete Shop**.
3. Confirm the warning.

Deleting a shop removes its shop definition, generated shop actor, and associated scene tokens. Export first if you may need the configuration later.

## Troubleshooting

### No items appear in Buy

- Open **D&D5e → Configure Sources** and enable at least one Item compendium.
- Confirm the source compendium is available and not turned off there.
- Clear active filters in the Buy sidebar.
- For a shop, confirm its product options and rarities match the intended items.
- For limited or hybrid inventory, select **Restock Now**.

### A prefab store does not appear

- Enable supported PHB, DMG, SRD 5.1, or SRD 5.2 Item compendiums.
- Confirm at least eight items from the prefab definition can be matched.
- Reopen Shop Manager after changing compendium selection.

### Premium controls are locked

- Confirm Morelord Core is enabled.
- Use **Connect Account** or **Manage Account** in Configure Marketplace.
- Select **Refresh Access**.
- Confirm the connected account includes Tools Premium or Tools Champion access.

### A player cannot transact

- Assign the user a character or grant Owner permission to an eligible character.
- For shops, verify both **Shopping As** and **Paying From** have eligible actors.
- Confirm the funding actor has a dnd5e currency record and enough coin.
- Confirm global or shop-specific buying/selling is enabled.
- If **Enable Locations** is on, confirm the shopper's current place has a Marketplace capability. Global Buy and Sell then follow that tier. A shop still trades the items in its own stock, and it is blocked where the current place has no Marketplace. See [Shared Locations](#shared-locations).
- Check reputation; Hostile parties cannot trade.

### A shop says it changed

Another checkout, restock, or shop edit advanced the shop revision. Select **Refresh** and rebuild the cart from current stock.

### A sale item is missing

Marketplace lists supported sellable item types with a positive price. Items flagged as unsellable, priced at zero, or outside the shop's product filters are omitted.

## Support

Report reproducible problems at [Morelord Marketplace Issues](https://github.com/tmoreland72/morelord-marketplace/issues). Include the Marketplace version, Foundry version, dnd5e version, relevant console error, and steps to reproduce the problem.

## Current catalog and shop controls

Global Buy and Sell both use carts. Adding items only prepares a transaction; Purchase or Sell Cart submits it. When global GM approval is enabled, the complete cart is one request and current prices, funds, availability, and quantities are revalidated before commitment. Buy results are paginated at 50 items per page while filters cover the entire catalog. When Buy lists a purchasable container, items stored inside it are not separate listings. Buying the container still includes those contents. A top-level item outside that container stays listed. Item links still open container contents, and Sell and Transfer still show owned items inside containers.

Shop Manager can associate a shop with a shared Core Location. Normal stock can inherit its capability tier or use the shop's maximum normal rarity override. Manually included inventory may exceed that limit; its Manual badge identifies manually managed stock. Normal restocking preserves remaining quantity; manual-only shops restore configured quantities.

Eligible wishlist items receive a 1.25x selection weight during random restocking. They are not guaranteed picks, whether duplicate selection is enabled or disabled. The rarity counts still control the number of draws, and the documented unit ranges apply to selected listings.

Use the shared Manage Locations action to edit Core Locations. Shopping As and Paying As remain separate choices, now with Core character portraits. Page and tab scroll positions are retained while browsing and updating carts.

## D&D 5e rarity compatibility

Catalogs and shops accept legacy rarity fields and v6 rarity collections. Items with multiple rarities use the lowest listed rarity for classification and shop limits, matching the system single-rarity Item getter. An empty rarity collection is mundane; nonmagical items retain their existing Common catalog grouping.

## Global rate override and shop defaults

The GM’s **Temporarily ignore buy and sell rates (both ×1)** toggle applies list prices to global purchases and sales for everyone. Switch it off to resume the unchanged configured rates. It persists across reloads, leaves shop pricing alone, and clears global carts when changed. New shops copy the configured buy/sell rates; their values remain editable.

Prefab choices show one entry per normalized shop name, keeping the variant with the most available matches. Previously saved prefab IDs remain resolvable. SRD items copied into other packs still honor their canonical D&D5e source exclusions.

## Manually configured shop items

**Player can sell** enables selling to the vendor. Under **Items the shop will buy**, use **Add Item** to search enabled Item compendiums. Once this list contains an item, it is exclusive: the Sell tab shows only matching owned items, and checkout checks the current list again. Removing the last entry restores the shop's normal Item Options filtering. This list is independent of inventory offered for sale.

Items match their compendium origin (including renamed copies). Items without a recorded origin match by name and item type; copies from a different compendium origin require their own entry. Usual supported-type, positive-price, unsellable-flag, and reputation restrictions still apply.

Choose **Manually added items only** under Stock Plan to offer only manual inventory. **Restock Now** restores configured quantities without selecting more products. Adding or adjusting a listing sets its restock quantity; purchases leave that target unchanged. Sold-out manual listings remain visible to the GM. Existing listings without a target use their remaining quantity, or one if sold out, on their first manual-only restock.

Older shops with generation disabled show **Keep existing stock (previous setup)**. This does not remove existing generated stock, restrict catalog products to manual additions, or replenish manual stock. Choose another plan to change that behavior.

**Common** includes both mundane items (no rarity) and common magic items. It is not a mundane-only filter. Enable **Exclude magical items** under Products to reject the D&D5e Magical (`mgc`) property regardless of rarity. This also filters manually added and prefab listings, restock candidates, and checkout. The option defaults to off and does not alter the purchase list or player-selling rules. It depends on items having their Magical property correctly set.

The purchase list and Current Inventory use the same Core section headings, count badges, Add Item actions, and item rows. Both show item artwork, a document link, available source details, and removal controls; inventory also has stock quantity controls.

Both **Add Item** actions open Core's separate item-picker popup. Search enabled compendiums and select a result to add it to inventory or the purchase list.

**Exclusively magical items** allows only products with the Magical (`mgc`) property, including manual and prefab listings and restocks. It is mutually exclusive with **Exclude magical items**. Neither policy changes player selling rules. Rarity alone does not establish that a product is magical.

Buy and Sell begin with **Shopper and Payer**, with portraits inside Core selectors. Global Transfer uses **Sender and Recipient** above inventory, without a recipient control in the cart. Wishlist uses the previously selected shopper without showing that section. Shops offer Buy and Sell only. All carts use matching Core components. Existing screenshots show the previous layout.

Unpriced source items receive a rarity-based base price: Common 100 gp, Uncommon 400 gp, Rare 4,000 gp, Very Rare 40,000 gp, and Legendary 200,000 gp. Blank/mundane rarity uses Common; artifacts and unknown rarities need an explicit price. Positive source prices and GM custom prices take priority. Normal buy/sell rates apply, and compendium data is unchanged.


### Delete Shop confirmation

**Delete Shop** uses Core's shared confirmation. **Yes** deletes the selected shop and its shop actor/tokens. **No** is selected by default; **No** or closing the dialog cancels deletion.

## Craft material wishes

The integration with Craftworks adds purchasable shortages from a character's **Craft Plan** to their **Wishlist** automatically. **Craft: N missing** shows the current shortage after counting that character and member-party inventory and materials already set aside. A generated entry clears when its shortage is filled or the recipe leaves the plan. A manually saved wish remains independently. Generated-only entries have a disabled Remove button explaining that the material must be acquired or its recipe removed from Craft; there is no additional setting or configuration.

These entries use the existing wishlist preference during random shop restocks: eligible products receive 25% extra selection weight, with no guaranteed slot and no change to stock quantities or rarity limits. Shop restrictions and D&D 5e Configure Sources remain authoritative. Craftworks is optional; without it, manual wishlists behave as before. See [Craft Plan and Acquisition](https://morelordgaming.com/docs/morelord-craftworks/craft-plan).

The Buy, Sell, and Wishlist item actions and quantity controls use the same standard Core icon-button treatment as Transfer. Their actions and disabled explanations remain the same.

## Integration Health shop review (version 0.13.0)

Core's **Integration Health** names affected shops. **Open Shop** selects the shop in Shop Manager and requires its normal premium access. **Fix It** opens **Review Fix** for a verified missing token association. **Action** defaults to **Remove missing token association**. **What will change** explains that the shop, stock, inventory settings, Actor, and other token links are preserved. **Continue** opens **Confirm Fix**; **Confirm Fix** saves and rescans, while **Cancel** at either stage makes no changes. Changed shops or restored tokens require another scan. Missing entries in inventory exclusions are harmless and omitted. Other unavailable shop content requires manual review.

## Item corrections, catalog review, and price variance (version 0.13.0)

The GM can browse Buy and edit an individual compendium product using **Edit item override** (coin icon), without selecting a shopper. Purchasing still requires an eligible shopper and funds. Overrides apply to that exact Item UUID across this world, before global buy/sell rates, shop modifiers, and reputation. They do not edit compendium documents or the native character-sheet fields. Owned items with retained compendium provenance use the same correction when Marketplace values them.

### Item Override

| Field or action | Accepted values, default, and effect |
| --- | --- |
| **Current global list price** | Read-only current Marketplace base value, before shop modifiers; displays **Unpriced** if no valid price exists. Normal currency formatting may show GP as PP. |
| **Price (GP)** | Optional positive price, at most two decimal places, up to 10,000,000,000 GP. Blank uses source/rarity pricing. A manual price wins over source custom-price flags and optional variance. |
| **Rarity** | **Use source rarity** (default), **Common**, **Uncommon**, **Rare**, **Very Rare**, **Legendary**, or **Artifact**. Changes Marketplace classification and rarity gates without changing the source. |
| **Availability** | **Use catalog rules** (default), **Available if valid**, or **Exclude from buying**. Availability never bypasses Configure Sources, non-merchandise types, unresolved templates/variants, incomplete magic-item rarity, or an explicit source/Craftworks purchase prohibition. Exclusion affects buying, not ownership or deletion. |
| **Save Override** | Saves only the selected item's corrections. Leaving every field at its source/default value removes that manual override. A changed override collection requires reopening the editor rather than overwriting newer work. |
| **Reset Override** | Opens **Reset Item Override**. **Reset Override** confirms removal of this item's corrections; **Cancel** keeps them. The source item is preserved. |
| **Cancel** | Closes the editor without saving. A Configure Sources change also closes an open editor. |

For example, correct a concrete magic item's missing rarity to **Rare**, enter **2500** in **Price (GP)**, and choose **Save Override**. The product uses a 2,500 GP base value while its compendium remains unchanged. Choose a compatible base item and Variant for supported enchantments; supplying a price never makes the bare template merchandise.

### Catalog Review and portable overrides

**Catalog Review** opens from **Buy** for GMs. It lists questionable entries and items with manual overrides from currently allowed sources. **Search** filters names without regard to case; **Previous** and **Next** navigate 50 entries per page, with explanations when disabled. Each card shows its name, rarity (including **Unknown rarity** or **Mundane**), price (including **Unpriced**), and review reason. Click the compact outlined item-name link beside its thumbnail to open Core’s read-only item preview. Missing or newly excluded sources cannot be opened. **Edit Override** opens that item's correction editor. **Close** closes the review. Source changes refresh the list.

Explicit enchantment types, weapon/armor enchanting activities without a concrete base item, and unresolved multiple/variable rarity metadata identify templates and variable items; names alone never blacklist a product. Real enchanting consumables are not excluded just for having an enchant activity. These records stay outside normal merchandise and generated stock until a concrete source item exists. Missing magic-item rarity is not silently treated as Common. Missing prices use standard rarity values only when a single valid rarity is known; otherwise they remain unpriced. Nonmagical gear with a real price remains tradable without an invented magic-item rarity. Authored but incorrect metadata still needs a GM correction: Marketplace does not infer the intended item or rarity from its name.

| Field or action | Values and effect |
| --- | --- |
| **Export Overrides** | Downloads `marketplace-overrides.json` locally. Contains manual prices, rarity, and availability corrections, keyed by exact compendium Item UUID; does not include rolled prices, the variance seed, shop stock, campaign Actors, or compendium content. |
| **Import Overrides** (footer) | Opens the file chooser for a version-1 or version-2 Marketplace overrides JSON export, no larger than 16 MB and at most 10,000 distinct overrides. Selecting a file validates it and opens **Import Item Overrides** with each affected name/UUID and its current and imported price, rarity, and availability. Invalid prices/rarities/availability, duplicate UUIDs, unsupported formats, and oversized files are rejected before writing. |
| **Import Overrides** (confirmation) | In the review confirmation, merges imported records by exact UUID. A matching UUID's entire override is replaced; unrelated overrides remain. Changed data since review blocks saving and requires a fresh review. |
| **Cancel** | In the import confirmation, makes no changes. |

An imported correction can remain stored for an absent or disabled pack, but does not enable that source or expose its items. UUIDs must match on the destination world; import does not guess replacements by item name. Source defaults on a matching imported record replace omitted manual fields. No partial file import occurs on validation failure.

A minimal export example (prices in whole copper units):

```json
{
  "format": "morelord-marketplace-overrides",
  "version": 2,
  "items": [
    {
      "uuid": "Compendium.world.curated-items.Item.exampleItem12345",
      "name": "Example concrete magic item",
      "priceCp": 250000,
      "rarity": "rare",
      "available": true
    }
  ]
}
```

### Enable Price Variance

**Game Settings → Morelord Marketplace → Configure Marketplace → Enable Price Variance** is GM-only, world-scoped, and **off by default**. When enabled, eligible items with a known rarity use these GP formulas instead of their ordinary source/rarity list price, except when a manual price or source custom-price flag takes precedence:

| Rarity | Formula (GP) | Range (GP) |
| --- | --- | --- |
| Common | `(1d6 + 1) × 10` | 20–70 |
| Uncommon | `1d6 + 100` | 101–106 |
| Rare | `2d10 × 1,000` | 2,000–20,000 |
| Very Rare | `(1d4 + 1) × 10,000` | 20,000–50,000 |
| Legendary | `2d6 × 25,000` | 50,000–300,000 |

These are the configured campaign pricing rules, including the Uncommon formula as written. Artifact has no variance formula and still needs a source or manual price. Mundane items without a declared rarity retain their explicit source price. Incomplete records do not acquire a made-up Common price.

Seeded dice produce the same quote for each item/shop on every client, across searches, refreshes, window reopenings, and world reloads. Actual shop restocking starts a new price epoch, including a top-up restock. A new roll can legitimately equal the old value. The global catalog retains stable world-specific prices. Turning variance off restores ordinary pricing; manual overrides remain. **Save Changes** persists the setting. Existing Buy carts and approvals are rechecked against current prices; outdated quotes are rejected before charging or granting items.

World storage uses hidden GM-owned `itemOverrides`, `enablePriceVariance`, and `pricingSeed` settings. The seed is generated when variance is first enabled through settings; it is not imported/exported. Source compendiums, existing shop definitions, and stored inventory are not migrated or deleted by this feature.

### Equipment variants and ammunition bundles (version 0.13.0)

In **Buy**, the compact variant dropdown (with an accessible label and no visible caption) appears when multiple compatible products exist for the same base item. It defaults to **Standard**, or the first available choice when Standard is filtered out. Weapons, armor, shields, and ammunition can offer **+1**, **+2**, and **+3**. Medium/heavy armor except Hide Armor can also offer **Adamantine** and **Mithral**. Material choices are separate alternatives and do not combine with bonuses. Choosing a variant updates the name, rarity, price, preview, wishlist action, and cart product. Selection lasts while this window stays open and the choice remains available.

Variants require a compatible native enchantment template from an allowed D&D5e source. Shop source filters further restrict automatic variant stock. Disabled sources cannot be enabled by a price override. Already magical base items do not receive another variant selector. Purchases grant the actual native enchanted item, preserving compendium sources. Each choice has separate stock, cart, wishlist, and inventory identity; repeated purchases of the same choice can merge.

Default pricing uses the base item price plus the native template surcharge. Ammunition templates without a native price change use Marketplace's normal price for their rarity. Optional **Enable Price Variance** uses the selected variant's rarity. **Edit item override** edits the selected product only. In **Item Override**, **Variant** is read-only. Each choice has independent price, rarity, and availability corrections, also shown in Catalog Review.

Ammunition always trades in **bundles of 20**. Buy/cart quantity **1** delivers 20 pieces; **2** delivers 40. Prices, stock counts, variance, and **Price (GP per bundle of 20)** apply to the whole bundle. Authored source prices are normalized from their quantity to 20. Sell quantity **1** removes 20 pieces, preserving loose leftovers; partial bundles cannot be sold. Pending ammunition requests created before bundle support are rejected without changing inventory or funds and must be resubmitted.

Exports use **version 2**, storing a real base Item UUID and an optional `variant` field: `1`, `2`, `3`, `"adamantine"`, or `"mithral"`. Standard omits the field. **Import Overrides** accepts both version 1 and version 2. Matching uses UUID plus variant, so importing Mithral corrections does not change Standard or Adamantine. For example, a 600 GP Mithral correction exports `"variant": "mithral"` and `"priceCp": 60000` alongside the base armor UUID.


## Party Overview

Version 0.13.0 contributes permitted wishes, pending transactions, and new transaction-card history to Core's [Party Overview](https://morelordgaming.com/docs/morelord-core#party-overview). **Open Wishlist** opens the selected character's Wishlist. Craft shortages come from Craftworks and allocate shared stock once; manual wishes remain separate. No second transaction log is created. Available in version 0.13.0.


## Buy item labels (version 0.13.1)

In **Buy**, item names use the available row width. The compact variant selector sits at the right edge of the item cell, leaving more room for the name. Available choices, prices, previews, and selection behavior are unchanged. Requires **Morelord Core 0.10.1 or later**.
