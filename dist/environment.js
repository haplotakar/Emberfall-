// Only public setting details enter the image brief. Never send the player
// card, private world answers, journal, messages or unrevealed character traits.
import {placeKeys,placeScene,placeTitles} from './geography.js';
import {siteTypes,siteKeys,siteLimit,titleOf,offerSite,makeSite,registerSite} from './discovery.js';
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
export function environmentPrompt(cfg,key,local=false,art=preferredArt()){
 cfg=includeNames(cfg);
 if(!placeKeys(cfg).includes(key))throw Error('Choose a location.');
 const t=cfg.atlas||{},region=t.region||cfg.title,modern=modernWorld(cfg.preset);
 const style=art.mode==='custom'?art.parts.filter((x,i)=>i!==1&&x.trim()).join(' '):art.mode==='classic'?'Clean anime linework, soft pastel rim light, modern cel shading.':
   'Shōjo anime background painting, modern soft cel shading, fine warm linework and airy layers of light. Paint rich environmental details with natural perspective.';
 const where=[cfg.locations[key],tag(cfg,key),region,t.land&&!region.includes(t.land)&&t.land,t.season].filter(Boolean).join(', ');
 const era=modern?'Present-day architecture and local materials.':'Setting-appropriate architecture, materials and transport.';
 const magic=key==='veil'?'Hints of concealed magic.':cfg.magic?'Keep any magical details consistent with the setting.':'Ordinary surroundings with no magic.';
 const subject=[presets[cfg.preset].title,where,placeScene(cfg,key)].filter(Boolean).join('. ');
 return local?['scenery, landscape, no humans, wide angle, detailed environment, anime background art',subject,era,magic,style].join(', ').slice(0,1200):
  ['Wide, cinematic establishing shot. Landscape 16:9. Depict the location itself, unoccupied and without characters.',subject,era+' '+magic,style,'Keep the landmark or focal point near the middle for a panoramic crop. No text, labels, borders or watermarks.'].join('\n').slice(0,4000);
}
const note=t=>'<small>'+esc(t)+'</small>';
const button=(act,title,key='',style='secondary')=>btn('sites:'+act,title,key,style);
let view;
export function locationsPanel(cfg,options={},key=''){
 view={cfg:includeNames(cfg),...options};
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
     note('Suggestions are created on this device. You decide what to add and when to draw.'):'')+
   (pending.size?'<h3>Heard about</h3>'+view.offers.map((x,i)=>choice('sites:heard:'+i,x.name,siteTypes[x.kind],'pin',icon('chev',16))).join(''):'')+
   '<div class="cards mapcards">'+placeKeys(cfg).map(k=>'<button class="card '+(s?.place===k?'selected':'')+'" data-act="sites:view:'+k+'">'+
     '<img class="land" loading="lazy" alt="" src="'+esc(sceneFile(cfg,k))+'"><strong>'+esc(cfg.locations[k])+'</strong>'+note((s?.place===k?'Here · ':'')+(cfg.placeImages?.[k]?'Saved scenery':tag(cfg,k)))+'</button>').join('')+'</div>',
     button('back','Done','check','primary'),'sites:back',true);
}
function detail(k){
 const {cfg,s}=view;
 if(!placeKeys(cfg).includes(k))return list();
 view.key=k;
 const name=cfg.locations[k];
 setupDrawing({
   label:name,prompt:local=>environmentPrompt(cfg,k,local),back:()=>detail(k),
   save:async picture=>{
     const next={...cfg,placeImages:{...cfg.placeImages,[k]:picture.source}};
     await update(next);detail(k);
   }
 });
 const play=s&&!s.trip&&!s.invite&&!s.pendingCheck;
 panel(name,'<img class="scenery" alt="'+esc(name)+'" src="'+esc(sceneFile(cfg,k))+'">'+
   note([tag(cfg,k),cfg.placeImages?.[k]?'Saved scenery':'Built-in scenery'].join(' · '))+
   '<p>'+esc(placeScene(cfg,k))+'</p>'+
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
 panel(key?'Edit this place':'New place',note(cfg.atlas.region)+
  field('placeLabel','Place name',site?.name||'','maxlength=64 placeholder="Sunrise Observatory"')+
  (!key||type?sel('placeKind','Kind of place',{auto:'Choose from the name',...siteTypes},type||'auto'):'')+
  area('placeDetail','What does it look like?',site?.description||'','Leave blank for a suggested description.',460)+
  (key?note('The name and description guide new narration and pictures. Existing images stay unchanged.'):button('roll','Suggest another place','refresh','light')),
  button('save',key?'Save place':'Add to map','check','primary'),key?'sites:view:'+key:'sites:list');
}
export async function sitesAction(a,k){
 const v=view;if(!v)return;
 const {cfg}=v;
 try{
   if(a==='back')return v.back();
   if(a==='list')return list();
   if(a==='view')return detail(k);
   if(a==='heard')return form(v.offers[+k]);
   if(a==='new')return form();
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
     const {placeLabel:name,placeDetail:desc,placeKind:kind}=o;
     const site=makeSite(cfg,name,kind,desc),key=v.editing;
     if(site.key&&key!==site.key)throw Error('A place with this name is already on the map.');
     if(!key){
       const added=registerSite(cfg,site);await update(added.cfg);return detail(added.key);
     }
     const atlas={...cfg.atlas,descriptions:{...cfg.atlas.descriptions,[key]:desc||site.description||cfg.atlas.descriptions[key]}};
     if(atlas.extra?.[key])atlas.extra={...atlas.extra,[key]:{...atlas.extra[key],kind:siteTypes[kind]?kind:site.kind||atlas.extra[key].kind}};
     const locations={...cfg.locations,[key]:site.name};
     await update({...cfg,atlas,locations});return detail(key);
   }
 }catch(e){toast(e.message);}
}
