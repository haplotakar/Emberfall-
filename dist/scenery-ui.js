import {scenerySets,sceneryFile,sceneryTitles,sceneryId} from './scenery.js';
import {setScenery,chosenScenery,autoScenery} from './scenery-pick.js';
import {areas} from './rooms.js';
import {sceneFile} from './settings.js';
import {fold} from './regions.js';
import {$,esc,btn,sel,panel,icon} from './ui.js';

const library=Object.keys(sceneryTitles),pageSize=16;
const categories=Object.fromEntries(Object.entries(scenerySets).map(([k,set])=>[k,set.name]));
const action=(key,name,glyph='',type='secondary')=>btn('sites:'+key,name,glyph,type);
const hints={class:'classroom high school',classb:'classroom sunset',roast:'coffee shop',coffee:'coffee shop',jroom:'bedroom school',campus:'high school',college:'college campus',icecream:'gelato',tavern:'inn pub',spring:'onsen',skynest:'dragon',hangar:'robot'};
const terms=Object.fromEntries(Object.entries(scenerySets).flatMap(([slug,group])=>
 Object.entries(group.items).map(([id,title])=>[id,fold([title,id,hints[id],slug,group.name].join(' '))])));
function search({group,query}){
 const words=fold(query).split(' ');
 return (scenerySets[group]?Object.keys(scenerySets[group].items):library).filter(id=>words.every(w=>terms[id].includes(w)));
}
function results(view){
 const state=view.gallery;
 const matches=search(state);
 const total=Math.max(1,Math.ceil(matches.length/pageSize));
 state.page=Math.max(1,Math.min(state.page,total));
 const start=(state.page-1)*pageSize;
 const paging=total===1?'':'<div class="galleryPager">'+
   (state.page>1?action('galleryPrev','Previous','back','light'):'<span></span>')+
   '<span>'+state.page+' / '+total+'</span>'+(state.page<total?action('galleryNext','Next','chev','light'):'<span></span>')+'</div>';
 $('#sceneryCount').textContent=matches.length?matches.length+(matches.length===1?' picture':' pictures'):'No matches. Try another word or collection.';
 $('#sceneryResults').innerHTML=paging+'<div class="galleryTiles">'+matches.slice(start,start+pageSize).map(id=>
   '<button data-act="sites:galleryView:'+id+'" aria-pressed="'+(id===state.current)+'">'+
    '<img loading="lazy" src="'+sceneryFile(id)+'" alt=""><span>'+(id===state.current?icon('check',15):'')+esc(sceneryTitles[id])+'</span></button>').join('')+'</div>'+paging;
}
function browse(view){
 const g=view.gallery;
 const reset=g.current?action('galleryRestore',!g.room&&view.cfg.placeImages?.[view.key]?'Use saved picture':'Use automatic scenery','refresh','light'):'';
 panel('Scenery library','<div class="sceneryNow"><img alt="" src="'+esc(sceneFile(view.cfg,view.key,g.room,g.name))+'">'+
   '<span><b>'+esc(g.name)+'</b><small>'+esc(sceneryTitles[g.current]||(view.cfg.placeImages?.[view.key]?'Saved picture':'Automatic scenery'))+'</small></span></div>'+
   sel('galleryGroup','Collection',{all:'All collections',...categories},g.group)+
   '<input id="scenerySearch" class="searchbox" type="search" aria-label="Search scenery" placeholder="Try café, bedroom or guild" maxlength="80" value="'+esc(g.query)+'">'+
   '<small id="sceneryCount" role="status"></small><div id="sceneryResults"></div>',reset,g.back);
 const search=$('#scenerySearch'),group=$('[data-field=galleryGroup]');
 search.oninput=()=>{g.query=search.value;g.page=1;results(view);};
 group.onchange=()=>{g.group=group.value;g.page=1;results(view);};
 results(view);
 $('.pbody').scrollTop=g.scroll;
}
function preview(view,id){
 const {gallery:g,cfg,key}=view;
 if(id&&!sceneryId(id))return;
 g.scroll=$('.pbody').scrollTop;
 g.pending=id;
 const cleared=setScenery(cfg,key,g.room,'');
 const image=id?sceneryFile(id):sceneFile(cleared,key,g.room,g.name);
 const saved=!g.room&&cfg.placeImages?.[key];
 panel(id?sceneryTitles[id]:saved?'Restore saved picture':'Automatic scenery',
   '<img class="scenery" alt="" src="'+esc(image)+'"><h3>'+esc(g.name)+'</h3>'+
   '<p>'+(g.room?id?'Only this room changes.':'Use the picture for this place or match the room automatically.':
      'Rooms with their own pictures keep them.')+'</p>'+
   (saved&&id?'<small>Your generated picture stays saved. Restore it here at any time.</small>':''),
   action('galleryReturn','Back')+action('gallerySave',id?'Use picture':'Restore','check','primary'),'sites:galleryReturn');
}
export async function galleryAction(view,action,id,save,done){
 const {cfg,key}=view;
 if(!cfg.atlas||!cfg.locations?.[key])return;
 if(action==='gallery'){
   const room=id||'',name=room?areas({config:cfg,rooms:view.s?.rooms,place:key}).find(([k])=>k===room)?.[1]:cfg.locations[key];
   if(!name)throw Error('Choose a room at this place.');
   const selected=chosenScenery(cfg,key,room);
   const current=selected||(!cfg.placeImages?.[key]&&!chosenScenery(cfg,key)&&autoScenery(cfg,key,room,name));
   const group=Object.keys(scenerySets).find(k=>Object.hasOwn(scenerySets[k].items,current));
   view.gallery={room,name,current:selected,group:'all',page:Math.max(1,Object.keys(scenerySets).indexOf(group)+1),
     query:'',scroll:0,back:room?'sites:rooms':'sites:view:'+key};
   return browse(view);
 }
 const g=view.gallery;
 if(!g)return;
 if(action==='galleryReturn')return browse(view);
 if(action==='galleryView'||action==='galleryRestore')return preview(view,action==='galleryView'?id:'');
 if(action==='gallerySave'&&g.pending!==undefined){
   await save(setScenery(cfg,key,g.room,g.pending));
   if(view.gallery!==g)return;
   delete view.gallery;
   return done(g.room);
 }
 if(action==='galleryNext'||action==='galleryPrev'){
   g.page+=action==='galleryNext'?1:-1;
   results(view);
   $('.pbody').scrollTop=0;
 }
}
