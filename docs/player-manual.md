---
title: Morelord Marketplace Player Manual
description: Browse, buy, sell, transfer items, and use wishlists through Marketplace and GM-created scene shops.
slug: morelord-marketplace/player
product: morelord-marketplace
audience: player
version: 0.13.3
foundry: 14
---

# Morelord Marketplace Player Manual

Marketplace 0.13.3 fixes Shop Manager and Buy catalog loading errors caused by source item property data. After updating Marketplace, refresh every connected GM and player client before shopping.


Hotfix update for Marketplace 0.13.3 with Core 0.10.2: Buy, Sell, and Transfer use a compact cart capped at 240px beside listings and stack it below the listings in narrow windows. The extra width goes to the listings. Buy item links retain their natural clickable width; their surrounding item-cell space expands, while the compact variant selector stays right aligned. Selecting a variant still updates the item and cart actions.

Buy sorts the displayed item names globally in alphabetical order across all sources, after grouping variants. Choosing a variant repositions its row according to the displayed name. Pagination follows that same global order.

When a Marketplace is available, the location callout is blue (information) and its rarity limit is **_bold and italic_**. If the place has no Marketplace, the callout remains a warning.

With **Enable Locations** enabled, an open Marketplace refreshes automatically when you change the scene you are viewing, when shared Locations change, or when the active Downtime Session changes. The location notice, Buy catalog, rarity limits, and trade buttons use the current shared location, and Buy returns to page 1. A Session's explicit Location continues to take priority; a Session with no Location uses the viewed scene's associated Location. Changing scenes does not override an explicit Session Location.

Item links open read-only previews, including catalog items whose source sheets deny player access. Source permissions and saved items are unchanged.

Updated layout: Buy and Sell begin with **Shopper and Payer**, with portraits inside Core actor/group selectors. Global Transfer uses **Sender and Recipient** above inventory; the cart contains no recipient selector or additional helper paragraph. Wishlist uses the shopper previously selected in Buy or Sell without showing that section. Scene shops offer Buy and Sell only. Transfer matches the existing Buy/Sell cart layout; all carts support increment, decrement, remove item, and Clear Cart. Sell is always alphabetical. Existing screenshots show the previous layout.

Morelord Marketplace lets you browse, buy, sell eligible inventory items at rates set by the GM, transfer equipment, and save wishlists in Foundry VTT. Your GM may also place individual vendors with their own products, prices, reputation, and stock.

This manual applies to Morelord Marketplace 0.13.3 with Morelord Core 0.10.2 or later.

## Transfer inventory items

Open **Transfer**. **Sender** selects the sending inventory. Use the coin icon to add one item or the sack icon to add its stack to the cart. Use minus/plus to choose the quantity; zero removes the line. Select another eligible character or Group as **Recipient**, then click **Transfer Items**. Character sources require ownership; Group sources require only party membership through your assigned or owned character. Recipient editing permission is unnecessary.

Tabs run **Sell → Transfer → Buy → Wishlist**. Buy, Sell, and Transfer cap the cart at 240px beside the listings and stack it below inventory in narrow windows. Buy's **Filters** heading collapses its column; Core remembers its state. Source names use ellipsis; hover for the full name.

A connected GM applies transfers automatically, including to recipients whose inventories you cannot edit. No currency changes or buy/sell approval is involved. Every completed transfer posts a transaction chat card. Unpriced and unsellable physical inventory items are eligible. Containers travel with all their contents, including nested containers, and preserve their organization. Transfer the whole container stack to include its contents. Items selected individually and through a container move only once. Items sent individually arrive outside their former container. Received items are unequipped and unattuned.

## Contents

