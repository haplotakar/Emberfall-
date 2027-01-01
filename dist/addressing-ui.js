import {$,btn,choice,esc,field,icon,panel,panelAlert,sel,toggle} from './ui.js';
import {checkCallNames,linksOf,pairName} from './cast-links.js';
import {addressFor,character,identityOf,preference,withCallName} from './addressing.js';
import {labelFor,knownToPlayer} from './connections.js';

let sheet;
const hint=value=>'<small>'+esc(value)+'</small>';
const arrow=icon('chev',16);
const box=key=>$('[data-field="'+key+'"]');
export function namesLink(action,label='What they call people'){
 return choice(action,label,'Family titles, nicknames and how they refer to each person.','chat',arrow);
}

// Preview only the default cards and their authored connections. The
// current scene may contain a different cast or a different family.
export function designNames(player,cards){
 const config={player,cast:{}},people={},keys=new Map();
 cards.forEach((c,i)=>{
    const id='guest'+i;
    keys.set(c.worldKey,id);config.cast[id]=c;
    people[id]={relation:c.relation,knownName:player.name,castTies:{}};
 });
 for(const link of linksOf(cards)){
    const a=keys.get(link.from),b=keys.get(link.to);
    if(!a||!b)continue;
    for(const [from,to] of [[a,b],[b,a]])people[from].castTies[to]={
       kind:link.kind,label:pairName(link,from===b),quiet:link.quiet
    };
 }
 return {config,people};
}
function display(id){
 const {state,from}=sheet;
 if(id==='player')return state.config.player.name+' (you)';
 if(sheet.defaults||knownToPlayer(state.people[id]))return character(state,id).name;
 const relative=id!==from&&addressFor(state,from,id,true,true);
 if(relative?.special)return relative.role.charAt(0).toUpperCase()+relative.role.slice(1)+' · '+(character(state,id).role||'Family');
 return labelFor(state,id);
}
const heading=()=>sheet.from==='player'?'What you call people':'What they call people';
export function openNames(state,{from,save,done,defaults=false}){
 const people=Object.keys(state.people);
 if(!people.length)throw Error('Add someone to this scene first.');
 sheet={state,save,done,defaults,from:from||people[0],people};
 $('#panel').addEventListener('leavesheet',()=>{sheet=null;},{once:true});
 directory();
}
function directory(message){
 const {state,from,defaults,people}=sheet;
 const voices=defaults?sel('nameFrom','Who is speaking?',Object.fromEntries(people.map(id=>[id,display(id)])),from):
    '<h3>'+esc(display(from))+'</h3>';
 const entries=['player',...people].filter(id=>id!==from).map(id=>{
    const form=addressFor(state,from,id);
    const importance=(form.custom?4:0)+(form.special?2:0)+(id==='player'?1:0);
    const saved=preference(state,from,id);
    const summary=form.special?[form.direct||'Usual name',form.about!==form.direct&&form.about,
      saved?.private?'Private':!form.custom&&'Family default'].filter(Boolean).join('  ·  '):'Usual name';
    return {importance,html:choice('cn:edit:'+id,display(id),summary,form.special?'chat':'edit',arrow)};
 }).sort((a,b)=>b.importance-a.importance);
 panel(heading(),voices+hint(defaults?'Defaults for new scenes. Existing scenes keep their own names.':
   from==='player'?'This scene only. Use these names to address people or call a contact. Your typed words stay as written.':
   'This scene only. Choose someone to edit how this character speaks to them and about them.')+
   (message?'<div class="castNotice" role="status">'+icon('check',16)+esc(message)+'</div>':'')+
   '<div class="nameDirectory">'+entries.map(e=>e.html).join('')+'</div>',
   btn('cn:done','Done','check','primary'),'cn:done');
 if(defaults)box('nameFrom').onchange=e=>{sheet.from=e.target.value;directory();};
}
function edit(to){
 const {state,from}=sheet;
 if(!character(state,to)||to===from)return;
 sheet.to=to;
 const base=addressFor(state,from,to,true,true),stored=preference(state,from,to);
 const label=display(to),direct=base.direct||'Usual name';
 const choices=base.options.length?base.options:[...new Set([
    direct,label,direct+'-san',direct+'-chan',direct+'-kun'
 ])].filter(x=>x.length<=44&&!x.includes('Usual name')&&!x.includes('(you)'));
 sheet.choices=choices;
 const input=(key,title,val,placeholder)=>field(key,title,val||'','maxlength="44" autocomplete="off" placeholder="'+esc(placeholder)+'"');
 panel('Names in dialogue','<div class="nameEditor">'+
   '<div class="nameDirection"><b>'+esc(display(from))+'</b>'+arrow+'<b>'+esc(label)+'</b></div>'+
   input('nameDirect','Speaking to them',stored?.direct,direct)+
   '<div class="pills">'+choices.map((x,i)=>btn('cn:pick:'+i,x,'','pill')).join('')+'</div>'+
   input('nameAbout','Talking about them',stored?.about,base.about||'Usual name')+
   '<div class="nameExample" aria-live="polite"></div>'+
   (from!=='player'?toggle('namePrivate','Only in private',!!stored?.private,'Use their usual name or family title around other people.'):'')+
   hint('Type your own wording or leave a field blank for the default. This keeps card names and phone labels unchanged.')+
   '</div>',btn('cn:reset','Use defaults','','secondary')+btn('cn:save','Save names','check','primary'),'cn:list');
 const example=()=>{
    const directText=box('nameDirect').value.trim()||direct;
    const about=box('nameAbout').value.trim()||(base.special?base.about:directText);
    box('nameAbout').placeholder=base.special?base.about:directText;
    $('.nameExample').innerHTML='<span>“Hey, '+esc(directText)+'!”</span><span>“I just spoke to '+esc(about)+'.”</span>';
 };
 $('.nameEditor').addEventListener('input',example);example();
}
export async function namesAction(key){
 if(!sheet||sheet.locked)return;
 const [,act,value]=key.split(':'),owner=sheet;
 if(act==='done'){sheet=null;return owner.done();}
 if(act==='list')return directory();
 if(act==='edit')return edit(value);
 if(act==='pick'||act==='reset'){
   box('nameDirect').value=act==='pick'?sheet.choices[Number(value)]||'':'';
   if(act==='reset'){
      box('nameAbout').value='';
      if(box('namePrivate'))box('namePrivate').checked=false;
   }
   box('nameDirect').dispatchEvent(new Event('input',{bubbles:true}));return;
 }
 if(act!=='save')return;
 const {state,from,to}=owner;
 try{
   const next=withCallName(state,from,to,{direct:box('nameDirect').value,about:box('nameAbout').value,private:box('namePrivate')?.checked});
   checkCallNames(next,identityOf(state,from));
   owner.locked=true;
   owner.state=await owner.save(from,next);
   if(sheet===owner)directory('Names saved.');
 }catch(e){if(sheet===owner)panelAlert(e.message);}
 finally{owner.locked=false;}
}
