// An optional quiet conversation for established partners in the main app.
// The separate Stories package never imports this module.
import {canDate} from './anime-cast.js';
import {advanceLife,entry,remember,shortName,present,reaction} from './anime-life.js';

export function quietMoment(s,id){
 const p=s.people[id];
 return !!p&&canDate(s,id)&&!!p.partner&&present(s,id)&&!p.quiet&&!(p.quietAfter>s.time);
}
export function mainTurn(s,a){
 if(a.kind!=='quiet'||!quietMoment(s,a.id)||a.agree!==true)return false;
 const p=s.people[a.id],name=shortName(s,a.id);
 entry(s,'Can we talk in private? It’s okay if you’d rather wait.','me','say');
 if(s.time-p.together<1440||p.trust<9){
    reaction(s,a.id,'I need a little more time. Can we talk another day?');
    p.quietAfter=s.time+1440;
    remember(s,a.id,'agreeing to give each other a little space','bond');
    advanceLife(s,3);return true;
 }
 reaction(s,a.id,'Yes. Let’s keep this between us. We can stop whenever either of us wants.');
 entry(s,'You and '+name+' talk about trust and the boundaries you want to keep. The scene fades out.','world','moment');
 p.quiet=true;
 remember(s,a.id,'our private promise to respect each other’s boundaries','bond');
 (s.journal??=[]).push({time:s.time,recall:'I promised '+name+' we would always listen to each other’s boundaries.'});
 advanceLife(s,30);
 entry(s,'Half an hour later, the day goes on.','world','time');
 return true;
}
