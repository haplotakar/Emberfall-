import {$,btn,choice,close,esc,icon,panel,sel,toast} from './ui.js';
import {sceneFile,diceModes} from './settings.js';
import {labelFor} from './connections.js';
import {playStyles,styleNotes,paths,campaigns,difficulties} from './campaign-book.js';
import {playStyle,setPlayStyle,beginCampaign,chooseCompanion,companions,availablePaths,campaignMoves,campaignView,checkLabel} from './campaign.js';

const arrow=icon('chev',17);
const styleIcons={life:'heart',adventure:'do',hybrid:'compass'};
const text=line=>'<p class="questHint">'+esc(line)+'</p>';
const next=(key,label,img)=>btn('camp:'+key,label,img,'primary grow');
const pips=count=>'<span class="questPips" aria-label="'+count+' actions left">'+[0,1,2].map(i=>'<i'+(i<count?' class="lit"':'')+'></i>').join('')+'</span>';
function banner(s,title,kicker,site=s.place){
 return '<div class="questBanner"><img alt="" src="'+esc(sceneFile(s.config,site))+'"><div><small>'+esc(kicker)+'</small><h3>'+esc(title)+'</h3></div></div>';
}
export function modeLink(s){
 return choice('camp:style','Play mode',playStyles[playStyle(s)],styleIcons[playStyle(s)],arrow);
}
function modePanel(s){
 const current=playStyle(s);
 panel('Play mode',text('Switch anytime in this timeline. Your relationships, dice settings and campaign progress stay with you.')+
   Object.entries(playStyles).map(([key,label])=>choice('camp:style:'+key,label,styleNotes[key],styleIcons[key],
    key===current?'<span class="questActive">'+icon('check',20)+'<span>Current</span></span>':arrow,key===current?'questPicked':'')).join('')+
   (s.campaign?text('Your campaign · '+campaigns[s.campaign.story].name):''),
   current==='life'?btn('close','Done','check','secondary'):next('open','Open campaign','compass'),'actions');
}

