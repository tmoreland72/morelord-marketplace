import {openItemPreview} from '../../../morelord-core/scripts/ui/item-preview.js';
import {loadAllowedItem,parseCompendiumItemUuid} from '../services/configured-sources.js';
import {applyPageLayout} from '../../../morelord-core/scripts/ui/page-layout.js';
import {confirm} from '../../../morelord-core/scripts/ui/confirm-dialog.js';
import {CompendiumService} from '../services/compendium-service.js';
import {exportOverrides,validateOverrideFile,pricingSetting,saveOverrides} from '../services/catalog-policy.js';
import {ItemOverrideApp} from './item-override-app.js';
const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
export class CatalogReviewApp extends HandlebarsApplicationMixin(ApplicationV2){
 constructor(){super();if(!game.user.isGM)throw Error('Only GMs can review the catalog.');this.search='';this.page=1;this.sourceHook=Hooks.on('morelordCoreConfigureSourcesChanged',()=>void this.render({force:true}));}
 static DEFAULT_OPTIONS={classes:['ml-window'],window:{title:'Catalog Review',resizable:true},position:{width:800,height:720},actions:{preview:this.preview,page:this.page,edit:this.edit,export:this.export,import:this.chooseImport,close:this.closeReview}};
 static PARTS={content:{template:'modules/morelord-marketplace/templates/catalog-review.hbs'}};
 async _prepareContext(){const rows=await CompendiumService.getCatalogReview(),filtered=rows.filter(row=>row.name.toLowerCase().includes(this.search.toLowerCase())),pages=Math.max(1,Math.ceil(filtered.length/50));this.page=Math.max(1,Math.min(this.page,pages));return {rows:filtered.slice((this.page-1)*50,this.page*50),search:this.search,count:rows.length,page:this.page,pages,previousReason:this.page===1?'Already on the first page.':'',nextReason:this.page===pages?'Already on the last page.':''};}
 async _onRender(context,options){await super._onRender(context,options);applyPageLayout(this);this.previewController?.abort();this.previewController=new AbortController();this.element.addEventListener('click',event=>{const link=event.target.closest('[data-action=preview]');if(!link)return;event.preventDefault();event.stopImmediatePropagation();void CatalogReviewApp.preview.call(this,event,link);},{capture:true,signal:this.previewController.signal});for(const link of this.element.querySelectorAll('[data-action=preview]'))link.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();link.click();}});for(const button of this.element.querySelectorAll('[data-action=page]'))game.modules.get('morelord-core').api.ui.setDisabled(button,button.dataset.delta==='-1'?context.previousReason:context.nextReason);this.element.querySelector('[name=overrideFile]').addEventListener('change',()=>{if(this.element.querySelector('[name=overrideFile]').files.length)void CatalogReviewApp.import.call(this);});this.element.querySelector('[name=search]').addEventListener('change',event=>{this.search=event.target.value;this.page=1;void this.render({force:true});});if(this.busy)game.modules.get('morelord-core').api.ui.setDisabled(this.element.querySelector('[data-action=import]'),'Reviewing override import.');}
 static async preview(event,target){event.preventDefault();try{const parsed=parseCompendiumItemUuid(target.dataset.uuid);if(!parsed||parsed.documentName!=='Item')throw Error('Choose a valid Item.');const loaded=await loadAllowedItem(parsed.collection,parsed.documentId);if(loaded.status!=='ok')throw Error('This item is unavailable or excluded by Configure Sources.');this.itemPreview=await openItemPreview(loaded.item);return this.itemPreview;}catch(error){ui.notifications.error(error.message);}}
 static page(event,target){this.page+=Number(target.dataset.delta);return this.render({force:true});}
 static edit(event,target){return new ItemOverrideApp(target.dataset.uuid,{onSaved:()=>this.render({force:true})}).render({force:true});}
 static export(){if(!game.user.isGM)return;foundry.utils.saveDataToFile(JSON.stringify(exportOverrides(),null,2),'application/json','marketplace-overrides.json');}
 static chooseImport(){if(this.busy)return;const field=this.element.querySelector('[name=overrideFile]');field.value='';field.click();}
 static async import(){
  if(this.busy)return;this.busy=true;const button=this.element.querySelector('[data-action=import]');game.modules.get('morelord-core').api.ui.setDisabled(button,'Reviewing override import.');
  try{if(!game.user.isGM)throw Error('Only GMs can import overrides.');const file=this.element.querySelector('[name=overrideFile]').files[0];if(!file)throw Error('Choose a Marketplace overrides JSON file.');if(file.size>16*1024*1024)throw Error('The import file must be no larger than 16 MB.');
   const incoming=validateOverrideFile(JSON.parse(await file.text())),current=pricingSetting('itemOverrides',{}),expected=JSON.stringify(current),entries=Object.entries(incoming);
   if(!entries.length)throw Error('The import contains no overrides.');const escape=value=>foundry.utils.escapeHTML(String(value));
   const describe=record=>record?`${record.priceCp==null?'Source price':record.priceCp/100+' GP'}; ${record.rarity??'source rarity'}; ${record.available===false?'excluded':record.available===true?'available if valid':'catalog rules'}`:'No override';
   const content='<p>Merge '+entries.length+' item overrides. Matching UUIDs are replaced; other overrides and source compendiums are preserved. Missing or disabled sources stay unavailable.</p><ul>'+entries.map(([uuid,record])=>`<li><strong>${escape(record.name||uuid)}</strong><p>${escape(uuid)}</p><p>Current: ${escape(describe(current[uuid]))}</p><p>Imported: ${escape(describe(record))}</p></li>`).join('')+'</ul>';
   if(!await confirm({title:'Import Item Overrides',content,danger:true,yesLabel:'Import Overrides',noLabel:'Cancel'}))return;
   await saveOverrides(incoming,{expected});await this.render({force:true});ui.notifications.info('Marketplace overrides imported.');
  }catch(error){ui.notifications.error(error.message);}finally{this.busy=false;if(this.rendered)game.modules.get('morelord-core').api.ui.setDisabled(this.element.querySelector('[data-action=import]'),'');}
 }
 static closeReview(){return this.close();}
 async close(options){this.previewController?.abort();Hooks.off('morelordCoreConfigureSourcesChanged',this.sourceHook);return super.close(options);}
}
