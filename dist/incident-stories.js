// Public details and editable leads for the built-in cast. The model is
// never given sample answers. A custom setup can replace the premise.
import {incidentKinds} from './incident-catalog.js';

function encounter(motion,words,again,question,reply,detail,aid,deal,last){
 return {motion,words,again,question,reply,detail,aid,deal,last};
}
// Each entry has a physical opening, a second possible line, an exchange
// that exposes a new detail, and a way out specific to that conflict.
const encounters={
 knife:encounter(
   'The point of the knife dips. The hand holding it is shaking.',
   'Just the money. Keep the rest.','Don’t come any closer. How much have you got on you?',
   'How much do you actually need?','Enough to get through tonight. I’m not asking for everything.',
   'The robber keeps checking the way out. The knife hand is shaking harder now.',
   'Give them some room. Nobody needs to get hurt.',
   'Put the knife down and we can figure this out. I won’t follow you.',
   'All right. I’m putting it away. Don’t follow me.'),
 pickpocket:encounter(
   'Both hands come up, palms empty.','Hey, watch it.','Sorry. Didn’t see you there.',
   'What were you reaching for just now?','I was trying to get past. Look at my hands. Empty.',
   'A loose thread from your pocket is caught on a cuff.',
   'I saw that hand move.','Why is my pocket thread on your sleeve? Walk away while it’s still empty.',
   'Fine. I didn’t get anything, all right?'),
 pursuit:encounter(
   'A folded scrap of paper disappears into a pocket.','Excuse me. Have we met?','Wait, please. I just want to check something.',
   'Who are you looking for?','Someone who was supposed to meet me. All I was given was a description.',
   'A quick glance at the paper reveals a sketch of a face with a prominent eyebrow scar.',
   'You stopped when we stopped. Twice.','Take another look at the sketch. You’ve confused me with someone else.',
   'I owe you an apology. Wrong person.'),
 harassment:encounter(
   'The speaker looks around expectantly for a laugh.','Come on. Someone here must have a sense of humor.','What? We’re just talking.',
   'What was supposed to be funny?','You really want me to explain a joke?',
   'Without an answering laugh, the jeers trail off mid-sentence.',
   'I heard them ask you to stop.','They asked you to stop. Leave them alone.',
   'Whatever. I’m done.'),
 extortion:encounter(
   'A finger taps a crooked signature.','Your name. Your debt.','I’d rather settle this quietly.',
   'Let me see who signed that.','Right here. I have the original date as well, if you insist.',
   'There are two dates. The one beside the signature is in different ink.',
   'Read the date next to the name.','Those dates don’t match. Take it back and check the original.',
   'Keep your money. I’ll have this checked.'),
 impostor:encounter(
   'A bright smile slips for a second.','You haven’t changed a bit!','Oh, don’t tell me you’ve forgotten me.',
   'Where exactly did we meet?','Outside the station. Or was it the square? It was raining, anyway.',
   'Each time the stranger starts a story, there’s a pause for you to fill in a name.',
   'Let them finish the story first.','You don’t remember a single name. You can admit you made a mistake.',
   'Oh. Oh, this is embarrassing. I’m so sorry.'),
 rival:encounter(
   'The challenger steps back to make space.','Let’s see what you can actually do.','One contest. Just you and me.',
   'Whose rules would we be playing by?','Yours, if they’re fair. I want a clean win.',
   'The challenger waits for a clear answer and makes no move to force the issue.',
   'You don’t owe anyone a performance.','I’m turning down your challenge. Find someone who wants to compete.',
   'Fair enough. Some other time.'),
 accusation:encounter(
   'An empty cord is wound tight around two fingers.','Give it back. Please.','It was here before you came along.',
   'When did you last have it?','I had it just before I stopped to tie my shoe. I think.',
   'The loose end of the cord is frayed through. It could have broken well before the encounter.',
   'Look at the end of that cord.','That cord snapped. Let’s retrace your steps before you accuse anyone.',
   'Right. My shoe. I should check there first.'),
 bandits:encounter(
   'A gloved palm turns upward.','Toll’s due. Pay and you can pass.','Coin first. Then we talk.',
   'Whose road is this supposed to be?','Mine, for as long as I stand here.',
   'The toll marker is loose. There’s a well-worn path beside it.',
   'No seal on that marker.','There’s no seal and no gate. Let us pass without trouble.',
   'Go on. I never saw you.'),
 ambush:encounter(
   'The masked figure hesitates, studying your face.','Stay right there.','Wait. Turn around slowly.',
   'Who sent you?','I was told to keep someone here. They didn’t say there’d be questions.',
   'The figure is looking for an insignia on your clothes.',
   'They’re checking for something.','You’re waiting for someone wearing a badge. Look again and let me through.',
   'Wrong one. Go.'),
 scam:encounter(
   'The packet changes hands twice without ever opening.','Last one. I can give you a price nobody else gets.','You’ve got a good eye. Don’t waste this chance.',
   'May I see what’s inside first?','Once the seal is broken I can’t take it back. You understand.',
   'The seal has already been pried up along one edge.',
   'That seal looks a little loose.','The seal is broken. I’m walking away from the deal.',
   'Your loss. Good day.'),
 hunter:encounter(
   'A faint pulse of light travels through the charm.','Stay still for a moment.','Did you see that flash?',
   'What does that charm detect?','Traces of a disturbance. It tells me where to look, nothing more.',
   'The charm pulses even when no one moves, in time with a far-off glimmer.',
   'That light is coming from farther away.','Watch the horizon when it pulses. Your disturbance is out there.',
   'There. I see it now.'),
 echo:encounter(
   'The glowing mark comes apart at the same corner twice.','Who broke the ward?','Don’t touch that mark. It’s barely holding.',
   'What would it take to mend the ward?','A steady hand. And someone to tell me which corner goes dark first.',
   'A single corner goes dark just before the entire mark begins to flicker.',
   'The far corner went out first.','It’s the far corner. Watch it with me and let’s stop blaming each other.',
   'I see the break. Stand clear.'),
 ownThreat:encounter(
   'A long look passes between you.','Wait. Hear me out first.','I need an answer.',
   'What do you want from me?','I want to know how far you’re willing to go.',
   'There’s a pause long enough to speak without being interrupted.',
   'Give us a moment.','We can settle this here. Tell me what it would take to end it.',
   'All right. We’ll leave it there.')
};

