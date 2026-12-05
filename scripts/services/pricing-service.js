import {merchandisePrice} from './catalog-policy.js';
import { MODULE_ID } from "../constants.js";
import { CurrencyService } from "./currency-service.js";
import { ShopService } from "./shop-service.js";

export class PricingService {
  static getItemPrice(item,shop=null) { return merchandisePrice(item,shop); }

  static getItemPriceCp(item,shop=null) {
    const price = this.getItemPrice(item,shop);
    if (!price) return 0;
    const value = Number(price.value ?? 0);
    const denomination = price.denomination ?? "gp";
    const rate = CurrencyService.copperRate(denomination);
    return Math.round(value * (rate > 0 ? rate : 100));
  }

  static getBuyPriceCp(basePriceCp, shop = null) {
    if (!shop) {
      if (game.settings.get(MODULE_ID, "ignoreGlobalRates") === true) return Math.max(0, Math.round(basePriceCp));
      const rate = Number(game.settings.get(MODULE_ID, "buyRate") ?? 1);
      return Math.round(basePriceCp * (Number.isFinite(rate) ? Math.max(1, rate) : 1));
    }
    const reputation = ShopService.getReputationTier(shop);
    if (reputation.buyModifier === null) return null;
    return Math.max(0, Math.round(basePriceCp * Number(shop.buyModifier ?? 1) * reputation.buyModifier));
  }

  static getSellPriceCp(basePriceCp, shop = null, globalSellRate = 1) {
    if (!shop) {
      if (game.settings.get(MODULE_ID, "ignoreGlobalRates") === true) return Math.max(0, Math.round(basePriceCp));
      if (basePriceCp <= 0) return 0;
      return Math.max(1, Math.floor(basePriceCp * globalSellRate));
    }
    const reputation = ShopService.getReputationTier(shop);
    if (reputation.sellModifier === null) return null;
    if (basePriceCp <= 0) return 0;
    return Math.max(1, Math.floor(basePriceCp * Number(shop.sellModifier ?? globalSellRate) * reputation.sellModifier));
  }

  static applyShopModifier(priceCp, shop) {
    return this.getBuyPriceCp(priceCp, shop) ?? 0;
  }
}
