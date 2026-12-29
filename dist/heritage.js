// Explicit story choices. Neither a model reply nor a thought can unlock
// a form, change a memory or disclose someone's nature on its own.
import {add,advance,cast,memory,note,present} from './world.js';
import {selfAware,examineNature,natureName,visibleToPlayer,belief,knownRoots} from './identity.js';

const explain=c=>[c.roots?.beginnings,c.roots?.memory].filter(Boolean).join('. ');
export function revealToPlayer(s,id){
 const pc=s.config.player,p=s.people[id];
 if(!p?.knowsForm||selfAware(s)||!present(s).includes(id))return;
 s.nature={...s.nature,player:'aware'};
 const fact=cast[id].name+' told you what you are. '+natureName(pc)+'.';
 note(s,fact);memory(s,id,'I told the traveler the truth about their nature. '+natureName(pc)+'.','private');
 const why=cast[id].guardian&&pc.roots?.beginnings?' '+pc.roots.beginnings+'.':'';
 return '“You’re '+article(natureName(pc)) +'.'+why+' I wanted you to hear it from me.”';
}
const article=name=>(/^[aeiou]/i.test(name)?'an ':'a ')+name;
// An unfinished "what am I..." or "what are you..." is usually a
// question about an activity, a relationship or a choice. Only a direct
// question about identity may change someone's knowledge.
function identityWords(text){
 return text.trim().replace(/^[“"]([^”"]+)[”"]$/,'$1')
   .replace(/“[^”]*”|"[^"]*"|\*[^*]*\*/g,' ').replace(/\s+/g,' ').trim();
}
export function asksPlayerNature(text){
 const line=identityWords(text);
 return /\b(?:what (?:exactly |really |on earth )?am i|tell me what i am)(?:,? (?:really|exactly|truly))?(?=\s*(?:$|[.!?…]))/.test(line)||
   /\b(?:what (?:species|race|kind of creature) am i|my true (?:form|nature)|truth about (?:me|my origins))\b/.test(line);
}
function asksTheirNature(text){
 return /\bwhat (?:exactly |really |on earth )?are you(?:,? (?:really|exactly|truly))?(?=\s*(?:$|[.!?…]))/.test(text)||
   /\b(?:your true (?:form|identity|nature)|your real identity|what (?:species|race|kind of creature) are you)\b/.test(text)||
   /\bare you (?:really )?(?:a |an )?(?:dragon|kitsune|human|vampire|werewolf|demon|spirit)(?=\s*(?:$|[.!?…,]|or\b|after all\b))/.test(text);
}
export function heritageReply(s,id,text){
 text=identityWords(text);
 const c=cast[id],p=s.people[id],pc=s.config.player,r=knownRoots(s,id);
 if(!selfAware(s)&&p.knowsForm&&asksPlayerNature(text))return revealToPlayer(s,id);
 if(!selfAware(s)&&c.guardian&&pc.roots&&/\b(?:my parents|adopted|where did i come from|my childhood|my birth|how did you find me)\b/.test(text)){
   const first=pc.roots.memory||'The day you came home';
   return '“'+first+'. That’s the part I remember most.'+(p.knowsForm?' There’s something else I could tell you, if you want to know what you are.':pc.roots.truth==='They suspected something'?' Something always felt unusual, but I never found out why.':' I don’t know what came before that.')+'”';
 }
 if(r&&/\b(your childhood|your past|who raised you|your parents|grow up|were you adopted|first memory|your memories|where were you born)\b/.test(text)){
   const story=[r.guardians&&'Who raised me? '+r.guardians,r.memory&&'My earliest memory? '+r.memory,r.token&&r.token!=='No keepsake'&&'I still remember something else. '+r.token].filter(Boolean).join('. ');
   if(story)return '“'+story+'.'+(!selfAware(s,id)?' I wish I could tell you more.':'')+'”';
 }
 if(!c.hidden||!asksTheirNature(text))return;
 if(!selfAware(s,id))return belief(s,id)==='suspects'?'“I thought I knew. Something happened that I can’t explain.”':'“I’m '+article(c.form||'human')+'. Why do you ask?”';
 if(!visibleToPlayer(s,id))return '“I’d rather keep that between us. Can we talk in private?”';
 return '“I’m '+article(natureName(c))+'. You can ask me about it.”';
}
export function investigate(s,id){
 if(s.pendingCheck||s.invite||s.trip)return false;
 if(id!=='player'&&!present(s).includes(id))return false;
 const c=id==='player'?s.config.player:cast[id];
 if(!c?.hidden)return false;
 let line;
 if(!selfAware(s,id)){
   const result=examineNature(s,id);
   line=result.line;
   if(id!=='player'){
     memory(s,id,line,'private');
     add(s,'narrator',line,{literal:true});
     add(s,id,result.stage==='aware'?'“All those little things… they finally make sense. Thank you for staying with me.”':'“You saw it too, didn’t you? I thought it was just me.”',{literal:true});
   }else add(s,'narrator',line,{literal:true});
 }else if(id!=='player'&&!visibleToPlayer(s,id)){
   const p=s.people[id];
   if(p.trust<35||p.anger>=15){
     add(s,id,'“Can you give me a little more time? I’m not ready to talk about that.”',{literal:true});
     return true;
   }
   p.revealed=true;
   line=c.name+' trusted you with a secret. '+natureName(c)+'.';
   memory(s,id,'I chose to reveal my true nature to the traveler in private. '+natureName(c)+'.','private');
   add(s,id,'“Just between us… I’m '+article(natureName(c))+'. '+(explain(c)||'I hope you’ll keep that to yourself')+'.”',{literal:true});
 }else return false;
 note(s,line);advance(s,1,false);return true;
}

