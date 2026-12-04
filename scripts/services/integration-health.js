const ID='morelord-marketplace';
export function createMarketplaceHealth({game=globalThis.game,openShop}={}){
 const shops=()=>game.settings.get(ID,'shops')??[];
 const find=id=>{const shop=shops().find(shop=>shop.id===id);if(!shop)throw Error('This shop no longer exists. Scan again.');return shop;};
 const gm=()=>{if(!game.user?.isGM)throw Error('Only GMs can repair shop associations.');};
 const load=target=>{gm();if(target?.kind!=='shop-token'||!/^Scene\.[\w-]+\.Token\.[\w-]+$/.test(target.uuid??''))throw Error('Invalid shop-token repair.');const shop=find(target.recordId);if(!shop.tokenUuids?.includes(target.uuid))throw Error('This token association has changed. Scan again.');return shop;};
 return Object.freeze({
   describeReference({settingKey,data,path,uuid}){
     if(settingKey!=='shops')return {};
     const match=/^(\d+)\.(.+)$/.exec(path),shop=match&&data?.[Number(match[1])];if(!shop)return {};
     if(match[2].startsWith('inventoryOverrides.excluded.'))return {ignore:true};
     const recordLabel=`Shop “${shop.name??'Unnamed shop'}”`;
     return {recordLabel,missingTitle:match[2].startsWith('tokenUuids.')?`${recordLabel}: missing token association`:`${recordLabel}: content needs review`,detail:match[2].startsWith('tokenUuids.')?'A token previously linked to this shop no longer exists.':'A saved content reference for this shop is unavailable.',severity:'warning',dedupeKey:`shop:${shop.id}:${uuid}`,
       openAction:{label:'Open Shop',target:{kind:'shop',recordId:shop.id}},
       ...(match[2].startsWith('tokenUuids.')?{repair:{kind:'shop-token',recordId:shop.id,uuid}}:{})};
   },
   prepareRepair(target){const shop=load(target),count=shop.tokenUuids.filter(uuid=>uuid===target.uuid).length;return {recordLabel:`Shop “${shop.name}”`,referenceUuid:target.uuid,expected:JSON.stringify(shop),warning:'The shop profile, inventory, Actor, and remaining token associations are preserved.',choices:[{id:'unlink',label:'Remove missing token association',effect:`Remove ${count} broken token association${count===1?'':'s'} from this shop.`}]};},
   async applyRepair(payload){const shop=load(payload.target);if(payload.action!=='unlink')throw Error('Unsupported shop repair.');if(JSON.stringify(shop)!==payload.expected)throw Error('The shop changed since this review. Scan again.');
     await game.modules.get('morelord-core').api.health.requireMissing(payload.target.uuid);
     const fresh=shops(),current=fresh.find(shop=>shop.id===payload.target.recordId);if(!current||JSON.stringify(current)!==payload.expected)throw Error('The shop changed since this review. Scan again.');
     const next=structuredClone(fresh),record=next.find(shop=>shop.id===current.id);record.tokenUuids=record.tokenUuids.filter(uuid=>uuid!==payload.target.uuid);record.revision=Math.max(1,Number(record.revision??1))+1;
     await game.settings.set(ID,'shops',next);return {recordLabel:current.name,action:'unlink'};
   },
   open(target){gm();find(target.recordId);return openShop({shopId:target.recordId});}
 });
}
