import {CompendiumService} from '../services/compendium-service.js';
import {loadAllowedItem} from '../services/configured-sources.js';
import {getVariantDefinitions} from '../services/item-variants.js';
import {grantPurchasedItems} from '../services/purchase-items.js';
import {TransactionApprovalService} from '../services/transaction-approval-service.js';
import {CurrencyService} from '../services/currency-service.js';
import {PricingService} from '../services/pricing-service.js';
import {MorelordMarketplaceApp} from '../apps/marketplace-app.js';
const assert=(value,message)=>{if(!value)throw Error(message);};
/** Real configured sources, native effects, and persisted disposable inventory. */
export async function verifyItemVariants({onRendered}={}){
 if(game.world.id!=='dev1'||!game.user.isGM)throw Error('GM Dev1 required.');
 CompendiumService.clearCache();const definitions=await getVariantDefinitions(),catalog=await CompendiumService.getBuyableCatalog();
 assert(!catalog.some(row=>definitions.some(definition=>definition.templateUuid===row.uuid)),'An enchantment template is standalone merchandise');
 for(const key of ['weapon:1','armor:3','shield:2','ammo:1','armor:adamantine','armor:mithral'])assert(definitions.some(d=>`${d.category}:${d.key}`===key),'Missing configured native template '+key);
 let actor,app;const checked=[];
 try{
  actor=await Actor.create({name:'Marketplace variant regression fixture',type:'character',system:{currency:{gp:1000000}}});
  for(const [type,variant] of [['weapon','1'],['equipment','2'],['equipment','3'],['consumable','1'],['equipment','adamantine'],['equipment','mithral']]){
   const candidates=catalog.filter(row=>row.typeKey===type&&row.documentId.endsWith('~'+variant));let loaded,row;
   for(const candidate of candidates){const result=await loadAllowedItem(candidate.packId,candidate.documentId);if(result.status==='ok'&&result.item.type===type&&(variant!=='2'||result.item.system.type.value==='shield')){loaded=result.item;row=candidate;break;}}
   assert(loaded,'Missing concrete product '+type+' '+variant);
   const raw=await loadAllowedItem(row.packId,row.baseDocumentId,{raw:true}),before=JSON.stringify(raw.item.toObject());
   assert(loaded.effects.some(effect=>effect.type==='enchantment'),'Native enchantment missing');
   if(variant==='adamantine')assert(loaded.system.properties.has('ada'),'Adamantine property missing');
   else if(variant==='mithral'){assert(!loaded.system.properties.has('stealthDisadvantage'),'Mithral stealth penalty remains');assert(!Number(loaded.system.strength),'Mithral Strength requirement remains');}
   else assert(Number(loaded.system.magicalBonus??loaded.system.armor?.magicalBonus)===Number(variant),'Native bonus missing');
   assert(PricingService.getItemPriceCp(loaded)===row.listPriceCp,'Projected and native prices differ for '+loaded.name);
   await grantPurchasedItems(actor,loaded,1);const count=actor.items.size;await grantPurchasedItems(actor,loaded,1);assert(actor.items.size===count,'Same variant did not merge');
   const owned=actor.items.find(item=>item.flags['morelord-marketplace']?.productIdentity===loaded.flags['morelord-marketplace'].productIdentity);
   assert(owned?.system.quantity===(type==='consumable'?40:2),'Wrong delivered units');
   if(type==='consumable'){
    const price=PricingService.getBuyPriceCp(row.listPriceCp),transaction={totalPriceCp:price};
    let money=CurrencyService.currencyToCp(CurrencyService.getCurrency(actor));
    const line={packId:row.packId,documentId:row.documentId,quantity:1,unitPriceCp:price,unitSize:20};
    await TransactionApprovalService.executeApprovedBuyCart(transaction,actor,actor,[line]);
    assert(owned.system.quantity===60,'Approved ammunition purchase did not grant 20');
    assert(CurrencyService.currencyToCp(CurrencyService.getCurrency(actor))===money-price,'Wrong approved price');
    let blocked=false;try{await TransactionApprovalService.executeApprovedBuyCart(transaction,actor,actor,[{...line,unitSize:undefined}]);}catch(error){blocked=/predates/.test(error.message);}assert(blocked,'Legacy ammo request accepted');
    await owned.update({'system.quantity':47});money=CurrencyService.currencyToCp(CurrencyService.getCurrency(actor));
    const sellPrice=PricingService.getSellPriceCp(PricingService.getItemPriceCp(owned),null,Number(game.settings.get('morelord-marketplace','sellRate')??1));
    await TransactionApprovalService.executeApprovedSellCart({requestedByUserId:game.user.id,totalPriceCp:sellPrice},actor,[{itemId:owned.id,quantity:1,unitSize:20,unitPriceCp:sellPrice}]);
    assert(owned.system.quantity===27,'Selling lost loose ammunition');assert(CurrencyService.currencyToCp(CurrencyService.getCurrency(actor))>money,'Selling did not pay');
   }
   assert(JSON.stringify(raw.item.toObject())===before,'Source mutated');checked.push({name:loaded.name,quantity:owned.system.quantity,priceCp:row.listPriceCp});
  }
  const variants=actor.items.filter(item=>item.type==='equipment');assert(variants.length===4,'Distinct armor variants merged');
  if(onRendered){app=new MorelordMarketplaceApp();app.activeTab='buy';app.filters.search='Splint';await app.render({force:true});const select=app.element.querySelector('[data-variant-group]');assert(select,'Buy variant selector missing');assert(select.hasAttribute('aria-label')&&!select.closest('label'),'Only the accessible variant label should remain');const material=[...select.options].find(option=>option.textContent==='Mithral');assert(material,'Mithral choice missing');select.value=material.value;select.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(resolve=>setTimeout(resolve,1000));assert(app.element.querySelector('[data-variant-group]').value===material.value,'Variant selection not retained');await onRendered(app,'buy-variants');}
  return {checked,products:catalog.length};
 }catch(error){throw Error(error.stack);}finally{if(app)await app.close();if(actor)await actor.delete();}
}
