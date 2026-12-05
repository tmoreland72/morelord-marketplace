import {getVariantDefinitions,clearVariantDefinitions,canOfferVariants,projectVariant,variantCategory,compatibleWithDefinition} from './item-variants.js';
import {isAmmunition,tradeName} from './trade-units.js';
import {inspectMerchandise,pricingSetting} from './catalog-policy.js';
import { grantPurchasedItems, preparePurchaseItems } from "./purchase-items.js";
import { MODULE_ID, FLAGS } from "../constants.js";
import { PricingService } from "./pricing-service.js";
import { CurrencyService } from "./currency-service.js";
import { ShopService } from "./shop-service.js";
import { TransactionService } from "./transaction-service.js";
import { TransactionApprovalService } from "./transaction-approval-service.js";
import { PurchaseEligibilityService } from "./purchase-eligibility-service.js";
import { LocationTradeService, normalizeTradeRarity } from "./location-trade.js";
import { PartyInventoryService } from "./party-inventory-service.js";
import {
  getAllowedPacks,
  indexAllowedPack,
  isPackAllowed,
  isSourceAllowed,
  loadAllowedItem,
  sourceConfiguration
} from "./configured-sources.js";

export class CompendiumService {
  static indexCache = new Map();
  static catalogCache = new Map();

  static RARITY_DEFINITIONS = [
    { value: "common", label: "Common", order: 0 },
    { value: "uncommon", label: "Uncommon", order: 1 },
    { value: "rare", label: "Rare", order: 2 },
    { value: "veryrare", label: "Very Rare", order: 3 },
    { value: "legendary", label: "Legendary", order: 4 },
    { value: "artifact", label: "Artifact", order: 5 }
  ];

  static getAllowedPackIds() {
    return this.getAllowedPacks().map(pack => pack.collection);
  }

  static getAllowedPacks() {
    return getAllowedPacks();
  }

  static clearCache() {
    clearVariantDefinitions();
    this.indexCache.clear();
    this.catalogCache.clear();
  }

  static clearCatalogCache() {
    this.catalogCache.clear();
  }

  static async prewarmIndexes() {
    const packs = this.getAllowedPacks();
    await Promise.allSettled(packs.map(pack => this.getPackIndex(pack)));
  }

  static async getBuyableCatalog(shop = null) {
    const packs = this.getAllowedPacks();
    const currentShop = shop;

    const cacheKey = JSON.stringify({
      packs: packs
        .map(pack => pack.collection)
        .sort(),
      sourceConfiguration: sourceConfiguration(),
      itemOverrides:pricingSetting('itemOverrides',{}),
      variance:pricingSetting('enablePriceVariance',false),
      pricingSeed:pricingSetting('pricingSeed',''),
      priceEpoch:currentShop?.restock?.lastRestockedAt??0,
      globalBuyRate: game.settings.get(MODULE_ID, "buyRate"),
      ignoreGlobalRates: game.settings.get(MODULE_ID, "ignoreGlobalRates") === true,
      shopId: currentShop?.id ?? null,
      shop: currentShop ? {
        id: currentShop.id,
        buyModifier: currentShop.buyModifier,
        reputation: currentShop.reputation,
        inventoryMode: currentShop.inventoryMode,
        compendiums: [...(currentShop.compendiums ?? [])].sort(),
        itemTypes: [...(currentShop.itemTypes ?? [])].sort(),
        itemOptions: [...(currentShop.itemOptions ?? [])].sort(),
        rarities: [...(currentShop.rarities ?? [])].map(value => ShopService.normalizeRarity(value)).sort(),
        prefabItemUuids: [...(currentShop.prefabItemUuids ?? [])].sort(),
        manualInventoryOnly: currentShop.manualInventoryOnly === true,
        excludeMagical: currentShop.excludeMagical === true,
        exclusivelyMagical: currentShop.exclusivelyMagical === true,
        inventoryOverrides: {
          included: [...(currentShop.inventoryOverrides?.included ?? [])].sort(),
          excluded: [...(currentShop.inventoryOverrides?.excluded ?? [])].sort(),
          limited: [...(currentShop.inventoryOverrides?.limited ?? [])].sort()
        }
      } : null
    });

    if (this.catalogCache.has(cacheKey)) {
      return this.catalogCache.get(cacheKey);
    }

    const catalogRequest = (async () => {
      const rows = [];
      const indexedPacks = await Promise.all(packs.map(async pack => ({
        pack,
        index: await this.getPackIndex(pack)
      })));

      const variantDefinitions=await getVariantDefinitions(indexedPacks);
      for (const { pack, index } of indexedPacks) {
        const parentById = new Map();
        const packRows = [];
        for (const entry of index) {
          const parentId = this.containerIdOf(entry);
          if (parentId) parentById.set(entry._id, parentId);
          const row = this.indexEntryToMarketplaceRow(
            pack,
            entry,
            currentShop
          );
          if (row) packRows.push({...row,baseDocumentId:entry._id,variantBonus:0});
          if(PricingService.getItemPriceCp({...entry,uuid:`Compendium.${pack.collection}.Item.${entry._id}`})>0&&canOfferVariants(entry)&&PurchaseEligibilityService.isPurchasable({...entry,uuid:`Compendium.${pack.collection}.Item.${entry._id}`}))for(const definition of variantDefinitions.filter(def=>compatibleWithDefinition(entry,def)&&(!currentShop?.compendiums?.length||currentShop.compendiums.includes(def.packId)||currentShop.inventoryOverrides?.included?.includes(`Compendium.${pack.collection}.Item.${entry._id}~${def.key}`)))){const generated=projectVariant(entry,definition,pack.collection);const variant=this.indexEntryToMarketplaceRow(pack,generated,currentShop);if(variant)packRows.push({...variant,baseDocumentId:entry._id,variantBonus:definition.bonus,variantId:definition.key,variantOrder:definition.order,variantLabel:definition.label});}
        }
        rows.push(...this.withoutPurchasableContainerContents(packRows, parentById));
      }

      return this.dedupeRows(rows)
        .sort((a, b) => a.name.localeCompare(b.name));
    })();

    // Store the in-flight build immediately. The ready-time prewarm and an
    // early Buy-tab click can then share one catalog build.
    this.catalogCache.set(cacheKey, catalogRequest);

    try {
      const catalog = await catalogRequest;
      if (this.catalogCache.get(cacheKey) === catalogRequest) {
        this.catalogCache.set(cacheKey, catalog);
      }
      return catalog;
    } catch (error) {
      if (this.catalogCache.get(cacheKey) === catalogRequest) {
        this.catalogCache.delete(cacheKey);
      }
      throw error;
    }
  }

