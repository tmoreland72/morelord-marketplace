import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectMerchandise,merchandisePrice,variedPriceGp,validateOverrideFile,exportOverrides,saveOverrides} from '../scripts/services/catalog-policy.js';
import {PricingService} from '../scripts/services/pricing-service.js';
const uuid='Compendium.test.items.Item.concrete';
function setup(){const settings={itemOverrides:{},enablePriceVariance:false,pricingSeed:'fixture'};let writes=0;globalThis.game={user:{isGM:true},world:{id:'dev1'},modules:new Map(),settings:{get:(_id,key)=>settings[key],set:async(_id,key,value)=>{settings[key]=value;writes++;}}};return {settings,writes:()=>writes};}
const item=system=>({uuid,name:'Concrete item',type:'equipment',system});
test('templates and variable products cannot become merchandise through price or rarity corrections',()=>{
 const {settings}=setup();assert.equal(inspectMerchandise({...item({type:{value:'',baseItem:''},activities:{enchant:{type:'enchant'}}}),name:'Adamantine Armor'}).template,true,'Native armor material templates with an unset equipment category are not merchandise.');const template={...item({rarity:'rare',activities:{a:{type:'enchant'}}}),type:'weapon'};assert.equal(inspectMerchandise(template).template,true);
 settings.itemOverrides[uuid]={priceCp:50000,rarity:'rare',available:true};assert.ok(inspectMerchandise(template).reasons.length);
 assert.match(inspectMerchandise(item({rarities:['rare','legendary']})).reasons.join(' '),/concrete version/);
 assert.equal(inspectMerchandise({...item({rarity:'rare'}),name:'Weapon +1 +2 +3'}).template,false,'Names are not used to reject concrete items.');
 assert.equal(inspectMerchandise({...item({rarity:'veryrare',activities:{a:{type:'enchant'}}}),type:'consumable'}).template,false,'A real enchanting consumable remains merchandise.');
 assert.equal(inspectMerchandise({...item({rarity:'rare',baseItem:'longsword',activities:{a:{type:'enchant'}}}),type:'weapon'}).template,false,'An actual weapon with a base item is concrete.');
 assert.equal(inspectMerchandise({...item({rarity:'rare',baseItem:'',type:{baseItem:'longsword'},activities:{a:{type:'enchant'}}}),type:'weapon'}).template,false,'Nested base item metadata wins over an empty default field.');
});
test('unknown magic metadata is not Common, raw source data beats synthesized defaults, and missing prices stay unpriced',()=>{
 setup();const missing=item({properties:['mgc']});assert.equal(inspectMerchandise(missing).rarity,null);assert.match(inspectMerchandise(missing).reasons[0],/Unknown rarity/);assert.equal(PricingService.getItemPriceCp(missing),0);
 assert.equal(inspectMerchandise({...item({rarity:'common'}),_source:{system:{properties:['mgc']}}}).rarity,null);
 assert.equal(PricingService.getItemPriceCp(item({})),0);assert.equal(PricingService.getItemPriceCp(item({price:{value:2,denomination:'gp'}})),200);
 assert.equal(inspectMerchandise(item({properties:{mgc:true}})).magical,true);
});
test('variance formulas have the requested GP ranges and remain stable across quote consumers',()=>{
 const {settings}=setup();settings.enablePriceVariance=true;
 for(const [rarity,min,max] of [['common',20,70],['uncommon',101,106],['rare',2000,20000],['veryrare',20000,50000],['legendary',50000,300000]]){
  for(let i=0;i<300;i++){const value=variedPriceGp(rarity,'key'+i);assert.ok(value>=min&&value<=max);assert.equal(value,variedPriceGp(rarity,'key'+i));}
  const record=item({rarity,price:{value:1,denomination:'gp'}}),shop={id:'shop',restock:{lastRestockedAt:1}};
  const price=PricingService.getItemPriceCp(record,shop);assert.equal(price,PricingService.getItemPriceCp(structuredClone(record),structuredClone(shop)));assert.ok(price>=min*100&&price<=max*100);
 }
 assert.equal(variedPriceGp('artifact','key'),null);assert.equal(merchandisePrice(item({rarity:'artifact'})),null);
 const quotes=new Set(Array.from({length:20},(_,i)=>PricingService.getItemPriceCp(item({rarity:'rare'}),{id:'shop',restock:{lastRestockedAt:i}})));assert.ok(quotes.size>1,'Restock epochs produce new rolls.');
});
test('manual prices win over variance and source flags; owned items use their compendium provenance',()=>{
 const {settings}=setup();settings.enablePriceVariance=true;settings.itemOverrides[uuid]={priceCp:12345,rarity:'rare'};
 const source={...item({rarity:'common'}),flags:{'morelord-marketplace':{customPrice:{value:1,denomination:'gp'}}}};
 assert.equal(PricingService.getItemPriceCp(source),12345);assert.equal(inspectMerchandise(source).rarity,'rare');
 assert.equal(PricingService.getItemPriceCp({...source,_stats:{compendiumSource:'Compendium.other.items.Item.original'}}),12345,'A copied compendium item keeps its own exact identity.');
 assert.equal(PricingService.getItemPriceCp({...source,uuid:'Actor.actor.Item.owned',_stats:{compendiumSource:uuid}}),12345);
});
test('exports round trip all manual corrections; imports merge, reject malformed data atomically, and guard stale snapshots',async()=>{
 const f=setup();const incoming={[uuid]:{name:'Fixture',priceCp:12345,rarity:'rare',available:false}};await saveOverrides(incoming);assert.deepEqual(validateOverrideFile(exportOverrides()),incoming);
 const original=JSON.stringify(f.settings.itemOverrides);for(const row of [{uuid,priceCp:-1},{uuid,rarity:'bogus'},{uuid,available:'yes'},{uuid:'__proto__',priceCp:1}])assert.throws(()=>validateOverrideFile({format:'morelord-marketplace-overrides',version:1,items:[row]}));
 assert.throws(()=>validateOverrideFile({format:'morelord-marketplace-overrides',version:1,items:[{uuid,priceCp:1},{uuid,priceCp:2}]}),/unique/);
 await assert.rejects(saveOverrides(incoming,{expected:'{}'}),/changed/);assert.equal(JSON.stringify(f.settings.itemOverrides),original);assert.equal(f.writes(),1);
 const second='Compendium.other.items.Item.entry';await saveOverrides({[second]:{name:'Other',priceCp:100}});assert.ok(f.settings.itemOverrides[uuid]);assert.ok(f.settings.itemOverrides[second]);
 await saveOverrides({},{remove:[second]});assert.ok(f.settings.itemOverrides[uuid]);assert.equal(f.settings.itemOverrides[second],undefined);
 game.user.isGM=false;await assert.rejects(saveOverrides(incoming),/Only GMs/);
});


