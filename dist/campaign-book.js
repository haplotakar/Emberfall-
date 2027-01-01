import {storyKey,placeKeys} from './map.js';
import {areaKey} from './rooms.js';

// Original campaigns. Site roles resolve against the current world when a
// chapter is played, so a renamed or removed venue cannot strand the party.
export const playStyles={life:'Life & Romance',adventure:'Adventure RPG',hybrid:'Hybrid'};
export const styleNotes={
 life:'Focus on people, everyday life and the stories you choose. Campaigns stay paused.',
 adventure:'Keep an objective in view and put campaign moves first. Chat is always available.',
 hybrid:'Mix everyday scenes with expeditions. Open the campaign when you want to take a turn.'
};
export const paths={
 vanguard:{name:'Vanguard',skill:'strength',gift:'Stronger strikes and one extra point of protection when guarding.',icon:'do'},
 scout:{name:'Scout',skill:'agility',gift:'Better fieldwork. Studying a foe gives +4 instead of +2.',icon:'compass'},
 envoy:{name:'Envoy',skill:'charm',gift:'Better persuasion. An appeal removes an extra point of resistance.',icon:'chat'},
 weaver:{name:'Spellweaver',skill:'magic',gift:'Stronger spell checks. A successful binding removes one extra point of resistance.',icon:'spark'}
};
export const difficulties={gentle:'Gentle · easier checks, less harm',standard:'Standard',perilous:'Perilous · higher checks, more harm'};

