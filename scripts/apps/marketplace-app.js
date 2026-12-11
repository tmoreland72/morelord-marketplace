import {ItemOverrideApp} from './item-override-app.js';
import {CatalogReviewApp} from './catalog-review-app.js';
import { renderPreservingScroll } from "../../../morelord-core/scripts/ui/scroll-preservation.js";
import { decorateActorSelect } from "../../../morelord-core/scripts/ui/actor-identity.js";
import { openItemPreview } from "../../../morelord-core/scripts/ui/item-preview.js";
import { TransferService } from "../services/transfer-service.js";
import { MODULE_ID } from "../constants.js";
import { ActorService } from "../services/actor-service.js";
import { CurrencyService } from "../services/currency-service.js";
import { TransactionService } from "../services/transaction-service.js";
import { CompendiumService } from "../services/compendium-service.js";
import { isPackAllowed, loadAllowedItem, parseCompendiumItemUuid } from "../services/configured-sources.js";
import { ShopService } from "../services/shop-service.js";
import { MorelordShopManagerApp } from "./shop-manager-app.js";
import { ShopTransactionService } from "../services/shop-transaction-service.js";
import { EntitlementService } from "../services/entitlement-service.js";
import { WishlistService } from "../services/wishlist-service.js";
import { LocationTradeService } from "../services/location-trade.js";
import {
  applyDisabledReasons,
  buyAddReason,
  buyingDisabledReason,
  checkoutStepperReason,
  purchaseButtonReason,
  sellAddReason,
  sellCartButtonReason,
  sellingDisabledReason,
  tradeBlockReason,
  transferAddReason,
  transferButtonReason,
  wishlistBuyReason
} from "../services/disabled-reasons.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class MorelordMarketplaceApp extends HandlebarsApplicationMixin(ApplicationV2) {
  render(...args) {
    return renderPreservingScroll(this, () => super.render(...args), { positions: this.panelScrollPositions });
  }

  static DEFAULT_OPTIONS = {
    id: "morelord-marketplace",
    classes: ["ml-window", "ml-marketplace-module"],
    tag: "section",
    window: {
      title: "Morelord Marketplace",
      icon: "fa-solid fa-store",
      resizable: true
    },
    position: {
      width: 1280,
      height: 820
    },
    actions: {
      editItemOverride:this.editItemOverride,
      reviewCatalog:this.reviewCatalog,
      openDocumentation: MorelordMarketplaceApp.openDocumentation,
      toggleGlobalRates: MorelordMarketplaceApp.toggleGlobalRates,
      switchTab: MorelordMarketplaceApp.switchTab,
      adjustCartQuantity: MorelordMarketplaceApp.adjustCartQuantity,
      addTransfer: MorelordMarketplaceApp.addTransfer,
      adjustTransferQuantity: MorelordMarketplaceApp.adjustTransferQuantity,
      clearTransfer: MorelordMarketplaceApp.clearTransfer,
      checkoutTransfer: MorelordMarketplaceApp.checkoutTransfer,
      sellOne: MorelordMarketplaceApp.sellOne,
      sellAll: MorelordMarketplaceApp.sellAll,
      buyItem: MorelordMarketplaceApp.buyItem,
      clearSearch: MorelordMarketplaceApp.clearSearch,
      clearBuyFilters: MorelordMarketplaceApp.clearBuyFilters,
      cycleFacetFilter: MorelordMarketplaceApp.cycleFacetFilter,
      toggleAffordable: MorelordMarketplaceApp.toggleAffordable,
      addToCart: MorelordMarketplaceApp.addToCart,
      removeFromCart: MorelordMarketplaceApp.removeFromCart,
      clearCart: MorelordMarketplaceApp.clearCart,
      checkoutCart: MorelordMarketplaceApp.checkoutCart,
      changeBuyPage: MorelordMarketplaceApp.changeBuyPage,
      addSellToCart: MorelordMarketplaceApp.addSellToCart,
      removeSellFromCart: MorelordMarketplaceApp.removeSellFromCart,
      clearSellCart: MorelordMarketplaceApp.clearSellCart,
      checkoutSellCart: MorelordMarketplaceApp.checkoutSellCart,
      manageShops: MorelordMarketplaceApp.manageShops,
      manageLocations: MorelordMarketplaceApp.manageLocations,
      refreshShop: MorelordMarketplaceApp.refreshShop,
      addToWishlist: MorelordMarketplaceApp.addToWishlist,
      removeFromWishlist: MorelordMarketplaceApp.removeFromWishlist
    }
  };

  static PARTS = {
    main: {
      template: `modules/${MODULE_ID}/templates/marketplace.hbs`
    }
  };

  static instances = new Set();
  static openDocumentation() {
    const documentation = game.modules.get("morelord-core")?.api?.ui?.documentation;
    if (!documentation) return;
    documentation.register({
      id: "morelord-marketplace", title: "Morelord Marketplace", icon: "fa-solid fa-store",
      subtitle: "Buy, sell, and manage adventuring gear.",
      source: { home: 'modules/morelord-marketplace/docs/README.md', gm: 'modules/morelord-marketplace/docs/gm-manual.md', player: 'modules/morelord-marketplace/docs/player-manual.md' }
    });
    return documentation.open("morelord-marketplace");
  }
  static async toggleGlobalRates(event) {
    event.preventDefault();
    if (!game.user.isGM || this.shopId) return;
    await game.settings.set(MODULE_ID, "ignoreGlobalRates", game.settings.get(MODULE_ID, "ignoreGlobalRates") !== true);
  }

  static async editItemOverride(event,target){if(!game.user.isGM)return;const uuid=`Compendium.${target.dataset.packId}.Item.${target.dataset.documentId}`;return new ItemOverrideApp(uuid,{onSaved:async()=>{CompendiumService.clearCatalogCache();this.cart.clear();await this.syncCartReservation();await this.render({force:true});}}).render({force:true});}
  static reviewCatalog(){if(game.user.isGM)return new CatalogReviewApp().render({force:true});}

  static shopOpening = false;

  static openShop(shopId) {
    if (this.shopOpening) {
      ui.notifications.info("A shop is already loading. Please wait.");
      return null;
    }

    const existing = [...this.instances].find(app => app.shopId === shopId);
    if (existing) {
      // A previous render failure can leave an application instance registered
      // even though its window is no longer visible. Re-rendering here makes the
      // actor-sheet fallback deterministic instead of silently doing nothing.
      void existing.render(true);
      existing.bringToFront?.();
      return existing;
    }

    this.shopOpening = true;
    const app = new this({ shopId });
    app.render(true);
    return app;
  }

  constructor(options = {}) {
    const applicationOptions = options.shopId
      ? {
          ...options,
          position: {
            width: 1480,
            height: 860,
            ...(options.position ?? {})
          }
        }
      : options;
    super(applicationOptions);
    this.actor = ActorService.getShopperActors().find(actor => actor.id === options.actorId) ?? ActorService.getMarketplaceActor();
    this.actorId = this.actor?.id ?? null;
    this.fundingActorId = null;
    this.shopId = options.shopId ?? null;
    this.shopSnapshot = this.shopId ? foundry.utils.deepClone(ShopService.getShop(this.shopId)) : null;
    this.shopRevision = Number(this.shopSnapshot?.revision ?? 1);
    this.activeTab = this.shopId ? "buy" : options.activeTab === "wishlist" ? "wishlist" : "sell";
    this.filters = this.getEmptyFilters();
    this.panelScrollPositions = new Map();
    this.variantSelections=new Map();
    this.cart = new Map();
    this.sellCart = new Map();
    this.transferCart = new Map();
    this.transferTargetId = null;
    this.buyPage = 1;
    this.buyPageSize = 50;
    this.isLoadingBuy = Boolean(this.shopId);
    this._initialShopLoadStarted = false;
    this._reservationListener = event => {
      if (event?.detail?.shopId !== this.shopId) return;
      if (event?.detail?.inventoryChanged) void this.refreshShopSnapshot();
      else void this.render();
    };
    window.addEventListener("ml-marketplace-shop-reservations", this._reservationListener);
    MorelordMarketplaceApp.instances.add(this);
  }

  getEmptyFacet() {
    return { include: [], exclude: [] };
  }

  getEmptyFilters() {
    return {
      search: "",
      types: this.getEmptyFacet(),
      rarities: this.getEmptyFacet(),
      sources: this.getEmptyFacet(),
      subtypes: this.getEmptyFacet(),
      weaponCategories: this.getEmptyFacet(),
      weaponRanges: this.getEmptyFacet(),
      properties: this.getEmptyFacet(),
      masteries: this.getEmptyFacet(),
      attunement: "",
      affordableOnly: false,
      minPrice: "",
      maxPrice: ""
    };
  }

  async close(options = {}) {
    MorelordMarketplaceApp.instances.delete(this);
    window.removeEventListener("ml-marketplace-shop-reservations", this._reservationListener);
    if (this.shopId) await ShopTransactionService.setReservation(this.shopId, {});
    if (this.shopId && this.isLoadingBuy) MorelordMarketplaceApp.shopOpening = false;
    return super.close(options);
  }

  async syncCartReservation() {
    if (!this.shopId) return;
    const quantities = {};
    for (const [key, entry] of this.cart.entries()) quantities[key] = Number(entry.quantity ?? 0);
    await ShopTransactionService.setReservation(this.shopId, quantities);
  }

  static refreshForActor(actor) {
    for (const app of MorelordMarketplaceApp.instances) {
      if (app.actor?.id === actor?.id || app.fundingActorId === actor?.id
        || (actor?.type === 'group' && game.modules.get('morelord-craftworks')?.api?.materialDemand)
        || game.modules.get('morelord-craftworks')?.api?.materialDemand?.usesInventory(app.actor, actor)) app.render();
    }
  }

  async refreshShopSnapshot() {
    if (!this.shopId) return;
    const latest = ShopService.getShop(this.shopId);
    if (!latest) return void this.render();

    // Keep an active cart reviewable, but never leave an idle shop displaying
    // inventory from before a restock or settings change.
    if (!this.cart.size) {
      this.shopSnapshot = foundry.utils.deepClone(latest);
      this.shopRevision = Number(latest.revision ?? 1);
    }
    await this.render();
  }

  async _prepareContext(options) {
    if (this.shopId && this.activeTab === "transfer") this.activeTab = "buy";
    const liveShop = this.shopId ? ShopService.getShop(this.shopId) : null;
    const shop = this.shopId ? (this.shopSnapshot ?? foundry.utils.deepClone(liveShop)) : null;
    const shopStale = Boolean(shop && liveShop && Number(liveShop.revision ?? 1) !== Number(this.shopRevision ?? 1));
    const shopperActors = ActorService.getShopperActors();
    const fundingActors = ActorService.getFundingActors();

    let actor = shopperActors.find(candidate => candidate.id === this.actorId) ?? null;
    if (!actor) {
      actor = ActorService.getDefaultActor(shopperActors);
      this.actorId = actor?.id ?? null;
    }
    if (this.actor?.id !== actor?.id) this.transferCart.clear();
    this.actor = actor;

    let fundingActor = fundingActors.find(candidate => candidate.id === this.fundingActorId) ?? null;
    if (!fundingActor && actor && ActorService.hasCurrency(actor)) {
      fundingActor = fundingActors.find(candidate => candidate.id === actor.id) ?? null;
    }
    if (!fundingActor) fundingActor = ActorService.getDefaultActor(fundingActors);
    this.fundingActorId = fundingActor?.id ?? null;

    const selectedToken = game.canvas?.tokens?.controlled?.find(
      token => token.actor?.id === actor?.id
    );
    const sceneToken = selectedToken ?? game.canvas?.tokens?.placeables?.find(
      token => token.actor?.id === actor?.id
    );
    const tokenImg =
      sceneToken?.document?.texture?.src ??
      actor?.prototypeToken?.texture?.src ??
      actor?.img ??
      "icons/svg/mystery-man.svg";
    const locationTrade = LocationTradeService.presentation({ shop });
    const locationItemBlock = rarity => LocationTradeService.block({
      shop,
      rarity,
      shopAllowsItem: true
    });
    const placeReason = tradeBlockReason(locationItemBlock("common"));

    const context = {
      actor,
      fundingActor,
      shop,
      shopperOptions: shopperActors.map(candidate => ({
        id: candidate.id,
        name: candidate.name,
        typeLabel: candidate.type === "group" ? "Group" : "Character",
        selected: candidate.id === actor?.id
      })),
      fundingOptions: fundingActors.map(candidate => ({
        id: candidate.id,
        name: candidate.name,
        typeLabel: candidate.type === "group" ? "Group" : "Actor",
        selected: candidate.id === fundingActor?.id
      })),
      showShopperSelector: shopperActors.length > 0,
      showFundingSelector: fundingActors.length > 0,
      isShop: Boolean(shop),
      shopName: shop?.name ?? null,
      shopImg: shop?.img ?? "icons/svg/house.svg",
      shopReputation: ShopService.getReputationTier(shop)?.label ?? null,
      tokenImg,
      isGM: game.user.isGM,
      ignoreGlobalRates: game.settings.get(MODULE_ID, "ignoreGlobalRates") === true,
      canManageShops: Boolean(game.user.isGM && EntitlementService.hasShopManager()),
      canManageLocations: Boolean(game.user.isGM),
      shopStale,
      shopRevision: this.shopRevision,
      activeTab: this.activeTab,
      isTransferTab: this.activeTab === "transfer",
      isSellTab: this.activeTab === "sell",
      isBuyTab: this.activeTab === "buy",
      isWishlistTab: this.activeTab === "wishlist",
      isSearchTab: this.activeTab === "search",
      isLoadingBuy: this.isLoadingBuy,
      filters: this.filters,
      locationTrade,
      canSell: locationTrade.canTrade && (shop ? (shop.allowSelling ?? true) : game.settings.get(MODULE_ID, "enableSelling")),
      canBuy: locationTrade.canTrade && (shop ? (shop.allowBuying ?? true) : game.settings.get(MODULE_ID, "enableBuying")),
      sellItems: [],
      buyItems: [],
      wishlistItems: [],
      wishlistCount: WishlistService.getEntries(actor).length,
      buyFacets: null,
      buyResultCount: 0,
      buyPage: 1,
      buyPageCount: 1,
      buyPageStart: 0,
      buyPageEnd: 0,
      hasPreviousBuyPage: false,
      hasNextBuyPage: false,
      previousBuyPage: 1,
      nextBuyPage: 1,
      hasBuyFilters: this.hasActiveBuyFilters(),
      currency: null,
      cartItems: [],
      cartTotal: "",
      cartTotalCp: 0,
      cartCount: 0,
      cartRemaining: "",
      cartRemainingCp: 0,
      canCheckout: false,
      isCheckingOut: Boolean(this.isCheckingOut)
    };
    const buyingOffReason = context.canBuy || placeReason ? null : buyingDisabledReason({ shop: Boolean(shop) });
    const sellingOffReason = context.canSell || placeReason ? null : sellingDisabledReason({ shop: Boolean(shop) });

    if (!actor && !shop && context.isBuyTab && !game.user.isGM) {
      context.error = game.user.isGM
        ? "No eligible character or group actor is available."
        : "You do not own an eligible character or group actor.";
      return context;
    }

    if (!actor && shop) {
      context.shopperNotice = game.user.isGM
        ? "Select a character token to buy or sell. You can browse this shop now."
        : "Select or assign your character to buy or sell. You can browse this shop now.";
    }

    if (fundingActor) context.currency = CurrencyService.getCurrencyDisplay(fundingActor);

    if (context.isTransferTab) {
      const targets = TransferService.targets(actor);
      if (!targets.some(target => target.id === this.transferTargetId)) this.transferTargetId = null;
      context.transferTargets = targets.map(target => ({ id: target.id, name: target.name, selected: target.id === this.transferTargetId }));
      const rows = TransferService.items(actor).map(item => ({ ownedItemId: item.id, uuid: item.uuid, name: item.name, img: item.img, quantity: item.system.quantity, contentsCount: item.type === "container" ? TransferService.contents(actor, item.id).reduce((sum, child) => sum + child.system.quantity, 0) : 0 }));
      for (const [id, quantity] of this.transferCart) {
        const row = rows.find(row => row.ownedItemId === id);
        if (!row) this.transferCart.delete(id);
        else this.transferCart.set(id, Math.min(quantity, row.quantity));
      }
      context.transferItems = rows.map(row => {
        const cartQty = this.transferCart.get(row.ownedItemId) ?? 0;
        const allowed = !this.isCheckingOut && cartQty < row.quantity;
        const addDisabledReason = transferAddReason({ allowed, checkingOut: this.isCheckingOut });
        return {
          ...row,
          cartQty,
          canAdd: allowed,
          addDisabledReason,
          increaseDisabledReason: this.isCheckingOut ? null : addDisabledReason
        };
      });
      context.transferCartItems = context.transferItems.filter(row => row.cartQty > 0);
      const quantities = new Map(this.transferCart);
      for (const [id] of this.transferCart) if (actor.items.get(id)?.type === "container") {
        for (const child of TransferService.contents(actor, id)) quantities.set(child.id, child.system.quantity);
      }
      context.transferCartCount = [...quantities.values()].reduce((sum, quantity) => sum + quantity, 0);
      context.transferStepperDisabledReason = this.isCheckingOut ? checkoutStepperReason("transfer") : null;
      context.transferLabel = this.isCheckingOut ? "Transferring..." : "Transfer Items";
      context.transferIcon = this.isCheckingOut ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-right-left";
      context.transferDisabledReason = transferButtonReason({
        checkingOut: this.isCheckingOut,
        hasSender: Boolean(actor),
        hasRecipient: Boolean(this.transferTargetId),
        cartCount: context.transferCartCount
      });
      context.canCheckoutTransfer = !context.transferDisabledReason;
    }

    if (context.isSellTab) {
      const sellItems = actor ? await ActorService.getSellableItems(actor, { shop }) : [];
      const sellableIds = new Set(sellItems.map(row => row.ownedItemId));
      for (const itemId of this.sellCart.keys()) {
        if (!sellableIds.has(itemId)) this.sellCart.delete(itemId);
      }
      context.sellItems = this.sortSellItems(sellItems).map(row => {
        const locationBlock = locationItemBlock(row.rarity);
        const cartQty = this.sellCart.get(row.ownedItemId)?.quantity ?? 0;
        const allowed = context.canSell && !locationBlock && cartQty < row.quantity;
        return {
          ...row,
          cartQty,
          locationBlockReason: locationBlock?.message ?? null,
          canAddToSellCart: allowed,
          addDisabledReason: sellAddReason({
            allowed,
            locationReason: tradeBlockReason(locationBlock),
            sellingOffReason
          })
        };
      });
      context.sellCartItems = [...this.sellCart.values()].map(entry => {
        const locationBlock = locationItemBlock(entry.row.rarity);
        const owned = sellItems.find(row => row.ownedItemId === entry.row.ownedItemId)?.quantity ?? 0;
        const allowed = context.canSell && !locationBlock && entry.quantity < owned;
        return {
          ...entry.row,
          quantity: entry.quantity,
          locationBlockReason: locationBlock?.message ?? null,
          canAddToSellCart: !this.isCheckingOut && allowed,
          increaseDisabledReason: this.isCheckingOut ? null : sellAddReason({
            allowed,
            locationReason: tradeBlockReason(locationBlock),
            sellingOffReason
          }),
          lineTotalCp: entry.row.sellPriceCp * entry.quantity,
          lineTotal: CurrencyService.formatCp(entry.row.sellPriceCp * entry.quantity)
        };
      });
      context.sellCartCount = context.sellCartItems.reduce((sum, entry) => sum + entry.quantity, 0);
      context.sellCartTotalCp = context.sellCartItems.reduce((sum, entry) => sum + entry.lineTotalCp, 0);
      context.sellCartTotal = CurrencyService.formatCp(context.sellCartTotalCp);
      context.sellStepperDisabledReason = this.isCheckingOut ? checkoutStepperReason("sell") : null;
      context.sellCartLabel = this.isCheckingOut ? "Selling…" : "Sell Cart";
      context.sellCartIcon = this.isCheckingOut ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-coins";
      context.sellCartDisabledReason = sellCartButtonReason({
        checkingOut: this.isCheckingOut,
        hasShopper: Boolean(actor),
        placeReason,
        sellingOffReason,
        shopStale,
        cartCount: context.sellCartCount,
        lineReason: context.sellCartItems.map(entry => tradeBlockReason(locationItemBlock(entry.rarity))).find(Boolean) ?? null
      });
      context.canCheckoutSell = !context.sellCartDisabledReason;
    }

    if (context.isBuyTab && !this.isLoadingBuy) {
      const catalog = LocationTradeService.filterBuyCatalog(
        await CompendiumService.getBuyableCatalog(shop),
        { shop }
      );
      if (!shop) {
        const offered = new Set(catalog.map(row => ShopService.stockKey(row)));
        for (const key of this.cart.keys()) {
          if (!offered.has(key)) this.cart.delete(key);
        }
      }
      const availableCurrencyCp = fundingActor
        ? CurrencyService.currencyToCp(CurrencyService.getCurrency(fundingActor))
        : 0;
      const runtimeFilters = {
        ...this.filters,
        availableCurrencyCp
      };

      const products = CompendiumService.filterRows(catalog, runtimeFilters).filter(row => !shop || ShopService.isInStock(shop,row));
      const groups=new Map();for(const product of products){const key=`${product.packId}:${product.baseDocumentId??product.documentId}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(product);}
      const filteredBuyItems=[...groups].map(([key,options])=>{options.sort((a,b)=>(a.variantOrder??a.variantBonus??0)-(b.variantOrder??b.variantBonus??0));const selected=options.find(row=>row.documentId===this.variantSelections.get(key))??options[0];return {...selected,variantGroup:key,variantOptions:options.map(row=>({id:row.documentId,label:row.variantLabel??(row.variantBonus?`+${row.variantBonus}`:'Standard'),selected:row.documentId===selected.documentId})),hasVariants:options.length>1};}).sort((a,b)=>a.name.replace(/\s+/g, ' ').trim().localeCompare(b.name.replace(/\s+/g, ' ').trim(), undefined, { numeric: true, sensitivity: 'base' }));
      context.buyFacets = CompendiumService.buildFacets(catalog, this.filters);
      context.buyResultCount = filteredBuyItems.length;
      context.buyPageCount = Math.max(1, Math.ceil(filteredBuyItems.length / this.buyPageSize));
      this.buyPage = Math.min(Math.max(1, this.buyPage), context.buyPageCount);
      const pageStart = (this.buyPage - 1) * this.buyPageSize;
      const cartTotalBefore = [...this.cart.values()]
        .reduce((sum, entry) => sum + entry.row.buyPriceCp * entry.quantity, 0);
      const wishlistUuids = WishlistService.getUuids({ actor });

      context.buyItems = filteredBuyItems
        .slice(pageStart, pageStart + this.buyPageSize)
        .map(row => {
          const key = ShopService.stockKey(row);
          const cartQty = this.cart.get(key)?.quantity ?? 0;
          const stock = shop ? ShopService.getStock(shop, row) : Infinity;
          const canAffordNext = cartTotalBefore + row.buyPriceCp <= availableCurrencyCp;
          const reservedTotal = shop ? ShopTransactionService.getReserved(shop.id, key) : 0;
          const effectiveReserved = Math.max(reservedTotal, cartQty);
          const remainingStock = Number.isFinite(stock) ? Math.max(0, stock - effectiveReserved) : Infinity;
          const stockAllowsNext = !Number.isFinite(stock) || remainingStock > 0;
          const locationBlock = locationItemBlock(row.rarityKey);
          const allowed = Boolean(actor && fundingActor) && canAffordNext && stockAllowsNext && context.canBuy && !locationBlock;
          return {
            ...row,
            isWishlisted: wishlistUuids.has(row.uuid),
            locationBlockReason: locationBlock?.message ?? null,
            cartQty,
            reservedQty: effectiveReserved,
            stockLabel: Number.isFinite(remainingStock) ? `${remainingStock}${effectiveReserved > 0 ? "*" : ""}` : "∞",
            stockTitle: effectiveReserved > 0 ? `${effectiveReserved} unit(s) reserved in active shopping cart(s)` : "",
            canAddToCart: allowed,
            addDisabledReason: buyAddReason({
              allowed,
              locationReason: tradeBlockReason(locationBlock),
              buyingOffReason,
              hasShopper: Boolean(actor),
              hasPayer: Boolean(fundingActor),
              inStock: stockAllowsNext,
              canAfford: canAffordNext
            })
          };
        });
      context.buyPage = this.buyPage;
      context.buyPageStart = filteredBuyItems.length ? pageStart + 1 : 0;
      context.buyPageEnd = Math.min(pageStart + this.buyPageSize, filteredBuyItems.length);
      context.hasPreviousBuyPage = this.buyPage > 1;
      context.hasNextBuyPage = this.buyPage < context.buyPageCount;
      context.previousBuyPage = Math.max(1, this.buyPage - 1);
      context.nextBuyPage = Math.min(context.buyPageCount, this.buyPage + 1);

      context.cartItems = [...this.cart.values()].map(entry => {
        const locationBlock = locationItemBlock(entry.row.rarityKey);
        const canAffordNext = cartTotalBefore + entry.row.buyPriceCp <= availableCurrencyCp;
        const stockAllowsNext = !shop || ShopService.getStock(shop, entry.row) > Math.max(ShopTransactionService.getReserved(shop.id, ShopService.stockKey(entry.row)), entry.quantity);
        const allowed = !locationBlock && context.canBuy && canAffordNext && stockAllowsNext;
        return {
          ...entry.row,
          quantity: entry.quantity,
          stockKey: ShopService.stockKey(entry.row),
          locationBlockReason: locationBlock?.message ?? null,
          canAddToCart: !this.isCheckingOut && allowed,
          increaseDisabledReason: this.isCheckingOut ? null : buyAddReason({
            allowed,
            locationReason: tradeBlockReason(locationBlock),
            buyingOffReason,
            hasShopper: Boolean(actor),
            hasPayer: Boolean(fundingActor),
            inStock: stockAllowsNext,
            canAfford: canAffordNext
          }),
          lineTotalCp: entry.row.buyPriceCp * entry.quantity,
          lineTotal: CurrencyService.formatCp(entry.row.buyPriceCp * entry.quantity)
        };
      });
      context.cartTotalCp = context.cartItems.reduce((sum, entry) => sum + entry.lineTotalCp, 0);
      context.cartTotal = CurrencyService.formatCp(context.cartTotalCp);
      context.cartCount = context.cartItems.reduce((sum, entry) => sum + entry.quantity, 0);
      context.cartRemainingCp = Math.max(0, availableCurrencyCp - context.cartTotalCp);
      context.cartRemaining = CurrencyService.formatCp(context.cartRemainingCp);
      context.buyStepperDisabledReason = this.isCheckingOut ? checkoutStepperReason("buy") : null;
      context.purchaseLabel = this.isCheckingOut ? "Purchasing…" : "Purchase";
      context.purchaseIcon = this.isCheckingOut ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-coins";
      context.purchaseDisabledReason = purchaseButtonReason({
        checkingOut: this.isCheckingOut,
        shopStale,
        placeReason,
        buyingOffReason,
        hasShopper: Boolean(actor),
        hasPayer: Boolean(fundingActor),
        cartCount: context.cartCount,
        canAfford: context.cartTotalCp <= availableCurrencyCp,
        lineReason: context.cartItems.map(entry => tradeBlockReason(locationItemBlock(entry.rarityKey))).find(Boolean) ?? null
      });
      context.canCheckout = !context.purchaseDisabledReason;

      const includedTypes = new Set(this.filters.types.include);
      const excludedTypes = new Set(this.filters.types.exclude);
      const weaponsInScope = !excludedTypes.has("weapon")
        && (!includedTypes.size || includedTypes.has("weapon"));
      context.showSubtypeFilters = Boolean(
        includedTypes.size
        && (!includedTypes.has("weapon") || includedTypes.size > 1)
        && context.buyFacets.subtypes.length
      );
      context.showPropertyFilters = Boolean(
        weaponsInScope && context.buyFacets.properties.length
      );
      context.showWeaponFilters = Boolean(weaponsInScope);
      context.showMasteryFilters = Boolean(
        weaponsInScope && context.buyFacets.masteries.length
      );
      context.attunementAny = !this.filters.attunement;
      context.attunementRequired = this.filters.attunement === "required";
      context.attunementNotRequired = this.filters.attunement === "not-required";
    }

    if (context.isWishlistTab && !shop && !this.isLoadingBuy) {
      const catalog = await CompendiumService.getBuyableCatalog();
      const catalogByUuid = new Map(catalog.map(row => [row.uuid, row]));
      const availableCurrencyCp = fundingActor
        ? CurrencyService.currencyToCp(CurrencyService.getCurrency(fundingActor))
        : 0;
      context.wishlistItems = WishlistService.getEntries(actor).map(saved => {
        const row = catalogByUuid.get(saved.uuid);
        const item = { ...saved, ...(row ?? {}) };
        const locationBlock = row ? locationItemBlock(row.rarityKey) : null;
        const canAfford = Boolean(row && row.buyPriceCp <= availableCurrencyCp);
        const allowed = Boolean(row && context.canBuy && !locationBlock && actor && fundingActor && canAfford);
        const buyDisabledReason = wishlistBuyReason({
          allowed,
          inCatalog: Boolean(row),
          locationReason: tradeBlockReason(locationBlock),
          buyingOffReason,
          hasShopper: Boolean(actor),
          hasPayer: Boolean(fundingActor),
          canAfford
        });
        return {
          ...item,
          isAvailable: Boolean(row && context.canBuy && !locationBlock),
          canBuyNow: !buyDisabledReason,
          buyDisabledReason,
          availabilityLabel: !row ? "Unavailable" : (locationBlock?.shortLabel ?? (!context.canBuy ? "Buying disabled" : (canAfford ? "Available" : "Need more coin")))
        };
      });
      context.wishlistCount = context.wishlistItems.length;
    }

    return context;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const setDisabled = globalThis.game?.modules?.get?.("morelord-core")?.api?.ui?.setDisabled
      ?? globalThis.MorelordCore?.ui?.setDisabled;
    applyDisabledReasons(this.element, setDisabled);
    for(const select of this.element.querySelectorAll('[data-variant-group]'))select.addEventListener('change',()=>{this.variantSelections.set(select.dataset.variantGroup,select.value);void this.render();});
    this._itemLinkController?.abort();
    this._itemLinkController = new AbortController();
    this.element.addEventListener("click", event => {
      const link = event.target.closest("[data-link][data-uuid]");
      if (!link) return;
      event.preventDefault();
      event.stopPropagation();
      void (async () => {
        const uuid = link.dataset.uuid;
        const parsed = parseCompendiumItemUuid(uuid);
        if (parsed?.documentName === "Item") {
          const loaded = await loadAllowedItem(parsed.collection, parsed.documentId);
          if (loaded.status !== "ok") {
            ui.notifications.error("That compendium is not allowed.");
            return;
          }
          openItemPreview(loaded.item);
          return;
        }
        if (parsed && !isPackAllowed(parsed.collection)) {
          ui.notifications.error("That compendium is not allowed.");
          return;
        }
        openItemPreview(await fromUuid(uuid));
      })().catch(error => ui.notifications.error(error.message));
    }, { capture: true, signal: this._itemLinkController.signal });

    for (const select of this.element.querySelectorAll("[data-ml-marketplace-shopper-select], [data-ml-marketplace-funding-select], [data-ml-marketplace-transfer-target]")) {
      decorateActorSelect(select, id => game.actors.get(id)?.uuid);
    }

    if (this.shopId && this.isLoadingBuy && !this._initialShopLoadStarted) {
      this._initialShopLoadStarted = true;
      queueMicrotask(async () => {
        try {
          await CompendiumService.getBuyableCatalog(this.shopSnapshot ?? ShopService.getShop(this.shopId));
        } catch (error) {
          console.error(`[${MODULE_ID}] Failed to load shop catalog`, error);
          ui.notifications.error("Morelord Marketplace could not load this shop's inventory.");
        } finally {
          this.isLoadingBuy = false;
          MorelordMarketplaceApp.shopOpening = false;
          await this.render();
        }
      });
    }

    const shopperSelect = this.element.querySelector("[data-ml-marketplace-shopper-select]");
    shopperSelect?.addEventListener("change", async event => {
      const nextId = event.currentTarget.value || null;
      if (nextId === this.actorId || this.isCheckingOut) return;
      this.actorId = nextId;
      this.actor = nextId ? game.actors.get(nextId) ?? null : null;
      if (!this.fundingActorId || !ActorService.getFundingActors().some(candidate => candidate.id === this.fundingActorId)) {
        this.fundingActorId = ActorService.hasCurrency(this.actor) ? this.actor?.id ?? null : null;
      }
      this.cart.clear();
      this.sellCart.clear();
      this.transferCart.clear();
      await this.syncCartReservation();
      await this.render();
    });

    this.element.querySelector("[data-ml-marketplace-transfer-target]")?.addEventListener("change", async event => {
      if (this.isCheckingOut) return;
      this.transferTargetId = event.currentTarget.value || null;
      await this.render();
    });
    const fundingSelect = this.element.querySelector("[data-ml-marketplace-funding-select]");
    fundingSelect?.addEventListener("change", async event => {
      this.fundingActorId = event.currentTarget.value || null;
      await this.render();
    });

    if (this.isLoadingBuy) return;

    const buyLayout = this.element.querySelector(".ml-marketplace-buy-layout");
    if (!buyLayout) return;

    const searchInput = buyLayout.querySelector("input[name='search']");
    searchInput?.addEventListener("keydown", async event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      event.stopPropagation();
      this.filters.search = searchInput.value ?? "";
      this.buyPage = 1;
      await this.render();
    });

    for (const input of buyLayout.querySelectorAll("[data-filter-control]")) {
      input.addEventListener("change", async event => {
        event.preventDefault();
        event.stopPropagation();
        this.readSimpleBuyFilters(buyLayout);
        this.buyPage = 1;
        await this.render();
      });
    }
  }

  getFundingActor() {
    return ActorService.getFundingActors().find(actor => actor.id === this.fundingActorId) ?? null;
  }

  sortSellItems(items) {
    return [...items].sort((left, right) => String(left.name ?? "").localeCompare(String(right.name ?? ""), undefined, { numeric: true, sensitivity: "base" }));
  }

  hasActiveBuyFilters() {
    const facetActive = facet =>
      facet.include.length > 0 || facet.exclude.length > 0;

    return Boolean(
      this.filters.search
      || facetActive(this.filters.types)
      || facetActive(this.filters.rarities)
      || facetActive(this.filters.sources)
      || facetActive(this.filters.subtypes)
      || facetActive(this.filters.weaponCategories)
      || facetActive(this.filters.weaponRanges)
      || facetActive(this.filters.properties)
      || facetActive(this.filters.masteries)
      || this.filters.attunement
      || this.filters.affordableOnly
      || this.filters.minPrice !== ""
      || this.filters.maxPrice !== ""
    );
  }

  readSimpleBuyFilters(container) {
    this.filters = {
      ...this.filters,
      search: container.querySelector("[name='search']")?.value ?? "",
      attunement: container.querySelector("[name='attunement']:checked")?.value ?? "",
      minPrice: container.querySelector("[name='minPrice']")?.value ?? "",
      maxPrice: container.querySelector("[name='maxPrice']")?.value ?? ""
    };
  }

  cycleFacet(group, value) {
    const facet = this.filters[group];
    if (!facet || !value) return;

    const include = new Set(facet.include);
    const exclude = new Set(facet.exclude);

    if (!include.has(value) && !exclude.has(value)) {
      include.add(value);
    } else if (include.has(value)) {
      include.delete(value);
      exclude.add(value);
    } else {
      exclude.delete(value);
    }

    this.filters[group] = {
      include: [...include],
      exclude: [...exclude]
    };

    if (group === "types") {
      this.filters.subtypes = this.getEmptyFacet();
      this.filters.weaponCategories = this.getEmptyFacet();
      this.filters.weaponRanges = this.getEmptyFacet();
      this.filters.properties = this.getEmptyFacet();
      this.filters.masteries = this.getEmptyFacet();
    }
    this.buyPage = 1;
  }

  static async switchTab(event, target) {
    event.preventDefault();

    if (this.isLoadingBuy) return;

    const nextTab = target.dataset.tab;
    if (this.shopId && nextTab === "transfer") return;

    if (nextTab !== "buy" && nextTab !== "wishlist") {
      this.activeTab = nextTab;
      await this.render();
      return;
    }

    this.activeTab = nextTab;
    this.isLoadingBuy = true;

    // Render the loading state immediately before processing the catalog.
    await this.render();

    try {
      await CompendiumService.getBuyableCatalog(this.shopId ? (this.shopSnapshot ?? ShopService.getShop(this.shopId)) : null);
    } catch (error) {
      console.error(`[${MODULE_ID}] Failed to load the Buy catalog`, error);
      ui.notifications.error(
        "Morelord Marketplace could not load the available items."
      );
    } finally {
      this.isLoadingBuy = false;
      await this.render();
    }
  }

  static async addTransfer(event, target) {
    event.preventDefault();
    if (this.isCheckingOut) return;
    const id = target.dataset.itemId, item = TransferService.items(this.actor).find(item => item.id === id);
    if (!item) return;
    const requested = target.dataset.all || (item.type === "container" && TransferService.contents(this.actor, id).length) ? item.system.quantity : 1;
    if (!Number.isInteger(requested) || requested < 1) return;
    this.transferCart.set(id, Math.min(item.system.quantity, (this.transferCart.get(id) ?? 0) + requested));
    await this.render();
  }

  static async adjustCartQuantity(event, target) {
    event.preventDefault();
    if (this.isCheckingOut) return;
    const { cartType, stockKey, itemId } = target.dataset;
    const delta = Number(target.dataset.delta);
    if (![-1, 0, 1].includes(delta) || !["buy", "sell", "transfer"].includes(cartType)) return;
    const cart = cartType === "buy" ? this.cart : cartType === "sell" ? this.sellCart : this.transferCart;
    const key = cartType === "buy" ? stockKey : itemId;
    const entry = cart.get(key);
    if (!entry) return;
    if (delta === 0) {
      cart.delete(key);
      if (cartType === "buy") await this.syncCartReservation();
      await this.render();
    } else if (cartType === "transfer") {
      await MorelordMarketplaceApp.adjustTransferQuantity.call(this, event, target);
    } else if (cartType === "sell") {
      await MorelordMarketplaceApp[delta > 0 ? "addSellToCart" : "removeSellFromCart"].call(this, event, target);
    } else {
      await MorelordMarketplaceApp[delta > 0 ? "addToCart" : "removeFromCart"].call(this, event, { dataset: { cartKey: key, packId: entry.row.packId, documentId: entry.row.documentId } });
    }
  }

  static async clearTransfer(event) {
    event.preventDefault();
    if (this.isCheckingOut) return;
    this.transferCart.clear();
    await this.render();
  }

  static async adjustTransferQuantity(event, target) {
    event.preventDefault();
    if (this.isCheckingOut) return;
    const id = target.dataset.itemId, current = this.transferCart.get(id), item = this.actor?.items.get(id);
    const delta = Number(target.dataset.delta);
    if (!item || !current || ![-1, 1].includes(delta)) return;
    const quantity = item.type === "container" && TransferService.contents(this.actor, id).length
      ? (delta < 0 ? 0 : item.system.quantity) : Math.max(0, Math.min(item.system.quantity, current + delta));
    if (quantity) this.transferCart.set(id, quantity);
    else this.transferCart.delete(id);
    await this.render();
  }

  static async checkoutTransfer(event) {
    event.preventDefault();
    if (this.isCheckingOut || !this.actor || !this.transferTargetId || !this.transferCart.size) return;
    const data = { actorId: this.actor.id, targetId: this.transferTargetId, items: [...this.transferCart].map(([itemId, quantity]) => ({ itemId, quantity })) };
    this.isCheckingOut = true;
    try {
      await this.render();
      const result = await TransferService.checkout(data);
      if (result?.status !== "completed") throw new Error("The transfer could not be confirmed. Ask the GM to review the inventories before retrying.");
      this.transferCart.clear();
      if (result.warning) ui.notifications.warn(result.warning);
      else ui.notifications.info("Items transferred.");
    } catch (error) {
      ui.notifications.error(error.message ?? "The transfer failed.");
    } finally {
      this.isCheckingOut = false;
      await this.render();
    }
  }

  static async sellOne(event, target) {
    return MorelordMarketplaceApp.addSellToCart.call(this, event, target);
  }

  static async sellAll(event, target) {
    const itemId = target.dataset.itemId;
    const item = this.actor?.items.get(itemId);
    const quantity = item?.system.quantity ?? 1;
    await MorelordMarketplaceApp.addSellToCart.call(this, event, target, Number(quantity));
  }

  static async addSellToCart(event, target, requestedQuantity = 1) {
    event?.preventDefault?.();
    if (!this.actor) return;
    const itemId = target.dataset.itemId;
    const shop = this.shopId ? this.shopSnapshot : null;
    const rows = await ActorService.getSellableItems(this.actor, { shop });
    const row = rows.find(entry => entry.ownedItemId === itemId);
    if (!row) return;
    const locationBlock = LocationTradeService.block({ shop, rarity: row.rarity, shopAllowsItem: true });
    if (locationBlock) {
      ui.notifications.warn(locationBlock.message);
      return;
    }
    const current = this.sellCart.get(itemId) ?? { row, quantity: 0 };
    const quantity = Math.min(row.quantity, current.quantity + Number(requestedQuantity || 1));
    this.sellCart.set(itemId, { row, quantity });
    await this.render();
  }

  static async removeSellFromCart(event, target) {
    event.preventDefault();
    const itemId = target.dataset.itemId;
    const current = this.sellCart.get(itemId);
    if (!current) return;
    if (current.quantity <= 1) this.sellCart.delete(itemId);
    else this.sellCart.set(itemId, { ...current, quantity: current.quantity - 1 });
    await this.render();
  }

  static async clearSellCart(event) {
    event.preventDefault();
    this.sellCart.clear();
    await this.render();
  }

  static async checkoutSellCart(event) {
    event.preventDefault();
    if (this.isCheckingOut || !this.actor || !this.sellCart.size) return;
    this.isCheckingOut = true;
    await this.render();
    try {
      const result = await ActorService.sellCart(this.actor, [...this.sellCart.values()].map(entry => ({
        itemId: entry.row.ownedItemId,
        quantity: entry.quantity
      })), { shop: this.shopId ? this.shopSnapshot : null });
      if (result?.status === "blocked") {
        if (result.error) ui.notifications.warn(result.error);
      } else if (result?.status === "completed" || result?.status === "pending") this.sellCart.clear();
    } catch (error) {
      console.error(`[${MODULE_ID}] Sell cart checkout failed`, error);
      ui.notifications.error(error?.message ?? "The sell cart could not be completed. No changes were kept.");
    } finally {
      this.isCheckingOut = false;
    }
    await this.render();
  }

  static async buyItem(event, target) {
    if (this.isLoadingBuy) return;
    return MorelordMarketplaceApp.addToCart.call(this, event, target);
  }

  static async addToWishlist(event, target) {
    event?.preventDefault?.();
    if (!this.actor) {
      ui.notifications.warn("Select who is shopping before adding an item to a wishlist.");
      return;
    }
    const catalog = await CompendiumService.getBuyableCatalog(this.shopId ? (this.shopSnapshot ?? ShopService.getShop(this.shopId)) : null);
    const row = catalog.find(entry => entry.packId === target.dataset.packId && entry.documentId === target.dataset.documentId);
    if (!row) return;
    const added = await WishlistService.add(row, this.actor);
    ui.notifications.info(added ? `${row.name} added to ${this.actor.name}'s wishlist.` : `${row.name} is already on ${this.actor.name}'s wishlist.`);
    await this.render();
  }

  static async removeFromWishlist(event, target) {
    event?.preventDefault?.();
    await WishlistService.remove(target.dataset.uuid, this.actor);
    await this.render();
  }

  static async addToCart(event, target) {
    event?.preventDefault?.();
    const shop = this.shopId ? (this.shopSnapshot ?? ShopService.getShop(this.shopId)) : null;
    const catalog = await CompendiumService.getBuyableCatalog(shop);
    const row = catalog.find(entry => entry.packId === target.dataset.packId && entry.documentId === target.dataset.documentId);
    if (!row || (shop && !ShopService.isInStock(shop, row))) return;

    const locationBlock = LocationTradeService.block({
      shop,
      rarity: row.rarityKey,
      shopAllowsItem: true
    });
    if (locationBlock) {
      ui.notifications.warn(locationBlock.message);
      return;
    }

    const key = ShopService.stockKey(row);
    const current = this.cart.get(key) ?? { row, quantity: 0 };
    const stock = shop ? ShopService.getStock(shop, row) : Infinity;
    const sharedReserved = shop ? ShopTransactionService.getReserved(shop.id, key) : 0;
    const effectiveReserved = Math.max(sharedReserved, current.quantity);
    if (Number.isFinite(stock) && effectiveReserved >= stock) {
      ui.notifications.warn("That shop does not have any more unreserved stock of this item.");
      return;
    }

    const fundingActor = this.getFundingActor();
    if (!this.actor || !fundingActor) {
      ui.notifications.warn("Select both a shopper and a source of purchase funds first.");
      return;
    }
    const availableCp = CurrencyService.currencyToCp(CurrencyService.getCurrency(fundingActor));
    const cartCp = [...this.cart.values()].reduce((sum, entry) => sum + entry.row.buyPriceCp * entry.quantity, 0);
    if (cartCp + row.buyPriceCp > availableCp) {
      ui.notifications.warn("You cannot afford to add that item to your cart.");
      return;
    }

    this.cart.set(key, { row, quantity: current.quantity + 1 });
    await this.syncCartReservation();
    await this.render();
  }

  static async removeFromCart(event, target) {
    event.preventDefault();
    const key = target.dataset.cartKey;
    const current = this.cart.get(key);
    if (!current) return;
    if (current.quantity <= 1) this.cart.delete(key);
    else this.cart.set(key, { ...current, quantity: current.quantity - 1 });
    await this.syncCartReservation();
    await this.render();
  }

  static async clearCart(event) {
    event.preventDefault();
    this.cart.clear();
    await this.syncCartReservation();
    await this.render();
  }

  static async checkoutCart(event) {
    event.preventDefault();
    if (this.isCheckingOut) return;

    const shop = this.shopId ? (this.shopSnapshot ?? ShopService.getShop(this.shopId)) : null;
    const fundingActor = this.getFundingActor();
    if (!this.actor || !fundingActor || !this.cart.size) return;

    const requestItems = [...this.cart.values()].map(entry => ({
      packId: entry.row.packId,
      documentId: entry.row.documentId,
      quantity: entry.quantity,
      priceCp: entry.row.buyPriceCp
    }));

    this.isCheckingOut = true;
    await this.render();

    let result;
    try {
      result = shop
        ? await ShopTransactionService.checkout({
          shopId: shop.id,
          actorId: this.actor.id,
          fundingActorId: fundingActor.id,
          items: requestItems,
          expectedRevision: this.shopRevision
        })
        : await CompendiumService.buyCart({ actor: this.actor, fundingActor, items: requestItems });
    } catch (error) {
      console.error(`[${MODULE_ID}] Buy cart checkout failed`, error);
      result = { ok: false, error: error?.message ?? "The cart purchase failed." };
    } finally {
      this.isCheckingOut = false;
    }

    if (!result?.ok) {
      if (result?.status === "blocked" && result.error) ui.notifications.warn(result.error);
      else ui.notifications.error(result?.error ?? "The cart purchase failed. No changes were kept.");
      await this.render();
      return;
    }

    this.cart.clear();
    await this.syncCartReservation();
    if (this.shopSnapshot) {
      this.shopSnapshot.stock = foundry.utils.deepClone(result.stock ?? this.shopSnapshot.stock ?? {});
      this.shopSnapshot.revision = Number(result.shopRevision ?? this.shopRevision ?? 1);
      this.shopRevision = Number(this.shopSnapshot.revision ?? 1);
    }
    try {
      // Global marketplace purchases post their transaction card inside
      // CompendiumService. Shop purchases return their resolved item lines here.
      if (shop) {
        await TransactionService.postCartPurchase({
          actor: this.actor,
          fundingActor,
          shop,
          items: result.items ?? []
        });
      }

      if (result.status !== "pending") {
        const purchasedItems = result.items?.length ? result.items : requestItems;
        const quantity = purchasedItems.reduce((sum, line) => sum + Number(line.quantity ?? 0), 0);
        const source = shop?.name ?? "the global marketplace";
        ui.notifications.info(`Purchased ${quantity} item(s) from ${source}.`);
      }
    } catch (error) {
      console.error(`[${MODULE_ID}] Purchase completed, but its confirmation could not be displayed`, error);
      ui.notifications.warn("The purchase completed, but its confirmation could not be displayed.");
    } finally {
      // Always replace the rendered checkout state, even when confirmation UI fails.
      await this.render();
    }
  }

  static async changeBuyPage(event, target) {
    event.preventDefault();
    const page = Number(target.dataset.page);
    if (!Number.isInteger(page) || page < 1) return;
    this.buyPage = page;
    await this.render();
  }

  static async manageShops(event) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) {
      ui.notifications.warn("Shop Manager requires the Marketplace Shop Manager premium feature.");
      return;
    }
    new MorelordShopManagerApp({ shopId: this.shopId }).render(true);
  }

  static manageLocations(event) {
    event.preventDefault();
    const locations = game.modules.get("morelord-core")?.api?.locations
      ?? globalThis.MorelordCore?.locations;
    if (typeof locations?.open !== "function") {
      ui.notifications.warn("Morelord Locations is unavailable. Update and enable Morelord Core.");
      return;
    }
    return locations.open();
  }

  static async refreshShop(event) {
    event?.preventDefault?.();
    if (!this.shopId || this.isLoadingBuy || this.isCheckingOut) return;
    const latest = ShopService.getShop(this.shopId);
    if (!latest) {
      ui.notifications.error("This shop no longer exists.");
      return;
    }
    this.cart.clear();
    await this.syncCartReservation();
    this.shopSnapshot = foundry.utils.deepClone(latest);
    this.shopRevision = Number(latest.revision ?? 1);
    this.isLoadingBuy = true;
    await this.render();
    try {
      CompendiumService.clearCatalogCache();
      await CompendiumService.getBuyableCatalog(this.shopSnapshot);
    } finally {
      this.isLoadingBuy = false;
      await this.render();
    }
  }

  static async cycleFacetFilter(event, target) {
    event.preventDefault();
    if (this.isLoadingBuy) return;

    const group = target.dataset.filterGroup;
    const value = target.dataset.filterValue;
    this.cycleFacet(group, value);
    await this.render();
  }

  static async toggleAffordable(event) {
    event.preventDefault();
    if (this.isLoadingBuy) return;

    this.filters.affordableOnly = !this.filters.affordableOnly;
    this.buyPage = 1;
    await this.render();
  }

  static async clearSearch(event) {
    event.preventDefault();
    if (this.isLoadingBuy) return;

    this.filters.search = "";
    this.buyPage = 1;
    await this.render();
  }

  static async clearBuyFilters(event) {
    event.preventDefault();
    if (this.isLoadingBuy) return;

    this.filters = this.getEmptyFilters();
    this.buyPage = 1;
    await this.render();
  }
}
