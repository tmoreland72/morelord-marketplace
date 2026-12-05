import {createEnchantedItem} from '../../../morelord-core/scripts/services/item-enchantment.js';
import {MODULE_ID} from '../constants.js';
import {getAllowedPacks,loadAllowedItem} from './configured-sources.js';
import {itemOverride,inspectMerchandise,standardRarityPrice} from './catalog-policy.js';
import {isAmmunition,splitVariantId,sourcePriceFactor} from './trade-units.js';
import {CurrencyService} from './currency-service.js';
let definitions;
export function clearVariantDefinitions(){definitions=null;}
export function variantCategory(item){const type=item.system?.type?.value??item.system?.type;if(isAmmunition(item))return 'ammo';if(item.type==='weapon')return 'weapon';if(item.type==='equipment'&&type==='shield')return 'shield';if(item.type==='equipment'&&['light','medium','heavy','armor'].includes(type))return 'armor';return null;}
export function canOfferVariants(item){const system=item.system??{},properties=system.properties instanceof Set?[...system.properties]:system.properties??[];return variantCategory(item)&&!inspectMerchandise(item).reasons.length&&!(properties.has?.('mgc')||(Array.isArray(properties)?properties.includes('mgc'):properties.mgc))&&!Number(system.magicalBonus)&&!Number(system.armor?.magicalBonus);}
export function enchantmentDefinition(template,activity,effect){
 const identifier=template.system?.identifier??'',match=/^(weapon|armor|shield|ammunition)-(?:1-2-or-3|[123])$/.exec(identifier);if((!match&&!['adamantine-armor','mithral-armor'].includes(identifier))||effect.type!=='enchantment')return null;
 const material=['adamantine-armor','mithral-armor'].includes(identifier)?identifier.split('-')[0]:null;
 const category=material?'armor':match[1]==='ammunition'?'ammo':match[1],changes=effect.system?.changes??[],bonusKey=['armor','shield'].includes(category)?'system.armor.magicalBonus':'system.magicalBonus';
 const bonus=Number(changes.find(change=>change.key===bonusKey)?.value),rarity=changes.find(change=>change.key==='system.rarity')?.value,namePattern=changes.find(change=>change.key==='name')?.value,price=changes.find(change=>change.key==='system.price.value');
 if((!material&&![1,2,3].includes(bonus))||!['uncommon','rare','veryRare','veryrare','legendary'].includes(rarity)||typeof namePattern!=='string'||!namePattern.includes('{}'))return null;
 if(price&&(!['add','override'].includes(price.type)||!Number.isFinite(Number(price.value))||Number(price.value)<0))return null;
 const denomination=changes.find(change=>change.key==='system.price.denomination')?.value;if(denomination&&denomination!=='gp')return null;
 if(!activity.effects.some(profile=>profile._id===effect.id&&!profile.uuid))return null;
 return {category,key:material??String(bonus),bonus:material?0:bonus,order:material==='adamantine'?4:material==='mithral'?5:bonus,label:material==='adamantine'?'Adamantine':material==='mithral'?'Mithral':`+${bonus}`,restrictions:{type:activity.restrictions?.type??'',categories:[...(activity.restrictions?.categories??[])],properties:[...(activity.restrictions?.properties??[])],allowMagical:activity.restrictions?.allowMagical===true},img:changes.find(change=>change.key==='img')?.value,rarity,priceMode:price?.type??'rarity',priceCp:price?Math.round(Number(price.value)*100):standardRarityPrice(rarity.toLowerCase())*100,namePattern,templateUuid:template.uuid,packId:template.pack,documentId:template.id,activityId:activity.id,effectId:effect.id};
}
export function compatibleWithDefinition(item,definition){
 if(variantCategory(item)!==definition.category)return false;
 const type=item.system?.type?.value??item.system?.type,base=item.system?.type?.baseItem||item.system?.baseItem||'',identifier=item.system?.identifier??'';
 if(['adamantine','mithral'].includes(definition.key)&&(!['medium','heavy'].includes(type)||['hide','hide-armor'].includes(base)||['hide','hide-armor'].includes(identifier)))return false;
 const restrictions=definition.restrictions??{},properties=item.system?.properties instanceof Set?[...item.system.properties]:item.system?.properties??[];
 if(restrictions.type&&restrictions.type!==item.type)return false;
 if(restrictions.categories?.length&&!restrictions.categories.includes(type))return false;
 if(restrictions.properties?.length&&!restrictions.properties.some(property=>properties.includes(property)))return false;
 return restrictions.allowMagical!==false||!properties.includes('mgc');
}

