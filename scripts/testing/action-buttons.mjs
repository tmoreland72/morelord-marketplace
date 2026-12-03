import {assert} from '../../../morelord-core/scripts/testing/in-game.js';

/** Exercise an already-open disposable shopper; never checks out a transaction. */
export async function verifyActionButtons(app, {onRendered = async () => {}} = {}) {
  const previousTab = app.activeTab;
  const tabs = [['transfer', 'addTransfer'], ['sell', 'sellOne'], ['buy', 'buyItem'], ['wishlist', 'buyItem']];
  let reference;
  try {
    for (const [tab, action] of tabs) {
      app.activeTab = tab;
      await app.render({force: true});
      const buttons = [...app.element.querySelectorAll(`button[data-action="${action}"]`)];
      assert(buttons.length > 0, `${tab} has item actions.`);
      for (const button of buttons) {
        assert(button.classList.contains('ml-icon-button'), `${tab} uses Core icon buttons like Transfer.`);
        assert(!button.dataset.variant && !button.dataset.size, `${tab} uses Transfer's standard size and variant.`);
        if (button.disabled) assert(button.dataset.mlDisabledReason || button.dataset.tooltip, `${tab} explains disabled actions.`);
      }
      const style = getComputedStyle(buttons[0]);
      const dimensions = [style.height, style.paddingTop, style.paddingLeft, style.borderTopWidth];
      if (!reference) reference = dimensions;
      else assert(JSON.stringify(dimensions) === JSON.stringify(reference), `${tab} matches Transfer button dimensions.`);
      buttons[0].scrollIntoView({block: 'center', inline: 'nearest'});
      await onRendered(app, `marketplace-actions-${tab}`);
    }
  } finally { app.activeTab = previousTab; await app.render({force: true}); }
}
