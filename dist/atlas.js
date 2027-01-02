import {icon,esc,opts} from './ui.js';
import {streetArt,routePath,width,height,unit} from './atlas-art.js';

// Points at the same address keep their individual map keys. On a small
// overview, group nearby pins until their touch targets fit side by side.
export function visiblePins(pins,here,selected,scale){
 const priority=p=>p.key===selected?0:p.key===here?1:2;
 const groups=[];
 for(const pin of [...pins].sort((a,b)=>priority(a)-priority(b))){
   const hit=groups.find(g=>Math.max(Math.abs(g.x-pin.x),Math.abs(g.y-pin.y))*scale*unit<44);
   if(hit)hit.keys.push(pin.key);
   else groups.push({...pin,keys:[pin.key]});
 }
 return groups;
}
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
export function camera(pins,w,h){
 if(!pins.length)return {x:width/(unit*2),y:height/(unit*2),scale:.25};
 const xs=pins.map(p=>p.x),ys=pins.map(p=>p.y);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const size=Math.min((w-68)/(Math.max(1,right-left)*unit),(h-96)/(Math.max(1,bottom-top)*unit));
 return {x:(left+right)/2,y:(top+bottom)/2,scale:limit(size,.12,.87)};
}
const ctrl=(action,title,shape)=>'<button type="button" data-map="'+action+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+shape+'</button>';
const select=(id,label,entries,value)=>'<label><span>'+esc(label)+'</span><select aria-label="'+esc(label)+'" data-field-map="'+id+'">'+opts(entries,value)+'</select></label>';
const labels=pins=>Object.fromEntries(pins.map(p=>[p.key,p.name]));
const snap=icon('compass',21);
const frame='<div class="atlasFrame"><div class="viewport" tabindex="0" aria-label="Drag to move around the map">'+
  '<div class="paper"><div class="drawing"></div><svg class="linework" aria-hidden="true" viewBox="0 0 '+width+' '+height+'"></svg><div class="pins"></div></div></div>'+
  '<div class="atlasZoom"><span class="north" aria-hidden="true"><i></i>N</span><span class="youKey">You</span>'+
    ctrl('in','Zoom in',icon('plus'))+ctrl('out','Zoom out','−')+ctrl('fit','Show all places',icon('map'))+ctrl('here','Center on me',snap)+
  '</div></div>';
