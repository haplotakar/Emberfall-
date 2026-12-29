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

Search by name, place, phrase or day. Use **Private** for things told to that listener, **Overheard** for conversations they witnessed and **Older** for previous entries. Use the bookmark to keep a moment available for dialogue. Unpinning removes its priority.

In **Edit character**, turn on **Main character** for a companion you want to remember more. You can change this later. Changing the label preserves the memories already saved.

| Character | Recent entries | Important entries | Older entries | Pins |
| --- | ---: | ---: | ---: | ---: |
| Supporting | 90 | 500 | 600 | 5 |
| Main | 500 | 2,000 | 4,000 | 20 |

These lists can overlap. Older memories from before the update can only be searched if the previous version kept them. Important moments include private conversations, promises and confessions. Only the speaker’s own records are searched. A new timeline has its own history.

The engine checks the words in your message against the character’s memories before an AI reply. A local model can also ask for one more search. In **Settings → Character dialogue**, choose **Let the model ask for older memories** when connecting OpenRouter to allow the same feature online. That second call can cost credits. A missing match leaves the character free to ask for a reminder. Wording matters and a model may miss a clue or remember it incorrectly. Pin essential facts.

Characters can make plans, miss a meeting, cover a task or repay a loan while you are elsewhere. Try asking **“Any plans for later?”** or **“How was your day?”** In a generated world, asking about another resident draws on the speaker’s previous encounters. The simulation never spends API credits on these background events.

## Portraits

Open **Settings → Art style**. The default, **Soft cel shōjo**, combines luminous irises and white catchlights with soft skin shadows and crisp fabric folds. Choose **Custom** to change the overall style, eyes, shading, lighting or extra details. You can start blank or adapt the existing art direction. Check the preview and tap **Save as default**. It stays on this device. Existing artwork will stay as it is.

Open **Settings → Try a portrait**. Test with Liora, or choose a character from your current world. Edit the copy and review the exact prompt. Check the current Krea 2 price and tap Generate once when ready. The test never changes your cast. To use a finished picture, open a character’s portrait picker and choose the studio or import the saved illustration.

To bring in an Emberfall character file, choose **Add a character** during setup, or **Nearby → Create a character** during play. Tap **Import or save a character card → Open a character file**. Review the artwork, tap **Use this card**, choose the relationship and save. A card carries a design, artwork, maximum mana and voice. The full game backup also carries memories, relationships and private thoughts. Keep both types of file private.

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
