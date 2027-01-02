import {fold} from './regions.js';
import {kinOf} from './addressing.js';
import {nameHint,seedOf} from './names.js';
import {spokenNames} from './spoken-names.js';
import {familyConfig,worldKey,seedConnections} from './cast-links.js';
import {generateAcquaintance,generateRelative,familyDesign,familyTypes} from './family.js';
import {roleKey} from './map.js';
import {townOf} from './locality.js';
import {introduce} from './encounters.js';
import {castLimit} from './world-cast.js';
import {activate} from './settings.js';
import {audible} from './performance.js';

export const createFromNames=s=>!!s.config.atlas&&(s.createFromNames??s.config.encounters==='natural');
const playerRelation={friends:'friend',best:'friend',childhood:'friend',allies:'ally',rivals:'rival',mentor:'ally'};
const jobs={classmate:'Classmate',teacher:'Teacher',professor:'Professor',coach:'Coach',healer:'Healer',
   captain:'Captain',boss:'Manager',manager:'Manager'};
const connection=(from,to,kind,quiet)=>({from,to,kind,quiet,shared:'',knows:'',knownBy:''});

function applyProfession(card,job,title){
 if(job&&!['man','woman','boy','girl','guy'].includes(job))card.role=job[0].toUpperCase()+job.slice(1);
 else if(jobs[title])card.role=jobs[title];
}
function siblingAge(anchor,age,order){
 if(order==='twin')return anchor.age;
 if(order==='elder'||order==='older')return Math.max(anchor.age+1,age);
 if(order==='younger')return Math.min(anchor.age-1,age);
 return age;
}

function design(s,mention,quiet){
 const {config:cfg}=s,{name,anchor,relative,kind,title,job}=mention;
 const original=anchor==='player'?cfg.player:cfg.cast[anchor];
 if(!original)return;
 const owner=anchor==='player'?'player':worldKey(anchor,original);
 const seed=[cfg.populationSeed??cfg.title,owner,name?fold(name):relative].join('|');
 const gender=mention.identity==='her'||['woman','girl'].includes(job)?'Female':
   mention.identity==='his'||['man','boy','guy'].includes(job)?'Male':
   nameHint(cfg,original,name)||(seedOf(seed)%2?'Female':'Male');
 const key='mention-'+seedOf(seed).toString(36);
 if(Object.values(cfg.cast).some(c=>c.worldKey===key))return;
 if(relative){
   const role=relative==='cousin'?(gender==='Female'?'cousinF':'cousinM'):relative;
   if(!Object.hasOwn(familyTypes(original),role))return;
   const card=generateRelative(cfg,original,role,key,seed);
   if(name)card.name=name;
   if(role==='sister'||role==='brother')card.age=siblingAge(original,card.age,mention.order);
   applyProfession(card,job,title);
   card.generated=true;
   const result=familyDesign(familyConfig(s),{card,role,anchor:owner});
   return {card:result.card,links:result.links.map(link=>({...link,quiet}))};
 }
 const basis={...original,age:Math.min(55,original.age)};
 const card=generateAcquaintance(cfg,basis,gender,key,seed);
 Object.assign(card,{name,generated:true,sharedNumber:false,relation:'stranger',history:'',
   base:roleKey(cfg,'work',townOf(cfg,original))||''});
 applyProfession(card,job,title);
 const links=[];
 if(kind){
    if(anchor==='player'){
       card.relation=playerRelation[kind]||'familiar';
       card.history='I am '+s.name+'’s '+title+'.';
    }else links.push(kind==='mentor'?connection(key,owner,kind,quiet):connection(owner,key,kind,quiet));
 }
 return {card,links};
}

// The speaker may give a name later. Keep the original family link and
// world identity, and preserve user edits and in-person introductions.
function knownRelative(s,{anchor,name,relative},corrections){
 if(!relative)return false;
 const matches=Object.keys(s.people).filter(id=>kinOf(s,anchor,id)===relative);
 if(!matches.length)return false;
 if(!name)return true;
 const guessed=matches.filter(id=>s.people[id].mentioned?.generatedName);
 if(guessed.length===1){
    const id=guessed[0],p=s.people[id],c=s.config.cast[id];
    if(!p.seen&&!p.number&&!p.visit&&p.mentioned.generatedName===c.name){
       corrections.push({id,from:c.name,to:name,key:c.worldKey});
       s.config={...s.config,cast:{...s.config.cast,[id]:{...c,name}}};
       activate(s.config);
       return true;
    }
 }
 return relative==='mother'||relative==='father';
}

