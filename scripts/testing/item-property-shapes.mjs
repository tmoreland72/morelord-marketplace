import {assert} from '../../../morelord-core/scripts/testing/in-game.js';
import {CompendiumService} from '../services/compendium-service.js';
import {canOfferVariants,compatibleWithDefinition,projectVariant} from '../services/item-variants.js';
import {normalizeItemPropertyKeys} from '../services/catalog-policy.js';
import {MorelordShopManagerApp} from '../apps/shop-manager-app.js';
import {MorelordMarketplaceApp} from '../apps/marketplace-app.js';
import {ShopService} from '../services/shop-service.js';

export const itemPropertyShapesCheck={id:'marketplace.item-property-shapes',async run(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 const item={_id:'fixture',name:'Property fixture',type:'weapon',system:{type:{value:'martialM'},properties:{fin:true,mgc:false},price:{value:10,denomination:'gp'}}};
 const original=structuredClone(item),definition={key:'1',category:'weapon',restrictions:{properties:['fin'],allowMagical:false},namePattern:'{} +1',rarity:'uncommon',priceMode:'add',priceCp:100};
 assert(canOfferVariants(item),'Boolean-map properties must remain eligible for variants.');
 assert(compatibleWithDefinition(item,definition),'Boolean maps must match native property restrictions without throwing.');
 assert(JSON.stringify(projectVariant(item,definition,'fixture.items').system.properties)==='["fin","mgc"]','Projection keeps only enabled properties and adds the enchantment property.');
 assert(JSON.stringify(item)===JSON.stringify(original),'Projection must not change the source item.');
 for(const properties of [new Set(['fin']),['fin'],[{value:'fin'}],{fin:true,mgc:false}])assert(JSON.stringify(normalizeItemPropertyKeys(properties))==='["fin"]','Property representations agree.');
 return {booleanMaps:true,projection:true,sourceUnchanged:true};
}};

export function catalogPropertyShapesCheck({onRendered=async()=>{}}={}){return {id:'marketplace.property-map-catalog-and-shops',async run(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 const before=JSON.stringify(game.settings.get('morelord-marketplace','shops'));
 const applications=[];
 try{
  CompendiumService.clearCache();
  const catalog=await CompendiumService.getBuyableCatalog();
  assert(catalog.length>0,'The real configured Buy catalog loads.');
  let mapRows=0;
  for(const pack of CompendiumService.getAllowedPacks())for(const entry of await CompendiumService.getPackIndex(pack)){
   const properties=entry.system?.properties;
   if(properties&&typeof properties==='object'&&!Array.isArray(properties)&&!(properties instanceof Set))mapRows++;
  }
  const manager=new MorelordShopManagerApp();applications.push(manager);await manager.render({force:true});
  assert(manager.element?.isConnected,'Shop Manager renders after catalog loading.');
  await onRendered(manager,'property-map-shop-manager');
  const shops=ShopService.getShops();
  for(const shop of shops){
   const app=new MorelordMarketplaceApp({shopId:shop.id});applications.push(app);await app.render({force:true});
   assert(app.element?.isConnected,`Shop ${shop.name} opens without a catalog exception.`);
   await app.close();
  }
  assert(JSON.stringify(game.settings.get('morelord-marketplace','shops'))===before,'Opening shops leaves their saved configuration and stock unchanged.');
  return {catalogRows:catalog.length,booleanMapIndexRows:mapRows,shopsOpened:shops.length};
 }finally{for(const app of applications)await app.close();}
}};}

/** Feed boolean maps through the real catalog pipeline without changing any pack or its index. */
export function forcedPropertyMapCatalogCheck({expectFailure=false}={}){return {id:'marketplace.cold-property-map-catalog',async run(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');
 const original=CompendiumService.getPackIndex,apps=[],sourceRows=[];
 const before=JSON.stringify(game.settings.get('morelord-marketplace','shops'));
 let mappedRows=0;
 try{
  CompendiumService.getPackIndex=async function(...args){
   const index=await original.apply(this,args);
   const rows=[...index].map(entry=>{
    const properties=entry.system?.properties,keys=normalizeItemPropertyKeys(properties);
    sourceRows.push({entry,properties,keys:JSON.stringify(keys)});mappedRows++;
    return {...entry,system:{...entry.system,properties:{...Object.fromEntries(keys.map(key=>[key,true])),mgc:keys.includes('mgc')}}};
   });
   return new foundry.utils.Collection(rows.map(entry=>[entry._id,entry]));
  };
  CompendiumService.clearCache();
  let catalog,error;
  try{catalog=await CompendiumService.getBuyableCatalog();}catch(cause){error=cause;}
  assert(mappedRows>0,'The cold catalog must actually encounter injected property maps.');
  if(expectFailure){
   assert(error instanceof TypeError&&error.message.includes('properties.includes is not a function'),'The old code must reproduce the reported exception on the same map-shaped indexes.');
   return {reproduced:error.message,mappedRows};
  }
  assert(!error,`Cold map-shaped catalog failed: ${error?.message}`);
  assert(catalog.length>0,'The corrected cold catalog contains real products.');
  const manager=new MorelordShopManagerApp();apps.push(manager);await manager.render({force:true});
  assert(manager.element?.isConnected,'Shop Manager opens against the map-shaped catalog.');
  const buy=new MorelordMarketplaceApp();apps.push(buy);buy.activeTab='buy';await buy.render({force:true});
  assert(buy.element.querySelector('.ml-marketplace-buy-layout'),'Buy renders against the map-shaped catalog.');
  assert(sourceRows.every(row=>row.entry.system?.properties===row.properties&&JSON.stringify(normalizeItemPropertyKeys(row.entry.system?.properties))===row.keys),'The test leaves original compendium indexes unchanged.');
  assert(JSON.stringify(game.settings.get('morelord-marketplace','shops'))===before,'Shop records and stock remain unchanged.');
  return {catalogRows:catalog.length,mappedRows,shopManager:true,buy:true,originalIndexesUnchanged:true};
 }finally{
  for(const app of apps)await app.close();
  CompendiumService.getPackIndex=original;CompendiumService.clearCache();
 }
}};}
