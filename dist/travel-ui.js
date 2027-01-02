import {labelFor} from './connections.js';
import {currentTown} from './locality.js';
import {$,esc,btn,choice,icon,panel,sel,field,arr} from './ui.js';
import {cast,spots,clock,present,add,memory} from './world.js';
import {travelOptions,estimate,decide,stepTrip,propose,dragon} from './journey.js';
import {sceneFile,activate} from './settings.js';
import {modernWorld} from './regions.js';
import {travelTime} from './geography.js';
import {residence} from './residences.js';
import {registerSite,makeSite,siteLimit,siteKeys} from './discovery.js';

export function routeView(s){
 if(!s.trip)return '';
 const {mode}=s.trip;
 const air=/dragon|flight|fly|airship|broom|griffin|carpet|plane|balloon|helicopter|pegasus|wings/i.test(mode);
 const y=air?2:modernWorld(s.config.preset)?343:685;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 '+y+' 1536 337" preserveAspectRatio="xMidYMid slice"><image href="./art/routes.webp" width="1536" height="1024"/></svg>';
}
export function placeChip(s,r){
 if(residence(s.config,r.visitPlace))return btn('places:'+r.visitPlace,'View '+s.config.locations[r.visitPlace],'pin','placeChip');
 if(!r.placeOffer||s.invite?.site.name===r.placeOffer.name)return '';
 const name=r.placeOffer.name;
 const found=Object.keys(s.config.locations||{}).find(k=>s.config.locations[k]===name);
 return btn('road:place:'+s.log.indexOf(r),found?'View '+name:'Discover '+name,'pin','placeChip');
}
const line=x=>'<small>'+esc(x)+'</small>';
import {areas,areaKey} from './rooms.js';
export function tripCard(s){
 if(s.trip){
   const {id,to,mode,due,started}=s.trip;
   return '<section class="ticket enroute"><div class="leg">'+icon('compass',18)+'<b>'+esc(spots[to].name)+'</b>'+line((due-s.time)+' min left')+'</div>'+
     '<progress max="'+(due-started)+'" value="'+(s.time-started)+'"></progress>'+
     line(mode+' with '+labelFor(s,id)+' · Talk as you go or skip ahead.')+
     '<div class="pairs">'+btn('road:next','Continue','','secondary')+btn('road:finish','Arrive now','pin','primary')+'</div></section>';
 }
 const q=s.invite;if(!q)return '';
 if(q.site.room)return '<section class="ticket" aria-label="Walk together"><div class="leg">'+icon('pin',18)+'<b>Go with '+esc(labelFor(s,q.id))+'?</b></div>'+
    '<h3>'+esc(q.site.name)+'</h3>'+line('Inside '+spots[s.place].name+' · A short walk')+
    '<div class="pairs">'+btn('road:no','No','','secondary')+btn('road:yes','Yes','chev','primary')+'</div></section>';
 const options=travelOptions(s,q.id);
 if(!options.includes(q.mode))options.push(q.mode);
 const choices={...arr(options),custom:'Something else…'};
 const over=!q.site.key&&siteKeys(s.config).length>=siteLimit;
 return '<section class="ticket" aria-label="Travel invitation">'+
   '<div class="leg">'+icon('map',19)+'<b>'+esc(q.source==='npc'?labelFor(s,q.id)+' invites you':'Travel with '+labelFor(s,q.id)+'?')+'</b></div>'+
   '<h3>'+esc(q.site.name)+'</h3>'+
   (q.site.key?'':line('New place · Added to this map if you go.'))+
   sel('travelMethod','How will you travel?',choices,q.mode)+
   '<div id="transportOther" hidden>'+field('customMode','Your transportation','','maxlength=80 placeholder="By magic carpet"')+'</div>'+
   '<div id="pilot" hidden>'+sel('flyer','Who will fly?',{player:'You',[q.id]:labelFor(s,q.id)},dragon(s,q.id))+'</div>'+
   '<div id="travelCost" aria-live="polite">'+(over?'This map is full.':'')+'</div>'+
   '<div class="pairs">'+btn('road:no','No','','secondary')+btn('road:yes','Yes','chev','primary',over?'disabled':'')+'</div></section>';
}
function request(){
 let mode=$('[data-field=travelMethod]')?.value;
 const other=mode==='custom';
 if(other)mode=$('[data-field=customMode]').value.trim();
 if(/\b(?:dragon(?:s|'s)?|draconic|wyvern)\b/i.test(mode))mode='Dragon flight';
 return {mode,other,preferred:$('[data-field=flyer]')?.value};
}
export function bindTrip(s){
 const panel=$('#travelCost');
 if(!panel||!s.invite)return;
 const update=()=>{
   const {mode,other,preferred}=request(),id=s.invite.id,fly=mode==='Dragon flight';
   $('#transportOther').hidden=!other;
   $('#pilot').hidden=!(fly&&dragon(s,id,'player')==='player'&&dragon(s,id,id)===id);
   const yes=$('[data-act="road:yes"]');
   yes.disabled=true;
   if(!mode){panel.textContent='Choose a way to travel.';return;}
   try{
     const {duration,details:f}=estimate(s,mode,preferred);
     if(fly&&!f){panel.textContent='Dragon flight isn’t available to this party.';return;}
     panel.innerHTML=line(duration+' min · Arrive at '+clock(s.time+duration))+(f?line(f.name+' · '+f.costText)+(f.warning?'<strong>'+esc(f.warning)+'</strong>':'')+(f.disabled?line(f.disabled):''):'');
     yes.disabled=!!f?.disabled;
   }catch(e){panel.textContent=e.message;}
 };
 const change=()=>{
   update();
   const story=$('#story');story.scrollTop=story.scrollHeight;
   requestAnimationFrame(()=>{if(panel.isConnected)story.scrollTop=story.scrollHeight;});
 };
 $('[data-field=travelMethod]').onchange=change;
 $('[data-field=customMode]').oninput=update;
 $('[data-field=flyer]').onchange=change;
 update();
}
export function travelTogether(s,id){
 const c=s.config;
 panel('Travel together','<h3>'+esc(labelFor(s,id))+'</h3>'+line('Choose a destination. You’ll confirm how to travel next.')+
   choice('streets:'+id,'Town map','Choose a place together.','map',icon('chev',18))+
   (c.atlas?choice('rooms:'+id,'Walk somewhere here',spots[s.place].name,'pin',icon('chev',18)):'')+
   Object.keys(spots).filter(k=>k!==s.place).map(k=>choice('road:invite:'+id+':'+k,spots[k].name,travelTime(c,s.place,k)+' min by your usual route','pin',icon('chev',18))).join('')+
   (c.atlas?field('newDestination','Or name a new place','','maxlength=64 placeholder="Silver Lantern Café"')+btn('road:invite:'+id+':new','Suggest a new place','plus','secondary'):''),'','who:'+id);
}
export function roadAction(s,key,storyChoice,places){
 const [,a,k,v]=key.split(':');
 if(a==='view'&&s.trip){
   const {from,to,due,mode,id}=s.trip;
   return panel('Your journey','<img class="scenery" src="'+esc(sceneFile(s.config,to))+'" alt="">'+
    '<h3>'+esc(spots[from].name+' → '+spots[to].name)+'</h3>'+line(mode+' with '+labelFor(s,id))+line((due-s.time)+' min left · Arrive at '+clock(due))+
    '<p>'+esc(spots[to].scene)+'</p>',btn('close','Keep talking','','secondary')+btn('road:finish','Arrive now','pin','primary'));
 }
 if(a==='no'||a==='yes'){
   const {mode,preferred}=request();
   return storyChoice(next=>decide(next,a==='yes',mode,preferred));
 }
 if(a==='next'||a==='finish')return storyChoice(next=>stepTrip(next,a==='finish'));
 if(a==='inside'&&present(s).includes(k)){
   const room=areas(s).find(([key])=>key===v&&key!==areaKey(s));
   if(room)return storyChoice(next=>propose(next,k,{key:next.place,room:v,name:room[1]}));
   return;
 }
 if(a==='together'&&present(s).includes(k))return travelTogether(s,k);
 if(a==='invite'){
   const name=v==='new'?$('[data-field=newDestination]').value:spots[v]?.name;
   return storyChoice(next=>{
     const site=v==='new'?makeSite(next.config,name):{key:v,name};
     if(next.people[k].anger>=15){add(next,'narrator',cast[k].name+' declines the invitation.',{literal:true});return true;}
     if(!propose(next,k,site))return false;
     if(!next.usingModel)add(next,k,'“Let’s go to '+site.name+' together. Ready?”',{literal:true});
     memory(next,k,'We talked about going to '+site.name+' together.');
   });
 }
 if(a==='place'){
   const offer=s.log[+k]?.placeOffer;
   if(!offer)return;
   const site=makeSite(s.config,offer.name,offer.kind,offer.description);
   if(site.key)return places(site.key);
   panel('New place','<h3>'+esc(site.name)+'</h3><p>'+esc(site.description)+'</p>'+line('Save this place to your current map. You can visit it or illustrate it later.'),
     btn('close','Later','','secondary')+btn('road:add:'+k,'Add to map','plus','primary'));
 }
 if(a==='add'){
   const offer=s.log[+k]?.placeOffer;
   if(!offer)return;
   return storyChoice(next=>{
     const {cfg}=registerSite(next.config,offer,offer.town||currentTown(next));
     next.config=cfg;activate(cfg);add(next,'event',offer.name+' added to your map',{literal:true});
   });
 }
}
