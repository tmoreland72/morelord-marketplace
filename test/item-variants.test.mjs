import test from 'node:test';
import assert from 'node:assert/strict';
import {canOfferVariants,compatibleWithDefinition,projectVariant} from '../scripts/services/item-variants.js';
import {normalizeItemPropertyKeys} from '../scripts/services/catalog-policy.js';
import {splitVariantId,ownedTradeQuantity,sourcePriceFactor} from '../scripts/services/trade-units.js';
import {validateOverrideFile,exportOverrides} from '../scripts/services/catalog-policy.js';
const armor=type=>({_id:'base',name:'Armor',type:'equipment',system:{type:{value:type},properties:[],price:{value:200,denomination:'gp'}}});
const longsword=properties=>({_id:'sword',name:'Longsword',type:'weapon',system:{type:{value:'martialM',baseItem:'longsword'},baseItem:'longsword',rarity:'common',properties,price:{value:15,denomination:'gp'}}});
const weaponDefinition=restrictions=>({key:'1',category:'weapon',restrictions:restrictions??{allowMagical:false}});
test('normalizeItemPropertyKeys accepts Set, array, map, and missing values',()=>{
 assert.deepEqual(normalizeItemPropertyKeys(['fin','mgc']),['fin','mgc']);
 assert.deepEqual(normalizeItemPropertyKeys(new Set(['fin'])),['fin']);
 assert.deepEqual(normalizeItemPropertyKeys({fin:true,mgc:false}),['fin']);
 assert.deepEqual(normalizeItemPropertyKeys([{value:'fin'}]),['fin']);
 assert.deepEqual(normalizeItemPropertyKeys(null),[]);
 assert.deepEqual(normalizeItemPropertyKeys(undefined),[]);
});
test('compatibleWithDefinition never assumes properties is an array',()=>{
 const definition=weaponDefinition({properties:['fin'],allowMagical:false});
 for(const properties of [['fin'],new Set(['fin']),{fin:true}]){
  assert.equal(compatibleWithDefinition(longsword(properties),definition),true,JSON.stringify(properties));
 }
 for(const properties of [[],new Set([]),{},null,undefined]){
  assert.equal(compatibleWithDefinition(longsword(properties),definition),false,JSON.stringify(properties));
 }
 const blocked=weaponDefinition({allowMagical:false});
 assert.equal(compatibleWithDefinition(longsword(new Set(['mgc'])),blocked),false);
 assert.equal(compatibleWithDefinition(longsword({mgc:true}),blocked),false);
});
test('catalog variant filtering matches the buy-catalog compatibleWithDefinition path',()=>{
 const definitions=[weaponDefinition({properties:['fin'],allowMagical:false}),weaponDefinition({properties:['ver'],allowMagical:false})];
 for(const properties of [new Set(['fin']),{fin:true},['fin']]){
  const entry=longsword(properties);
  assert.deepEqual(definitions.filter(def=>compatibleWithDefinition(entry,def)).map(def=>def.key),['1']);
 }
});
test('canOfferVariants treats magical property flags consistently across property shapes',()=>{
 const clean=longsword([]);assert.equal(canOfferVariants(clean),true);
 for(const properties of [['mgc'],new Set(['mgc']),{mgc:true}])assert.equal(canOfferVariants(longsword(properties)),false);
});
test('projectVariant merges map and Set properties into a magical array listing',()=>{
 const variant=projectVariant(longsword(new Set(['fin'])),{key:'1',namePattern:'+1 {}',rarity:'uncommon',priceMode:'rarity',priceCp:40000,templateUuid:'Compendium.test.items.Item.template'},'test.items');
 assert.deepEqual(variant.system.properties,['fin','mgc']);
 const mapped=projectVariant(longsword({fin:true}),{key:'1',namePattern:'+1 {}',rarity:'uncommon',priceMode:'rarity',priceCp:40000,templateUuid:'Compendium.test.items.Item.template'},'test.items');
 assert.deepEqual(mapped.system.properties,['fin','mgc']);
});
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
