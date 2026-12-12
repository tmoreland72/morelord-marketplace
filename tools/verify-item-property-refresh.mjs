import {chromium} from 'file:///E:/Code/morelord-gaming-web/node_modules/playwright/index.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const url='http://127.0.0.1:31400';
if((await(await fetch(url+'/api/status')).json()).world!=='dev1')throw Error('Dev1 required');
const original=execFileSync('git',['show','v0.13.2:scripts/services/item-variants.js'],{encoding:'utf8'});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const hash=value=>createHash('sha256').update(value).digest('hex');
const expected=hash(await readFile(new URL('../scripts/services/item-variants.js',import.meta.url)));
const results=[];let legacy=true;
try{
 const page=await browser.newPage();
 const responses=[];page.on('response',async response=>{if(new URL(response.url()).pathname==='/modules/morelord-marketplace/scripts/services/item-variants.js')responses.push({legacy,hash:hash(await response.body())});});
 await page.route('**/modules/morelord-marketplace/scripts/services/item-variants.js*',route=>legacy?route.fulfill({status:200,contentType:'text/javascript',body:original}):route.continue());
 await page.goto(url+'/join');await page.locator('[name=username], [name=userId]').selectOption({label:'Chuck'});await page.locator('button[name=join]').click();
 for(const phase of ['old-code-cold','fixed-code-after-refresh','fixed-code-second-refresh']){
  if(phase!=='old-code-cold'){legacy=false;await page.reload({waitUntil:'load'});}
  await page.waitForFunction(()=>globalThis.game?.ready&&globalThis.MorelordCore?.socket?.ready,{},{timeout:90000});
  if(await page.evaluate(()=>game.world.id)!=='dev1')throw Error('World changed');
  const result=await page.evaluate(async expectFailure=>{
   const {CompendiumService}=await import('/modules/morelord-marketplace/scripts/services/compendium-service.js');
   // Finish any ready-time prewarm before deliberately clearing all caches.
   await CompendiumService.getBuyableCatalog().catch(()=>{});
   const {forcedPropertyMapCatalogCheck}=await import('/modules/morelord-marketplace/scripts/testing/item-property-shapes.mjs');
   const check=forcedPropertyMapCatalogCheck({expectFailure});
   const {runChecks}=await import('/modules/morelord-core/scripts/testing/in-game.js');
   let details;const results=await runChecks([{id:check.id,run:async()=>{details=await check.run();}}]);
   return {results,details};
  },legacy);
  results.push({phase,...result});console.log(JSON.stringify(results.at(-1)));
 }
 const loaded=responses.filter(response=>!response.legacy);
 const codeVerified=loaded.length>=2&&loaded.every(response=>response.hash===expected);
 const report={world:'dev1',expectedFixedSourceSha256:expected,loadedSources:responses,fixedCodeServedByFoundry:codeVerified,results,ok:codeVerified&&results.every(result=>result.results.every(check=>check.status==='pass'))};
 await writeFile(new URL('../test/in-game-reports/2026-12-11-item-property-refresh-ab.json',import.meta.url),JSON.stringify(report,null,2));
 console.log(JSON.stringify({ok:report.ok,fixedCodeServedByFoundry:codeVerified}));if(!report.ok)process.exitCode=1;
}finally{await browser.close();}
