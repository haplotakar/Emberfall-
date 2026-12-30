// Catalogue for the offline planner. The id of a subject and the slot of a
// method are part of the save format. Append new ids instead of renumbering.
// Each method has distinct time, progress, effort, skill and risk rules.
// A project has to go through real intermediate steps before it can finish.
const craft=[
 'Sketch a design for @','Compare materials for @','Make a rough version of @',
 'Work on @','Try an unfamiliar technique on @','Take extra care with the details of @',
 'Rework a weak spot in @','Put the finishing touches on @'
];
const study=[
 'List questions about @','Compare sources on @','Test what I remember about @',
 'Take notes on @','Try to disprove an assumption about @','Work through the hardest part of @',
 'Revisit a gap in my understanding of @','Finish a short guide to @'
];
const performance=[
 'Break down the steps of @','Study the timing of @','Try a first run of @',
 'Practice a section of @','Improvise a variation on @','Rehearse @ from start to finish',
 'Slow down a difficult passage of @','Complete a clean run of @'
];
const writing=[
 'Outline @','Gather details for @','Write the opening of @',
 'Draft another section of @','Try a different point of view for @','Do a full revision of @',
 'Replace a weak passage in @','Finish the final draft of @'
];
const planning=[
 'Define the purpose of @','Compare the costs of @','Draw up a rough plan for @',
 'Work out the details of @','Test a more ambitious version of @','Check what could go wrong with @',
 'Find a simpler way to arrange @','Finish the plan for @'
];
const recipe=[
 'Choose ingredients for @','Compare recipes for @','Try a small batch of @',
 'Practice making @','Try an unusual seasoning in @','Work on the texture of @',
 'Adjust the proportions of @','Settle on a final recipe for @'
];
const project=[
 'Decide where to start on @','Check what I need for @','Make a start on @',
 'Make progress on @','Try a new approach to @','Work carefully through @',
 'Go back over a problem with @','Finish @'
];
const practice=[
 'Set a personal goal for @','Review the basics of @','Try a short round of @',
 'Get some practice in @','Increase the difficulty of @','Work on consistency in @',
 'Correct a mistake in @','Reach a personal milestone in @'
];
// Venues represent what a person could plausibly do in that part of their
// existing routine. They never select a new destination or enter a residence.
export const fields=[];
function field(id,name,methods,places,goal,match,subjects,world='any'){
 const list=subjects.split('|');
 if(fields.some(f=>f.id===id)||list.length!==10||methods.length!==8)throw Error('Invalid activity field '+id);
 const items=list.map((topic,slot)=>{
   const key=id*10+slot;
   return {key,topic,options:methods.map((line,method)=>({
      code:key*10+method,key,field:id,method,topic,action:line.replace('@',topic)
   }))};
 });
 fields.push({id,name,places:places.split(' '),goal,match,items,world});
}
field(1,'Drawing',craft,'home break quiet outside','rest',/draw|sketch|art\b|illustrat|paint|comic|manga/i,
 'a street sketch|a charcoal portrait|a botanical study|a landscape in ink|a panel of a comic|a study of hands|a small watercolor|a still life|an illustrated postcard|a family crest');
field(2,'Handcrafts',craft,'home workshop','duty',/craft|potter|ceramic|glaz|carv|wood|clay|smith|maker|teapot/i,
 'a clay cup|a carved charm|a set of coasters|a wooden keepsake box|a glazed teapot|a braided bracelet|a paper lantern|a pressed flower bookmark|a handbound journal|a painted tile');
field(3,'Clothing',craft,'home workshop','income',/tailor|sew|knit|fashion|embroider|costume|cloth|weav/i,
 'a handkerchief|a patchwork scarf|a cloth book cover|an embroidered collar|a woven belt|a drawstring pouch|a ribbon brooch|a pair of mittens|a lined pocket|a travel apron');
field(4,'Cooking',recipe,'home kitchen','rest',/cook|chef|stew|food|kitchen|restaurant|innkeep/i,
 'a bowl of soup|a vegetable stew|a pot of rice|a noodle dish|a savory pancake|a mushroom broth|a bean salad|a packed lunch|a potato dish|a pickled side dish');
field(5,'Baking and sweets',recipe,'home kitchen','social',/bake|bread|sweet|pastry|café|cafe|dessert|tea\b/i,
 'a tea cake|a honey biscuit|a fruit tart|a filled bun|a custard|a loaf of bread|a spiced pudding|a fruit preserve|a flaky pastry|a rice cake');
field(6,'Stories',writing,'home quiet break outside','rest',/author|book|story|novel|writ|poet|bard|journal/i,
 'a short mystery|a travel essay|a scene for a play|a folktale|a comic monologue|a poem about rain|a tale of mistaken identity|a ghost story|a character study|a fable about luck');
field(7,'Local history',study,'quiet break home outside','social',/histor|legend|scholar|archive|lore|museum|teacher|guide/i,
 'local legends|the origins of street names|old trade routes|festival customs|the oldest buildings nearby|local folk art|how the neighborhood changed|the history of local food|historic crafts|the stories behind old sayings');
field(8,'Nature',study,'quiet outside home break','rest',/plant|flower|tree|wild|animal|bird|nature|garden|herb|walk/i,
 'migratory birds|the shapes of leaves|edible garden plants|seasonal flowers|insect behavior|tree bark|animal tracks|weather signs|mushroom varieties|local pollinators');
field(9,'Practical knowledge',study,'home quiet workshop break errands','duty',/healer|doctor|nurse|research|medic|science|engineer|guard|rescue|adventur/i,
 'basic first aid|weather patterns|how to read the night sky|the strength of knots|how gears work|food storage|emergency supplies|simple repairs|measurement techniques|personal safety on a journey');
