// All dialogue, objectives and endings in the story player come from the
// local book. Each thread carries its own stage, choices and fallout.
export const settings={
 modern:['Modern','City lights, ordinary lives and big dreams.','japanpark'],
 arcane:['Modern with magic','A familiar city with a hidden second life.','arcanemarket'],
 fantasy:['Fantasy','Guilds, old kingdoms and living legends.','realmpark'],
 isekai:['Isekai','A second life after crossing into another world.','isekaidocks'],
 future:['Sci-fi','Orbital cities, machines and distant planets.','citystation']
};
export const sets={
 school:['High school','campus','Classes, lunch breaks and after-school clubs.'],
 city:['Neighborhood','japanmarket','Friends, rivals, local shops and hidden corners.'],
 guild:['Adventure guild','tavern','A notice board, a party and a job to take on.'],
 court:['Royal court','realmhome','Alliances, masked balls and a disputed throne.'],
 frontier:['Frontier town','realmland','A settlement on the edge of the unknown.'],
 road:['Traveling party','realmpark','A caravan with a new horizon each day.'],
 idol:['Performing arts','cityland','Rehearsals, auditions and the spotlight.'],
 fleet:['Starship crew','isekaidocks','Pilots, engineers and a sky full of questions.']
};
export const relationshipArcs={
 off:['Friends only','Build friendships and rivalries without dating.'],
 open:['Let it unfold','See who you connect with over time.'],
 slow:['Slow burn','Small gestures and trust over several days.'],
 friend:['Friends to lovers','Could there be more to an easy friendship?'],
 childhood:['Childhood friends','An old promise, a new feeling and a familiar face.'],
 rival:['Rivals to romance','Earn each other’s respect through competition.'],
 secret:['Secret crush','A brave note could change an uncertain friendship.'],
 opposites:['Opposites attract','Share something you usually keep to yourself.'],
 neighbor:['Next-door neighbors','Shared walks home and a thousand little chances.'],
 reunion:['Reunion','A friend returns after years apart.'],
 pretend:['Pretend date','An act for the festival, with no promise of real feelings.'],
 triangle:['Love triangle','Two possible crushes. Each can choose to stay friends.']
};
export const themes={
 daily:'Slice of life',comedy:'Comedy',romcom:'Romantic comedy',school:'School life',
 music:'Music & idols',sport:'Sports',mystery:'Mystery',spirit:'Supernatural',quest:'Adventure',
 fantasy:'High fantasy',isekai:'Another world',battle:'Action & rivals',science:'Sci-fi & mecha',
 food:'Cooking',healing:'Cozy & healing',court:'Court intrigue',journey:'Travel',drama:'Drama',guardian:'Magical girl',academy:'Magic school', mecha:'Giant robots',
 work:'Workplace',family:'Family life',detective:'Detective',folklore:'Yōkai & folklore',survival:'Survival',
 historical:'Historical',cyber:'Cyberpunk',space:'Space opera',games:'Games & esports',craft:'Crafting & shops',animals:'Animal companions',
 musicDrama:'Band drama',sword:'Martial arts',noir:'Thriller',ocean:'Seafaring',rural:'Country life',comics:'Art & manga'
};
export const tales={};
function tale(id,group,name,steps,art,needsMagic=false){
 const scenes=steps.map(([room,line,one,right,two,left])=>({room,line,
   choices:[{move:one,result:right},{move:two,result:left}]}));
 tales[id]={id,group,name,scenes,art,needsMagic};
}
tale('transfer','school','The empty seat',[
 ['lecture','One seat is free. There’s a pencil case on the chair and a welcome note tucked beneath it.','Ask who usually sits here','The room goes quiet. A classmate was away for a whole term.','Write back on the note','A second note appears. “Meet where the morning sun lands.”'],
 ['courtyard','A student is sketching the seat you chose, down to the scratches in the wood.','Offer to share the desk','They pull a second chair into the drawing.','Ask to sit for a portrait','They draw you smiling. “That was the hardest part,” they admit.'],
 ['lecture','Two name cards lie on the desk when the morning bell rings.','Introduce each other','The class cheers loudest for the person coming back.','Swap notes for another day','By the end of term there’s a whole book of them.']
],'campus');
tale('festival','school','The festival after dark',[
 ['club','The culture festival opens tomorrow. Your class has a cardboard castle, three lanterns and no leading actor.','Audition for the lead','Your improvised villain gets a standing ovation.','Make a shadow play','The cardboard castle fills with tiny moving figures.'],
 ['studio','Rain is leaking through the painted sky. The audience is already lining up.','Paint the storm into the story','The thunder arrives exactly on cue.','Turn the castle inside out','The silver lining becomes a sky full of stars.'],
 ['courtyard','One lantern is left. Everyone wants a say in where it goes.','Light the walk home','Strangers follow its glow back to the festival.','Bring the whole cast onstage','Under one tiny light, nobody has to take a bow alone.']
],'japancafe');
tale('election','comedy','Accidental president',[
 ['office','A mix-up on the ballot puts you in charge for a week. Your first request is from a cat.','Give the cat a title','The new secretary immediately sleeps on the paperwork.','Look for its owner','Half a dozen people claim the same cat by different names.'],
 ['cafe','There’s a line down the hall for your first public meeting. Everyone has brought tuna.','Hold a naming contest','The winning name is President. Your job is in danger.','Start a care roster','Every lunch break gets a volunteer. One person signs up twice.'],
 ['office','The real election results arrive. Your temporary badge is suspiciously covered in fur.','Hand over the badge','The new president agrees to office hours on the windowsill.','Stay on as deputy','Your first duty is opening doors for your boss.']
],'campus');
tale('relay','sport','One lap to go',[
 ['gym','Your fastest teammate has dropped out. The reserve can run, but freezes at the sound of a crowd.','Train before sunrise','With empty seats watching, the baton changes hands perfectly.','Practice to a recorded cheer','It sounds ridiculous. Soon everyone is laughing too hard to be scared.'],
 ['courtyard','A rival offers a practice race. They know your handoff is weak.','Race them','They beat you by half a step and show you why.','Trade training tips','Your rival has the same nerves. You agree on a signal.'],
 ['gym','The final lap begins. Your teammate looks for you in the stands.','Lead the chant','Their stride settles into its rhythm. The whole team crosses together.','Give the quiet signal','One nod is enough. They run a personal best.']
],'citypark');
tale('band','music','Four bars of silence',[
 ['music','The last four bars on the band’s audition sheet are blank. Someone has written your name over them.','Improvise an ending','The drummer follows. The others exchange a look of surprise.','Leave the silence','In the gap you hear the audience humming together.'],
 ['club','A demo circulates with the wrong name on the cover. The band is split over whether to pull it.','Record a live take','You can hear every breath and every tiny mistake. It feels like your band again.','Ask everyone to sign the cover','The case comes back with a thank-you from the first listener.'],
 ['music','The red recording light comes on. This time the last four bars are yours.','Pass the solo around','One by one, the others add their own ending.','Turn to the audience','A room full of voices finishes the song.']
],'cityland');
tale('stage','music','The understudy',[
 ['studio','Your dance crew’s center has lost their voice. The showcase starts in three rehearsals.','Learn the center part','A mirror full of raised arms follows your count.','Redesign the routine','The formation becomes a conversation between two dancers.'],
 ['corridor','A scout asks which member the crowd should be watching.','Name the quietest member','They nearly drop their water bottle.','Invite the scout to rehearsal','The scout catches you teaching one another the difficult steps.'],
 ['club','The curtain catches halfway up. Only the front row can see you.','Start in the aisle','The audience makes room for a procession through the hall.','Use the curtain as a screen','Every movement becomes a silhouette twice its usual size.']
],'citywork');
tale('bento','food','The lunchbox bet',[
 ['cafe','A handwritten challenge sits beside the last rice ball. “Make a lunch worth remembering.”','Cook a family favorite','The smell brings an unexpected visitor to the kitchen.','Invent a new filling','The first bite is a disaster. The second batch disappears in seconds.'],
 ['courtyard','The judge forgot their lunch. So did three other people.','Share the entry','There’s nothing left to judge except four very happy faces.','Teach everyone the recipe','You turn a picnic table into a cooking class.'],
 ['cafe','A new request comes in for tomorrow. It has six signatures.','Open a lunch club','The first rule is that nobody eats alone unless they want to.','Write a tiny cookbook','Someone adds a penciled note. “Page three tastes like home.”']
],'japancafe');
tale('umbrella','romcom','Two under one umbrella',[
 ['main','A downpour catches everyone on the way out. A familiar red umbrella tilts in your direction.','Ask to walk together','The two of you try to match steps and end up laughing.','Wait under the awning','A second person stays behind. The rain slows to a soft drumbeat.'],
 ['cafe','Two orders of the same oddly specific drink arrive at the counter.','Trade cups','There is a doodle of a tiny umbrella on the other sleeve.','Compare favorite places','Half the spots on your lists are the same.'],
 ['main','The sky is clear today. A red umbrella is waiting anyway.','Suggest another walk','This time nobody needs the excuse of rain.','Return it with a note','On the way home a paper umbrella appears in your pocket.']
],'japanstation');
tale('lost','daily','The last train home',[
 ['main','The final ride leaves without you. A visitor on the platform seems just as lost.','Check the old timetable','There is a handwritten stop missing from the printed copy.','Ask the attendant','A spare lantern and a map come across the desk.'],
 ['courtyard','The long way home passes a tiny market that only opens at night.','Try the midnight special','The cook sends a second portion along for the road.','Help close a stall','The owner points out a shortcut along the canal.'],
 ['roof','Dawn catches you above the old stop. The first ride of the day is pulling in.','Take the scenic route','A familiar face saves you a seat by the window.','Walk the last stretch','You know this road well enough to show someone else the way.']
],'citystation');
tale('garden','healing','A garden above the noise',[
 ['roof','Behind the broken pots, one sunflower has pushed its way out of a crack.','Bring it fresh soil','A small label appears with a date from years ago.','Build a windbreak','An old ribbon catches around your wrist. There is a name sewn into it.'],
 ['library','A photograph shows a row of students tending this very garden.','Trace the names','A former gardener sends you an envelope of saved seeds.','Make a new page','Someone brings a camera and asks where to stand.'],
 ['roof','The first new shoots have arrived. It is still very quiet up here.','Invite a few friends','Everyone finds a little patch to care for.','Keep a quiet bench','A notebook beside it fills with sketches by people who needed a rest.']
],'japanpark');
tale('vanish','mystery','A name in the margin',[
 ['library','Every copy of the same book has a different ending. All of them mention a place you know.','Compare publication dates','The oldest copy has a loose page hidden behind the spine.','Ask who borrowed them','The borrowing slips form an arrow when laid in a row.'],
 ['studio','A desk holds fresh ink and a drawing of the room above you.','Fit the pages together','A map appears, with the last step left blank.','Wait for the writer','A nervous illustrator admits they want someone else to finish the tale.'],
 ['roof','The final book lies open under a paperweight. You have found the secret writing club.','Write a new ending','The next reader gets a mystery all their own.','Make a place for everyone','The club adds a blank page for each new voice.']
],'cityland');
tale('clock','spirit','The thirteenth chime',[
 ['corridor','At noon, the old clock strikes thirteen. For one second every reflection faces the wrong way.','Count the echoes','The extra chime is coming from the far end of the hall.','Cover the mirror','A message appears in the dust. “I missed the last bell.”'],
 ['music','A dusty music box plays one note too many. A shadow taps its foot in time.','Play along','A long-forgotten rehearsal begins again in the glass.','Wind it backwards','A small silver key drops from the cylinder.'],
 ['main','A figure in an old uniform stands just beyond the gate, waiting.','Open the gate','The figure salutes. At noon tomorrow, there are only twelve chimes.','Ring the last bell','Every reflection bows in thanks, a heartbeat before you do.']
],'arcanedocks');
tale('shrine','spirit','A fox at the crossroads',[
 ['courtyard','A fox in a paper mask steals the map. It stops twice to make sure you are following.','Follow the fox','It leaves a little trail of bells all the way to the old path.','Offer it a snack','The fox gives back half the map, with a paw print over a hidden spring.'],
 ['main','Two paths lead to the same crooked tree. Only one casts a shadow.','Take the bright path','A row of lanterns springs to life as you pass.','Take the shadowed path','The fox waits at every turn until you catch up.'],
 ['roof','The map points to the sky. For a moment you can see a road between the stars.','Help the fox go home','A distant bell rings once for every step it takes.','Ask for a way back','The paper mask is yours now. Inside is a promise of another visit.']
],'japanland');
tale('ward','fantasy','A crack in the ward',[
 ['lab','The barrier protecting the district has a tiny gap. On the other side, something is knocking politely.','Study the runes','The missing rune means “guest.”','Knock back','A small voice asks if the door is finally open.'],
 ['library','The first keepers left two instructions. Welcome travelers. Protect the town.','Design a safe crossing','You draw a gate that can be closed from either side.','Find a translator','A spirit with a talent for old languages offers to help.'],
 ['main','A procession of lost creatures gathers at the glowing seam.','Open a guarded passage','The procession files through, leaving tiny gifts for the watch.','Arrange a meeting','The first treaty between the two sides fits on a single leaf.']
],'arcanemarket',true);
tale('familiar','fantasy','Chosen by a familiar',[
 ['courtyard','A palm-sized dragon lands on your bag. Its registration tag lists a rider who retired a century ago.','Offer a perch','It settles on your sleeve and points at a faded crest.','Check the tag','A second name is scratched on the back. It changes as you read.'],
 ['library','The old bond ledger lists one condition. A familiar chooses its own partner.','Ask what it wants','It draws a mountain and two figures in the snow.','Show it the open window','It circles the roof once and returns with a flower in its teeth.'],
 ['roof','A gust lifts the pages of the contract. The little dragon offers you the pen.','Promise to travel together','Two signatures appear, one in ink and one in smoke.','Let it come and go','It leaves a bell that rings whenever it wants to visit.']
],'realmgate',true);
tale('guild','quest','First guild commission',[
 ['office','The lowest-ranked job on the board is to deliver an empty box. The pay could buy a house.','Ask about the client','The clerk lowers their voice. “They’ve been asking for a new courier every day.”','Weigh the box','It is a little heavier every time somebody makes a promise.'],
 ['main','Another courier blocks the road with a matching parcel. Neither of you has an address.','Follow the postmarks','Every mark points to the old departure hall.','Pool your clues','The lids make a picture when held side by side.'],
 ['club','The parcels belong to a pair of friends who never managed to say goodbye.','Arrange a reunion','The friends finally meet. The boxes feel light again.','Deliver the letters inside','Two answers arrive the next day. Both ask for the same courier.']
],'tavern');
tale('raid','quest','Under the old city',[
 ['lab','A trapdoor opens under the workshop. The air below smells of salt and orange peel.','Test a climbing line','Three tugs come back from someone below.','Sketch a route','The tunnels line up with a vanished street on your oldest map.'],
 ['corridor','A flooded staircase separates your party from a stranded survey team.','Rig a bridge','The first person across carries a waterproof case of drawings.','Find the drain','As the water falls, an entire street comes into view.'],
 ['main','The expedition leader wants to seal the ruins. A crowd is gathering outside.','Return with a guide','Safe tours fund the restoration of the old street.','Make a public record','The drawings become a traveling exhibit while the tunnels recover.']
],'realmland');
tale('return','isekai','A ticket to yesterday',[
 ['main','The departure sign shows the name of your old hometown. You have not seen that alphabet since you crossed worlds.','Ask for a ticket','The fare is a single memory, told honestly.','Read the fine print','The return route opens only when two people agree to remember each other.'],
 ['library','A notebook in your own handwriting describes a day you have not lived yet.','Leave a message','A reply appears beneath it. “You still get to choose.”','Change one detail','The ink ripples and two possible routes appear.'],
 ['roof','A door opens on the skyline. Somewhere far away your old alarm is ringing.','Visit the old world','You return at sunrise with a photograph and a better answer to where you belong.','Stay for now','The door folds itself into a ticket. There will be another chance.']
],'isekaidocks');
tale('loop','isekai','The repeating morning',[
 ['lecture','You hear the same greeting for the third morning in a row. This time someone else mouths the next words.','Change your answer','The person across from you gasps. “You remember too?”','Test the clock','It skips the same minute every time a certain song starts.'],
 ['music','A rehearsal has been stuck on the same difficult phrase for days.','Change the tempo','The missing minute returns in the spaces between notes.','Let someone else conduct','A different ending takes shape. The clock moves forward.'],
 ['courtyard','Tomorrow finally appears on the calendar. You have one minute left to spend twice.','Thank your partner','They knock on your door the next morning with a completely new greeting.','Leave a time capsule','A year from today, two friends will open it together.']
],'isekaimarket');
tale('tourney','battle','The open tournament',[
 ['gym','Your rival has entered you both as a team. The first match is in an hour.','Challenge the pairing','Your rival admits the other teams are counting on you to argue.','Set ground rules','You agree on one signal that means “switch places.”'],
 ['courtyard','The reigning team knows every move in your practice routine.','Change tactics','A feint gives your partner the opening they needed.','Trust your rival','For once they pass the winning move to you.'],
 ['gym','The final round ends in a draw. The judges offer one more match.','Take the rematch','You finally learn to move as one. Your opponents ask to train together.','Share the title','Your rival smiles before the crowd even starts cheering.']
],'realmgate');
tale('mecha','science','Signal from Unit Seven',[
 ['lab','A training machine with no pilot starts copying your movements. A tiny help light blinks inside the cockpit.','Connect the simulator','A second control panel appears, synchronized with a distant station.','Send a light signal','A hesitant reply spells out coordinates for a broken relay.'],
 ['studio','The flight crew can spare only one part. You can repair the radio or the steering.','Repair the radio','A stranded pilot talks you through a manual launch.','Repair the steering','Unit Seven plots a rescue course with your hand on the controls.'],
 ['roof','The rescue beacon moves into range just as the power meter turns red.','Tow the pod home','Two machines land side by side. The pilot waves through the glass.','Share your remaining charge','The pod comes to life and guides both of you back.']
],'citystation');
tale('stars','science','Postcards from orbit',[
 ['office','A bundle of postcards arrives from a space station that has not launched yet.','Check the stamps','The ink contains a tiny projection of tomorrow’s weather.','Read the addresses','The cards are addressed to the people building the station.'],
 ['lab','The builders cannot agree on which experiment to send into orbit.','Suggest a garden','The engineers start comparing their favorite fruit trees.','Suggest an observatory','The artists volunteer to draw star maps for the first visitors.'],
 ['roof','Launch day arrives. One blank postcard is left in your pocket.','Write to the future','A reply drifts down before the rocket clears the clouds.','Send the whole bundle','From then on, a new envelope arrives every time the station passes overhead.']
],'isekaidocks');
tale('crown','court','The borrowed crown',[
 ['office','A messenger asks you to carry the royal seal. An identical seal already sits on the desk.','Check the wax','One impression is a mirror image. Its owner works in the printing room.','Question the messenger','They admit a second courier took the longer route.'],
 ['studio','Two invitations call for the same chair at the council table. One is written in very old ink.','Ask the archivist','The seat was promised to the river towns generations ago.','Read both aloud','The crowd notices a second signature hidden in the border.'],
 ['courtyard','The council waits for a verdict. The young heir has put the crown on an empty chair.','Invite both parties','A longer table is carried out. Nobody has to stand outside.','Call a public vote','A river pilot becomes the first elected speaker.']
],'realmhome');
tale('ball','court','A mask made of moonlight',[
 ['studio','A folded mask arrives with a request. Find its owner before the midnight dance.','Follow the silver thread','It matches a costume borrowed for one evening.','Try the invitation desk','The guest list has a blank space between two famous families.'],
 ['music','The orchestra knows the mystery guest by a melody instead of a name.','Ask for a rehearsal','An unseen dancer keeps time behind a curtain.','Join the dance','A stranger recognizes the mask and offers a meeting.'],
 ['courtyard','The missing guest wants one night away from the expectations of court.','Offer to keep their confidence','A quiet dance ends in a grateful smile.','Invite them to join your friends','For a little while nobody asks which house they belong to.']
],'realmpark');
tale('detour','journey','The road of a hundred stops',[
 ['main','The bridge is down. A stranger suggests a route absent from every official map.','Hire a guide','They know the old paths and a hundred stories to go with them.','Trust an old compass','The needle settles on a distant water tower.'],
 ['courtyard','A tiny settlement is preparing a farewell feast for the very last caravan.','Stay to help','The elders give you directions to a safer crossing.','Ask why the caravans stopped','An old ferry needs just one piece of its missing wheel.'],
 ['studio','The workshop holds enough spare timber for one repair.','Restore the ferry','At dawn a line of travelers waits by the water.','Build a footbridge','Everyone carries a plank. By sunset the two banks are joined again.']
],'rural');
tale('letters','drama','Letters never sent',[
 ['office','A bag of undelivered letters has been found behind a wall. One envelope bears a familiar name.','Look for the sender','The handwriting belongs to someone who moved away years ago.','Find the addressee','They remember exactly which day the post went missing.'],
 ['library','A returned book holds a photograph of two friends turned away from each other.','Ask for both sides','Two versions of an old argument share a surprising detail.','Arrange a chance to talk','Both friends arrive early and sit at opposite ends of the room.'],
 ['courtyard','A letter changes hands. For a long time nobody opens it.','Give them some room','When you come back, they are writing a new letter together.','Stay for the story','It takes all afternoon. The last page begins with an apology.']
],'japanpark');
tale('double','comedy','The secret double life',[
 ['main','A local mascot waves at you using a signal only your friend group knows.','Wave back','The mascot drops a schedule and runs straight into a sign.','Follow the parade','A familiar laugh comes from inside the enormous head.'],
 ['studio','Two people are due to appear at once. There is only one costume and a very short break.','Volunteer as a double','You get a crash course in waving and walking sideways.','Make a tiny puppet','A second mascot makes its debut from behind a curtain.'],
 ['club','Someone has requested both mascots for the closing photo.','Use a carefully placed mirror','The photographer catches on and plays along.','Bring out the entire crew','The photo becomes a thank-you to everyone behind the show.']
],'japanmarket');
tale('exam','school','The study pact',[
 ['lecture','A practice test comes back covered in red marks. An unexpected rival offers a deal.','Trade your best subjects','Each of you has the exact notes the other one needs.','Propose a friendly contest','A scoreboard goes up. First place owes everyone snacks.'],
 ['library','Someone finds a sealed answer sheet under the desk.','Turn it in','The teacher replaces it with a packet of practice questions.','Ask the group to move','You choose a new corner and start a shared notebook.'],
 ['lecture','Exam day arrives. A classmate looks ready to give up.','Share a memory trick before the bell','During the test you notice a small, relieved smile.','Organize a study circle for next term','The group meets again even after the scores come out.']
],'campus');
tale('rescue','battle','A hero on a day off',[
 ['cafe','The lights go out during a perfectly ordinary lunch. A small voice calls from the stalled lift.','Answer the voice','A frightened passenger starts counting slowly with you.','Call the maintenance crew','They need someone to guide them through the dark.'],
 ['corridor','The backup lights are fading. A crowd has formed around the lift.','Organize a path for the crew','People line the path with pocket lights.','Keep talking to the passengers','A shaky voice tells a joke. The crowd laughs with relief.'],
 ['main','The doors slide open. A reporter asks who saved the day.','Introduce the whole team','The next morning everyone is squeezed into one headline photo.','Slip back to lunch','A handwritten thank-you waits beside your seat.']
],'citywork');
tale('confession','romcom','A note in the wrong bag',[
 ['club','A tiny envelope addressed to “the one with the kind smile” falls out of your bag.','Ask quietly who lost it','Three people check their bags at once.','Make a lost-and-found box','A second note arrives asking for a little patience.'],
 ['library','The writer wants to speak for themselves. They just need someone to rehearse with.','Play the listener','The first attempt sounds like a weather report. The second sounds honest.','Share a little courage','They decide to ask for a walk instead of a big declaration.'],
 ['main','Two people stand under the clock, both holding tiny envelopes.','Give them privacy','On the way out you hear a laugh of pure relief.','Offer a friendly wave','They wave back, then turn to each other. The rest is theirs to tell.']
],'japanland');
tale('odd','mystery','The rooftop detective club',[
 ['roof','Every morning a chalk arrow points at a different window. Today it points at yours.','Sketch the pattern','The arrows trace the shape of an old constellation.','Check the chalk','There are tiny blue flecks from a costume shop.'],
 ['library','A forgotten poster advertises a treasure hunt from ten years ago.','Read the small print','The prize was never claimed. The last clue is a riddle about light.','Ask the organizer','They hand you a brass key with a star-shaped handle.'],
 ['studio','A box in the sunlight holds a stack of predictions about the future.','Find the original writers','Most predictions are wrong. Nobody minds.','Add new predictions','The club sets a date to open the box in another ten years.']
],'cityland');
export const magical=key=>key==='arcane'||key==='fantasy'||key==='isekai';
export function playable(id,preset){
 const t=tales[id];
 return typeof id==='string'&&!!t&&Object.hasOwn(tales,id)&&(!t.needsMagic||magical(preset));
}
export const startThread=id=>({id,stage:0,results:[],choices:[]});
export function currentBeat(thread){
 const t=tales[thread.id],beat=t?.scenes[thread.stage];
 if(!beat)return;
 return {...beat,title:t.name,previous:thread.results.at(-1)};
}
export function decideBeat(thread,choice){
 const beat=currentBeat(thread),pick=beat?.choices[choice];
 if(!pick||![0,1].includes(choice))throw Error('Choose a current story action.');
 thread.results.push(pick.result);thread.choices.push(choice);thread.stage++;
 return pick;
}
export function validThread(q){
 return !!q&&typeof q.id==='string'&&Object.hasOwn(tales,q.id)&&Number.isInteger(q.stage)&&q.stage>=0&&q.stage<=3&&
   Array.isArray(q.choices)&&Array.isArray(q.results)&&q.choices.length===q.stage&&q.results.length===q.stage&&
   q.choices.every((c,i)=>[0,1].includes(c)&&tales[q.id].scenes[i].choices[c].result===q.results[i]);
}
