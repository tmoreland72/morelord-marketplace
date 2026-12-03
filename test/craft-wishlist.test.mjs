import test from 'node:test';
import assert from 'node:assert/strict';
import {WishlistService} from '../scripts/services/wishlist-service.js';

test('Craft shortages join manual wishes live without persisting or deleting them',async()=>{
 let stored=[{uuid:'Compendium.pack.items.Item.ore',name:'Manual ore'},{uuid:'manual'}];
 let missing=3;
 const actor={type:'character',getFlag:()=>stored,setFlag:async(ns,key,value)=>{stored=value;}};
 globalThis.game={user:{isGM:true},modules:new Map([['morelord-craftworks',{active:true,api:{materialDemand:{summary:()=>({materials:[{missing,material:{materialId:'ore',uuid:'Compendium.pack.items.Item.ore',pack:'pack.items',name:'Ore',purchasable:true},recipes:[{name:'Sword',quantity:3}]},{missing:2,material:{uuid:'nonpurchasable',purchasable:false}}]})}}}]])};
 globalThis.MorelordCore={sources:{isUuidAllowed:()=>true}};
 let entries=WishlistService.getEntries(actor);
 assert.equal(entries.length,2);assert.equal(entries[0].craftingQuantity,3);assert.equal(entries[0].manualWishlist,true);assert.equal(stored[0].craftingQuantity,undefined);
 missing=0;entries=WishlistService.getEntries(actor);assert.equal(entries[0].name,'Manual ore');assert.equal(entries[0].craftingWish,undefined);
 missing=3;await WishlistService.remove('Compendium.pack.items.Item.ore',actor);
 assert.equal(WishlistService.getEntries(actor).find(e=>e.craftingWish).manualWishlist,false);
 await WishlistService.add({uuid:'another',name:'Another'},actor);
 assert.equal(stored.some(e=>e.craftingWish),false);
 MorelordCore.sources.isUuidAllowed=()=>false;assert.equal(WishlistService.getEntries(actor).some(e=>e.craftingWish),false);
 game.modules.get('morelord-craftworks').active=false;assert.deepEqual(WishlistService.getEntries(actor).map(e=>e.uuid),['manual','another']);
});