- [Transfer inventory items](#transfer-inventory-items)
- [Wishlists and browsing](#wishlists-and-browsing)
- [Before you shop](#before-you-shop)
- [Open the global Marketplace](#open-the-global-marketplace)
- [Shared Locations](#shared-locations)
- [Browse and filter items](#browse-and-filter-items)
- [Buy from the global Marketplace](#buy-from-the-global-marketplace)
- [Sell from your inventory](#sell-from-your-inventory)
- [Use a scene shop](#use-a-scene-shop)
- [Understand approvals and chat cards](#understand-approvals-and-chat-cards)
- [Troubleshooting](#troubleshooting)

## Before you shop

You need a character actor that you own. The Marketplace chooses your actor in this order:

1. The actor belonging to your selected token, if you have Owner permission.
2. The character assigned to your Foundry user.

Select your character token before opening the global Marketplace when you want to be certain which character is used.

Your character needs enough D&D currency to purchase an item. The Marketplace automatically converts denominations when checking funds and applying a transaction.

Buying a filled container such as **Explorer's Pack** includes the items stored in its source compendium document, at the listed pack price. Each purchased copy keeps its own contents and nested container organization. Items mentioned only in a description are not added automatically. This applies to global purchases, shops, and GM-approved purchases. When **Buy** lists that container, it does not also list the items stored inside it, including items in a nested container. A top-level item that is not inside the container, such as a loose rope, remains its own listing. The container's item link still opens its contents. Sell and Transfer still show items you already own, including items inside containers.

## Open the global Marketplace

![The global Morelord Marketplace open in a player session](/docs-assets/morelord-marketplace/assets/player-marketplace-overview.png)

_The player Marketplace identifies the active character, shows available coin, and provides Sell, Transfer, Buy, and Wishlist tabs without GM-only controls. The screenshot predates the Transfer tab._

1. Open **Morelord Tools** on the left side of the scene.
2. Select the **Morelord Marketplace** store icon.
3. Confirm that the character shown near the top of the window is the character you intend to use.

The global Marketplace contains four tabs, in this order:

- **Sell** displays eligible items in your character's inventory at rates set by the GM.
- **Transfer** sends eligible physical items to another character or Group without currency changes.
- **Buy** displays the item catalog selected by your GM.
- **Wishlist** saves desired items for the selected shopper without reserving stock.

Your GM can disable global buying or selling independently. If buying is disabled, you may still browse the Buy catalog as a reference.

If your GM turns on **Enable Locations**, what you can buy and sell depends on the current place. See [Shared Locations](#shared-locations).

## Shared Locations

Your GM may turn on **Enable Locations**. While it is on, buying and selling require a Marketplace at the current place. That place is the location for the scene you are viewing. An active Downtime session with a chosen location uses that location instead. A session set to No Location keeps the scene's location, so a scene associated with Phandalin still counts as Phandalin. **On the Road** applies when that session has no location and the scene you are viewing has none either. On the Road has no Marketplace, so buying and selling are blocked. Your GM creates those places and their Marketplace capabilities in Morelord Core. The setup steps are in Core's [Shared Locations](https://morelordgaming.com/docs/morelord-core#shared-locations) guide.

The Marketplace window names the limit. A place with a Marketplace shows **Location Marketplace** and which tier it trades: Common, Uncommon, Rare, Very Rare, or Legendary. That tier includes every lower rarity. An item with no rarity counts as Common. Artifact is above Legendary.

**Buy** lists items of that tier or lower. Higher rarities are left out of the list. The item count, rarity filters, and pages follow the shorter list.

**Sell** still lists everything you can otherwise sell. Items above the tier stay on the list. **Add one to sell cart** and **Add all to sell cart** are disabled for those items. Hover either button. The tooltip title is **Over this location's rarity limit**, and the line under it names the tier, for example "Emberwood trades Common items and lower." **Sell Cart** stays unavailable while the cart contains an item above the limit, with that same tooltip.

A saved wish above the tier shows the status **Above location limit**, and its buy button is disabled. Hover that button for **Over this location's rarity limit**. A place with no Marketplace shows the notice **No Marketplace here**. Wishes there show the status **No Marketplace**, and the buy button's tooltip is titled **No Marketplace** with the line "This location has no Marketplace capability."

While your current place has a Marketplace, a scene shop still shows the items in its own stock, including items rarer than that place. The notice is titled **Shop stock overrides this location**. The shop's own prices, stock, and purchase rules still apply. Where the current place has no Marketplace, the shop's Buy list is empty and its sell buttons are disabled.

**Transfer** ignores the current place.

## Browse and filter items

Open the **Buy** tab. The item count updates as you filter the catalog.

![The Marketplace Buy tab with included and excluded item-type filters](/docs-assets/morelord-marketplace/assets/global-buy-filters.png)

_Combine search, affordability, price, and tri-state facets to narrow the catalog; this example includes Consumables and excludes Equipment._

### Search and price

- Enter part of an item name in **Search**.
- Enter minimum or maximum values under **Price (gp)**.
- Enable **Only show what I can afford** to compare prices with your available coins.

### Catalog facets

Depending on the available items, you can filter by:

- Item Type
- Category
- Weapon Class: Martial or Simple
- Weapon Range: Melee or Ranged
- Weapon Properties
- Weapon Masteries
- Rarity
- Attunement
- Source

Item Type, Category, Weapon Class, Weapon Range, Weapon Properties, Weapon Masteries, Rarity, and Source use three states:

| Symbol         | State   | Meaning                                 |
| -------------- | ------- | --------------------------------------- |
| Empty square   | Any     | Do not filter on this value.            |
| Checked square | Include | Show items matching the selected value. |
| Minus square   | Exclude | Hide items matching the selected value. |

Select a facet repeatedly to cycle through Any, Include, and Exclude. Select **Clear all filters** to reset the complete sidebar.

The filter sidebar keeps its scroll position as you change options, including in scene shops.

Select an item's linked name to open its source compendium entry and read its full description.

## Buy from the global Marketplace

### Marketplace field and action reference

| Field or displayed value                      | Explanation                                                                                                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shopping As**                               | Inventory receiving purchases and providing sales. Choose an owned character or a Group containing your assigned/owned character. Sale proceeds go here. |
| **Paying As**                                 | Inventory supplying purchase coin; may differ from Shopping As. The same ownership/member eligibility applies.                                           |
| **Available Coin**                            | Current currency of the selected payer.                                                                                                                  |
| **Sender**                                    | Transfer source, using the same character/party eligibility as Shopping As.                                                                              |
| **Recipient**                                 | Transfer destination: another eligible character or Group. Recipient editing permission is unnecessary.                                                  |
| **Search**                                    | Filters catalog items by the entered search text. Empty text removes this restriction.                                                                   |
| **Only show what I can afford**               | Restricts results to items within the selected payer's funds at current purchase prices. Off by default.                                                 |
| **Price (gp): Min / Max**                     | Optional nonnegative price bounds in gold pieces; blank leaves that bound unrestricted.                                                                  |
| **Rarity**                                    | Filters by the item's declared rarity. Each choice cycles Any, Include, Exclude.                                                                         |
| **Attunement: Any / Required / Not Required** | Includes all items or restricts them by whether attunement is required. Defaults to Any.                                                                 |
| **Item Type**                                 | Filters system item types using Any, Include, Exclude.                                                                                                   |
| **Category**                                  | Filters categories within relevant item types using Any, Include, Exclude.                                                                               |
| **Weapon Class**                              | Martial or Simple weapon filtering using Any, Include, Exclude.                                                                                          |
| **Weapon Range**                              | Melee or Ranged weapon filtering using Any, Include, Exclude.                                                                                            |
| **Weapon Properties**                         | Filters weapon property values using Any, Include, Exclude.                                                                                              |
| **Weapon Masteries**                          | Filters weapon mastery values using Any, Include, Exclude.                                                                                               |
| **Source**                                    | Filters enabled compendium sources using Any, Include, Exclude.                                                                                          |
| **Item**                                      | Item name/artwork; linked names open read-only previews.                                                                                                 |
| **Qty**                                       | Available inventory quantity in Sell/Transfer; planned quantity inside a cart.                                                                           |
| **List Price**                                | Item's base price before trading modifiers.                                                                                                              |
| **Selling Price**                             | Per-unit amount paid to buy the product from Marketplace or a shop.                                                                                      |
| **Sell Price**                                | Per-unit proceeds offered when selling your item.                                                                                                        |
| **Stock**                                     | Shop quantity currently available; Unlimited has no finite limit.                                                                                        |
| **Price** in Wishlist                         | Current saved/catalog purchase price, subject to availability and checkout validation.                                                                   |
| **Status** in Wishlist                        | Current availability/purchase eligibility. A saved wish does not reserve inventory.                                                                      |
| **Cart count / each / line total**            | Planned unit count, per-unit price, and quantity multiplied by that price. Transfer totals include nested contents of selected containers.               |
| **Purchase Total / Remaining After Purchase** | Planned cost and payer funds remaining if checkout succeeds.                                                                                             |
| **Sale Total**                                | Planned payout to the shopper.                                                                                                                           |
| **Item Total**                                | Number of physical units selected for transfer, including container contents.                                                                            |

Filters start unrestricted. Facet choices and counts depend on enabled sources and current results; weapon-specific controls appear when relevant. Buy/Sell selectors appear at the top of those tabs; Wishlist uses the last selected shopper. Shops have no Transfer tab.

| Action                                    | Explanation                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sell / Transfer / Buy / Wishlist tabs** | Switches between inventory sales, global transfers, catalog shopping, and saved wishes.                                                                                                                                                                                                                                                                        |
| **Filters / Clear all filters**           | Expands or collapses the filter sidebar; Clear all filters resets all catalog restrictions.                                                                                                                                                                                                                                                                    |
| **Previous page / Next page**             | Navigates catalog pages while retaining the Buy cart. The page indicator shows the current result range and page totals.                                                                                                                                                                                                                                       |
| **Heart / Add to wishlist**               | Saves the product to the selected shopper's wishlist. Already saved entries are disabled.                                                                                                                                                                                                                                                                      |
| **Add one / Add all**                     | Plans one unit or the full available inventory stack in the relevant cart. No inventory or coin changes yet. A disabled button explains why, such as **Over this location's rarity limit**, **Selling is off**, or **All in the cart**.                                                                                                                        |
| **Cart plus / minus / remove item**       | Increments, decrements, or removes the whole line. Quantities cannot exceed available inventory/stock; decrementing the last unit removes the line. A disabled plus or a stepper disabled during checkout shows why, such as **Not enough gold**, **Out of stock**, **All in the cart**, or **Purchasing**.                                                    |
| **Clear Cart**                            | Removes all planned lines without changing inventory or coin. Shown when the cart contains items.                                                                                                                                                                                                                                                              |
| **Purchase / Sell Cart**                  | Submits the purchase or sale; global approval settings may make a player request pending. When the button is disabled, its tooltip gives the reason. Titles include **Cart empty**, **Not enough gold**, **No Marketplace**, **Over this location's rarity limit**, **Buying is off**, **Selling is off**, **No shopper**, **No payer**, and **Shop changed**. |
| **Transfer Items**                        | Sends the selected quantities using a connected GM, without currency changes or transaction approval. A disabled button explains the missing sender, recipient, or empty cart.                                                                                                                                                                                 |
| **Wishlist cart button / remove**         | Adds an available wish to the Buy cart or deletes the saved wish. A disabled Buy button explains why, such as **Not enough gold**, **No Marketplace**, **Over this location's rarity limit**, or **Unavailable**.                                                                                                                                              |

GM-only Marketplace controls are documented in the GM guide.

1. Confirm the correct character is shown.
2. Open **Buy**.
3. Find the item you want.
4. Select its cart-plus button to add units to the Buy cart. Repeat for other items, including items on other catalog pages.
5. Review quantities and the total, then select **Purchase** to submit the cart. Adding an item alone does not spend currency.

If the transaction completes immediately, Marketplace deducts the price from the character and adds the item to that character's inventory. If GM approval is enabled, the request remains pending until a GM approves or denies it.

The purchase button may be unavailable when global buying is disabled, the cart is empty, or the character cannot afford the current price. Hover **Purchase** to read the reason.

## Sell from your inventory

1. Confirm the correct character is shown.
2. Open **Sell**.
3. Review each item's quantity, list price, and offered sell price.
4. Items are always ordered alphabetically.
5. Use **Add one to sell cart** or **Add all to sell cart** to collect the items you want to sell.
6. Review the Sell Cart, remove unwanted quantities, then select **Sell Cart** to submit the sale. **Clear Cart** removes the planned sale without changing inventory.

When the sale completes, Marketplace removes the sold quantity and deposits the proceeds into the character's currency. If GM approval is enabled, the item and payment remain unchanged until the GM approves the request.

Only supported, priced items appear. An item may be absent if it has no positive price, is marked unsellable, or is not accepted by the current shop.

## Use a scene shop

Scene shops are individual vendors configured by your GM. They can have unique products, prices, stock, reputation, and buying or selling rules.

### Open a shop

Double-click the shop token. Shop tokens grant players Observer access, so the standard Token HUD is normally unavailable to players.

### Choose the shopper and funding actor

![A scene shop open in a player session with shopper, payment, stock, and cart information](/docs-assets/morelord-marketplace/assets/player-shop-overview.png)

_The player shop keeps the receiving character, payment source, available coin, stock, cart totals, remaining funds, and Purchase state visible without GM-only controls._

At the top of a shop, review:

- **Shopping As** — the character that receives purchased items and whose inventory is shown when selling.
- **Paying From** — the owned character or Group actor whose coins pay for purchases.

These may be different. For example, your character can receive an item while a shared party Group actor pays. Character inventories require Owner permission. For a Group, membership through your assigned or owned character is sufficient; Group Owner permission is not required. A connected GM applies purchases, sales, and transfers when you cannot directly edit the Group.

### Buy with the shop cart

![A limited-stock scene shop with two products reserved in the cart](/docs-assets/morelord-marketplace/assets/shop-cart.png)

_Cart lines show reserved quantities and line totals while the catalog reflects the remaining unreserved stock._

1. Choose **Shopping As** and **Paying From**.
2. Open **Buy**.
3. Select an item's cart-plus button once for each unit you want.
4. Review the cart's quantities, total, and remaining currency.
5. Use the minus button to remove one unit, or **Clear Cart** to start over.
6. Select **Purchase**.

Limited items are reserved while they remain in an active cart. Other shoppers may therefore see fewer unreserved units. Closing the shop or clearing your cart releases your reservations.

Checkout rechecks your actor permissions, funds, prices, stock, and the shop's current configuration. If it fails, read the notification, refresh when appropriate, and try again.

### Sell to a shop

1. Confirm **Shopping As** is the character whose item you want to sell.
2. Open **Sell**.
3. Review the shop's offer.
4. Choose **Sell One** or **Sell All**.

Shop offers can differ from the global Marketplace because each vendor has its own sell rate and reputation adjustment. A shop may also accept only certain product categories or may not buy items at all.

### Reputation

The shop header displays the party's current reputation. Reputation can affect both purchase prices and sale offers:

- **Unfriendly** usually makes purchases cost more and sale offers lower.
- **Neutral** applies the shop's base rates.
- **Friendly** or **Honored** improves prices in the party's favor.
- **Hostile** prevents trading.

Your GM controls the reputation assigned to each shop.

### Refresh a changed shop

![A stale scene shop with a warning and Refresh control](/docs-assets/morelord-marketplace/assets/shop-stale-warning.png)

_When a shop changes after opening, use Refresh before purchasing; the previous cart is cleared._

If another shopper checks out, the GM restocks, or the GM edits the shop, your open view may become stale. Marketplace displays a warning and prevents the old transaction.

Select **Refresh** to load current stock and prices. Refreshing clears your cart, so review and add the items again afterward.

## Understand approvals and chat cards

Your GM may require approval for player purchases or sales in the global Marketplace.

![Pending Marketplace purchase cards awaiting a GM decision](/docs-assets/morelord-marketplace/assets/gm-approval-card.png)

_Pending chat cards show the requested item and total while the transaction waits for a GM decision._

When approval is required:

1. You submit the transaction.
2. A chat card shows **Awaiting GM Approval**.
3. A GM selects **Approve** or **Deny**.
4. The card changes to show the result.

Marketplace validates the transaction again during approval. An approved request can still report **Unable to Complete** if your currency, inventory, item price, source compendium, or Marketplace settings changed while it was waiting.

Completed transaction cards may also be posted to chat when the GM enables that setting. Item names on pending, processing, resolved, and completed transaction cards are links that open the associated Foundry item when it remains available to you.

## Troubleshooting

### “Select a character token” or “No character selected”

- Select a token linked to a character you own.
- Ask the GM to assign your Foundry user a character.
- Ask the GM to verify that you have Owner permission for the character.

### No funding actor is available

- Confirm your character has a D&D currency section.
- Ask the GM to grant character Owner permission or add your character to the intended party Group. A connected GM is needed for Group transactions without ownership.
- Reopen the shop after permissions change.

### The Buy list is empty

- Select **Clear all filters**.
- Clear the Search field and price range.
- Ask the GM whether the intended compendium is enabled under **Configure Sources**. A link or saved shop entry from a compendium that is turned off does not open or offer that compendium.
- In a scene shop, the current products may be out of stock or excluded by that vendor.

### The purchase button is disabled

- Hover **Purchase**. The tooltip title is the reason: **Cart empty**, **Not enough gold**, **Buying is off**, **No Marketplace**, **No shopper**, **No payer**, **Shop changed**, or **Over this location's rarity limit**.
- Global or shop buying may be disabled.
- **Enable Locations** may be on. See [Shared Locations](#shared-locations). Buy lists items of this place's Marketplace tier or lower. On Sell, items above that tier remain, with the sell buttons disabled and a tooltip that names the limit. A shop's own stock can still include rarer items.
- The item may be out of unreserved stock.
- Select valid Shopping As and Paying From actors.
- Confirm the funding actor has enough coin.
- Refresh the shop if it changed.

### An item cannot be added to the cart

Hover the disabled Add or plus button. The tooltip title is the reason, such as **Not enough gold**, **Out of stock**, or **All in the cart**. The item may already be fully reserved by you or other shoppers, or adding it would exceed the funding actor's available currency.

### A sale item is not listed

The item may have no price, be unsellable, use an unsupported item type, or fall outside the shop's accepted product categories.

### The shop says it changed

Select **Refresh**. Marketplace clears the old cart and reloads current shop stock, prices, and configuration.

### A pending transaction failed after approval

The transaction no longer matched the world state when the GM approved it. Check currency and inventory, reopen or refresh Marketplace, and submit a new request.

## Getting help

Ask your GM first for world-specific questions about enabled compendiums, prices, permissions, shops, and approvals. Reproducible module problems can be reported at [Morelord Marketplace Issues](https://github.com/tmoreland72/morelord-marketplace/issues).

## Wishlists and browsing

Buy results are paginated at 50 items per page. Filters apply to the full catalog, and changing a filter resets the page. Cart selections persist across pages. Shopping As selects the receiving inventory; Paying As selects the funding actor. Their portraits identify the selected characters without changing these choices.

Save desired items to the selected shopper's Wishlist. A wishlist does not reserve stock or guarantee that a vendor will carry an item. Eligible wishlist items receive a modest preference during random restocking and may still be absent.

## Shops with specific purchase lists

A vendor may accept only specific items. Its Sell tab then shows only matching items owned by your selected shopper. Other items cannot be sold to that vendor, even if they belong to the same product category. The GM can change the list; refresh the shop if its configuration changes.
