// This test substitutes a durable reply service for an Android device. Each
// document reload disposes the JavaScript side, while the pending job survives.
const {webview,shot,errors}=require('./mobile.cjs');
const assert=require('node:assert/strict');
function bridge(){
  const key='fakeJob';
  window.EmberNative={
    hasModel:()=>true,modelName:()=>'Test dialogue model',unload(){},
    notifications(){sessionStorage.setItem('canNotify','true')},
    startReply(id,sys,event,model,secret){
      if(localStorage.getItem(key))throw Error('The turn was submitted twice');
      localStorage.setItem('started',Number(localStorage.getItem('started')||0)+1);
      sessionStorage.setItem('input',JSON.stringify({sys,event,model}));
      localStorage.setItem(key,id);
    },
    readReply(id){if(localStorage.getItem(key)!==id)return 'lost';return localStorage.getItem('reply')||'pending';},
    abortReply(id){this.ackReply(id);sessionStorage.setItem('aborted',id);},
    ackReply(id){if(localStorage.getItem(key)===id){localStorage.removeItem(key);localStorage.removeItem('reply');}},
    exportSave(raw){sessionStorage.setItem('save',raw);}
  };
}
(async()=>{
  const {page:p,browser}=await webview(bridge);
  p.setDefaultTimeout(45000);
  const click=act=>p.locator('[data-act="'+act+'"]:visible').last().click();
  const send=async msg=>{await p.locator('#input').fill(msg);await p.locator('#send').click();};
  const snapshot=()=>p.evaluate(async()=>{
    const db=await import('./store.js');return db.loadStory(await db.getPref('active'));
  });
  const waitJob=()=>p.waitForFunction(()=>!!localStorage.getItem('fakeJob'));
  const idle=()=>p.waitForFunction(()=>!document.querySelector('#app.busy')&&!localStorage.getItem('fakeJob'));
  const reply=async text=>{await waitJob();await p.evaluate(text=>localStorage.setItem('reply',JSON.stringify({text})),text);await idle();};
  const inprompt=()=>p.evaluate(()=>sessionStorage.getItem('input'));
  const timeline=s=>JSON.stringify({hp:s.hp,coins:s.coins,mana:s.mana,time:s.time,place:s.place,bag:s.bag,turn:s.turn,rolls:s.log.filter(r=>r.who==='roll')});
  await p.waitForFunction(async()=>!!(await (await import('./store.js')).getPref('active')));
  await click('settings');await click('notices');assert.equal(await p.evaluate(()=>sessionStorage.canNotify),'true');await click('ai');await shot(p,'Dialogue');await click('local');
  const first=await snapshot();
  await send('*I smile* (storm982) Hey, how are you?');
  await waitJob();
  let s=await snapshot();
  assert.ok(s.pending);assert.ok(!(await inprompt()).includes('storm982'));assert.ok(JSON.stringify(s.log).includes('storm982'));
  assert.equal(s.time,first.time+1);assert.equal(s.turn,1);
  await p.reload();await require('./mobile.cjs').selectLatest(p);await p.locator('.typing').waitFor({state:'visible'});
  await reply('“Here comes the rain.”');
  s=await snapshot();assert.equal(s.pending,undefined);assert.equal(await p.evaluate(()=>localStorage.started),'1');
  assert.ok(JSON.stringify(s.people.marcus).includes('Here comes the rain'));
  assert.equal(s.log.at(-1).text,'“Here comes the rain.”');await shot(p,'Reply');
  await click('regenerate');await reply('“The river is rising.”');
  let next=await snapshot();assert.equal(timeline(s),timeline(next));assert.ok(!JSON.stringify(next.people).includes('Here comes the rain'));assert.ok(JSON.stringify(next.people).includes('The river is rising'));
  await click('who:elara');await click('whisper:elara');await send('*whisper* I hid the silverleaf42. (and the blackbird91)');
  await waitJob();assert.ok(!(await inprompt()).includes('blackbird91'));
  await p.evaluate(()=>localStorage.setItem('reply',JSON.stringify({text:'“The flower is safe.”'})));await p.reload();await require('./mobile.cjs').selectLatest(p);await p.getByText('The flower is safe.',{exact:true}).waitFor();await idle();
  s=await snapshot();assert.equal(await p.evaluate(()=>localStorage.started),'3');assert.equal(s.turn,2);
  assert.ok(!/silverleaf42|The flower is safe|blackbird91/.test(JSON.stringify(s.people.marcus)));
  assert.ok(JSON.stringify(s.people.elara).includes('silverleaf42'));
  await click('actions');await shot(p,'Actions');await click('checkpoint');await shot(p,'Rewind');await click('recover:0');
  await p.waitForFunction(async()=>{const db=await import('./store.js');return (await db.list()).length===2;});
  next=await snapshot();assert.notEqual(next.id,s.id);assert.equal(next.turn,1);assert.equal(next.time,s.time-1);
  assert.ok(!JSON.stringify(next).includes('silverleaf42'));
  await click('worlds');await click('selectScene');await click('load:'+s.id);await p.getByText('The flower is safe.',{exact:true}).waitFor();
  await send('Marcus, how are things?');await waitJob();assert.ok(!/silverleaf42|The flower is safe|blackbird91/.test(await inprompt()));
  await p.locator('#send').click();await idle();assert.ok(await p.evaluate(()=>sessionStorage.aborted));
  await click('settings');await click('ai');await p.locator('[data-field=key]').fill('fake-test-credential');await click('cloud');
  await send('Hello, world.');await waitJob();await reply('“Welcome.”');
  await click('settings');await click('export');
  // Export reads the world cast asynchronously before calling the bridge.
  await p.waitForFunction(()=>!!sessionStorage.getItem('save'));
  const save=await p.evaluate(()=>sessionStorage.save);assert.ok(save.includes('Welcome.'));assert.ok(!save.includes('fake-test-credential'));
  await click('worlds');
  const picker=p.waitForEvent('filechooser');await click('import');await (await picker).setFiles({name:'Emberfall.json',mimeType:'application/json',buffer:Buffer.from(save)});
  await p.waitForFunction(async()=>{const db=await import('./store.js');return (await db.list()).length===3;});
  assert.equal(timeline(await snapshot()),timeline(JSON.parse(save)));
  await click('settings');await click('ai');await click('builtin');
  await p.setViewportSize({width:355,height:650});
  await send('Welcome, Elara.');await click('regenerate');
  await p.setViewportSize({width:355,height:403});await shot(p,'Compact');
  for(const size of [{width:355,height:403},{width:360,height:720},{width:440,height:960},{width:932,height:400},{width:1440,height:900}]){
    await p.setViewportSize(size);
    const bounds=await p.evaluate(()=>{const r=document.querySelector('#send').getBoundingClientRect();const editor=document.querySelector('#input').getBoundingClientRect();return [r.right,r.bottom,editor.width];});
    assert.ok(bounds[0]<=size.width&&bounds[1]<=size.height&&bounds[2]>=150,JSON.stringify({bounds,size}));
  }
  await browser.close();assert.deepEqual(errors,[]);
  console.log('Reply recovery, regeneration, cancellation, whispers, rewinds, export/import and compact layouts passed');
})().catch(e=>{console.error(e,errors);process.exit(1)});
