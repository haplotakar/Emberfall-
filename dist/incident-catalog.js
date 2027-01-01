// Fictional situations, not paid prompts. The opening establishes
// what the player can perceive. Motive belongs only to the antagonist.
export const incidentFamilies={threat:'Adversaries',trouble:'Obstacles',city:'Modern life',wonder:'Magic & other worlds',own:'Your own idea'};
export const threatLevels={gentle:'Low pressure · DC 8',normal:'Standard · DC 12',hard:'High tension · DC 16'};
export const encounterPace={manual:'Only when I choose',rare:'Rare interruptions',occasional:'Occasional interruptions'};
export const surprisesAllowed={minor:'Everyday setbacks only',danger:'Include adversaries',all:'All suitable incidents'};
const actor=(title,role,hook,agenda,exit,style='Direct')=>({title,role,hook,agenda,exit,style,group:'threat'});
const obstacle=(title,hook,task,outcome,group='trouble')=>({title,hook,task,outcome,group});
export const incidentKinds={
 knife:actor('Armed robbery · knife','Armed robber','A stranger steps into view with a knife and demands money. Their voice shakes on the last word.','Wants cash, is afraid of being recognized and would rather leave than hurt anyone.','The robber backs away and disappears from sight.'),
 pickpocket:actor('Pickpocket','Pickpocket','A stranger brushes past. A hand slips away from your pocket, empty.','Wants to avoid a scene. Will insist the contact was an accident.','The stranger vanishes into the crowd.','Wry'),
 pursuit:actor('Suspicious follower','Stranger','Someone you passed earlier has stopped nearby. They keep glancing in your direction.','Looking for someone matching a description. Has doubts about whether this is the right person.','The stranger gives up and turns back.','Formal'),
 harassment:actor('A bully corners someone','Bully','A raised voice cuts across the room. Someone is mocking a passerby who has asked to be left alone.','Wants an audience. Loses interest when nobody laughs.','The jeering stops. The bully walks off.'),
 extortion:actor('An invented debt','Debt collector','A collector blocks the way and brandishes a note. The signature looks unfamiliar.','Wants payment on a questionable debt. Knows the note may be wrong.','The collector folds the note and leaves to verify the claim.','Formal'),
 impostor:actor('A convincing impostor','Impostor','A stranger claims to be an old friend. Their version of your history has a glaring gap.','Mistook the player for somebody else and now wants to save face.','The impersonator breaks off the conversation and leaves.','Playful'),
 rival:actor('A rival’s challenge','Challenger','A challenger steps forward and calls your abilities into question in front of everyone.','Wants a fair contest and recognition. Will accept a refusal.','The challenger backs down for now.','Wry'),
 accusation:actor('A false accusation','Accuser','Someone points your way and claims you took something that has gone missing.','Anxious about a missing keepsake. Open to hearing another explanation.','The accuser leaves to check another lead.'),
 bandits:actor('Roadside bandit','Bandit','A masked stranger demands a toll. There is no sign of an official crossing.','Wants coin and an easy way out. Is not keen to face a crowd.','The bandit abandons the makeshift toll.'),
 ambush:actor('An ambush','Masked assailant','A masked figure rushes into view, cutting off the most obvious exit.','Under orders to delay someone. Unsure the player is the intended target.','The masked figure retreats.'),
 scam:actor('A dubious bargain','Swindler','A smiling seller insists that a sealed packet is worth a fortune. The offer expires now, apparently.','Wants to sell a cheap imitation. Easily distracted by questions about the item.','The seller packs up with unseemly haste.','Playful'),
 lost:obstacle('A lost keepsake','Someone has lost a keepsake here. A torn loop of blue cord lies nearby.','Follow the trail','The missing keepsake turns up with the rest of the blue cord.'),
 blocked:obstacle('Blocked route','A fallen beam blocks the usual way through. A narrow detour may still be open.','Look for another way','A clear route around the obstruction opens up.'),
 storm:obstacle('Sudden storm','Wind drives sheets of rain across the street. People rush to cover.','Find safe shelter','You find shelter where you can wait out the worst of the storm.'),
 missing:obstacle('Missing person','A worried local is looking for a friend who never arrived. They have a description and a time.','Compare accounts','A witness remembers the friend leaving a message. They are safe.'),
 animal:obstacle('A frightened animal','A frightened dog with a worn collar is searching the crowd for a familiar face.','Look for the owner','Someone recognizes the collar and reunites the dog with its owner.'),
 accident:obstacle('Someone needs help','A passerby collapses. A few people freeze, uncertain who is going to get help.','Find someone trained to help','A trained responder arrives and takes over.'),
 raincheck:obstacle('A canceled event','A notice announces that tonight’s event has lost its venue. A few regulars are trying to save it.','Find a backup venue','A neighboring venue offers a room for the gathering.'),
 outage:obstacle('Power outage','The lights go out. A moment later, scattered emergency lights come on.','Check for a safe exit','An attendant guides everyone to a well-lit exit.','city'),
 elevator:obstacle('Stalled elevator','The lift jolts to a halt between floors. A small speaker crackles overhead.','Contact building staff','The doors open at a landing where a technician is waiting.','city'),
 lastTrain:obstacle('Last train canceled','A cancellation notice flashes on a departure board. Other travelers start checking alternatives.','Find another route','A replacement shuttle is announced.','city'),
 deadline:obstacle('A deadline moved up','A message from an organizer brings an unpleasant surprise. Submissions close earlier than expected.','Ask for an extension','The organizer confirms an extension.','city'),
 rumor:obstacle('A rumor spreads','A story about you is making the rounds. Everyone seems to have heard a different version.','Trace the source','The original speaker agrees to clear up the misunderstanding.','city'),
 hunter:{...actor('A supernatural hunter','Hunter','A hunter carrying a flickering charm studies every face for a sign of magic.','Investigates an unexplained magical disturbance. Has no evidence of anyone’s true identity.','The hunter turns toward a distant pulse of magic.','Formal'),group:'wonder'},
 echo:{...actor('A rogue spellcaster','Rogue mage','A stranger traces a glowing mark in the air and demands to know who broke a ward.','Is trying to restore a protective ward. Distrusts strangers but could use an ally.','The mage lets the mark fade and retreats.','Formal'),group:'wonder'},
 beast:obstacle('A creature blocks the path','A huge, disoriented creature bars the way. Its attention keeps returning to a bright shard.','Read the creature’s behavior','The creature follows a familiar call away from the path.','wonder'),
 rift:obstacle('A tear between worlds','A crack opens in the air. For an instant, a place that should not exist here is visible beyond it.','Study the disturbance','The edges of the rift draw together, leaving behind a faint shimmer.','wonder'),
 ward:obstacle('A failing ward','A protective sigil flickers. A hairline crack runs through its center.','Look for the missing piece','The missing piece fits back into the sigil. The ward steadies.','wonder'),
 ownThreat:{...actor('Custom antagonist','Unfamiliar figure','','Has a personal goal. Respect what has already happened and respond to the situation.','The confrontation ends.'),group:'own'},
 ownProblem:obstacle('Custom obstacle','','Try to resolve it','The obstacle is resolved.','own')
};
export const plans={
 talk:['Talk them down','Persuasion'],defend:['Protect yourself','Strength'],help:['Call for help','Persuasion'],
 distract:['Create a distraction','Sleight of hand'],flee:['Get away','Dexterity'],reason:['Assess the situation','Insight'],
 spell:['Use protective magic','Magic'],try:['Try a solution','Insight'],pay:['Give up a small amount',''],
 leave:['Walk away',''],stop:['End incident','']
};
export function allowedIncident(config,key){
 if(!Object.hasOwn(incidentKinds,key))return false;
 const group=incidentKinds[key].group;
 if(group==='city')return ['modern','arcane'].includes(config.preset);
 if(group==='wonder')return !!config.magic;
 return true;
}
