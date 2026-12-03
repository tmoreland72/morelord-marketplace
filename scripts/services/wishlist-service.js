import { MODULE_ID, FLAGS } from "../constants.js";
import { PartyInventoryService } from './party-inventory-service.js';

export class WishlistService {
  static getManualEntries(actor) {
    const entries = actor?.getFlag?.(MODULE_ID, FLAGS.WISHLIST);
    return Array.isArray(entries) ? entries.filter(entry => entry?.uuid) : [];
  }

  static getEntries(actor) {
    const entries = new Map(this.getManualEntries(actor).map(entry => [entry.uuid, {...entry, manualWishlist: true}]));
    const craftworks = game.modules?.get('morelord-craftworks');
    const summary = craftworks?.active ? craftworks.api?.materialDemand?.summary(actor) : null;
    for (const row of summary?.materials ?? []) {
      const material = row.material;
      if (row.missing <= 0 || !material?.purchasable || !material.uuid
        || !globalThis.MorelordCore?.sources?.isUuidAllowed(material.uuid)) continue;
      const existing = entries.get(material.uuid);
      entries.set(material.uuid, {...existing, uuid: material.uuid, packId: material.pack,
        documentId: material.uuid.split('.').at(-1), name: material.name, img: material.img,
        rarityLabel: material.rarity, craftingQuantity: row.missing, craftingRecipes: row.recipes,
        craftingWish: true, manualWishlist: Boolean(existing?.manualWishlist)});
    }
    return [...entries.values()];
  }

  static getUuids({ allActors = false, actor = null } = {}) {
    const actors = allActors ? [...(game.actors ?? [])] : [actor];
    return new Set(actors.flatMap(entry => this.getEntries(entry).map(wish => wish.uuid)));
  }

  static has(row, actor) {
    return Boolean(row?.uuid && this.getEntries(actor).some(entry => entry.uuid === row.uuid));
  }

  static async add(row, actor) {
    if (!row?.uuid || !actor) return false;
    if (PartyInventoryService.needsGM(actor)) return PartyInventoryService.channel.executeAsGM('wishlist', { actorId: actor.id, row });
    const entries = this.getManualEntries(actor);
    if (entries.some(entry => entry.uuid === row.uuid)) return false;

    await actor.setFlag(MODULE_ID, FLAGS.WISHLIST, [...entries, {
      uuid: row.uuid,
      packId: row.packId,
      documentId: row.documentId,
      name: row.name,
      img: row.img,
      typeLabel: row.typeLabel,
      subtypeLabel: row.subtypeLabel,
      rarityLabel: row.rarityLabel,
      buyPrice: row.buyPrice,
      buyPriceCp: row.buyPriceCp,
      source: row.source,
      addedAt: Date.now()
    }]);
    return true;
  }

  static async remove(uuid, actor) {
    if (!uuid || !actor) return false;
    if (PartyInventoryService.needsGM(actor)) return PartyInventoryService.channel.executeAsGM('wishlist', { actorId: actor.id, uuid });
    const entries = this.getManualEntries(actor);
    const next = entries.filter(entry => entry.uuid !== uuid);
    if (next.length === entries.length) return false;
    await actor.setFlag(MODULE_ID, FLAGS.WISHLIST, next);
    return true;
  }
}