field(10,'Movement',practice,'outside home exercise','rest',/exercise|sport|run|train|athlet|warrior|danc|fit|fenc/i,
 'balance exercises|stretching|footwork drills|controlled breathing|core exercises|light conditioning|agility drills|hand coordination|posture training|shoulder mobility');
field(11,'Games and puzzles',practice,'home break quiet outside','social',/game|strategy|chess|puzzle|riddle|logic|math|detective/i,
 'number puzzles|chess openings|memory games|logic grids|strategy puzzles|word games|mental arithmetic|spatial puzzles|pattern matching|endgame tactics');
field(12,'Speaking and performance',performance,'home exercise quiet','social',/actor|actress|stage|perform|theat|voice|drama|dance|speak|teach/i,
 'a short monologue|a comic scene|a dance sequence|a storytelling exercise|a reading aloud|a dramatic entrance|a mime routine|a puppet scene|a breathing drill|a speech');
field(13,'Money and work',planning,'workshop home quiet break errands','income',/merchan|trader|cash|account|shop|market|business|work|salary|finance/i,
 'a monthly savings goal|a small business idea|a market stall|a less expensive lunch|a week of supplies|a flexible work schedule|a repair budget|a training course|a shared order|a craft sale');
field(14,'Helping out',planning,'home outside break quiet','social',/volunteer|care|community|help|kind|organizer|friendly|neighbor/i,
 'a neighborhood cleanup|a food drive|a small reading group|a charity sale|a shared garden|a skills exchange|a community meal|a welcome event|a storytelling night|a free workshop');
field(15,'Household',project,'home','duty',/tidy|home|house|family|order|organiz|parent|clean/i,
 'sorting a pile of papers|organizing kitchen supplies|mending a loose hem|cleaning a shelf|rearranging a workspace|sorting old keepsakes|repairing a bag|sorting seasonal clothes|setting up a quiet corner|clearing a cluttered drawer');
field(16,'Languages',study,'quiet home break errands','duty',/study|student|language|scholar|translat|read|learn|classmate/i,
 'polite greetings|difficult spellings|idioms|regional expressions|formal writing|the origins of names|figurative language|phrases for travelers|unfamiliar accents|wordplay');
field(17,'Outings',planning,'outside home errands break','social',/travel|walk|explor|camp|adventur|climb|sightsee|outdoor/i,
 'a quiet picnic|a self-guided walk|a day trip|a scenic detour|an afternoon outdoors|a stargazing outing|a nature sketching trip|a sightseeing tour|an early morning walk|a rainy day outing');
field(18,'Personal goals',planning,'home break outside quiet errands','rest',/self|ambitio|improv|dream|routine|goal|habit/i,
 'a morning routine|a sleep schedule|a reading challenge|a daily exercise habit|a week of home cooking|a simpler wardrobe|a study routine|a break from work|a new hobby|a long-term personal goal');
field(19,'Design',project,'workshop quiet home break','duty',/design|tech|model|architect|engin|invent|construct|build|creat/i,
 'a model bridge|a scale drawing|a pattern for a sign|a floor plan|a geometric design|a folding paper model|an illustrated calendar|a set of labels|a puzzle box design|a clock face design');
field(20,'Gardening',project,'home outside','rest',/florist|plant|grow|garden|soil|flower|farm|herb/i,
 'a garden layout|a seed inventory|a planting calendar|a watering schedule|a flower arrangement|a guide to local herbs|a plant care journal|a collection of pressed leaves|a plan for a sunny windowsill|a seasonal planting list');
field(21,'Photography',project,'outside home break','social',/photo|film|camera|picture|portrait|reporter/i,
 'a photo essay|a series of street scenes|a set of portraits|a short video diary|a collage of textures|a sunset study|a series of reflections|a photo album|a night photography project|a collection of candid still lifes','modern');
field(22,'Digital projects',project,'home quiet workshop','income',/programm|cod(e|ing)|game|software|computer|digital|video|tech/i,
 'a small game|a personal website|a font design|a study app|a short animation|a photo archive|a digital planner|a puzzle editor|a personal budget sheet|a weather diary','modern');
field(23,'Field skills',practice,'outside exercise home','duty',/knight|guild|warrior|hun(t|ter)|ranger|adventur|guard|sword|rogue/i,
 'rope handling|scouting drills|reading tracks|sword forms|shield footwork|defensive stances|trail signals|distance estimation|packing a travel kit|silent movement','old');
field(24,'Guild work',planning,'workshop quiet home break errands','income',/guild|caravan|quest|merchant|artisan|task|tavern|smith|innkeep/i,
 'a caravan supply list|a new guild commission|a courier route|an apprentice workshop|a trade fair|a village feast|a traveling stall|a winter supply order|a craft exhibition|a festival booth','old');
// Pure theory only. No spells are cast, mana spent, identities disclosed,
// artifacts granted or laws of a world bypassed during a background tick.
field(25,'Magical studies',study,'home quiet','duty',/spell|magic|sorcer|witch|mage|dragon|wizard|spirit/i,
 'magical history|the limits of spells|magical ethics|control exercises|the costs of magic|spell safety|magical mishaps|magical traditions|theories of enchantment|the language of magic','magic');
export const projectOptions=new Map(fields.flatMap(f=>f.items.flatMap(t=>t.options.map(o=>[o.code,{...o,name:f.name,world:f.world}]))));
export const projectById=new Map(fields.flatMap(f=>f.items.map(t=>[t.key,t])));
export const topicTitle=key=>projectById.get(key)?.topic;

