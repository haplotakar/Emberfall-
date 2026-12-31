// Exercise the Android application assets against the same private origin
// and request whitelist as the WebView, with no preview server.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.APK_ASSETS||'dist');
const out=process.env.CAPTURES||path.resolve('out/previews');
require('node:fs').mkdirSync(out,{recursive:true});
const origin='https://appassets.androidplatform.net/';
const errors=[];
async function selectLatest(page){
 await page.locator('#welcome .enterWorld').first().click({timeout:90000});
 await page.locator('#panel .sceneChoice').first().click({timeout:90000});
 await page.locator('#story .message').first().waitFor({timeout:90000});
}
async function seedLegacy(page,fixture='demo'){
 const state=(await import('./legacy.mjs'))[fixture]();
 await page.evaluate(async s=>{const db=await import('./store.js');s.savedAt=Date.now();await db.save(s);},state);
 await page.reload();
 await selectLatest(page);
}
async function webview(init,seed=true,androidPolicy=false){
 const headers={};
 if(androidPolicy){
   const java=require('node:fs').readFileSync(path.join(__dirname,'../android/Main.java'),'utf8');
   headers['Content-Security-Policy']=java.match(/headers\.put\("Content-Security-Policy","([^"]+)"\)/)[1];
   headers['Cache-Control']='no-store';
 }
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:412,height:900},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 await page.route('**/*',route=>{
   const u=route.request().url();if(!u.startsWith(origin))return route.abort();
   const name=decodeURIComponent(u.slice(origin.length));
   return route.fulfill({headers,path:path.join(root,name||'index.html')});
 });
 if(init)await page.addInitScript(init);
 await page.goto(origin);
 await page.locator('#welcome [data-act="create"],#welcome [data-act="replaceDraft"]').first().waitFor({timeout:90000});
 if(seed)await seedLegacy(page);
 return {page,browser};
}
async function shot(page,name){
 await page.evaluate(async()=>{await document.fonts.ready; await Promise.all(Array.from(document.images,img=>img.decode().catch(()=>{})));});
 await page.waitForTimeout(210);
 await page.screenshot({animations:'disabled',path:out+'/'+name+'.png'});
}
// An async predicate passed to waitForFunction can return a truthy
// Promise before the IndexedDB request has actually succeeded. Evaluate
// it to completion on every sample and wait for the resolved value.
async function untilSaved(page,predicate){
 const deadline=Date.now()+45000;
 do{
    if(await page.evaluate(predicate))return;
    await page.waitForTimeout(50);
 }while(Date.now()<deadline);
 throw Error('Timed out waiting for the saved state: '+String(predicate).slice(0,200));
}
module.exports={webview,shot,errors,seedLegacy,selectLatest,out,untilSaved};
if(require.main===module)(async()=>{
 const {page,browser}=await webview();await shot(page,'Story');
 await page.setViewportSize({width:1440,height:900});await shot(page,'Wide');await browser.close();assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e,errors);process.exit(1)});
