import {$,btn,esc,ib,icon,panel,choice,panelAlert,sel} from './ui.js';
import {portrait} from './screen.js';
import {clock,day} from './world.js';
import {core,sceneFile,relations,presets} from './settings.js';
import {startingCommitments,knownToPlayer} from './connections.js';
import {titleFor} from './relationship-titles.js';
import {wizard} from './maker.js';
import {familyConfig,linksOf,keepLinks,withLinks,applyConnection,touching,sceneCards,scenePair} from './cast-links.js';
import {sceneHistory,withScenePast} from './past-ui.js';
import {duration} from './shared-past.js';
import {circleButton,openCircle} from './circle-ui.js';
import {addCircle} from './circles.js';
import {familyButton,openFamily} from './family-ui.js';
import {designNames,namesLink,openNames} from './addressing-ui.js';
import {openLinks,linkButton} from './links-ui.js';
import {list,loadStory,worldCast,saveWorldCast} from './store.js';
import {worldId,worldKey,defaultLimit,startingCard,defaultCard,inWorld,matchCard,prepareCast,addToScene,addCast} from './world-cast.js';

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
   choice('wc:sceneTools','Update saved scene','Add family and shared memories to “'+scene+'”.','hourglass',icon('chev',16),'tieDoor')+
   '<div class="castHeading"><h3>Default characters</h3><span>'+cards.length+' / '+limit+'</span></div>'+
   secondary(subtitle)+(message?'<div class="castNotice" role="status">'+icon('check',17)+esc(message)+'</div>':'')+
   (cards.length?linkButton('wc:links',cards)+namesLink('wc:names'):'')+
   (canAdd?circleButton('wc:circle',!cards.length):'')+
   (canAdd?familyButton('wc:family'):'')+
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
function promote(existing){
 const {source,record:{cards}}=editor;
 const who=source.config.cast[existing],key=worldKey(existing,who);
 const defaults=new Set(cards.map(c=>c.worldKey));
 const relatives=touching(sceneCards(source),key).filter(t=>(t.familyRoles||t.kind==='married')&&defaults.has(t.from===key?t.to:t.from));
 if(!relatives.length)return design(-1,existing);
 const people=relatives.map(t=>cards.find(c=>c.worldKey===(t.from===key?t.to:t.from)).name);
 panel('Keep family connections?', '<p>'+esc(who.name)+' has family in the starting cast.</p>'+
    secondary(people.join(' · '))+secondary('Include their family roles and shared past in new scenes? Private notes and events from play stay here. Review the connections before saving the card.'),
    btn('wc:alone:'+existing,'Card only','','secondary')+btn('wc:kin:'+existing,'Include family','group','primary'),'wc:choose');
}
function design(index,existing,includeFamily=false){
 const owner=editor,{record:{cards},source}=owner;
 const cfg=source.config,old=cards[index];
 if(!old&&cards.length>=defaultLimit(cfg))return panelAlert('Your default cast is full.');
 const setup=prepareCast(cfg,cards,true).config;
 const oldId=old&&matchCard(setup,old).id;
 const basis=old?oldId?setup.cast[oldId]:inWorld(cfg,old):existing?startingCard(cfg,existing):null;
 // Give the normal wizard a private copy of only the other starting designs.
 const config=setup;
 if(oldId)delete config.cast[oldId];
 const connections=linksOf(cards);
 if(existing&&includeFamily){
    const defaults=new Set(cards.map(c=>c.worldKey));
    for(const t of touching(sceneCards(source),basis.worldKey)){
       if((t.familyRoles||t.kind==='married')&&defaults.has(t.from===basis.worldKey?t.to:t.from))connections.push({...t,knows:'',knownBy:''});
    }
 }
 wizard('default',source,async(_,card,balance,links,group=[])=>{
    if(owner!==editor)return;
    const issue=matchCard(config,card);
    if(issue.id||issue.reason)throw Error('Choose a unique name for this default character.');
    if(!old&&!existing&&matchCard(cfg,card).reason==='Name already in use')
      throw Error('This name is already in the scene. Choose that character from the scene or enter a different name.');
    const next=cards.slice(),at=old?index:cards.length;
    next[at]=defaultCard(config,card);
    for(const c of group)if(matchCard(cfg,c).reason==='Name already in use')throw Error(c.name+' is already in this scene. Suggest a different group.');
    if(await persist(owner,withLinks([...next,...group],links)))render(card.name+(group.length?' and their circle saved as defaults.':' saved as a default.'),at);
 },null,{config,card:basis,connections});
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
   if(action==='sceneTools')return sceneTools();
   if(action==='circle'){
      const setup=prepareCast(source.config,cards,true);
      if(setup.skipped.length)throw Error('Resolve skipped defaults before building a circle.');
      return openCircle(setup.config,{reserve:source.config,allowed:new Set(cards.map(c=>c.worldKey)),scope:'Defaults for future scenes. Use Update saved scene to bring them into an existing story.',
        cancel:()=>render(),save:async plan=>{
          for(const c of plan.added)if(matchCard(source.config,c).reason==='Name already in use')throw Error(c.name+' is already in this scene. Suggest a different group.');
          const next=withLinks([...cards,...plan.added],[...linksOf(cards),...plan.links]);
          if(!await persist(owner,next))throw Error('Reopen the editor to see the latest defaults.');
          render(plan.anchor.name+'’s circle saved. Use Update saved scene to bring them here.');
        }});
   }
   if(action==='liveCircle')return openCircle(familyConfig(source),{live:source,scope:'Director view · Only this scene changes. Rewind restores the previous group.',
     cancel:()=>sceneTools(),save:async plan=>{
       await applyHere(owner,source,addCircle(source,plan),plan.anchor.name+'’s circle',false);
       if(owner===editor)sceneTools(plan.anchor.name+'’s circle saved.');
     }});
   if(action==='bring'||action==='bringAll'){
      const pending=cards.filter(c=>!matchCard(source.config,c).id);
      if(!pending.length)throw Error('These characters are already here.');
      if(pending.length+Object.keys(source.people).length>64)throw Error('This group exceeds 64 characters. Add individual defaults from Edit world.');
      if(action==='bring')return panel('Bring in defaults?',secondary('These people join the cast of “'+source.scene.title+'”. Existing people keep their homes and history. No one is introduced to you automatically.')+
        '<div class="tieStack">'+pending.map(c=>'<div class="familySummary">'+portrait(c)+'<div><b>'+esc(c.name)+'</b>'+secondary(relation(c))+'</div></div>').join('')+'</div>',
        btn('wc:sceneTools','Cancel','','secondary')+btn('wc:bringAll','Add '+pending.length,'check','primary'),'wc:sceneTools');
      const next=addCast(source,pending,linksOf(cards));
      await applyHere(owner,source,next,'Default characters',false);
      if(owner===editor)sceneTools('Added '+pending.length+' from your defaults.');
      return;
   }
   if(action==='liveFamily')return openFamily(familyConfig(source),{
     scope:'Adds a relative only to “'+source.scene.title+'”. Rewind keeps the previous version.',
     cancel:()=>sceneTools(),
     save:async({design,cards})=>{
       const next=addToScene(source,{...design,sceneOnly:true},cards);
       await applyHere(owner,source,next,design.name,false);
       if(owner===editor)sceneTools(design.name+' joined this scene.');
     }});
   if(action==='liveLinks')return openLinks(sceneCards(source),{
     cfg:source.config,live:true,
     save:async(_,tie)=>{
        const before=owner.source,[a,b]=scenePair(before,tie);
        const name=[a,b].map(id=>before.config.cast[id].name).join(' & ');
        await applyHere(owner,before,applyConnection(before,tie),name);
     },done:()=>sceneTools()});
   if(action==='scenePast'&&Object.hasOwn(source.people,value)){
      return sceneHistory(source,value,async(next,name)=>{
         await applyHere(owner,source,next,name);
         if(owner===editor)sceneTools('Shared past saved.');
      },'wc:sceneTools');
   }
   if(action==='usePast'&&card?.playerPast){
      const id=matchCard(source.config,card).id,c=source.config.cast[id];
      if(!knownToPlayer(source.people[id]))throw Error('Meet this character first.');
      return panel('Use default history?','<p>'+esc(c.name)+' and '+esc(source.config.player.name)+' · '+esc(duration(card.playerPast.years))+'</p>'+
         secondary('Replace only their pre-story timeline in “'+source.scene.title+'”? Their current relationship, trust and conversations stay the same. Rewind keeps the previous version.'),
         btn('wc:sceneTools','Cancel','','secondary')+btn('wc:applyPast:'+index,'Use history','check','primary'),'wc:sceneTools');
   }
   if(action==='applyPast'&&card?.playerPast){
      const id=matchCard(source.config,card).id;
      const next=withScenePast(source,id,'player',card.playerPast);
      await applyHere(owner,source,next,card.name+' & '+source.config.player.name);
      if(owner===editor)sceneTools('Shared past applied to '+source.scene.title+'.');
      return;
   }
   if(action==='names')return openNames(designNames(source.config.player,cards),{
      defaults:true,done:()=>render(),
      async save(from,changed){
         const updated=owner.record.cards.map(c=>c.worldKey===changed.worldKey?changed:c);
         if(!await persist(owner,updated))throw Error('Reopen Edit world to see the latest changes.');
         return designNames(source.config.player,updated);
      }
   });
   if(action==='family'){
      const setup=prepareCast(source.config,cards,true);
      if(setup.skipped.length)throw Error('Resolve the skipped defaults before adding relatives.');
      return openFamily(setup.config,{allowed:new Set(cards.map(c=>c.worldKey)),scope:'Default for new scenes. Use Add to scene to include them here too.',
         cancel:()=>render(),
         save:async result=>{
           if(matchCard(source.config,result.design).reason==='Name already in use')throw Error('That name is already in this scene.');
           const next=withLinks([...cards,result.design],[...linksOf(cards),...result.links]);
           if(!await persist(owner,next))throw Error('Reopen Edit world to see the latest defaults.');
           render(result.design.name+' saved as a default.',cards.length);
         }});
   }
   if(action==='links')return openLinks(cards,{
      cfg:source.config,active:source,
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
   if(['use','alone','kin'].includes(action)&&available().some(([id])=>id===value))
     return action==='use'?promote(value):design(-1,value,action==='kin');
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

// Older saves may have no default cast, or only actors in a live scene.
// Offer the exact same editors there without silently creating defaults.
function sceneTools(message=''){
 const {record:{cards},source}=editor,cfg=source.config;
 const people=Object.entries(cfg.cast);
 const rows=people.map(([id,c])=>{
   const known=knownToPlayer(source.people[id]);
   const n=Object.values(source.people[id].castTies||{}).filter(x=>x.kind!=='aware').length;
   if(!known&&!n)return '';
   const i=cards.findIndex(d=>d.worldKey===worldKey(id,c));
   const design=cards[i],changed=known&&design?.playerPast&&JSON.stringify(design.playerPast)!==JSON.stringify(c.playerPast);
   const notes=[known?c.playerPast?duration(c.playerPast.years)+' with you':'Add your shared past':'',
     n?n+' other connection'+(n===1?'':'s'):''].filter(Boolean).join(' · ');
   return '<div class="sceneHistoryRow">'+choice('wc:scenePast:'+id,c.name,notes,'',portrait(c))+
      (changed?btn('wc:usePast:'+i,'Use default history · '+duration(design.playerPast.years),'hourglass','secondary'):'')+'</div>';
 }).join('');
 panel('Update saved scene','<div class="tieStack"><h3>'+esc(source.scene.title)+'</h3>'+
   secondary('Director view · Updates this scene only. Your other scenes and the starting cast stay as they were. Each change can be undone in Rewind.')+
   (message?'<div class="castNotice" role="status">'+icon('check',17)+esc(message)+'</div>':'')+
   (cards.some(c=>!matchCard(cfg,c).id)?choice('wc:bring','Bring in missing defaults','Review everyone who would join this cast.','group',icon('chev',17),'tieDoor'):'')+
   (people.length<64?circleButton('wc:liveCircle',!people.length):'')+
   (people.length<64?familyButton('wc:liveFamily'):'')+
   (people.length>=2?linkButton('wc:liveLinks',sceneCards(source)):'')+
   '<h3>Shared past</h3>'+(rows||secondary('Meet someone or add a connection first.'))+'</div>',
   btn(back,'Done','check','primary'),back);
}
async function applyHere(owner,source,next,name,connection=true){
 if(!owner||owner!==editor||source!==owner.source||owner.locked)throw Error('Reopen Edit world to use the updated scene.');
 owner.locked=true;
 try{
   await owner.onApply(next,source,name,owner.record.revision,connection);
   if(owner===editor)owner.source=next;
 }finally{owner.locked=false;}
}
