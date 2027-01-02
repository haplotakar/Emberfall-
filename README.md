# Emberfall

A single-player anime role-playing prototype for Android and modern browsers. You act as your own character. The game keeps time and simulates everyone else. Optional language models write a character’s reply when you interact.

**[Read the player guide](Emberfall-guide.md)** for the controls, quest hooks, relationship dynamics and character archetypes.

## Start playing

Choose **New world**, answer the setting and character questions, then start a scene. There are no preloaded stories or mandatory characters. Returning players choose a world and then a scene. In play, tap the globe for **Select scene**, **Edit world** or **Exit world**. Branch from a scene to carry its history forward, or start a fresh timeline under the same world rules.

Send a message like `*I lock the door.* (Will she recognize me?) What happened here?` to combine visible action, private thoughts and speech. The simulation handles movement, schedules, mana costs, checks, encounters, relationships and memories. The narrator and individual speakers have separate message cards.

## Human character creation in 0.3.50

Choose **Human** for the player or a cast member to open an ordinary appearance quiz. Facial details replace the three form questions. Choose more origins, talents, goals, and outfits, type a custom answer, or skip any question. Existing setup drafts keep the same question positions. Run `node test/human-design.cjs PATH` with 0.3.49 assets to test a draft interrupted at eye color.

## People from conversation in 0.3.49

Try “My friend Rika called” or ask a character about their family. A clear reference in speech, a call or a text can create an editable character with their own schedule. An absent person stays outside the conversation. Tap the **New character** link or open **+ → Characters → Heard about**. Hearing a name alone grants no phone number.

**People from conversation** is a per-story switch in **+ → Characters**. It starts on with natural encounters. You can enable it in older stories for future conversations. Recognition runs locally and uses English phrases around names. Check inferred details in the editor. Up to two people can be added per line, within the 64-character story limit. This uses no extra model calls.

## Room conversations in 0.3.48

When two or more people are present, tap **Room** above the composer. Built-in dialogue allows up to three replies by default. AI dialogue asks before each extra reply until you select an automatic limit of two, three or four. The first reply counts toward that limit. Each model speaker can cost credits. The device remembers separate choices for built-in and AI dialogue.

