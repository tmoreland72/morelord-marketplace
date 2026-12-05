import {tradeName,isAmmunition,splitVariantId} from '../services/trade-units.js';
import {PricingService} from '../services/pricing-service.js';
import {CurrencyService} from '../services/currency-service.js';
import {applyPageLayout} from '../../../morelord-core/scripts/ui/page-layout.js';
import {confirm} from '../../../morelord-core/scripts/ui/confirm-dialog.js';
import {RARITIES,inspectMerchandise,pricingSetting,saveOverrides} from '../services/catalog-policy.js';
import {loadAllowedItem,parseCompendiumItemUuid} from '../services/configured-sources.js';
const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
export class ItemOverrideApp extends HandlebarsApplicationMixin(ApplicationV2){
 constructor(uuid,{onSaved=async()=>{}}={}){super();if(!game.user.isGM)throw Error('Only GMs can edit item overrides.');this.uuid=uuid;this.onSaved=onSaved;this.expected=JSON.stringify(pricingSetting('itemOverrides',{}));this.sourceHook=Hooks.on('morelordCoreConfigureSourcesChanged',()=>void this.close());}
 static DEFAULT_OPTIONS={classes:['ml-window'],window:{title:'Item Override',resizable:true},position:{width:560,height:620},actions:{save:this.save,cancel:this.cancel,reset:this.reset}};
 static PARTS={content:{template:'modules/morelord-marketplace/templates/item-override.hbs'}};
 async _prepareContext(){const parsed=parseCompendiumItemUuid(this.uuid);if(!parsed||parsed.documentName!=='Item')throw Error('Choose a compendium item.');const loaded=await loadAllowedItem(parsed.collection,parsed.documentId);if(loaded.status!=='ok')throw Error('The item is unavailable or excluded by Configure Sources.');this.item=loaded.item;const record=pricingSetting('itemOverrides',{})[this.uuid]??{},info=inspectMerchandise(this.item);const cp=PricingService.getItemPriceCp(this.item);return {currentPrice:cp?CurrencyService.formatCp(cp):'Unpriced',name:tradeName(this.item),priceLabel:isAmmunition(this.item)?'Price (GP per bundle of 20)':'Price (GP)',variantLabel:splitVariantId(parsed.documentId)?.variant?(['adamantine','mithral'].includes(splitVariantId(parsed.documentId).variant)?splitVariantId(parsed.documentId).variant[0].toUpperCase()+splitVariantId(parsed.documentId).variant.slice(1):`+${splitVariantId(parsed.documentId).variant}`):'Standard',uuid:this.uuid,priceGp:record.priceCp==null?'':record.priceCp/100,rarities:RARITIES.map(value=>({value,label:value==='veryrare'?'Very Rare':value[0].toUpperCase()+value.slice(1),selected:value===record.rarity})),availability:record.available===false?'exclude':record.available===true?'allow':'default',reason:info.reasons.join(' ')};}
 async _onRender(context,options){await super._onRender(context,options);applyPageLayout(this);this.element.querySelector('[name=availability]').value=context.availability;}
 static async save(){
  if(this.busy)return;this.busy=true;const button=this.element.querySelector('[data-action=save]');game.modules.get('morelord-core').api.ui.setDisabled(button,'Saving item override.');
  try{const raw=this.element.querySelector('[name=priceGp]').value.trim(),rarity=this.element.querySelector('[name=rarity]').value,availability=this.element.querySelector('[name=availability]').value;const record={name:tradeName(this.item)};
   if(raw){const gp=Number(raw),cp=Math.round(gp*100);if(!Number.isFinite(gp)||gp<=0||Math.abs(gp*100-cp)>0.000001)throw Error('Enter a positive GP price with at most two decimal places.');record.priceCp=cp;}
   if(rarity)record.rarity=rarity;if(availability!=='default')record.available=availability==='allow';
   const empty=Object.keys(record).length===1;await saveOverrides(empty?{}:{[this.uuid]:record},{expected:this.expected,remove:empty?[this.uuid]:[]});await this.onSaved();await this.close();
  }catch(error){ui.notifications.error(error.message);}finally{this.busy=false;if(this.rendered)game.modules.get('morelord-core').api.ui.setDisabled(button,'');}
 }
 static async reset(){if(this.busy)return;if(!await confirm({title:'Reset Item Override',content:'<p>Remove this item’s Marketplace corrections? The source item is preserved.</p>',danger:true,yesLabel:'Reset Override',noLabel:'Cancel'}))return;try{await saveOverrides({},{expected:this.expected,remove:[this.uuid]});await this.onSaved();await this.close();}catch(error){ui.notifications.error(error.message);}}
 static cancel(){return this.close();}
 async close(options){Hooks.off('morelordCoreConfigureSourcesChanged',this.sourceHook);return super.close(options);}
}