function problem(detail,aid,idea,task,match,change,miss){
 return {detail,aid,idea,task,match,change,miss};
}
// A first step changes what can be observed. Following it up can finish
// the problem. Match a purposeful verb at the start of the player’s action.
// An object such as an exit or a call button is also something they can
// just look at, point out or discuss. Other solutions can use My move.
const problems={
 lost:problem('A strand of blue fiber catches the light a few steps away.','That thread’s the same color.',
   'Check the cord','I follow the trail of blue fibers to see where it ends',/^(?:follow|trace|track|search for|find|retrieve)\b.*\b(?:cord|threads?|fib(?:er|re)s?|trail|keepsake|charm)\b/,
   'The cord ends in a loop lodged in a narrow gap. Something glints beneath it.','The thread breaks off. Another scrap of blue is visible farther over.'),
 blocked:problem('Daylight shows through a gap beside the fallen beam.','There’s space on this side.',
   'Check the gap','I scout a detour around the end of the beam',/^(?:detour\b|(?:take|scout|find|try|use|follow|lead|go|walk|climb|crawl|squeeze|work)\b.*\b(?:detour|alternate route|around|another way|side path|through the gap)\b|(?:clear|shift|move|lift)\b.*\b(?:route|path|beam|obstruction)\b)/,
   'The gap widens just beyond the beam. There’s firm ground on the other side.','The first gap ends in another pile of debris.'),
 storm:problem('A patch of dry ground remains under a deep overhang.','Over there, out of the wind!',
   'Look for cover','I look for shelter under the overhang and check the way across',/^(?:take (?:shelter|cover)|shelter (?:in|under|inside)|(?:get|head|run|go|duck|step|move|guide|lead|find|seek|reach|bring)\b.*\b(?:shelter|cover|out of the rain|under|overhang|dry place|inside|indoors))\b/,
   'A gust lifts the curtain of rain for a few seconds. The way to cover is clear.','A sudden gust sends water rushing across the approach.'),
 missing:problem('The time on the last message is earlier than the one the caller remembers.','Ask when they last heard from their friend.',
   'Check the time','I compare the last message with the witness accounts',/^(?:compare|retrace|call|contact|check with|question|interview)\b.*\b(?:messages?|witness(?:es)?|accounts?|friend|last|steps|locals?|missing|anyone)\b/,
   'One of the witnesses remembers a message intended for someone else.','Two accounts disagree about which way the person went.'),
 animal:problem('The dog turns toward the sound of a familiar whistle. The worn tag has lettering on the back.','Wait. Let the dog decide if it wants to come closer.',
   'Read the collar','I read the tag and look for the dog’s owner',/^(?:(?:call|contact|reach|find|locate|take|return|lead|bring|guide|reunite)\b.*\b(?:owner|dog|its person|number)|follow the whistle)\b/,
   'A second whistle sounds. The dog lifts its ears and answers with a short bark.','The dog pulls back. The whistle sounds again, farther off.'),
 accident:problem('Someone in the crowd is trying to get through, calling out that they have training.','Make some room! Can anyone here help?',
   'Check the crowd','I clear a path and call for a trained responder',/^(?:(?:call|dial|phone|signal|fetch|find|hail|wave|summon|get|send for|make way for)\b.*\b(?:medic|nurse|paramedic|doctor|ambulance|responder|trained|emergency services|911|119|112|999)|clear (?:some space|a path))\b/,
   'A voice answers from the edge of the crowd. Someone is trying to get through.','The crowd closes up again. The call has to carry farther.'),
 raincheck:problem('The bottom of the notice lists a second venue and a contact.','Does that place still have a room?',
   'Read the notice','I contact the neighboring venue about hosting the gathering instead',/^(?:call|book|contact|arrange|reserve|rent|secure|host|move|reschedule|relocate|find)\b.*\b(?:venue|room|alternative|hall|event|gathering|location|another place|next door)\b/,
   'The neighboring venue still has an opening. The organizer needs a head count.','The first room offered is too small for the group.'),
 outage:problem('A line of low emergency lights leads toward an exit. One light blinks out.','I can just make out the lights along the floor.',
   'Scan the floor','I follow the emergency lights and check for a safe exit',/^(?:follow\b.*\b(?:lights?|arrows?|exit signs?|markers?)|(?:find|reach|guide|lead|escort|head|walk|check for)\b.*\bexit|(?:restore|activate|turn on|switch on|start)\b.*\b(?:backup power|generator|emergency lighting)|light the way)\b/,
   'A steady green light marks the exit ahead. Footsteps approach from beyond it.','The first row of emergency lights ends at a locked door.'),
 elevator:problem('The speaker grille crackles every time the amber call light flickers.','Did you hear that? I think we’ve got a connection.',
   'Check the panel','I press the emergency call button and tell the operator where we are',/^(?:(?:press|push|hit|tap|hold|activate|ring|sound|use|pull) (?:and hold )?(?:the |an? )?(?:red |yellow |amber )?(?:(?:emergency |help |alarm |call |intercom ){0,2}button|intercom|alarm|emergency (?:phone|call))|(?:contact|call|radio|reach|speak to|talk to|tell|page|phone|answer|speak into|talk into)\b.*\b(?:intercom|operator|technician|maintenance|building staff|security))\b/,
   'A voice breaks through the crackle. “I can hear you. Which lift are you in?”','Static swallows the last few words. The call light is still on.'),
 lastTrain:problem('A paper notice below the board lists a night service with a different departure point.','There’s a notice under the timetable.',
   'Read the timetable','I check the replacement shuttle route and ask where to board',/^(?:board|book|hail|call|take|catch|switch to|find|reserve|arrange|ride|confirm|check with)\b.*\b(?:shuttle|night service|replacement|bus|cab|taxi|rideshare|another route|attendant)\b/,
   'A station attendant unfolds a route map and points to a nearby stop.','The next bus is full, but a second departure is being arranged.'),
 deadline:problem('A different submission time appears in the organizer’s original announcement.','I still have the first announcement.',
   'Compare the notices','I show both notices to the organizer and ask for an extension',/^(?:request|negotiate|apply for|petition for|email|message|contact|call|show|send|file)\b.*\b(?:organizer|notices|more time|extension|reschedule|deadline|extra time)\b/,
   'The organizer reads the two notices side by side and asks for the original timestamp.','The organizer needs a copy of the first announcement.'),
 rumor:problem('Two versions of the same story share one peculiar phrase.','That’s the third time I’ve heard those exact words.',
   'Compare stories','I trace the repeated phrase back to the person who started the rumor',/^(?:trace|debunk|correct|retract|confront|set the record straight)\b/,
   'Someone remembers who said it first and offers to take the misunderstanding back to them.','The first person you ask only heard it from someone else.'),
 beast:problem('The shard glows whenever the creature hears a call from beyond the path.','Its ears moved when that sound came from over there.',
   'Watch its ears','I listen for the call and give the creature room to follow it',/^(?:(?:give|guide|lead|lure|soothe|calm|coax|draw|steer|tempt)\b.*\b(?:room|space|creature|animal|beast|it)|(?:hold out|return|offer|move|use|present)\b.*\bshard)\b/,
   'The creature turns one ear toward the call. It takes its weight off its front paws.','The creature flinches and crowds the path again.'),
 rift:problem('The edges of the rift draw closer between pulses of light.','There’s a rhythm to it. Wait for the dark.',
   'Time the pulses','I study the disturbance and match the rhythm of the pulses',/^(?:seal|close|stabili[sz]e|mend|match|contain|dispel)\b.*\b(?:rift|rhythm|disturbance|tear|pulses?|crack)\b/,
   'The next pulse is weaker. For a heartbeat the two edges touch.','A pulse arrives early and the gap widens again.'),
 ward:problem('A chip of the sigil lies nearby. Its edge matches the break in the ward.','That piece would fit the gap.',
   'Inspect the break','I slot the missing piece back into the broken sigil',/^(?:repair|replace|restore|slot|mend|fit|fix|return|set|reattach|insert)\b.*\b(?:ward|fragment|piece|sigil|chip|gap)\b/,
   'The mark lights up along the repaired edge, then flickers at the join.','The fragment shifts. One edge is still out of alignment.'),
 ownProblem:problem('A brief lull offers a chance to take a closer look.','What have we missed?',
   'Take a closer look','I try another way to solve the problem',null,
   'Something changes. There’s a moment to test whether it will hold.','The first attempt stalls. There’s still time to try another way.')
};

