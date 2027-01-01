import {$,btn,ib,icon,esc,field,area,sel,panel,panelAlert,choice,readFields,toggle} from './ui.js';
import {portrait} from './screen.js';
import {uid} from './store.js';
import {townOf,townKeys,townName,townAt} from './locality.js';
import {placeKeys,isAddress} from './map.js';
import {homeOf} from './residences.js';
import {familyCards,contactTypes,familyTypes,roleTitle,generateRelative,familyDesign,familyYears,checkRelative,parentRole,spouseRole,suggestedFamily} from './family.js';
import {linksOf,isPartner} from './cast-links.js';
import {generatePast,pastLabel,yearLimit,checkPast} from './shared-past.js';
import {openPast,pastButton} from './past-ui.js';

let form;
const hint=text=>'<small>'+esc(text)+'</small>';
const read=()=>{const obj={};readFields($('.familyForm'),obj);return obj;};
const input=key=>$('[data-field="'+key+'"]');
const head=(step,title,sub)=>'<div class="familyForm tieStack"><div class="familySteps" aria-label="Step '+step+' of 3">'+
    ['Relative','Home','History'].map((v,i)=>'<b class="'+(i+1===step?'current':i+1<step?'done':'')+'">'+(i+1)+' · '+v+'</b>').join('')+
    '</div><h3>'+esc(title)+'</h3>'+hint(sub);
const sheet=(body,back,next,label,disabled=false)=>panel('Add family member',body+'</div>',
   btn(back,back==='fm:cancel'?'Cancel':'Back','','secondary')+
   btn(next,label,stepIcon(next),'primary',disabled?'disabled':''),back);
const stepIcon=next=>next==='fm:save'?'check':'chev';
const person=key=>form.people.get(key);
const anchor=()=>person(form.anchor);
const optionNames=rows=>Object.fromEntries(rows.map(([key,c])=>[key,key==='player'?c.name+' (you)':c.name]));
const tag=()=>'<div class="familySummary">'+portrait(form.card)+'<div><b>'+esc(form.card.name)+'</b>'+
    hint(roleTitle(form.role)+' of '+anchor().name+' · '+form.card.age)+'</div></div>';
