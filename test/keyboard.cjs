const {webview,shot,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {page:p,browser}=await webview();
 p.setDefaultTimeout(110000);
 const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))));
 const check=async(height,anchored=true)=>{
   await settle();
   const d=await p.evaluate(()=>{
     const story=document.querySelector('#story'),box=story.getBoundingClientRect(),deck=document.querySelector('#composer').getBoundingClientRect(),
       row=story.lastElementChild.getBoundingClientRect(),field=document.querySelector('#input').getBoundingClientRect();
     return {area:box.height,bottom:deck.bottom,field:field.bottom,shown:box.bottom-row.bottom,edge:story.scrollHeight-story.scrollTop-story.clientHeight,
       top:story.scrollTop,overlap:box.bottom-deck.top,wide:document.documentElement.scrollWidth>innerWidth,
       active:document.activeElement.id,typing:document.querySelector('#app').classList.contains('typingView')};
   });
   assert.ok(!d.wide&&d.area>94&&d.bottom<=height+2&&d.field<=height&&d.overlap<=1,JSON.stringify(d));
   if(anchored)assert.ok(d.edge<=2&&d.shown>=-1,JSON.stringify(d));return d;
 };
 const viewport=(width,height)=>p.setViewportSize({width,height});
 await p.evaluate(async()=>{
   const db=await import('./store.js'),s=await db.loadStory(await db.getPref('active'));
   const {refresh}=await import('./screen.js');
   for(let i=0;i<23;i++)s.log.push({who:'elara',time:s.time,text:i===22?'“If we follow the river, we’ll be at the old bridge before dusk. Are you coming?”':'“It looks like the clouds are clearing.”',literal:true});
   refresh(s,'say',null,false,false);
 });
 await check(900);await p.locator('#input').focus();await viewport(412,485);
 assert.equal((await check(485)).typing,true);
 await p.locator('#input').fill('*I nod and fold the map.*\n(We should leave before dark.)\nLet’s go together.');
 await check(485);await shot(p,'Keyboard');
 await viewport(412,900);await check(900);
 await p.evaluate(()=>{const el=document.querySelector('#story');el.scrollTop=605;});
 await settle();const top=(await check(900,false)).top;
 await viewport(412,462);assert.ok(Math.abs((await check(462,false)).top-top)<2);
 await p.evaluate(()=>{const el=document.querySelector('#story');el.scrollTop=el.scrollHeight;});await check(462);
 await viewport(412,900);await check(900);
 // Simulate a keyboard that overlays a mobile browser instead of resizing its layout.
 await p.evaluate(()=>{
   Object.defineProperty(window.visualViewport,'height',{configurable:true,value:513});
   visualViewport.dispatchEvent(new Event('resize'));
 });
 await check(513);
 await p.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'));window.onEmberKeyboard(true);});
 await viewport(760,293);await check(293);
 await viewport(320,380);await check(380);
 await p.evaluate(()=>{window.onEmberKeyboard(false);document.getElementById('input').blur();});
 await viewport(412,900);assert.equal((await check(900)).typing,false);
 await browser.close();assert.deepEqual(errors,[]);
 console.log('Keyboard resize, visual overlay, multiline entry, manual scrollback, landscape, compact screen and closing the keyboard passed.');
})().catch(e=>{console.error(e,errors);process.exit(1)});
