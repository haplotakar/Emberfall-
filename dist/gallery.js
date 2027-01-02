import {$,esc,btn,icon,opts,panel} from './ui.js';
import {catalog,findFaces,forWorld,collections,favoriteKeys} from './face-catalog.js';
import {avatarFile,presets,classicFaces} from './settings.js';

const all=catalog(classicFaces,presets);
const byKey=new Map(all.map(p=>[p.key,p]));
const storageKey='emberfall.favoriteFaces';
const pageSize=16;
const go=(a,text,key='',cls='secondary')=>btn('mk:'+a,text,key,cls);
const selectField=(id,label,choices,current)=>'<select aria-label="'+label+'" data-filter="'+id+'">'+opts(choices,current)+'</select>';
const label=p=>[p.name,p.detail].join(' · ');
const replaceWarning=c=>c.portrait?.startsWith('data:')||c.illustration;

// Filters and previews stay in the current editor only. Favorites contain
// built-in keys, never character data, file paths or generated pictures.
export function portraitGallery(preset){
 const ordered=forWorld(all,preset);
 let favorites=[];
 try{favorites=favoriteKeys(all,localStorage.getItem(storageKey));}catch{}
 const filter={set:'all',gender:'',text:'',favorites};
 let start=0,scroll=0,preview='';
 function controls(){
   return '<section class="galleryPanel" aria-label="Offline portrait library">'+
     '<div class="gallerySearch">'+icon('search',19)+
       '<input type="search" aria-label="Search portraits" placeholder="Try blue eyes, elf or glasses" maxlength="65" autocomplete="off" value="'+esc(filter.text)+'"></div>'+
     '<div class="faceFilters">'+selectField('set','Collection',collections,filter.set)+
       selectField('gender','Gender',{'':'Everyone',Female:'Female',Male:'Male'},filter.gender)+'</div>'+
     '<div class="faceResults"></div></section>';
 }
 function list(c){
   const found=findFaces(filter.set==='all'?ordered:all,filter);
   if(start>=found.length)start=0;
   const rows=found.slice(start,start+pageSize),last=start+rows.length;
   const item=p=>{
     const isCurrent=c.portrait===p.key,loved=favorites.includes(p.key);
     return '<button type="button" data-act="mk:pick:'+p.key+'" class="portraitTile" aria-label="'+
       esc((loved?'Favorite · ':'')+label(p))+'" aria-pressed="'+isCurrent+'">'+
       '<img src="'+avatarFile(p.key)+'" alt="" width="100" height="100">'+
       (isCurrent?'<i>'+icon('check',15)+'</i>':loved?'<i>'+icon('heart',14)+'</i>':'')+'</button>';
   };
   const page=(next,dir,title)=>'<button type="button" aria-label="'+title+'" data-page="'+next+
     '" class="facePage"'+(next<0||next>=found.length?' disabled':'')+'>'+icon(dir,19)+'</button>';
   const pager=found.length>pageSize?page(start-pageSize,'back','Previous portraits')+page(start+pageSize,'chev','Next portraits'):'';
   const note=found.length?start+1+'–'+last+' of '+found.length:'No matches';
   const clear=filter.gender||filter.text||filter.set!=='all'?'<button type="button" data-filter="clear" class="faceClear">Clear</button>':'';
   return '<div class="faceCounts"><small role="status">'+esc(note)+'</small>'+clear+pager+'</div>'+
    (rows.length?'<div class="portraitGrid">'+rows.map(item).join('')+'</div>':
       '<p class="hint">'+esc(filter.set==='saved'&&!favorites.length?'Tap a portrait and choose Favorite to keep it here.':'Try another word or clear your filters.')+'</p>');
 }
 function bind(c){
   preview='';
   const root=$('.galleryPanel'),results=root.querySelector('.faceResults');
   const refresh=()=>{start=0;results.innerHTML=list(c);};
   const search=root.querySelector('input');
   search.oninput=()=>{filter.text=search.value;refresh();};
   root.onchange=e=>{
     const f=e.target.dataset.filter;
     if(f==='set'||f==='gender'){filter[f]=e.target.value;refresh();}
   };
   root.onclick=e=>{
     const control=e.target.closest('button');
     if(!control||control.disabled)return;
     if(control.hasAttribute('data-page')){
       start=Number(control.dataset.page);
       results.innerHTML=list(c);
       results.querySelector('.faceCounts').scrollIntoView({block:'nearest'});
     }
     if(control.dataset.filter==='clear'){
       search.value=filter.text='';
       root.querySelector('[data-filter=set]').value=filter.set='all';
       root.querySelector('[data-filter=gender]').value=filter.gender='';
       refresh();
     }
   };
   results.innerHTML=list(c);
   $('.pbody').scrollTop=scroll;
 }
 function show(c,key,notice=''){
   const item=byKey.get(key);
   if(!item)return;
   if(!preview)scroll=$('.pbody').scrollTop;
   preview=key;
   const loved=favorites.includes(key),current=c.portrait===key;
   const warning=!current&&replaceWarning(c);
   const message=warning?'<p class="hint">Saving this choice will replace your custom portrait and its full illustration. Outfit pictures stay as they are.</p>':'';
   panel('Portrait preview','<article class="galleryPreview">'+
     '<img alt="'+esc(item.detail)+'" src="'+avatarFile(key)+'">'+
     '<small>'+esc(collections[item.set])+'</small><h3>'+esc(item.name)+'</h3><p>'+esc(item.detail)+'</p>'+
     '<button type="button" data-act="mk:favorite:'+key+'" class="favorite" aria-pressed="'+loved+'">'+
       icon('heart',18)+(loved?'Favorited':'Favorite')+'</button>'+
     (notice?'<p role="status">'+esc(notice)+'</p>':'')+message+'</article>',
     (current?'':go('portraits','Back'))+
     go('useFace:'+key,current?'Done':warning?'Replace portrait':'Use portrait','check','primary'),'mk:portraits');
 }
 function favorite(c,key){
   if(!byKey.has(key)||preview!==key)return;
   const index=favorites.indexOf(key);
   if(index<0)favorites.push(key);else favorites.splice(index,1);
   let notice='';
   try{localStorage.setItem(storageKey,JSON.stringify(favorites));}
   catch{notice='Favorites are only available while this editor is open.';}
   show(c,key,notice);
 }
 function select(c,key){
   if(!byKey.has(key)||preview!==key)return false;
   if(c.portrait!==key){c.portrait=key;delete c.illustration;}
   scroll=0;return true;
 }
 return {controls,bind,select,favorite,show,contains:key=>byKey.has(key)};
}