  static async getCatalogReview(){
    const rows=[];
    for(const pack of this.getAllowedPacks())for(const raw of await this.getPackIndex(pack)){
      if(!['weapon','equipment','consumable','tool','loot','container','enchantment'].includes(raw.type))continue;
      const item={...raw,uuid:`Compendium.${pack.collection}.Item.${raw._id}`},info=inspectMerchandise(item),price=PricingService.getItemPriceCp(item);
      const source=this.getSourceBook(item.system?.source,pack);if(!isSourceAllowed(source,{itemType:item.type}))continue;
      const reasons=[...info.reasons];if(!price)reasons.push('Unpriced: set a price or restore valid pricing metadata.');
      if(reasons.length||Object.keys(info.override).length)rows.push({uuid:item.uuid,name:item.name,img:item.img,rarityLabel:info.rarity?this.getRarityLabel(info.rarity):info.magical?'Unknown rarity':'Mundane',priceLabel:price?CurrencyService.formatCp(price):'Unpriced',reason:reasons.join(' '),overridden:Object.keys(info.override).length>0});
    }
    const corrections=pricingSetting('itemOverrides',{}),definitions=Object.keys(corrections).some(key=>key.includes('~'))?await getVariantDefinitions():[];
    for(const key of Object.keys(corrections).filter(key=>key.includes('~'))){const parsed=/^Compendium\.([^.]+\.[^.]+)\.Item\.([\w-]+)~([123]|adamantine|mithral)$/.exec(key),pack=parsed&&this.getAllowedPacks().find(p=>p.collection===parsed[1]);if(!pack)continue;const entry=(await this.getPackIndex(pack)).get(parsed[2]);if(!entry)continue;const definition=definitions.find(d=>d.category===variantCategory(entry)&&d.key===parsed[3]);const data=definition?projectVariant(entry,definition,pack.collection):entry,info=inspectMerchandise({...data,uuid:key}),price=PricingService.getItemPriceCp({...data,uuid:key});rows.push({uuid:key,name:definition?tradeName(data):corrections[key].name||entry.name,img:entry.img,rarityLabel:info.rarity?this.getRarityLabel(info.rarity):'Unknown rarity',priceLabel:price?CurrencyService.formatCp(price):'Unpriced',reason:definition?info.reasons.join(' '):'The required variant template is not currently available.',overridden:true});}
    return rows.sort((a,b)=>a.name.localeCompare(b.name));
  }

  static async getBuyableItems(filters = {}, shop = null) {
    const catalog = await this.getBuyableCatalog(shop);
    return this.filterRows(catalog, filters);
  }

  static async getInventorySearchCatalog() {
    return this.getBuyableCatalog({
      id: "inventory-search",
      buyModifier: 1,
      reputation: "neutral",
      inventoryMode: "unlimited",
      compendiums: [],
      itemTypes: [],
      itemOptions: [],
      rarities: [],
      prefabItemUuids: [],
      inventoryOverrides: { included: [], excluded: [], limited: [] }
    });
  }

  static filterRows(rows, filters = {}) {
    return rows.filter(row =>
      this.passesFilters(row, filters)
    );
  }