export const familyButton=action=>choice(action,'Generate family member','Create a relative, choose a home and build a shared past.','group',icon('chev',17),'tieDoor');
export function openFamily(cfg,{anchor,save,cancel,scope,allowed}){
 const people=new Map([['player',cfg.player],...familyCards(cfg).filter(c=>!allowed||allowed.has(c.worldKey)).map(c=>[c.worldKey,c])]);
 form={cfg,save,cancel,scope,people,anchor:anchor||'player',fixed:!!anchor,role:'',other:[],key:uid()};
 $('#panel').addEventListener('leavesheet',()=>{form=null;},{once:true});
 relative();
}
function rolesFor(key){
 const roles=familyTypes(person(key));
 if(key==='player'||person(key).unavailableForMarriage||person(key).relation==='partner'||linksOf(familyCards(form.cfg)).some(t=>isPartner(t.kind)&&(t.to===key||t.from===key))){
    delete roles.husband;delete roles.wife;
 }
 return roles;
}
const throughPlayer=()=>form.anchor!=='player'&&parentRole(form.role);
const viaFriend=key=>key==='player'&&throughPlayer();
function choicesFor(key){
 const p=person(key),choices=contactTypes(p,form.card);
 for(const k of ['wife','husband'])if(!rolesFor(key)[k]||spouseRole(form.role))delete choices['kin:'+k];
 return throughPlayer()?{friendParent:'Friend of '+anchor().name+' · through their '+roleTitle(form.role).toLowerCase(),...choices}:choices;
}
const pastKind=k=>k.startsWith('kin:')?parentRole(k.slice(4))?'parent':spouseRole(k.slice(4))?'married':'family':k;
function roll(){
 const f=form;
 f.card=generateRelative(f.cfg,anchor(),f.role,f.key,uid());
 f.home=null;f.primary=null;f.other=[];f.linkFamily=true;
}
function relative(){
 const f=form,c=f.card,p=anchor();
 const pick=f.fixed?'<div class="familySummary">'+portrait(p)+'<div><b>'+esc(p.name)+'</b>'+hint('Age '+p.age)+'</div></div>':
    sel('anchor','Whose family?',optionNames([...f.people]),f.anchor);
 const title=c?roleTitle(f.role)+' of '+p.name:'Who are you adding?';
 sheet(head(1,title,f.scope)+pick+
    sel('role','Relationship to '+p.name,{'':'Choose a family role',...rolesFor(f.anchor)},f.role)+
    (c?'<div class="familyName">'+field('name','Name',c.name,'maxlength="79"')+ib('fm:name','dice','Suggest another name')+'</div>'+
       '<div class="familyFields">'+field('age','Age',c.age,'min="18" max="99999" inputmode="numeric" step="1"','number')+
       field('job','Occupation',c.role,'maxlength="64"')+'</div>'+
       '<div class="familyCard">'+hint(c.gender+' · '+c.species+' · '+c.style+' voice')+'<p>'+esc(c.personality)+'</p><q>'+esc(c.sample)+'</q></div>'+
       btn('fm:reroll','Generate another character','dice','secondary')+
       hint('You can edit all their details, including appearance and portrait, on their card later.'):
       hint('All generated characters are adults. A parent must be at least 18 years older than their child.')),
    'fm:cancel','fm:home','Choose home',!c);
 if(!f.fixed)input('anchor').onchange=()=>{
    f.anchor=input('anchor').value;
    f.role='';f.card=null;f.home=null;f.primary=null;f.other=[];
    relative();
 };
 input('role').onchange=()=>{
    f.role=input('role').value;
    if(f.role)roll();else f.card=null;
    relative();
 };
}
function capturePerson(){
 const f=form,c=f.card,r=read();
 const age=Number(input('age').value);
 const next={...c,name:r.name,age,role:r.job};
 checkRelative(anchor(),next,f.role);
 if([...f.people.values()].some(x=>x.name.toLowerCase()===r.name.toLowerCase()))throw Error('Choose a name no one else in this cast uses.');
 if(age!==c.age){
    for(const pair of [f.primary,...f.other])if(pair?.past){
       if(pair.auto)pair.past=generatePast(f.cfg,person(pair.key),next,familyYears(person(pair.key),next,f.role),pair.kind,f.key);
       else checkPast(pair.past,person(pair.key),next);
    }
 }
 if(c.name!==next.name&&f.home?.autoName)f.home.name='';
 f.card=next;
}
const newHome=k=>k==='home:new'||k==='apartment';
const homeName=address=>(form.card.name.slice(0,46)+'’s '+(address==='apartment'?'apartment':'house'));
function home(){
 const f=form,{cfg}=f,p=anchor();
 const id=f.anchor==='player'?'player':Object.keys(cfg.cast)[familyCards(cfg).findIndex(c=>c.worldKey===f.anchor)];
 const same=homeOf(cfg,id),towns=townKeys(cfg);
 const h=f.home??={address:'',town:same?townAt(cfg,same):townOf(cfg,p),name:'',description:'',autoName:true};
 const choices={'':'Decide later','home:new':'Generate a house',apartment:'Generate an apartment'};
 for(const k of placeKeys(cfg).filter(k=>isAddress(cfg,k))){
    choices[k]=cfg.locations[k]+(k===same?' · with '+p.name:k===homeOf(cfg,'player')?' · your home':'')+(towns.length>1?' · '+townName(cfg,townAt(cfg,k)):'');
 }
 const creating=newHome(h.address);
 if(creating&&!h.name&&h.autoName)h.name=homeName(h.address);
 sheet(head(2,'Where do they live?','Choose a place on the map or create an address with editable rooms.')+tag()+
    sel('address','Home or apartment',choices,h.address)+
    (creating?(towns.length>1?sel('town','Town',Object.fromEntries(towns.map(k=>[k,townName(cfg,k)])),h.town):'')+
       field('name','Place name',h.name,'maxlength="64"')+
       area('description','Description (optional)',h.description,'Leave blank to generate a description for this world.',460)+
       hint('A new home appears when this person joins a scene.'):
       hint(h.address?'They’ll share this address with anyone who already lives here.':'You can give them an address later from their character card.')),
     'fm:relative','fm:history','Connections');
 input('address').onchange=()=>{
    const before=h.address;
    captureHome();
    if(h.address!==before&&h.autoName)h.name='';
    home();
 };
}
function captureHome(){
 const h=form.home,r=read();
 if(r.name!==undefined)h.autoName=r.name===homeName(h.address);
 Object.assign(h,r);
}
function primary(){
 const f=form;
 if(f.primary)return f.primary;
 const years=familyYears(anchor(),f.card,f.role);
 const kind=pastKind('kin:'+f.role);
 return f.primary={key:f.anchor,kind,auto:true,shared:'',notes:'',
   past:generatePast(f.cfg,anchor(),f.card,years,kind,f.key)};
}
function candidates(index=-1){
 const used=new Set([form.anchor,...form.other.filter((_,i)=>i!==index).map(c=>c.key)]);
 return [...form.people].filter(([key])=>!used.has(key));
}
const shared=(p,r)=>area('shared','A shared detail (optional)',r.shared,'A tradition, promise, or something they both remember…',600)+
    (r.key==='player'?'':area('notes','What '+form.card.name+' knows about '+p.name,r.notes,'A private detail only this character should recall…',480));
