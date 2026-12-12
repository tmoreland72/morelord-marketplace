import {productReference,sourcePriceFactor} from './trade-units.js';
import {itemRarities} from '../../../morelord-core/scripts/services/item-rarity.js';
import {MODULE_ID} from '../constants.js';
export const RARITIES=['common','uncommon','rare','veryrare','legendary','artifact'];
export const VARIANCE_FORMULAS={common:'(1d6+1)*10',uncommon:'1d6+100',rare:'2d10*1000',veryrare:'(1d4+1)*10000',legendary:'2d6*25000'};
const STANDARD={common:100,uncommon:400,rare:4000,veryrare:40000,legendary:200000};
export function standardRarityPrice(rarity){return STANDARD[rarity]??null;}
export function pricingSetting(key,fallback){try{return globalThis.game?.settings?.get(MODULE_ID,key)??fallback;}catch{return fallback;}}
export function catalogUuid(item){if(productReference(item))return productReference(item);if(item?.uuid?.startsWith('Compendium.'))return item.uuid;const source=item?.flags?.core?.sourceId??item?.getFlag?.('core','sourceId')??item?._stats?.compendiumSource;return source?.startsWith('Compendium.')?source:item?.uuid??(item?.pack&&item?.id?`Compendium.${item.pack}.Item.${item.id}`:null);}
export function itemOverride(item){return pricingSetting('itemOverrides',{})[catalogUuid(item)]??{};}
/** dnd5e item properties may be a Set, array, boolean map, or missing depending on source. */
export function normalizeItemPropertyKeys(rawProperties){
 if(rawProperties instanceof Set)return [...rawProperties];
 if(Array.isArray(rawProperties))return rawProperties.map(property=>property?.value??property).filter(Boolean);
 if(rawProperties&&typeof rawProperties==='object')return Object.keys(rawProperties).filter(key=>rawProperties[key]);
 return [];
}
export function inspectMerchandise(item){
 const system=(item?.flags?.[MODULE_ID]?.enchantmentVariant?item.system:item?._source?.system??item?.system)??{},override=itemOverride(item),rawRarities=itemRarities(system),rarities=rawRarities.filter(r=>RARITIES.includes(r));
 const activities=system.activities instanceof Map?[...system.activities.values()]:Object.values(system.activities??{});
 const type=system.type?.value??system.type;
 const needsBase=item.type==='weapon'||(item.type==='equipment'&&['','armor','light','medium','heavy','shield'].includes(type??''));
 const baseItem=system.baseItem||system.type?.baseItem;
 // Real consumables (for example enchanting oils) can also have enchant activities.
 const template=item.type==='enchantment'||type==='enchantment'||system.type?.subtype==='enchantment'||(needsBase&&!baseItem&&activities.some(a=>a.type==='enchant'||a.type==='enchantment'));
 const properties=normalizeItemPropertyKeys(system.properties);
 const magical=properties.includes('mgc')||Boolean(system.attunement&&system.attunement!=='none')||rawRarities.length>0;
 const rarity=override.rarity??(rarities.length===1?rarities[0]:null);
 const reasons=[];if(template)reasons.push('Enchantment template: choose a concrete item and compatible variant instead of buying the template.');
 if(rarities.length>1||rawRarities.some(r=>r==='varies'||r==='variable'))reasons.push('Variable item: create a concrete version in an allowed compendium before selling it.');
 if(magical&&!rarity)reasons.push('Unknown rarity: review the source or set a rarity override.');
 if(override.available===false)reasons.push('Excluded by a GM override.');
 return {rarity,magical,template,reasons,override};
}
/** Seeded dice keep catalog, checkout, and every client on the same quote. */
export function variedPriceGp(rarity,key){
 let state=2166136261;for(const character of String(key)){state=Math.imul(state^character.charCodeAt(0),16777619)>>>0;}
 const die=sides=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return 1+Math.floor(((t^(t>>>14))>>>0)/4294967296*sides);};
 switch(rarity){case 'common':return (die(6)+1)*10;case 'uncommon':return die(6)+100;case 'rare':return (die(10)+die(10))*1000;case 'veryrare':return (die(4)+1)*10000;case 'legendary':return (die(6)+die(6))*25000;default:return null;}
}
export function merchandisePrice(item,shop=null){
 const info=inspectMerchandise(item),override=info.override;
 if(Number.isSafeInteger(override.priceCp)&&override.priceCp>0)return {value:override.priceCp,denomination:'cp'};
 const custom=item.getFlag?.(MODULE_ID,'customPrice')??item.flags?.[MODULE_ID]?.customPrice;if(custom)return {...custom,value:Number(custom.value)*sourcePriceFactor(item)};
 if(pricingSetting('enablePriceVariance',false)===true&&info.rarity&&VARIANCE_FORMULAS[info.rarity]&&!info.template){
  const uuid=catalogUuid(item);if(uuid){const epoch=shop?.restock?.lastRestockedAt??0;return {value:variedPriceGp(info.rarity,`${globalThis.game?.world?.id??''}:${pricingSetting('pricingSeed','')}:${shop?.id??'global'}:${epoch}:${uuid}`),denomination:'gp'};}
 }
 const price=(item?.flags?.[MODULE_ID]?.enchantmentVariant?item.system:item?._source?.system??item.system)?.price,value=Number(typeof price==='number'?price:price?.value);
 if(Number.isFinite(value)&&value>0)return {value:value*sourcePriceFactor(item),denomination:price?.denomination??'gp'};
 const fallback=STANDARD[info.rarity];return fallback?{value:fallback,denomination:'gp'}:null;
}
export function validateOverrideFile(data){
 if(data?.format!=='morelord-marketplace-overrides'||![1,2].includes(data.version)||!Array.isArray(data.items)||data.items.length>10000)throw Error('Use a Marketplace overrides export (version 1 or 2, at most 10,000 items).');
 const result={};for(const row of data.items){
  if(!row||typeof row.uuid!=='string'||row.uuid.length>512||!/^Compendium\.[\w-]+\.[\w-]+\.Item\.[\w-]+(?:~(?:[123]|adamantine|mithral))?$/.test(row.uuid))throw Error('Every override needs a unique compendium Item UUID.');
  if(row.variant!=null&&(!(data.version===2)||![1,2,3,'adamantine','mithral'].includes(row.variant)||row.uuid.includes('~')))throw Error('Variant overrides require a version-2 file and a supported enchantment or armor material choice.');
  const key=row.variant?`${row.uuid}~${row.variant}`:row.uuid;if(Object.hasOwn(result,key))throw Error('Every product override needs a unique identity.');
  const record={name:String(row.name??'').slice(0,250)};
  if(row.priceCp!=null){if(!Number.isSafeInteger(row.priceCp)||row.priceCp<=0||row.priceCp>1e12)throw Error('Override prices must be positive whole copper values (maximum 10 billion GP).');record.priceCp=row.priceCp;}
  if(row.rarity!=null){if(!RARITIES.includes(row.rarity))throw Error('Invalid override rarity.');record.rarity=row.rarity;}
  if(row.available!=null){if(typeof row.available!=='boolean')throw Error('Availability must be true or false.');record.available=row.available;}
  if(!('priceCp' in record)&&!record.rarity&&record.available==null)throw Error('An override needs a price, rarity, or availability correction.');result[key]=record;
 }return result;
}
export function exportOverrides(){return {format:'morelord-marketplace-overrides',version:2,items:Object.entries(pricingSetting('itemOverrides',{})).map(([key,record])=>{const [uuid,bonus]=key.split('~');return {uuid,...(bonus?{variant:/^[123]$/.test(bonus)?Number(bonus):bonus}:{}),...record};})};}
export async function saveOverrides(incoming,{expected=JSON.stringify(pricingSetting('itemOverrides',{})),remove=[]}={}){
 if(!game.user?.isGM)throw Error('Only GMs can edit Marketplace overrides.');
 const validated=validateOverrideFile({format:'morelord-marketplace-overrides',version:2,items:Object.entries(incoming).map(([uuid,record])=>({uuid,...record}))});
 const commit=async()=>{const current=pricingSetting('itemOverrides',{});if(JSON.stringify(current)!==expected)throw Error('Overrides changed during review. Review again before saving.');const next={...current,...validated};for(const uuid of remove)delete next[uuid];if(Object.keys(next).length>10000)throw Error('At most 10,000 item overrides can be stored.');await game.settings.set(MODULE_ID,'itemOverrides',next);return next;};
 return game.modules.get('morelord-core')?.api?.socket?.runSerialized?.('morelord-marketplace.overrides',commit)??commit();
}
