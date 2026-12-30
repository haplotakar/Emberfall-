import {agreed,questionState} from './relationship-rules.js';
import {add,note,memory,present} from './world.js';
import {commitmentStage} from './connections.js';
import {discreet} from './bonds.js';

export function canRecordWedding(s,id){
 const p=s.people[id];
 if(!p||commitmentStage(p)!=='Engaged'||s.trip||s.invite||s.pendingCheck||s.phone?.active)return false;
 if(!present(s).includes(id)||!questionState(s,id).gates.partner)return false;
 return agreed(p,'wedding')||agreed(p,'elopement');
}
// Record a ceremony already played out. A proposal, a date on a calendar
// and a model's narration on their own cannot perform this transition.
export function recordWedding(s,id){
 if(!canRecordWedding(s,id))return false;
 const p=s.people[id];
 p.marriedAt=s.time;
 if(p.relationshipTalk)delete p.relationshipTalk.open;
 if(s.outreach?.id===id)delete s.outreach;
 if(p.life.decisions)delete p.life.decisions.intent;
 const name=s.config.cast[id].name;
 const fact='You and '+name+' got married.';
 note(s,fact);
 memory(s,id,'I married '+(p.knownName||'my partner')+'.','important');
 add(s,'event',fact,{literal:true});
 if(!discreet(s,id))for(const witness of present(s))if(witness!==id)memory(s,witness,fact,'witnessed');
 return true;
}
