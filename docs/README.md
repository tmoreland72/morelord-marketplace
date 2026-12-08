---
title: Morelord Marketplace Documentation
slug: morelord-marketplace
product: morelord-marketplace
version: 0.13.1
---

# Morelord Marketplace Documentation

## Overview

Morelord Marketplace is a shopping, selling, and inventory-transfer system for Foundry Virtual Tabletop and the dnd5e game system. It gives players a searchable global item catalog, direct character purchases and sales, currency-free inventory transfers, automatic purchase and sale currency handling, and detailed filters for item type, category, weapon class, weapon range, weapon properties, weapon masteries, rarity, source, attunement, price, and affordability.

Game Masters control which Item compendiums supply the catalog, whether global buying and selling are enabled, whether the current location must have a Marketplace, the default sale value, transaction chat cards, and optional approval requirements. With Tools Premium or Tools Champion access, GMs can also build scene vendors with custom products, prices, reputation, limited or unlimited stock, randomized restocking, separate shopper and funding actors, portable shop definitions, and interactive shop tokens.

The global Marketplace provides a broad world catalog, while scene shops create individual vendors with their own inventory and trading rules. Purchased items are added directly to the chosen character, payment can come from an owned character or shared Group actor, and completed sales deposit currency automatically.

The global tabs run **Sell → Transfer → Buy → Wishlist**. Players choose a character or party Group as **Sender**, add eligible physical items and quantities to the cart, select another character or Group as **Recipient**, and choose **Transfer Items**. Group membership is sufficient without Owner permission. A connected GM processes transfers automatically without approval or currency changes. Containers bring all contents and nested containers with their organization preserved; individual contents can also be sent separately. Sell eligible inventory items at rates set by the GM.

## See Marketplace in action

<p class="docs-video-intro">
	Take a guided tour of the Marketplace setup, catalog, and Game Master workflow.
</p>

<div class="docs-video">
	<iframe
		src="https://www.youtube-nocookie.com/embed/jLHKF39rGjM"
		title="Morelord Marketplace demo"
		loading="lazy"
		allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
		allowfullscreen
	></iframe>
</div>

<p class="docs-video-intro">
	Additional Game Master demo.
</p>

<div class="docs-video">
	<iframe
		src="https://www.youtube-nocookie.com/embed/UeHIy5t6FGs"
		title="Morelord Marketplace additional demo"
		loading="lazy"
		allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
		allowfullscreen
	></iframe>
</div>

## Choose a manual

The in-game Documentation button opens this home page on the Morelord Gaming website in a new browser tab through Core. The GM manual includes the complete Shop Manager and Game Settings field references; the player manual explains all shared Marketplace controls.

Choose the guide that matches your role:

- [Game Master Manual](gm-manual.md) — installation, world configuration, [Shared Locations](gm-manual.md#shared-locations), premium access, approvals, and Shop Manager.
- [Player Manual](player-manual.md) — selecting a character, browsing, buying, selling, transferring inventory, and using scene shops.

These manuals describe Morelord Marketplace 0.12.3 for Foundry Virtual Tabletop v14 and the dnd5e game system.


These manuals cover Marketplace 0.12.3 with Morelord Core 0.9.2 or later. Open **Token Controls** on the left side of the scene, then select **Morelord Marketplace**. GMs select **Manage Marketplace Shops** in that same control; it still requires Tools Premium or Tools Champion access. Buy and Sell use carts; shops support shared Locations, capability limits, and weighted random stock. **Enable Locations** can require the current place's Marketplace capability before anything is bought or sold. Buy then lists items of that tier or lower. Sell still lists owned items above the tier and disables their sell buttons, with a tooltip that explains the limit. A shop's own stock and purchase rules override the tier. The Game Master Manual's [Shared Locations](gm-manual.md#shared-locations) section explains those rules. Create the places themselves with Morelord Core's [Shared Locations](https://morelordgaming.com/docs/morelord-core#shared-locations) guide. Filled-container purchases include source compendium contents with separate container links for each copy. When Buy lists that container, the items stored inside it are not separate purchases. Placed shop tokens still open that vendor.

Version 0.9.9 adds manual-only shop stock, exclusive vendor purchase lists, Magical-property exclusion, and rarity-based prices for unpriced source items. Blank rarity defaults to Common at 100 gp; explicit prices and GM overrides take priority. Requires Morelord Core 0.9.0 or later.

Version 0.10.0 adds inventory transfers to characters and Groups, quantity controls, matching transaction receipts, wider carts, and collapsible Buy filters. A connected GM is required for transfers. Requires Morelord Core 0.9.0 or later.

Version 0.10.1 corrects container transfers: all contents and nested containers move together with their organization preserved. Contents may also be transferred individually.

## Craft material wishes

The integration with Craftworks adds purchasable shortages from a character's **Craft Plan** to their **Wishlist** automatically. **Craft: N missing** shows the current shortage after counting that character and member-party inventory and materials already set aside. A generated entry clears when its shortage is filled or the recipe leaves the plan. A manually saved wish remains independently. Generated-only entries have a disabled Remove button explaining that the material must be acquired or its recipe removed from Craft; there is no additional setting or configuration.

These entries use the existing wishlist preference during random shop restocks: eligible products receive 25% extra selection weight, with no guaranteed slot and no change to stock quantities or rarity limits. Shop restrictions and D&D 5e Configure Sources remain authoritative. Craftworks is optional; without it, manual wishlists behave as before. See [Craft Plan and Acquisition](https://morelordgaming.com/docs/morelord-craftworks/craft-plan).

The Buy, Sell, and Wishlist item actions and quantity controls use the same standard Core icon-button treatment as Transfer. Their actions and disabled explanations remain the same.


<div id="party-overview"></div>

## Party Overview

Version 0.13.0 contributes permitted records to Core's **Party Overview**, opened with **Morelord Party Activity** under Token Controls. **Character** and **Module** narrow the view; Open actions return to this module's existing workflows. No separate persistent log is created. See the [Core Party Overview guide](https://morelordgaming.com/docs/morelord-core#party-overview) for procurement, visibility, and history limits. Available in version 0.13.0.

The additive API options `api.openMarketplace({actorId, activeTab: "wishlist"})` open an eligible character's Wishlist. An unavailable or unauthorized Actor falls back to normal permitted actor selection.

Game Master’s **Select Reward Items** uses the same catalog interface in version 0.13.0, with **Add Reward** and **Confirm Rewards** instead of purchasing actions. Reward selection never deducts coins. Marketplace **Buy** retains its existing prices, sale availability, cart, and purchase rules.


## Buy item labels (version 0.13.1)

In **Buy**, item names use the available row width. The compact variant selector sits at the right edge of the item cell, leaving more room for the name. Available choices, prices, previews, and selection behavior are unchanged. Requires **Morelord Core 0.10.1 or later**.