test('a Buy quote or pending approval cannot charge an old price after a manual correction',async()=>{
 const f=setup();Object.assign(f.settings,{enableBuying:true,buyRate:1,enableLocations:false});f.settings.itemOverrides[uuid]={priceCp:300};
 const document={...item({rarity:'rare',price:{value:2,denomination:'gp'}}),id:'concrete'},pack={collection:'test.items',getDocument:async()=>document};
 const savedCore=globalThis.MorelordCore,savedResolve=globalThis.fromUuid;globalThis.MorelordCore={sources:{getAllowedPacks:()=>[pack],isUuidAllowed:()=>true}};
 const actor={uuid:'Actor.fixture',createEmbeddedDocuments:()=>{throw Error('Must not grant items for a stale quote');}};globalThis.fromUuid=async()=>actor;
 try{const {CompendiumService}=await import('../scripts/services/compendium-service.js');const {TransactionApprovalService}=await import('../scripts/services/transaction-approval-service.js');
  await assert.rejects(CompendiumService.buyCart({actor,items:[{packId:'test.items',documentId:'concrete',quantity:1,priceCp:200}]}),/price changed/);
  await assert.rejects(TransactionApprovalService.executeApprovedBuy({actorUuid:actor.uuid,quantity:1,totalPriceCp:200,payload:{packId:'test.items',documentId:'concrete'}}),/price changed/);
  await assert.rejects(TransactionApprovalService.executeApprovedBuy({actorUuid:actor.uuid,quantity:0,totalPriceCp:0,payload:{packId:'test.items',documentId:'concrete'}}),/Invalid purchase quantity/);
  assert.equal(f.writes(),0);
 }finally{globalThis.MorelordCore=savedCore;globalThis.fromUuid=savedResolve;}
});