export async function getVariantDefinitions(indexedPacks){
 if(definitions)return definitions;
 const pending=(async()=>{
  const {CompendiumService}=await import('./compendium-service.js');
  const packs=indexedPacks??await Promise.all(getAllowedPacks().map(async pack=>({pack,index:await CompendiumService.getPackIndex(pack)})));
  const found=new Map();for(const {pack,index}of [...packs].sort((a,b)=>a.pack.collection.localeCompare(b.pack.collection)))for(const entry of index){
   if(!/^(?:(weapon|armor|shield|ammunition)-(?:1-2-or-3|[123])|adamantine-armor|mithral-armor)$/.test(entry.system?.identifier??''))continue;
   const loaded=await loadAllowedItem(pack.collection,entry._id,{raw:true});if(loaded.status!=='ok')continue;const template=loaded.item;
   if(itemOverride(template).available===false||template.getFlag?.(MODULE_ID,'purchasable')===false)continue;
   for(const activity of template.system.activities?.values?.()??[])if(activity.type==='enchant')for(const effect of template.effects){const definition=enchantmentDefinition(template,activity,effect);if(definition&&!found.has(`${definition.category}:${definition.key}`))found.set(`${definition.category}:${definition.key}`,definition);}
  }return [...found.values()];
 })();definitions=pending;try{return await pending;}catch(error){if(definitions===pending)definitions=null;throw error;}
}
export function projectVariant(entry,definition,packId){
 const data=structuredClone(entry),id=entry._id,basePrice=Number(entry.system?.price?.value??entry.system?.price??0)*CurrencyService.copperRate(entry.system?.price?.denomination??'gp')*sourcePriceFactor(entry),price=definition.priceMode==='add'?basePrice+definition.priceCp:definition.priceCp;
 data._id=`${id}~${definition.key}`;if(definition.img)data.img=definition.img;data.name=definition.namePattern.replaceAll('{}',entry.name);data.system={...data.system,rarities:[definition.rarity],rarity:definition.rarity,properties:[...new Set([...(entry.system?.properties instanceof Set?[...entry.system.properties]:entry.system?.properties??[]),'mgc'])],price:{value:Math.round(price),denomination:'cp'},quantity:isAmmunition(entry)?20:1};
 data.flags={...data.flags,[MODULE_ID]:{...data.flags?.[MODULE_ID],productIdentity:`Compendium.${packId}.Item.${data._id}`,enchantmentVariant:definition.key,templateUuid:definition.templateUuid,bundlePricing:isAmmunition(entry)}};delete data.flags[MODULE_ID].customPrice;
 return data;
}
export async function loadVariantItem(packId,documentId){
 const parsed=splitVariantId(documentId);if(!parsed?.variant)return {status:'missing'};const loaded=await loadAllowedItem(packId,parsed.baseId);if(loaded.status!=='ok')return loaded;const base=loaded.item;
 if(!canOfferVariants(base))return {status:'denied'};const definition=(await getVariantDefinitions()).find(row=>row.category===variantCategory(base)&&row.key===parsed.variant);if(!definition||!compatibleWithDefinition(base,definition))return {status:'denied'};
 const template=await loadAllowedItem(definition.packId,definition.documentId,{raw:true});if(template.status!=='ok')return {status:'denied'};const activity=template.item.system.activities.get(definition.activityId),effect=template.item.effects.get(definition.effectId);if(!activity||!effect)return {status:'missing'};
 const current=enchantmentDefinition(template.item,activity,effect);if(!current||current.key!==parsed.variant)return {status:'denied'};
 const source=base.toObject();delete source._id;delete source.folder;const gp=Number(base.system.price?.value??0)*CurrencyService.copperRate(base.system.price?.denomination??'gp')/100;
 source.system.price={value:current.priceMode==='rarity'?current.priceCp/100:gp,denomination:'gp'};source.flags={...source.flags,[MODULE_ID]:{...source.flags?.[MODULE_ID],productIdentity:`Compendium.${packId}.Item.${documentId}`,enchantmentVariant:parsed.variant,bundlePricing:isAmmunition(base),templateUuid:definition.templateUuid},core:{...source.flags?.core,sourceId:`Compendium.${packId}.Item.${parsed.baseId}`}};delete source.flags[MODULE_ID].customPrice;
 if(isAmmunition(base))source.system.quantity=20;
 const result=await createEnchantedItem(new CONFIG.Item.documentClass(source),activity,definition.effectId);return {status:'ok',item:result};
}
export function normalizeAmmunition(item){
 if(!isAmmunition(item)||item.flags?.[MODULE_ID]?.bundlePricing)return item;
 const data=item.toObject(),factor=sourcePriceFactor(item);delete data._id;delete data.folder;
 if(data.system.price)data.system.price={...data.system.price,value:Number(data.system.price.value??0)*factor};
 data.system.quantity=20;data.flags={...data.flags,[MODULE_ID]:{...data.flags?.[MODULE_ID],bundlePricing:true,productIdentity:item.uuid},core:{...data.flags?.core,sourceId:item.uuid}};
 const custom=data.flags[MODULE_ID].customPrice;if(custom)data.flags[MODULE_ID].customPrice={...custom,value:Number(custom.value)*factor};return new CONFIG.Item.documentClass(data);
}
