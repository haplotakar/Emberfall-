import {local,townInfo,townAt,townName,townKeys,currentTown} from './locality.js';
import {placeKind,kindLabel,playerHome,startKey,placeKeys} from './map.js';
// Only public setting details enter the image brief. Never send the player
// card, private world answers, journal, messages or unrevealed character traits.
import {placeScene,makeAtlas} from './geography.js';
import {removalPreview,removePlace,savePlace} from './map-changes.js';
import {dayTime} from './agenda.js';
import {residenceType,homeOf,household,householdLabel,suggestedAddress} from './residences.js';
import {siteTypes,siteKeys,siteLimit,offerSite,classifyPlace,describeSite} from './discovery.js';
import {chosenScenery,setScenery} from './scenery-pick.js';
import {galleryAction} from './scenery-ui.js';
import {roomEditor,roomLink} from './room-editor.js';
import {presets,sceneFile,editableMap} from './settings.js';
import {modernWorld,fold} from './regions.js';
import {preferredArt} from './art-direction.js';
import {setupDrawing,drawingOptions} from './illustrate.js';
import {$,esc,icon,choice,panel,btn,ib,field,area,sel,toggle,panelAlert,readFields} from './ui.js';
function includeNames(cfg){
 if(cfg.locations||cfg.atlas)return cfg;
 return {...cfg,locations:Object.fromEntries(placeKeys(cfg).map((k,i)=>[k,presets[cfg.preset].names[i]]))};
}
const tag=kindLabel;
export function environmentPrompt(cfg,key,art=preferredArt()){
 cfg=includeNames(cfg);
 if(!placeKeys(cfg).includes(key))throw Error('Choose a location.');
 const t=townInfo(cfg,townAt(cfg,key))||{},region=t.region||cfg.title,modern=modernWorld(cfg.preset);
 const style=art.mode==='custom'?art.parts.filter((x,i)=>i!==1&&x.trim()).join(' '):art.mode==='classic'?'Clean anime linework, soft pastel rim light, modern cel shading.':
   'Shōjo anime background painting, modern soft cel shading, fine warm linework and airy layers of light. Paint rich environmental details with natural perspective.';
 const where=[cfg.locations[key],tag(cfg,key),region,t.land&&!region.includes(t.land)&&t.land,t.season].filter(Boolean).join(', ');
 const era=modern?'Present-day architecture and local materials.':'Setting-appropriate architecture, materials and transport.';
 const magic=placeKind(cfg,key)==='veil'?'Hints of concealed magic.':cfg.magic?'Keep any magical details consistent with the setting.':'Ordinary surroundings with no magic.';
 const subject=[presets[cfg.preset].title,where,placeScene(cfg,key)].filter(Boolean).join('. ');
 return ['Wide, cinematic establishing shot. Landscape 16:9. Depict the location itself, unoccupied and without characters.',subject,era+' '+magic,style,'Keep the landmark or focal point near the middle for a panoramic crop. No text, labels, borders or watermarks.'].join('\n').slice(0,4000);
}
const note=t=>'<small>'+esc(t)+'</small>';
const button=(act,title,key='',style='secondary')=>btn('sites:'+act,title,key,style);
let view;
export function locationsPanel(cfg,options={},key=''){
 cfg=editableMap(cfg);
 view={cfg,...options};
 if(options.residentId&&cfg.atlas&&cfg.cast[options.residentId])return form({kind:'home',residentId:options.residentId});
 if(key&&options.editRooms&&cfg.atlas){view.key=key;return roomEditor(view,'rooms','',update);}
 if(key)return detail(key);
 list();
}
function list(deleted=''){
 const {cfg,s}=view;
 view.deleting=null;
 const pending=new Map();
 for(const r of s?.log||[])if(r.placeOffer&&!Object.values(cfg.locations).includes(r.placeOffer.name))pending.set(r.placeOffer.name,r.placeOffer);
 view.offers=[...pending.values()].reverse();
 const count=placeKeys(cfg).length;
 panel('Places & scenery',note([cfg.atlas?.region||cfg.title,count+(count===1?' place':' places')].join(' · '))+
   (deleted&&s?choice('undo','Undo deletion',deleted,'back',icon('chev',16),'undoPlace'):'')+
   (deleted&&!s?'<div role="status" class="hint">Deleted '+esc(deleted)+' from this draft.</div>':'')+
   (cfg.atlas?'<div class="pairs">'+button('roll','Generate place','spark')+button('new','Add your own','plus')+'</div>'+
     choice('sites:home','Home or apartment','Choose who lives there.','pin',icon('chev',16))+
     note('Tap a pencil to edit. Open a place to manage rooms, change scenery or delete it.'):'')+
   (pending.size?'<h3>Heard about</h3>'+view.offers.map((x,i)=>choice('sites:heard:'+i,x.name,siteTypes[x.kind],'pin',icon('chev',16))).join(''):'')+
   (count>8?'<label class="findWorld">'+icon('search',18)+'<input id="findPlace" type="search" aria-label="Find a place or resident" placeholder="Find a place or resident"></label><small id="noPlaces" hidden>No places match. Try another name.</small>':'')+
   '<div class="cards mapcards">'+placeKeys(cfg).map(k=>{
     const name=cfg.locations[k],home=householdLabel(cfg,k);
     const info=[s?.place===k?'Here':'',tag(cfg,k),home|| (cfg.placeImages?.[k]?'Saved scenery':'')].filter(Boolean).join(' · ');
     return '<div class="placeTile"><button class="card '+(s?.place===k?'selected':'')+'" data-act="sites:view:'+k+'">'+
       '<img class="land" loading="lazy" alt="" src="'+esc(sceneFile(cfg,k))+'"><strong>'+esc(name)+'</strong>'+note(info)+'</button>'+
       (cfg.atlas?ib('sites:edit:'+k,'edit','Edit '+name,'tileEdit'):'')+'</div>';
   }).join('')+'</div>',
     button('back','Done','check','primary'),'sites:back',true);
 const search=$('#findPlace');
 if(search)search.oninput=()=>{
   const query=fold(search.value);
   let n=0;
   for(const tile of document.querySelectorAll('.placeTile')){
     tile.hidden=!fold(tile.textContent).includes(query);
     if(!tile.hidden)n++;
   }
   $('#noPlaces').hidden=!!n;
 };
}
function detail(k){
 const {cfg,s}=view;
 if(!placeKeys(cfg).includes(k))return list();
 view.key=k;view.deleting=null;
 const name=cfg.locations[k];
 setupDrawing({
   label:name,prompt:()=>environmentPrompt(cfg,k),back:()=>detail(k),
   save:async picture=>{
     const base=chosenScenery(cfg,k)?setScenery(cfg,k,'',''):cfg;
     const next={...base,placeImages:{...cfg.placeImages,[k]:picture.source}};
     await update(next);detail(k);
   }
 });
 const play=s&&!s.trip&&!s.invite&&!s.pendingCheck&&!s.phone?.active;
 const home=householdLabel(cfg,k);
 panel(name,'<img class="scenery" alt="'+esc(name)+'" src="'+esc(sceneFile(cfg,k))+'">'+
   note([tag(cfg,k),chosenScenery(cfg,k)?'Library picture':cfg.placeImages?.[k]?'Saved scenery':'Built-in scenery'].join(' · '))+
   (cfg.atlas?button('gallery','Choose from library','picture'):'')+
   (cfg.atlas?'<div class="pairs managePlace">'+button('edit','Edit place','edit')+button('remove','Delete place','trash','danger')+'</div>'+roomLink(view):'')+
   (home?choice('sites:edit','Residents',home,'group',icon('edit',17)):'')+
   '<p>'+esc(placeScene(cfg,k))+'</p>'+
   (s?.phone?.active?note('Finish the call to travel.'):'')+
   drawingOptions()+
   (!chosenScenery(cfg,k)&&cfg.placeImages?.[k]?button('confirm','Restore built-in scenery','refresh','light'):''),
   (play&&s.place!==k?btn('go:'+k,'Travel here','map','primary'):button('list','All places','map','primary')),'sites:list');
}
async function update(next,change={}){
 const current=view;
 if(current.saving)throw Error('Saving this map…');
 current.saving=true;
 try{
   const saved=await current.save(next,change);
   if(saved?.config)current.s=saved;
   current.cfg=saved?.config||next;
 }finally{current.saving=false;}
}
function confirmRemoval(){
 const {cfg,s,key}=view;
 const effects=removalPreview(cfg,key,s);
 const next=removePlace(cfg,key);
 const draft=$('[data-field=placeLabel]')?{members:checkedResidents(),scroll:$('.pbody').scrollTop}:null;
 if(draft)readFields($('.pbody'),draft);
 view.deleting={next,key,draft};
 const back=draft?'cancelDelete':'view:'+key;
 const line=(title,details)=>'<div><strong>'+esc(title)+'</strong>'+note(details)+'</div>';
 const plans=effects.plans.map(a=>line(a.name+' · '+dayTime(a.time),a.met?'This visit will end.':'This plan will be cancelled.')).join('');
 const choices=Object.fromEntries(placeKeys(next).map(k=>[k,next.locations[k]]));
 panel('Delete place?',
   '<div class="placeRemoval"><img class="land" alt="" src="'+esc(sceneFile(cfg,key))+'"><div><h3>'+esc(cfg.locations[key])+'</h3>'+
   note(tag(cfg,key)+' · '+(s?'This scene only':'World setup'))+'</div></div>'+
   '<p>This removes the place, its rooms and its scenery from this map. Your characters and their memories stay.</p>'+
   (effects.here?sel('continueAt','Where should you continue?',choices,startKey(next)):'')+
   '<div class="placeEffects">'+
   (effects.home.length?line('Home address removed',effects.home.join(', ')+'. You can assign a new address in Places & scenery.'):'')+
   (effects.work.length?line('Usual destination changes',effects.work.join(', ')+'. '+(effects.workTo?'New destination · '+effects.workTo:'Their routine continues off the map.')):'')+
   (effects.visits.length?line('Visits end',effects.visits.join(', ')):'')+plans+
   (effects.tentative.length?line('Proposals cleared',effects.tentative.join(', ')):'')+
   (effects.invite?line('Travel invitation withdrawn','This trip will no longer be offered.'):'')+
   (effects.lead?line('Story lead moves to',next.locations[next.atlas.lead.at]):'')+'</div>'+
   note(s?'You can undo immediately or use Rewind to reopen the earlier map. Other scenes and Studio copies stay as they are.':'This change applies to your setup draft.'),
   button(back,'Cancel')+button('delete','Delete place','trash','danger'),'sites:'+back);
}
function form(site=null,key='',draft=null){
 const {cfg}=view;
 if(!key&&siteKeys(cfg).length>=siteLimit)return panelAlert('This map has 64 additional places already.');
 view.editing=key;
 const type=key?placeKind(cfg,key):site?.kind;
 const mine=playerHome(cfg),isMine=!!key&&key===mine;
 const kinds={...(!key?{auto:'Choose from the name'}:{}),...siteTypes,...(key==='veil'?{veil:'Hidden place'}:{})};
 const original=key?household(cfg,key):site?.residentId?[site.residentId]:[];
 const people=Object.entries(cfg.cast||{}).sort(([id],[other])=>Number(original.includes(other))-Number(original.includes(id)));
 const peoplePicker=people.map(([id,c])=>{
   const address=homeOf(cfg,id);
   const status=address&&address!==key?'Moves from '+cfg.locations[address]:address?'Lives here':c.role;
   return '<label><input type="checkbox" data-resident="'+esc(id)+'" '+(original.includes(id)?'checked':'')+'><span>'+esc(c.name)+'<small>'+esc(status)+'</small></span></label>';
 }).join('');
 const town=key?townAt(cfg,key):draft?.placeTown||site?.town||(view.s?currentTown(view.s):local);
 panel(key?'Edit place':'New place',(!key&&cfg.atlas.towns?
   sel('placeTown','Town or city',Object.fromEntries(townKeys(cfg).map(t=>[t,townName(cfg,t)])),town):note(townInfo(cfg,town).region))+
  sel('placeKind','Kind of place',kinds,type||'auto')+
  field('placeLabel','Place name',site?.name||'','maxlength=64 placeholder="Sunrise Observatory"')+
  '<div id="household" hidden><b>Who lives here?</b>'+
   toggle('livesHere','I live here',isMine,isMine?'Your current home.':mine?'Your current home is '+cfg.locations[mine]+'.':'You have no address on this map.')+
   (people.length?(people.length>6?'<input class="searchbox" type="search" id="residentSearch" placeholder="Find a character" aria-label="Find a character">':'')+
     '<div class="householdList">'+peoplePicker+'</div>':note('No cast yet. Add a character later and set their home under Daily routine.'))+
   '<small id="addressPreview" aria-live="polite"></small></div>'+
  '<small id="householdChange" hidden></small><small id="layoutChange" hidden></small>'+
  area('placeDetail','What does it look like?',site?.description||'','Leave blank for a suggested description.',460)+
  (key?note('Your saved image stays. You can edit rooms and scenery after saving.')+button('remove','Delete place','trash','danger'):button('roll','Suggest another place','refresh','light')),
  button('save',key?'Save place':'Add to map','check','primary'),key?'sites:view:'+key:'sites:list');
 const name=$('[data-field="placeLabel"]'),kind=$('[data-field="placeKind"]');
 const player=$('[data-field="livesHere"]'),detail=$('[data-field="placeDetail"]');
 const builtIn=key&&cfg.answers&&!cfg.atlas.extra?.[key]?makeAtlas(cfg.preset,cfg.answers,cfg.magic).descriptions[key]:'';
 const automatic=key&&(site.description===builtIn||site.description===describeSite(cfg,site.name,type));
 const oldType=type;
 let previous=type,typed=false;
 if(draft){
   name.value=draft.placeLabel;kind.value=draft.placeKind;player.checked=draft.livesHere;
   detail.value=draft.placeDetail;previous=kind.value;typed=true;
   for(const el of document.querySelectorAll('[data-resident]'))el.checked=draft.members.includes(el.dataset.resident);
 }
 detail.oninput=()=>{typed=true;};
 const refresh=()=>{
   const type=selectedKind(kind?.value,name.value,key);
   const housing=residenceType(type),selected=checkedResidents();
   const suggestion=housing?suggestedAddress(cfg,type,player.checked?['player',...selected]:selected):'';
   $('#household').hidden=!housing;
   name.placeholder=suggestion||(housing?type==='home'?'Willow House':'Hillside 302':'Sunrise Observatory');
   $('#addressPreview').textContent=suggestion&&!name.value.trim()?'Saved as '+suggestion+' unless you enter a name.':'';
   $('#addressPreview').hidden=!$('#addressPreview').textContent;
   const removed=key?original.filter(id=>!housing||!selected.includes(id)).map(id=>cfg.cast[id].name):[];
   if(isMine&&(!housing||!player.checked))removed.unshift('You');
   $('#householdChange').hidden=!removed.length;
   $('#householdChange').textContent=removed.length?'No longer living here · '+removed.join(', '):'';
   if(automatic&&type!==previous&&!typed)detail.value=type===oldType?site.description:describeSite(cfg,name.value,type);
   previous=type;
   $('#layoutChange').hidden=!key||type===oldType;
   $('#layoutChange').textContent='Default rooms will update. Custom rooms stay. Visits and plans in missing rooms move to the entrance.';
 };
 if(kind)kind.onchange=refresh;
 name.oninput=refresh;$('#household').onchange=refresh;
 const search=$('#residentSearch');
 if(search)search.oninput=()=>{
   for(const el of document.querySelectorAll('.householdList label'))el.hidden=!el.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
 };
 refresh();
 if(draft)$('.pbody').scrollTop=draft.scroll;
}
const checkedResidents=()=>[...document.querySelectorAll('.householdList input:checked')].map(el=>el.dataset.resident);
const selectedKind=(kind,name,key)=>kind==='auto'?classifyPlace(name):kind||key;
export async function sitesAction(a,k){
 const v=view;if(!v||v.saving)return;
 const {cfg}=v;
 try{
   if(a.startsWith('gallery'))return await galleryAction(v,a,k,update,room=>{
     if(v===view)return room?roomEditor(v,'rooms','',update):detail(v.key);
   });
   if(a.startsWith('room')&&cfg.atlas&&v.key)return roomEditor(v,a,k,update);
   if(a==='back')return v.back();
   if(a==='list')return list();
   if(a==='view')return detail(k);
   if(a==='heard')return form(v.offers[+k]);
   if(a==='new')return form();
   if(a==='home')return form({kind:'home'});
   if(a==='edit'||a==='cancelDelete'){
     if(k)v.key=k;
     const draft=a==='cancelDelete'?v.deleting?.draft:null;v.deleting=null;
     if(!cfg.atlas||!placeKeys(cfg).includes(v.key))return list();
     return form({name:cfg.locations[v.key],description:cfg.atlas.descriptions[v.key]},v.key,draft);
   }
   if(a==='remove')return confirmRemoval();
   if(a==='delete'){
     if(!v.deleting||v.key!==v.deleting.key)return;
     const {next,key}=v.deleting;
     const continueAt=$('[data-field="continueAt"]')?.value;
     await update(next,{key,removed:true,continueAt});
     return list(cfg.locations[key]);
   }
   if(a==='roll'){
     const candidate=offerSite(cfg,(v.n=(v.n??siteKeys(cfg).length-1)+1),v.s?currentTown(v.s):local);
     if(!candidate)return panelAlert('No further suggestions are available.');
     return form(candidate);
   }
   if(a==='confirm')return panel('Restore scenery?',note('Removes the saved image from this place in this scene. Studio copies stay available.'),button('view:'+v.key,'Cancel')+button('reset','Restore','','danger'));
   if(a==='reset'){
     const placeImages={...cfg.placeImages};delete placeImages[v.key];
     await update({...cfg,placeImages});return detail(v.key);
   }
   if(a==='save'){
     const o={};readFields($('.pbody'),o);
     const key=v.editing,kind=selectedKind(o.placeKind,o.placeLabel,key);
     const members=residenceType(kind)?checkedResidents():[];
     const name=o.placeLabel||(residenceType(kind)?suggestedAddress(cfg,kind,o.livesHere?['player',...members]:members):'');
     const result=savePlace(cfg,key,{name,kind,town:o.placeTown,description:o.placeDetail,members,livesHere:residenceType(kind)&&o.livesHere});
     await update(result.cfg,{key:result.key});
     return detail(result.key);
   }
 }catch(e){panelAlert(e.message);}
}
