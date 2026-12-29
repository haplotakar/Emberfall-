// Only public setting details enter the image brief. Never send the player
// card, private world answers, journal, messages or unrevealed character traits.
import {placeKeys,placeScene,placeTitles} from './geography.js';
import {residence,residenceType,homeOf,household,householdLabel,setHousehold,suggestedAddress} from './residences.js';
import {siteTypes,siteKeys,siteLimit,titleOf,offerSite,makeSite,registerSite,classifyPlace,describeSite} from './discovery.js';
import {roomEditor,roomLink} from './room-editor.js';
import {presets,sceneFile} from './settings.js';
import {modernWorld} from './regions.js';
import {preferredArt} from './art-direction.js';
import {setupDrawing,drawingOptions} from './illustrate.js';
import {$,esc,icon,choice,panel,btn,field,area,sel,toast,readFields} from './ui.js';
function includeNames(cfg){
 if(cfg.locations||cfg.atlas)return cfg;
 return {...cfg,locations:Object.fromEntries(placeKeys(cfg).map((k,i)=>[k,presets[cfg.preset].names[i]]))};
}
const tag=(cfg,key)=>placeTitles[key]||titleOf(cfg,key);
export function environmentPrompt(cfg,key,art=preferredArt()){
 cfg=includeNames(cfg);
 if(!placeKeys(cfg).includes(key))throw Error('Choose a location.');
 const t=cfg.atlas||{},region=t.region||cfg.title,modern=modernWorld(cfg.preset);
 const style=art.mode==='custom'?art.parts.filter((x,i)=>i!==1&&x.trim()).join(' '):art.mode==='classic'?'Clean anime linework, soft pastel rim light, modern cel shading.':
   'Shōjo anime background painting, modern soft cel shading, fine warm linework and airy layers of light. Paint rich environmental details with natural perspective.';
 const where=[cfg.locations[key],tag(cfg,key),region,t.land&&!region.includes(t.land)&&t.land,t.season].filter(Boolean).join(', ');
 const era=modern?'Present-day architecture and local materials.':'Setting-appropriate architecture, materials and transport.';
 const magic=key==='veil'?'Hints of concealed magic.':cfg.magic?'Keep any magical details consistent with the setting.':'Ordinary surroundings with no magic.';
 const subject=[presets[cfg.preset].title,where,placeScene(cfg,key)].filter(Boolean).join('. ');
 return ['Wide, cinematic establishing shot. Landscape 16:9. Depict the location itself, unoccupied and without characters.',subject,era+' '+magic,style,'Keep the landmark or focal point near the middle for a panoramic crop. No text, labels, borders or watermarks.'].join('\n').slice(0,4000);
}
const note=t=>'<small>'+esc(t)+'</small>';
const button=(act,title,key='',style='secondary')=>btn('sites:'+act,title,key,style);
let view;
export function locationsPanel(cfg,options={},key=''){
 view={cfg:includeNames(cfg),...options};
 if(options.residentId&&cfg.atlas&&cfg.cast[options.residentId])return form({kind:'home',residentId:options.residentId});
 if(key&&options.editRooms&&cfg.atlas){view.key=key;return roomEditor(view,'rooms','',update);}
 if(key)return detail(key);
 list();
}
function list(){
 const {cfg,s}=view;
 const pending=new Map();
 for(const r of s?.log||[])if(r.placeOffer&&!Object.values(cfg.locations).includes(r.placeOffer.name))pending.set(r.placeOffer.name,r.placeOffer);
 view.offers=[...pending.values()].reverse();
 panel('Places & scenery',note([cfg.atlas?.region||cfg.title,placeKeys(cfg).length+' places'].join(' · '))+
   (cfg.atlas?'<div class="pairs">'+button('roll','Generate place','spark')+button('new','Add your own','plus')+'</div>'+
     choice('sites:home','Home or apartment','Choose who lives there.','pin',icon('chev',16))+
     note('Suggestions are created on this device. You decide what to add and when to draw.'):'')+
   (pending.size?'<h3>Heard about</h3>'+view.offers.map((x,i)=>choice('sites:heard:'+i,x.name,siteTypes[x.kind],'pin',icon('chev',16))).join(''):'')+
   '<div class="cards mapcards">'+placeKeys(cfg).map(k=>'<button class="card '+(s?.place===k?'selected':'')+'" data-act="sites:view:'+k+'">'+
     '<img class="land" loading="lazy" alt="" src="'+esc(sceneFile(cfg,k))+'"><strong>'+esc(cfg.locations[k])+'</strong>'+note((s?.place===k?'Here · ':'')+(residence(cfg,k)?tag(cfg,k)+' · '+householdLabel(cfg,k):cfg.placeImages?.[k]?'Saved scenery':tag(cfg,k)))+'</button>').join('')+'</div>',
     button('back','Done','check','primary'),'sites:back',true);
}
function detail(k){
 const {cfg,s}=view;
 if(!placeKeys(cfg).includes(k))return list();
 view.key=k;
 const name=cfg.locations[k];
 setupDrawing({
   label:name,prompt:()=>environmentPrompt(cfg,k),back:()=>detail(k),
   save:async picture=>{
     const next={...cfg,placeImages:{...cfg.placeImages,[k]:picture.source}};
     await update(next);detail(k);
   }
 });
 const play=s&&!s.trip&&!s.invite&&!s.pendingCheck&&!s.phone?.active;
 const home=householdLabel(cfg,k);
 panel(name,'<img class="scenery" alt="'+esc(name)+'" src="'+esc(sceneFile(cfg,k))+'">'+
   note([tag(cfg,k),cfg.placeImages?.[k]?'Saved scenery':'Built-in scenery'].join(' · '))+
   (cfg.atlas?roomLink(view):'')+
   (home?choice('sites:edit','Residents',home,'group',icon('edit',17)):'')+
   '<p>'+esc(placeScene(cfg,k))+'</p>'+
   (s?.phone?.active?note('Finish the call to travel.'):'')+
   drawingOptions()+
   (cfg.placeImages?.[k]?button('confirm','Restore built-in scenery','refresh','light'):'')+
   (cfg.atlas?button('edit','Edit this place','edit','light'):''),
   (play&&s.place!==k?btn('go:'+k,'Travel here','map','primary'):button('list','All places','map','primary')),'sites:list');
}
async function update(next){
 await view.save(next);view.cfg=next;
}
function form(site=null,key=''){
 const {cfg}=view;
 if(!key&&siteKeys(cfg).length>=siteLimit)return toast('This map has 64 additional places already.');
 view.editing=key;
 const type=key?cfg.atlas.extra?.[key]?.kind:site?.kind;
 const original=key?household(cfg,key):site?.residentId?[site.residentId]:[];
 const people=Object.entries(cfg.cast||{}).sort(([id],[other])=>Number(original.includes(other))-Number(original.includes(id)));
 const peoplePicker=people.map(([id,c])=>{
   const address=homeOf(cfg,id);
   const status=address&&address!==key?'Moves from '+cfg.locations[address]:address?'Lives here':c.role;
   return '<label><input type="checkbox" data-resident="'+esc(id)+'" '+(original.includes(id)?'checked':'')+'><span>'+esc(c.name)+'<small>'+esc(status)+'</small></span></label>';
 }).join('');
 panel(key?'Edit this place':'New place',note(cfg.atlas.region)+
  (!key||type?sel('placeKind','Kind of place',{auto:'Choose from the name',...siteTypes},type||'auto'):'')+
  field('placeLabel','Place name',site?.name||'','maxlength=64 placeholder="Sunrise Observatory"')+
  '<div id="household" hidden><b>Who lives here?</b>'+
   (key==='home'?note('This is your home. Choose anyone who lives with you.'):note('Choose one or more residents, or assign them later. Each person has one home.'))+
   (people.length?(people.length>6?'<input type="search" id="residentSearch" placeholder="Find a character" aria-label="Find a character">':'')+
     '<div class="householdList">'+peoplePicker+'</div>':note('No cast yet. Add a character later and set their home under Daily routine.'))+
   '<small id="addressPreview" aria-live="polite"></small></div>'+
  '<small id="householdChange" hidden></small>'+
  area('placeDetail','What does it look like?',site?.description||'','Leave blank for a suggested description.',460)+
  (key?note('The name and description guide new narration and pictures. Existing images stay unchanged.'):button('roll','Suggest another place','refresh','light')),
  button('save',key?'Save place':'Add to map','check','primary'),key?'sites:view:'+key:'sites:list');
 const name=$('[data-field="placeLabel"]'),kind=$('[data-field="placeKind"]');
 const refresh=()=>{
   const type=selectedKind(kind?.value,name.value,key);
   const housing=residenceType(type),selected=checkedResidents();
   const suggestion=housing?suggestedAddress(cfg,type,selected):'';
   $('#household').hidden=!housing;
   name.placeholder=suggestion||(housing?type==='home'?'Willow House':'Hillside 302':'Sunrise Observatory');
   $('#addressPreview').textContent=suggestion&&!name.value.trim()?'Saved as '+suggestion+' unless you enter a name.':'';
   $('#addressPreview').hidden=!$('#addressPreview').textContent;
   const removed=key?original.filter(id=>!housing||!selected.includes(id)):[];
   $('#householdChange').hidden=!removed.length;
   $('#householdChange').textContent=removed.length?'No longer living here · '+removed.map(id=>cfg.cast[id].name).join(', '):'';
 };
 if(kind)kind.onchange=refresh;
 name.oninput=refresh;$('#household').onchange=refresh;
 const search=$('#residentSearch');
 if(search)search.oninput=()=>{
   for(const el of document.querySelectorAll('.householdList label'))el.hidden=!el.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
 };
 refresh();
}
const checkedResidents=()=>[...document.querySelectorAll('.householdList input:checked')].map(el=>el.dataset.resident);
const selectedKind=(kind,name,key)=>kind==='auto'?classifyPlace(name):kind||key;
export async function sitesAction(a,k){
 const v=view;if(!v)return;
 const {cfg}=v;
 try{
   if(a.startsWith('room')&&cfg.atlas&&v.key)return roomEditor(v,a,k,update);
   if(a==='back')return v.back();
   if(a==='list')return list();
   if(a==='view')return detail(k);
   if(a==='heard')return form(v.offers[+k]);
   if(a==='new')return form();
   if(a==='home')return form({kind:'home'});
   if(a==='edit')return form({name:cfg.locations[v.key],description:cfg.atlas.descriptions[v.key]},v.key);
   if(a==='roll'){
     const candidate=offerSite(cfg,(v.n=(v.n??siteKeys(cfg).length-1)+1));
     if(!candidate)return toast('No further suggestions are available.');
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
     const name=o.placeLabel||suggestedAddress(cfg,kind,members);
     const site=makeSite(cfg,name,kind,o.placeDetail);
     if(site.key&&key!==site.key)throw Error('A place with this name is already on the map.');
     if(!key){
       const added=registerSite(cfg,site);
       await update(members.length?setHousehold(added.cfg,added.key,members):added.cfg);
       return detail(added.key);
     }
     const old=cfg.atlas.extra?.[key]?.kind;
     const defaultText=old&&o.placeDetail===describeSite(cfg,cfg.locations[key],old);
     const desc=old&&(!o.placeDetail||defaultText&&kind!==old)?describeSite(cfg,site.name,kind):o.placeDetail||cfg.atlas.descriptions[key];
     const atlas={...cfg.atlas,names:old?{...cfg.atlas.names,[key]:site.name}:cfg.atlas.names,descriptions:{...cfg.atlas.descriptions,[key]:desc}};
     if(old)atlas.extra={...atlas.extra,[key]:{...atlas.extra[key],kind}};
     const next={...cfg,atlas,locations:{...cfg.locations,[key]:site.name}};
     await update(residenceType(kind)||residenceType(old)?setHousehold(next,key,members):next);
     return detail(key);
   }
 }catch(e){toast(e.message);}
}
