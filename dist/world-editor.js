import {$,btn,esc,ib,icon,panel,choice,panelAlert,sel} from './ui.js';
import {portrait} from './screen.js';
import {clock,day} from './world.js';
import {core,sceneFile,relations,presets} from './settings.js';
import {startingCommitments,knownToPlayer} from './connections.js';
import {titleFor} from './relationship-titles.js';
import {wizard} from './maker.js';
import {linksOf,keepLinks,withLinks,applyConnection,touching} from './cast-links.js';
import {openLinks,linkButton} from './links-ui.js';
import {list,loadStory,worldCast,saveWorldCast} from './store.js';
import {worldId,worldKey,defaultLimit,startingCard,defaultCard,inWorld,matchCard,prepareCast,addToScene} from './world-cast.js';

let editor;
const back='wc:main';
const secondary=text=>'<small>'+esc(text)+'</small>';
const relation=c=>c.relation==='partner'?titleFor(startingCommitments[c.commitment||'dating'],c):relations[c.relation][0];
const searchBox='<input type="search" id="findDefault" class="searchbox" placeholder="Find a character" aria-label="Find a character">';
function search(){
 const input=$('#findDefault');
 if(!input)return;
 input.oninput=()=>{
   const term=input.value.trim().toLowerCase();
   let count=0;
   for(const item of document.querySelectorAll('#panel .defaultEntry')){
      item.hidden=!item.querySelector('.defaultName').textContent.toLowerCase().includes(term);
      if(!item.hidden)count++;
   }
   $('#noDefaults').hidden=!!count;
 };
}
function line(card,act,label,extra=''){
 return '<div class="defaultEntry"><div><button class="defaultName" type="button" data-act="'+act+'">'+
    portrait(card)+'<span><b>'+esc(card.name)+'</b>'+secondary([card.role,relation(card)].filter(Boolean).join(' · '))+
    '</span>'+icon(label,17)+'</button>'+extra+'</div>';
}
function available(){
 const {source,record}=editor;
 const used=new Set(record.cards.map(c=>c.worldKey));
 return Object.entries(source.config.cast).filter(([id,c])=>!core.includes(id)&&!used.has(worldKey(id,c))&&
   (!c.generated||knownToPlayer(source.people[id])));
}
function render(message='',focus=-1){
 const {record,source,choices,active}=editor;
 const cards=record.cards,cfg=source.config,limit=defaultLimit(cfg),canAdd=cards.length<limit;
 const scene=source.scene.title;
 const picker=!active&&choices.length>1?sel('castScene','Selected scene',Object.fromEntries(choices.map(row=>
    [row.id,row.scene+' · Day '+day(row.time)+' · '+clock(row.time)])),source.id):'';
 const banner='<div class="worldBanner castBanner"><img alt="" src="'+esc(sceneFile(cfg,source.place))+'"><div>'+
    '<small>'+esc(presets[cfg.preset].title)+'</small><b>'+esc(cfg.title)+'</b>'+
    secondary(picker?choices.length+' saved scenes':(active?'Playing · ':'Scene · ')+scene)+'</div></div>';
 const choose=available();
 const subtitle='New scenes include these people. Choose who is present when the scene opens.';
 const rows=cards.map((card,i)=>{
    const {id,reason}=matchCard(cfg,card);
    const name=id&&cfg.cast[id].name;
    const status=id?icon('check',15)+esc(name===card.name?'In this cast':'In this cast as '+name):
       reason?esc(reason):btn('wc:add:'+i,'Add to scene','plus','addToScene');
    return line(card,'wc:edit:'+i,'edit',ib('wc:remove:'+i,'trash','Remove '+card.name+' from defaults'))+
       '<div class="defaultStatus">'+status+'</div></div>';
 }).join('');
 panel('Edit world',banner+picker+
   '<div class="castHeading"><h3>Default characters</h3><span>'+cards.length+' / '+limit+'</span></div>'+
   secondary(subtitle)+(message?'<div class="castNotice" role="status">'+icon('check',17)+esc(message)+'</div>':'')+
   (cards.length?linkButton('wc:links',cards):'')+
   (cards.length>5?searchBox:'')+
   (cards.length?'<div class="defaultList">'+rows+'</div><small id="noDefaults" hidden>No matches.</small>':
     '<div class="castEmpty">'+icon('group',28)+'<b>No default characters yet</b>'+secondary('Create someone or import a character card. You can also start a scene alone.')+'</div>')+
   (canAdd&&choose.length?choice('wc:choose','Choose from this scene','Use a character you already have.','group',icon('chev',16)):'')+
   (cards.length?secondary(canAdd?'Editing a default leaves existing stories unchanged. Add to scene brings a new character into the selected cast.':'Remove a default before adding another. Saved scenes keep their cast.'):''),
   btn('wc:done','Done','check','secondary')+(canAdd?btn('wc:new','Add character','plus','primary'):''),
   'wc:done');
 search();
 if(focus>=0)document.querySelectorAll('#panel .defaultEntry')[focus]?.scrollIntoView({block:'nearest'});
 const select=$('[data-field=castScene]');
 if(select)select.onchange=async()=>{
   const owner=editor;
   select.disabled=true;owner.locked=true;
   try{
     const other=await loadStory(select.value);
     if(owner!==editor)return;
     if(!other||worldId(other)!==worldId(source))throw Error('Choose a scene in this world.');
     owner.source=other;render();
   }catch(e){if(owner===editor)render();panelAlert(e.message);}
   finally{owner.locked=false;}
 };
}
function chooseFromScene(){
 const people=available();
 panel('Choose a character',secondary('Review their design and starting relationship before saving. Their memories and progress stay in this scene.')+
    (people.length>5?searchBox:'')+'<div class="defaultList">'+people.map(([id,c])=>line(c,'wc:use:'+id,'chev')+'</div>').join('')+
    '</div><small id="noDefaults" hidden>No matches.</small>','',back);
 search();
}
async function persist(owner,cards){
 if(!owner||editor!==owner||owner.locked)return false;
 owner.locked=true;
 try{
    owner.record=await saveWorldCast(owner.source,owner.record.revision,cards);
    return owner===editor;
 }finally{owner.locked=false;}
}
function design(index,existing){
 const owner=editor,{record:{cards},source}=owner;
 const cfg=source.config,old=cards[index];
 if(!old&&cards.length>=defaultLimit(cfg))return panelAlert('Your default cast is full.');
 const basis=old?inWorld(cfg,old):existing?startingCard(cfg,existing):null;
 // Give the normal wizard a private copy of only the other starting designs.
 const {config}=prepareCast(cfg,cards.filter((_,i)=>i!==index),true);
 wizard('default',source,async(_,card,balance,links)=>{
    if(owner!==editor)return;
    const issue=matchCard(config,card);
    if(issue.id||issue.reason)throw Error('Choose a unique name for this default character.');
    if(!old&&!existing&&matchCard(cfg,card).reason==='Name already in use')
      throw Error('This name is already in the scene. Choose that character from the scene or enter a different name.');
    const next=cards.slice(),at=old?index:cards.length;
    next[at]=defaultCard(cfg,card);
    if(await persist(owner,withLinks(next,links)))render(card.name+' saved as a default.',at);
 },null,{config,card:basis,connections:linksOf(cards)});
}
export async function editWorld(source,active,onApply,done){
 const [record,rows]=await Promise.all([worldCast(source),list()]);
 const choices=rows.filter(row=>worldId(row)===worldId(source));
 if(!choices.some(row=>row.id===source.id))throw Error('This scene is no longer available.');
 editor={source,active,onApply,done,choices,record,locked:false};
 $('#panel').addEventListener('leavesheet',()=>{editor=null;},{once:true});
 render();
}
export async function worldAction(key){
 if(!editor||editor.locked)return;
 const owner=editor,{source,record:{cards}}=owner;
 const [,action,value]=key.split(':'),index=Number(value),card=cards[index];
 try{
   if(action==='done'){editor=null;return owner.done(source);}
   if(action==='main')return render();
   if(action==='links')return openLinks(cards,{
      active:source,
      async save(next){
        if(!await persist(owner,next))throw Error('Reopen Edit world to see the latest changes.');
      },
      async apply(tie,name){
        if(owner!==editor||owner.locked)throw Error('Reopen Edit world to see the latest scene.');
        owner.locked=true;
        try{
          const prior=owner.source,next=applyConnection(prior,tie);
          await owner.onApply(next,prior,name,owner.record.revision,true);
          owner.source=next;return next;
        }finally{owner.locked=false;}
      },
      done:()=>render()
   });
   if(action==='new')return design(-1);
   if(action==='choose')return chooseFromScene();
   if(action==='use'&&available().some(([id])=>id===value))return design(-1,value);
   if(!card)return;
   if(action==='edit')return design(index);
   if(action==='remove')return panel('Remove default?', '<p>Remove '+esc(card.name)+' from the starting cast of '+esc(source.config.title)+'?</p>'+
       (touching(cards,card.worldKey).length?secondary('Their starting connections and notes will also be removed from the defaults.'):'')+
       secondary('They stay in existing scenes with their memories and relationships. Continuations keep anyone already in the story.'),
       btn(back,'Cancel','','secondary')+btn('wc:removeNow:'+index,'Remove default','trash','danger'),back);
   if(action==='removeNow'){
     if(await persist(owner,keepLinks(cards.filter((_,i)=>i!==index))))render(card.name+' removed from defaults.');
   }
   if(action==='add')return panel('Add to scene?', '<p>Add '+esc(card.name)+' to '+esc(source.scene.title)+'?</p>'+
       secondary('They follow their own routine. The clock stays put and there’s no forced introduction. Use Rewind to go back to before they joined.'),
       btn(back,'Cancel','','secondary')+btn('wc:confirm:'+index,'Add to scene','plus','primary'),back);
   if(action==='confirm'){
      owner.locked=true;
      try{
        const next=addToScene(source,card,cards);
        await owner.onApply(next,source,card.name,owner.record.revision);
        if(owner===editor){owner.source=next;render(card.name+' added to '+next.scene.title+'.',index);}
      }finally{owner.locked=false;}
   }
 }catch(e){panelAlert(e.message);}
}
