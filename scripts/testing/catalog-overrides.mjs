import {assert} from '/modules/morelord-core/scripts/testing/in-game.js';
import {waitHealth} from '/modules/morelord-core/scripts/testing/health-repairs.js';
import {CompendiumService} from '../services/compendium-service.js';
import {pricingSetting} from '../services/catalog-policy.js';
import {ItemOverrideApp} from '../apps/item-override-app.js';
import {CatalogReviewApp} from '../apps/catalog-review-app.js';
export async function verifyCatalogOverrides({onRendered=async()=>{}}={}){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 const pack=await CompendiumCollection.createCompendium({name:'marketplace-quality-'+foundry.utils.randomID().toLowerCase(),label:'Marketplace regression fixtures',type:'Item',package:'world'});
 const originalPacks=CompendiumService.getAllowedPacks;let editor,review;const fixtures=[];
 try{
  assert(MorelordCore.sources.getAllowedPacks({documentName:'Item'}).some(p=>p.collection===pack.collection),'The fixture pack must be allowed; the test does not enable sources.');
  fixtures.push(...await Item.createDocuments([{name:'Regression unknown magic item',type:'equipment',system:{type:{value:'wondrous'},properties:['mgc'],rarities:[],price:{value:0,denomination:'gp'}}},{name:'Regression variable template',type:'equipment',system:{type:{value:'wondrous'},properties:['mgc'],rarities:['rare','legendary']}},{name:'Regression concrete rare item',type:'equipment',system:{type:{value:'wondrous'},properties:['mgc'],rarities:['rare']}}],{pack:pack.collection}));
  const [unknown,variable]=fixtures,before=JSON.stringify(unknown.toObject());CompendiumService.getAllowedPacks=()=>[pack];CompendiumService.clearCache();
  assert(!(await CompendiumService.getBuyableCatalog()).some(row=>row.uuid===unknown.uuid||row.uuid===variable.uuid),'Unknown and unresolved variable items are not sold as Common.');
  review=await new CatalogReviewApp().render({force:true});assert(review.element.textContent.includes(unknown.name),'Catalog Review names the incomplete item.');
  editor=await new ItemOverrideApp(unknown.uuid).render({force:true});editor.element.querySelector('[name=priceGp]').value='2500';editor.element.querySelector('[name=rarity]').value='rare';editor.element.querySelector('[data-action=save]').click();
  await waitHealth(()=>pricingSetting('itemOverrides',{})[unknown.uuid]?.priceCp===250000&&!editor.rendered,'manual override saved');editor=null;
  CompendiumService.clearCache();const corrected=(await CompendiumService.getBuyableCatalog()).find(row=>row.uuid===unknown.uuid);assert(corrected?.rarityKey==='rare'&&corrected.listPriceCp===250000,'Catalog uses both manual corrections.');assert(JSON.stringify(unknown.toObject())===before,'Source compendium remains unchanged.');
  let blob;const originalUrl=URL.createObjectURL,stop=event=>{if(event.target?.download==='marketplace-overrides.json')event.preventDefault();};document.addEventListener('click',stop,true);
  try{URL.createObjectURL=value=>{blob=value;return originalUrl(value);};review.element.querySelector('[data-action=export]').click();}finally{URL.createObjectURL=originalUrl;document.removeEventListener('click',stop,true);}
  assert(blob,'Export uses the local file helper.');const exported=JSON.parse(await blob.text());assert(exported.items.some(row=>row.uuid===unknown.uuid&&row.priceCp===250000),'Export retains the exact manual price.');assert(!('pricingSeed' in exported),'Exports omit temporary variance state.');
  for(const cancel of [true,false]){
   const transfer=new DataTransfer();transfer.items.add(new File([JSON.stringify({format:'morelord-marketplace-overrides',version:1,items:[{uuid:unknown.uuid,name:unknown.name,priceCp:303000,rarity:'rare',available:true}]})],'overrides.json',{type:'application/json'}));review.element.querySelector('[name=overrideFile]').files=transfer.files;review.element.querySelector('[data-action=import]').click();
   const dialog=await waitHealth(()=>[...foundry.applications.instances.values()].find(app=>app.rendered&&app.options.window?.title==='Import Item Overrides'),'import review');await waitHealth(()=>dialog.element.querySelector('[data-action=no]'),'import buttons');assert(dialog.element.textContent.includes('2500 GP')&&dialog.element.textContent.includes('3030 GP'),'Import review shows current and incoming prices.');dialog.element.querySelector(`[data-action="${cancel?'no':'yes'}"]`).click();await waitHealth(()=>!review.busy,'import completed');assert(pricingSetting('itemOverrides',{})[unknown.uuid].priceCp===(cancel?250000:303000),'Only confirmed imports change the override.');
  }
  await onRendered(review,'catalog-review');
  editor=await new ItemOverrideApp(unknown.uuid).render({force:true});await onRendered(editor,'item-override');await editor.close();editor=null;
 }finally{
  for(const app of foundry.applications.instances.values())if(app.options.window?.title==='Import Item Overrides')await app.close();await editor?.close();await review?.close();CompendiumService.getAllowedPacks=originalPacks;CompendiumService.clearCache();const overrides={...pricingSetting('itemOverrides',{})};for(const fixture of fixtures)delete overrides[fixture.uuid];await game.settings.set('morelord-marketplace','itemOverrides',overrides);await pack.deleteCompendium();
 }
}
