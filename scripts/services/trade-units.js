import {MODULE_ID} from '../constants.js';
export function isAmmunition(item){const system=item?.system??{};return item?.type==='consumable'&&(system.type?.value??system.type)==='ammo';}
export function tradeUnitSize(item){return isAmmunition(item)?20:1;}
export function ownedTradeQuantity(item){return Math.floor(Math.max(0,Number(item?.system?.quantity??0))/tradeUnitSize(item));}
export function tradeName(item){return isAmmunition(item)?`${item.name} (bundle of 20)`:item.name;}
export function productReference(item){return item?.uuid?.startsWith('Compendium.')?item.uuid:item?.flags?.[MODULE_ID]?.productIdentity??null;}
/** Source prices are per their authored quantity; owned/new normalized ammo stores a bundle price. */
export function sourcePriceFactor(item){if(!isAmmunition(item)||item?.parent||item?.actor||item?.flags?.[MODULE_ID]?.bundlePricing)return 1;const quantity=Number(item?.system?.quantity??20);return 20/(quantity>0?quantity:20);}
export function splitVariantId(id){const match=/^([\w-]+)(?:~([123]|adamantine|mithral))?$/.exec(String(id??''));return match?{baseId:match[1],bonus:Number(match[2]??0)||0,variant:match[2]??''}:null;}
