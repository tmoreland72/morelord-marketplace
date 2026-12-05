import test from 'node:test';
import assert from 'node:assert/strict';
import {compatibleWithDefinition,projectVariant} from '../scripts/services/item-variants.js';
import {splitVariantId,ownedTradeQuantity,sourcePriceFactor} from '../scripts/services/trade-units.js';
import {validateOverrideFile,exportOverrides} from '../scripts/services/catalog-policy.js';
const armor=type=>({_id:'base',name:'Armor',type:'equipment',system:{type:{value:type},properties:[],price:{value:200,denomination:'gp'}}});
test('material armor excludes light armor, Hide, and shields; each choice has a distinct identity',()=>{
 for(const key of ['adamantine','mithral']){
  const definition={key,category:'armor'};
  for(const type of ['medium','heavy'])assert.ok(compatibleWithDefinition(armor(type),definition));
  for(const type of ['light','shield'])assert.equal(compatibleWithDefinition(armor(type),definition),false);
  const hide=armor('medium');hide.system.type.baseItem='hide';assert.equal(compatibleWithDefinition(hide,definition),false);
  assert.equal(splitVariantId('base~'+key).variant,key);
 }
 assert.equal(splitVariantId('base~unknown'),null);
});
test('projected material price is base plus native surcharge without mutating the base',()=>{
 const base=armor('heavy'),before=JSON.stringify(base);
 const variant=projectVariant(base,{key:'mithral',namePattern:'Mithral {}',rarity:'uncommon',priceMode:'add',priceCp:40000,templateUuid:'Compendium.test.items.Item.material'},'test.items');
 assert.equal(variant.name,'Mithral Armor');assert.equal(variant.system.price.value,60000);assert.equal(variant._id,'base~mithral');assert.equal(JSON.stringify(base),before);
});
test('ammunition quotes and owned quantities use complete twenty-piece bundles',()=>{
 const ammo={type:'consumable',system:{type:{value:'ammo'},quantity:10}};
 assert.equal(sourcePriceFactor(ammo),2);ammo.system.quantity=47;assert.equal(ownedTradeQuantity(ammo),2);
 assert.equal(sourcePriceFactor({...ammo,parent:{}}),1);
});
test('version two overrides round trip each material and bonus independently',()=>{
 const uuid='Compendium.test.items.Item.armor';const records=Object.fromEntries(['1','2','3','adamantine','mithral'].map((key,i)=>[uuid+'~'+key,{name:key,priceCp:100+i}]));
 globalThis.game={settings:{get:()=>records}};
 const file=exportOverrides();assert.equal(file.version,2);assert.deepEqual(validateOverrideFile(file),records);
 assert.throws(()=>validateOverrideFile({...file,version:1}));
});