const inspections={
 lost:'I examine the torn loop of blue cord for a loose end',
 blocked:'I crouch beside the beam and look through the gap',
 storm:'I scan the street for a dry place out of the wind',
 missing:'I check the time on the last message',
 animal:'I look for lettering on the back of the dog’s tag',
 accident:'I scan the crowd for someone trying to reach us',
 raincheck:'I read the fine print at the bottom of the cancellation notice',
 outage:'I look along the floor for signs of light',
 elevator:'I inspect the speaker and the lights on the control panel',
 lastTrain:'I read the notices around the timetable',
 deadline:'I compare the dates printed on both notices',
 rumor:'I listen for the same phrase in both versions of the story',
 beast:'I watch the creature’s ears and listen for whatever it hears',
 rift:'I count the beats between the flashes',
 ward:'I inspect the broken edges of the sigil'
};
export const inspection=x=>!x.adapted&&inspections[x.kind]||'I take a closer look at what’s happening';
export const problemSkill=x=>!x.adapted&&({
 blocked:'Dexterity',storm:'Dexterity',accident:'Persuasion',raincheck:'Persuasion',deadline:'Persuasion',rumor:'Persuasion'
})[x.kind]||'Insight';
export function storyFor(x){
 // A rewritten hook may describe a very different world. Do not add props
 // or lines that contradict it. The user's own text stays primary.
 if(x.adapted)return x.role?encounters.ownThreat:problems.ownProblem;
 return encounters[x.kind]||problems[x.kind];
}
export function customPremise(kind,hook){
 const t=incidentKinds[kind];
 return !!hook&&hook.trim()!==t.hook&&t.group!=='own';
}

