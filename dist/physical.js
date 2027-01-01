// Temporary, visible facts. No inventory, clothing ownership, consent,
// private thoughts, or movement can be granted by model prose.
import {areaKey} from './rooms.js';
export const postures={standing:'Standing',sitting:'Sitting',kneeling:'Kneeling',lying:'Lying down',crouching:'Crouching',leaning:'Leaning'};
export const attributes={spot:'Position',holding:'In hand',doing:'In progress',wear:'Visible detail',face:'Expression'};
const fresh=(s,record)=>record?.place===s.place&&record.room===areaKey(s)&&!s.trip;
const keyOk=(s,id)=>id==='player'||Object.hasOwn(s.people,id)&&Object.hasOwn(s.config.cast,id);
const tidy=(value,n=80)=>String(value||'').replace(/\s+/g,' ').trim().slice(0,n);
const allowed=(s,here,id)=>keyOk(s,id)&&(id==='player'||here.includes(id));
const setPlace=s=>({place:s.place,room:areaKey(s),poses:{}});
export function validPhysical(s){
 const record=s.physical;
 if(record==null)return true;
 if(!record.poses||typeof record.poses!=='object'||Array.isArray(record.poses)||typeof record.place!=='string'||typeof record.room!=='string')return false;
 return Object.entries(record.poses).every(([id,p])=>keyOk(s,id)&&p&&typeof p==='object'&&!Array.isArray(p)&&
   Object.entries(p).every(([k,v])=>{
    if(['near','touch'].includes(k))return typeof v==='string'&&v!==id&&keyOk(s,v);
    if(['faceAt','doingAt'].includes(k))return Number.isSafeInteger(v)&&v>=0;
    if(k==='posture')return typeof v==='string'&&Object.hasOwn(postures,v);
    return Object.hasOwn(attributes,k)&&typeof v==='string'&&v.length<=80;
   }));
}
export function reconcilePhysical(s,here){
 if(!s.physical)return;
 if(!fresh(s,s.physical)){delete s.physical;return;}
 const poses=s.physical.poses;
 for(const [id,p] of Object.entries(poses)){
   if(!allowed(s,here,id)){delete poses[id];continue;}
   if(!allowed(s,here,p.near))delete p.near;
   if(!allowed(s,here,p.touch))delete p.touch;
   if(!p.face||s.time-(p.faceAt??0)>4){delete p.face;delete p.faceAt;}
   if(!p.doing||s.time-(p.doingAt??0)>90){delete p.doing;delete p.doingAt;}
   if(!Object.keys(p).length)delete poses[id];
 }
 if(!Object.keys(poses).length)delete s.physical;
}
const label=(s,id)=>id==='player'?s.config.player.name:s.config.cast[id]?.name;
function atName(s,ids,line,self,target){
 const candidates=ids.filter(id=>id!==self);
 if(self!=='player'&&/\b(?:you|your|the player)\b/i.test(line))return 'player';
 const match=name=>name&&(' '+line.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ').includes(' '+name.toLowerCase()+' ');
 const named=candidates.filter(id=>match(label(s,id)));
 if(named.length===1)return named[0];
 const short=candidates.filter(id=>match(label(s,id)?.split(' ')[0]));
 if(short.length)return short.length===1?short[0]:undefined;
 if(/\b(?:her|his|their|him|them|you|your)\b/i.test(line))return candidates.includes(target)?target:undefined;
}
function release(poses,id,move=false){
 for(const [who,p] of Object.entries(poses)){
   if(who===id||p.touch===id)delete p.touch;
   if(move&&(who===id||p.near===id))delete p.near;
 }
}
export function setPose(s,here,id,fields){
 if(s.trip||!allowed(s,here,id))throw Error('They are no longer in this room.');
 reconcilePhysical(s,here);
 const poses=(s.physical??=setPlace(s)).poses,p={};
 release(poses,id,true);
 if(Object.hasOwn(postures,fields.posture))p.posture=fields.posture;
 for(const k of ['near','touch'])if(fields[k]&&id!==fields[k]&&allowed(s,here,fields[k]))p[k]=fields[k];
 if(p.touch)release(poses,p.touch);
 for(const k of Object.keys(attributes))if(tidy(fields[k]))p[k]=tidy(fields[k]);
 if(p.face)p.faceAt=s.time;
 if(p.doing)p.doingAt=s.time;
 poses[id]=p;reconcilePhysical(s,here);
}
const starters=[
 ['sitting',/^(?:sit(?:s|ting)?|sat|take[sn]? a seat|settle[sd]? (?:down|into)|sank into|perch(?:es|ed)? on)\b/],
 ['standing',/^(?:stand(?:s|ing)?|stood|rise[sn]?|rose|get[s]? up|got up|step[s]? (?:away|back|aside)|walk[s]? (?:away|over|to))\b/],
 ['kneeling',/^(?:kneel(?:s|ing)?|knelt|drop[s]? to (?:my|her|his) knees)\b/],
 ['lying',/^(?:lie[s]? (?:down|back|on)|lying (?:down|back|on)|lay[s]? down on|recline[sd]?)\b/],
 ['crouching',/^(?:crouch(?:es|ing|ed)?|squat[s]?)\b/],
 ['leaning',/^lean(?:s|ing|ed)? (?:against|on)\b/]
];
const gesture=/^(smile[sd]?|grin(?:s|ned)?|frown(?:s|ed)?|blush(?:es|ed)?|laugh(?:s|ed)?|scowl(?:s|ed)?|beam(?:s|ed)?|wince[sd]?|look[s]? (?:worried|upset|surprised|away)|wipe[s]? (?:her|his|my) eyes)\b/;
const indirect=/^(?:don t|don't|doesn't|never|not|want|might|would|could|should|will|can|almost|try|tries|start[s]? to|pretend|imagine|refuse|hope|plan|ask|if |when |while |you )/;
function clause(s,poses,here,id,raw,target){
 let line=tidy(raw.replace(/^\W*(?=\w)/,''),220);
 const self=label(s,id)||'';
 for(const name of [self,self.split(' ')[0]]){
   if(name&&line.toLowerCase().startsWith(name.toLowerCase()+' '))line=line.slice(name.length).trim();
 }
 line=line.replace(id==='player'?/^(?:i am |i['’]m |i |my character )/i:/^(?:she |he |i |they )/i,'').replace(/^(?:(?:slowly|gently|carefully|quietly|then|finally|softly|now|still|quickly|shyly|nervously|is|am|was) )+/i,'').trim();
 const lower=line.toLowerCase().replaceAll('’',"'");
 if(!lower||indirect.test(lower)||/\b(?:secret|whisper\w*|password|private\w*|confid\w*|thinks?|thoughts?)\b/.test(lower)||/\b(?:if|unless|instead of|imagining|thinking about)\b/.test(lower))return;
 const p=poses[id]??={};
 const other=atName(s,['player',...here],line,id,target);
 const near=/\b(?:beside|near|next to|opposite|against|close to|by|across from)\b/.test(lower);
 const pose=starters.find(([,re])=>re.test(lower));
 if(pose){
   if(pose[0]==='standing'||near&&other&&p.near&&p.near!==other||/\b(?:over to|away|across the room)\b/.test(lower))release(poses,id,true);
   p.posture=pose[0];
   const where=line.match(/\b((?:at|in|by|against|on|under|behind|near|into) (?:the|a|an|my|this|that) [^,.;!?]{1,46})/i);
   if(where&&!other)p.spot=tidy(where[1]);
   else if(pose[0]==='standing'||other)delete p.spot;
 }
 if((pose||/^(?:move[s]?|scoot[s]?|step[s]?|slide[s]?|shift[s]?|edge[s]?)\b/.test(lower))&&near&&other)p.near=other;
 if(/^(?:move[s]? away|back[s]? (?:off|away)|pull[s]? away|leave[s]?|step[s]? away|let[s]? go|release[sd]?|drop[s]? (?:his|her|their|your) hand|withdraw[s]?|break[s]? (?:the )?(?:hug|embrace)|stop[s]? holding|unlace[s]?)\b/.test(lower))release(poses,id,/away|back|leave/.test(lower));
 else if(/^(?:hold[s]?|holding|held|take[s]?|took|grip[s]?|squeeze[s]?|grasp[s]?|reach(?:es)? for|lace[s]?|intertwine[s]?)\b.*\b(?:hand|hands|fingers)\b/.test(lower)){
   // An offer is not proof that the other person accepted.
   if(other&&!/^reach|^hold[s]? out|^take[s]? out/.test(lower)){
     release(poses,id);release(poses,other);p.touch=other;
   }
 }else if(/^(?:set[s]? |put[s]? |place[sd]? |drop[s]? |putting |setting |hand[s]? |return[s]? |pocket[s]? |tuck[s]? |give[s]? |pass(?:es)? )/.test(lower)&&
     (/\b(?:down|away|aside|back|on|onto|in|into|to)\b/.test(lower)||/^(?:drop|hand|pocket|pass|give)/.test(lower))){
   const noun=p.holding?.split(' ').at(-1)?.toLowerCase();
   if(!noun||lower.includes(noun)||/\b(?:it|them)\b/.test(lower))delete p.holding;
 }else{
   const grab=line.match(/^(?:pick(?:s|ed|ing)? up|grab(?:s|bed)?|hold(?:s|ing)?|held|carry|carries|carrying|take[s]? out|pull[s]? out|lift[s]?|raise[s]?|clutch(?:es)?|take[s]? (?:a|the|my|her|his))\s+(.{1,62})/i);
   if(grab&&!other&&!/\b(?:gaze|eyes|breath|voice|head|chin|eyebrow|seat|step|arm|hand|hands|fingers|shoulder|sleeve|hair|look|sip|drink|bite|turn|moment|deep|closer|attention|smile|ground|back)\b/i.test(grab[1])){
     p.holding=tidy(grab[1].split(/\s+(?:from|towards?|with|to|as|in|off|against)\s+|[,;]/i)[0].replace(/^(?:a|an|the|my|her|his) /i,''));
   }
 }
 if(/^(?:begin[s]?|start[s]?|continue[s]?|keep[s]?|resume[s]?)\s+/.test(lower)){
   p.doing=tidy(line.replace(/^\S+\s+(?:to\s+)?/,''));p.doingAt=s.time;
 }else if(/^(?:stop[s]?|finish(?:es|ed)?|complete[sd]?|pause[sd]?|abandon[sd]?|give[s]? up|end[s]?|done)\b/.test(lower)){delete p.doing;delete p.doingAt;}
 if(gesture.test(lower)){p.face=lower.match(gesture)[0];p.faceAt=s.time;}
 if(/^(?:stop[s]? (?:smiling|laughing)|relax(?:es)? (?:my|her|his) face|expression clears)\b/.test(lower))delete p.face;
 if(/^(?:put[s]? on|take[s]? off|remove[sd]?|slip[s]? (?:into|on|out of)|roll[s]? up|unbutton[s]?|zip[s]? up|tie[s]? (?:my|her|his) hair)\b/.test(lower)&&
    /\b(?:glasses|jacket|coat|shoes|boots|hat|scarf|gloves|sleeves|sweater|hood|hair|blazer|apron|mask|cap)\b/.test(lower))p.wear=tidy(line);
}
export function observeBody(s,here,id,actions,target){
 if(!actions.length||s.trip||!allowed(s,here,id))return;
 reconcilePhysical(s,here);
 const poses=(s.physical??=setPlace(s)).poses;
 for(const action of actions)for(const part of action.replace(/“[^”]*”|"[^"]*"/g,' ').split(/[.!?;\n]+|,\s+(?:and )?|\s+(?:and then|then|and)\s+/i))clause(s,poses,here,id,part,target);
 reconcilePhysical(s,here);
}
export function physicalReply(s,r,here,beats,first=true){
 if(r.incidentTag&&r.quiet)return;
 if(r.channel||r.departed||r.enRoute||s.trip||s.place!==r.place||areaKey(s)!==r.room||!here.includes(r.id))return;
 // A re-take replaces the actor's previous movements, even after reopening.
 if(!first&&r.stageBefore!==undefined){
   if(r.stageBefore)s.physical=structuredClone(r.stageBefore);
   else delete s.physical;
   reconcilePhysical(s,here);
 }else if(first)r.stageBefore=s.physical?structuredClone(s.physical):null;
 observeBody(s,here,r.id,(beats||[]).filter(b=>b.kind==='action').map(b=>b.text),'player');
}
export function physicalFacts(s,here,names=id=>label(s,id)){
 if(!fresh(s,s.physical))return;
 const result=[];
 for(const [id,p] of Object.entries(s.physical.poses)){
   if(!allowed(s,here,id))continue;
   const {near,touch,faceAt,doingAt,...value}=p;
   if(near&&allowed(s,here,near))value.beside=names(near);
   if(touch&&allowed(s,here,touch))value.holdingHandsWith=names(touch);
   if(s.time-(faceAt??0)>4)delete value.face;
   if(s.time-(doingAt??0)>90)delete value.doing;
   if(Object.keys(value).length)result.push({person:names(id),...value});
 }
 return result.length?result.slice(0,10):undefined;
}