Ordinary speech can draw a response. Each listener weighs the topic, the people involved, energy and public manner. A later speaker hears the earlier answers. The same public turn has one clock advance and one automatic Rewind point. With natural encounters enabled, an open question in a public space can also reach a passing resident. See the [conversation guide](Emberfall-guide.md#conversation-and-phone-controls).

## Rewind in 0.3.47

**+ → Rewind** reads up to 12 short labels from the scene index. Older indexed saves fall back to the individual turn records that lack labels. The picker does not read character records, resident pages, portraits or phone photos. A restore reads the selected turn and the configuration history needed to reconnect pictures across map changes. Older packed saves still work. No database reset or manual migration is needed.

A selection belongs to one version of one scene. If the list changes, **Refresh turns** shows the latest choices. A separate copy becomes active after the save succeeds. A storage error leaves the source scene and its draft in place.

Run `node test/rewind-picker.test.mjs` and `node test/rewind-fast.cjs PATH` with the extracted 0.3.45 assets as PATH. The latter checks an in-place upgrade, record counts, missing data, 12 exact restored turns, stale selections, write failures, a held save with a simulated background interruption, double taps and draft isolation. Also run `node test/place-backups.cjs` and `node test/turn-benchmark.cjs` for art and multi-town recovery.

## Long conversations in 0.3.46

The regular story view renders a window of 40 original log entries. Paging changes only the display. The stored history still holds up to 450 entries, including multi-part turns, phone notifications and game events. The search sheet is built locally when opened. It uses public dialogue, narration, actions, calls and events in this scene, and keeps private thoughts and text threads out of the results. Current dice checks and travel decisions remain accessible.

Run `node test/transcript.test.mjs` and `node test/transcript.cjs`. The mobile test checks a full 450-entry log, receipts after a jump, literal markup, keyboard movement, speaker filters, a delayed reply, a pending roll, removal of old rows and switching scenes.

## OpenRouter openings in 0.3.45

Generate opening uses the connected primary dialogue model. Character routing stays independent. The wizard shows the requested model before sending, then the served ID and usage when OpenRouter includes them. Saving a scene with an empty opening uses built-in narration. A failed request leaves any handwritten text intact and offers an explicit offline option. There is no automatic retry.

The default output ceiling is 2,048 tokens for a scene and 1,024 per character request. Device settings allow 350, 1,024, 2,048 or 4,096. DeepSeek V4.1 Flash normally uses high reasoning effort, which can exhaust a short completion with zero visible text. For that family the app asks for effort none. Other models retain their default. See [OpenRouter model metadata](https://openrouter.ai/api/v1/models) and [reasoning and output limits](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens).

Run `node test/opening.test.mjs` and `node test/opening.cjs` to exercise scene privacy, saved credentials, interrupted writes and provider errors. Run `node test/opening-upgrade.cjs PATH` with the extracted regular 0.3.40 assets to check a saved model and credential reference after a simulated opening error. The native request capture also compares the selected ID and token ceiling with the browser body. These checks use fixtures and make no paid requests.

## Unsent messages in 0.3.44

Scene and active call drafts keep their action mode and addressee through a reload. Text and group drafts stay with that conversation. A text still needs **Add to turn** or **Text only** after reopening. Under **Settings → Unsent messages** choose whether drafts survive the end of this session. The default uses session storage. Device retention uses local storage and can be turned off. The game does not separately encrypt these drafts.

Run `node test/drafts.test.mjs` for storage behavior and `node test/drafts.cjs` for in-app isolation. The delayed and failed IndexedDB writes in `test/turn-save.cjs` and `test/reply-storage.cjs` cover local journeys, typing while awaiting a response and recovery without paying or traveling twice.

## Portrait library in 0.3.43

Choose a portrait in the character editor to browse 129 offline pictures. These include 96 new adult portraits from six collections and 33 original choices. You can search, preview, favorite and filter pictures without spending credits. Built-in portraits use short local keys in saved worlds and character cards. Separate wardrobe artwork still takes priority while a pictured outfit is worn. The teen library keeps its separate 32 portraits.

Run `node test/portraits.test.mjs` for key, import and search checks. Use `node test/portraits.cjs` to decode every face and exercise the Android screens, including a canceled replacement.

## Town map in 0.3.42

**Travel → Town map** shows the locations in a saved town. Zoom, pan or pick a named destination to preview a route, picture and arrival time. **Travel together** opens the same map with the invitation step. Old addresses keep their coordinates. Several places can share an address. Each town has a separate view. Offline stories have a **Campus map** or **Local map**.

Run `node test/atlas.test.mjs` for geography and large maps, `node test/atlas.cjs` for routes and invitations and `node test/stories.cjs` for campus travel. Pass the extracted 0.3.41 assets to the first mobile test to exercise an older save.

## Teen cast in 0.3.41

Under **New world → Character ages**, choose a peer cast aged 13–17. These stories share the main app’s library screen. Their IndexedDB database, choices, cast validation, dialogue and rewind records are separate. Existing adult worlds do not change. Teen stories use an authored offline dialogue book and have no external model path. No moderation of arbitrary user text is claimed. Use fictional names.

The standalone **Emberfall Stories** Android project lives on the **astra/emberfall-stories** branch. It has a different package ID, a fixed offline asset list and separate data. It excludes the main app’s private conversation module, native bridge, accounts, external providers and all adult play controls.

Exercise the shared story engine with `node test/stories.test.mjs`. Run `node test/stories.cjs` against the Android assets for interrupted saves, stale writers, rewind, plans, messaging, dice and the character creator at three mobile widths.

## Building a story in 0.3.40

Mix 38 genres and 42 recurring tropes in the world or a single scene. They guide the opening, conversations and rotating daily activities in all three play styles. **Journal → Story ideas** also offers 31 optional events with branches and a place to pick up where you left off. No event ends the world. Existing saves can set their own influences at any time.

High schools and academies have a timetable, 14 rooms, clubs, two homerooms, lunch choices and different sound levels between rooms. Run `node test/anime.test.mjs` and `node test/anime.cjs /path/to/0.3.39/assets` to check the full creator and an upgraded save.

## Offline scenery in 0.3.39

The APK contains 256 original anime backgrounds in 16 collections. New places and existing mapped worlds can use them immediately. The game matches the setting, region, kind of place, name and room. No network or image generation is required. A custom image always takes precedence over automatic matching.

Use **Travel → Places & scenery → [place] → Choose from library**. A selected cover replaces the automatic look across the place. **Rooms & areas** lets you override individual rooms by tapping their thumbnails. You can switch back to your generated cover without paying for another image.

## Homes in 0.3.38

In a house or apartment, open **Travel → Explore here** to see which rooms are within earshot. Try `*I call out* Kaede, can you come here?` An awake, available resident can walk over. A closed door muffles normal speech. The front door, soundproof rooms, whispers, thoughts and phone conversations stay separate.

Use **Edit rooms → Bedrooms** to review or share automatic bedroom assignments. Tap any interior room to change its purpose and sound. Old homes receive the same routines without needing to restart.

## Town connections in 0.3.37

Open **Journal → Relationship map → Reveal private ties → Town connections** to explore residents outside the cast. You can also open a resident’s **Recent activity → Town connections**. Tap a face to compare memories and **Explore their circle** to follow a connection. **My view** returns to your character’s map. Looking does not advance time, reserve a cast slot, share any numbers or introduce the player.

A town derives the wider links from its seed, numeric resident IDs, individual arrival times and the game clock. Initial acquaintances have a shared past. Other resident links become available over time at different rates based on occupation, age, district and interests. A resident’s primary relationship continues to use the existing Standard or Blood simulation.

**Journal → Independent life → Meet locals off screen** is on by default in towns. Cast members can meet at most one new resident per day in their own time. At lunch or in the evening the engine checks an eligible character’s actual public room against a rotating sample of resident activity pages. It skips people passing through, scheduled visits, private homes and active conversations. It saves up to eight such introductions per character. Disabling the option keeps the earlier contacts. The wider resident network continues to follow the town clock.

When you encounter a resident in the story, existing ties to the cast transfer to ordinary relationship records. In a private conversation you can ask “How did you meet [full name]?” or “Have you met anyone new?” Both dialogue paths use the speaker’s own memories. The map never sends the register to an AI.

## Regional names in 0.3.36

Modern worlds can include towns in different countries. Use **Travel → Towns & cities → New town or city**. The country affects city suggestions, resident names, family suggestions and the location passed to a speaker. The game keeps one clock and currency. Travel minutes are fictional and editable.

The name picker offers 31 naming styles, with the local style shown on each card. About 95% of new background residents draw from the region’s pool where one is available. Some regions share a pool. The register draws a stable combination from a town seed and an ID. Duplicate names are possible. Existing towns preserve every earlier name and switch lists for future arrivals. Close relatives generally share a surname, including when a character goes by a single name. Extended family names can differ.

## Character designs in 0.3.35

Choose **Male** or **Female** on a player or character card. Open **Proportions & clothes** to set the build, torso and leg proportions, waist, hips, muscle definition, grooming, everyday outfit, fit, layers, footwear and accessories. Use **Write my own** or **Fill blanks** on either tab. Select **Use details**, then save the card. Existing text and secret identities remain on the card. A new outfit never starts an image order.

Open **Wardrobe → Outfit ideas** to start from one of twelve editable looks for different occasions. Suggestions reflect the setting and selected gender. In the portrait preview, review any manually written details that mention previous outfits. You can override the features to keep in Wardrobe.

## Families and social circles in 0.3.34

Open **Build their circle** on a character card or **Build my circle** on your own. Review the generated group before saving. Choose parents, up to three siblings and up to six social contacts, decide where the new family lives, and set who knows you. Their portraits are local illustrations based on appearance. Tap a face on the resulting map to explore. Returning to your view hides unknown people and private links.

The same tool is available in the world wizard and **Edit world**. Use **Update saved scene → Bring in missing defaults** to add a whole default group to one existing timeline after review. Scene edits take one Rewind point. The generator checks existing ties and the 64-character cast limit. It never recursively generates an entire town as full cards.

## Spouses and family memories in 0.3.33

Open a character’s **Connect a spouse** action to link two existing characters in the current timeline. For defaults, use **Character connections → Connect spouses**. The family wizard also generates a spouse or offers to connect a second parent to the first. A commitment changes both directions together. Prior interactions, private notes and trust stay attached to each person. Marriage does not assign a home, introduce strangers or exchange phone numbers.

Choose **Friend of …** in the other connections step when creating a friend’s parent. In existing scenes, review the parent’s **Shared past** with you to generate memories through a friend. A dated event can carry two recollections. The director can review both. Each model request receives only that speaker’s perspective.

## Chance events in 0.3.32

Choose **Chance events** in World rules or Settings. Set an interruption frequency and select the kinds of trouble that can occur. These choices work in all three play modes. Existing scenes keep earlier surprise preferences. A world without a preference starts on manual.

A public encounter can occur on entering a suitable place or choosing to wait at least an hour there. Scheduled incidents have priority. In a magic world, hunters can investigate public magic. A notice can lead to a second encounter over the next week in the same town. A witness report gives a hunter a lead without revealing a disguised character’s identity. Manual incidents remain available separately.

## Two OpenRouter dialogue models in 0.3.31

Connect a regular model in **Settings → Character dialogue**, then choose **Second OpenRouter model**. The initial second model is [Aion 3.5](https://openrouter.ai/aion-labs/aion-3.5) (`aion-labs/aion-3.5`). Mini remains a separate preset. The second model can share the regular key or use a separate credential. Android resolves remembered keys from separate Keystore-backed slots. Browser keys use the existing encrypted credential store. Profiles live on this device. No credentials go into story saves.

Enable fights, graphic injury or adult intimacy individually, or turn off all three for manual use. Adult routing starts off. The local selector uses English cues in the current visible event, plus immediate danger known to the speaker. It may miss subtleties. The number in the composer estimates the choice. Tap it to choose the next model manually. A receipt records which model answered, including requests completed while the screen was closed. Separate speakers and optional memory lookups can still incur separate charges.

## Play modes and campaigns in 0.3.30

Choose **Play mode** in the world wizard, on a new scene, or from the globe in an existing game. **Life & Romance** is the default for older saves. **Adventure RPG** puts the current objective above your actions. **Hybrid** leaves more room for conversation with a compact campaign control. Each timeline keeps its own choice. This setting is independent of the Standard or Blood town simulation and your romance preferences.

The three original campaigns include rescue, intrigue and exploration. Each offers a path, difficulty, optional companion, three encounters, choices with lasting effects and two endings. Both peaceful and tactical approaches work. The local engine handles checks, XP, action points, health, magic, gear and rewards. Chat continues to use the selected dialogue backend. See the [player guide](Emberfall-guide.md) for the rules.

## Calls, visits and family dialogue in 0.3.27

Try “Can you come over?” on a call, use **Invite here** in a text, or ask “Kaede, can you call your mom and invite her over?” A confirmed visit becomes a calendar entry with an origin-based ETA and a fixed meeting room. The guest travels on the world clock. Tap the arrival notice for **Plans** or end the call and choose **Wait for …**. **Record a visit** can recover an agreement from an old scene without replaying old calls. A companion can invite a relative without handing out a phone number.

**Characters → What they call people** gives each speaker separate wording for talking to and about someone. Family links provide defaults such as “Mom” and “my mom.” Use **Only in private** to keep a nickname out of groups. The same editor under **Edit world** sets future defaults. The preferences use world identities and leave past dialogue and card names unchanged.

## Local incident dialogue in 0.3.26

When a player speaks or acts during an incident, Android now sends the exact visible line as the local model’s last message. This helps it distinguish a new question from a bystander’s earlier words. The scene, speaker’s knowledge, and any recalled memories travel separately as reference material. Earlier dialogue pairs keep their actual speakers. The change also applies when collecting a background turn. The local phone and text formats are unchanged.

The duplicate filter remains active. If a model repeats a line, a retry is up to you. Emberfall does not silently spend an extra OpenRouter reply.

## Answering people in 0.3.25

In a robbery with Kaede present, ask `Kaede, should we call the police?` If she offers, try `Yes, please.` or `Not yet.` The chat also gives you two editable answers. A private offer keeps your short answer between you. If someone else speaks first, use **Cast** to address Kaede directly.

`*I whisper to Kaede.* Don’t call the police yet.` lets her wait for your signal. You can check whether she made the call, keep negotiating, or ask her to act. A dropped call cannot summon help. These are fictional events inside the game.

## Acting on clues in 0.3.24

Try **Power outage** in a modern world. Ask `Kaede, what do we do? *I glance toward the exit.*` if Kaede is in the room. She can answer while the light reveals a clue. You can keep talking or try `*I follow the emergency lights to the exit.*` A deliberate attempt can resolve the incident. Inspecting an elevator button, taking a step back from a robber or showing a wallet leaves the next decision with you.

A robber can refer to a specific price already spoken. Checking on a friend gives them a chance to answer for themselves. **Cancel action** restores a pending message from an older build if you want to revise it.

## Chat during incidents in 0.3.23

Start a scene with **+ → Start an incident** or continue an incident in an older save. Write `*I step between Kaede and the robber.* How much do you need? (I watch the exit.)` Tap **Cast** to speak privately or give someone present a turn. **My move** sets the skill, goal and optional outcomes for your next message. A character’s actions can change your options. If a witness actually calls for help, you can wait for it. If an opponent stands down, you can hear them out or let them go.

The [incident walkthrough](Emberfall-guide.md#stage-an-incident) covers optional AI openings, private information, multiple speakers, local currency, dice and Rewind. Built-in reactions run locally. Each model speaker gets a separate request and may incur a charge. Additional automatic speakers require a choice under **Conversation settings** for the current session.

## Incidents and character life in 0.3.22

Install this build over an existing copy signed with the same key. Open a saved scene and tap **+ → Start an incident → Armed robbery · knife**. Pick **Start now** or **Save for later** to set a one-time trigger for a specific room. A saved setup can bring back the same character with their own memories. Choose **Your own idea** to create a custom adversary or obstacle. Surprise incidents start disabled.

**Journal** now has **Story leads**, **Relationship map**, and **Independent life**. Character cards include **Life story** and **Inner life**. **Settings → Conversation settings** controls optional group replies and review. The in-world phone supports private group chats, photos with captions, meetups, nicknames, read receipts, and callbacks. Switch on **Follow their schedule** in the phone settings to let messages wait through work, class, and sleep.

Changes live in the selected timeline. Existing scenes can use these controls immediately. Scenes that predate town simulation can add residents to enable social gatherings. Advancing time or triggering an incident never sends a paid model request by itself.

## Hybrid town simulation in 0.3.21

The regular Android app now offers **Settings → World engine → Automatic (hybrid)**. Short turns and all detailed characters use the original JavaScript routines. Blood handles larger background town updates through a local WebAssembly module. **Standard only** keeps every turn on the original engine. **Settings → Device test** compares both on the same temporary town.

Existing towns reuse their saved residents and clocks. For scenes from before map generation, open **Settings → World engine → Add residents to this scene** to start a population and keep a Rewind point. [How the hybrid works, including upgrade and verification steps](docs/hybrid.md)

## Families and earlier memories in 0.3.20

Choose **Generate family member** on a character card to create an adult relative, an optional home and several independent connections. **Shared past** holds editable, dated events from before Day 1. They remain available to that pair outside the rolling conversation log. An existing world can use **Edit world → Update saved scene**. Pick the timeline first and use Rewind to undo a change. [How to add family and history](Emberfall-guide.md#give-people-a-shared-past)

## Relationship updates in 0.3.19

A private confession now appears on the character’s card. A clear acceptance of a dating proposal updates both titles and the next dialogue request. A pending reply leaves the decision open. Regenerating a character’s answer replaces its effect.

Choose **Scan relationships** on the welcome screen to check saved scenes for missed confessions and dating agreements. The scan stays on the device and shows the original lines before you confirm each match. You can also open a character’s card and choose **Review past conversation** or **Record relationship**. A correction creates a Rewind point and leaves the default cast and other scenes alone.

## Connect characters in 0.3.18

During creation, open **Your cast → Character connections**. For an existing world, open **Edit world → Character connections**. Choose two default characters and one of 22 presets or **Custom connection**. Add their shared history and optionally give each one a different fact about the other. **Has heard of the other** starts with one person recognizing the other from a distance.

A new scene starts with those connections. For a story already in progress, select the scene and use **Add to this scene** under a connection. You can undo this through **Rewind**. Editing a default leaves earned trust and memories in continuing stories intact.

## Edit the default cast in 0.3.17

Open a saved world and tap **Edit world** on the scene picker, or tap the **globe → Edit world** during play. Choose **Add character**, design or import a card and tap **Save default**. **Choose from this scene** lets you reuse an existing character. On older saves, the editor starts with the characters you designed in the selected story. A world can also have an empty cast.

- For an existing story, check **Selected scene** and tap **Add to scene** under the new character. This gives them a routine and a place in the cast. The clock stays put. Use **Rewind** to undo that addition.
- A fresh timeline starts with the current defaults. Choose the opening guests separately under **Who’s here?** A continuation keeps the people in its history and adds missing defaults where there is room.
- Tap a default to change the design for future scenes. Removing or editing a default leaves the people, memories and relationships in saved stories intact. To change a person who is already in your story, edit their live character card.

## Player names in memories in 0.3.16

Open **Character memory → Recollections** and search by your player’s name. Speech, actions, texts and phone calls use the name on your card. This works for saves from earlier versions and for older and pinned memories. Renaming the player updates those labels. The words of a conversation stay intact.

An NPC sees a memory through their own knowledge. If you introduce yourself as Kai, they know you as Kai. A stranger has no access to the name on your card just because they heard you speak.

## Opening saved scenes in 0.3.15

The scene picker shows **Opening scene…** during a slow load. The game waits for its opening save before displaying the story so you can use Android Back, open a menu or send a message immediately.

## Relationship titles in 0.3.14

Open your partner’s card to see both sides of the relationship. For an engaged couple, you might see **Fiancée** and **You’re her fiancé**. Boyfriend or girlfriend, fiancé or fiancée, and husband or wife follow mutual agreements and each character’s details. Titles update on the phone and in character memory. The dialogue model receives the current relationship in private, and earlier memories keep their wording. Existing saves work without restarting a scene.

## Try the world engine in 0.3.13

Open **Settings → Device test** before or after entering a world. Choose the setting, size and detailed cast. Run the benchmark with the app in the foreground. It creates a temporary world in a separate database, simulates two weeks, measures twenty turns with saves, skips a day and checks a reload. No model request or upload is involved. [What the numbers mean and how to reproduce the cloud tests](docs/characters/performance.md).

- **Town life** in the journal shows the age mix, arrivals, public locations and recent visitors. Each town can have 1,000 to 50,000 residents. An opening town starts around 90% of its target. Different district types, world rules, seasons and community events change the simulation. **Travel → Towns & cities** can add another settlement with six places. Absent towns catch up on return.
- **Characters** separates people you know from strangers. Browse nearby people, choose **Say hello**, and learn a name in conversation. Each scene supports 64 detailed cast members across all towns. Ordinary residents use compact records with personal schedules, changing resources and paired social histories. Unintroduced characters keep seven game days of ordinary memories. Lasting changes, active promises and player pins survive.
- **Decisions** in Character memory shows personal goals, alternative actions and what happened. The project catalog has 2,000 actions across 25 fields. The planner filters and weighs the choices that suit the person, place and time. You can review the [139 relationship topics](docs/characters/relationship-questions.md) and what makes each possible. Only the player sees the interest indicator. Partners can address long-running issues or serious events without treating every disagreement as a crisis.
- **Start an activity** under the clock turns a movie, meal or study session into a timed activity with room for conversation. The running clock is optional. Time advances with player actions by default. Set weekly days off on character cards.
- **Exchange numbers** in person before texting or calling. Asking can result in a refusal. A phone opening, prior saved conversation or an explicit **Already exchanged numbers** setting can establish a contact. A nearby recipient can react visibly or answer out loud without disclosing your text to the room.

## Character life in 0.3.13

- **First moves.** Someone waiting for you, following up on a promise or checking on a friend can reach out. In person they have to be in the same room. In modern worlds they can text or call. **Settings → Characters reaching out** has three levels. The simulation never calls a model while the clock advances. Opening the invitation uses the normal reply path.
- **Promises.** Open **Journal → Promises** for commitments, confidences and ideas. Review, correct or resolve one, or return to its original text. The engine recognizes common English phrasing. Appointments still live under **Plans**.
- **Feelings.** Trust, affection, history and recent events inform eight relationship measures. Mood, cause and lingering effects age with world time. Expand **Character memory → Daily life and relationships** to see the director view.
- **Knowledge.** A direct disclosure, a witnessed transformation, a suspicion, one shown message and a secondhand claim have different sources. **You can tell everyone that the club opens Friday** explicitly permits one trusted person to hear that news later. They receive it as a rumor.
- **Continuity.** Old saves need no reset. A one-time check looks for clear open topics in the last in-game day of delivered texts. It skips phone promises that might have been fulfilled. Regenerating replaces the speaker’s own promise. Rewind and continued scenes keep their own records.

[Try a garden meeting and follow a character’s decisions](docs/characters/README.md)

## Edit or delete existing places in 0.3.12

Open **Travel → Places & scenery**. The pencil on a card opens the editor. Tap the card itself for **Edit place**, **Delete place**, **Rooms & areas**, residents and scenery. Larger maps can be searched by place or resident.

* Change a generated destination or an old discovery into a home, apartment, shop or another kind of place. Your description guides the characters present, the narrator and future pictures. Your saved artwork and custom rooms stay with the place.
* Check **I live here** to move in. Select the characters who should live at that address. Former housemates keep their own addresses. Public routines stop sending shoppers or workers to a converted residence.
* Choose **Delete place** to review affected residents, visits and appointments. If you are there, pick where to continue. Residents lose the address, visits end and outstanding plans there are cancelled. Messages, memories and past meetings keep their history. The clock stays put.
* **Undo deletion** brings the place back immediately. **+ → Rewind** can reopen a recent map in a separate scene. Keep at least one destination, and finish a trip before deleting one of its stops.

[See the Android screens and a worked example](docs/places/README.md)

## Homes and rooms

1. In **Travel → Places & scenery → Home or apartment**, choose a type and select who lives there. Leave the name blank for a suggestion based on the residents. You can also add an empty place by giving it a name.
2. Open the new place and choose **Rooms & areas**. Tap any room to change its name or description. **Add an area** creates a new room without moving anyone. Every generated place can have up to 24 extra areas.
3. Choose **Travel here**. You arrive at the front door. **Knock** takes one game minute. A resident who is home and available can answer. **Ask to come in** can lead to a choice to walk inside with them.

A character can share your home, live at a separate address with other people, or live off the map. Change **Edit character → Daily routine → Home address** to move them. Each character has one primary home. New residents follow their own schedules. Automatic strangers do not appear at added homes. Room controls are available for manual storytelling even when no one answers.

The map keeps stable identifiers for homes and rooms. Renaming a place, a character or a room preserves its connections. Removing a room moves affected visits and appointments to the arrival area, which you can rename. Built-in rooms can be restored. Custom rooms created in 0.3.10 become part of the map when you edit that place or its rooms. Separate saves keep their own maps.

## Dialogue and character editing

For a cloud character turn the last user message contains what the character actually heard or saw. A single reference block keeps the character card, context and relevant memories separate from the live conversation. The Android foreground worker and browser use the same format, including after a memory lookup. The in-person parser checks for a change of speaker before adding dialogue to the scene or anyone’s memory.

Choose **Aion 3.5**, **Aion 3.5 Mini**, **Skyfall 36B v2**, **DeepSeek V4.1 Flash**, **Cydonia 24B v4.1** or search for a different model. Choosing a preset fills the field. Only **Connect OpenRouter** changes the active selection. For a comparison, connect the other model and regenerate a single response. This may cost credits. It replaces the last version without replaying the turn or charging the character mana a second time.

Open **Journal → Characters** and choose **Edit** for anyone in the timeline. **Voice & mannerisms** can give a person different habits when talking face to face, texting and calling. Enter an interest, a motive and a sample line. The model receives relevant details from this speaker’s card, their own memories and calendar, and their knowledge of the scene. A single turn may contain dialogue, visible action or both in any order.

**Settings → Character dialogue** selects the built-in rules, an installed Android model or OpenRouter. An image key alone does not activate cloud chat. Tap the active source in the composer to change it. Tap the label on a received line for **Reply details**. A cloud receipt can show the model, generation ID, token count and the number of previous lines and meeting records sent. Check the generation ID against OpenRouter Activity when available. A failed or rejected model reply leaves a retry control. Retrying can incur another charge. The engine does not spend credits on background routines or fill a failed request with a scripted answer.

To invite an AI character to take a turn, choose **Let … lead**, **Give them a turn** in their profile, **Get a text** or **+ → Let them speak** during a call. Sending nothing on the player’s behalf lets the character choose the next move. The player initiates each generation.

## Meetings and rooms

Ask someone to meet at a named map location and give a time. Both parties need to agree. An accepted plan takes priority over a daily routine, includes travel time and normally reserves an hour. Room-level presence controls whether two people find one another. A phone conversation alone never counts as arriving. For a direct request to locate a waiting contact, the Android model’s decoder constrains the opening to include the meeting area. Cloud replies are checked for usable directions and obvious contradictions before display. These language checks are approximate and can miss errors or reject good replies. A supported example is “Want to meet at the garden gate today at three?” followed by “Sounds like a plan.”

**Journal → Plans** shows pending proposals, confirmed times, travel, waiting, meetings, cancellations and missed appointments. Add or correct plans manually when the English phrase matcher misses a detail. Pre-calendar scenes get a one-time check for agreements in the last 24 hours of in-world texts. A restored plan is marked for review. Automatic recognition is approximate.

In generated worlds, tap the area name beside **Travel** to change rooms or add one. A campus has its own entrance, classroom, library and other spaces. Leaving a room or saying goodbye ends the immediate exchange. Automatic encounters are limited by the setting, current activity and available space. A deliberate introduction is still possible.

## In-world phone

**Modern** and **Modern magic** worlds have a simulated phone. In **New scene**, open the story list to start with **Text message** or **Incoming call**. To use a phone opening alongside a quest or other story, choose the story first and set **How does it start?** to **Text** or **Call**. Select a sender or create one. Their opening line can be written by you or suggested offline.

* **Messages** keeps one thread per contact. Type a literal message, choose **Add to turn**, then press the scene’s **Send** button. The scene box can be blank or contain your other words, actions and thoughts. By default, drafts survive a reload in the same app session. If the scene requires a roll, delivery waits for the result.
* **Show** previews one sent or received text. Choose a nearby character and confirm **Show message**. Only the selected viewer gets that new memory. The phone stores up to 520 text and call entries per timeline. Continuations retain the history. A fresh timeline starts empty.
* **Calls** play as written dialogue. Answer, decline or call a contact yourself. During a call, plain words go to the caller. Your thoughts and actions stay on your side. **Hang up** returns to the scene. A call never moves anyone.
* These are fictional conversations. The app requires no SMS, contacts, microphone or phone permissions. Backups can include the contents of fictional messages. Connected models receive the respective speaker’s context. When two characters reply in one turn, there can be two separately billed generations and an optional memory lookup for each. Android records the job IDs before starting work so a reopened app can collect completed replies.

## Android

The current test build targets modern ARM64 Android phones with the ARM dot-product extension and an up-to-date Android System WebView. Its minimum platform is Android 9 (API 28) and it targets API 35. The package ID stays `app.fableweave` to preserve upgrades from the earlier name. The APK runs an embedded, offline copy of the web interface plus a native dialogue runtime, storage and background services.

For an upgrade, install a newer APK signed with the same key. Choose **Update**. Uninstalling or clearing application data removes local worlds, credentials, model downloads and artwork. Export important scenes and save artwork separately first. A build signed with a different key cannot update a previous installation.

* Built-in dialogue and story rules work immediately with no account.
* For offline conversation, install the optional [Stheno 8B Q4_K_M](https://huggingface.co/bartowski/L3-8B-Stheno-v3.2-GGUF) download in dialogue settings or import a compatible GGUF. Read the model terms before downloading. The optional dialogue model needs about 5 GB plus free working space.
* Version 0.3.8 removes on-device image generation. To free storage after an upgrade, open **Settings → Remove old image download**. The option appears only if the retired model or a partial download is present. Existing pictures, stories and the GGUF dialogue model stay on the phone.
* Local chat uses CPU inference and can take considerable time and memory. Cloud dialogue and cloud portraits have independent worker threads. Foreground services can finish a started turn or image after leaving the app. Enable notifications for completion alerts. Force-stop, device policy and memory pressure can interrupt work. Remote jobs are never automatically resubmitted after a restart. Check provider activity before retrying.
* The **Portrait studio** keeps completed Android pictures on the phone. Use them in character editors or save a copy to device storage. Opening an image from another app starts the import flow.

## Browser

The browser can play on Standard from a clean checkout. For hybrid mode, run `bash engine/build.sh` with [the Blood toolchain](docs/hybrid.md#build-the-town-module) first. Serve the static `dist` directory over HTTPS or locally with `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`. Open `http://127.0.0.1:8080/`. Add `#wardrobe` to try a standing outfit illustration or `#portrait` for a character portrait. The browser edition supports the built-in engine, remote providers and file import/export. Keep the tab open while requests run. The Android dialogue download, foreground services and Keystore require the APK.

## Starting money and wallets

Choose **Your starting money** under **World rules** or **Starting money** in any new character editor. **From answers** uses game rules to estimate cash from the person’s work, home and history. Optional income, savings and expense answers can override those details. **Exact amount** accepts whole local units, including zero. Prices and earnings follow game rules. An hour of work pays three game units, or ¥1,200 in Japan.

The player, each authored companion and each new encounter have separate balances. A continued scene carries the current balances. A fresh timeline restores the original amounts set in this version. **Edit character → Current money** adjusts a balance for the current timeline. Opening an older save preserves its existing balances. When dialogue is connected, only the speaking character’s current balance is included in their card. Exported design cards exclude wallet state.

## Exploration, discovery and outfits

* **Places & scenery** manages up to 64 extra sites per generated map. Suggestions use the selected world. Tap a place mentioned in chat to save it. A mention alone never moves the player. Artwork stays optional.
* Ask a nearby person to go somewhere or tap **Travel together**. The game handles Yes or No, travel time, the selected method and any costs. While traveling you can talk, progress or arrive immediately. Shared travel currently supports one companion. Named places and invitations use English phrase matching. The menus cover phrases the engine misses.
* **Origins & upbringing** separates a hidden character’s self-knowledge from what others know. The timeline records clues, discovery and disclosure. Dragon flight requires a traveler who knows they are a dragon. The player must know the identity of a companion who offers a flight.
* **Wardrobe** stores outfits for each person. Companions choose according to their day, with up to five changes per game day. Players can opt in too. The market sells clothes for in-game money. Choose the payer before confirming. Chat preserves outfit identifiers. New pictures require a separate manual action.
* Outfit and location illustrations share the Android portrait studio. A location uses a 16:9 canvas with the public setting and place description.

## Full-length wardrobe illustrations

Open **Settings → Try an outfit** for Liora’s summer look or select a person’s **Wardrobe → saved outfit → Generate**. Each outfit prompt starts with a head-to-toes standing pose, clear ground below both feet and space above the hair. The new clothing comes from the outfit description. Review the editable prompt, especially for free-form character descriptions. Aim for **Tall · 9:16** or choose **Classic · 2:3** for more width. Generators can still interpret framing differently.

Krea 2 Medium is the initial model. The selector also offers Krea 2 Medium Turbo, FLUX 3 Image Klein, Seedream 5.0 Flash, GPT Image 2 and Nano Banana 2 via OpenRouter. The device remembers separate selections for outfits and scenery. No image is attached by default. Selecting **Chat portrait** or **Original artwork** sends the indicated reference with that request. Changing models clears the reference. The chat crop is stored separately from the full illustration.

**Check price** reads the public OpenRouter endpoint without a credential. **Generate one** checks the rate again and pauses if it changed. Token prices are variable, and reference images can cost extra. For direct ChatGPT use, copy the prompt, make the image in ChatGPT and import the saved file.

## Social simulation and memory

In generated worlds, people make plans, meet and repay small loans in local currency. Staggered daily routines and a rotating partner schedule give quiet residents a chance to talk. Confirmed plans with the player take priority over background meetings. An absent resident never learns the location of a private visit from a missed meeting. Background events run entirely in the rules engine. The original scripted interactions remain available in older campaign saves.

Open **Character memory** for a searchable director view. Supporting characters have room for 90 recent entries, 500 important entries, 600 older entries and 5 pins. The **Main character** switch raises these to 500 recent, 2,000 important, 4,000 older and 20 pins. The categories overlap. Labels are local to a world and changes preserve existing records.

Before a model reply, the engine ranks memories using keywords and synonyms from the speaker’s own history. The model can request one follow-up search. A local model can do this automatically. The OpenRouter control is in **Settings → Character dialogue** and a follow-up can incur another API charge. The Android foreground service handles both passes if the WebView is closed. The local search snapshot is held in memory only. An AI request includes the speaker’s selected context and matching entries. Search results are bounded. Models can miss information or hallucinate.

## Local database and backups

The Android package serves its bundled files from a stable, app-private origin. The game runs in Android System WebView with JavaScript and an optional Blood simulation compiled to WebAssembly. **IndexedDB** holds the scene library, active timeline, character memories and preferences. Android handles secure key storage, file transfers, background jobs and optional native inference. An installation and a regular browser have independent databases.

One read/write transaction updates a scene and its last twelve rewind points. The timeline indexes immutable versions of individual people, configuration, large art strings and population pages. Unchanged records can be reused. Every record is scoped to one scene. An aborted transaction preserves the previous head. Older single-record saves upgrade on their next successful save. Erasing a scene removes its records and checkpoints.

**Export current save** writes one portable JSON scene with private thoughts, phone history and the world’s default character designs. Keep it private. It excludes credentials and the rewind stack. A 96 MiB limit applies. Android stages the backup in chunks to avoid a large single bridge call. If a large illustrated export fails, the smaller backup option omits custom pictures. Importing adds a new timeline. Keep a backup before uninstalling, clearing app data or changing devices.

## Providers and privacy

Worlds, scenes, setup drafts and checkpoints are stored locally in IndexedDB. Browser storage is per site and profile, separate from the APK. There is no automatic sync or server account. **Exported saves can contain private text and full character histories.** Keep them private.

* OpenRouter dialogue uses a speaker’s card, relevant memories, visible context and game outcomes. Private thought segments are excluded from the dialogue payload. Treat other written material as potentially visible to a provider when using cloud features. No model can guarantee perfect characterization.
* Use the live catalog to check the exact model you want. The Cydonia 24B v4.1 preset is an explicit choice. The availability of a different v4.3 fine-tune depends on the provider listing.
* **Settings → Art style** sets the default for new images. Soft cel shōjo is initially selected. Custom lets you save an art direction separately from the character. **Settings → Try a portrait** previews the exact Krea prompt from a disposable example or a copy of a current character. It checks prices before requesting one picture. Character editors also support OpenRouter Images, Gemini, OpenAI Images and copying a prompt for ChatGPT. API usage is billed by the selected provider. A ChatGPT subscription does not supply an API key. Reference images are optional and reset when switching models. Content rules depend on the provider. Romance and consensual adult text settings do not guarantee a provider will accept a request.
* **Import or save a character card** in the character editor reads and writes Emberfall character JSON files. A file includes the design, authored upbringing, initial awareness, optional true form and portrait artwork. Outfits and timeline discoveries stay in world saves. Relationships, life events, scene history, pins and credentials are excluded.
* Android stores remembered API keys using AES-GCM and Android Keystore. A saved secret is resolved by native code. Browsers offer opt-in encryption with a non-exportable Web Crypto key in IndexedDB. Only remember keys in a trusted browser. Code running on the same origin can use browser credentials. Use a dedicated, spending-limited key, remove it with **Forget key**, and revoke it through the provider when appropriate. Credentials are excluded from story exports. Never put credentials or signing files in Git.

## Build an Android APK

Install Node.js 24 and [Blood 0.0.28 with its standard library](docs/hybrid.md#build-the-town-module). Use x86-64 Linux, a JDK with `java` and `keytool` (JDK 17 recommended), Bash, Python 3 with pip, curl, OpenSSL, tar, unzip, zip and standard GNU tools. Review the [Android SDK terms](https://developer.android.com/studio/terms) before downloading Android components. Allow several GB for SDK, NDK and native compilation. The first build fetches and checks the source archives and tools listed in [android/dependencies.sha256](android/dependencies.sha256). CMake and Ninja are installed separately with pinned pip versions.

```sh
export TOOLS="$HOME/.cache/emberfall"
bash android/build.sh
```

The wrapper bootstraps the Android toolchain, builds llama.cpp for arm64-v8a, tests and compiles the Blood module, compiles Java and DEX, packages and signs the app, then verifies the APK and extracts its assets. Output is `out/Emberfall.apk`. For an interface-only change rerun `bash android/package.sh` with the same `TOOLS` directory and then `python3 test/verify.py out/Emberfall.apk "$TOOLS/qa"`.

The first local build creates a private development signing key in `$TOOLS/test.p12` and a random password file in `$TOOLS/build-keypass`. Keep both private and back them up securely if you plan to update that installation. For a preexisting PKCS12 file with alias `fableweave`, supply `BUILD_KEYPASS` through a secure environment. The original test signing material is intentionally excluded.

## Tests

See the [app audit](docs/app-audit.md) for the release baseline, reproduced issues and verification results.

Use Node.js 24. For full hybrid coverage, build the APK or run `bash engine/build.sh` first. No paid API call is required. The browser suites use Playwright with Chromium installed at `/usr/bin/chromium`. They load the static assets through an isolated test origin with external traffic blocked. The speaker and portrait tests use test doubles. The sample saves under `test/` exercise compatibility with older installs.

```sh
node --test test/*.test.mjs
npm install --no-save --package-lock=false playwright
export APK_ASSETS="$TOOLS/qa"   # or use dist when testing before packaging
node test/map-stress.mjs
node test/inner-life-stress.mjs
node test/decisions-stress.mjs
node test/population-stress.mjs
node test/device-benchmark.cjs
node test/turn-benchmark.cjs
for suite in incident-chat incident-offline incidents staged-incident story-threads group-talk room-voices mentioned-cast human-design room-details life-story temperament community handset relationship-map hybrid hybrid-classic home world-defaults world-storage scene-loading device-test save-frames relationship-titles memory-names population phone-nearby pastimes decisions inner-life wizard neighborhood draft interaction keys pictures reference custom studio memory keyboard dice lineage journey wardrobe outfit-art old-download funds phone phone-setup phone-ai phone-fit storyflow meeting residences visits map-edit place-backups map-rollback release; do
  node "test/$suite.cjs" || exit 1
done
```

Run `node test/world-events.cjs` to follow a public dragon sighting across days and a reload. `test/world-events.test.mjs` exercises all three play modes, the frequency settings, privacy, expiration, cooldowns, older settings and scheduled incidents.

Run `node test/dialogue-routing.cjs` to test a shared key, separate Android credential reference, overrides, a background result, a paired private text and room reply, and missing credentials. `test/dialogue-routing.test.mjs` uses a local HTTP stub to assert request counts, selected models and privacy boundaries.

Run `node test/campaign.cjs PATH` with extracted 0.3.29 assets. It takes an existing timeline through a manual roll, a pause, all three play modes, a chapter decision and Rewind. `test/campaign.test.mjs` covers both endings of each story, legal moves and costs, companion presence, dice, travel, save validation and magic rules.

Run `node test/reply-storage.cjs` to interrupt the save before and after a scripted model reply, retry the storage operation and reload a mixed turn without a second submission.

Use `node test/town-map.cjs PATH` with extracted 0.3.36 assets to check read-only access, both perspectives, the cast growth setting and off-screen meetings.

Use `node test/regional.cjs PATH` with extracted 0.3.35 assets for the old register, new country selector, travel, promotion and name picker.

Use `node test/fit.cjs PATH` with extracted 0.3.34 assets to exercise male and female appearance choices, earlier cards, prompt generation and outfit selection at both phone sizes.

Use `node test/circles.cjs PATH` with extracted 0.3.33 assets for an upgrade test of circle previews, optional acquaintances, older defaults, batch joins, privacy and Rewind. Omit PATH to seed a current save. The creation flow is also covered by `test/wizard.cjs`.

Run `node test/spouses.cjs PATH` with the extracted 0.3.32 assets to check older families, adding a spouse in either direction, a friend’s parent, split recollections, edit invalidation, Rewind and saved cast isolation. The previous assets are optional.

Run `node test/visit-upgrade.cjs PATH`, `node test/visit-calls.cjs PATH` and `node test/family-visit.cjs PATH` with extracted 0.3.26 assets. These cover an old missed visit, a call in progress, closing during a reply, cancellation, a relayed invitation, arrival and rewind. `node test/addressing.cjs` exercises the scene and world editors and a call to a parent on a mobile viewport. The test bridge blocks external traffic.

For optional local inference, run `node test/local-visits.mjs HOST_RUNNER MODEL OUTPUT` with a compatible GGUF. Use `node test/local-visits.mjs replay unused OUTPUT` to replay the saved model answers against identical prompts.

Run `node test/incident-signals.cjs PATH` with 0.3.24 or 0.3.25 assets to test a public offer, a private hold, editing the signal, reload and a confirmed call.

Run `node test/incident-update.cjs PATH` with 0.3.23 assets to recover a pending observation, hear a witness respond, reload and deliberately resolve the situation. `node test/dialogue-wire.mjs CLASSPATH` compares Android and JavaScript requests, including all 30 incident types. Compile `test/DialogueWire.java` and `test/RecallTest.java` with the app classes, putting a host `org.json` jar first on the runtime classpath. The test checks the bytes delivered to the local dialogue runner and captures the OpenRouter POST locally.

Run `node test/incident-upgrade.cjs PATH` with 0.3.22 assets to resume a pending encounter in the same database, complete an automatic three-person response and verify payment, Rewind and a separate unaffected save. The Android UI tests use scripted model deliveries. To exercise real local dialogue, use `node test/local-incidents.mjs HOST_RUNNER MODEL.gguf OUTPUT_DIRECTORY` with a host build of the Android runner. This writes fictional prompts and replies to the output directory for review.

To exercise an upgrade, run `node test/staged-incident.cjs PATH` with assets from a regular 0.3.20 or 0.3.21 build. It writes two fictional saves at the Android origin before loading the current build. The test exercises a saved arrival trigger, one requested dialogue reply, a private thought, an encounter outcome, Undo, and a second appearance by the same person. The other scene must stay identical. The dialogue bridge is simulated.

For a month-long replay with the new systems enabled, run `node test/hybrid-replay.mjs dist "$APK_ASSETS" 12000 --living`. Use the extracted assets of this release for `APK_ASSETS` and the matching built source for `dist`. The command compares Standard and Automatic state after every step. See [the engine guide](docs/hybrid.md#replay-tests).

The device test uses the Android content security policy. The save-frames test injects a quota error during a multi-store transaction, checks valid references after 22 timeline changes, verifies two independent caches, reloads 12 rewind points and proves that deleting one world leaves the other intact. The population stress test compares all 120 resident pages after a single week skip and 10,080 one-minute updates.

Pass the extracted 0.3.16 assets to `node test/world-defaults.cjs path/to/old/assets` to exercise an in-place upgrade. It opens two worlds with identical names and different casts, adds a character to one scene, and checks fresh starts and continuations. The world storage test covers conflicting edits, rollback, backups and last-scene deletion.

The map rollback test interrupts a browser database transaction after the scene and private memories have been written. It checks the editor, the save and the rewind list before retrying the change.

The map stress test runs 1,020 actions across 12 fictional worlds. Each step advances time and round-trips the save through the importer. It checks the active location and room, NPC schedules, appointment history and current objective.

To exercise browser storage compatibility, pass the extracted asset directories from builds 2, 3 and 4 to `node test/upgrade.cjs` in that order. This uses one browser origin for all releases.

With extracted older builds, `node test/upgrade.cjs DIR_02 DIR_03 DIR_031 DIR_035` also verifies saved scenes, wardrobe entries, wallet continuity and a synthetic credential at the Android origin.

Append the 0.3.8 assets as a fifth directory to test loading an old invitation twice. The test checks the previous text history, clock, agreed time and actual location. The optional sixth directory takes 0.3.9 assets to check the current character voice, generation receipt, private thought filtering and continuity of the next question.

The optional seventh directory is the extracted 0.3.10 build. The upgrade test loads a previous custom area, moves its resident to a separate home, and verifies the visit, time, and upcoming appointment after another save and import.

The optional eighth directory contains the extracted 0.3.11 build. It checks an existing apartment, edited room, resident, appointment, deletion and recovery across a real database upgrade.

The optional ninth directory contains the extracted 0.3.12 build. It verifies one-time recovery of delivered promises, the speaker’s identity, trust, time and isolation across two real reloads.

Run `node test/memory-names.cjs PATH` with extracted 0.3.15 assets to verify old labels, quotes and pinned records after a player edit. Pass the extracted 0.3.13 assets to `node test/relationship-titles.cjs PATH` to exercise an in-place upgrade. The test checks existing memories, both sides of a relationship, the phone and the character editor. Without a path it uses the current version to create the save.

Run `node test/local-life.mjs OUT` to capture four fictional character scenarios for the local GGUF runner. They cover the first move at a waiting spot, a promise after the conversation has aged out, an apology and an incoming call. The test checks for private information from another speaker or a thought in the outgoing context.

To inspect model behavior without a network, run `node test/local-dialogue.mjs OUT` with an empty output directory. It writes synthetic call, text and in-room prompts for two character profiles. The host target in `android/CMakeLists.txt` accepts a locally supplied GGUF followed by the generated prompt files. The optional host target `contact-format-test` takes a GGUF path and checks valid and invalid local dialogue formats using its vocabulary only. `test/meeting.cjs` exercises two rejected replies followed by the player’s explicit retry, then verifies that moving to the right room completes the appointment. Set `LOCAL_MEETING_REPLY` to the path of a host call sample to replay that final reply with the local bridge. Save an individual host response under the prompt name with a `.answer` suffix and rerun the command to verify how the app would render it. The Android and browser transport comparison in `test/dialogue-wire.mjs` uses a host JSON implementation and a fake HTTPS connection. No API credentials are required.

`node guide.mjs` refreshes the guide. The geographic lookup table is already bundled. To regenerate it, see [test/build-places.py](test/build-places.py).

## Source map and licensing

* `dist/app.js`, `home.js`, `maker.js` and `screen.js` implement navigation, creation and play.
* `dist/conversation.js`, `voice.js`, `performance.js`, `perspective.js` and `local-dialogue.js` prepare speaker context, render model output and record the reply source.
* `dist/inner-life.js`, `feelings.js`, `knowledge.js`, `commitments.js` and `initiative.js` track personal evidence, obligations and attitudes. `commitments-ui.js` exposes the journal and director controls.
* `dist/map.js`, `map-changes.js`, `residences.js` and `room-editor.js` manage changing addresses, room layouts, historical references and daily destinations.
* `dist/plans.js`, `plan-language.js`, `agenda.js`, `plans-ui.js` and `rooms.js` handle proposals, appointments, the calendar and room occupancy.
* `dist/phone.js`, `phone-ui.js` and `phone.css` implement private threads, message sharing, incoming calls and the in-world handset.
* `dist/finance.js` and `funds-ui.js` calculate and preview starting balances, validate exact local amounts and handle transfers.
* `dist/journey.js`, `discovery.js`, `environment.js`, `identity.js`, `heritage.js`, `wardrobe.js` and `clothing.js` handle travel, locations, hidden identities and attire.
* `dist/engine.js`, `world.js`, `life.js`, `adventure.js`, `romance.js` and `magic.js` resolve turns, character schedules and outcomes.
* `dist/dialogue.js`, `memory.js`, `recall.js`, `provider.js`, `portrait-card.js`, `wardrobe-art.js`, `drawing-models.js`, `illustrate.js`, `art-direction.js`, `card-file.js`, `router.js`, `credentials.js` and `studio.js` implement prompts, provider calls, credentials and portrait jobs.
* `engine/`, `dist/town-engine.js`, `town-blood.js`, `town-format.js` and `population.js` implement the hybrid background simulation.
* `android/` contains the native host, foreground services and the C++ dialogue bridge.

Original source is released under the repository’s [Apache 2.0 license](LICENSE). See [Blood notices](dist/blood-notices.md) for the compiled simulation runtime, [notices](dist/notices) for third-party components and GeoNames credits, [fonts](dist/fonts) for font licenses and the respective upstream model cards for model terms. Geographic data is derived from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
