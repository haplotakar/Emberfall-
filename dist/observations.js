// Describe a small number of observable project completions. A player
// elsewhere never receives them. Someone who never saw the work must learn
// about it through a real conversation, not through a shared event feed.
import {projectOptions} from './activities.js';
const motion={
  1:'adds a few final strokes to',2:'puts the finishing touches on',
  3:'snips the last loose thread on',4:'finishes preparing',
  5:'finishes making',6:'puts down the pen after finishing',
  10:'finishes a round of',12:'finishes rehearsing',
  19:'steps back to look over',21:'finishes putting together',23:'wraps up a session of'
};
export function observedWork(s,id,choice,nearby,memory,add){
 if(!choice?.finished||!choice.place||choice.place!==s.place||!s.people[id].met||
    s.trip||s.phone?.active||s.invite||s.pending||s.pendingCheck)return;
 const action=projectOptions.get(choice.code),verb=motion[action?.field];
 if(!verb||action.key!==choice.finished||action.method!==7||!nearby.includes(id))return;
 if(s.log.slice(-32).some(row=>row.ambient&&s.time-row.time<90))return;
 const line=s.config.cast[id].name+' '+verb+' '+action.topic+'.';
 add(s,'narrator',line,{ambient:true,literal:true});
 for(const other of nearby)memory(s,other,line,'witnessed',choice.place);
 return line;
}
