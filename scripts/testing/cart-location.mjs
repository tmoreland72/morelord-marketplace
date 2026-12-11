import { assert } from '../../../morelord-core/scripts/testing/in-game.js';
import { MorelordMarketplaceApp } from '../apps/marketplace-app.js';
import { LocationTradeService } from '../services/location-trade.js';
import { CompendiumService } from '../services/compendium-service.js';

const settle = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
function luminance(color) {
  const channels = color.match(/[\d.]+/g).slice(0, 3).map(value => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
async function waitFor(predicate, message) {
  const end = Date.now() + 20000;
  while (Date.now() < end) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
  assert(false, message);
}

export function cartLayoutCheck({ onRendered = async () => {} } = {}) {
  return { id: 'marketplace.compact-cart-layout', async run() {
    assert(game.world.id === 'dev1' && game.user.isGM, 'Dev1 GM required.');
    let app;
    const get = game.settings.get;
    const actor = await Actor.create({ name: 'Cart layout regression', type: 'character', system: { currency: { gp: 100000 } } });
    const measurements = [];
    try {
      game.settings.get = function(module, key, ...options) { return module === 'morelord-marketplace' && key === 'enableLocations' && !options[0]?.document ? false : get.call(this, module, key, ...options); };
      await actor.createEmbeddedDocuments('Item', [{ name: 'Cart layout test item', type: 'loot', system: { quantity: 2, price: { value: 1, denomination: 'gp' } } }]);
      app = new MorelordMarketplaceApp({ actorId: actor.id });
      for (const tab of ['buy', 'sell', 'transfer']) {
        app.activeTab = tab; app.filters.search = 'Splint'; await app.render({ force: true });
        for (const theme of ['dark', 'light']) for (const width of [1480, 850, 650]) {
          app.element.classList.remove('theme-dark', 'theme-light'); app.element.classList.add('themed', `theme-${theme}`);
          app.setPosition({ width, height: 820 }); await settle();
          const cart = app.element.querySelector('.ml-marketplace-cart-panel');
          const layout = cart.parentElement, bounds = cart.getBoundingClientRect();
          const tracks = getComputedStyle(layout).gridTemplateColumns.split(' ');
          assert(tracks.length === 1 || bounds.width <= 241, 'The cart is capped at 240px beside the listings.');
          const shell = app.element.querySelector('.ml-app-shell');
          assert(shell.scrollWidth <= shell.clientWidth + 1, 'The window fits; wide listings scroll inside their own panel.');
          const footer = cart.querySelector('.ml-marketplace-cart-footer');
          assert(footer && getComputedStyle(footer).backgroundColor !== 'rgba(0, 0, 0, 0)', 'The cart footer remains opaque.');
          const style = getComputedStyle(footer), text = luminance(style.color), background = luminance(style.backgroundColor);
          assert((Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05) >= 4.5, 'Cart totals remain readable in light and dark themes.');
          measurements.push({ tab, theme, width, cartWidth: bounds.width, tracks: tracks.length });
          await onRendered(app, `cart-${tab}-${theme}-${width}`);
        }
      }
      return { measurements };
    } finally { await app?.close(); game.settings.get = get; await actor.delete(); }
  } };
}

export const sceneLocationCheck = { id: 'marketplace.scene-location-refresh', async run() {
  assert(game.world.id === 'dev1' && game.user.isGM, 'Dev1 GM required.');
  const scenes = [], locations = [], api = MorelordCore.locations, previous = canvas.scene;
  const get = game.settings.get;
  let app;
  try {
    // Isolate the scene test from any campaign Session's explicit location override.
    game.settings.get = function(module, key, ...options) {
      if (!options[0]?.document && module === 'morelord-downtime' && key === 'projectState') return { sessions: {} };
      if (!options[0]?.document && module === 'morelord-marketplace' && key === 'enableLocations') return true;
      return get.call(this, module, key, ...options);
    };
    for (const [name, tier] of [['Common market regression', 'common'], ['Rare market regression', 'rare']]) {
      const scene = await Scene.create({ name, width: 1000, height: 1000, navigation: false }); scenes.push(scene);
      locations.push(await api.save({ name, settlementType: 'town', sceneIds: [scene.id], capabilities: [{ type: 'marketplace', tier }] }));
      assert(api.get(locations.at(-1).id), 'The disposable location saves and reads back through Core.');
    }
    await scenes[0].view();
    app = new MorelordMarketplaceApp(); app.activeTab = 'buy'; await app.render({ force: true });
    assert(LocationTradeService.currentLocation()?.id === locations[0].id, `Scene context: ${JSON.stringify({ canvas: canvas.scene?.id, viewed: game.user.viewedScene, context: api.activeContext(), expected: locations[0], saved: api.get(locations[0].id), matching: api.forScene(canvas.scene?.id) })}`);
    await waitFor(() => app.element.textContent.includes(locations[0].name), 'The first scene location appears.');
    const notice = () => app.element.querySelector('.ml-callout');
    assert(notice()?.dataset.tone === 'info', 'An available Marketplace uses Core\'s blue info callout.');
    assert(notice().querySelector('strong em')?.textContent === 'Common', 'The rarity is bold and italic.');
    app.buyPage = 3;
    await scenes[1].view();
    await waitFor(() => app.element.textContent.includes(locations[1].name), 'The already-open Marketplace refreshes to the new scene location without manual refresh.');
    assert(LocationTradeService.currentLocation().id === locations[1].id, 'Trade validation uses the new location too.');
    assert(app.buyPage === 1, 'Changing location resets catalog pagination.');
    assert(notice()?.dataset.tone === 'info' && notice().querySelector('strong em')?.textContent === 'Rare', 'The new location retains the info callout and formatted rarity.');
    await api.save({ ...locations[1], capabilities: [] });
    await waitFor(() => app.element.querySelector('.ml-callout')?.dataset.tone === 'warning', 'Removing the Marketplace refreshes the existing window to a warning.');
    assert(!notice().querySelector('strong em'), 'The missing-Marketplace warning contains no rarity emphasis.');
    await scenes[0].view();
    await waitFor(() => app.element.textContent.includes(locations[0].name), 'Returning to the first scene refreshes again.');
    return { sceneChanges: 2, automaticRefresh: true, tradingLocation: true };
  } finally {
    await app?.close();
    if (previous) await previous.view();
    game.settings.get = get;
    for (const location of locations) await api.remove(location.id);
    for (const scene of scenes) await scene.delete();
  }
} };

export const alphabeticalBuyCheck = { id: 'marketplace.global-alphabetical-buy', async run() {
  assert(game.world.id === 'dev1' && game.user.isGM, 'Dev1 GM required.');
  const getCatalog = CompendiumService.getBuyableCatalog, get = game.settings.get;
  let app;
  try {
    const base = (await getCatalog.call(CompendiumService)).find(row => !row.variantId);
    assert(base, 'An enabled catalog item is required.');
    const zulu = { ...base, name: 'Zulu  Light Sorting Fixture', packId: 'fixture.zulu', documentId: 'zulu', baseDocumentId: 'zulu' };
    const variant = { ...zulu, name: 'Aardvark Zulu Sorting Fixture', documentId: 'zulu~1', variantBonus: 1, variantOrder: 1, variantLabel: '+1' };
    const beta = { ...base, name: 'Beta Sorting Fixture', packId: 'fixture.beta', documentId: 'beta', baseDocumentId: 'beta' };
    const heavy = { ...base, name: 'Zulu Heavy Sorting Fixture', packId: 'fixture.heavy', documentId: 'heavy', baseDocumentId: 'heavy' };
    CompendiumService.getBuyableCatalog = async () => [variant, beta, zulu, heavy];
    game.settings.get = function(module, key, ...options) { return module === 'morelord-marketplace' && key === 'enableLocations' && !options[0]?.document ? false : get.call(this, module, key, ...options); };
    app = new MorelordMarketplaceApp(); app.activeTab = 'buy'; await app.render({ force: true });
    const names = () => [...app.element.querySelectorAll('.ml-marketplace-item-cell > a.content-link')].map(link => link.textContent.trim());
    assert(JSON.stringify(names()) === JSON.stringify([beta.name, heavy.name, zulu.name]), 'Base products sort globally by displayed name after grouping variants, ignoring doubled source whitespace.');
    const select = app.element.querySelector('[data-variant-group]');
    assert(select, 'The sorting fixture retains its native variant selector.');
    app.variantSelections.set(select.dataset.variantGroup, variant.documentId);
    await app.render({ force: true });
    assert(JSON.stringify(names()) === JSON.stringify([variant.name, beta.name, heavy.name]), 'Changing a variant repositions that row by its displayed item name.');
    return { globalOrder: true, mixedSources: true, variantOrder: true };
  } finally { CompendiumService.getBuyableCatalog = getCatalog; game.settings.get = get; await app?.close(); }
} };
