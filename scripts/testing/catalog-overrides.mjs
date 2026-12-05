import {assert} from '/modules/morelord-core/scripts/testing/in-game.js';
import {waitHealth} from '/modules/morelord-core/scripts/testing/health-repairs.js';
import {CompendiumService} from '../services/compendium-service.js';
import {pricingSetting,inspectMerchandise} from '../services/catalog-policy.js';
import {ItemOverrideApp} from '../apps/item-override-app.js';
import {CatalogReviewApp} from '../apps/catalog-review-app.js';
export async function verifyCatalogOverrides({onRendered=async()=>{}}={}){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 globalThis.__marketplaceTestProgress='create fixture';const pack=await CompendiumCollection.createCompendium({name:'marketplace-quality-'+foundry.utils.randomID().toLowerCase(),label:'Marketplace regression fixtures',type:'Item',package:'world'});
 const originalPacks=CompendiumService.getAllowedPacks;let editor,review;const fixtures=[];
 try{
  assert(MorelordCore.sources.getAllowedPacks({documentName:'Item'}).some(p=>p.collection===pack.collection),'The fixture pack must be allowed; the test does not enable sources.');
  fixtures.push(...await Item.createDocuments([{name:'Regression unknown magic item',type:'equipment',system:{type:{value:'wondrous'},properties:['mgc'],rarities:[],price:{value:0,denomination:'gp'}}},{name:'Regression variable template',type:'equipment',system:{type:{value:'wondrous'},properties:['mgc'],rarities:['rare','legendary']}},{name:'Regression concrete rare item',type:'equipment',system:{type:{value:'wondrous'},properties:['mgc'],rarities:['rare']}}],{pack:pack.collection}));
  const [unknown,variable]=fixtures,before=JSON.stringify(unknown.toObject());CompendiumService.getAllowedPacks=()=>[pack];CompendiumService.clearCache();
  globalThis.__marketplaceTestProgress='catalog classification';const initialCatalog=await CompendiumService.getBuyableCatalog();assert(!initialCatalog.some(row=>row.uuid===unknown.uuid||row.uuid===variable.uuid),'Unknown and unresolved variable items are not sold as Common. '+JSON.stringify(fixtures.map(item=>({name:item.name,source:item.toObject().system,inspection:inspectMerchandise(item)}))));
  globalThis.__marketplaceTestProgress='render review';review=await new CatalogReviewApp().render({force:true});assert(review.element.textContent.includes(unknown.name),'Catalog Review names the incomplete item.');
  const itemControl=review.element.querySelector(`[data-action=preview][data-uuid="${unknown.uuid}"]`);assert(itemControl.matches('a.content-link')&&itemControl.parentElement.matches('.ml-item-row[data-size=compact]')&&itemControl.parentElement.querySelector('img'),'Preview uses a compact Core thumbnail row and outlined name link.');assert(parseFloat(getComputedStyle(itemControl).borderTopWidth)>0,'Only the compact name link has an outline.');
  globalThis.__marketplaceTestProgress='preview';review.element.querySelector(`[data-action=preview][data-uuid="${unknown.uuid}"]`).click();await waitHealth(()=>review.itemPreview?.rendered,'catalog item preview opens');assert(review.itemPreview.isEditable===false,'Catalog item preview is read-only.');await review.itemPreview.close();assert(JSON.stringify(unknown.toObject())===before,'Previewing does not change the item.');
  globalThis.__marketplaceTestProgress='save override';editor=await new ItemOverrideApp(unknown.uuid).render({force:true});editor.element.querySelector('[name=priceGp]').value='2500';editor.element.querySelector('[name=rarity]').value='rare';editor.element.querySelector('[data-action=save]').click();
  await waitHealth(()=>pricingSetting('itemOverrides',{})[unknown.uuid]?.priceCp===250000&&!editor.rendered,'manual override saved');editor=null;
  CompendiumService.clearCache();const corrected=(await CompendiumService.getBuyableCatalog()).find(row=>row.uuid===unknown.uuid);assert(corrected?.rarityKey==='rare'&&corrected.listPriceCp===250000,'Catalog uses both manual corrections.');assert(JSON.stringify(unknown.toObject())===before,'Source compendium remains unchanged.');
  globalThis.__marketplaceTestProgress='export';let blob;const originalUrl=URL.createObjectURL,stop=event=>{if(event.target?.download==='marketplace-overrides.json')event.preventDefault();};document.addEventListener('click',stop,true);
  try{URL.createObjectURL=value=>{blob=value;return originalUrl(value);};review.element.querySelector('[data-action=export]').click();}finally{URL.createObjectURL=originalUrl;document.removeEventListener('click',stop,true);}
  assert(blob,'Export uses the local file helper.');const exported=JSON.parse(await blob.text());assert(exported.items.some(row=>row.uuid===unknown.uuid&&row.priceCp===250000),'Export retains the exact manual price.');assert(!('pricingSeed' in exported),'Exports omit temporary variance state.');
  for(const cancel of [true,false]){globalThis.__marketplaceTestProgress=cancel?'cancel import':'confirm import';
   const transfer=new DataTransfer();transfer.items.add(new File([JSON.stringify({format:'morelord-marketplace-overrides',version:1,items:[{uuid:unknown.uuid,name:unknown.name,priceCp:303000,rarity:'rare',available:true}]})],'overrides.json',{type:'application/json'}));review.element.querySelector('[name=overrideFile]').files=transfer.files;review.element.querySelector('[name=overrideFile]').dispatchEvent(new Event('change',{bubbles:true}));
   const dialog=await waitHealth(()=>[...foundry.applications.instances.values()].find(app=>app.rendered&&app.options.window?.title==='Import Item Overrides'),'import review');await waitHealth(()=>dialog.element.querySelector('[data-action=no]'),'import buttons');assert(dialog.element.textContent.includes('2500 GP')&&dialog.element.textContent.includes('3030 GP'),'Import review shows current and incoming prices.');dialog.element.querySelector(`[data-action="${cancel?'no':'yes'}"]`).click();await waitHealth(()=>!review.busy,'import completed');assert(pricingSetting('itemOverrides',{})[unknown.uuid].priceCp===(cancel?250000:303000),'Only confirmed imports change the override.');
  }
  globalThis.__marketplaceTestProgress='captures';await onRendered(review,'catalog-review');
  editor=await new ItemOverrideApp(unknown.uuid).render({force:true});await onRendered(editor,'item-override');await editor.close();editor=null;
 }finally{
  globalThis.__marketplaceTestProgress='cleanup overrides';for(const app of foundry.applications.instances.values())if(app.options.window?.title==='Import Item Overrides')await app.close();await editor?.close();await review?.itemPreview?.close();await review?.close();CompendiumService.getAllowedPacks=originalPacks;CompendiumService.clearCache();const overrides={...pricingSetting('itemOverrides',{})};for(const fixture of fixtures)delete overrides[fixture.uuid];await game.settings.set('morelord-marketplace','itemOverrides',overrides);await pack.deleteCompendium();
 }
}