  static buildFacets(rows, filters = {}) {
    const search = this.normalize(filters.search);
    const includedTypes = new Set(filters.types?.include ?? []);
    const excludedTypes = new Set(filters.types?.exclude ?? []);

    const baseRows = rows.filter(row => {
      if (search && !this.normalize(row.name).includes(search)) return false;
      if (excludedTypes.has(row.typeKey)) return false;
      if (includedTypes.size && !includedTypes.has(row.typeKey)) return false;
      return true;
    });
    const weaponRows = baseRows.filter(row => row.typeKey === "weapon");

    return {
      types: this.buildFacetOptions(
        rows,
        "typeKey",
        "typeLabel",
        filters.types
      ),
      rarities: this.buildRarityFacetOptions(
        baseRows,
        filters.rarities
      ),
      sources: this.buildFacetOptions(
        baseRows,
        "sourceKey",
        "source",
        filters.sources
      ),
      subtypes: this.buildFacetOptions(
        baseRows.filter(row => row.typeKey !== "weapon"),
        "subtypeKey",
        "subtypeLabel",
        filters.subtypes
      ),
      weaponCategories: this.buildFacetOptions(
        weaponRows,
        "weaponCategoryKey",
        "weaponCategoryLabel",
        filters.weaponCategories
      ),
      weaponRanges: this.buildFacetOptions(
        weaponRows,
        "weaponRangeKey",
        "weaponRangeLabel",
        filters.weaponRanges
      ),
      properties: this.buildArrayFacetOptions(
        weaponRows,
        "properties",
        filters.properties
      ),
      masteries: this.buildArrayFacetOptions(
        weaponRows,
        "masteries",
        filters.masteries
      )
    };
  }

  static getFacetState(value, filter = {}) {
    const normalized = this.normalize(value);
    const includes = new Set((filter.include ?? []).map(v => this.normalize(v)));
    const excludes = new Set((filter.exclude ?? []).map(v => this.normalize(v)));

    if (includes.has(normalized)) return "include";
    if (excludes.has(normalized)) return "exclude";
    return "none";
  }

  static decorateFacetOption(option, filter = {}) {
    const state = this.getFacetState(option.value, filter);
    return {
      ...option,
      state,
      isIncluded: state === "include",
      isExcluded: state === "exclude",
      isNeutral: state === "none",
      stateTitle: state === "include"
        ? `Include ${option.label}`
        : state === "exclude"
          ? `Exclude ${option.label}`
          : `No filter for ${option.label}`
    };
  }