export const atlasSlot='<section class="atlas" aria-label="Local map"></section>';
const point=(a,pad,scale)=>pad+a*unit*scale;
const pct=(v,w)=>(v*100/w).toFixed(4)+'%';
const coords=(x,y)=>'left:'+pct(x*unit,width)+';top:'+pct(y*unit,height);
const short=s=>s.length>18?s.slice(0,17).trim()+'…':s;
const under=(a,b)=>a.x===b.x&&a.y===b.y;
export function mountAtlas(root,{pages,here,preview,starting}){
 let index=pages.findIndex(m=>m.pins.some(p=>p.key===(starting||here)));
 if(index<0)index=0;
 let model=pages[index];
 let selected=starting||here,zoom=0,left=0,top=0,area;
 const by=selector=>root.querySelector(selector);
 const find=key=>model.pins.find(p=>p.key===key);
 const atHome=()=>pages.findIndex(m=>m.pins.some(p=>p.key===here));
 const setSelected=key=>{
   selected=key;
   const place=by('[data-field-map="place"]');if(place)place.value=key;
 };
 function pan(x,y){
   area.scrollLeft=point(x,left,zoom)-area.clientWidth/2;
   area.scrollTop=point(y,top,zoom)-area.clientHeight/2;
 }
 function markers(){
   const pins=visiblePins(model.pins,here,selected,zoom);
   const from=find(here),to=find(selected);
   const d=routePath(from,to,model.theme);
   const route=by('.linework');
   route.innerHTML=d?'<path class="atlasHalo" d="'+d+'"/><path class="atlasRoute" d="'+d+'"/>':'';
   const occupied=pins.map(p=>[p.x*unit*zoom,p.y*unit*zoom,16,18]);
   by('.pins').innerHTML=pins.map((g,i)=>{
     const current=g.key===here,active=g.key===selected;
     const size=g.keys.length,kind=g.kind;
     const list=size>1?g.keys.map(k=>find(k).name).join(' · '):g.name;
     const name=short(g.name);
     const w=limit(name.length*3.55+8,26,58);
     const x=g.x*unit*zoom,y=g.y*unit*zoom;
     const sx=x+left-area.scrollLeft;
     const shift=sx>=0&&sx<=area.clientWidth?limit(sx,w+6,area.clientWidth-w-6)-sx:0;
     const dy=[29,-29,44].find(delta=>!occupied.some(([a,b,c,e],j)=>i!==j&&Math.abs(a-x-shift)<c+w+2&&Math.abs(y+delta-b)<e+11));
     const label=dy?'<span class="atlasLabel" style="left:'+(22+shift)+'px;top:'+(22+dy)+'px;max-width:'+w*2+'px">'+esc(name)+'</span>':'';
     if(label)occupied.push([x+shift,y+dy,w,10]);
     const glyph={home:'home',apartment:'home',market:'bag',tavern:'cup',work:'journal',park:'flower',docks:'compass',veil:'spark',gym:'do',landmark:'pin'}[kind]||'pin';
     return '<button type="button" data-map="pick" data-key="'+esc(g.key)+'" data-keys="'+esc(g.keys.join(' '))+'" class="mapPin'+
       (current?' isHere':'')+(active?' picked':'')+'" aria-label="'+esc((current?'Here · ':'')+list)+'" aria-pressed="'+active+'" style="'+coords(g.x,g.y)+'">'+
       '<i>'+icon(current?'user':glyph,17)+'</i>'+(size>1?'<b>'+size+'</b>':'')+label+'</button>';
   }).join('');
   by('[data-map="in"]').disabled=zoom>=1.5;
   by('[data-map="out"]').disabled=zoom<=.12;
   const group=pins.find(p=>p.keys.includes(selected)),locals=by('.shared');
   if(group&&group.keys.length>1){
     const close=model.pins.filter(p=>group.keys.includes(p.key));
     locals.innerHTML='<small>'+esc(close.every(pin=>under(pin,group))?'At this address':'Nearby · Zoom in for individual pins')+
       '</small><div>'+close.map(p=>'<button type="button" data-map="one" data-key="'+esc(p.key)+'" aria-pressed="'+(selected===p.key)+'">'+esc((p.key===here?'You · ':'')+p.name)+'</button>').join('')+'</div>';
     const strip=locals.lastElementChild,chosen=strip.querySelector('[aria-pressed="true"]');
     if(chosen)strip.scrollLeft=chosen.offsetLeft-strip.offsetLeft-(strip.clientWidth-chosen.offsetWidth)/2;
   }else locals.innerHTML='';
 }
 function paint(scale,x,y){
   zoom=limit(scale,.12,1.5);
   // Only expose enough border to show an edge pin, even when zoomed out.
   left=Math.ceil(Math.max(0,34-unit*zoom,(area.clientWidth-width*zoom)/2));
   top=Math.ceil(Math.max(0,48-unit*zoom,(area.clientHeight-height*zoom)/2));
   const paper=by('.paper');
   paper.style.width=width*zoom+'px';paper.style.height=height*zoom+'px';
   paper.style.margin=top+'px '+left+'px';
   pan(x,y);markers();
 }
 function fit(){
   const {x,y,scale}=camera(model.pins,area.clientWidth,area.clientHeight);
   paint(scale,x,y);
 }
 function aim(key,center=false){
   const p=find(key);
   if(!p)return;
   setSelected(key);
   const x=point(p.x,left,zoom)-area.scrollLeft,y=point(p.y,top,zoom)-area.scrollTop;
   if(center||x<30||x>area.clientWidth-30||y<44||y>area.clientHeight-44)pan(p.x,p.y);
   markers();
   const slot=by('.atlasPreview');
   slot.innerHTML=preview(p,model,find(here));
   const parent=root.closest('.pbody,main');
   if(parent)parent.scrollTop=0;
 }
 function show(next,key){
   model=pages[next];index=next;
   const chosen=find(key)||model.pins[0];
   const towns=Object.fromEntries(pages.map((p,i)=>[i,p.name]));
   const items=labels([...model.pins].sort((a,b)=>a.name.localeCompare(b.name)));
   root.innerHTML='<div class="atlasFields">'+(pages.length>1?select('town','Town or city',towns,index):
       '<strong>'+esc(model.name)+'</strong>')+select('place','Choose a place',items,chosen.key)+'</div>'+
     frame+'<div class="shared"></div><div class="atlasPreview" aria-live="polite"></div>'+
     '<small class="mapHint">Drag to explore. Tap a pin to preview a trip. The map is fictional.</small>';
   area=by('.viewport');
   if(!find(here))by('.youKey').style.visibility='hidden';
   by('.drawing').innerHTML=streetArt(model);
   setSelected(chosen.key);fit();
   by('.atlasPreview').innerHTML=preview(chosen,model,find(here));
 }
 function bindChange(e){
   const role=e.target.dataset.fieldMap;
   if(role==='town')show(Number(e.target.value),here);
   if(role==='place')aim(e.target.value);
 }
 function bindClick(e){
   const el=e.target.closest('[data-map]');
   if(!el||el.disabled)return;
   e.preventDefault();e.stopPropagation();
   const key=el.dataset.key;
   switch(el.dataset.map){
     case 'pick':{
       const group=new Set(el.dataset.keys.split(' '));
       const keys=model.pins.filter(p=>group.has(p.key)).map(p=>p.key);
       if(keys.length>1&&keys.includes(selected))aim(keys[(keys.indexOf(selected)+1)%keys.length]);
       else aim(key);
       break;
     }
     case 'one':aim(key);break;
     case 'fit':fit();break;
     case 'here':{
       const i=atHome();
       if(i<0)break;
       if(i!==index)show(i,here);
       aim(here,true);break;
     }
     default:{
       const delta=el.dataset.map==='in'?1.45:1/1.45;
       const x=(area.scrollLeft+area.clientWidth/2-left)/(unit*zoom);
       const y=(area.scrollTop+area.clientHeight/2-top)/(unit*zoom);
       paint(zoom*delta,x,y);
     }
   }
 }
 root.addEventListener('click',bindClick);
 root.addEventListener('change',bindChange);
 show(index,selected);
 // Refit after an orientation change. No global listeners survive the sheet.
 let w=root.clientWidth;
 const resize=new ResizeObserver(()=>{
   if(!root.isConnected){resize.disconnect();return;}
   if(w!==root.clientWidth){w=root.clientWidth;fit();}
 });
 resize.observe(root);
}