// New people have their own schedules and bonds. They are never added to
// the audience of the line that first mentioned them.
export function recordNames(s,words,by,witnesses,quiet=false,channel=null,row,corrections=[]){
 if(!createFromNames(s)||!words||!s.scene)return [];
 const found=spokenNames(s.config,by,words);
 const created=[];
 for(const mention of found){
    if(mention.identity&&!mention.relative){
       // “Her name is …” can clarify one recent relative in this
       // conversation. Never use another speaker’s private reference.
       const candidates=Object.entries(s.people).filter(([id,p])=>{
          const x=p.mentioned;
          return x?.generatedName===s.config.cast[id].name&&x.by===by&&x.channel===(channel||'room')&&
             x.anchor===by&&s.turn-x.turn<=2&&s.time-x.at<=15&&
             (mention.identity==='their'||s.config.cast[id].gender===(mention.identity==='her'?'Female':'Male'));
       });
       if(candidates.length===1)mention.relative=candidates[0][1].mentioned.title;
    }
    if(knownRelative(s,mention,corrections)||Object.keys(s.config.cast).length>=castLimit)continue;
    let result;
    try{result=design(s,mention,quiet);}catch{
       // A relationship that cannot fit this family must not lose a reply.
       continue;
    }
    if(!result)continue;
    const {card,links}=result;
    for(const listener of new Set([...witnesses,by])){
       if(listener==='player'||!s.people[listener])continue;
       const key=worldKey(listener,s.config.cast[listener]);
       if(!links.some(x=>x.from===key||x.to===key))links.push(connection(key,card.worldKey,'aware',quiet));
    }
    const id=introduce(s,card,{source:'mention'});
    if(!id)break;
    seedConnections(s,links,[id]);
    s.people[id].mentioned={by,at:s.time,turn:s.turn,channel:channel||'room',anchor:mention.anchor,title:mention.title||''};
    if(!mention.name)s.people[id].mentioned.generatedName=card.name;
    created.push(id);
 }
 if(row&&created.length)row.mentionedIds=created;
 return created;
}

// Only the last successful performance can be replaced. Release seats
// owned by that take, including reciprocal ties. Keep a person who has
// already been edited, independently encountered or carried into play.
function retireTake(s,r,row){
 const batch=r.newcomers;
 if(!batch)return;
 delete r.newcomers;
 delete row.mentionedIds;
 if(batch.turn!==s.turn||batch.time!==s.time)return;
 const cast={...s.config.cast};
 let changed=false;
 for(const {id,from,to,key} of batch.corrections||[]){
    const c=cast[id];
    if(c?.worldKey===key&&c.name===to&&s.people[id]?.mentioned?.generatedName===from){
       cast[id]={...c,name:from};changed=true;
    }
 }
 for(const {id,key,stamp} of batch.members){
    const c=cast[id],p=s.people[id];
    if(!c?.generated||c.worldKey!==key||p?.mentioned?.by!==r.id||
       p.seen||p.visit||p.number||p.familiarity||p.pins?.length||p.arrangements?.length||p.life.meeting||
       seedOf(JSON.stringify(c))!==stamp)continue;
    delete cast[id];delete s.people[id];delete s.scene.arcs[id];changed=true;
    for(const other of Object.values(s.people)){
       delete other.life.contacts[id];
       if(other.life.connections)delete other.life.connections[id];
       if(other.castTies)delete other.castTies[id];
    }
 }
 if(changed){
    s.config={...s.config,cast};activate(s.config);
 }
}

function spokenLine(row){
 return row.channel==='text'?row.text:audible(row).replace(/\*[^*]*\*|\([^)]*\)/g,' ');
}

// An opening is spoken once. A ringing call and the narrator's description
// are not utterances. Only a delivered line has a speaker and an audience.
export function openingNames(s,row,witnesses){
 recordNames(s,spokenLine(row),row.who,witnesses,!!row.channel,row.channel,row);
}

export function replyNames(s,r,row){
 if(!row?.text||row.delivery||r.shown)return;
 retireTake(s,r,row);
 const speech=spokenLine(row);
 const seen=r.groupId?s.phone?.groups?.find(g=>g.id===r.groupId)?.messages.find(m=>m.no===row.groupNo)?.seen:r.witnesses;
 const corrections=[];
 const added=recordNames(s,speech,r.id,seen||[],!!r.quiet,r.channel,row,corrections);
 if(added.length||corrections.length){
    const members=added.map(id=>{
       const card=s.config.cast[id];
       return {id,key:card.worldKey,stamp:seedOf(JSON.stringify(card))};
    });
    r.newcomers={turn:s.turn,time:s.time,members,corrections};
 }
}
