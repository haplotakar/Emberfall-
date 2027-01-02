// Shared by the live map and the offline story player. Time is in
// absolute game minutes. A room is a place, not a conversation channel.
export const clubs={
 art:['Art & photography','studio','Preparing the next exhibit'],
 music:['Light music','music','Rehearsing with the band'],
 sports:['Athletics','gym','Practicing with the team'],
 drama:['Drama','club','Trying out a scene'],
 books:['Literature','library','Trading book recommendations'],
 council:['Student council','office','Working through committee business'],
 science:['Science','lab','Testing a new idea'],
 magic:['Spellcraft','lab','Practicing a ward']
};
export const roomLabels={
 main:'School gates',corridor:'Hallway',lecture:'Homeroom A',classB:'Homeroom B',
 library:'Library',lab:'Science lab',cafe:'Cafeteria',gym:'Gym',office:'Council room',
 courtyard:'Courtyard',club:'Club room',studio:'Art studio',music:'Music room',roof:'Roof garden'
};
export const roomLinks={
 main:['corridor','courtyard'],corridor:['lecture','classB','library','cafe','lab','office','studio','club','music','gym'],
 courtyard:['gym','cafe'],roof:['club'],club:['studio','music']
};
export const schoolClock=[480,510,540,610,625,720,780,875,900,945,1020,1050];
export const schoolStudent=c=>!!c&&!!(c.club||/\b(?:student|classmate|pupil|prefect|senpai|kouhai|junior|senior)\b/i.test(c.role));
export const hasSchool=(cfg,key)=>!!cfg?.atlas&&!!cfg.locations?.[key]&&
   !['home','apartment'].includes(cfg.atlas.extra?.[key]?.kind||cfg.atlas.kinds?.[key]||key)&&
   /\b(?:high school|secondary school|school campus|senior school|magic(?:al)? academy|adventurers? academy|academy student)\b/i.test(
      cfg.locations[key]+' '+(key==='work'&&!cfg.atlas.kinds?.[key]?cfg.atlas.job||'':''));
export const labelForSchool=(id,magic=false)=>magic&&id==='lab'?'Spell lab':roomLabels[id];
export function period(card,t){
 const m=t%1440,room=card.section==='B'?'classB':'lecture';
 const club=clubs[card.club]||['After class','club','Catching up after class'];
 if(m<480||m>=1050)return;
 if(m<510)return ['main','Arriving for class'];
 if(m<540)return [room,'Morning homeroom'];
 if(m<610)return [room,'In class'];
 if(m<625)return ['corridor','Taking a break between classes'];
 if(m<720)return [(Math.floor(t/1440)+(room==='classB'?1:0))%2?'library':'lab','Working on a class project'];
 if(m<780)return [card.lunch==='courtyard'?'courtyard':'cafe','Having lunch'];
 if(m<875)return [room,'In afternoon class'];
 if(m<900)return [room,'Tidying the classroom'];
 if(m<1020)return [club[1],club[2]];
 return ['main','Getting ready to go home'];
}
export function classSchedule(card,school,home,hub){
 return [[0,home,'Sleeping at home'],[390,home,'Getting ready for class'],[460,hub,'On the way to school'],
    ...schoolClock.slice(0,-1).map(m=>[m,school,period(card,m)[1]]),
    [1050,hub,'Walking home from school'],[1110,home,'Having dinner at home'],
    [1260,home,'Studying at home'],[1380,home,'Sleeping at home']];
}
export function schoolSound(id){
 if(['main','roof'].includes(id))return 'silent';
 if(['library','office','music','lab'].includes(id))return 'closed';
 return ['corridor','courtyard'].includes(id)?'open':'near';
}
// Use shortest connected routes. A closed door costs another passage.
// Only room labels and voice volume enter this calculation.
export function throughSchool(from,to,loud,door=schoolSound){
 if(from===to||!from||!to||door(from)==='silent'||door(to)==='silent')return;
 const cost=k=>door(k)==='closed'?1:0;
 const edges=Object.entries(roomLinks);
 const queue=[[from,0]],seen=new Map([[from,0]]);
 while(queue.length){
   const [here,dist]=queue.shift();
   if(dist>=3||here===to)continue;
   const near=new Set(roomLinks[here]||[]);
   for(const [k,others] of edges)if(others.includes(here))near.add(k);
   if(!near.size)near.add('corridor');
   if(here==='corridor'&&!Object.hasOwn(roomLabels,to))near.add(to);
   for(const k of near){
     if(door(k)==='silent')continue;
     const next=dist+1+cost(here)+cost(k);
     if(next>3||next>=(seen.get(k)??Infinity))continue;
     seen.set(k,next);queue.push([k,next]);
   }
 }
 const value=seen.get(to);
 if(value===undefined)return;
 if(cost(from)+cost(to)>=2)return;
 return value<=(loud?3:1)?'clear':'muffled';
}
