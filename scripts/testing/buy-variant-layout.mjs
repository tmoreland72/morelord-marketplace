import {assert} from '../../../morelord-core/scripts/testing/in-game.js';
import {MorelordMarketplaceApp} from '../apps/marketplace-app.js';

export const buyVariantLayoutCheck = {id: 'marketplace.buy-variant-layout', async run() {
  assert(game.world.id === 'dev1' && game.user.isGM, 'Dev1 GM required.');
  let app;
  const get = game.settings.get;
  const measurements = [];
  try {
    game.settings.get = function(module, key, ...options) { return module === 'morelord-marketplace' && key === 'enableLocations' && !options[0]?.document ? false : get.call(this, module, key, ...options); };
    app = new MorelordMarketplaceApp();
    app.activeTab = 'buy';
    app.filters.search = 'Splint';
    await app.render({force: true});
    for (const theme of ['dark', 'light']) for (const width of [1480, 850]) {
      app.setPosition({width, height: 820, left: 10, top: 10});
      app.element.classList.remove('theme-dark', 'theme-light');
      app.element.classList.add('themed', `theme-${theme}`);
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const select = app.element.querySelector('[data-variant-group]');
      assert(select, 'An allowed Splint product with variants is required.');
      const cell = select.closest('.ml-marketplace-item-cell');
      const name = cell.querySelector('a.content-link');
      const bounds = cell.getBoundingClientRect(), choice = select.getBoundingClientRect(), label = name.getBoundingClientRect();
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      measurements.push({theme, width, cellWidth: bounds.width, selectorWidth: choice.width, labelWidth: label.width});
      assert(choice.width <= 7.5 * rem + 1 && choice.width <= bounds.width * 0.3 + 1, 'The variant selector stays compact instead of consuming the item label.');
      assert(Math.abs(bounds.right - choice.right) <= 2, 'The variant selector aligns to the right edge of the item cell.');
      assert(getComputedStyle(name).flexGrow === '0', 'The item link retains its natural width; only its surrounding space expands.');
      assert(choice.left > label.right, 'The remaining item-cell space separates the label from the right-aligned selector.');
      const cart = app.element.querySelector('.ml-marketplace-cart-panel').getBoundingClientRect();
      assert(cart.width <= 241, 'The Buy cart is capped at 240px to leave more width for listings.');
    }
    const select = app.element.querySelector('[data-variant-group]');
    const option = [...select.options].find(option => option.textContent === 'Mithral');
    assert(option, 'The real Mithral armor variant is available.');
    select.value = option.value;
    select.dispatchEvent(new Event('change', {bubbles: true}));
    for (let attempt = 0; attempt < 100; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 30));
      const current = app.element.querySelector('[data-variant-group]');
      if (current !== select && current?.value === option.value) break;
    }
    assert(app.element.querySelector('[data-variant-group]')?.value === option.value, 'Variant selection survives the Buy-tab rerender.');
    assert(app.element.querySelector('[data-variant-group]').closest('.ml-marketplace-item-cell').querySelector('a').textContent.includes('Mithral'), 'Selecting a variant still updates the item label.');
    return {measurements, selectionRetained: true};
  } finally {
    await app?.close();
    game.settings.get = get;
  }
}};
