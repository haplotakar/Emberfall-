import {labelFor,knownToPlayer,playerStage} from './connections.js';
import {createFromNames} from './mentioned-cast.js';
import {$,esc,btn,icon,choice,panel,toggle} from './ui.js';
import {cast,ids,present,spots,bond} from './world.js';
import {dressed} from './wardrobe.js';
import {portrait} from './screen.js';
import {reviewMessages} from './continuity.js';
import {backendName} from './conversation.js';
import {routeReasons,isSecond} from './dialogue-routing.js';

// A director can edit an absent character without summoning them into the scene.
export function mentionedAs(s,id){
 const x=s.people[id].mentioned;
 if(!x)return '';
 if(x.title){
    const whose=x.anchor==='player'?'Your':labelFor(s,x.anchor)+'’s';
    return whose+' '+x.title;
 }
 return x.by==='player'?'You mentioned them':'Mentioned by '+labelFor(s,x.by);
}
export function characters(s){
 const here=present(s);
 const list=['player',...ids.slice().sort((a,b)=>Number(!!cast[b].mainCharacter)-Number(!!cast[a].mainCharacter)||cast[a].name.localeCompare(cast[b].name))];
 const entry=id=>{
   const mine=id==='player',c=mine?s.config.player:cast[id],p=s.people[id];
   const status=mine?'Your character':here.includes(id)?'Here with you':p.lastPlace?'Last seen at '+spots[p.lastPlace].name:'Elsewhere';
   const heard=p?.mentioned&&!knownToPlayer(p);
   const name=mine||heard?c.name:labelFor(s,id);
   const job=heard&&p.mentioned.title===c.role?.toLowerCase()?'':c.role;
   const details=mine?status:[c.mainCharacter?'Main':'',heard?mentionedAs(s,id):job,heard?job:playerStage(p,c)].filter(Boolean).join(' · ');
   const edit=mine?'playerEdit':'change:'+id;
   return '<div class="castEntry" data-person="'+esc(id)+'"><button type="button" class="row" data-act="'+(mine?'player':'who:'+esc(id))+'">'+
    portrait(dressed(s,id))+'<span><b>'+esc(name)+'</b><small>'+esc(details)+'</small>'+(!mine?'<small>'+esc(status)+'</small>':'')+'</span></button>'+
    '<button type="button" class="castEdit" data-act="'+esc(edit)+'" aria-label="Edit '+esc(name)+'">'+icon('edit',16)+'Edit</button></div>';
 };
 const canAdd=!!s.config.atlas&&ids.length<64;
 const mentioned=list.filter(id=>s.people[id]?.mentioned&&!knownToPlayer(s.people[id]));
 const section=(title,people,extra='')=>people.length||extra?
    '<section class="castEntries"><h3>'+title+'</h3>'+people.map(entry).join('')+extra+'</section>':'';
 const town=s.config.atlas?choice('strangers','People around town','Browse people you haven’t met. Names stay private until you learn them.','group',icon('chev',16)):'';
 const auto=s.config.atlas?toggle('createFromNames','People from conversation',createFromNames(s),
   canAdd?'Turn clear names like “my sister Aiko” into editable cards in this story. No AI charge.':'This story has 64 characters. Existing people keep their places.') :'';
 panel('Characters','<small>Edit the people in this scene, wherever they are. Changes carry into continuations. Earlier saves stay as they were.</small>'+
  auto+choice('network','Relationship map','Explore your circle and the connections between people.','network',icon('chev',16))+
  '<input id="findCharacter" type="search" aria-label="Find a character" class="searchbox" autocomplete="off" placeholder="Search by name or role">'+
  section('People you know',list.filter(id=>id==='player'||knownToPlayer(s.people[id])))+
  section('Heard about',mentioned)+
  section('Strangers',list.filter(id=>id!=='player'&&!s.people[id].mentioned&&!knownToPlayer(s.people[id])),town)+
  '<small id="emptyCast" hidden>No matches. Try a different name or role.</small>',
  btn('editWorld','Edit world','world','secondary')+(canAdd?btn('author','Create a character','plus','primary'):''),'actions');
 const search=$('#findCharacter');
 search.oninput=()=>{
    const q=search.value.trim().toLowerCase();
    let count=0;
    for(const row of document.querySelectorAll('.castEntry')){
      row.hidden=!row.querySelector('.row').textContent.toLowerCase().includes(q);
      if(!row.hidden)count++;
    }
    for(const group of document.querySelectorAll('.castEntries')){
      group.hidden=!!q&&!group.querySelector('.castEntry:not([hidden])');
      const browse=group.querySelector('[data-act="strangers"]');
      if(browse)browse.hidden=!!q;
    }
    $('#emptyCast').hidden=!!count;
 };
}
export function replyDetails(s,row){
 const source=row?.source;
 if(!source)return;
 const model=source.backend==='openrouter',id=row.peer||row.id||row.who;
 const info=source.backend==='builtin'?'This line came from the game or a scene opening. It did not use model credits.':
   model?'OpenRouter returned this character’s reply. Check the generation ID in your OpenRouter Activity for the request details.':
   'An on-device model wrote this reply. No cloud request was used.';
 // Read only the most recent turn's already filtered player event from
 // the existing retry record. Do not copy prompts into the transcript.
 let input;
 if(model||source.backend==='local'){
   const latest=s.lastReply;
   for(const r of [latest,latest?.retryNext]){
     if(!r||r.id!==id)continue;
     const current=s.log[r.index];
     if(!current||current!==row&&!(row.tag==='text'&&row.key&&current.phoneKey===row.key))continue;
     try{
       const body=JSON.parse(r.prompt[1].content);
       input=body.initiative?'Character took the lead. No player line.':body.event;
     }catch{} // Old scene without a saved prompt
   }
 }
 const values=[
   ['Speaker',cast[id]?.name],['Source',backendName(source.backend)],
   ['Profile',Object.hasOwn(routeReasons,source.route)?(isSecond(source.route)?'Second':'Regular')+' · '+routeReasons[source.route]:null],
   ['Requested model',source.requested!==source.model?source.requested:null],
   ['Model',source.model],['Your part of this turn',input],['Generation ID',source.id],
   ['Tokens in the response and prompt',source.tokens],
   ['Earlier lines sent',source.lines],
   ['Meeting records sent',source.agreements],
   ['Older memories sent',source.older],
   ['Extra memory search results',source.matches],
   ['Continuity',Object.hasOwn(reviewMessages,source.concern)?reviewMessages[source.concern]:null],
   ['Gesture',source.trimmed?'Removed a repeated motion.':null],
   ['Second opinion',source.review==='checked'?'Checked':source.review==='uncertain'?'No clear verdict':source.review==='unavailable'?'Unavailable. Local checks applied.':null]
 ];
 panel('Reply details','<div class="replyDetails">'+values.filter(([,v])=>v!=null&&v!=='').map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('')+
   '<p>'+esc(model&&!source.id?'This reply was received from OpenRouter. The provider supplied no generation ID.':info)+'</p></div>',
   btn('ai','Dialogue settings','spark','secondary'),row.tag==='text'?'sms:'+id:'');
}
