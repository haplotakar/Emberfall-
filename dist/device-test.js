import {$,panel,sel,btn,esc,toast,choice} from './ui.js';
import {townEngine,suggestedPopulation} from './population.js';
import {presets} from './settings.js';
import {testStoreName} from './store.js';

const integer=n=>n.toLocaleString('en-US');
const ms=n=>n<1000?n+' ms':(n/1000).toFixed(2)+' s';
const note=s=>'<small>'+esc(s)+'</small>';
const options=ns=>Object.fromEntries(ns.map(k=>[k,integer(k)]));
const name=id=>id==='blood'?'Blood':'Standard';
const modeNames={auto:'Automatic (hybrid)',standard:'Standard only'};
const issue={
   loading:'Checking Blood. Standard is available now.',
   unavailable:'Blood could not start on this device. Standard is running.',
   mismatch:'The engines gave different results on a test town. Standard is running.',
   failed:'Blood stopped. Standard is handling town updates.'
};
export function engineLabel(){
 const {mode,state}=townEngine.status();
 return mode==='standard'?modeNames.standard:state==='ready'?'Automatic · Hybrid ready':issue[state];
}
export function enginePanel(scene){
 const {mode,state,last,standardRuns,bloodRuns}=townEngine.status();
 const recent=last?name(last.engine)+' · '+integer(last.minutes)+' game '+(last.minutes===1?'minute':'minutes'):'No town updates yet';
 panel('World engine','<section id="engineChoice">'+
   '<div class="connectionInfo"><small>Background residents</small><b>'+esc(state==='ready'?mode==='standard'?'Standard only':'Hybrid ready':'Standard active')+'</b>'+
   note(state==='ready'?'Blood and Standard agreed on a test town.':issue[state])+'</div>'+
   (scene&&!scene.config.atlas?choice('legacyTown','Add residents to this scene','This older scene has no background population yet.','group'):'')+
   sel('townMode','Town updates on this device',modeNames,mode)+
   '<p>Automatic uses Standard for short turns and Blood for larger time skips. Standard only keeps every turn on the original engine.</p>'+
   note('Applies to existing and new worlds. You can switch anytime. Character memories, relationships and dialogue settings stay the same.')+
   '<h3>Since opening the app</h3>'+
   '<dl class="testStats"><div><dt>Standard updates</dt><dd>'+integer(standardRuns)+'</dd></div>'+
   '<div><dt>Blood updates</dt><dd>'+integer(bloodRuns)+'</dd></div></dl>'+
   note('Last town update · '+recent)+
   '</section>',btn('saveEngine','Save choice','check','primary'),'settings');
}
export function legacyTownPanel(scene){
 if(!scene||scene.config.atlas)return;
 panel('Add residents','<h3>'+esc(scene.scene.title)+'</h3>'+
   '<p>Start a living town at the current story time. Your places, cast, memories and relationships carry over. New people will stay in the background until you approach them.</p>'+
   sel('legacyTarget','Town population',options([1000,4000,12000,24000,50000]),String(suggestedPopulation(scene.config)))+
   note('The town starts at 90% of this size and grows over the next two weeks.')+
   note('Only this scene changes. Rewind will keep a checkpoint from before the town was added.'),
   btn('populateLegacy','Add residents','check','primary'),'townEngine');
}
export function saveEngine(){
 const persisted=townEngine.select($('[data-field="townMode"]').value);
 toast(persisted?'World engine saved':'Applied until you close the app. Device storage is unavailable.');
}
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
   '<h3>Try a temporary world</h3><p>See how quickly this device can run a town and save a turn.</p>'+
   sel('testWorld','World type',kinds,cfg.preset)+
   sel('testResidents','Local residents',options([4000,12000,24000,50000]),String(cfg.target))+
   sel('testCast','Detailed characters',options([8,16,32,64]),String(cfg.count))+
   note('Time 20 turns, check a reload and compare the same day in both town engines. Keep Emberfall open during the test.')+
   note('Runs locally in separate temporary storage. Your characters, keys and saves stay untouched. No model calls or uploads.')+
   '</section>',btn('testStart','Run on this device','clock','primary'),'settings');
}
export function deviceReport(r){
 const pair=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
 const info=(v,k)=>pair(v,ms(r[k]));
 const comparison=r.comparison;
 const summary=comparison?.state==='ready'?
    '<section id="townComparison"><h3>One day in town</h3>'+note('Identical results · Median of 3 runs each')+
    '<dl class="testStats">'+pair('Standard',ms(comparison.standard))+pair('Blood',ms(comparison.blood))+'</dl>'+
    note('Background residents only. Both engines started from the same town and finished with matching records.')+'</section>':
    note(issue[comparison?.state]||'Town comparison unavailable.');
 const details=[info('Simulation','engine'),info('Local save','database'),info('Slower turn (95th percentile)','slow'),
    info('Skip one day · '+name(r.dayEngine),'stepDay'),info('Count residents','censusTime'),info('Reload','reload'),
    pair('Sample save',(r.bytes/1e6).toFixed(2)+' MB')].join('');
 return '<section id="testResults"><div class="censusSummary">'+
   note(presets[r.preset].title+' · '+integer(r.target)+' residents · '+r.count+' in cast')+
   '<b>'+esc(ms(r.total))+'</b>'+note('Typical turn with saving · '+r.turns+' turns')+
   '<div><span>Reload verified</span></div></div>'+
   summary+'<dl class="testStats">'+details+'</dl>'+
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
    '<progress max="41" value="0" aria-label="Test progress"></progress>'+note('Keep Emberfall open. You can stop at any time.')+'</section>',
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
    worker.postMessage({...payload,mode:townEngine.status().mode});
 }catch{retry();}
}
export function deviceTest(action,preset){
 if(!previous&&preset)previous={target:12000,count:16,preset};
 if(action==='testStart')return run();
 setup(action==='testStop'?'Test stopped.':'');
}