export async function verifyReportedCatalogItems(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');const pack=CompendiumService.getAllowedPacks().find(p=>p.collection==='dnd-dungeon-masters-guide.equipment');if(!pack)return;
 const index=await CompendiumService.getPackIndex(pack);
 for(const [id,expected] of [['dmgBeltOfGiantSt',null],['dmgWeapon12or300',null],['dmghilBeltofGian','rare']]){
  const entry=index.get(id);if(!entry)continue;const row=CompendiumService.indexEntryToMarketplaceRow(pack,entry,null);assert(expected?row?.rarityKey===expected:row===null,`Native ${entry.name} has the expected catalog classification.`);
 }
}

export async function verifyLivePricing(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 const {PricingService}=await import('../services/pricing-service.js'),{CurrencyService}=await import('../services/currency-service.js'),{ShopService}=await import('../services/shop-service.js'),{ShopProfileModel}=await import('../models/shop-profile.js'),{ShopTransactionService}=await import('../services/shop-transaction-service.js'),{TransactionApprovalService}=await import('../services/transaction-approval-service.js'),{MorelordMarketplaceApp}=await import('../apps/marketplace-app.js');
 const ID='morelord-marketplace',settingKeys=['enableBuying','enableLocations','enablePriceVariance','postTransactionCards'],original=Object.fromEntries(settingKeys.map(key=>[key,game.settings.get(ID,key)]));
 const pack=await CompendiumCollection.createCompendium({name:'marketplace-pricing-'+foundry.utils.randomID().toLowerCase(),label:'Marketplace pricing regression',type:'Item',package:'world'}),originalPacks=CompendiumService.getAllowedPacks;let actor,shop,app,editor;const fixtures=[];
 try{
  assert(MorelordCore.sources.getAllowedPacks({documentName:'Item'}).some(p=>p.collection===pack.collection),'Pricing fixture pack is allowed.');
  fixtures.push(...await Item.createDocuments(['common','uncommon','rare','veryRare','legendary'].map(rarity=>({name:'Regression pricing '+rarity,type:'equipment',system:{type:{value:'wondrous'},properties:['mgc'],rarities:[rarity]}})),{pack:pack.collection}));
  for(const [key,value] of Object.entries({enableBuying:true,enableLocations:false,enablePriceVariance:true,postTransactionCards:false}))await game.settings.set(ID,key,value);
  CompendiumService.getAllowedPacks=()=>[pack];CompendiumService.clearCache();
  actor=await Actor.create({name:'Marketplace pricing regression shopper',type:'character',system:{currency:{gp:1000000}}},{renderSheet:false});
  let catalog=await CompendiumService.getBuyableCatalog();assert(catalog.length===5,'All five concrete rarity fixtures are priced.');
  for(const item of fixtures){const row=catalog.find(row=>row.uuid===item.uuid);assert(row.listPriceCp===PricingService.getItemPriceCp(item),'Index and full document quotes match.');}
  CompendiumService.clearCache();assert(JSON.stringify((await CompendiumService.getBuyableCatalog()).map(row=>row.listPriceCp))===JSON.stringify(catalog.map(row=>row.listPriceCp)),'Rebuilding the catalog preserves rolled quotes.');
  app=new MorelordMarketplaceApp();app.activeTab='buy';app.filters.search='Regression pricing';await app.render({force:true});const action=app.element.querySelector(`[data-action=editItemOverride][data-document-id="${fixtures[0].id}"]`);assert(action,'Buy tab exposes the item price override action.');action.click();editor=await waitHealth(()=>[...foundry.applications.instances.values()].find(window=>window.rendered&&window.options.window?.title==='Item Override'),'Buy item override opens');await editor.close();editor=null;await app.close();app=null;
  const item=fixtures[2],row=catalog.find(row=>row.uuid===item.uuid),line={packId:pack.collection,documentId:item.id,quantity:1,priceCp:row.buyPriceCp};let before=CurrencyService.currencyToCp(CurrencyService.getCurrency(actor));
  const bought=await CompendiumService.buyCart({actor,items:[line]});assert(bought.ok&&CurrencyService.currencyToCp(CurrencyService.getCurrency(actor))===before-line.priceCp,'Live Buy cart charges its displayed quote.');
  const overrides={...pricingSetting('itemOverrides',{}),[item.uuid]:{name:item.name,priceCp:row.listPriceCp+100}};await game.settings.set(ID,'itemOverrides',overrides);before=CurrencyService.currencyToCp(CurrencyService.getCurrency(actor));let rejected=false;try{await CompendiumService.buyCart({actor,items:[line]});}catch(error){rejected=/price changed/.test(error.message);}assert(rejected,'A corrected price rejects an old Buy quote.');assert(CurrencyService.currencyToCp(CurrencyService.getCurrency(actor))===before,'Rejected quote charges nothing.');
  rejected=false;try{await TransactionApprovalService.executeApprovedBuy({actorUuid:actor.uuid,quantity:1,totalPriceCp:line.priceCp,payload:{packId:pack.collection,documentId:item.id}});}catch(error){rejected=/price changed/.test(error.message);}assert(rejected,'An old approval quote is rejected.');
  const current=PricingService.getBuyPriceCp(PricingService.getItemPriceCp(item));await TransactionApprovalService.executeApprovedBuy({actorUuid:actor.uuid,quantity:1,totalPriceCp:current,payload:{packId:pack.collection,documentId:item.id}});assert(CurrencyService.currencyToCp(CurrencyService.getCurrency(actor))===before-current,'Current approval quote charges the correct value.');
  shop=ShopProfileModel.create({name:'Marketplace pricing regression shop',type:'custom'});Object.assign(shop,{compendiums:[pack.collection],itemTypes:[],itemOptions:[],rarities:[],buyModifier:1,inventoryMode:'unlimited',randomInventory:{enabled:false}});shop=await ShopService.saveShop(shop);catalog=await CompendiumService.getBuyableCatalog(shop);
  shop=await ShopService.restock(shop.id,catalog);const after=await CompendiumService.getBuyableCatalog(shop);for(const source of fixtures){const offer=after.find(row=>row.uuid===source.uuid);assert(offer?.listPriceCp===PricingService.getItemPriceCp(source,shop),'Restocked shop and authoritative prices match.');}assert(shop.restock.lastRestockedAt>0,'Restocking records the new price epoch.');
  const offer=after.find(row=>row.uuid===fixtures[0].uuid);before=CurrencyService.currencyToCp(CurrencyService.getCurrency(actor));const result=await ShopTransactionService.checkout({shopId:shop.id,actorId:actor.id,fundingActorId:actor.id,items:[{packId:pack.collection,documentId:fixtures[0].id,quantity:1,priceCp:offer.buyPriceCp}],expectedRevision:shop.revision});assert(result.ok&&CurrencyService.currencyToCp(CurrencyService.getCurrency(actor))===before-offer.buyPriceCp,'Live shop checkout charges the post-restock quote.');
 }finally{
  await editor?.close();await app?.close();if(actor)await actor.delete();if(shop)await game.settings.set(ID,'shops',game.settings.get(ID,'shops').filter(entry=>entry.id!==shop.id));const overrides={...pricingSetting('itemOverrides',{})};for(const fixture of fixtures)delete overrides[fixture.uuid];await game.settings.set(ID,'itemOverrides',overrides);CompendiumService.getAllowedPacks=originalPacks;CompendiumService.clearCache();for(const [key,value] of Object.entries(original))await game.settings.set(ID,key,value);await pack.deleteCompendium();
 }
}


export async function cleanupCatalogFixtures(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 for(const pack of [...game.packs].filter(p=>p.collection.startsWith('world.marketplace-quality-')&&p.metadata.label==='Marketplace regression fixtures')){
  const items=await pack.getDocuments();assert(items.every(item=>item.name.startsWith('Regression ')),'Only verified regression packs are cleaned.');const overrides={...pricingSetting('itemOverrides',{})};for(const item of items)delete overrides[item.uuid];await game.settings.set('morelord-marketplace','itemOverrides',overrides);await pack.deleteCompendium();
 }
}
