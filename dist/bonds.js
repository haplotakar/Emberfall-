import {core,reserve} from './blood.js';
// Relationship-specific affordances. Recompute these from the current
// timeline on every decision and at delivery. A stale invitation never
// survives a breakup, a new boundary, a change of route or a rejection.
import {eligible} from './romance.js';
import {relationshipHealth} from './relationship-health.js';
import {feelings} from './feelings.js';
import {everyday,actions,recordDecision,reasons} from './decision-log.js';

export function bondMode(s,id){
 const p=s.people[id];
 if(p.spaceRequested)return 'space';
 if(p.relation==='family')return 'family';
 const romantic=eligible(s,id);
 if(p.dating&&romantic)return 'partner';
 if(p.relation==='ex'||p.endedAt!=null&&!p.dating)return 'ex';
 if(p.confessed&&romantic)return 'waiting';
 if(p.rejected)return 'friend';
 if(p.relation==='rival')return 'rival';
 if(['friend','ally','partner'].includes(p.relation))return 'friend';
 return 'acquaintance';
}
export const bondNames={partner:'Partners',friend:'Friends',family:'Family',ex:'Former partners',rival:'Rivals',acquaintance:'Getting acquainted',waiting:'Waiting for your answer',space:'Giving you space'};
export function relationshipChanged(s,id,key){
 const p=s.people[id];
 if(!p?.life)return;
 if(s.outreach?.id===id)delete s.outreach;
 if(p.life.decisions)delete p.life.decisions.intent;
 if(p.relationshipTalk)delete p.relationshipTalk.open;
 if(key==='part'||key==='respect')delete p.loveDeclaredAt;
 if(key==='together'){
   p.affection=Math.max(p.affection,24);
   p.togetherSince=s.time;
   delete p.endedAt;
   delete p.hurts;
   delete p.spaceRequested;
 }else if(key==='part'){
   p.endedAt=s.time;
   releaseExclusive(s,id);
   delete p.breach;delete p.hurts;
   if(p.relationshipTalk){p.relationshipTalk.answers={};delete p.relationshipTalk.reopen;}
   delete p.togetherSince;delete p.marriedAt;delete p.engagedAt;
   p.relation='ex';
 }else if(key==='distance')p.spaceRequested=true;
 else if(key==='resume')delete p.spaceRequested;
 recordDecision(s,id,{option:key,why:key==='askOut'?'feelings':key==='together'||key==='resume'?'mutual':'boundary'});
}
// Interpret only an explicit request from the player. Do not turn a line
// from a story, a private thought, an action or a question into consent.
export function contactBoundary(s,id,spoken){
 const p=s.people[id];
 const line=spoken.trim().toLowerCase().replaceAll('’',"'").replace(/^(?:(?:please|hey|sorry)[, ]+)+/,'');
 if(!p.spaceRequested&&/^(?:i need (?:some |a little )?space(?: from you)?|give me (?:some |a little )?space|leave me alone|(?:don't|do not|stop) (?:contact|contacting|text|texting|call|calling|messaging) me)(?: for (?:now|a while))?[.!, ]*$/.test(line)){
    relationshipChanged(s,id,'distance');return 'space';
 }
 if(p.spaceRequested&&/^(?:we can talk again|i'm ready to talk(?: again)?|you can (?:contact|call|text|message) me again|let's talk again)[.! ]*$/.test(line)){
    relationshipChanged(s,id,'resume');return 'resume';
 }
}
const offers=reserve(21*4);
const modes=['space','ex','waiting','partner','family','friend','rival','acquaintance'];
export function relationshipOptions(s,id,state){
 const p=s.people[id],mode=bondMode(s,id);
 if(!p.met||mode==='space')return [];
 const d=p.life.decisions,t=s.time,date=p.relationshipTalk?.answers?.date;
 const {meters:m,moods}=state||feelings(s,id);
 const health=relationshipHealth(s,id);
 const strained=moods.some(e=>['missed','ownBroken','broken','slight'].includes(e.kind));
 const tender=moods.some(e=>e.kind==='vulnerability');
 const confidential=p.promises?.some(a=>a.status==='open'&&a.kind==='confidence');
 const upcoming=p.promises?.some(a=>a.status==='open'&&a.by==='npc'&&a.kind==='promise'&&a.revisit!=null);
 const dateAllowed=!['later','no','counter'].includes(date?.status)||date.status==='later'&&t-date.at>=3*1440;
 const flags=(health.discuss?1:0)|(strained?2:0)|(tender?4:0)|(confidential?8:0)|(upcoming?16:0)|
    (p.endedAt==null||t-p.endedAt<7*1440?32:0)|(p.relationshipTalk?.reopen?64:0)|
    (p.togetherSince!=null&&t-p.togetherSince<2*1440?128:0)|(dateAllowed?256:0)|(s.scene?.dynamic==='poly'?512:0)|
    (t-(p.lastContact??t)>1440?1024:0)|(d?.latest&&t-d.completedAt<1440?2048:0);
 if(core.ember_bonds(offers,21,modes.indexOf(mode),flags,m.trust,p.trust,p.anger,m.resentment,m.curiosity))
   throw Error('Unable to weigh relationship options.');
 const data=new Uint32Array(core.memory.buffer,offers,21),items=[];
 for(let i=1;i<=data[0];i++){
   const v=data[i];items.push({code:v&255,weight:(v>>>8)&255,why:reasons[v>>>16]});
 }
 return items;
}
// Intent hints describe the choice. They never supply a roleplay line to
// an AI, assert that the player agreed or make an appointment on their own.
const invites={
 date:['Ask about a date that suits the two of you. Leave the time and answer open.','Would you be up for a date, just the two of us?'],
 ritual:['Suggest one small everyday ritual as a couple.','Want to start having breakfast together once in a while?'],
 future:['Ask what they would like to do together in the future. Assume no commitments.','Is there somewhere you want us to go together someday?'],
 thoughtful:['Find out what small treat your partner might enjoy. You have not bought anything.','I had a little idea. Do you like surprises?'],
 reassure:['Check in gently. They can decline.','I’ve got time to listen if you feel like talking.'],
 repair:['Approach the tension gently. Own your part. Do not assume forgiveness or blame.','I’ve been thinking about us. Can we talk when you’re ready?'],
 friend:['Suggest a low-pressure outing as friends.','Feel like getting out for a walk together sometime?'],
 family:['Check in as family. Keep it casual and caring.','Have you had a chance to eat? I wanted to see how you’re doing.'],
 rival:['Offer a friendly challenge without inventing a previous contest.','Up for a little competition? You pick the rules.'],
 buddy:['Offer practical help without assuming they need it.','I’ve got a little free time. Anything I can lend a hand with?'],
 interest:['Find one thing you might have in common. Leave them room to reply.','What have you been doing for fun lately?'],
 checkBoundaries:['Ask gently what would make the relationship comfortable for both of you.','How are you feeling about the pace of things between us?'],
 celebrate:['Share your own recent success. Let it stand on its own.','I finally finished something I’ve been working on. Want to hear about it?'],
 stayClose:['Ask how your partner would like to keep in touch.','I miss hearing about your day. Could we make a little time for that?']
};
export function bondIntent(s,id){
 const p=s.people[id],intent=p.life?.decisions?.intent;
 if(!intent||s.time-intent.at>2*1440||s.time-intent.at<45||!invites[actions.get(intent.code)?.key])return;
 if(intent.code===everyday.repair.code&&!relationshipHealth(s,id).discuss)return;
 return relationshipOptions(s,id).some(o=>o.code===intent.code)?intent.code:undefined;
}
export function invitation(code,builtin=false){
 return invites[actions.get(code)?.key]?.[builtin?1:0];
}
export function discreet(s,id){
 const p=s.people[id],answers=p?.relationshipTalk?.answers;
 return !!p?.dating&&(answers?.private?.status==='yes'||
   s.scene?.arcs?.[id]==='Secret relationship'&&answers?.public?.status!=='yes');
}
// Changing a card is an explicit director override. Release any superseded
// exclusivity agreement without rewriting the historical conversation.
export function releaseExclusive(s,id){
 if(!s.exclusiveWith||s.exclusiveWith!==id)return;
 const talk=s.people[id]?.relationshipTalk;
 if(talk?.answers)delete talk.answers.exclusive;
 delete s.exclusiveWith;
}
export function bondContext(s,id,privateTurn){
 const p=s.people[id],mode=bondMode(s,id);
 if(mode==='space')return 'They asked for space. Respect that boundary. Answer only what they choose to bring up.';
 if(mode==='ex')return 'You are former partners. Do not speak as if still together or assume reconciliation.';
 if(privateTurn&&!p.dating&&!p.rejected&&p.loveDeclaredAt!=null)return 'You told them you are in love with them. You have not agreed to start dating. An invitation still needs an answer.';
 if(mode==='waiting')return 'You have expressed interest. Let them decide. They have not agreed to date.';
 if(mode==='partner'){
    if(!privateTurn&&discreet(s,id))return 'Keep your relationship private around others. Speak as a friend and save personal matters for later.';
    if(relationshipHealth(s,id).discuss||p.anger>=12||feelings(s,id).meters.resentment>=8)return 'You are partners with unresolved tension. Be honest, without forcing a reconciliation.';
    if(p.marriedAt!=null)return 'You are married to each other. Remember your shared history. Marriage does not decide either person’s next choice.';
    if(p.engagedAt!=null)return 'You are engaged to be married. The wedding has not yet happened.';
    return p.togetherSince!=null&&s.time-p.togetherSince<2880?
      'You both agreed to start dating recently. You are together. Let the new relationship find its pace.':
      'You are partners. Familiar gestures and everyday plans are possible. Ask before committing both of you.';
 }
 if(p.rejected)return 'They chose friendship. Respect that. Do not resume courtship.';
}

