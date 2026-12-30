import {writeFileSync} from 'node:fs';
import {missions} from './dist/adventure.js';
import {routes,dere,dynamics} from './dist/romance.js';
let out=`# Emberfall player guide

## Updating on Android

If you already play on this phone, open the new APK and choose **Update**. Keep your existing installation. Uninstalling or clearing storage erases local worlds and keys. If Android refuses the update, check that you have the build signed by the same developer before going further.

Open your existing scene and check **Journal → Plans** for agreements recovered from recent texts. To check the voice behind a new reply, tap its source label. **Built-in** means the game supplied that line. **Local AI** uses your installed model. **OpenRouter** opens details you can compare with [OpenRouter Activity](https://openrouter.ai/activity). No one needs your API key to help check a generation ID.

## Your first scene

1. Choose **New world**. Pick its setting, then answer the follow-up questions. Write your own answers for details the options don’t cover. For a modern setting, start with a country, city and neighborhood. Check the generated places before playing.
2. Set the laws of magic, including who can use it, what it costs and how resources return. A dragon with an everyday human appearance can keep its true nature hidden. Set the character’s mana pool to match the world.
3. Create your character. Choose a name or generate suggestions. Describe appearance, voice, history and relationships. You can begin alone. The encounter setting controls whether anyone new appears as you explore.
4. Pick a scene, location, time, tone and guests. Use a quest if you want a clear objective. Decide whether romance belongs in this scene.
5. Send a message like **\\*I fold the letter.\\* (I recognize that seal.) Did anyone else see this?** Text inside asterisks describes visible action. Parentheses hold private thoughts. The rest is speech. Address someone by tapping their portrait. Use Whisper when only that listener should hear.
6. The narrator describes the consequences. When the game calls for a check, roll the on-screen die or enter your own result. Watch health and mana on your character sheet. You can also change the roll mode in Settings.

## Giving each character a voice

Open **Journal → Characters**. Search by name or role and tap **Edit**, even if the character is elsewhere. Give them something they care about and a reason they might hesitate. Under **Voice & mannerisms**, describe the differences between seeing them in person, reading a text and hearing them on the phone. In a world without a phone, the editor shows just the in-person fields.

Try a potter who hates wasting good clay. In person she turns a chipped mug in her hands while she decides what to say. In texts she sends one dry line, then follows up with practical help. On a call she sounds warmer and waits for you to finish. A sample line like “The handle’s a little crooked. So am I.” shows her rhythm. The model decides what fits the moment.

Open **Settings → Character dialogue** or tap the active source beside the message box. **Built-in** uses local game rules. For generated dialogue, install a local chat model on Android or choose a model and tap **Connect OpenRouter**. Saving an image key alone leaves the dialogue setting unchanged. An AI turn may be speech, visible action or a combination in any order. A narrator line can belong to the same response.

You can stay quiet. With AI connected, tap **Let … lead** for a nearby character or open their profile and choose **Give them a turn**. **Get a text** lets a contact write first. In a call, tap **+ → Let them speak**. Each of these requests one character turn. An OpenRouter request can cost credits.

Tap the source next to a reply to open **Reply details**. For OpenRouter, look for the returned model, generation ID, usage when available and the number of earlier lines and meeting records sent. These counts tell you what was provided. The model can still misunderstand. A failed or repeated completion offers **Retry**. Check your provider activity before retrying, as a new request may cost credits.

## Comparing two dialogue models

1. Tap **Settings → Character dialogue**. Choose **Aion 3.5 Mini** or **Skyfall 36B v2** for a roleplay model, **DeepSeek V4.1 Flash** for general chat, or **Cydonia 24B v4.1** for creative writing. Use **Search live models & prices** to check current availability. These are options, each with its own cost.
2. Tap **Connect OpenRouter**. Changing the selection alone sends nothing. Ask a specific question and follow up with a short one, such as “Who taught you that?” Check whether the reply makes sense given the last line and the character’s history.
3. Tap the provider label on the latest reply. **Your part of this turn** shows the words and actions that particular character received. A call contains only what you said aloud. A text contains the literal message from the phone. Private thoughts from the scene stay on your device.
4. To compare the same question, switch models and tap **Connect OpenRouter**, then **Regenerate** on that reply. It can cost credits. The new reply replaces the previous one in the scene and the character’s memory. Your action, the time, and dice results stay the same. Regenerating can change whether someone accepts an invitation.

## Starting with a text or call

In **Modern** and **Modern magic**, go to **New scene**. Tap the current story and choose **Text message** or **Incoming call**. Pick the sender, or create one if your world is empty. Write the first line or tap **Suggest a line**. To keep an existing story hook, choose your story first and use the **Text** or **Call** button under **How does it start?** A caller or sender starts away from the room.

## Talking to two people in one turn

1. Tap the phone at the top of the scene. Pick a name in **Messages**. Write **Meet me under the clock at eight.** Everything in this box is part of your text, including stars and parentheses.
2. Tap **Add to turn**. Back in the scene, try **\\*I put my phone down.\\* (Can I trust him?) How was your day?** The attached text shows its recipient. Tap it to edit or use the × to remove it.
3. Tap **Send** once. You can also leave the scene box blank. If the narrator asks you to roll, the text waits for the roll. Cancel the action to return to both drafts.
4. Tap **New text** to open the reply. The person in the room hears the words you said aloud. The contact receives the text. Your scene thoughts stay private.
5. To share a text later, tap **Show** beneath it. Choose someone nearby, check the exact text and tap **Show message**. That person can respond and remember that one message. Other nearby characters receive no copy.

**Calls** work like written dialogue. Use the call button beside a contact, or answer or decline an incoming call. Only spoken words reach the caller. Tap **Hang up** when you are done. The phone does not move characters into the room. Open the **Calls** tab for recent calls.

This is a fictional phone. Real contacts, your microphone and your device’s messaging app are never used. Phone history follows a continued scene, with up to 520 recent texts and call records. A fresh timeline has its own phone. Unsent drafts are temporary. Backups can contain messages. If OpenRouter is enabled, speaking and texting in one turn can create two separately billed replies, each with its own optional memory lookup.

## Making and keeping plans

1. Try **“Want to meet at the garden gate today at three?”** Use a place on your map. The other person can say yes, decline, ask for details or propose a different time.
2. Look for **Plan confirmed**. A proposal stays under **Journal → Plans → Still discussing** until there is agreement. A counteroffer needs a new yes. Tap the plan to see its location, room and time.
3. You control your own travel. Check **Journal → Plans** for the estimated time to get there. The other character leaves their routine for the meeting. They normally wait for an hour. Being in the same building in a different room does not count.
4. If you miss each other, try a call asking **“Which entrance are you at?”** The speaker gets the agreed time, who proposed it, their own position and whether you have already met.

The calendar recognizes common English phrases. For unusual wording, a place you just added, or a date further ahead, record the agreement yourself in **Journal → Plans**. You can add, edit or cancel meetings there. When you first load an earlier version’s save, the game checks the last day of in-world texts once for agreements it can recover. Check anything marked **Recovered from saved texts**.

## Edit or delete a place you already made

Choose **Travel → Places & scenery**. You can also get there from the globe menu or World rules during setup. On larger maps, search for a name or resident.

**Edit a place.** Tap its pencil, or tap the card and choose **Edit place**. For example, open a landmark called Rosewood 402, set **Kind of place** to **Apartment**, pick Kaede as its resident and choose **Save place**. You can rename it, write a new description or move in with **I live here**. To leave your home off the map, turn that switch off and save.

An edit keeps the saved picture and rooms you created. Changing the kind can change the default rooms. A meeting in a room that no longer exists moves to the arrival area. A public place converted to a home stops attracting customers and staff. The new description is available to characters who can see the setting.

**Delete a place.** Tap the place and choose **Delete place**. Review who lives there, who visits and which plans would be cancelled. To keep a plan, cancel the deletion and change its location in **Journal → Plans** first. If you are there, choose where to continue. Confirm **Delete place** to remove the place, its rooms and its saved scenery from this map. No time passes.

Residents keep their identities and memories. You can choose their new addresses later. Old messages stay readable and past meetings keep their previous location. Keep at least one place on your map and finish an active trip before deleting either stop.

**Recover a place.** Tap **Undo deletion** on the map, or **+ → Undo place change** before your next action. Recent changes also have named checkpoints under **+ → Rewind**. A checkpoint opens in a separate scene. Changes to your current scene leave other saved scenes alone. A new scene based on it inherits the updated map.

## Rooms and goodbyes

To edit rooms from anywhere, open **Travel → Places & scenery**, choose a place, and tap **Rooms & areas**. While you’re there, you can also tap the room beside Travel and choose **Edit rooms**.

- Tap a room to change its name or describe what someone there could see or hear. Other rooms keep their own descriptions. A renamed kitchen still works as a kitchen for the resident’s routine.
- **Add an area** in the editor adds a room without moving anyone. Each place can have up to 24 extra areas.
- Renaming keeps meetings in the same room. Removing a room moves anyone there and its appointments to the arrival area. You can rename the arrival area and restore removed built-in rooms. Removing a custom room deletes its description.

Tap the area beside the location title. At a college you can move between the entrance, lecture hall, library, cafeteria and other rooms. Choose **Add an area** to create a specific place like the pottery studio. You can also type **\\*I go to Room 302.\\*** as an action. Invite a companion if you want to go together.

Say goodbye to end the exchange. A character you left has their own schedule and may cross paths with you again. To deliberately meet someone new, seek out a person at a plausible location or create one in **Characters**. Looking around can simply describe the room.

## Coming back

Open the globe for **Select scene** or **Exit world**. At the welcome screen, select a world, then a saved scene. The most recent one is marked. To branch, choose **New scene**. Continue from an existing scene to keep its clock, relationships, belongings and memories. A fresh timeline starts with the world and character definitions and new game state. Each branch saves separately.

**Regenerate** requests another version of the character’s response. A different answer to a proposal can change that character’s decision. The game keeps the original clock, your actions and dice results. If regeneration fails, the original reply stays in place. **Rewind** opens a saved turn in another scene. Review an individual character’s memories in their profile if you don’t mind learning secrets. Back up important scenes with Export before clearing app storage or changing devices. Exported files contain your story and may include private thoughts.

## Hidden identities and backgrounds

Choose a race, then **Origins & upbringing**. You can make someone who was abandoned and raised by humans. Decide who took them in, what those people knew, what the character believes today, an early memory, a keepsake and a clue. Use **Write my own** for your own history. You can skip questions.

When someone passes as another species, choose whether they know, have doubts or believe their everyday form is real. Choose **Who else knows?** separately. Set a family member to **Helped raise you** to connect that person to your upbringing. A guardian who knew the truth may be able to answer “What am I?” Use a whisper if you want privacy.

Tap your character or a companion’s portrait to investigate unusual signs. Follow the clue when you’re ready to learn the truth. A character who already knows may choose to confide in you privately if there is enough trust. Discovery is specific to the current timeline. Character editors and the memory director can reveal spoilers.

**Design appearance → Face & eyes** has 32 color options. Tap Teal or Deep teal, or type your own description such as “teal with gold flecks” or “left eye lavender, right eye teal.” The same details are available to every race and used in portrait prompts.

## Homes and apartments

1. Choose **Travel → Places & scenery → Home or apartment**, then **Home** or **Apartment**. You can also use **Add your own** and choose the kind there.
2. Check the residents. To create a shared apartment, check both roommates. Leave the name blank to use the suggested one, or type a name like **Hillside 402**. You can create a named place before you have a cast.
3. Tap **Add to map**. Choose **Rooms & areas** to set up the interior or **Residents** to change who lives there. Turn on **I live here** if you also want to live there.
4. To move one character later, choose **Edit character → Daily routine → Home address**. Choose **Off the map**, **Shares your home** or a specific address. The new address guides routines and stays connected if you rename the character.
5. Use **Travel here** to visit. At the front door, **Knock** costs a minute. No one may answer if they are asleep or out. If someone answers, try **Ask to come in**. You choose whether to go with them. For a story where you already have a key, you can also enter manually using **Explore here**.

A character can text “Come over to my place” and you can open their address from the message. A call works the same way after you hang up. Asking “Can we go to your apartment?” in person gives them a chance to reply. The travel card waits for your decision. Use the full character name when two people share a first name. English invitation recognition is approximate. You can always use the map or **Journal → Plans**.

## Places and journeys

Open **Places & scenery** under World rules, the world menu or Travel. Choose **Generate place** for a suggestion based on the world, or **Add your own**. Edit the name, category and description. Up to 64 extra places can be added to each generated map.

Tap a name under **Heard about** or a discovery below a message. For example, mention “the bakery at Silverleaf Observatory.” A named venue can come from the player, a companion or a sign along the route. The engine recognizes common invitations, quoted names and many title-cased places. You can add a place directly if it misses the wording.

Ask “Would you like to walk to Moonrise Cove?” or “Where should we go?” A companion can invite you too. **Travel together** on a nearby character’s profile works without typing. Pick a method, check the destination and arrival time, and choose **Yes** or **No**. Choose **Something else** for a custom ride. Both the trip and a pending invitation survive closing the app. Time waits for your answer.

**Dragon flight** needs an aware dragon in the traveling pair. A companion’s identity must be known to you. A transformation may require resources under the current magic rules. The prompt warns you if flying will reveal your identity. On the way, talk to your companion, tap **Continue**, or **Arrive now**. You arrive together and the companion stays for a visit before resuming their routine.

## Starting money

Choose **Your starting money** under **World rules** or **Starting money** while creating a character. Everyone has a separate wallet, including people you meet later.

* **From answers** shows how work, living arrangements or background influenced the amount. You can adjust income, savings and expenses, write custom answers or tap **Another estimate**. These answers affect the opening amount only.
* **Exact amount** accepts whole local amounts, including zero. In Japan you can enter 7,351 to start with ¥7,351. Fantasy and isekai worlds use gold. Tap **Use this amount** and finish saving the character.

Tap your profile or bag for your balance. Open a companion’s profile to see their savings in the director view. Their jobs, everyday costs, loans and purchases change their balance as time passes. When you buy clothes, choose who pays. The game never spends from the other wallet to cover a shortfall.

Continuing a scene keeps live balances. A fresh timeline restores starting money for characters created with this feature. To change a balance in an existing scene, open **Edit character**, choose **Current money**, then **Use this balance** and save the character. This leaves the original opening amount alone.

## Wardrobes and shopping

Open your profile or someone else’s and choose **Wardrobe**. Add a name, occasion, clothing and accessories. The original card supplies the everyday look. You can store 48 additional looks per person, including retired outfits. Tap an outfit label in chat to see the look used in that message.

**Auto** lets a companion choose clothing for work, rest, weather and other activities. It starts on for companions and off for the player. You can choose a limit of one to five changes per game day. Manual changes count too. A swimmer with two changes available can put on swimwear, then choose dry clothes afterward. Try **\\*We go swimming.\\*** at a lake, followed by **\\*We dry off.\\***. Merely visiting the lake leaves clothing alone.

At the shops, choose **Shop for clothes** or write **\\*I buy a blue jacket for Mira.\\*** with the name of a nearby companion. Review the description, occasion, payer and price before confirming. These purchases spend in-game money only.

## Optional illustrations

Open an outfit or a place and choose **Generate**, **Import image** or, on Android, **Choose from studio**. You can edit or copy the proposed prompt. New looks work without art. Buying, visiting and changing clothes never place image orders.

To try the framing without editing a world, open **Settings → Try an outfit**. Liora’s test card pairs a teal skirt with a cream blouse and sandals. To dress a character in your world, open **Wardrobe**, choose a saved outfit and tap **Generate**.

1. Start with **Krea 2 Medium** and **Tall · 9:16**. You can also choose Krea 2 Medium Turbo, FLUX 3 Image Klein, Seedream 5.0 Flash, GPT Image 2 or Nano Banana 2. Use **Classic · 2:3** for a wider view. Emberfall remembers these choices on this device.
2. Try **Description only** first. Use **Chat portrait** to guide the face, or **Original artwork** to share the whole reference. A reference may influence the pose and cost extra. Changing models clears it.
3. Review the prompt. It asks for a standing figure from head to toes, with space above the hair and below both feet. Put footwear in the outfit description. You can edit recurring details under **Wardrobe → Auto → Features to keep in every look**. Leave previous clothes out of this field.
4. Tap **Check price**. Review the current OpenRouter rate. GPT Image 2 and Nano Banana 2 have variable token costs. When ready, use your OpenRouter key and tap **Generate one**. If rates change, review them again. Each confirmed request can spend credits.
5. Check the full illustration before saving. In your wardrobe, adjust the separate chat portrait with the sliders and tap **Use image**. In the test, choose **Save image**. To make an image with your ChatGPT account, use **Copy prompt**, paste it into ChatGPT and import the finished picture.

Places use public world details and the chosen description. A saved landscape appears on the travel map and scene header.

Android can finish a requested drawing in the background. If you leave the editor, return to the outfit or place and select the finished picture from the studio. Keep a browser tab open while drawing on the web.

Image generation now uses online services. You can still import pictures from your phone. If you previously downloaded the offline image model, **Settings → Remove old image download** frees its storage. This leaves saved pictures, stories and the optional offline chat model intact.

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