// Only engine-authored perspective cues may enter the instruction text.
// "A stranger draws ..." is a useful view for a witness, but can make the
// actor, especially on a small local model, invent a second antagonist.
const vantage={
 knife:'You are the robber. You hold the knife and you are demanding cash from the player. There is no other robber.',
 pickpocket:'You are the one who reached toward the player’s pocket. You came away empty-handed.',
 pursuit:'You are the stranger who has been following the player.',
 harassment:'You were the one jeering at the passerby.',
 extortion:'You are the collector holding the questionable note. You demanded payment.',
 impostor:'You are the one claiming to be an old friend.',
 rival:'You are the challenger. You just challenged the player in front of the others.',
 accusation:'You are the one who accused the player of taking the missing object.',
 bandits:'You are the masked bandit demanding a toll from the player.',
 ambush:'You are the one who rushed in and blocked the exit.',
 scam:'You are the seller promoting the sealed packet.',
 hunter:'You are the hunter with the flickering charm.',
 echo:'You are the mage tracing the mark. You asked about the broken ward.'
};
export function scenePerspective(x,actor,disarmed,yielded){
 if(!x.role)return 'You are here with the player. React to the surroundings as yourself.';
 if(disarmed)return actor?'You have been disarmed. Your weapon is out of reach. Your next move must be empty-handed.':
    'You witnessed the other person losing their weapon. It is out of their reach.';
 if(yielded)return actor?'You have stood down. Continue from that concession without renewing the threat.':
    'You just witnessed the other person stand down.';
 if(!actor)return x.kind==='knife'&&!x.adapted?
    'You are a witness here with the player. A third person is holding the knife and demanding money.':
    'You are a witness. The other character is the one who started this incident.';
 return !x.adapted&&vantage[x.kind]||'You are the person who initiated this encounter. The opening describes what you did as seen by the player.';
}

