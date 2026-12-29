import {writeFileSync} from 'node:fs';
import {missions} from './dist/adventure.js';
import {routes,dere,dynamics} from './dist/romance.js';
let out=`# Emberfall player guide

## Your first scene

1. Choose **New world**. Pick its setting, then answer the follow-up questions. Write your own answers for details the options don’t cover. For a modern setting, start with a country, city and neighborhood. Check the generated places before playing.
2. Set the laws of magic, including who can use it, what it costs and how resources return. A dragon with an everyday human appearance can keep its true nature hidden. Set the character’s mana pool to match the world.
3. Create your character. Choose a name or generate suggestions. Describe appearance, voice, history and relationships. You can begin alone. The encounter setting controls whether anyone new appears as you explore.
4. Pick a scene, location, time, tone and guests. Use a quest if you want a clear objective. Decide whether romance belongs in this scene.
5. Send a message like **\\*I fold the letter.\\* (I recognize that seal.) Did anyone else see this?** Text inside asterisks describes visible action. Parentheses hold private thoughts. The rest is speech. Address someone by tapping their portrait. Use Whisper when only that listener should hear.
6. The narrator describes the consequences. When the game calls for a check, roll the on-screen die or enter your own result. Watch health and mana on your character sheet. You can also change the roll mode in Settings.

## Coming back

Open the globe for **Select scene** or **Exit world**. At the welcome screen, select a world, then a saved scene. The most recent one is marked. To branch, choose **New scene**. Continue from an existing scene to keep its clock, relationships, belongings and memories. A fresh timeline starts with the world and character definitions and new game state. Each branch saves separately.

**Regenerate** changes the character’s wording for the same outcome. **Rewind** opens a saved turn in another scene. Review an individual character’s memories in their profile if you don’t mind learning secrets. Back up important scenes with Export before clearing app storage or changing devices. Exported files contain your story and may include private thoughts.

## People and memories

Tap someone’s portrait, then **Character memory**. This is a director view of that person’s day. You can see plans, relationships, money, energy and memories. Reading them here does not teach your player character anything.

Search a name, place, phrase or day. Use **Private** for things only that listener was told and **Overheard** for conversations they witnessed. Pin up to five moments per person using the bookmark. A pin stays in that person’s future dialogue context, including when you choose an online model. Unpinning removes this priority. The original moment may still be remembered. Private thoughts never become character memories.

Characters can make plans, miss a meeting, cover a task or repay a loan while you are elsewhere. Try asking **“Any plans for later?”** or **“How was your day?”** In a generated world, asking about another resident draws on the speaker’s previous encounters. The simulation never spends API credits on these background events.

## Portraits

In **Settings → Try a portrait**, edit the description, check the current price and tap Generate once when ready. The ribbon traveler is an illustration prompt and never joins a world automatically. To use a finished image, open a character’s portrait picker and choose the studio or import the saved illustration. You can adjust its chat crop without changing the full artwork.

For a portrait based on a specific character, open their editor, choose their portrait, then **Generate an AI portrait**. Review the description and framing. If you want the model to see an existing picture, enable the reference switch for that request. A provider can charge for reference inputs. Krea’s style guidance can change facial details. Use the same image for a consistent chat portrait.

## Story ideas beyond romance

These are starting situations. Choices and checks during the scene decide what happens next.
`;
let genre;
for(const m of missions){
 if(genre!==m.genre){genre=m.genre;out+='\n### '+genre+'\n';}
 out+='\n* **'+m.title+'** — '+m.hook+'\n';
}
out+='\n## Romance and personalities\n\nChoose the rules of the world and who your character knows. Then pick a scene, a pace, and an arc for each potential love interest. Your own feelings stay yours. These are game interpretations of community terms. Less common terms have no single standard definition.\n\n## Example — an anime ensemble\n\nA slow-burn story could put three friends at the same festival. An old friend keeps finding excuses to stand close, a rival challenges you to win a prize, and a newcomer invites you to watch the fireworks. Which invitation you take is up to you.\n\n## Pace\n\n* **Platonic** keeps things friendly.\n* **Slow burn** takes roughly twice as many positive interactions to open up.\n* **Natural** uses the standard pace.\n* **Flirtatious** develops feelings faster.\n';
for (const [title,table] of [['Group dynamics',dynamics],['Personalities',dere]]) {
 out+='\n## '+title+'\n';
 for(const [name,[desc,cue]] of Object.entries(table))out+='\n* **'+name+'** — '+desc+(cue?' *“'+cue+'”*':'')+'\n';
}
out+='\n## Romance arcs\n';
let group;
for (let {name,category,desc,cue} of Object.values(routes)){
 if(group!==category){group=category;out+='\n### '+group+'\n';}
 out+='\n* **'+name+'** — '+desc+' *“'+cue+'”*\n';
}
out+='\n## Background reading\n\n[Reedsy’s romance tropes](https://blog.reedsy.com/romance-tropes/) · [Glossary of anime and manga](https://en.wikipedia.org/wiki/Glossary_of_anime_and_manga)\n';
writeFileSync('Emberfall-guide.md',out);
