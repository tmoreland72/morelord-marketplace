import {chromium} from 'file:///E:/Code/morelord-gaming-web/node_modules/playwright/index.mjs';
import {readFile,writeFile} from 'node:fs/promises';
const url=process.env.FOUNDRY_TEST_URL??'http://127.0.0.1:31400';
if((await(await fetch(url+'/api/status')).json()).world!=='dev1')throw Error('Dev1 required. No world was changed.');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const useOverlay=process.argv.includes('--overlay');
const errors=[],output=new URL('../test/in-game-reports/',import.meta.url);let gm,player,fixture;
async function join(name){
 const page=await browser.newPage({viewport:{width:1480,height:1000}});page.on('pageerror',error=>errors.push(error.stack));
 if(useOverlay)await page.route('**/modules/morelord-marketplace/scripts/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  const files=['scripts/services/item-variants.js','scripts/services/catalog-policy.js','scripts/testing/item-property-shapes.mjs','scripts/testing/item-variants.mjs'];
  const file=path.replace('/modules/morelord-marketplace/','');
  if(files.includes(file))return route.fulfill({status:200,contentType:'text/javascript',body:await readFile(new URL('../'+file,import.meta.url),'utf8')});
  return route.continue();
 });
 await page.goto(url+'/join');await page.locator('[name=username], [name=userId]').selectOption({label:name});await page.locator('button[name=join]').click();
 await page.waitForFunction(()=>globalThis.game?.ready&&globalThis.MorelordCore?.socket?.ready,{},{timeout:90000});
 await page.reload({waitUntil:'load'});
 await page.waitForFunction(()=>globalThis.game?.ready&&globalThis.MorelordCore?.socket?.ready,{},{timeout:90000});
 if(await page.evaluate(()=>game.world.id)!=='dev1')throw Error('World changed.');
 await page.evaluate(()=>{globalThis.__propertyGet=game.settings.get;game.settings.get=function(module,key,...args){if(!args[0]?.document&&module==='morelord-marketplace'&&key==='enableLocations')return false;return __propertyGet.call(this,module,key,...args);};});
 return page;
}
try{
 gm=await join(process.env.FOUNDRY_TEST_GM??'Chuck');
 console.log('Dev1 GM joined; running property, shop, and native-variant checks.');
 const checks=await gm.evaluate(async()=>{
  const {runChecks}=await import('/modules/morelord-core/scripts/testing/in-game.js');
  const {itemPropertyShapesCheck,catalogPropertyShapesCheck}=await import('/modules/morelord-marketplace/scripts/testing/item-property-shapes.mjs');
  const {verifyItemVariants}=await import('/modules/morelord-marketplace/scripts/testing/item-variants.mjs');
  const details={};const checks=[itemPropertyShapesCheck,catalogPropertyShapesCheck(),{id:'marketplace.native-variant-checkout',run:async()=>{details.native=await verifyItemVariants();}}];
  const results=await runChecks(checks);return {results,details,environment:{world:game.world.id,foundry:game.version,system:game.system.version,marketplace:game.modules.get('morelord-marketplace').version}};
 });
 console.log(JSON.stringify(checks));
 fixture=await gm.evaluate(async()=>{
  const user=MorelordCore.users.list().find(user=>!user.isGM&&!user.active);if(!user)throw Error('An available player is required.');
  const actor=await Actor.create({name:'Marketplace property regression fixture',type:'character',ownership:{[user.id]:3},system:{currency:{gp:1000000}},flags:{'morelord-marketplace':{propertyRegression:true}}});
  return {actorId:actor.id,actorUuid:actor.uuid,playerName:user.name};
 });
 player=await join(fixture.playerName);
 await player.evaluate(async fixture=>{
  const {MorelordMarketplaceApp}=await import('/modules/morelord-marketplace/scripts/apps/marketplace-app.js');
  globalThis.__propertyApp=new MorelordMarketplaceApp({actorId:fixture.actorId});__propertyApp.activeTab='buy';__propertyApp.filters.search='Splint';await __propertyApp.render({force:true});
 },fixture);
 const select=player.locator('#morelord-marketplace [data-variant-group]').first();await select.waitFor({timeout:60000});
 await select.selectOption({label:'Mithral'});
 await player.waitForFunction(()=>document.querySelector('[data-variant-group]')?.selectedOptions[0]?.textContent==='Mithral');
 const row=player.locator('#morelord-marketplace tr').filter({has:player.locator('[data-variant-group]')}).first();
 await row.locator('[data-action=buyItem]').click();
 await player.waitForFunction(()=>document.querySelector('[data-action=checkoutCart]')&&!document.querySelector('[data-action=checkoutCart]').disabled);
 await player.locator('#morelord-marketplace [data-action=checkoutCart]').click();
 await player.waitForFunction(id=>game.actors.get(id)?.items.size>0||[...game.messages].some(message=>message.getFlag('morelord-marketplace','transaction')?.actorUuid===game.actors.get(id)?.uuid),fixture.actorId,{timeout:30000});
 const pending=await gm.evaluate(id=>[...game.messages].find(message=>{const t=message.getFlag('morelord-marketplace','transaction');return t?.actorUuid===game.actors.get(id)?.uuid&&t.status==='pending';})?.id,fixture.actorId);
 if(pending)await gm.evaluate(async id=>{const {TransactionApprovalService}=await import('/modules/morelord-marketplace/scripts/services/transaction-approval-service.js');await TransactionApprovalService.handleAction(id,'approve');},pending);
 await player.waitForFunction(id=>game.actors.get(id)?.items.size>0,fixture.actorId,{timeout:30000});
 const purchase=await gm.evaluate(id=>{const actor=game.actors.get(id);return {items:actor.items.map(item=>({name:item.name,quantity:item.system.quantity,effects:item.effects.size})),currency:actor.system.currency};},fixture.actorId);
 if(purchase.items.length!==1||!purchase.items[0].name.includes('Mithral')||purchase.items[0].effects<1)throw Error('Player purchase did not deliver one native enchanted item.');
 const report={...checks,playerPurchase:{player:fixture.playerName,approvalExercised:!!pending,...purchase},overlay:useOverlay,refreshedBeforeTests:true,browserErrors:errors,ok:checks.results.every(result=>result.status==='pass')};
 await writeFile(new URL('2026-12-11-item-property-shapes.json',output),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.ok)process.exitCode=1;
 await player.locator('#morelord-marketplace').screenshot({path:new URL('2026-12-11-item-property-player.png',output).pathname.slice(1)});
}finally{
 if(player)await player.evaluate(async()=>{await globalThis.__propertyApp?.close();if(globalThis.__propertyGet)game.settings.get=__propertyGet;}).catch(()=>{});
 if(gm&&fixture)await gm.evaluate(async fixture=>{for(const message of [...game.messages])if(message.getFlag('morelord-marketplace','activity')?.actorUuid===fixture.actorUuid||message.getFlag('morelord-marketplace','transaction')?.actorUuid===fixture.actorUuid)await message.delete();const actor=game.actors.get(fixture.actorId);if(actor?.getFlag('morelord-marketplace','propertyRegression'))await actor.delete();},fixture).catch(error=>console.error(error));
 if(gm)await gm.evaluate(()=>{if(globalThis.__propertyGet)game.settings.get=__propertyGet;}).catch(()=>{});
 await browser.close();
}