// A proposal must not reveal an overlooked clue. The first approach works
// on the opening alone. Inspecting the scene earns a more specific one.
const approaches={
 pickpocket:['Ask about their hand','Check my pocket','I inspect the edge of my pocket and their sleeve','Give a warning','Keep your hands where I can see them and walk away.','Show the thread'],
 pursuit:['Ask who they want','Watch their hands','I look for anything they might be carrying','Confront the follower','You’ve been following me. Please leave me alone.','Compare the sketch'],
 harassment:['Question the joke','Watch the crowd','I look around to see how the crowd reacts','Back them up'],
 extortion:['Ask who signed it','Inspect the note','I study the signature and dates on the note','Demand proof','Bring proof of the debt before you ask me for money again.','Compare the dates'],
 impostor:['Ask where we met','Listen for gaps','I listen for a detail that only an old friend would know','Call their bluff','I don’t think we know each other. Let’s leave it there.','Test their memory'],
 rival:['Ask about the rules','Size them up','I study the challenger’s stance and wait for a tell','Decline the challenge'],
 accusation:['Ask when it went missing','Inspect the cord','I look closely at the end of the cord','Offer to help search','I didn’t take it. Let’s look for it together.','Show the frayed cord'],
 bandits:['Ask who owns the road','Check the crossing','I inspect the marker beside the road','Refuse the toll','I’m not paying a stranger to use this road. Let me through.','Challenge the toll'],
 ambush:['Ask who sent them','Follow their gaze','I watch what catches the masked figure’s attention','Question the target','You’ve got the wrong person. Let me through.','Point out the missing badge'],
 scam:['Ask to see inside','Examine the seal','I examine the edges of the sealed packet','Walk away from the sale','I won’t buy anything under pressure. Find another customer.','Show the broken seal'],
 hunter:['Ask about the charm','Watch the charm','I study what makes the charm light up','Offer another lead','This is the wrong place. Keep looking beyond here.','Point out the pulse'],
 echo:['Ask about the ward','Trace the light','I watch the edges of the glowing mark','Offer to help repair it','Let’s stop arguing. We can fix this together.','Show the weak corner']
};
export function approachFor(x,investigated){
 const t=storyFor(x),a=!x.adapted&&approaches[x.kind];
 if(!a)return {ask:'Ask what they want',inspect:'Read their reaction',action:'I study their expression and look for a way out',label:'Offer a way out',words:t.deal};
 const [ask,inspect,action,first,offer,clue]=a;
 return {ask,inspect,action,label:investigated&&clue||first,words:investigated||!offer?t.deal:offer};
}

