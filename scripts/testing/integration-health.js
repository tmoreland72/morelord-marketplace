import {assert} from '/modules/morelord-core/scripts/testing/in-game.js';
import {reviewHealthFix,waitHealth} from '/modules/morelord-core/scripts/testing/health-repairs.js';
export async function verifyMarketplaceHealth({onRendered=async()=>{}}={}){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');const ID='morelord-marketplace',health=game.modules.get('morelord-core').api.health;
 const id=foundry.utils.randomID(),missing=`Scene.${foundry.utils.randomID()}.Token.${foundry.utils.randomID()}`;
 const fixture={id,name:'Health regression shop',revision:1,tokenUuids:[missing],inventoryOverrides:{excluded:['uninstalled.pack']},unknown:{preserve:true}};
 const shops=()=>game.settings.get(ID,'shops');await game.settings.set(ID,'shops',[...shops(),fixture]);
 try{
   const scan=await health.scan(),finding=scan.findings.find(f=>f.repair?.target.recordId===id);assert(finding?.title.includes(fixture.name),'Missing association identifies its shop.');assert(finding.openAction.label==='Open Shop','Shop link is provided.');
   assert(!scan.findings.some(f=>f.technicalDetails?.some(t=>t.includes('uninstalled.pack'))),'Harmless exclusion is suppressed.');
   const report=await health.open();await waitHealth(()=>report.started&&!report.busy,'native report scan');const index=report.findings.findIndex(f=>f.repair?.target.recordId===id);report.element.querySelector(`[data-action="fix"][data-index="${index}"]`).click();await waitHealth(()=>report.repairWindow?.rendered,'native Fix It action');assert(report.repairWindow.review.recordLabel.includes(fixture.name),'Report Fix It opens the matching review.');report.repairWindow.element.querySelector('[data-action="cancel"]').click();await waitHealth(()=>!report.repairWindow,'review cancel');await report.close();
   await reviewHealthFix(finding.repair,{cancel:true});assert(JSON.stringify(shops().find(s=>s.id===id))===JSON.stringify(fixture),'Cancel preserves the full shop.');
   await reviewHealthFix(finding.repair,{onRendered});const fixed=shops().find(s=>s.id===id);assert(fixed.tokenUuids.length===0,'Confirmed repair removes only missing association.');assert(fixed.unknown.preserve&&fixed.inventoryOverrides.excluded[0]==='uninstalled.pack','Inventory settings and unknown data survive.');
   assert(!(await health.scan()).findings.some(f=>f.repair?.target.recordId===id),'Rescan removes the repaired finding.');
 }finally{await game.settings.set(ID,'shops',shops().filter(s=>s.id!==id));}
}
