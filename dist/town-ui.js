import {$,btn,choice,esc,field,icon,panel,sel} from './ui.js';
import {townKeys,townName,townInfo,currentTown,local} from './locality.js';
import {addTown,townCenter,roomForTown,focusNames,townChoices,townTarget,settlementSizes} from './towns.js';
import {populationIn,expectedCount,validTarget} from './population.js';
import {countries,modernWorld} from './regions.js';
import {routeLabel,travelTime} from './geography.js';
import {day,clock,travel} from './world.js';
import {prepareForTrip} from './clothing.js';
import {activate} from './settings.js';

const note=text=>'<small>'+esc(text)+'</small>';
const format=n=>n.toLocaleString('en-US');
const arrow=icon('chev',16);
export function townsPanel(s){
 const cfg=s.config,here=currentTown(s);
 const options=townKeys(cfg).filter(t=>t!==here).map(t=>{
    const info=townInfo(cfg,t),key=townCenter(cfg,t),time=travelTime(cfg,s.place,key),pop=populationIn(s,t);
    const people=pop?format(expectedCount(pop,s.time))+' residents':'Up to '+format(info.target||cfg.populationTarget)+' residents';
    return choice('go:'+key,townName(cfg,t),[info.country,info.district,people,cfg.locations[key],time+' min '+routeLabel(cfg,s.place,key),'Day '+day(s.time+time)+' · '+clock(s.time+time)].filter(Boolean).join(' · '),'pin',arrow);
 }).join('');
 panel('Towns & cities','<h3>'+esc(townName(cfg,here))+'</h3>'+
   choice('townLife','Local life','Population, neighborhoods and visitors','group',arrow)+
   (options?'<h3>Travel to</h3>'+options:note('You haven’t traveled beyond this area yet. Create another town to visit.'))+
   (roomForTown(cfg)?'':note('A town needs space for six places. The map can hold 64 additional places.')),
    roomForTown(cfg)?btn('newTown','New town or city','plus','primary'):'','travel');
}
export function createTownPanel(s){
 const cfg=s.config,base=townName(cfg,local);
 const country=townInfo(cfg,currentTown(s)).country;
 const choices=list=>Object.fromEntries(list.map(n=>[n,n]));
 const presets=region=>{
    const names=townChoices(cfg,region);
    return names.length?sel('presetTown','Town or city',{...choices(names),'':'Custom name'},names[0]):'';
 };
 panel('New town or city',
   note('Add six places and a population with its own jobs, routines and relationships.'),
   btn('createTown','Create & travel','map','primary'),'towns');
 const body=$('.pbody');
 body.insertAdjacentHTML('beforeend',
   (modernWorld(cfg.preset)?sel('townCountry','Country',choices([cfg.atlas.country,...countries].filter(Boolean)),country)+
   note('Names and city suggestions use this country. The world keeps its usual currency and clock.'):'')+
   '<div id="townCities">'+presets(country)+'</div>'+
   field('newTownName','Or enter a custom name','','maxlength="34" placeholder="Town name"')+
   sel('townFocus','Local character',focusNames(cfg),'mixed')+
   sel('townSize','Population target',{...settlementSizes,custom:'Choose your own'},'town')+
   '<div id="customPopulation" hidden>'+field('townPeople','Residents · 1,000 to 50,000',4000,'min=1000 max=50000 inputmode=numeric','number')+'</div>'+
   field('townTime','Travel from '+base+' · minutes',60,'min=15 max=600 inputmode=numeric','number')+
   '<small id="townPreview" aria-live="polite"></small>');
 function update(){
    const choice=$('[data-field=townSize]').value;
    $('#customPopulation').hidden=choice!=='custom';
    try{
      const {cfg:next,arrival}=addTown(cfg,readTown());
      const duration=travelTime(next,s.place,arrival);
      $('#townPreview').textContent='Arrive at '+next.locations[arrival]+' in '+duration+' min. The first residents will be there on arrival. More move in over the following days.';
    }catch(e){$('#townPreview').textContent=e.message;}
 }
 body.addEventListener('input',event=>{
    if(event.target.dataset.field==='townCountry')$('#townCities').innerHTML=presets(event.target.value);
    update();
 });
 update();
}
function readTown(){
 const val=k=>$('[data-field="'+k+'"]')?.value.trim(),choice=val('townSize');
 const target=choice==='custom'?Number(val('townPeople')):townTarget[choice];
 if(!validTarget(target))throw Error('Choose 1,000 to 50,000 residents.');
 const minutes=Number(val('townTime'));
 if(!Number.isInteger(minutes)||minutes<15||minutes>600)throw Error('Travel time must be between 15 and 600 minutes.');
 return {country:val('townCountry'),name:val('newTownName')||val('presetTown'),focus:val('townFocus'),target,minutes};
}
export function createTown(next){
 const {cfg,arrival}=addTown(next.config,readTown());
 next.config=cfg;activate(cfg);
 prepareForTrip(next,['player'],arrival,cfg.atlas.transport);
 travel(next,arrival);
}