function capturePrimary(){
 const r=read();
 Object.assign(primary(),{shared:r.shared,notes:r.notes||''});
 if('linkFamily' in r)form.linkFamily=r.linkFamily;
}
function familySuggestions(){
 const f=form;
 return suggestedFamily(f.cfg,f.anchor,f.role,f.card,f.other.map(x=>x.key)).filter(x=>f.people.has(x.key));
}
function coParent(){
 const f=form;
 if(f.anchor==='player'||!parentRole(f.role))return;
 const parents=linksOf(familyCards(f.cfg)).filter(t=>t.kind==='parent'&&t.to===f.anchor&&!t.quiet);
 const pair=candidates().filter(([k])=>parents.some(t=>t.from===k)&&choicesFor(k)['kin:'+(f.card.gender==='Female'?'wife':'husband')]);
 if(pair.length===1)return pair[0];
}
function history(){
 const f=form,p=primary();
 const others=f.other.map((r,i)=>choice('fm:other:'+i,person(r.key).name+(r.key==='player'?' (you)':''),
     choicesFor(r.key)[r.kind]+' · '+pastLabel(r.past),'',icon('edit',17))).join('');
 const spouse=coParent(),suggestions=familySuggestions();
 const knowsPlayer=f.anchor==='player'||f.other.some(r=>r.key==='player');
 sheet(head(3,'Who do they know?',f.scope)+tag()+
    pastButton('fm:past',p.past,'Years with '+anchor().name)+shared(anchor(),p)+
    '<h3>Other connections</h3>'+hint('Give each person a different history. No one gets a phone number automatically.')+
    (suggestions.length?toggle('linkFamily','Connect the rest of the family',!!f.linkFamily,
       suggestions.map(x=>x.role+' of '+x.name).join(' · ')+'. Turn this off for separate histories. Add someone below to set a different connection.'):'')+
    (spouse?btn('fm:marry','Married to '+spouse[1].name+'?','heart','secondary'):'')+
    others+(candidates().length?btn('fm:add','Add someone they know','plus','secondary'):'')+
    (knowsPlayer?'':'<div class="tieNote">'+icon('group',17)+hint('You haven’t met '+f.card.name+' yet. Add yourself above if you know each other.')+'</div>'),
    'fm:backHome','fm:save','Add relative');
}
function contact(){
 const f=form,r=f.contact,p=person(r.key);
 const pick=optionNames(candidates(f.index));
 panel('Another connection','<div class="familyForm tieStack">'+tag()+
   sel('key','Who else do they know?',pick,r.key)+sel('kind','Connection',choicesFor(r.key),r.kind)+
   field('years','Years known before Day 1',r.past?.years??r.years,'min="0" max="'+yearLimit(f.card,p)+'" step="1" inputmode="numeric"','number')+
   hint('0 means less than a year. Maximum '+yearLimit(f.card,p)+' years.')+
   btn('fm:preview',r.past?pastLabel(r.past):'Preview memories','hourglass','secondary')+
   shared(p,r)+(r.key==='player'?'':toggle('quiet','Private connection',!!r.quiet,'Keep the link out of group conversation.'))+
   (f.index>=0?btn('fm:remove','Remove connection','trash','light tieRemove'):'')+'</div>',
   btn('fm:list','Cancel','','secondary')+btn('fm:keep','Keep connection','check','primary'),'fm:list');
 input('key').onchange=()=>{
    f.contact=newContact(input('key').value);
    contact();
 };
}
function newContact(key){
 const f=form,family=viaFriend(key);
 const years=family?Math.min(yearLimit(f.card,person(key)),anchor().age,anchor().playerPast?.years??1):0;
 return {key,kind:family?'friendParent':'familiar',years,shared:'',notes:''};
}
function captureContact(){
 const f=form,r=f.contact,v=read();
 const years=Number(input('years').value);
 if(!input('years').value)throw Error('Enter how many years they’ve known each other.');
 const p=person(r.key);
 if(!r.past||years!==r.past.years||v.kind!==r.kind)r.past=generatePast(f.cfg,p,f.card,years,pastKind(v.kind),f.key+r.key,v.kind==='friendParent'?anchor():null);
 Object.assign(r,v);
}
function editPast(edge,done){
 const f=form;
 openPast({cfg:f.cfg,a:person(edge.key),b:f.card,kind:pastKind(edge.kind),past:edge.past,through:edge.kind==='friendParent'?anchor():null,
    save:past=>{edge.past=past;edge.auto=false;done();},cancel:done});
}
export async function familyAction(key){
 const f=form;
 if(!f||f.busy)return;
 const [,action,arg]=key.split(':');
 try{
   if(action==='cancel'){form=null;return f.cancel();}
   if(action==='reroll'){roll();return relative();}
   if(action==='name'){
      const fresh=generateRelative(f.cfg,anchor(),f.role,f.key,uid());
      input('name').value=fresh.name;
      return;
   }
   if(action==='home'){capturePerson();return home();}
   if(action==='relative'){captureHome();return relative();}
   if(action==='history'){
      captureHome();
      if(newHome(f.home.address)&&!f.home.name)throw Error('Enter a name for this place.');
      return history();
   }
   if(action==='list')return history();
   if(action==='preview'){captureContact();return editPast(f.contact,contact);}
   if(action==='keep'){
      captureContact();
      f.other[f.index<0?f.other.length:f.index]=f.contact;
      return history();
   }
   if(action==='remove'){f.other.splice(f.index,1);return history();}
   capturePrimary();
   if(action==='past')return editPast(primary(),history);
   if(action==='backHome')return home();
   if(action==='marry'){
      const [key,p]=coParent();
      const role=f.card.gender==='Female'?'wife':'husband';
      f.index=-1;
      f.contact={...newContact(key),kind:'kin:'+role,years:familyYears(p,f.card,role)};
      return contact();
   }
   if(action==='add'||action==='other'){
      f.index=action==='add'?-1:Number(arg);
      f.contact=f.index<0?newContact(candidates()[0][0]):structuredClone(f.other[f.index]);
      return contact();
   }
   if(action==='save'){
      f.busy=true;
      try{
        const other=f.other.slice();
        if(f.linkFamily)for(const {key,kind,years} of familySuggestions()){
           const type=kind==='kin:daughter'||kind==='kin:son'||parentRole(kind.slice(4))?'parent':'siblings';
           other.push({key,kind,past:generatePast(f.cfg,person(key),f.card,years,type,f.key+key)});
        }
        const result=familyDesign(f.cfg,{card:f.card,role:f.role,anchor:f.anchor,...f.home,...f.primary,other});
        await f.save(result);
        if(form===f)form=null;
      }finally{f.busy=false;}
   }
 }catch(e){if(form===f)panelAlert(e.message);}
}