function hall(s){
 panel('Choose a campaign',banner(s,'Choose your story','3 chapters each · Play solo or with a companion')+
   Object.entries(campaigns).map(([key,book])=>choice('camp:prepare:'+key,book.name,book.hook,book.icon,arrow)).join('')+
   text('Campaign turns use the local game engine. You can still talk to characters with your usual dialogue model.')+modeLink(s),
   btn('camp:rules','How it works','help','light'),'actions');
}
const partnerList=s=>Object.fromEntries([['','Go solo'],...companions(s).map(id=>[id,labelFor(s,id)])]);
function prepare(s,key){
 const book=campaigns[key];
 const names=availablePaths(s),partners=partnerList(s);
 const path=Object.keys(names).find(k=>paths[k].skill===s.config.player.skill)||'vanguard';
 panel(book.name,banner(s,book.acts[0].name,'Chapter 1  ·  '+book.theme)+text(book.hook)+
    sel('questPath','Your path',names,path)+'<p class="questGift" aria-live="polite">'+esc(paths[path].gift)+'</p>'+
    sel('questDifficulty','Challenge',difficulties,'standard')+
    sel('questPartner','Companion',partners,'')+
    text('Invite someone you know in this room. You can change your companion later.')+
    text('World checks · '+diceModes[s.config.dice||'ask']+'. Change this in Settings.'),
    next('start:'+key,'Begin campaign','compass'),'camp:hall');
 const field=$('[data-field=questPath]');
 field.onchange=()=>$('.questGift').textContent=paths[field.value].gift;
}
function party(s){
 const q=s.campaign,v=campaignView(s),names=partnerList(s);
 if(q.partner&&!v.partnerHere)names[q.partner]=labelFor(s,q.partner)+' · Away';
 panel('Your party',banner(s,paths[q.path].name,'Level '+v.level+' · '+v.xp+' XP · '+s.hp+' / 10 HP',v.key)+
   text(paths[q.path].gift)+text(v.trust+' trust · +'+v.trust+' to appeals. '+v.armor+' cover · block '+v.armor+' harm each round.')+
   sel('questPartner','Companion',names,q.partner||'')+
   text('Only people here can help. Travel together to bring your companion. If you part ways, meet up again or invite them over.')+
   (q.partner?choice('who:'+q.partner,labelFor(s,q.partner),v.partnerHere?'Here with you':'Away from the party','user',arrow):'')+
   (v.level>=2?text('Level bonus · +'+(v.level-1)+' on checks since you began.'):text('Complete a chapter to level up.')),
   next('partner','Save party','check'),'camp:open');
}
function rules(s){
 panel('Campaign rules',
  '<h3>Your turn</h3>'+text('Spend three actions each round. The threat lands when you use the last action or end the round. Check incoming harm before acting. You can win by persuasion and clever movement alone.')+
  '<h3>Checks</h3>'+text('Roll a d20 and add the displayed bonus. Meet the difficulty class (DC) to succeed. Beat it by 10 for a critical success. Miss by 10 for a critical failure. A natural 20 improves the result one step. A natural 1 lowers it one step.')+
  text('Critical success doubles your impact. Critical failure costs 1 HP in a confrontation. A second strike takes −5 and a third takes −10. Study adds a bonus to your next check, up to +8. Story mode skips the die and grants a normal success.')+
  '<h3>Chat and travel</h3>'+text('Tap a move or type /strike, /guard, /appeal, /maneuver or /end. Normal conversation spends no actions. A companion must be present to assist. Falling back gives up this encounter’s progress. You can rest and try again.')+
  '<h3>Progress</h3>'+text('Earn 25 XP for investigating, 50 for resolving an encounter and 25 for making a choice. Each chapter gives you a level. Every turn can be rewound. New campaigns start at level 1. Your rewards and journal stay with the scene.'),
  next('open','Back to campaign','back'),'camp:open');
}
function tactics(q,v){
 const f=q.fight;
 return '<section class="questTactics"><div><b>'+esc(v.act.foe)+'</b>'+pips(f.actions)+'</div>'+
  '<div class="questBar"><i style="width:'+Math.round(100*f.left/v.goal)+'%"></i></div>'+
  '<div><small>Resistance '+f.left+' / '+v.goal+'</small><small>Round '+f.round+' · '+f.actions+' left</small></div>'+
  '<p>'+esc(v.act.intent)+' · <strong>'+v.incoming+' harm</strong></p>'+
  (f.focus?'<small>Next check +'+f.focus+'</small>':'')+'</section>';
}
function moves(s){
 return campaignMoves(s).map(m=>{
   const cost=m.cost?m.cost+' AP':'';
   const tag=[cost,checkLabel(m)].filter(Boolean).join('\n');
   return choice('camp:act:'+m.code,m.label,m.description,m.icon,tag?'<span class="questCost">'+esc(tag)+'</span>':arrow,'questMove');
 }).join('');
}
function dashboard(s){
 if(playStyle(s)==='life')return modePanel(s);
 if(!s.campaign)return hall(s);
 const q=s.campaign,v=campaignView(s);
 const line=v.done?'Campaign complete':'Chapter '+v.level+' of 3 · '+v.site;
 const body=banner(s,v.done?v.book.name:v.act.name,line,v.key)+
   '<div class="questStats"><span>'+icon(paths[q.path].icon,16)+esc(paths[q.path].name)+' · Lv '+v.level+'</span><span>'+v.xp+' XP</span><span>'+icon('heart',14)+s.hp+'/10</span></div>';
 const ledger=q.decisions.map((d,i)=>{
   const a=v.book.acts[i];
   return '<b>'+esc(a.name)+'</b>'+text(a.choices[d][1]);
 }).join('');
 const context=q.phase==='choice'?v.act.reveal:q.phase==='trail'&&v.here?v.opening:q.phase==='recover'?'You fell back. You can return after resting.':'';
 const status=v.done?ledger+text('You earned 300 XP. Your story is in the journal.'):
   q.paused?text('Your progress is safe. Resume here when you’re ready.'):
   v.blocked?text(v.blocked):
   (!v.here?'<h3>'+esc(v.objective)+'</h3>':q.fight?tactics(q,v):'')+
   (v.level>1&&q.phase==='trail'&&!v.here?text(v.last):'')+(context?text(context):'')+moves(s);
 panel(v.done?'Epilogue':v.book.name,body+status+
   (!v.done&&ledger?'<details class="questPast"><summary>Earlier chapters</summary>'+ledger+'</details>':'')+
   choice('camp:party','Your party',q.partner?labelFor(s,q.partner)+(v.partnerHere?' · Here':' · Away'):'Solo · Invite a companion','group',arrow)+
   choice('camp:rules','Campaign rules','Actions, checks and leveling','dice',arrow)+modeLink(s),
   v.done?next('hall','Choose another story','compass'):
     btn('camp:pause',q.paused?'Resume':'Pause',q.paused?'compass':'moon',q.paused?'primary grow':'light')+btn('close','Back to chat','chat','secondary'));
}

