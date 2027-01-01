import {namedDestination,nearbyDestination} from './towns.js';
import {currentTown,townAt,townOf} from './locality.js';
import {isAddress} from './map.js';
// The simulation owns consent, time, costs and arrival. A model may suggest
// a place in a line, but it can never accept a trip or move the party.
import {homeReference,homeOf} from './residences.js';
import {prepareForTrip} from './clothing.js';
import {activate,canonical} from './settings.js';
import {add,advance,arrival,cast,clue,memory,note,present,spots} from './world.js';
import {travelTime} from './geography.js';
import {registerSite,offerSite} from './discovery.js';
import {modernWorld} from './regions.js';
import {learnNature} from './knowledge.js';
import {selfAware,visibleToPlayer,natureName,personCard} from './identity.js';
import {spellCost,mayCast} from './magic.js';
import {targetOf,talk,dialoguePrompt,answer} from './dialogue.js';
import {roadside,moveRoom,leaveCompany,atDoor} from './world.js';
import {audible} from './performance.js';
import {thirdPartyAsk} from './visit-calls.js';
import {laterPlan} from './plan-language.js';
import {areaKey,mentionedRoom,roomTitle,areas} from './rooms.js';
const flight='Dragon flight';
const isFlight=v=>/\b(?:dragon(?:s|'s)?|draconic|wyvern)\b/i.test(v);
export function dragon(s,id,preferred){
 const people=['player',id].filter(who=>{
   const c=personCard(s,who);
   if(!c||!selfAware(s,who)||!visibleToPlayer(s,who)||!/\bdragon\b/i.test(natureName(c))||/\b(?:slayer|hunter|rider|half[- ]?dragon)\b/i.test(natureName(c)))return false;
   if(who!=='player'&&s.people[who].anger>=15)return false;
   return !c.hidden||who==='player'&&s.transformed||mayCast(s.config,who==='player'?s.config.player:s.config.cast[who]);
 });
 return people.includes(preferred)?preferred:people[0];
}
export function flightDetails(s,id,preferred){
 const who=dragon(s,id,preferred);
 if(!who)return;
 const c=personCard(s,who),mine=who==='player',p=s.people[id];
 const shift=c.hidden&&!(mine&&s.transformed);
 const cost=shift?s.config.laws.cost:'free',mp=cost==='mana'?spellCost('transform','Dragon'):0;
 const disabled=(mp>(mine?s.mana:p.mana)?'Requires '+mp+' MP.':cost==='fatigue'&&(mine?s.hp:p.life.energy)<2?'Too tired to take flight.':cost==='coin'&&(mine?s.coins:p.life.money)<1?'Requires one coin.':'');
 const costText=mp?mp+' MP':cost==='coin'?'1 coin':cost==='fatigue'?(mine?'1 health':'1 energy'):'No cost';
 const warning=mine&&id&&c.hidden&&!p.knowsForm?cast[id].name+' will learn you’re a dragon.':'';
 return {who,cost,mp,disabled,warning,shift,costText,name:mine?'You':c.name};
}
export function travelOptions(s,id){
 const t=s.config.atlas,modern=modernWorld(s.config.preset);
 const ordinary=modern?['On foot','By bicycle','By car','By bus','By train','By motorcycle','By boat','On horseback']:
   ['On foot','On horseback','By carriage','By boat','By airship'];
 const options=new Set(ordinary);
 if(t?.transport&&!isFlight(t.transport)&&!/^(?:__proto__|constructor|prototype|custom)$/i.test(t.transport))options.add(t.transport);
 if(s.config.magic)options.add('Through gates');
 if(dragon(s,id))options.add(flight);
 return [...options];
}
const methods=[
 [/\b(?:dragon flight|fly (?:us|you|me)|ride (?:on )?(?:my|your|a) (?:dragon|back)|by dragon|as a dragon|on dragonback)\b/,flight],
 [/\b(?:horseback|horses?|gallop)\b/,'On horseback'],[/\b(?:carriage|wagon|coach)\b/,'By carriage'],
 [/\b(?:airship|skyship)\b/,'By airship'],[/\b(?:walk|on foot|stroll|hike)\b/,'On foot'],
 [/\b(?:train|subway|metro|tram)\b/,'By train'],[/\b(?:car|taxi|drive|driving|cab)\b/,'By car'],
 [/\b(?:boat|sail|ferry|canoe|ship)\b/,'By boat'],[/\b(?:bike|bicycle|cycle)\b/,'By bicycle'],
 [/\b(?:motorcycle|motorbike)\b/,'By motorcycle'],[/\bbus\b/,'By bus'],[/\b(?:portal|teleport|gate travel)\b/,'Through gates']
];
const defaultMode=(s,id)=>travelOptions(s,id).includes(s.config.atlas?.transport)?s.config.atlas.transport:'On foot';
function suggestedMode(s,id,line){
 const text=line.toLowerCase();
 const choice=methods.find(([re])=>re.test(text))?.[1];
 if(choice===flight||/\bfly\b/.test(text)&&!choice)return dragon(s,id)?flight:defaultMode(s,id);
 if(choice&&(choice!=='Through gates'||s.config.magic))return choice;
 const custom=text.match(/\b(?:by\s+(?:a |my |your |the )?|on (?:a |my |your |the ))([a-z][a-z -]{1,36}?)(?=[.,!?”"*]| (?:to|together|with|now|and|from)\b|$)/i)?.[1]?.trim();
 if(custom&&!isFlight(custom)&&/\b(?:carpet|broom(?:stick)?|sled|scooter|board|balloon|skates?|blimp|griffin|gryphon|pegasus|unicorn|helicopter|plane|raft|shuttle|spaceship|rocket)\b/.test(custom))return 'By '+custom;
 return defaultMode(s,id);
}
const askRe=/\b(?:let'?s|shall we|could we|can we|should we|why don'?t we|how about|what (?:if we|about)|would (?:you|ya)|will you|want (?:us )?to|wanna|would (?:you|ya) like|care to|join me|come (?:along|with me)|take (?:you|me|us)|follow me|walk (?:me|with)|show (?:me|you)|come (?:to|over)|go with|go together|together|accompany|invite|meet me|how about we|with (?:you|me|guest\d+|elara|marcus|nia|darius)|(?:can|could) (?:you|i) (?:take|drive|walk|fly|bring|show|escort|accompany|join)|(?:ask|invite) \w+ (?:if|to|whether))\b/i;
const moveRe=/\b(?:go|going|head|walk|meet|travel|drive|visit|try|take|join|come|ride|run|fly|sail|stop by|grab|stroll|see|show|follow|bring|accompany|check out|leave|return|explore|hang out|have|jump|hop|catch|meet up|eat|shop|picnic|lunch|dinner|coffee|drinks?|tea|date|out|to|at|how about|what about)\b/i;
const noRe=/\b(?:don'?t|do not|won'?t|can'?t|wouldn'?t|refuse|decline|never|not (?:now|going|today|yet)|didn'?t|avoid|went|used to|yesterday|remember when|already|came back|returned|last (?:night|week)|next (?:week|month)|tomorrow|sometime|maybe later)\b/i;
const surpriseRe=/\b(?:where (?:should|shall|can|could|do|would|will) (?:we|you)|where to|you (?:choose|pick) (?:a place|our next|where)|go somewhere|take me somewhere|(?:know|recommend|suggest) (?:any |a |some )?(?:nice |good |fun |new |quiet |special )?(?:places?|spots?|somewhere)|show me (?:around|your favorite))\b/i;
function invitation(s,text,site){
 if(laterPlan(text))return false;
 const line=canonical(text).replaceAll('’',"'");
 if(/\b(?:remember|miss|talk|tell|read|heard|hear|thought|think|dream|dreamt|forget|wrote) (?:me |you |us )?(?:more )?(?:about|of|when|that|the time|going|visiting)\b|\b(?:where|what) (?:did|does|do)\b/.test(line))return false;
 return !noRe.test(line)&&((moveRe.test(line)&&askRe.test(line))||
   /\b(?:follow me|race you|fancy a|meet me|join me|come along|come with|walk me|let'?s|how about|what about)\b/i.test(line)||
   site&&/\b(?:meet|walk|ride|fly|go|drive|travel|eat|come|head|stop by|run|visit|leave) (?:with me |together )?(?:over |out )?(?:to|at) [^?]{1,70}\?/i.test(line));
}
function inside(s,id,line){
 if(!atDoor(s)||homeOf(s.config,id)!==s.place||!/\b(?:come (?:on )?in(?:side)?|go (?:on )?in(?:side)?|step (?:on )?in(?:side)?|head (?:on )?in(?:side)?|let (?:me|you) in)\b/i.test(line))return;
 const list=areas(s),room=(mentionedRoom(s,s.place,line)||'living');
 // A host can invite someone into shared space. Never pick a private
 // bedroom or a bathroom in response to a generic "come in".
 const dest=list.find(([k])=>k===room&&k!=='main')||list.find(([k])=>k==='kitchen');
 if(dest)return {key:s.place,room:dest[0],name:dest[1]};
}
function findSite(s,line,id,who='player'){
 const ref=homeReference(s.config,line,id,who);
 if(ref?.unmapped)return null;
 const exact=ref||namedDestination(s,line);
 const room=s.config.atlas&&mentionedRoom(s,s.place,line);
 if(room&&(!exact||exact.key===s.place||!exact.key&&mentionedRoom(s,s.place,exact.name)===room))return {key:s.place,room,name:roomTitle(s,s.place,room)};
 if(exact)return exact;
 const a=canonical(line);
 const key=nearbyDestination(s,spots,a);
 return key?{name:spots[key].name,key}:null;
}
export function propose(s,id,site,source='player',line=''){
 if(s.invite||s.trip||!id||!present(s).includes(id)||!site||site.key===s.place&&(!site.room||site.room===areaKey(s))||s.pendingCheck)return false;
 if(s.people[id].anger>=15)return false;
 s.invite={id,from:s.place,site,source,mode:suggestedMode(s,id,line),at:s.time};
 s.last=id;
 return true;
}
const declinedTrip=line=>/\b(?:no(?! problem\b| worries\b)|not (?:now|yet|today|tonight|going|ready|sure|a good)|never|maybe|later|another time|rather (?:stay|not)|stay here|(?:wo|ca|could|would|do|did|should|is)n['’]?t(?! wait)|do not|can ?not|too (?:busy|late|tired)|only if|what if|wish i could)\b/i.test(line);
const acceptedTrip=line=>/\b(?:yes|yeah|yep|sure|okay|ok|of course|all right|alright|gladly|absolutely|definitely|certainly|why not|i['’]d love to|let['’]?s|sounds (?:great|good|lovely|fun)|lead the way|after you|right behind you|i['’]m in|follow me|come (?:on )?in(?:side)?)\b/i.test(line);
export function notePlace(s,row,reply=true,request=null){
 if(!row||row.who==='thought'||!s.config.atlas&&!reply)return;
 delete row.placeOffer;
 if(s.invite?.id===row.who&&s.invite.row===s.log.indexOf(row))delete s.invite;
 const speech=audible(row);
 const own=row.who==='you';
 const ref=homeReference(s.config,speech,own?row.peer||row.target:row.who,own?'player':'npc');
 if(ref?.unmapped)return;
 let site=ref||namedDestination(s,speech);
 if(site&&!site.key&&s.config.atlas&&mentionedRoom(s,s.place,site.name)&&!row.channel)site=null;
 if(site&&!site.key){
   const town=row.channel&&!own&&cast[row.who]?townOf(s.config,cast[row.who]):currentTown(s);
   row.placeOffer={...site,town};
 }
 if(!reply||!cast[row.who]||s.trip||s.pendingCheck)return;
 if(s.invite||!speech||declinedTrip(speech)||laterPlan(speech))return;
 const door=inside(s,row.who,speech);
 const suggestion=door||(invitation(s,speech,site)?site||findSite(s,speech,row.who,'npc'):null);
 if(suggestion){
   if(propose(s,row.who,suggestion,'npc',speech))s.invite.row=s.log.indexOf(row);
   return;
 }
 if(request&&acceptedTrip(speech)&&propose(s,row.who,request.site,'player',speech)){
   s.invite.row=s.log.indexOf(row);s.invite.mode=request.mode;
 }
}
export function inviteTurn(s,row,target,requests){
 const text=row.text;
 notePlace(s,row,false);
 if(s.invite||s.trip||laterPlan(text)||thirdPartyAsk(text)||!present(s).length)return false;
 const canonicalText=canonical(text).replaceAll('*',''),id=targetOf(s,canonicalText,target);
 if(!present(s).includes(id))return false;
 const suggestion=surpriseRe.test(text)&&!noRe.test(text.replaceAll('’',"'"));
 // In AI mode a question is not an agreement to go to a random venue.
 // Wait for the speaker's actual invitation before offering a route.
 if(suggestion&&requests.viaModel)return false;
 const door=inside(s,id,text);
 const asked=invitation(s,text,row.placeOffer)||door&&/\b(?:can|could|shall|may|want|like|let['’]?s)\b/i.test(text)&&!declinedTrip(text);
 if(!asked&&!suggestion)return false;
 let site=door||findSite(s,text,id);
 if(!site&&suggestion){
   site=offerSite(s.config,(s.roadCount||0)+s.turn,currentTown(s));
   if(!site){
     const key=Object.keys(spots).find(k=>k!==s.place&&townAt(s.config,k)===currentTown(s)&&!isAddress(s.config,k));
     if(key)site={key,name:spots[key].name};
   }
 }
 if(!site)return false;
 if(requests.viaModel){
   // Ask for the character's own decision. Store only the player's proposal
   // until a reply arrives, including after an Android pause or a retry.
   answer(s,id,text,'',requests,{action:row.action});
   const r=requests.at(-1);
   r.travelRequest={site,mode:suggestedMode(s,id,text)};
   r.prompt=dialoguePrompt(s,r);
   return true;
 }
 const source=suggestion?'npc':'player';
 let reply;
 if(site.key===s.place&&(!site.room||site.room===areaKey(s)))reply='“We’re here already. Want to take a look around?”';
 else if(s.people[id].anger>=15)reply='“I’m not up for going together right now.”';
 else if(propose(s,id,site,source,text)){
   const voice=cast[id].dere;
   reply=source==='npc'?'“I know a place. Want to go to '+site.name+' with me?”':
    voice==='Tsundere'?'“I was heading that way anyway. We could go together.”':
    voice==='Dandere'?'“With me? … Yes. I’d like that.”':
    voice==='Kuudere'?'“Works for me. Ready?”':'“I’d like that. Shall we head out?”';
 }else return false;
 answer(s,id,text,reply,requests,{action:row.action,fixed:true});
 const r=requests.at(-1);r.row.literal=true;
 if(source==='npc'&&!site.key)r.row.placeOffer={...site,town:currentTown(s)};
 r.prompt=dialoguePrompt(s,r);
 return true;
}
const resolveSite=(cfg,site,town)=>site.key&&spots[site.key]?{cfg,key:site.key}:registerSite(cfg,site,site.town||town);
export function estimate(s,mode,preferred){
 const q=s.invite;
 if(!q)return;
 const route=resolveSite(s.config,q.site,currentTown(s));
 const duration=travelTime(route.cfg,q.from,route.key,mode);
 const details=mode===flight?flightDetails(s,q.id,preferred):null;
 return {duration,details};
}
function applyFlight(s,id,f){
 if(!f)throw Error('There is no available dragon in this traveling party.');
 if(f.disabled)throw Error(f.disabled);
 const mine=f.who==='player',p=s.people[id];
 if(f.mp){if(mine)s.mana-=f.mp;else p.mana-=f.mp;}
 if(f.cost==='fatigue'){if(mine)s.hp--;else p.life.energy--;}
 if(f.cost==='coin'){if(mine)s.coins--;else p.life.money--;}
 if(f.shift&&f.cost!=='free')add(s,'event',f.name+' · '+f.costText+' to take flight',{literal:true});
 if(mine){
   learnNature(s,id,'witnessed',true);
   memory(s,id,'I traveled with the player in their true dragon form.','private');
   if(f.warning)note(s,'You showed '+cast[id].name+' your dragon form in private.');
 }
}
export function decide(s,yes,mode=s.invite?.mode,preferred){
 const q=s.invite;
 if(!q||s.trip||s.pendingCheck)return false;
 const {id,site,from}=q,p=s.people[id],name=cast[id].name;
 if(!yes){
   delete s.invite;
   add(s,'event','Stayed at '+spots[s.place].name,{literal:true});
   if(!s.usingModel)add(s,id,'“All right. We can stay a little longer.”',{literal:true});
   memory(s,id,'We decided to stay instead of going to '+site.name+'.');
   return true;
 }
 if(from!==s.place||!present(s).includes(id)||p.anger>=15)throw Error('Your companion is no longer available.');
 if(site.room){
   delete s.invite;return moveRoom(s,{room:site.room},id);
 }
 mode=String(mode||'').replace(/\s+/g,' ').trim();
 if(!mode||mode.length>80||/[<>]|sk-or-/i.test(mode))throw Error('Describe your transportation in 80 characters or fewer.');
 if(isFlight(mode))mode=flight;
 if(mode==='Through gates'&&!s.config.magic)throw Error('Magic is off here.');
 const {cfg,key}=resolveSite(s.config,site,currentTown(s));
 if(key===s.place)throw Error('You are already here.');
 const f=mode===flight?flightDetails(s,id,preferred):null;
 if(mode===flight)applyFlight(s,id,f);
 s.config=cfg;activate(cfg);
 delete s.invite;prepareForTrip(s,['player',id],key,mode);
 const duration=travelTime(cfg,from,key,mode);
 leaveCompany(s,id);
 s.trip={id,from,to:key,mode,started:s.time,due:s.time+duration,step:0,...(f?{flyer:f.who}:{} )};
 delete p.visit;
 add(s,'event',name+' · '+mode+' · '+duration+' min to '+spots[key].name,{literal:true});
 memory(s,id,'We set off together from '+spots[from].name+' for '+spots[key].name+'. '+mode+'.','private');
 const detail=travelScene(s);
 add(s,'narrator',detail,{literal:true});
 const first=Math.floor(duration/3);
 if(first)advance(s,first,false);
 roadside(s,key);
 if(!s.usingModel){
   const line=openingLine(s);
   add(s,id,line,{literal:true});memory(s,id,name+': '+line,'private');
 }
 s.last=id;
 return true;
}

function travelScene(s){
 const {id,mode,flyer}=s.trip,name=cast[id].name;
 const narrate={
   'On foot':name+' falls into step beside you. The sounds of the place you left fade behind you.',
   'On horseback':'The horses settle into an easy pace. '+name+' draws alongside, close enough to talk over the sound of hooves.',
   'By car':'The doors click shut. Sunlight and shadow flicker over the dashboard as the road curves away.',
   'By train':'The doors slide closed. The platform drifts past the window, giving way to a blur of rooftops.',
   'By bus':'A pair of seats opens near the window. The bus pulls away with a soft lurch.',
   'By motorcycle':'The engine settles into a low hum. A voice comes through the helmet intercom.',
   'By bicycle':'The bicycles hum along a quiet stretch, side by side for a while.',
   'By carriage':'The carriage sways gently. A curtain slips aside, revealing the road behind you.',
   'By boat':'The shore recedes. Small waves tap against the hull and a breeze picks up.',
   'By airship':'The moorings fall away. A broad shadow slides across the rooftops below.',
   'Through gates':'The air ripples. A passage between gates opens, each footstep echoing twice.',
   'Dragon flight':(flyer==='player'?'Once you’re out of sight, '+name+' settles between your wings.':'Out of sight of passersby, '+name+' lowers one great wing for you to climb aboard.')+' A rush of wind carries you above the rooftops.'
 };
 return Object.hasOwn(narrate,mode)?narrate[mode]:mode+'. The view changes as the two of you travel toward '+spots[s.trip.to].name+'.';
}
function openingLine(s){
 const {id,mode,to,flyer}=s.trip,c=cast[id];
 if(mode===flight)return flyer==='player'?'“Look how small everything is from up here… Is this what it’s like for you every time?”':'“Are you all right up there? I can glide for a bit if you like.”';
 if(mode==='On horseback')return '“Comfortable in the saddle? We can take the long way if you like.”';
 if(mode==='By car')return '“Should we put something on, or would you rather talk?”';
 if(mode==='By train')return '“That’s my favorite part of the line, just there. Do you take this route often?”';
 if(c.dere==='Tsundere')return '“Don’t get the wrong idea. It’s just… nicer with company.”';
 if(c.dere==='Dandere')return '“I was hoping we’d have a moment to talk. How have you been?”';
 if(s.people[id].dating)return '“I’ve been looking forward to a little time with you. How was your day?”';
 return '“What’s the first thing you want to do when we get to '+spots[to].name+'?”';
}
export function stepTrip(s,skip=false,quiet=false){
 const trip=s.trip;
 if(!trip||s.pendingCheck)return false;
 const {to,mode,due,id}=trip,p=s.people[id],name=cast[id].name;
 const remaining=due-s.time;
 trip.step++;
 const elapsed=skip||trip.step>=3?remaining:Math.min(remaining,Math.max(1,Math.ceil((due-trip.started)/3)));
 advance(s,elapsed,false);
 if(s.time>=due){
   s.place=to;delete s.trip;delete s.room;delete s.awaitAddress;
   p.visit={since:s.time,until:s.time+90,place:to,task:'Spending time with you',reason:'You came here together.'};
   const fact='Arrived at '+spots[to].name+' with '+name+'. '+mode+'.';
   add(s,'event',fact,{literal:true});note(s,fact);
   memory(s,id,'I went to '+spots[to].name+' with '+(p.knownName||s.name||'my companion')+'. '+mode+'.','important');
   arrival(s,true);s.last=s.incident?.actor||id;
   if(to==='docks'&&!s.quest.resolved)clue(s,2);
 }else if(!quiet&&s.usingModel){
   const view=mode===flight?'The rooftops thin out below.':/foot|horse|bicycle/.test(mode)?'The path curves ahead.':'A familiar turn brings the destination into view.';
   add(s,'narrator',view+' '+spots[to].name+' is only a few minutes away.',{literal:true});
 }else if(!quiet){
   const line=trip.step===1?(mode===flight?'“Up here even the clouds feel close enough to touch.”':'“I’m glad we had this time together.”'):'“I can see '+spots[to].name+' now. Almost there.”';
   add(s,id,line,{literal:true});memory(s,id,name+': '+line,'private');
 }
 return true;
}
export function onRoad(s,row,requests){
 if(!s.trip)return;
 const a=row.text.toLowerCase().trim();
 if(row.action&&/^(?:i )?(?:arrive(?: now)?|skip (?:ahead|the (?:trip|journey))|finish (?:the )?(?:trip|journey))\.?$/.test(a))return stepTrip(s,true);
 if(row.action&&/^(?:i )?(?:continue|keep (?:going|walking|riding|driving|flying))\.?$/.test(a))return stepTrip(s);
 notePlace(s,row,false);
 talk(s,s.trip.id,row.text,requests,row.action);
 for(const r of requests){
   r.enRoute=true;r.prompt=dialoguePrompt(s,r);
   notePlace(s,r.row,false);
 }
 return stepTrip(s,false,true);
}
