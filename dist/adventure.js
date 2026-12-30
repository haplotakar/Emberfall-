import {storyKey} from './map.js';
import {cast,spots,adjust,add,note,grant,advance,present,memory,day,clock} from './world.js';

// Each entry defines a lead, a test, and a decision. Roles follow the campaign's cast.
const data=[
 ['Mystery','The missing courier','A courier vanishes mid-route. A delivery bag turns up with its strap cut.','market','Trace the route','A witness remembers a blue boat and a courier hiding from a pursuer.','docks','Search the boat','Insight','The courier is safe but hiding evidence against a smuggling ring.','Protect the courier','The witness leaves town safely. The ring remains at large.','Expose the ring','The witness testifies. A crowd gathers as the smugglers are taken away.'],
 ['Mystery','The locked room','Someone stole a collection of rare maps from a room locked from inside.','tavern','Inspect the lock','A length of fishing line trails from the latch.','docks','Trace the line','Insight','A mapmaker stole back charts copied from her own work.','Return the charts','The originals go back to their maker. A collector swears revenge.','Call the guard','The charts become evidence and the dispute becomes public.'],
 ['Mystery','Counterfeit currency','Somebody is paying merchants with coins that turn black in water.','market','Test the coins','All the suspect coins came from one shipment.','docks','Follow the shipment','Dexterity','The counterfeiter is being forced to work to pay a family debt.','Break the presses','The deception stops overnight. Your name is whispered among the merchants.','Follow the money','Records expose the backer. A trial begins in the square.'],
 ['Mystery','The silent witness','A witness will speak only to someone who can solve a coded note.','docks','Read the note','The initial letters spell the name of a market stall.','market','Crack the code','Insight','The witness has records implicating the chief investigator.','Publish the records','Public pressure forces a new investigation.','Hide the witness','The witness gets a fresh start far from here.'],
 ['Adventure','The sunken vault','A map promises a fortune beneath the oldest pier. The water is falling fast.','market','Find the map','A faded corner marks a ladder under the third piling.','docks','Dive for the vault','Strength','Beyond the heavy hatch lies a chest bearing the names of families lost at sea.','Claim the treasure','A handful of old coins buys you a reputation as a treasure hunter.','Find the heirs','The families invite you to a feast in memory of the lost.'],
 ['Adventure','Escort through danger','A traveler carrying medicine needs a safe route through hostile streets.','tavern','Meet the traveler','The traveler warns of a roadblock at the market.','market','Clear the path','Strength','A rival group needs the same medicine for an injured friend.','Split the supplies','Both groups get enough to last until morning.','Finish delivery','The original patient recovers. A new rivalry brews.'],
 ['Adventure','The last expedition','An explorer leaves a compass that points away from north.','docks','Examine the compass','The needle follows a trail of metal filings inland.','tavern','Find the hidden room','Insight','The explorer left a field journal with directions to a dangerous pass.','Share the discovery','A public expedition forms around your discovery.','Keep the secret','You mark a route only a few trusted friends will know.'],
 ['Adventure','Tournament day','A champion issues an open challenge. The winner gets one wish from the judges.','market','Enter the contest','Your final opponent has a strong right hand and a weak guard.','tavern','Duel the champion','Strength','The champion yields, offering you the old winner’s sash.','Take the title','The crowd chants your name. Tomorrow you’ll have to defend it.','Train together','A rival becomes your training partner.'],
 ['Intrigue','The midnight heist','A corrupt broker keeps a record of every bribe in a little black book.','market','Case the office','The book travels by boat each evening.','docks','Steal the ledger','Dexterity','The ledger names a powerful patron who offers to buy your silence.','Leak the ledger','Copies appear on every street corner. The patron flees.','Take the deal','The patron pays. The original evidence disappears.'],
 ['Intrigue','Election night','Two candidates claim victory. One ballot box is missing.','tavern','Interview witnesses','A witness saw the box carried into a market cellar.','market','Recover the ballots','Insight','The count is tied and a stack of ballots is unsigned.','Demand a recount','The town agrees to count again under public scrutiny.','Call a new vote','A fresh election gives an outsider a chance.'],
 ['Intrigue','Double agent','Two factions send you an identical invitation with different instructions.','docks','Meet the informant','The factions use the same messenger.','market','Tail the messenger','Dexterity','A third party has been playing both sides for profit.','Unite the factions','A fragile alliance forms against their common enemy.','Go undercover','The third party offers you a place in the inner circle.'],
 ['Intrigue','The peace talks','A feud between two influential families threatens to close the harbor.','market','Hear both sides','The original agreement was hidden behind the bar.','tavern','Recover the pact','Insight','The pact is genuine, but one family signed under duress.','Enforce the pact','The harbor opens under the old rules.','Negotiate new terms','Both families agree to share the work and the profits.'],
 ['Survival','Flood warning','The water is rising. Two districts still need help before the storm hits.','docks','Check the water','A loose barrier threatens the lower streets.','market','Reinforce the barrier','Strength','The barrier holds for now. Only one cart remains.','Evacuate residents','The last households reach the shelter safely.','Rescue supplies','The shelter has enough supplies for a week. Neighbors carry the rest by hand.'],
 ['Survival','The blackout','Every light goes out at the same instant. Someone is moving in the dark.','market','Find a light','A string of lit windows leads toward the water.','docks','Cross the rooftops','Dexterity','A broken signal has stranded a boat just outside the harbor.','Light a beacon','The boat reaches safety by following your light.','Launch a rescue','You bring the crew to shore one by one.'],
 ['Survival','The siege','A gang has barricaded the streets. Food is running low.','tavern','Organize supplies','There is an old passage under the market.','market','Break the barricade','Strength','The gang leader is cornered and asks for terms.','Offer a truce','Weapons are put away. Supplies reach the trapped families.','Make an arrest','The gang scatters and its leader awaits trial.'],
 ['Everyday','Open for business','A struggling shop needs a fresh idea and a partner.','market','Scout a stall','The only affordable stall needs repairs before it can open.','tavern','Pitch your idea','Insight','A backer offers to finance the launch in exchange for half the business.','Accept funding','Your new shop opens with a crowd and a business partner.','Stay independent','You set up a smaller stall with your own name above it.'],
 ['Everyday','Battle of the bands','A performer drops out hours before a charity show. Someone needs to take the stage.','market','Find a band','A street drummer is willing to join you.','tavern','Play the show','Dexterity','The crowd calls for an encore. A talent scout offers a contract.','Go on tour','A tour is booked. Your first show sells out.','Stay local','A weekly show brings new life to the neighborhood.'],
 ['Everyday','Found family','A group of misfits wants a permanent place to meet.','docks','Find the group','An unused room above the meeting hall could be a home.','tavern','Repair the room','Strength','The room is yours. The neighbors wonder if they can join.','Welcome everyone','A community club opens its doors.','Keep a sanctuary','The group has a quiet refuge when the world gets loud.'],
 ['Magic','The fractured ward','A crack spreads across the city’s protective ward. Something whispers through it.','market','Study the runes','The oldest rune draws its strength from the water.','docks','Mend the ward','Magic','A stranded spirit reveals that the ward is also a prison.','Release the spirit','A new star rises above a slightly less protected town.','Seal the breach','The ward holds. A voice promises to remember you.'],
 ['Magic','The dungeon gate','A stairway to a sealed labyrinth appears beneath the floor.','tavern','Enter the labyrinth','The stairs emerge behind a hidden arch at the docks.','docks','Challenge the guardian','Magic','The guardian kneels. A crown and a door home appear.','Take the crown','The labyrinth recognizes a new keeper.','Open the door','Every trapped wanderer gets a chance to go home.'],
 ['Magic','A familiar’s pact','A tiny talking fox insists that you are its missing summoner.','market','Follow the fox','The fox remembers a summoning circle beside the river.','docks','Restore the circle','Magic','The fox offers a pact that could bind you for a lifetime.','Make the pact','A silver pawprint appears on your wrist.','Set it free','The fox vanishes, leaving a single silver whisker.'],
 ['Magic','A way home','An artifact can return one traveler to another world. It has one charge left.','docks','Track the signal','The artifact is hidden in a chest at the market.','market','Activate the gate','Magic','Through the opening you see a familiar street and another stranded stranger.','Keep the passage','You keep the gate for the day you are ready to cross.','Give it away','The stranger steps through. You start looking for a second way home.'],
 ['Magic','Dragon’s bargain','A sleeping dragon demands tribute in dreams. Every morning another treasure disappears.','tavern','Gather dream reports','The dreams all begin at a particular tower in the market.','market','Enter the dream','Magic','The dragon has been building a nest for its last egg.','Guard the egg','The dragon returns the treasures and leaves you a scale.','Negotiate tribute','The city offers a safer nesting place and the dreams fade.'],
 ['Magic','The repeating day','The same bell rings each morning. Only you remember yesterday.','market','Question the bell keeper','A broken clock was thrown into the harbor.','docks','Reverse the spell','Magic','The clock can restore tomorrow or give you one last chance to change yesterday.','Let time move on','The bell falls silent. Tomorrow finally arrives.','Rewrite yesterday','A single old mistake fades from the town’s memory.']
];
export const missions=data.map(([genre,title,hook,first,task,clue,next,test,skill,reveal,a,outA,b,outB],i)=>({key:'quest'+i,genre,title,hook,first,task,clue,next,test,skill,reveal,a,outA,b,outB}));
export const findMission=key=>missions.find(m=>m.key===key);
export function objective(s){
  const x=s.mission,m=findMission(x?.key);
  if(!m)return '';
  if(x.step===3)return x.result;
  if(x.step===2)return 'Decide how the story ends.';
  return (x.step?m.test:m.task)+' at '+spots[storyKey(s.config,x.step?m.next:m.first)].name+'.';
}
export function questMoves(s){
  const x=s.mission,m=findMission(x?.key);
  if(!m||x.step===3)return [];
  const move=(label,icon,text=label)=>({mode:'do',text,label,icon});
  if(x.step===2)return [move(m.a,'spark'),move(m.b,'feather')];
  const loc=storyKey(s.config,x.step?m.next:m.first);
  if(s.place!==loc)return [move('Travel to '+spots[loc].name,'map','Walk to '+spots[loc].name)];
  return x.step?[move(m.test,'dice'),move('Ask for help','chat')]:[move(m.task,'search')];
}
export function missionTurn(s,a,check,random,action){
  const x=s.mission,m=findMission(x?.key);
  if(!m||x.step===3)return false;
  const input=a.trim().toLowerCase().replace(/[.!?]+$/,'');
  const matches=v=>input.includes(v.toLowerCase())||input.includes(v.toLowerCase().replaceAll('’',"'"));
  if(!action&&!/help|what.*next|mission|quest|job|clue/.test(input))return false;
  const here=present(s);
  const event=text=>{add(s,'narrator',text,{literal:true});note(s,text);for(let id of here)memory(s,id,text);};
  if(x.step===2&&(matches(m.a)||matches(m.b)||/^(?:option )?[12]$/.test(input))){
    const choice=matches(m.a)||input.endsWith('1');
    x.result=choice?m.outA:m.outB;x.step=3;
    event(x.result);s.coins+=choice?5:3;
    if(!choice){grant(s,'tonic');for(let id of here)adjust(s,id,6);}
    add(s,'event','Adventure complete  ·  '+(choice?'+5 coins':'+3 coins and a tonic'));advance(s,2);return true;
  }
  if(/ask for help|what.*next|our mission|current quest|our objective|a clue/.test(input)){
    if(x.step===1&&here.length&&!x.assist){x.assist=3;adjust(s,here[0],2);add(s,here[0],'“I’ll give you a hand. We can do this.”');add(s,'event','Assistance  ·  +3 to your next check');}
    else add(s,'event',objective(s));
    advance(s,1);return true;
  }
  if(x.step>1||!action)return false;
  const task=x.step?m.test:m.task,place=storyKey(s.config,x.step?m.next:m.first);
  if(!matches(task)&&!(/^(?:i )?(?:continue|investigate|attempt|try again|proceed|complete task|search for clues|do the quest)\b/.test(input))&&!(input.includes(task.toLowerCase().split(' ')[0])&&input.includes(task.toLowerCase().split(' ').at(-1))))return false;
  if(s.place!==place){add(s,'event',objective(s));return true;}
  if(!x.step){x.step=1;event(m.clue);advance(s,5);}
  else {
    const ok=check(s,m.skill,2+(x.assist||0)+x.tries*4,12,random);x.assist=0;
    if(ok){x.step=2;event(m.reveal);advance(s,8);}
    else {x.tries++;add(s,'narrator','The first approach doesn’t work, but you spot another way. Try again with a +4 bonus, or ask someone for help.');advance(s,10);}
  }
  return true;
}
