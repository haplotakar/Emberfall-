import {themes,magical,tales,playable} from './anime-stories.js';
import {seedOf} from './names.js';
export const tones={
 slice:['Slice of life','A few small moments can change everything.'],
 shojo:['Shōjo','A glance, a small kindness, a feeling you cannot quite name.'],
 journey:['Shōnen','Goals, training, team spirit and the next great challenge.'],
 wistful:['Bittersweet','Old promises, quiet pauses and a road back to each other.'],
 wild:['Anime comedy','Friendly chaos, rivalries and spectacular misunderstandings.'],
 suspense:['Suspense','Unanswered questions and the courage to look closer.']
};
export const tropes={
 transfer:['Transfer student','The seat normally left empty suddenly belongs to someone new.'],
 seat:['Neighbors in class','Small conversations find a way across two desks.'],
 council:['Student council','A harmless favor turns into an unexpected responsibility.'],
 trip:['Class trip','Groups, routes and who gets the window seat need deciding.'],
 umbrella:['One umbrella','A rainy walk becomes an excuse to spend time together.'],
 exams:['Exams & study dates','A daunting test calls for a little help.'],
 sportsday:['Sports day','A relay race and a last-minute change of plans.'],
 rooftop:['Rooftop meetings','An out-of-the-way place becomes a regular meeting spot.'],
 summer:['Summer fireworks','A missed connection in the festival crowd.'],
 bento:['Packed lunches','An extra helping with more behind it than meets the eye.'],
 roomies:['Unexpected roommates','Learning to share space, quirks and morning routines.'],
 mistaken:['Mistaken identity','A familiar face leads to an unexpected mix-up.'],
 penpal:['Mysterious pen pal','An anonymous letter arrives at just the right moment.'],
 promiseRing:['A keepsake','An ordinary object holds a story for two people.'],
 outsider:['Reluctant hero','Everyone expects a hero to step forward.'],
 reincarnate:['Past life','A second life comes with a few pieces of the first.'],
 skills:['Unusual ability','A little-known talent might prove useful in surprising ways.'],
 rivalguild:['Rival guilds','The same prize draws two groups together.'],
 dungeon:['Dungeon party','A difficult expedition requires people who can trust each other.'],
 kingdom:['Hidden royalty','An uneasy link to a powerful family.'],
 guild:['Guild requests','A job on the board is only half the story.'],
 training:['Training partners','A personal goal turns practice into a daily ritual.'],
 familiar:['Spirit companion','An unlikely familiar keeps appearing at important moments.'],
 team:['Building a team','Everyone brings something different to the group.'],
 first:['New arrival','You’re finding your feet in a new place.'],
 childhood:['Childhood friends','A familiar face from years ago.'],
 club:['Club life','The team needs one more person.'],
 rival:['Friendly rivals','There’s always another reason to challenge each other.'],
 secret:['Hidden identity','You get to decide who knows your other side.'],
 chosen:['Chosen one','You never asked to carry everyone’s hopes.'],
 underdog:['Underdog','Others underestimate what you can do.'],
 mentor:['Mentor and apprentice','An old lesson comes back at an unexpected time.'],
 found:['Found family','A seat at the table, even on the hard days.'],
 festival:['Festival season','Booths, costumes, lanterns and long evenings.'],
 second:['Second chance','A fresh start with unfinished business.'],
 loop:['Time loop','The same small coincidence keeps happening.'],
 disguise:['Double life','Two circles of friends know you in very different ways.'],
 tournament:['Tournament arc','Train, face your rivals and earn their respect.'],
 legend:['Local legend','Rumors everyone knows but nobody can prove.'],
 road:['On the road','A traveling group and the next place to call home.'],
 strange:['Odd couple','An unlikely partner sees the world quite differently.'],
 promise:['An old promise','Something made long ago is still waiting to be kept.']
};
// These are atmosphere, recurring activities and talk prompts. They never
// store a completion flag or force an episode on somebody passing time.
const motifs={
 guardian:[['roof','Trace a streak of starlight','A tiny charm shines in the last light of day.'],['courtyard','Look for a missing charm','A bright ribbon is caught on a low branch.']],
 academy:[['lab','Practice a new technique','An open notebook shows a much easier way.'],['library','Compare old spellbooks','Two drawings show the same star in different skies.']],
 mecha:[['lab','Inspect a prototype','A small green light blinks in time with a distant sound.'],['gym','Practice a team maneuver','The timer stops a second earlier than expected.']],
 work:[['office','Read the shift board','An unclaimed task waits at the top of the list.'],['cafe','Take a late break','Someone has saved the last seat by the window.']],
 family:[['cafe','Plan a family meal','The old recipe is covered in handwritten changes.'],['studio','Sort through a keepsake box','Two photographs were stuck together for years.']],
 detective:[['library','Compare two accounts','Two people remember a different time on the same clock.'],['main','Retrace the last sighting','A tiny scratch on a post matches the sketch perfectly.']],
 folklore:[['courtyard','Follow the lanterns','The lantern at the end of the path has little paper ears.'],['library','Look up an old tale','The last page is covered with drawings of foxes.']],
 survival:[['main','Check the supplies','The last lantern still works.'],['courtyard','Scout a shelter','The high wall offers some protection from the wind.']],
 historical:[['office','Read an old proclamation','Someone has carefully removed the seal.'],['library','Find a neglected record','A faded family name turns up twice.']],
 cyber:[['corridor','Trace a signal','A flicker of light travels up the wall.'],['lab','Study a broken device','A battered case conceals a pristine little screen.']],
 space:[['roof','Chart the stars','A star has gone missing from the old chart.'],['office','Check the flight log','Someone circled a route in blue pencil.']],
 games:[['club','Try a new strategy','One change completely alters the first round.'],['gym','Practice a combo','The hardest part turns out to be the timing.']],
 craft:[['studio','Repair a keepsake','A tiny maker’s mark appears under the dust.'],['main','Trade for supplies','A parcel sits on the step with one corner undone.']],
 animals:[['courtyard','Follow the little paw prints','The trail ends underneath a warm patch of sun.'],['main','Put out some water','An inquisitive nose appears around the corner.']],
 musicDrama:[['music','Try a different arrangement','An old harmony leaves space for another voice.'],['club','Discuss the next performance','An unexpected name appears on the set list.']],
 sword:[['gym','Try a new stance','A small adjustment makes all the difference.'],['courtyard','Master a footwork pattern','Two sets of footprints cross in the dust.']],
 noir:[['corridor','Watch the side door','It swings open a moment after the light goes out.'],['office','Compare the records','Three entries were made with the same pen.']],
 ocean:[['main','Study a route by water','The tide marks reach higher than expected.'],['roof','Check the horizon','A single white sail cuts across the distance.']],
 rural:[['courtyard','Find the first signs of spring','Tiny green shoots push through an old stone wall.'],['main','Take the scenic route','The quiet road winds past a field of wildflowers.']],
 comics:[['studio','Sketch a first page','The first two panels almost seem to move.'],['club','Trade rough drafts','The same character appears in both sketches.']],
 daily:[['cafe','Compare favorite snacks','There is exactly one warm pastry left.'],['main','Walk the long way back','Your usual shortcut is full of neighbors swapping stories.']],
 comedy:[['club','Practice a double act','There is a suspicious noise inside the mascot head.'],['cafe','Try the mystery special','Nobody seems willing to explain the menu today.']],
 romcom:[['main','Share an umbrella','Two identical umbrellas lean against the wall.'],['studio','Make a little gift','A paper crane has landed in exactly the wrong bag.']],
 school:[['club','Help with the club','A hand-painted sign is looking for one last volunteer.'],['lecture','Study with someone','A doodle in the margin looks uncannily like you.']],
 music:[['music','Rehearse a duet','An unfinished melody floats down the hall.'],['studio','Design a stage outfit','Someone has pinned a sketch to the mirror.']],
 sport:[['gym','Practice the handoff','A team is trying one last practice run before sunset.'],['courtyard','Race a friend','Your personal best is still up on the board.']],
 mystery:[['library','Compare clues','A fresh bookmark has appeared in the wrong volume.'],['roof','Look for patterns','An odd sequence of lights blinks in the distance.']],
 spirit:[['main','Follow the bells','For a moment the bells seem to ring in reply.'],['corridor','Check the reflection','A passing reflection lingers a heartbeat too long.']],
 quest:[['office','Check the notice board','Someone has pinned up an urgent request.'],['main','Map a new route','The old way forward is closed for repairs.']],
 fantasy:[['lab','Research an old legend','A book bound in blue is open to a drawing of a lost city.'],['library','Study ancient symbols','A hand-drawn map has a path that ends in the sky.']],
 isekai:[['roof','Look for a way home','An unfamiliar constellation reminds you of somewhere else.'],['main','Compare two worlds','For a second the street sounds exactly like home.']],
 battle:[['gym','Spar with a rival','A challenger is waiting in the practice ring.'],['courtyard','Train as a team','The team has a new formation to try.']],
 science:[['lab','Test a prototype','A small red light starts blinking on the control panel.'],['roof','Chart the night sky','A streak of light crosses the sky in perfect silence.']],
 food:[['cafe','Cook together','Something sweet is cooling on the counter.'],['courtyard','Plan a picnic','A lunch box with two pairs of chopsticks is waiting.']],
 healing:[['roof','Tend a plant','New green leaves are pushing up between the stones.'],['courtyard','Sketch the view','A quiet bench catches the last of the sunshine.']],
 court:[['office','Broker an agreement','Two rival groups have asked for a meeting.'],['music','Practice a formal dance','The orchestra is warming up for a masked ball.']],
 journey:[['main','Find a scenic path','An old map shows a tiny detour through the hills.'],['studio','Draw a travel journal','A blank page waits between two faded postcards.']],
 drama:[['courtyard','Write a letter','A half-finished apology is lying under a bench.'],['cafe','Talk things through','Two people are trying to work up the nerve to speak.']]
};
export function validMix(d){
 return !!d&&typeof d.tone==='string'&&Object.hasOwn(tones,d.tone)&&[[d.genres,themes],[d.tropes,tropes]].every(([a,b])=>
   Array.isArray(a)&&a.length<=Object.keys(b).length&&new Set(a).size===a.length&&a.every(k=>typeof k==='string'&&Object.hasOwn(b,k)));
}
export function mixFor(d,day){
 const gs=d.genres.length?d.genres:['daily'];
 const ix=seedOf(String(d.seed))%gs.length;
 const genre=gs[(ix+day)%gs.length];
 const [room,move,line]=motifs[genre][(Math.floor(day/gs.length)+ix)%2];
 const trope=d.tropes.length?d.tropes[(ix+day)%d.tropes.length]:undefined;
 return {genre,room,move,line,trope};
}
export function promptMix(d,t=0){
 if(!validMix(d))return;
 const today=mixFor(d,Math.floor(t/1440));
 return {genres:d.genres.map(g=>themes[g]),tropes:d.tropes.map(k=>tropes[k][0]),tone:tones[d.tone][0],atmosphere:tones[d.tone][1],
    recurring:today.trope?tropes[today.trope][1]:undefined,
    guidance:'Let these influences color everyday conversation, physical reactions and adventures. They are ongoing themes. Follow the actual event. Leave room for quiet moments. Never force an ending, a romance or a new fact.'};
}
export function suggestedTales(d){
 const list=Object.values(tales).filter(x=>playable(x.id,d.preset)&&
   !(d.arc==='off'&&x.group==='romcom')&&!(!magical(d.preset)&&x.needsMagic));
 const score=t=>(d.genres.includes(t.group)?10:0)+(d.tropes.includes(t.id)?5:0)+(d.set===t.group?1:0);
 return list.sort((a,b)=>score(b)-score(a));
}