// The full objective gets one row in Adventure. Hybrid keeps the same
// controls in the existing horizontal suggestions, leaving chat space.
export function campaignControls(s,hidden){
 const style=playStyle(s);
 if(style==='life'||hidden)return {bar:'',pills:''};
 const q=s.campaign,v=campaignView(s);
 const title=q?.paused?'Resume campaign':v?.objective||'Choose a campaign';
 const compact=style==='hybrid'||q?.paused||v?.done;
 const tactical=v?.here&&q?.fight&&!v.blocked&&!q.paused;
 const line=tactical?q.fight.left+' left · '+v.incoming+' harm':title;
 const bar=!compact?'<button type="button" class="questStrip" data-act="camp:open">'+icon('compass',20)+
   '<span><small>'+esc(tactical?v.act.foe:v?v.book.name:'Adventure RPG')+'</small><b>'+esc(line)+'</b></span>'+
   (tactical?pips(q.fight.actions):'')+icon('chev',16)+'</button>':'';
 let pills=compact?btn('camp:open',q?.paused?'Resume campaign':q?.fight?'Round '+q.fight.round+' · '+q.fight.actions+' AP':v?'Campaign':'Choose campaign','compass','pill questChip'):'';
 if(!compact&&v&&!v.blocked){
   const options=campaignMoves(s);
   const quick=tactical?options.filter(m=>['strike','guard','appeal'].includes(m.code)):options.slice(0,2);
   pills+=quick.map(m=>btn('camp:act:'+m.code,m.label+(m.cost?' · '+m.cost+' AP':''),m.icon,'pill')).join('');
 }
 return {bar,pills};
}

export async function campaignPanel(s,key,{change,latest,send}){
 const [,action,id]=key.split(':');
 const read=name=>$('[data-field='+name+']').value;
 if(action==='style'&&!id)return modePanel(s);
 if(action==='style'){
   if(playStyle(s)!==id)await change(next=>setPlayStyle(next,id),'Play mode');
   if(id==='life')return close();
   return dashboard(latest());
 }
 if(action==='open')return dashboard(s);
 if(action==='rules')return rules(s);
 if(action==='hall')return hall(s);
 if(action==='prepare')return prepare(s,id);
 if(action==='start'){
   const setup={story:id,path:read('questPath'),difficulty:read('questDifficulty'),partner:read('questPartner')};
   return change(next=>beginCampaign(next,setup),'Campaign start');
 }
 if(action==='party')return party(s);
 if(action==='partner'){
   const buddy=read('questPartner');
   if((s.campaign.partner||'')!==buddy)await change(next=>chooseCompanion(next,buddy),'Party change');
   return dashboard(latest());
 }
 if(action==='pause')return change(next=>{next.campaign.paused=!next.campaign.paused;},s.campaign.paused?'Resume campaign':'Pause campaign');
 if(action==='act'){
   const move=campaignMoves(s).find(m=>m.code===id);
   if(!move)return toast('Open your campaign to review available moves.');
   return send({text:move.label,mode:'do',campaign:id});
 }
}
