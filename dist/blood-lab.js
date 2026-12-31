import {$,btn,choice,esc,icon,panel,sel} from './ui.js';
import {backend,checkNative,nativeIssue,selectBackend} from './blood-town.js';
import {compiler,engineBuild} from './blood.js';
import {districts,samples,compareTowns} from './blood-trial.js';

const names={js:'Original · 0.3.19',wasm:'Blood · WebAssembly',native:'Blood · ARM64'};

const scenes={campus:'campus',market:'japanmarket',harbor:'citystation',guild:'isekaimarket'};
const grouped=n=>n.toLocaleString('en-US');
const ms=n=>n<.01?'under 0.01 ms':n<1?n.toFixed(2)+' ms':n<10?n.toFixed(1)+' ms':Math.round(n)+' ms';
let selected={target:12000,kind:'campus'},back='close',running=null,last;
function banner(label,text,kind=selected.kind){
 return '<div class="labHero" data-scenery="'+scenes[kind]+'"><div><small>'+esc(label)+'</small><b>'+esc(text)+'</b></div></div>';
}
const version=()=>'<small class="labVersion">Blood '+compiler+' · Build '+engineBuild+'</small>';
function picker(){
 const native=checkNative(),selected=backend();
 const buttons=Object.entries(native?{native:'ARM64',wasm:'WebAssembly'}:{wasm:'WebAssembly'}).map(([id,title])=>
    btn('bl:'+id,title,selected===id?'check':'','labEngine','aria-pressed="'+(selected===id)+'"')).join('');
 return '<section class="labPicker"><b>Town engine during play</b><div>'+buttons+'</div>'+
   '<small>'+esc(nativeIssue()||(native?'Switch at any time. Both run the same Blood rules.':'This device is using the WebAssembly build of Blood.'))+'</small></section>';
}
function setup(note=''){
 running=null;
 const opt=Object.fromEntries(samples.map(n=>[n,grouped(n)]));
 panel('Blood lab','<div class="labStack">'+banner('Local test','Compare town engines')+
    (note?'<p class="labError" role="status">'+esc(note)+'</p>':'')+
    '<p>Run the same town in Emberfall 0.3.19 and Blood. Compare turn times and check that every resident ends up in the same state.</p>'+
    '<div class="labInputs">'+sel('labDistrict','District',districts,selected.kind)+sel('labSize','Residents',opt,String(selected.target))+'</div>'+
    picker()+'<small>This temporary town stays on your device. Your stories, API keys and credits are untouched.</small>'+
    (last?choice('bl:last','Last comparison',grouped(last.target)+' residents · '+districts[last.kind],'clock',icon('chev',16)):'')+
    version()+'</div>',btn('bl:run','Run comparison','flask','primary'),back);
 const district=$('[data-field="labDistrict"]'),size=$('[data-field="labSize"]');
 district.onchange=size.onchange=()=>{
    selected={kind:district.value,target:Number(size.value)};
    $('.labHero').dataset.scenery=scenes[selected.kind];
 };
}
function chart(r,key,title){
 const max=Math.max(.001,...r.scores.map(v=>v[key]));
 return '<div class="labChart"><b>'+title+'</b>'+r.scores.map(s=>
    '<div class="labTiming '+s.key+'"><div><span>'+names[s.key]+'</span><strong>'+ms(s[key])+'</strong></div>'+
    '<div class="labTrack" aria-hidden="true"><progress max="1000" value="'+Math.max(1,Math.round(s[key]*1000/max))+'"></progress></div></div>').join('')+'</div>';
}
function results(r){
 const passed=r.matched,amount=grouped(r.target)+' residents';
 const heading='<div class="labVerdict '+(passed?'matched':'mismatch')+'">'+icon(passed?'check':'help',23)+
    '<div><b>'+(passed?'Town records matched':'Different outcomes')+'</b><small>'+esc(amount+' · '+districts[r.kind])+'</small></div></div>';
 const body=passed?chart(r,'day','Skip one day')+chart(r,'minute','Advance one minute')+
    '<small>Shorter bars are faster. Each chart has its own scale.</small>'+
    '<details class="labDetails"><summary>What did this measure?</summary>'+
    '<p>Each engine handled '+grouped(r.steps)+' resident decisions and '+grouped(r.meetings)+' meetings. All '+r.comparisons+' comparisons matched, including wallets, daily activities, memories and relationships.</p>'+
    '<p>After one warm-up, the test times '+r.stages+' rounds in rotating order. Numbers are median times. One-minute costs are averaged over '+r.shortSteps+' consecutive turns per round.</p>'+
    '<p>Includes moving town data into and out of each engine. The rest of the game, screen drawing, database writes and AI requests are excluded. For a full turn with saving, use Settings → Device test.</p>'+version()+'</details>':
    '<p>'+esc(names[r.key])+' differed from the original during '+(r.round?'round '+r.round:'warm-up')+'. Timings are hidden. No saved world was changed.</p>';
 panel('Comparison','<div class="labStack" id="labResults">'+heading+body+'</div>',
    btn('bl:setup','Change test','settings','secondary')+btn('bl:again','Run again','refresh','primary'),'bl:setup');
}
async function run(){
 if(running)return;
 const ticket=running={},config={...selected};
 panel('Blood lab','<div class="labStack" id="labWorking">'+banner(districts[config.kind],grouped(config.target)+' residents')+
    '<div class="labWait" role="status"><b id="labStage">Preparing your town…</b><progress id="labBar" value="0" max="100"></progress>'+
    '<small id="labPhase">Keep this screen open for accurate timing.</small></div></div>',
    btn('bl:stop','Stop','close','secondary'),'bl:stop');
 const alive=()=>running===ticket&&!!$('#labWorking');
 const cancel=()=>{if(running===ticket)running=null;};
 const suspend=()=>{if(document.hidden&&alive())setup('Comparison stopped while the app was in the background.');};
 document.addEventListener('visibilitychange',suspend);
 const sheet=$('#panel');
 sheet.addEventListener('leavesheet',cancel);
 try{
   const r=await compareTowns(config,async(step,total,text,key)=>{
     if(!alive()||document.hidden)throw Error();
     $('#labStage').textContent=text;
     $('#labPhase').textContent=key?names[key]:'Keep this screen open for accurate timing.';
     $('#labBar').value=(step+1)*100/total;
     // Give stop, back and background events a chance between timed runs.
     await new Promise(resolve=>setTimeout(resolve,22));
     if(!alive()||document.hidden)throw Error();
   });
   if(!alive())return;
   running=null;last=r;results(r);
 }catch(err){
   if(alive())setup((err.message?'The test couldn’t finish. '+err.message:'Comparison stopped.')+' Your saved worlds are unchanged.');
 }finally{sheet.removeEventListener('leavesheet',cancel);document.removeEventListener('visibilitychange',suspend);}
}
export function bloodAction(action){
 if(action==='home'||action==='settings'){back=action==='home'?'close':'settings';return setup();}
 if(action==='setup'||action==='stop')return setup();
 if(action==='last'&&last)return results(last);
 if(action==='native'||action==='wasm'){selectBackend(action);return setup();}
 if(action==='again'&&last){selected={kind:last.kind,target:last.target};return run();}
 if(action==='run')return run();
}
