import { confirm } from "../../../morelord-core/scripts/ui/confirm-dialog.js";
import { ItemPickerApp } from "../../../morelord-core/scripts/ui/item-picker-app.js";
import { renderPreservingScroll } from "../../../morelord-core/scripts/ui/scroll-preservation.js";
import { MODULE_ID } from "../constants.js";
import { ShopService } from "../services/shop-service.js";
import { CompendiumService } from "../services/compendium-service.js";
import { isUuidAllowed } from "../services/configured-sources.js";
import { EntitlementService } from "../services/entitlement-service.js";
import { ShopTransactionService } from "../services/shop-transaction-service.js";
import { SHOP_ITEM_OPTIONS, ShopProfileModel, getItemTypesForOptions } from "../models/shop-profile.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class MorelordShopManagerApp extends HandlebarsApplicationMixin(ApplicationV2) {
  render(...args) {
    return renderPreservingScroll(this, () => super.render(...args), { positions: this.panelScrollPositions });
  }
  static DEFAULT_OPTIONS = {
    id: "morelord-marketplace-shops",
    classes: ["ml-window", "ml-marketplace-module", "ml-marketplace-shop-manager"],
    tag: "section",
    window: { title: "Marketplace Shops", icon: "fa-solid fa-store", resizable: true },
    position: { width: 1240, height: 820 },
    actions: {
      openDocumentation: async () => (await import("./marketplace-app.js")).MorelordMarketplaceApp.openDocumentation(),
      newShop: MorelordShopManagerApp.newShop,
      createShop: MorelordShopManagerApp.createShop,
      createPrefabShop: MorelordShopManagerApp.createPrefabShop,
      selectShop: MorelordShopManagerApp.selectShop,
      saveShop: MorelordShopManagerApp.saveShop,
      deleteShop: MorelordShopManagerApp.deleteShop,
      placeShop: MorelordShopManagerApp.placeShop,
      restockShop: MorelordShopManagerApp.restockShop,
      browseImage: MorelordShopManagerApp.browseImage,
      exportShop: MorelordShopManagerApp.exportShop,
      importShop: MorelordShopManagerApp.importShop,
      openInventoryLookup: MorelordShopManagerApp.openInventoryLookup,
      adjustInventoryQuantity: MorelordShopManagerApp.adjustInventoryQuantity,
      removePurchaseItem: MorelordShopManagerApp.removePurchaseItem,
      removeInventoryItem: MorelordShopManagerApp.removeInventoryItem
    }
  };

  static PARTS = {
    main: { template: `modules/${MODULE_ID}/templates/shop-manager.hbs` }
  };

  constructor(options = {}) {
    super(options.newShop ? { ...options, id: "morelord-marketplace-new-shop", window: { title: "New Shop" } } : options);
    this.isNewShop = options.newShop === true;
    this.onCreated = options.onCreated;
    this.selectedShopId = options.shopId ?? ShopService.getShops()[0]?.id ?? null;
    this.isWorking = false;
    this.workingMessage = "";
    this.draftShop = this.isNewShop ? ShopProfileModel.create({ type: "general" }) : null;
    if (this.draftShop) this.selectedShopId = this.draftShop.id;
    this.panelScrollPositions = new Map();
  }

  async _prepareContext() {
    const shops = ShopService.getShops();
    const selected = this.draftShop?.id === this.selectedShopId
      ? ShopService.normalizeShop(this.draftShop)
      : ShopService.getShop(this.selectedShopId) ?? shops[0] ?? null;
    if (selected && !this.selectedShopId) this.selectedShopId = selected.id;

    let prefabs = [];
    try {
      if (this.isNewShop) prefabs = await ShopService.getPrefabStores();
    } catch (error) {
      console.warn(`[${MODULE_ID}] Unable to load prefab shops`, error);
    }

    const itemTypeOptions = Object.entries(SHOP_ITEM_OPTIONS).map(([key, option]) => ({ key, label: option.label }));
    const rarityOptions = ["common", "uncommon", "rare", "veryrare", "legendary", "artifact"];
    const locationApi = ShopService.getLocationApi();
    const locations = locationApi?.list?.() ?? [];
    const checked = (values, key) => values?.includes(key);
    let inventory = [];
    if (selected) {
      const catalog = await CompendiumService.getBuyableCatalog(selected);
      inventory = catalog
        .filter(row => ShopService.isInStock(selected, row) || selected.inventoryOverrides.included.includes(row.uuid))
        .map(row => {
          const quantity = ShopService.getStock(selected, row);
          return { ...row, stockKey: ShopService.stockKey(row), quantity, quantityLabel: Number.isFinite(quantity) ? quantity : "∞", finite: Number.isFinite(quantity), isManualStock: selected.inventoryOverrides.limited.includes(row.uuid) };
        });

    }

    const purchaseCatalog = selected?.purchaseItems.length
      ? new Map((await CompendiumService.getInventorySearchCatalog()).map(row => [row.uuid, row]))
      : new Map();

    const shopCards = shops.map(shop => {
      const preset = ShopService.getPresets().find(entry => entry.key === shop.type);
      const modeLabels = { unlimited: "Unlimited", limited: "Limited", hybrid: "Hybrid" };
      const tags = [
        { label: modeLabels[shop.inventoryMode] ?? "Hybrid", icon: shop.inventoryMode === "unlimited" ? "fa-infinity" : shop.inventoryMode === "limited" ? "fa-boxes-stacked" : "fa-layer-group" },
        ...(shop.allowBuying ? [{ label: "Buy", icon: "fa-cart-shopping" }] : []),
        ...(shop.allowSelling ? [{ label: "Sell", icon: "fa-coins" }] : [])
      ];
      return {
        ...shop,
        selected: shop.id === selected?.id,
        typeLabel: shop.prefabId
          ? "Prefab Store"
          : (preset?.label ?? (shop.type ? shop.type.charAt(0).toUpperCase() + shop.type.slice(1) : "Custom")),
        tags
      };
    });

    return {
      isNewShop: this.isNewShop,
      premiumAllowed: EntitlementService.hasShopManager(),
      shops: shopCards,
      selected: selected ? {
        ...selected,
        effectiveCapability: ShopService.getEffectiveCapability(selected),
        locations: [
          { id: "", name: "No shared Location", selected: !selected.locationId },
          ...locations.map(location => ({ ...location, selected: location.id === selected.locationId }))
        ],
        capabilityTiers: [
          { key: "", label: "Inherit from Location", selected: !selected.capabilityTier },
          ...(locationApi?.capabilityTiers ?? ["common", "uncommon", "rare", "veryRare", "legendary"]).map(key => ({
            key,
            label: key === "veryRare" ? "Very Rare" : key.charAt(0).toUpperCase() + key.slice(1),
            selected: key === selected.capabilityTier
          }))
        ],
        isDraft: selected.id === this.draftShop?.id,
        itemTypeOptions: itemTypeOptions.map(option => ({ ...option, checked: checked(selected.itemOptions, option.key) })),
        rarityOptions: rarityOptions.map(key => ({ key, checked: checked((selected.rarities ?? []).map(ShopService.normalizeRarity), key), label: key === "veryrare" ? "Very Rare" : key.charAt(0).toUpperCase() + key.slice(1) })),
        reputations: ShopService.getReputationTiers().map(tier => ({ ...tier, selected: tier.key === selected.reputation })),
        stockPlans: [
          { key: "manual", label: "Manually added items only" },
          { key: "unlimited", label: "Unlimited catalog" },
          { key: "limited", label: "Random stock" },
          { key: "hybrid", label: "Unlimited common + random rarer stock" },
          ...(!selected.manualInventoryOnly && selected.inventoryMode !== "unlimited" && !selected.randomInventory?.enabled
            ? [{ key: "existing", label: "Keep existing stock (previous setup)" }] : [])
        ].map(plan => ({ ...plan, selected: plan.key === (selected.manualInventoryOnly ? "manual" : selected.inventoryMode === "unlimited" ? "unlimited" : selected.randomInventory?.enabled ? selected.inventoryMode : "existing") })),
        purchaseItems: selected.purchaseItems
          .filter(item => isUuidAllowed(item.uuid) && purchaseCatalog.has(item.uuid))
          .map(item => ({ ...item, ...purchaseCatalog.get(item.uuid) })),
        inventory,
        inventoryCount: inventory.length
      } : null,
      presets: ShopService.getPresets(),
      prefabs: prefabs.map(prefab => ({
        id: prefab.id,
        name: prefab.name,
        shopkeeper: prefab.shopkeeper,
        matchedCount: prefab.matchedCount,
        totalItems: prefab.totalItems,
        source: prefab.source,
        page: prefab.page
      })),
      isWorking: this.isWorking,
      workingMessage: this.workingMessage || "Working…",

    };
  }

  _form() {
    return this.element?.querySelector("form[data-shop-form]");
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const plan = this.element.querySelector('[name="stockPlan"]');
    const update = () => {
      const key = plan.value;
      this.element.querySelector('[data-random-stock]').hidden = !["limited", "hybrid"].includes(key);
      this.element.querySelector('[name="stockCommon"]').closest('label').hidden = key === "hybrid";
    };
    if (plan) { plan.addEventListener("change", update); update(); }
    for (const name of ["excludeMagical", "exclusivelyMagical"]) {
      this.element.querySelector(`[name="${name}"]`)?.addEventListener("change", event => {
        if (event.currentTarget.checked) this.element.querySelector(`[name="${name === "excludeMagical" ? "exclusivelyMagical" : "excludeMagical"}"]`).checked = false;
      });
    }
  }

  static async newShop(event) {
    event.preventDefault();
    if (!game.user.isGM || !EntitlementService.hasShopManager() || this.isWorking) return;
    if (this.newShopWindow?.rendered) return this.newShopWindow.bringToFront();
    this.newShopWindow = new MorelordShopManagerApp({ newShop: true, onCreated: async shop => {
      this.selectedShopId = shop.id;
      await this.render();
    } });
    await this.newShopWindow.render(true);
  }

  static async createShop(event, target) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) { ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement."); return; }
    if (this.isWorking) return;

    const type = target.dataset.shopType ?? "general";
    const preset = ShopService.getPresets().find(entry => entry.key === type);
    this.draftShop = ShopProfileModel.create({ name: preset?.label, type });
    this.selectedShopId = this.draftShop.id;
    CompendiumService.clearCatalogCache();
    await this.render();
  }

  static async createPrefabShop(event, target) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) {
      ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement.");
      return;
    }
    if (this.isWorking) return;

    const prefabId = target.dataset.prefabId;
    if (!prefabId) return;

    this.isWorking = true;
    this.workingMessage = "Creating prefab store…";
    await this.render();

    try {
      const shop = await ShopService.createPrefabShop(prefabId, { save: false });
      this.draftShop = shop;
      this.selectedShopId = shop.id;
      CompendiumService.clearCatalogCache();
    } catch (error) {
      console.error(`[${MODULE_ID}] Failed to create prefab shop`, error);
      ui.notifications.error(error?.message ?? "Morelord Marketplace could not create that prefab store.");
    } finally {
      this.isWorking = false;
      this.workingMessage = "";
      await this.render();
    }
  }

  static async selectShop(event, target) {
    event.preventDefault();
    if (this.isWorking) return;
    this.draftShop = null;
    this.selectedShopId = target.dataset.shopId;
    await this.render();
  }

  static async saveShop(event) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) { ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement."); return; }
    if (this.isWorking) return;
    const form = this._form();
    const shop = this.draftShop?.id === this.selectedShopId
      ? foundry.utils.deepClone(this.draftShop)
      : ShopService.getShop(this.selectedShopId);
    if (!form || !shop) return;
    const isDraft = shop.id === this.draftShop?.id;

    const data = new FormData(form);
    shop.name = String(data.get("name") ?? shop.name).trim() || shop.name;
    shop.img = String(data.get("img") ?? shop.img).trim() || shop.img;
    shop.reputation = String(data.get("reputation") ?? "neutral");
    shop.locationId = String(data.get("locationId") ?? "").trim() || null;
    shop.capabilityTier = String(data.get("capabilityTier") ?? "").trim() || null;
    const stockPlan = String(data.get("stockPlan") ?? "existing");
    shop.manualInventoryOnly = stockPlan === "manual";
    if (["unlimited", "limited", "hybrid"].includes(stockPlan)) shop.inventoryMode = stockPlan;
    shop.buyModifier = Number(data.get("buyModifier") ?? 1);
    shop.sellModifier = Number(data.get("sellModifier") ?? 0.5);
    shop.allowBuying = data.get("allowBuying") === "on";
    shop.allowSelling = data.get("allowSelling") === "on";
    shop.exclusivelyMagical = data.get("exclusivelyMagical") === "on";
    shop.excludeMagical = !shop.exclusivelyMagical && data.get("excludeMagical") === "on";
    shop.itemOptions = data.getAll("itemOptions").map(String);
    shop.itemTypes = getItemTypesForOptions(shop.itemOptions);
    shop.rarities = data.getAll("rarities").map(String);
    shop.randomInventory = {
      ...(shop.randomInventory ?? {}),
      enabled: ["limited", "hybrid"].includes(stockPlan) || (["manual", "existing"].includes(stockPlan) && shop.randomInventory?.enabled === true),
      allowDuplicates: false,
      counts: {
        common: Number(data.get("stockCommon") ?? 0),
        uncommon: Number(data.get("stockUncommon") ?? 0),
        rare: Number(data.get("stockRare") ?? 0),
        veryrare: Number(data.get("stockVeryrare") ?? 0),
        legendary: Number(data.get("stockLegendary") ?? 0)
      }
    };

    const saved = await ShopService.saveShop(shop, { bumpRevision: !isDraft });
    this.draftShop = null;
    await ShopService.syncShopIdentity(saved);
    CompendiumService.clearCatalogCache();
    if (isDraft) {
      const catalog = await CompendiumService.getBuyableCatalog(saved);
      await ShopService.restock(saved.id, catalog);
      CompendiumService.clearCatalogCache();
    }
    ShopTransactionService.broadcastInventoryChanged(saved.id);
    ui.notifications.info(isDraft ? `${shop.name} created.` : `${shop.name} saved.`);
    if (isDraft && this.isNewShop) {
      await this.onCreated?.(ShopService.getShop(saved.id));
      await this.close();
      return;
    }
    await this.render();
  }

  static async deleteShop(event) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) { ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement."); return; }
    if (this.isWorking) return;
    const shop = ShopService.getShop(this.selectedShopId);
    if (!shop) return;
    const confirmed = await confirm({
      title: "Delete Shop", danger: true,
      content: `<p>Delete <strong>${foundry.utils.escapeHTML(shop.name)}</strong> and its shop actor/tokens?</p>`
    });
    if (!confirmed) return;
    await ShopService.deleteShop(shop.id);
    this.selectedShopId = ShopService.getShops()[0]?.id ?? null;
    CompendiumService.clearCatalogCache();
    await this.render();
  }

  static async placeShop(event) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) { ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement."); return; }
    if (this.isWorking) return;
    const token = await ShopService.placeShopOnScene(this.selectedShopId);
    if (token) ui.notifications.info("Shop placed at the center of the current scene. Move the token where you want it.");
    await this.render();
  }

  static async restockShop(event) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) { ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement."); return; }
    if (this.isWorking) return;
    // Restock the configuration currently visible in the editor. This avoids
    // rerolling the previously saved mode/counts when the GM adjusted them and
    // clicked Restock Now without clicking Save first.
    await MorelordShopManagerApp.saveShop.call(this, event);
    const shop = ShopService.getShop(this.selectedShopId);
    if (!shop) return;
    const catalog = await CompendiumService.getBuyableCatalog(shop);
    const restocked = await ShopService.restock(shop.id, catalog);
    ShopTransactionService.broadcastInventoryChanged(shop.id);
    if (restocked?.inventoryMode === "unlimited" && !restocked.manualInventoryOnly) {
      ui.notifications.warn(`${shop.name} uses an unlimited catalog, so restocking does not change its ${catalog.length} listings. Choose Limited or Hybrid inventory to rotate stock.`);
    } else {
      ui.notifications.info(`${shop.name} restocked.`);
    }
    await this.render();
  }

  static async browseImage(event, target) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) { ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement."); return; }
    if (this.isWorking) return;

    const form = this._form();
    const input = form?.querySelector('input[name="img"]');
    if (!input) return;

    const FilePicker = foundry.applications.apps.FilePicker;
    const picker = new FilePicker({
      type: "image",
      current: input.value || "",
      callback: path => {
        input.value = path;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await picker.render(true);
  }

  static async exportShop(event) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) {
      ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement.");
      return;
    }
    const shop = ShopService.getShop(this.selectedShopId);
    if (!shop) return;
    const payload = ShopService.getPortableDefinition(shop);
    const text = JSON.stringify(payload, null, 2);
    const slug = String(shop.name ?? "shop").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "shop";
    const filename = `morelord-marketplace-shop-${slug}.json`;
    const save = foundry.utils.saveDataToFile ?? globalThis.saveDataToFile;
    if (typeof save === "function") {
      save(text, "application/json", filename);
      return;
    }
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  static async importShop(event) {
    event.preventDefault();
    if (!EntitlementService.hasShopManager()) {
      ui.notifications.warn("Shop Manager requires a premium Marketplace entitlement.");
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      this.isWorking = true;
      this.workingMessage = "Importing shop…";
      await this.render();
      try {
        const data = JSON.parse(await file.text());
        const shop = await ShopService.importPortableDefinition(data);
        this.selectedShopId = shop.id;
        CompendiumService.clearCatalogCache();
        ui.notifications.info(`${shop.name} imported.`);
      } catch (error) {
        console.error(`[${MODULE_ID}] Failed to import shop`, error);
        ui.notifications.error(error?.message ?? "Marketplace could not import that shop definition.");
      } finally {
        this.isWorking = false;
        this.workingMessage = "";
        await this.render();
      }
    }, { once: true });
    input.click();
  }

  static async openInventoryLookup(event, target) {
    event.preventDefault();
    if (!game.user.isGM || !EntitlementService.hasShopManager() || this.isWorking) return;
    await MorelordShopManagerApp.saveShop.call(this, event);
    const shopId = this.selectedShopId;
    const purchase = target?.dataset.lookupTarget === "purchase";
    await this.itemPicker?.close();
    this.itemPicker = new ItemPickerApp({
      window: { title: purchase ? "Add a Purchase Item" : "Add Shop Inventory" },
      onSelect: async item => {
        if (!game.user.isGM || !EntitlementService.hasShopManager()) throw new Error("Shop Manager access is required.");
        const shop = ShopService.getShop(shopId);
        if (!shop) throw new Error("This shop no longer exists.");
        const row = (await CompendiumService.getInventorySearchCatalog()).find(entry => entry.uuid === item.uuid);
        if (!row) throw new Error("That item is not available in the Marketplace catalog.");
        if (purchase) {
          if (!shop.purchaseItems.some(entry => entry.uuid === row.uuid)) {
            shop.purchaseItems.push({ uuid: row.uuid, name: row.name, type: row.typeKey, img: row.img });
            await ShopService.saveShop(shop, { bumpRevision: true });
          }
        } else {
          if ((shop.excludeMagical && ShopService.hasMagicalProperty(row)) || (shop.exclusivelyMagical && !ShopService.hasMagicalProperty(row))) throw new Error("That item does not match this shop's magical item policy.");
          await ShopService.addInventoryItem(shopId, row, 1);
        }
        CompendiumService.clearCatalogCache();
        ShopTransactionService.broadcastInventoryChanged(shopId);
        ui.notifications.info(purchase ? `${row.name} added to the items this shop will buy.` : `${row.name} added to the shop with quantity 1.`);
        await this.render();
      }
    });
    await this.itemPicker.render(true);
  }

  async close(options = {}) {
    await this.itemPicker?.close();
    await this.newShopWindow?.close();
    return super.close(options);
  }

  static async removePurchaseItem(event, target) {
    event.preventDefault();
    if (!game.user.isGM || !EntitlementService.hasShopManager()) return;
    const shop = ShopService.getShop(this.selectedShopId);
    if (!shop) return;
    shop.purchaseItems = shop.purchaseItems.filter(item => item.uuid !== target.dataset.itemUuid);
    await ShopService.saveShop(shop, { bumpRevision: true });
    ShopTransactionService.broadcastInventoryChanged(shop.id);
    await this.render();
  }

  static async adjustInventoryQuantity(event, target) {
    event.preventDefault();
    if (!game.user.isGM || !EntitlementService.hasShopManager()) return;
    const shop = ShopService.getShop(this.selectedShopId);
    const row = (await CompendiumService.getBuyableCatalog(shop)).find(entry => ShopService.stockKey(entry) === target.dataset.stockKey);
    if (!row) return;
    const quantity = ShopService.getStock(shop, row);
    if (!Number.isFinite(quantity)) return;
    const delta = Number(target.dataset.delta ?? 0);
    await ShopService.setStock(shop.id, row, Math.max(0, quantity + delta));
    CompendiumService.clearCatalogCache();
    ShopTransactionService.broadcastInventoryChanged(shop.id);
    await this.render();
  }

  static async removeInventoryItem(event, target) {
    event.preventDefault();
    if (!game.user.isGM || !EntitlementService.hasShopManager()) return;
    const shop = ShopService.getShop(this.selectedShopId);
    const row = (await CompendiumService.getBuyableCatalog(shop)).find(entry => ShopService.stockKey(entry) === target.dataset.stockKey);
    if (!row) return;
    await ShopService.removeInventoryItem(shop.id, row);
    CompendiumService.clearCatalogCache();
    ShopTransactionService.broadcastInventoryChanged(shop.id);
    ui.notifications.info(`${row.name} removed from the shop.`);
    await this.render();
  }

}
