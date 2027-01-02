import {$,esc,btn,ib,choice,icon,panel} from './ui.js';
import {day,clock} from './world.js';
import {presets,sceneFile} from './settings.js';
import {native} from './provider.js';

// Group on the stable world ID. Two players may have used the same title.
export function groupWorlds(entries){
 const worlds=new Map();
 for(const e of entries){
   const id=e.world||e.id;
   if(!worlds.has(id))worlds.set(id,[]);
   worlds.get(id).push(e);
 }
 return [...worlds.values()];
}
const hero='<div class="welcomeArt">'+ib('settings','settings','Settings','homeSettings')+'<div><img src="./mark.svg" alt=""><h1>Emberfall</h1><p>Your world, one scene at a time.</p></div></div>';
const when=e=>'Day '+day(e.time)+' · '+clock(e.time);
function task(e){
 if(e.pendingCheck)return 'Roll waiting';
 if(!e.pending)return '';
 const result=native()?.readReply?.(e.pending);
 if(result==='pending')return 'Writing reply';
 if(result&&result!=='lost'){
   try{if(JSON.parse(result).text)return 'Reply ready';}catch{}
 }
 return 'Review turn';
}
function coverArt(e){
 return /^\.\/art\/[a-z0-9-]+\.webp$/i.test(e.art)?e.art:sceneFile({preset:e.preset},['tavern','market','docks'].includes(e.place)?e.place:'tavern');
}
function card(saves){
 const e=saves[0],cover=coverArt(e);
 const stamp=task(e);
 const tag=e.guided?'Teen cast · Offline':stamp||presets[e.preset]?.title||'';
 const title=e.title||'Untitled world';
 const meta=[e.player,when(e)].filter(Boolean).join(' · ');
 const count=e.guided?'':' · '+saves.length+(saves.length===1?' scene':' scenes');
 return '<article class="worldRow">'+
   '<button class="enterWorld" data-act="'+(e.guided?'teenStory:':'saves:')+esc(e.id)+'" type="button">'+
    '<img src="'+esc(cover)+'" alt="" loading="lazy"><span class="worldCopy">'+
    '<span class="worldTag'+(stamp?' waiting':'')+'">'+esc(tag+count)+'</span><strong>'+esc(title)+'</strong>'+
    '<span class="worldScene">'+esc(e.scene)+'</span><small>'+esc(meta)+'</small></span>'+icon('chev',18)+'</button></article>';
}
export function paintHome(entries,draft,error=false,young){
 const groups=groupWorlds(entries);
 if(young?.records.length){
   for(const story of young.records)groups.push([story]);
   groups.sort((a,b)=>b[0].updated-a[0].updated);
 }
 const create=draft?'replaceDraft':'create';
 const empty=!groups.length;
 const draftRow=draft?'<div class="linepair draftLine">'+choice('resumeSetup','Continue creating',draft.cfg.title||presets[draft.cfg.preset]?.title||'Draft','edit',icon('chev',16))+ib('discardDraft','close','Discard setup draft')+'</div>':'';
 const search=groups.length>=6?'<label class="findWorld">'+icon('search',18)+'<input type="search" placeholder="Find a world or character" aria-label="Find a world or character" maxlength="80"></label>':'';
 const fallback=error?'<div class="emptyLibrary"><p>Couldn’t read your saved worlds.</p>'+btn('retryHome','Try again','refresh','secondary')+'</div>':
   '<div class="emptyLibrary">'+icon('compass',38)+'<strong>No saved worlds yet</strong><small>Create your first world or import a save.</small></div>';
 const root=$('#welcome');
 root.innerHTML=hero+'<div class="welcomeBody">'+
    '<div class="worldHeading"><h2>Select world</h2>'+(empty?'':btn(create,'New world','plus','primary'))+'</div>'+
    draftRow+(young?.draft?choice('teenDraft','Continue creating',young.draft,'bookmark',icon('chev',16)):'')+
    (young?.error?choice('retryHome','Couldn’t read teen stories','Tap to try again. Other worlds are available.','refresh'):'')+search+(empty?fallback:('<div class="shelf">'+groups.map(card).join('')+'</div><small id="noWorlds" hidden>No worlds match your search.</small>'))+
    (empty&&!error?btn(create,'New world','plus','primary'):'')+
    (!entries.length?'':btn('scanStories','Scan relationships','heart','secondary'))+btn('import','Import a save','bag',empty?'secondary':'light')+'</div>';
 if(search){
   const rows=[...root.querySelectorAll('.worldRow')];
   const words=groups.map(group=>group.map(e=>[e.title,e.player,e.scene,presets[e.preset]?.title].join(' ')).join(' ').toLowerCase());
   $('.findWorld input').oninput=ev=>{
     const q=ev.target.value.trim().toLowerCase();
     rows.forEach((row,i)=>row.hidden=!words[i].includes(q));
     $('#noWorlds').hidden=rows.some(row=>!row.hidden);
   };
 }
 document.body.classList.add('intro');
 root.scrollTop=0;
}
export function sceneList(entries,id,current=null){
 const group=groupWorlds(entries).find(g=>g.some(e=>e.id===id));
 if(!group)return;
 const from=group.find(e=>e.id===current)||group.find(e=>e.id===id)||group[0];
 const heading='<div class="worldBanner"><img src="'+esc(coverArt(from))+'" alt=""><div>'+
    '<b>'+esc(from.title)+'</b><small>'+esc([presets[from.preset]?.title,from.player].filter(Boolean).join(' · '))+'</small></div></div>';
 const scenes=group.map((e,i)=>{
   const active=current===e.id;
   const info=[when(e),e.location].filter(Boolean).join(' · ');
   const status=[active?'Playing':!i?'Last played':'',task(e)].filter(Boolean).join(' · ');
   return '<div class="linepair chapter">'+
    '<button type="button" class="row sceneChoice '+(active?'selected':'')+'" data-act="'+esc(active?'close':'load:'+e.id)+'">'+
    '<img src="'+esc(coverArt(e))+'" alt="" loading="lazy"><span>'+
    (status?'<span class="worldTag">'+esc(status)+'</span>':'')+
    '<b>'+esc(e.scene)+'</b><small>'+esc(info)+'</small></span>'+icon(active?'check':'chev',17)+'</button>'+
    (active?'':ib('remove:'+e.id,'trash','Delete saved scene '+e.scene))+'</div>';
 }).join('');
 panel('Select scene',heading+choice('editWorld:'+from.id,'Edit world','Add or edit default characters.','edit',icon('chev',17),'editWorld')+scenes,
    btn(current?'home':'close','Exit world','back','secondary')+btn('startScene:'+from.id,'New scene','plus','primary'),
    current?'worlds':'');
}
export function startSceneMenu(entry){
  const locked=task(entry);
  panel('New scene','<h3>'+esc(entry.title)+'</h3>'+
    (locked?choice('load:'+entry.id,'Finish the current turn',locked+' · '+entry.scene,'chat',icon('chev',17)):
      choice('scene:'+entry.id,'Continue from '+entry.scene,'Keep your progress. Add any new default characters.','journal',icon('chev',17)))+
    choice('fresh:'+entry.id,'Start a fresh timeline','Use the world’s rules and default characters. Reset events and memories.','refresh',icon('chev',17))+
    '<small>The current scene stays saved. You can return to it at any time.</small>','','saves:'+entry.id);

}
