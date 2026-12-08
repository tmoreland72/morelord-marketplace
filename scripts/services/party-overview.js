import {WishlistService} from './wishlist-service.js';
import {TransactionService} from './transaction-service.js';

export function marketplaceOverview(api, {actors}) {
  const ids = new Set(actors.map(actor => actor.uuid)), activities = [], history = [], supplies = [];
  const sources = globalThis.MorelordCore.sources;
  for (const actor of actors) for (const wish of WishlistService.getManualEntries(actor)) {
    if (!sources.isUuidAllowed(wish.uuid)) continue;
    supplies.push({name: wish.name, detail: `${actor.name} · Wishlist`, openLabel: 'Open Wishlist', open: () => api.openMarketplace({actorId: actor.id, activeTab: 'wishlist'})});
  }
  for (const message of game.messages ?? []) {
    if (!message.isContentVisible) continue;
    const transaction = TransactionService.getTransaction(message) ?? message.getFlag("morelord-marketplace", "activity");
    if (!transaction || !ids.has(transaction.actorUuid)) continue;
    const row = {id: message.id, name: transaction.itemName ?? 'Marketplace transaction', detail: `${transaction.type === 'sell' ? 'Sale' : 'Purchase'} · ${transaction.status}`, at: transaction.resolvedAt ?? transaction.createdAt ?? transaction.at ?? message.timestamp,
      openLabel: 'Open Transaction', open: () => MorelordCore.ui.openChatMessage(message)};
    if (['pending', 'processing'].includes(transaction.status)) activities.push(row); else history.push(row);
  }
  return {activities, supplies, history};
}
