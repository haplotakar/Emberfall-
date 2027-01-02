// Test-only Android service. Keep requests in the page so replies can be
// completed in any order, including after a reload. No real API requests.
function bridge(){
 const read=key=>JSON.parse(sessionStorage[key]||'[]');
 const record=(key,obj)=>{sessionStorage[key]=JSON.stringify([...read(key),obj]);};
 localStorage.setItem('openrouter.model','example/dialogue');
 localStorage.setItem('dialogue.backend','openrouter');
 localStorage.setItem('dialogue.memoryCheck','1');
 const start=(id,system,event,model,key,bank)=>{
   if(key!==''||model!=='example/dialogue')throw Error('Unexpected credential or provider.');
   record('requests',{id,system,context:JSON.parse(event),bank:bank?JSON.parse(bank).rows:[]});
   return '';
 };
 window.EmberNative={
   hasModel:()=>false,hasApiKey:p=>p==='openrouter',
   saveApiKey:()=>false,forgetApiKey:()=>false,
   startReply:(id,sys,event,model,key)=>start(id,sys,event,model,key),startCharacterReply:start,readReply:id=>sessionStorage[id]||'pending',
   ackReply(id){record('ack',id);sessionStorage.removeItem(id);},
   abortReply(id){record('aborted',id);sessionStorage.removeItem(id);}
 };
}
function controls(p){
 const hit=k=>p.locator('[data-act="'+k+'"]:visible').last().click();
 const state=()=>p.evaluate(async()=>{const db=await import('./store.js');return db.loadStory(await db.getPref('active'));});
 const jobs=()=>p.evaluate(()=>JSON.parse(sessionStorage.requests||'[]'));
 const wait=n=>p.waitForFunction(n=>JSON.parse(sessionStorage.requests||'[]').length===n,n);
 const finish=async(index,data)=>p.evaluate(([n,res])=>{const id=JSON.parse(sessionStorage.requests)[n].id;sessionStorage[id]=JSON.stringify(res);},[index,data]);
 const settled=async n=>p.waitForFunction(n=>JSON.parse(sessionStorage.ack||'[]').length===n&&!document.querySelector('.busy'),n);
 const submit=async text=>{await p.locator('#input').fill(text);await p.locator('#send').click();};
 const queue=async(id,text)=>{await hit('phone');await hit('sms:'+id);await p.locator('#smsInput').fill(text);await hit('attachText:'+id);};
 return {hit,state,jobs,wait,finish,settled,submit,queue};
}
module.exports={bridge,controls};
