// Mood is not evidence of a pattern. One long argument, a bad workday,
// jealousy, a missed connection and ordinary silence cannot add up to a
// reason to question the relationship.
export const majorReasons={
 exclusive:'A confirmed breach of an exclusivity agreement',
 confidence:'A major betrayal of a confidence',
 deception:'A serious deception',
 danger:'Being deliberately put in danger',
 agreement:'A serious breach of an agreed boundary'
};
const day=1440;
export function registerIncident(p,t,kind){
 const weight=kind==='slight'?3:kind==='broken'?4:0;
 const care=kind==='apology'?3:kind==='kept'?3:kind==='met'||kind==='support'?2:kind==='kindness'?1:0;
 if(!weight&&(!care||!p.hurts?.length&&!p.breach))return;
 const items=(p.hurts||[]).filter(e=>t-e.at<day*14);
 if(weight){
   const last=items.at(-1);
   if(last&&t-last.at<720){
      if(last.units<weight){last.units=weight;last.kind=kind;}
   }else items.push({at:t,kind,units:weight});
 }else{
   if(kind==='kindness'&&t-(p.lastCare??-day)<day)return;
   if(kind!=='kindness'||!p.breach)p.lastCare=t;
   if(items.length){
      const target=kind==='apology'?items.at(-1):items[0];
      target.units-=care;
      if(target.units<=0)items.splice(items.indexOf(target),1);
   }
 }
 if(items.length)p.hurts=items.slice(-24);else delete p.hurts;
}
// Only a direct disclosure to the person concerned or an explicit entry by
// the player establishes a major event. A narrator, bystander, suspicion,
// shown text or model output cannot declare someone guilty.
export function recordBreach(s,id,kind,source='director'){
 const p=s.people[id];
 if(!p?.dating||p.rejected||p.noRomance||!Object.hasOwn(majorReasons,kind)||p.breach||
    kind==='exclusive'&&s.exclusiveWith!==id)return false;
 p.breach={at:s.time,kind,source};
 if(p.life?.decisions)delete p.life.decisions.intent;
 if(s.outreach?.id===id)delete s.outreach;
 if(p.relationshipTalk)delete p.relationshipTalk.open;
 return true;
}
export function admitBreach(s,id,text){
 if(!s.people[id]?.dating||!text||text.includes('?'))return;
 const words=text.trim().toLowerCase().replaceAll('’',"'")
   .replace(/^(?:i (?:have|need) to (?:admit|tell you)(?: something)?|i'm sorry|the truth is)[,.:! ]+/,'')
   .replace(/[.! ]+$/,'');
 if(/^(?:i (?:cheated on you|broke our exclusivity agreement|was unfaithful to you)|i've been cheating on you)$/.test(words))
   return recordBreach(s,id,'exclusive','admission');
 if(/^i (?:told everyone your secret|broke my promise to keep your secret|betrayed your confidence)$/.test(words))
   return recordBreach(s,id,'confidence','admission');
 if(/^i (?:deliberately|knowingly) put (?:your life|you) in danger$/.test(words))
   return recordBreach(s,id,'danger','admission');
}
export function addressBreach(s,id){
 const p=s.people[id];
 if(!p?.breach)return false;
 p.pastBreach={...p.breach,addressed:s.time};
 delete p.breach;
 p.lastCare=s.time;
 if(p.life?.decisions)delete p.life.decisions.intent;
 if(s.outreach?.id===id&&s.outreach.reason==='bond')delete s.outreach;
 return true;
}
export function relationshipHealth(s,id){
 const p=s.people[id],t=s.time;
 if(p?.breach&&p.dating){
   const recentCare=p.lastCare!=null&&p.lastCare>p.breach.at&&t-p.lastCare<day;
   return {major:true,discuss:true,serious:true,repairing:recentCare,events:1,last:p.breach.at,
      cause:majorReasons[p.breach.kind]};
 }
 const list=(p?.hurts||[]).filter(e=>t>=e.at&&t-e.at<14*day);
 const recent=list.at(-1);
 if(!recent)return {discuss:false,serious:false};
 const span=recent.at-list[0].at,load=list.reduce((n,x)=>n+x.units,0);
 const cooled=t-recent.at>=90;
 const current=t-recent.at<3*day;
 const repairing=p.lastCare!=null&&p.lastCare>=recent.at&&t-p.lastCare<day;
 const discuss=current&&cooled&&!repairing&&span>=day&&list.length>=2&&load>=5;
 const serious=discuss&&span>=7*day&&list.length>=4&&load>=11;
 const broken=list.some(e=>e.kind==='broken'),hurt=list.some(e=>e.kind==='slight');
 return {discuss,serious,repairing,span,events:list.length,last:recent.at,
    cause:broken&&hurt?'personal insults and broken promises':broken?'broken promises':'personal insults'};
}
export function conflictNotes(s,id,privateTurn){
 const health=relationshipHealth(s,id);
 if(!privateTurn||!health.discuss)return;
 return {reason:health.cause,canDiscussSeparation:!!(health.serious&&!health.repairing&&s.people[id]?.dating),
    ...(health.major?{confirmed:true}:{overDays:Math.floor(health.span/day)}),
    approach:health.repairing?'An effort to repair this was made. Give it room before escalating.':
      health.serious?'Discuss the specific issue if appropriate. No decision about the relationship has been made.':
       'A calm conversation about this pattern is possible. Do not suggest a breakup.'};
}