// The speaker reacts to the thing the player inspected instead of reading
// the narrator’s clue aloud. These performances are for the built-in cast.
const caught={
 knife:['lowers the point a fraction.','Stop looking at it. Just tell me what you can spare.'],
 pickpocket:['tucks one wrist behind the other.','I must’ve caught my sleeve when we bumped into each other.'],
 pursuit:['turns the paper so you can see the sketch.','Here. Can you see the resemblance?'],
 harassment:['looks around at the silence.','Oh, come on. Nobody?'],
 extortion:['covers the later date with a thumb.','The office makes corrections all the time. That’s still your signature, isn’t it?'],
 impostor:['starts to count on one hand, then lets it fall.','You remember the others, right? Help me out here.'],
 rival:['raises an eyebrow.','Any time you’re ready. A yes or a no will do.'],
 accusation:['turns the broken end over in one hand.','I had it when I left home. I know I did.'],
 bandits:['plants a boot against the loose post.','Thinking of going around?'],
 ambush:['looks again at your clothes.','Where’s your insignia?'],
 scam:['tilts the packet away from the light.','Careful. The wrapping’s delicate.'],
 hunter:['turns the charm toward the distant light.','Hold still. I want to see if it does that again.'],
 echo:['traces the last corner twice.','Right there. It won’t hold.']
};
const alongside={
 lost:['holds the loose loop beside the trail.','Same twist in both strands. Want me to check the far end?'],
 blocked:['tests the ground beside the beam with a toe.','It’s firmer over here. I’ll go first if you like.'],
 storm:['squints through the sheets of rain.','If we wait for the wind to drop, we can make it across together.'],
 missing:['holds out a hand for the message.','Can I see the time again? I want to put these in order.'],
 animal:['crouches a few steps away.','Easy there. We’re trying to get you home.'],
 accident:['waves the nearest onlookers back.','Let that person through. Do you see who I mean?'],
 raincheck:['points to the contact at the bottom of the notice.','I’ll get a head count. Can you check whether they can take us?'],
 outage:['waits for the next light to blink on.','Keep talking so I can follow your voice.'],
 elevator:['leans toward the grille.','Hello? If you can hear us, say that again.'],
 lastTrain:['looks from the notice to the departures board.','That stop might be outside the station. Can you see a map?'],
 deadline:['holds the two notices side by side.','Take both of these. They’ll have to explain which one counts.'],
 rumor:['mouths the odd phrase.','Who said it to you first?'],
 beast:['holds very still and listens.','It’s waiting for that sound again. Let’s leave the path clear.'],
 rift:['counts softly in time with the light.','A little longer with every flash. Are you getting the same count?'],
 ward:['holds a palm above the broken edge.','That piece looks like it belongs here. See the angle?']
};
export function inspectionBeat(x,actor){
 if(x.adapted)return;
 return (actor?caught:alongside)[x.kind];
}
