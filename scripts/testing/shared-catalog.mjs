import {assert} from '../../../morelord-core/scripts/testing/in-game.js';
export const sharedCatalogCheck={id:'marketplace.shared-buy-catalog',async run(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 let app;const gm=game.modules.get('morelord-game-master')?.api,wasOpen=document.body.classList.contains('mlgm-open'),get=game.settings.get;gm?.toggle(false);
 try{
  game.settings.get=function(module,key,...options){return module==='morelord-marketplace'&&key==='enableLocations'&&!options[0]?.document?false:get.call(this,module,key,...options);};
  app=await game.modules.get('morelord-marketplace').api.open();
  app.element.querySelector('[data-action="switchTab"][data-tab="buy"]').click();
  for(let attempt=0;attempt<300&&!app.element.querySelector('[data-action="buyItem"]');attempt++)await new Promise(resolve=>setTimeout(resolve,30));
  assert(app.element.querySelector('.ml-marketplace-buy-layout'),'Marketplace consumes the shared catalog layout.');
  assert(app.element.querySelector('[data-action="buyItem"]'),'Buy retains purchasing actions.');
  assert(app.element.querySelector('[data-action="checkoutCart"]'),'Buy retains the purchase cart.');
  assert(!app.element.querySelector('[data-action="addReward"]'),'Reward actions are absent from Marketplace.');
  assert(getComputedStyle(app.element.querySelector('.ml-marketplace-cart-panel')).display==='flex','Shared cart styling is loaded.');
  return {sharedTemplate:true,purchaseActions:true,rewardActionsAbsent:true};
 }finally{await app?.close();game.settings.get=get;gm?.toggle(wasOpen);}
}};
