import {$,panel,sel,btn,esc} from './ui.js';
import {presets} from './settings.js';
import {testStoreName} from './store.js';

const integer=n=>n.toLocaleString('en-US');
const ms=n=>n<1000?n+' ms':(n/1000).toFixed(2)+' s';
const note=s=>'<small>'+esc(s)+'</small>';
const options=ns=>Object.fromEntries(ns.map(k=>[k,integer(k)]));
let current,previous;
function stop(){
 if(!current)return;
 const worker=current;current=null;
 $('#panel').removeEventListener('leavesheet',stop);
 window.removeEventListener('pagehide',stop);
 document.removeEventListener('visibilitychange',background);
 worker.terminate();
 try{indexedDB.deleteDatabase(testStoreName);}catch{}
}
function background(){
 if(current&&document.hidden){
    stop();
    setup('Test stopped when Emberfall went into the background.');
 }
}
function setup(message=''){
 stop();
 const cfg=previous||{target:12000,count:16,preset:'modern'};
 const kinds=Object.fromEntries(Object.entries(presets).map(([id,p])=>[id,p.title]));
 panel('Device test','<section id="deviceChoice">'+
   (message?'<p role="status">'+esc(message)+'</p>':'')+
   '<h3>Try a temporary world</h3><p>Time a full turn with a detailed cast and a database save. This isolated worker runs Blood WebAssembly.</p>'+
   sel('testWorld','World type',kinds,cfg.preset)+
   sel('testResidents','Local residents',options([4000,12000,24000,50000]),String(cfg.target))+
   sel('testCast','Detailed characters',options([8,16,32,64]),String(cfg.count))+
   note('The test simulates two weeks, times 20 turns and checks a reload. Larger worlds can take longer. Keep Emberfall open during the test.')+
   note('Runs locally in separate temporary storage. Your characters, keys and saves stay untouched. No model calls or uploads.')+
   '</section>',btn('testStart','Run on this device','clock','primary'),'settings');
}
export function deviceReport(r){
 const pair=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
 const info=(v,k)=>pair(v,ms(r[k]));
 const details=[info('Simulation','engine'),info('Local save','database'),info('Slower turn (95th percentile)','slow'),
    info('Skip one day','stepDay'),info('Count residents','censusTime'),info('Reload','reload'),
    pair('Sample save',(r.bytes/1e6).toFixed(2)+' MB')].join('');
 return '<section id="testResults"><div class="censusSummary">'+
   note(presets[r.preset].title+' · '+integer(r.target)+' residents · '+r.count+' in cast')+
   '<b>'+esc(ms(r.total))+'</b>'+note('Typical turn with saving · '+r.turns+' turns')+
   '<div><span>Reload verified</span></div></div>'+
   '<dl class="testStats">'+details+'</dl>'+
   note('Each turn advances one game minute. Timings are medians unless marked. Simulation and save medians can come from different turns.')+
   note('Excludes drawing the screen, artwork and AI. Try fewer detailed characters if turns feel slow. Lowering the population helps with time skips.')+
   '</section>';
}
function run(){
 const field=k=>$('[data-field="'+k+'"]').value;
 const payload=previous={target:+field('testResidents'),count:+field('testCast'),preset:field('testWorld')};
 const retry=why=>setup(why==='space'?'There isn’t enough free storage for a test.':'Couldn’t complete the test. Check local storage and try again.');
 panel('Device test','<section id="testRunning"><h3>'+integer(payload.target)+' residents</h3>'+
    '<p id="testStatus" role="status">Starting a private test…</p>'+
    '<progress max="37" value="0" aria-label="Test progress"></progress>'+note('Keep Emberfall open. You can stop at any time.')+'</section>',
    btn('testStop','Stop test','close','secondary'));
 try{
    const worker=current=new Worker(new URL('./device-worker.js',import.meta.url),{type:'module'});
    $('#panel').addEventListener('leavesheet',stop);
    window.addEventListener('pagehide',stop);
    document.addEventListener('visibilitychange',background);
    worker.onerror=e=>{e.preventDefault();if(current===worker)retry();};
    worker.onmessage=({data})=>{
       if(current!==worker)return;
       if(data.failed)return retry(data.failed);
       if(data.result){
          stop();
          return panel('Device test',deviceReport(data.result),btn('deviceTest','Test another size','refresh','primary'),'settings');
       }
       const status=$('#testStatus');
       if(!status)return stop();
       status.textContent=data.label;$('#testRunning progress').value=data.step;
    };
    worker.postMessage(payload);
 }catch{retry();}
}
export function deviceTest(action,preset){
 if(!previous&&preset)previous={target:12000,count:16,preset};
 if(action==='testStart')return run();
 setup(action==='testStop'?'Test stopped.':'');
}