  static buildFacetOptions(
    rows,
    valueProperty,
    labelProperty,
    filter = {}
  ) {
    const options = new Map();

    for (const row of rows) {
      const value = this.normalize(row[valueProperty]);
      if (!value) continue;

      const label = row[labelProperty] || this.titleCase(value);
      const current = options.get(value) ?? { value, label, count: 0 };
      current.count += 1;
      options.set(value, current);
    }

    return Array.from(options.values())
      .map(option => this.decorateFacetOption(option, filter))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  static buildRarityFacetOptions(rows, filter = {}) {
    const counts = new Map();

    for (const row of rows) {
      const rarity = this.normalizeRarity(row.rarityKey);
      counts.set(rarity, (counts.get(rarity) ?? 0) + 1);
    }

    return this.RARITY_DEFINITIONS
      .map(definition => this.decorateFacetOption({
        value: definition.value,
        label: definition.label,
        count: counts.get(definition.value) ?? 0,
        order: definition.order
      }, filter))
      .filter(option => option.count > 0 || !option.isNeutral)
      .sort((a, b) => a.order - b.order);
  }

  static buildArrayFacetOptions(rows, property, filter = {}) {
    const options = new Map();

    for (const row of rows) {
      for (const propertyEntry of row[property] ?? []) {
        const value = this.normalize(propertyEntry.value);
        if (!value) continue;

        const current = options.get(value) ?? {
          value,
          label: propertyEntry.label || this.titleCase(value),
          count: 0
        };
        current.count += 1;
        options.set(value, current);
      }
    }

    return Array.from(options.values())
      .map(option => this.decorateFacetOption(option, filter))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  static async getPackIndex(pack) {
    if (!isPackAllowed(pack)) return [];
    if (this.indexCache.has(pack.collection)) {
      return this.indexCache.get(pack.collection);
    }

    /*
     * Do not request paths such as system.source.book here.
     *
     * Some compendium items store system.source as a primitive value,
     * including a number. Asking Foundry to index both system.source
     * and system.source.book causes:
     *
     * "Cannot create property 'book' on number '1'"
     */
    const indexRequest = indexAllowedPack(pack, [
        "name",
        "type",
        "img",
        "system.baseItem",
        "system.activities",
        "system.price",
        "system.rarity", "system.rarities",
        "system.type",
        "system.armor",
        "system.properties",
        "system.mastery",
        "system.attunement",
        "system.identifier",
        "system.quantity",
        "system.container",
        "system.source",
        `flags.${MODULE_ID}.${FLAGS.PURCHASABLE}`,
        `flags.${MODULE_ID}.customPrice`,
        "flags.morelord-craftworks.purchasable"
      ]);

    // Cache the request immediately so opening Buy while background prewarming
    // is still running reuses the same index load instead of starting another.
    this.indexCache.set(pack.collection, indexRequest);

    try {
      const index = await indexRequest;
      this.indexCache.set(pack.collection, index);
      return index;
    } catch (error) {
      this.indexCache.delete(pack.collection);
      throw error;
    }
  }

  static indexEntryToMarketplaceRow(
    pack,
    entry,
    shop
  ) {
    entry={...entry,uuid:`Compendium.${pack.collection}.Item.${entry._id}`};
    // An explicit false flag means the item may still have monetary
    // value and be sellable, but it must never appear in the Buy catalog.
    if (!PurchaseEligibilityService.isPurchasable(entry)) {
      return null;
    }

    const itemData = entry;
    let priceCp = PricingService.getItemPriceCp(entry,shop);

    // Catalog browsing is strictly index-only. All pricing fields needed here
    // are requested by getPackIndex, including rarity for unpriced items.
    // Full documents are fetched only for an actual transaction.
    if (!priceCp) return null;

    const listPriceCp = priceCp;
    priceCp = PricingService.applyShopModifier(
      priceCp,
      shop
    );

    const system =
      itemData.system ??
      entry.system ??
      {};

    const typeKey = this.normalize(
      itemData.type ?? entry.type
    );

    const merchandise=inspectMerchandise(entry);
    const rarityKey = this.normalizeRarity(merchandise.rarity);

    const subtypeKey = this.getSubtypeKey(
      typeKey,
      system
    );
    const weaponClassification = this.getWeaponClassification(typeKey, subtypeKey);

    const stackSize = this.stackSizeOf({ system });
    const source = this.getSourceBook(
      system.source,
      pack
    );

    if (!isSourceAllowed(source, { itemType: typeKey })) return null;

    const sourceKey =
      this.normalizeSourceKey(source);

    const row = {
      documentId: entry._id,
      packId: pack.collection,
      uuid:
        `Compendium.${pack.collection}.Item.${entry._id}`,

      name: isAmmunition(entry)?`${entry.name} (bundle of 20)`:entry.name,
      img: entry.img,

      templatePackId:entry.flags?.[MODULE_ID]?.templateUuid?.split('.').slice(1,3).join('.'),
      typeKey,
      typeLabel: this.getItemTypeLabel(typeKey),

      subtypeKey,
      subtypeLabel: this.getSubtypeLabel(
        typeKey,
        subtypeKey
      ),

      ...weaponClassification,

      rarityKey,
      isMagicItem: merchandise.magical||Boolean(merchandise.rarity),
      rarityLabel:
        merchandise.rarity?this.getRarityLabel(rarityKey):'Mundane',

      sourceKey,
      source,
      stackSize:isAmmunition(entry)?20:stackSize,
      showStackSize: !isAmmunition(entry)&&stackSize > 1,
      isAmmunition:isAmmunition(entry),
      contained: Boolean(system.container),

      listPriceCp,
      listPrice:
        CurrencyService.formatCp(listPriceCp),

      buyPriceCp: priceCp,
      buyPrice:
        CurrencyService.formatCp(priceCp),

      properties:
        this.getProperties(system),

      masteries:
        this.getMasteries(system),

      requiresAttunement:
        this.requiresAttunement(system)
    };

    // Apply shop product rules only after Marketplace has normalized the item.
    // This keeps shop inventory classification identical to the normal Buy tab.
    if (shop && !ShopService.entryPassesShop(row, shop, pack.collection)) {
      return null;
    }

    return row;
  }

  static getSubtypeKey(typeKey, system) {
    const typeValue = this.extractValue(
      system.type
    );

    if (typeKey === "equipment") {
      return this.normalize(
        typeValue ||
        system.armor?.type ||
        system.baseItem
      );
    }

    return this.normalize(typeValue);
  }

  static getSubtypeLabel(typeKey, subtypeKey) {
    if (!subtypeKey) return "Other";

    const configCollections = [
      CONFIG.DND5E?.itemTypeLabels,
      CONFIG.DND5E?.weaponTypes,
      CONFIG.DND5E?.equipmentTypes,
      CONFIG.DND5E?.armorTypes,
      CONFIG.DND5E?.consumableTypes,
      CONFIG.DND5E?.toolTypes,
      CONFIG.DND5E?.lootTypes
    ];

    for (const collection of configCollections) {
      const configured =
        collection?.[subtypeKey];

      const label =
        this.extractLabel(configured);

      if (label) return label;
    }

    return this.titleCase(subtypeKey);
  }

  static getWeaponClassification(typeKey, subtypeKey) {
    if (typeKey !== "weapon") {
      return {
        weaponCategoryKey: "",
        weaponCategoryLabel: "",
        weaponRangeKey: "",
        weaponRangeLabel: ""
      };
    }

    const normalized = this.normalize(subtypeKey);
    const categoryKey = normalized.startsWith("martial")
      ? "martial"
      : normalized.startsWith("simple")
        ? "simple"
        : "";
    const rangeKey = normalized.endsWith("r")
      ? "ranged"
      : normalized.endsWith("m")
        ? "melee"
        : "";

    return {
      weaponCategoryKey: categoryKey,
      weaponCategoryLabel: this.titleCase(categoryKey),
      weaponRangeKey: rangeKey,
      weaponRangeLabel: this.titleCase(rangeKey)
    };
  }

  static getItemTypeLabel(typeKey) {
    const configured =
      CONFIG.Item?.typeLabels?.[typeKey] ??
      CONFIG.DND5E?.itemTypes?.[typeKey] ??
      CONFIG.DND5E?.itemTypeLabels?.[typeKey];

    return (
      this.extractLabel(configured) ||
      this.titleCase(typeKey || "item")
    );
  }

  static normalizeRarity(value) {
    let rawValue = value;

    if (
      rawValue &&
      typeof rawValue === "object"
    ) {
      rawValue =
        rawValue.value ??
        rawValue.id ??
        rawValue.key ??
        "";
    }

    const normalized = String(rawValue ?? "")
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, "");

    const aliases = {
      common: "common",
      uncommon: "uncommon",
      rare: "rare",
      veryrare: "veryrare",
      legendary: "legendary",
      artifact: "artifact"
    };

    return aliases[normalized] ?? "common";
  }

  static getRarityLabel(rarityKey) {
    const normalized =
      this.normalizeRarity(rarityKey);

    const definition =
      this.RARITY_DEFINITIONS.find(
        entry => entry.value === normalized
      );

    return definition?.label ?? "Common";
  }

  static hasUsableSource(sourceData) {
    if (typeof sourceData === "string") {
      return Boolean(sourceData.trim());
    }

    if (!sourceData || typeof sourceData !== "object") {
      return false;
    }

    const candidate =
      sourceData.book ??
      sourceData.title ??
      sourceData.source ??
      sourceData.custom;

    if (candidate && typeof candidate === "object") {
      return Boolean(
        candidate.label ??
        candidate.name ??
        candidate.title ??
        candidate.value ??
        candidate.id ??
        candidate.key
      );
    }

    return candidate !== null &&
      candidate !== undefined &&
      String(candidate).trim() !== "";
  }

  static getSourceBook(sourceData, pack) {
    return globalThis.MorelordCore.sources.resolveBookLabel({
      book: this.extractSourceCandidate(sourceData),
      custom: typeof sourceData === "object" ? sourceData?.custom : "",
      pack
    });
  }

  static extractSourceCandidate(sourceData) {
    if (typeof sourceData === "string") {
      return sourceData.trim();
    }

    if (!sourceData || typeof sourceData !== "object") {
      return "";
    }

    let candidate =
      sourceData.book ??
      sourceData.title ??
      sourceData.source ??
      sourceData.custom ??
      "";

    if (candidate && typeof candidate === "object") {
      candidate =
        candidate.label ??
        candidate.name ??
        candidate.title ??
        candidate.value ??
        candidate.id ??
        candidate.key ??
        "";
    }

    return String(candidate ?? "").trim();
  }

  static normalizeSourceKey(source) {
    return this.normalize(source);
  }

  static getProperties(system) {
    const rawProperties = system.properties;
    const keys = [];

    if (rawProperties instanceof Set) {
      keys.push(...rawProperties);
    } else if (Array.isArray(rawProperties)) {
      keys.push(...rawProperties);
    } else if (
      rawProperties &&
      typeof rawProperties === "object"
    ) {
      for (
        const [key, enabled]
        of Object.entries(rawProperties)
      ) {
        if (enabled) keys.push(key);
      }
    }

    return [
      ...new Set(
        keys
          .map(key => this.normalize(key))
          .filter(Boolean)
      )
    ].map(value => ({
      value,
      label:
        this.extractLabel(
          CONFIG.DND5E?.itemProperties?.[value]
        ) ||
        this.titleCase(value)
    }));
  }

  static getMasteries(system) {
    const rawMastery = system.mastery;
    const values = rawMastery instanceof Set
      ? [...rawMastery]
      : Array.isArray(rawMastery)
        ? rawMastery
        : [this.extractValue(rawMastery)];

    return [...new Set(values.map(value => this.normalize(value)).filter(Boolean))]
      .map(value => ({
        value,
        label: this.extractLabel(CONFIG.DND5E?.weaponMasteries?.[value])
          || this.extractLabel(CONFIG.DND5E?.masteries?.[value])
          || this.titleCase(value)
      }));
  }

  static requiresAttunement(system) {
    const attunement = this.extractValue(
      system.attunement
    );

    if (
      attunement === null ||
      attunement === undefined ||
      attunement === ""
    ) {
      return false;
    }

    if (typeof attunement === "boolean") {
      return attunement;
    }

    if (typeof attunement === "number") {
      return attunement > 0;
    }

    const normalized =
      this.normalize(attunement);

    return ![
      "",
      "none",
      "0",
      "false"
    ].includes(normalized);
  }

  static passesScalarFacet(value, filter = {}, normalizer = value => this.normalize(value)) {
    const normalized = normalizer(value);
    const includes = new Set((filter.include ?? []).map(normalizer));
    const excludes = new Set((filter.exclude ?? []).map(normalizer));

    if (excludes.has(normalized)) return false;
    if (includes.size && !includes.has(normalized)) return false;
    return true;
  }

  static passesArrayFacet(values, filter = {}) {
    const normalizedValues = new Set(
      (values ?? []).map(value => this.normalize(value?.value ?? value))
    );
    const includes = new Set((filter.include ?? []).map(value => this.normalize(value)));
    const excludes = new Set((filter.exclude ?? []).map(value => this.normalize(value)));

    for (const excluded of excludes) {
      if (normalizedValues.has(excluded)) return false;
    }

    if (includes.size) {
      const matchesAny = [...includes].some(value => normalizedValues.has(value));
      if (!matchesAny) return false;
    }

    return true;
  }

  static passesFilters(row, filters = {}) {
    const search = this.normalize(filters.search);
    const minPrice = Number(filters.minPrice);
    const maxPrice = Number(filters.maxPrice);

    if (search && !this.normalize(row.name).includes(search)) return false;

    if (!this.passesScalarFacet(row.typeKey, filters.types)) return false;
    if (!this.passesScalarFacet(
      row.rarityKey,
      filters.rarities,
      value => this.normalizeRarity(value)
    )) return false;
    if (!this.passesScalarFacet(
      row.sourceKey,
      filters.sources,
      value => this.normalizeSourceKey(value)
    )) return false;
    if (!this.passesScalarFacet(row.subtypeKey, filters.subtypes)) return false;
    if (!this.passesScalarFacet(row.weaponCategoryKey, filters.weaponCategories)) return false;
    if (!this.passesScalarFacet(row.weaponRangeKey, filters.weaponRanges)) return false;
    if (!this.passesArrayFacet(row.properties, filters.properties)) return false;
    if (!this.passesArrayFacet(row.masteries, filters.masteries)) return false;

    if (filters.attunement === "required" && !row.requiresAttunement) return false;
    if (filters.attunement === "not-required" && row.requiresAttunement) return false;

    if (
      filters.affordableOnly &&
      Number.isFinite(filters.availableCurrencyCp) &&
      row.buyPriceCp > filters.availableCurrencyCp
    ) return false;

    if (
      Number.isFinite(minPrice) &&
      filters.minPrice !== "" &&
      row.buyPriceCp < minPrice * 100
    ) return false;

    if (
      Number.isFinite(maxPrice) &&
      filters.maxPrice !== "" &&
      row.buyPriceCp > maxPrice * 100
    ) return false;

    return true;
  }

  static async buyCompendiumItem({
    actor,
    fundingActor = actor,
    packId,
    documentId,
    shop = null,
    priceCpOverride = null,
    suppressPost = false
  }) {
    if (
      !game.settings.get(
        MODULE_ID,
        "enableBuying"
      )
    ) {
      ui.notifications.warn(
        "Buying is disabled."
      );

      return;
    }

    const loaded = await loadAllowedItem(packId, documentId);
    if (loaded.status === "denied") {
      ui.notifications.error("That compendium is not allowed.");
      return;
    }
    if (loaded.status !== "ok") {
      ui.notifications.error("Item not found.");
      return;
    }
    const item = loaded.item;

    if (!PurchaseEligibilityService.isPurchasable(item)) {
      ui.notifications.warn(
        `${item.name} is not available for purchase.`
      );
      return;
    }

    const locationBlock = LocationTradeService.block({
      shop,
      rarity: normalizeTradeRarity(inspectMerchandise(item).rarity),
      shopAllowsItem: true
    });
    if (locationBlock) {
      ui.notifications.warn(locationBlock.message);
      return { status: "blocked", ok: false, error: locationBlock.message };
    }

    const basePriceCp=PricingService.getItemPriceCp(item,shop);
    if(basePriceCp<=0){ui.notifications.warn('This item has no valid purchase price. Ask the GM to review its Marketplace override.');return {status:'blocked'};}
    const priceCp=PricingService.getBuyPriceCp(basePriceCp,shop);
    if(Number.isFinite(priceCpOverride)&&priceCpOverride!==priceCp)throw Error('The item price changed. Review your cart again.');

    if (priceCp===null) {
      ui.notifications.warn(`${shop?.name ?? "This shop"} will not trade with you at your current reputation.`);
      return { status: "blocked" };
    }

    if (
      !fundingActor || !CurrencyService.canAfford(
        fundingActor,
        priceCp
      )
    ) {
      ui.notifications.warn(
        "You cannot afford that item."
      );

      return { status: "unaffordable" };
    }

    if (!shop && TransactionApprovalService.requiresApproval("buy")) {
      await TransactionApprovalService.requestBuy({
        actor,
        fundingActor,
        packId,
        documentId,
        item,
        priceCp,
        shopId: shop?.id ?? null
      });
      return { status: "pending", priceCp };
    }

    if (PartyInventoryService.needsGM(actor, fundingActor)) {
      const items = [{ packId, documentId, quantity: 1, priceCp }];
      if (shop?.id) {
        const { ShopTransactionService } = await import("./shop-transaction-service.js");
        return ShopTransactionService.checkout({ shopId: shop.id, actorId: actor.id, fundingActorId: fundingActor.id, items, expectedRevision: shop.revision });
      }
      return this.buyCart({ actor, fundingActor, items });
    }
    const originalCurrencyCp = CurrencyService.currencyToCp(
      CurrencyService.getCurrency(fundingActor)
    );

    await CurrencyService.deductCurrency(
      fundingActor,
      priceCp
    );

    let createdItems;
    try {
      createdItems = await actor.createEmbeddedDocuments(
        "Item",
        await preparePurchaseItems([item]),
        { keepId: true }
      );
    } catch (error) {
      await CurrencyService.setCurrency(fundingActor, originalCurrencyCp);
      throw error;
    }

    if (!suppressPost) {
      await TransactionService.post({
        type: "buy",
        actor,
        fundingActor,
        itemName: item.name,
        itemUuid: createdItems?.[0]?.uuid ?? item.uuid,
        quantity: 1,
        priceCp,
        shop
      });
    }

    return { status: "completed", priceCp, itemName: item.name, itemImg: item.img };
  }

  static async buyCart({ actor, fundingActor = actor, items = [], requestingUser = game.user }) {
    if (!actor || !fundingActor || !items.length) return { status: "blocked" };
    if (!game.settings.get(MODULE_ID, "enableBuying")) {
      ui.notifications.warn("Buying is disabled.");
      return { status: "blocked" };
    }

    const locationBlock = LocationTradeService.block({ rarity: "common", user: requestingUser });
    if (locationBlock) return { status: "blocked", ok: false, error: locationBlock.message };

    const resolved = [];
    for (const line of items) {
      const quantity = Number(line.quantity);
      const loaded = await loadAllowedItem(line.packId, line.documentId);
      const item = loaded.status === "ok" ? loaded.item : null;
      if (!item || !Number.isInteger(quantity) || quantity < 1 || !PurchaseEligibilityService.isPurchasable(item)) throw new Error("An item in the buy cart is invalid or no longer allowed.");
      const rarityBlock = LocationTradeService.block({ rarity: normalizeTradeRarity(inspectMerchandise(item).rarity), user: requestingUser });
      if (rarityBlock) return { status: "blocked", ok: false, error: rarityBlock.message };
      const unitPriceCp = PricingService.getBuyPriceCp(PricingService.getItemPriceCp(item));
      if (!(unitPriceCp>0))throw Error(`${item.name} has no valid purchase price.`);
      if (unitPriceCp !== Number(line.priceCp)) throw new Error(`${item.name}'s price changed. Review your cart and try again.`);
      resolved.push({ packId: line.packId, documentId: line.documentId, item, name: tradeName(item), img: item.img, uuid: item.uuid, quantity, unitPriceCp, totalPriceCp: unitPriceCp * quantity });
    }
    const totalPriceCp = resolved.reduce((sum, entry) => sum + entry.totalPriceCp, 0);
    if (!CurrencyService.canAfford(fundingActor, totalPriceCp)) {
      ui.notifications.warn("You cannot afford this cart.");
      return { status: "unaffordable" };
    }

    if (TransactionApprovalService.requiresApproval("buy", requestingUser)) {
      await TransactionApprovalService.requestBuyCart({ actor, fundingActor, items: resolved, totalPriceCp, requestedByUserId: requestingUser.id });
      ui.notifications.info(`${resolved.length} buy-cart item(s) are awaiting GM approval.`);
      return { status: "pending", ok: true };
    }

    if (PartyInventoryService.needsGM(actor, fundingActor)) return PartyInventoryService.checkout({ type: "buy", actorId: actor.id, fundingActorId: fundingActor.id, items });
    const originalCurrencyCp = CurrencyService.currencyToCp(CurrencyService.getCurrency(fundingActor));
    const originalItemIds = new Set(actor.items.map(item => item.id));
    await CurrencyService.deductCurrency(fundingActor, totalPriceCp);
    const grants = [];
    try {
      for (const entry of resolved) grants.push(await grantPurchasedItems(actor, entry.item, entry.quantity));
    } catch (error) {
      await this.rollbackBoughtItems(actor, fundingActor, originalCurrencyCp, originalItemIds, grants.flatMap(grant => grant.updated));
      throw error;
    }
    try {
      await TransactionService.postCart({ type: "buy", actor, fundingActor, items: resolved, totalCp: totalPriceCp });
    } catch (error) {
      console.error(`[${MODULE_ID}] Purchase completed, but its chat card could not be created`, error);
      ui.notifications.warn("The purchase completed, but its chat card could not be created.");
    }
    return { status: "completed", ok: true };
  }

  static async rollbackBoughtItems(actor, fundingActor, originalCurrencyCp, originalItemIds, updates = []) {
    const rollbackErrors = [];
    const createdIds = actor.items.filter(item => !originalItemIds.has(item.id)).map(item => item.id);
    try { if (createdIds.length) await actor.deleteEmbeddedDocuments("Item", createdIds); }
    catch (error) { rollbackErrors.push(error); }
    try {
      for (const entry of [...updates].reverse()) {
        const item = actor.items.find?.(owned => owned.id === entry.id) ?? actor.items.get?.(entry.id);
        if (typeof item?.update === "function") await item.update({ "system.quantity": entry.quantity });
        else await actor.updateEmbeddedDocuments("Item", [{ _id: entry.id, "system.quantity": entry.quantity }]);
      }
    } catch (error) { rollbackErrors.push(error); }
    try { await CurrencyService.setCurrency(fundingActor, originalCurrencyCp); }
    catch (error) { rollbackErrors.push(error); }
    if (rollbackErrors.length) {
      console.error(`[${MODULE_ID}] Buy-cart rollback was incomplete`, rollbackErrors);
      throw new Error("The purchase failed and could not be fully rolled back. A Game Master must review the character's inventory and currency.");
    }
  }

  static containerIdOf(entry) {
    const raw = this.extractValue(entry?.system?.container);
    if (raw && typeof raw === "object") return String(raw.id ?? raw._id ?? "").trim();
    return String(raw ?? "").trim();
  }

  /**
   * A container this catalog offers is one purchase. Items stored in it,
   * including items in a nested container, stay out of the Buy list.
   * Contents whose container is not offered remain individual listings.
   */
  static withoutPurchasableContainerContents(rows, parentById) {
    const containers = new Set(
      rows.filter(row => row.typeKey === "container").map(row => row.documentId)
    );
    const storedInOfferedContainer = documentId => {
      const seen = new Set();
      let parentId = parentById.get(documentId);
      while (parentId && !seen.has(parentId)) {
        if (containers.has(parentId)) return true;
        seen.add(parentId);
        parentId = parentById.get(parentId);
      }
      return false;
    };
    return rows.filter(row => !storedInOfferedContainer(row.documentId));
  }

  static stackSizeOf(row) {
    const raw = row?.stackSize ?? this.extractValue(row?.system?.quantity);
    const quantity = Number(raw);
    return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  }

  static rowIsContained(row) {
    return Boolean(row?.contained ?? row?.system?.container);
  }

  /** Loose listings beat pack contents. Equal containment keeps the smaller stack, then the first row. */
  static preferCatalogRow(candidate, current) {
    const candidateContained = this.rowIsContained(candidate);
    const currentContained = this.rowIsContained(current);
    if (candidateContained !== currentContained) return currentContained;
    const candidateQty = this.stackSizeOf(candidate);
    const currentQty = this.stackSizeOf(current);
    if (candidateQty !== currentQty) return candidateQty < currentQty;
    return false;
  }

  static dedupeRows(rows) {
    const seen = new Map();

    for (const row of rows) {
      const key = [
        this.normalize(row.name),
        row.typeKey,
        this.normalizeSourceKey(row.sourceKey),
        row.buyPriceCp ?? 0
      ].join("|");

      const current = seen.get(key);
      if (!current || this.preferCatalogRow(row, current)) seen.set(key, row);
    }

    return Array.from(seen.values());
  }

  static extractValue(value) {
    if (
      value &&
      typeof value === "object" &&
      "value" in value
    ) {
      return value.value;
    }

    return value;
  }

  static extractLabel(value) {
    if (!value) return "";

    const label =
      typeof value === "string"
        ? value
        : value.label ??
          value.name ??
          value.title ??
          "";

    if (!label) return "";

    return game.i18n?.has?.(label)
      ? game.i18n.localize(label)
      : label;
  }

  static normalize(value) {
    return String(value ?? "")
      .trim()
      .toLowerCase();
  }

  static titleCase(value) {
    return String(value ?? "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[-_]+/g, " ")
      .replace(
        /\b\w/g,
        character => character.toUpperCase()
      );
  }
}
