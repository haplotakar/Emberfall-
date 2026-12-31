const {webview,shot,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview(null,false,true);
 p.setDefaultTimeout(20000);
 const hit=key=>p.locator('[data-act="'+key+'"]:visible').last().click();
 const field=k=>p.locator('[data-field="'+k+'"]');
 const fit=async()=>{
    const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.welcomeBody,.labStack,.labChart,.labPicker,.pbody,.pfoot,.labEngine')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth]));
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
 };
 const storage=()=>p.evaluate(async()=>{
    const db=await import('./store.js');
    return {worlds:await db.list(),active:await db.getPref('active'),flag:await db.getPref('testFlag')};
 });
 const result=async(count,compared)=>{
   await p.locator('#labResults,.labError').first().waitFor({timeout:180000});
   const t=await p.locator('.pbody').innerText();
   assert.match(t,/Town records matched/);assert.doesNotMatch(t,/NaN|Infinity/);assert.ok(t.includes(count),t);
   assert.equal(await p.locator('.labTiming').count(),compared);
   await fit();
 };
 try{
   await shot(p,'BloodHome');await fit();
   await p.evaluate(async()=>{const db=await import('./store.js');await db.setPref('testFlag','unchanged');});
   const before=await storage();
   await hit('bl:home');await fit();await shot(p,'BloodLab');
   assert.equal(await p.locator('.labEngine').count(),1);
   assert.equal(await field('labSize').inputValue(),'12000');
   await hit('bl:run');await result('12,000',4);await shot(p,'BloodResults');
   await p.locator('.labDetails summary').click();
   assert.match(await p.locator('.labDetails').innerText(),/All 12 comparisons matched/);
   await p.setViewportSize({width:320,height:650});await fit();
   await hit('bl:setup');await fit();await field('labSize').selectOption('50000');await field('labDistrict').selectOption('guild');
   await hit('bl:run');await hit('bl:stop');assert.equal(await field('labDistrict').inputValue(),'guild');
   await hit('bl:run');await hit('close');await hit('settings');await hit('bl:settings');
   assert.equal(await field('labSize').inputValue(),'50000');await fit();
   await hit('bl:last');await result('12,000',4);
   await hit('bl:setup');await p.locator('.phead button[aria-label="Back"]').click();
   assert.ok(await p.locator('[data-act="deviceTest"]').isVisible());await hit('close');
   await hit('bl:home');await hit('bl:run');await result('50,000',4);await fit();
   assert.deepEqual(await storage(),before);
   await hit('close');
   // A broken bridge must visibly fall back, without reporting a native score.
   await p.addInitScript(()=>{window.EmberBlood={abi:()=>1,advance:()=>''};});
   await p.reload();await hit('bl:home');
   assert.match(await p.locator('.labPicker').innerText(),/native check failed/i);await fit();
   // Test only the switch and reload UX with a synchronous adapter. Never
   // report measurements from this stand-in as native performance.
   const attach=async()=>{
     const {core,reserve,encode64,decode64}=await import('./blood.js');
     const h=reserve(832),d=reserve(10016*120);
     window.EmberBlood={abi:()=>1,advance(header,old){
       const a=new Uint32Array(core.memory.buffer,h,208);
       new Uint8Array(a.buffer,h,832).set(decode64(header));
       const stride=24*Math.ceil(a[1]/120),out=new Uint8Array(a.buffer,d,stride*a[11]);
       let offset=0;
       for(let i=0;i<a[11];i++){
         const bytes=a[88+i]*32;
         out.set(decode64(old.slice(offset,offset+bytes)),i*stride);offset+=bytes;
       }
       if(core.ember_town(h,a.length,d,out.length))throw Error('bad test data');
       let reply=encode64(new Uint8Array(a.buffer,h,832));
       for(let i=0;i<a[11];i++)reply+=encode64(out.subarray(i*stride,i*stride+a[88+i]*24));
       return reply;
     }};
   };
   const bridge=async()=>{
     await p.reload();
     await p.evaluate(attach);
     await hit('bl:home');
   };
   const picked=()=>p.locator('.labEngine[aria-pressed=true]').getAttribute('data-act');
   await bridge();assert.equal(await picked(),'bl:native');await fit();
   await hit('bl:wasm');assert.equal(await picked(),'bl:wasm');
   await bridge();assert.equal(await picked(),'bl:wasm');
   await hit('bl:native');assert.equal(await picked(),'bl:native');
   await field('labSize').selectOption('4000');
   await hit('bl:run');await result('4,000',6);await fit();
   await p.locator('.labDetails summary').click();
   assert.match(await p.locator('.labDetails').innerText(),/All 24 comparisons matched/);
   await hit('bl:setup');
   await hit('bl:run');
   await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
   assert.match(await p.locator('.labError').innerText(),/background/);
   await p.evaluate(()=>{delete document.hidden;});
   assert.deepEqual(await storage(),before);
   assert.deepEqual(errors,[]);
   console.log('Blood lab, 12k & 50k, cancellation, background controls, 320 px display, failed bridge and isolated town data passed.');
 }catch(e){
    console.error((await p.locator('#panel').innerText({timeout:1500}).catch(()=>'' )).slice(0,490));
    await shot(p,'BloodFailure');throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exit(1);});