// The first choice earns trust. The second secures cover. Each choice
// also changes what happens in the next chapter, or the ending.
export const campaigns={
 ferry:{
  name:'The Last Ferry',theme:'Rescue',icon:'drop',
  hook:'A ferry comes back empty. Eleven passengers signed the ledger. Someone tore out the twelfth name.',
  acts:[
   {site:'docks',name:'The cut rope',
    opening:'The pilot has set up a search desk under a tarpaulin. A cut mooring line and a child’s life jacket lie on a wet ferry stub.',
    lead:'Salt has dried on the inside of the stub. The passengers stepped off at an unlisted landing.',
    foe:'The dock patrol',challenge:'The patrol captain knots the broken line around one wrist. “Last chance. Step away from that desk.”',
    intent:'Seize the evidence and scatter the witnesses',maneuver:'Pocket the torn stub',appeal:'Get the patrol to hear a witness',
    reveal:'The pilot finally lets go of the rope. A passenger paid him to make a second stop, then never came back.',
    choices:[['Protect the pilot','The pilot slips you a list of passengers who traveled under borrowed names.'],['Secure the search desk','The patrol guards the evidence and lends you a reinforced coat.']]},
   {site:'market',name:'Eleven packed lunches',
    echo:['The pilot’s list leads you straight to a lunch counter.','The patrol sends a runner with the name of a lunch vendor.'],
    opening:'A vendor remembers packing eleven lunches and a twelfth bundle with a heavy iron buckle.',
    lead:'A trail of spilled soup leads to a sketch of the iron buckle. It doubles as a floodgate key.',
    foe:'The toll collectors',challenge:'The older collector nods to the driver. “On my signal. If they want through, they can pay like everyone else.”',
    intent:'Pin you between two loaded carts',maneuver:'Cut the cart harness',appeal:'Expose the false toll',
    reveal:'A collector drops a fistful of damp coins. The passengers are trapped behind a gate, and the tide is rising.',
    choices:[['Send a warning ahead','People along the bank answer by hanging white sheets in their windows.'],['Borrow the winch','A pair of workers set a safety line where the current is strongest.']]},
   {site:'tavern',name:'The twelfth name',
    echo:['From the window you can see a line of white sheets along the bank.','A worker brings good news. The safety line is holding.'],
    opening:'A woman with wet cuffs grips a brass whistle under the table. The last passenger was the gatekeeper herself.',
    lead:'Two short signals will summon the upstream crew to take the strain.',
    foe:'The gatekeeper',challenge:'“I can open it,” the keeper says. Her hand trembles. “Tell me how to do it without flooding the lower bank.”',
    intent:'Give the emergency signal',maneuver:'Catch the whistle',appeal:'Convince her to share the risk',
    reveal:'A cheer rolls up from the bank. All eleven passengers are safe. The keeper waits for your verdict.',
    choices:[['Bring her before the families','At sunrise she reads every name aloud. By winter a second pilot is required on every trip.'],['Give her a place on the rescue crew','The keeper spends the winter marking dangerous currents. Her twelfth name stays on the ferry ledger.']]}
  ]
 },
 seal:{
  name:'A Borrowed Seal',theme:'Intrigue',icon:'key',
  hook:'Every house on one street has the same eviction notice. The signature belongs to someone who died last spring.',
  acts:[
   {site:'market',name:'Fresh ink',
    opening:'The ink on the last notice is still tacky. A seller across the street quietly turns her sign to Closed.',
    lead:'There is a tiny reversed letter at the bottom of every notice. They came from a single damaged stamp.',
    foe:'The debt collectors',challenge:'A collector holds out his hand. “Give me the notice. You’ve had your warning.”',
    intent:'Tear down the last copy',maneuver:'Switch the papers',appeal:'Call for a public reading',
    reveal:'The paper carries the watermark of a relief fund. Its missing ledger is due to be sold tonight.',
    choices:[['Let the seller testify','The seller brings a witness who recognizes the auctioneer’s handwriting.'],['Safeguard the evidence','The originals go into a steel case. A duplicate goes forward in your pocket.']]},
   {site:'work',name:'The silent auction',
    echo:['Your witness picks the auctioneer out of the crowd.','A thief snatches the duplicate. The originals are safe.'],
    opening:'Bidders hold up numbered cards. A sealed ledger is listed as scrap paper, lot seventeen.',
    lead:'The bid cards are marked on both sides. The auctioneer is selling the book to his own clerk.',
    foe:'The auctioneer’s guards',challenge:'“Lot seventeen is sold.” A guard reaches for your bid card. “No appeals.”',
    intent:'Force you through a side door',maneuver:'Swap the winning card',appeal:'Challenge the winning bid',
    reveal:'An entry beside each address lists a payment to the same landlord. One page is missing.',
    choices:[['Trust the clerk','The clerk gives you a signed account of how the last page disappeared.'],['Trace the missing page','The torn page yields a hidden exit route through the counting room.']]},
   {site:'tavern',name:'An address for the truth',
    echo:['When you read the clerk’s statement, the steward goes very still.','You take the hidden passage and reach the steward before he can leave.'],
    opening:'The landlord sets two wax seals beside the ledger. One is real. Both carry the same flaw.',
    lead:'A fleck of silver in the wax matches the relief fund chest. Even the original seal was bought.',
    foe:'The landlord’s steward',challenge:'The steward cups a match against the wind. “I signed what I was told to sign. That’s all.”',
    intent:'Feed the ledger to the fire',maneuver:'Snatch the ledger',appeal:'Offer the steward a way out',
    reveal:'One by one, the tenants write their names under the stolen accounts. The street is theirs to decide.',
    choices:[['Establish a tenants’ council','The street keeps a public ledger. Its first entry pays the clerk a fair wage.'],['Return the titles directly','Every household receives a key. A painted seal above each door marks the day the street came home.']]}
  ]
 },
 choir:{
  name:'The Hollow Choir',theme:'Expedition',icon:'moon',
  hook:'Three notes sound from beneath town each night. Last night, something beneath the street answered.',
  acts:[
   {site:'park',name:'A voice below',
    opening:'A stone vibrates under your palm. A soft answer comes from the other side of a rusted air grate.',
    lead:'Two people are tapping in shifts. The slightest change in pitch makes the grate swing loose.',
    foe:'The tunnel watch',challenge:'The watch leader lays a boot on the hatch. “I lost my sister down there. I’m not opening it again.”',
    intent:'Seal the entrance',maneuver:'Brace the hatch',appeal:'Let the watch hear the signals',
    reveal:'The lost survey crew found a buried concert hall. The watch was ordered to leave them underground.',
    choices:[['Teach the crowd the signal','A crowd carries the three notes across town, keeping the crew awake.'],['Fortify the entrance','The hatch stays open under a lattice of thick wooden braces.']]},
   {site:'work',name:'A room that listens',
    echo:['The search party follows the crowd’s steady rhythm to a maintenance shaft.','A narrow passage beyond the braced hatch leads to a maintenance shaft.'],
    opening:'Below street level, the plans show a hall with no doors. A pencilled arrow points straight through the orchestra pit.',
    lead:'The old lift was tuned like a string instrument. The right note releases its brake.',
    foe:'The salvage crew',challenge:'A saw bites the first strand of cable. “That lift is worth more in pieces,” the foreman says.',
    intent:'Cut the remaining lift cable',maneuver:'Tie off the cable',appeal:'Broker a share of the salvage',
    reveal:'The lift moves. A stranded surveyor passes up a brass cylinder containing a final performance.',
    choices:[['Play the recording','A forgotten singer’s voice draws her last surviving student to your side.'],['Carry it in silence','The padded cylinder becomes a prop for the lift’s damaged brake.']]},
   {site:'docks',name:'The fourth note',
    echo:['The singer’s student shows you a passage below the crossing.','The lift holds just long enough to lower you beneath the crossing.'],
    opening:'The conductor raises a baton beside a cracked support. One more note could bring the hall down.',
    lead:'The fourth note is a warning. The last singer stopped here to make room for the audience to answer.',
    foe:'The conductor’s loyalists',challenge:'“She waited forty years to hear that note.” A hand settles on the valve. “We owe her the ending.”',
    intent:'Sound the great bass pipe',maneuver:'Close the wind valve',appeal:'Ask the audience to finish the song',
    reveal:'The last surveyor reaches daylight. In the silence that follows, the conductor offers you the score.',
    choices:[['Reopen the hall together','Repairs take a year. At the first concert, the audience sings the last note.'],['Let the hall rest','A garden grows over the old stage. Through a single brass pipe, the wind still plays three notes.']]}
  ]
 }
};

const entry=q=>campaigns[q.story];
export const act=q=>entry(q).acts[Math.min(q.decisions.length,entry(q).acts.length-1)];
export function opening(q){
 const a=act(q),echo=a.echo?.[q.decisions.at(-1)];
 return echo?echo+' '+a.opening:a.opening;
}
export function campaignSite(s){
 const key=storyKey(s.config,act(s.campaign).site);
 return placeKeys(s.config).includes(key)?key:storyKey(s.config,'market');
}
export const atSite=s=>s.place===campaignSite(s)&&areaKey(s)==='main';
