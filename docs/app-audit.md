# Emberfall app audit

## Scope and release baseline

The audited application is the regular Android edition of Emberfall. Version 0.3.26 is the last public build at the start of this work. The 0.3.27 invitation and family-name changes were already in the working tree. Both were exercised separately with test-only data.

The Android shell hosts the bundled modules on an app-private WebView origin. Java handles background dialogue, pictures, Android file transfers and credentials. The scene and character engine lives in JavaScript. Blood compiles into a WebAssembly module for background population decisions. IndexedDB stores an active scene, actor records, population pages, images and up to twelve rewind points. The language model writes words and actions for individual speakers.

## Priorities

| Order | Problem observed | Files to inspect | Success criterion |
| --- | --- | --- | --- |
| 1 | A nearby host resumed her ordinary schedule before her invited guest arrived. In a saved scene Kaede left lunch just before her mother arrived. | Visits, agenda, room and world modules | A host in the room keeps the agreement. Cancellation, regeneration, a goodbye and existing plans still work. Calling a remote host never teleports them. |
| 2 | An injected storage failure left no durable job but one simulated request still started. The same code path handles paid requests. | App generation and save boundaries | A failed initial write starts zero new requests. Saving a completed response retries storage alone. Test single and paired turns. |
| 3 | Players requested life, adventure and mixed play in one app. Existing quests ended in a single scene. | Campaign, wizard, scene, dice and save modules | Offer all three modes on old and new timelines. Preserve progress, allow peaceful and tactical paths and keep checks and costs local. |
| 4 | A single OpenRouter model handled every reply. Sending an entire turn to one audience would mix private and public information. | Dialogue settings, request dispatch, credentials and Android bridge | Use one local decision per speaker. Keep regular chat on the primary model and route only selected kinds of content. Verify credentials, receipts, recovery and the absence of automatic cross-provider retries. |
| 5 | Surprise settings were hidden in manual incident setup. Hunters never appeared on their own. | World rules, public arrivals, incidents, identity and save validation | Let players decide which risks exist. Gate rare encounters by setting and public evidence, with no forced disclosure or interruption of protected scenes. |
| 6 | Reloading the scene erased a partially typed message and its private thought. A 50,000-person test also saw a new location while the previous save was still active. | Composer, phone transitions and local preferences | Drafts survive an interruption and stay specific to a scene and conversation. Sent and discarded text stays cleared. Check immediate reload after an arrival with an intentionally delayed write. |
| 7 | A 442-message scene repeatedly rebuilt 4,098 descendant nodes, even on a routine refresh. | Screen, transcript and keyboard | Bound the initial visible history, keep old rows searchable by speaker and phrase, and preserve the reader’s place through keyboard movement, search and replies. Keep private messages and other scenes separate. |
| 8 | Opening Rewind read every version of every part in a scene, then read the current story again. Selecting a point repeated that work. | Frame index, scene store and Rewind | Opening the picker does not load image, resident or character records. Restore the exact point selected with intact artwork and no writes to the original scene. |

### Conversation and movement review after 0.3.49

| Priority | Friction in the starting build | Focus | Check |
| --- | --- | --- | --- |
| 1 | “Faye, can you talk to Kaede?” went to Kaede. “Jin texted me” got no reply because Jin was away. | Dialogue, speaker matching, room turns | Distinguish the addressee from a person being discussed. Keep explicit private targets. |
| 2 | “I said goodbye to him earlier” dismissed a listener. After a real goodbye, a question to the remaining friend got a no-one-here message. | Farewells, listener selection, room controls | Keep reported speech and future plans intact. A clear new question can reach a remaining friend. |
| 3 | “Yuna called” followed by “Yuna is my sister” left Yuna with a generic awareness link. | Mentioned cast and family links | Allow one unambiguous, unedited card to acquire a confirmed connection without a duplicate or rewritten past. |
| 4 | Heard about offered no introduction through the mutual friend on the card. | Cast, introductions and invitations | Offer a clear request through a real connection. Respect schedules, refusals and phone-number ownership. |
| 5 | “Kaede heads into the kitchen” left Kaede in the living room. A narrated exit did the same. | Character motion and presence | Follow completed visible movement. Exclude plans and phone dialogue. Check restoration and replacement. |
| 6 | Dialogue before a doorway and words spoken after crossing were both sent to the first room. | Speech and movement order | Keep each side with its own witnesses. Avoid extra unapproved requests. |
| 7 | “Faye and I walk to the kitchen” took the player alone. The room picker allowed only one companion. | Group movement | Make the destination and companions explicit. Leave the rest behind. |
| 8 | Adding someone during play meant leaving the conversation for the full character designer. | Scene cast and character editor | Provide a short in-scene path with collision checks and a choice of where the person starts. |

The player also requested a creation fix during this review. Human players and cast could choose illusions and second forms and see scales in the appearance quiz. Address this first while preserving all 30 positions and the separate hidden-origin path for other races.

The signed 0.3.49 baseline passed all 69 unit files, 100 phone scenarios, 14 other checks, and 8 uncached Blood tests. No pre-existing test failures were found.

### Additional player requests during the audit

The following feature checks follow the same build, test and release process. Each has its own upgrade coverage. They fit between the event work and the remaining interface and storage work.

| Request | Files to inspect | Success criterion |
| --- | --- | --- |
| Spouses and family history | Family, connection editor, shared past and relationship map | Link existing parents as spouses in both directions. Personal memories reflect how a parent knows a child’s friend. |
| A connected circle for a default character | World cast, family, links, new character wizard and network | Generate parents, siblings, friends and acquaintances with relationships between them. Reuse existing people and preserve their history. |
| Male and female designs | Appearance, character files, wardrobe and wizard | Offer two sets of proportions, grooming and clothes for every race. Preserve disguises and authored physical details when changing outfits or updating old cards. |
| Regional names and a wider social map | Names, local residents, background decisions and map | Expand regional naming and let new relationships form off screen without leaking unknown people into the player’s view. |
| Off-screen introductions | Town clock, public room samples, social map, dialogue and cast promotion | Residents gain connections before meeting the player. Preserve the two perspectives, distinguish an introduction from a shared phone number, and avoid loading a whole registry on a normal turn. |
| Homes with movement and sound | Rooms, schedules, dialogue audience and memories | Automatically assign bedrooms, keep shared room choices and let people move inside a home. Hear nearby speech or calls for attention while respecting privacy and line of sight. |

The renderer and Rewind findings were measured on synthetic high-history saves in Chromium, under a shared CPU load. Counts and saved-state invariants are more reliable than elapsed time on this host. Performance on a physical phone can differ.

## Verification

The repository has no configured JavaScript linter. Static checks use Node syntax validation, Bash syntax checks, Python compilation, XML parsing, Blood check and Git whitespace checks. Each change is checked against the regular Android package, unit tests, local simulation stress tests, native dialogue and backup checks, older save upgrades and isolated Chromium mobile flows. Android services in the browser tests are scripted. The tests make no paid model requests.

Build and test commands are in the [README](../README.md). Versioned results and any baseline issues are recorded below.

### Baseline findings

The first 0.3.27 run of `test/interaction.cjs` tried to read a missing export at line 66. The test inspected `sessionStorage.save` immediately after a click, while the handler was still awaiting the IndexedDB world cast. The same APK passed the isolated replay. The test now waits for the Android export callback and still checks dialogue content and credential exclusion.

### Verified releases

Each row also passed the signed package, asset, static and eight Blood checks. The mobile count uses the final result of each distinct suite, including any targeted reruns. Supporting checks include the 30-day simulation and cross-language dialogue tests.

| Release | Focus | Node suites | Mobile suites | Supporting checks |
| --- | --- | ---: | ---: | ---: |
| 0.3.26 | Original checkout. No failing baseline tests. | 47 | 73 | 13 |
| 0.3.27 | Calls, visits, speaker-specific names and test synchronization. | 49 | 77 | 14 |
| 0.3.28 | Keep a host with an invited guest. A stale ID assertion in the Rewind test was fixed by waiting for the completed database read. | 49 | 77 | 14 |
| 0.3.29 | Block new dialogue jobs on a failed save. Retry storage without resending a turn. | 49 | 78 | 14 |
| 0.3.30 | Add Life & Romance, Adventure RPG and Hybrid to new and existing timelines. Completed all 36 story, path and difficulty combinations in a separate simulation. | 50 | 79 | 14 |
| 0.3.31 | Give each speaker one of two OpenRouter profiles using only their visible event. Preselect full Aion 3.5 and verify separate key slots, manual overrides, recovery, and paired requests. | 51 | 80 | 14 |
| 0.3.32 | Opt-in public surprises, independent risk settings and evidence-based hunter encounters with expiring leads. | 52 | 81 | 14 |
| 0.3.33 | Connect spouses, preserve individual memories and generate a friend’s parent history. An immediate reload in the 50,000-resident test exposed a location display that can precede the save. The persistence check now awaits the write. Track immediate reload separately in priority 6. | 53 | 82 | 14 |
| 0.3.34 | Build connected circles for players and characters with a single preview and Rewind point. Tested 96 groups, a full cast, backups and upgrades. Synchronized the draft test with the stored answer and the resumed wizard. | 54 | 83 | 14 |
| 0.3.35 | Separate male and female design choices and wardrobe ideas across all races. The upgrade check now waits for the scene picker before counting old saves. | 55 | 84 | 14 |
| 0.3.36 | Regional names and country selection for new modern towns. In a fixed 45,000-person Tokyo register, distinct full names rose from 966 to 44,464. Verified all previously issued names after a 0.3.35 upgrade. | 56 | 85 | 14 |
| 0.3.37 | Add a private, explorable town network and off-screen introductions in shared public rooms. Tested both orders of promotion, asymmetric memories, pausing and a 64-person cast at a 50,000-resident target. | 57 | 86 | 14 |
| 0.3.38 | Add household schedules, doors, audible speech and automatic bedrooms in old and new homes. Testing uncovered a blocked room deletion. Replacement bedrooms now preserve the removal of the original incident trigger. | 58 | 87 | 14 |
| 0.3.39 | 256 original local backgrounds. Automatic world and room matching, searchable library, saved-art restoration and mobile upgrade coverage. | 59 | 88 | 14 |
| 0.3.40 | Add mixable story influences, optional events and high school schedules to new and earlier worlds. Verified 248 event routes, the complete mobile creation and save flow, and both dialogue prompts. The first replay flagged a whitespace change in an existing prompt. Restored the original separator before rerunning the suite. | 60 | 89 | 14 |
| 0.3.41 | Add a teen peer cast with original artwork, private saves, authored choices, appointments and dice challenges. Simulated a failed write, subsequent retry, stale write, eight-step rewind and reopen. Verified 40 setting and backdrop combinations, age gates, family and friendship boundaries. | 61 | 90 | 14 |
| 0.3.42 | Show a fictional street plan using the saved coordinates and existing travel costs. Checked classic and generated worlds, 64 additional places, three stops sharing one pin, two cities, travel and a declined invitation. Verified a campus walk, reload, preview times and touch targets on three widths. | 62 | 91 | 14 |
| 0.3.43 | Add 96 original adult portraits with a searchable, paged gallery. Decode all 129 choices from the APK and test favorites, character card import, custom-art cancellation, outfit precedence and save recovery. | 63 | 92 | 14 |
| 0.3.44 | Scope unsent writing to each scene and channel. Test reload, failed and overlapping saves, optional on-device retention, call boundaries, cleanup, two pending model replies, and a 50,000-resident trip with a held or aborted write. The phone layout check now awaits the hang-up save and verifies the stored call has ended. | 64 | 94 | 14 |
| 0.3.45 | Identify the connected opening model and show the returned ID. Test OpenRouter response handling, higher output limits, Flash settings, edited text and late generation on Android and in the browser using offline fixtures. Replayed the saved Flash credential reference and scene creation across a 0.3.40 upgrade. | 65 | 96 | 14 |
| 0.3.46 | Find a line by phrase and speaker. In a 442-entry conversation the initial view dropped from 4,098 elements to 386. Tested keyboard movement, a late reply, a pending roll, an old receipt, the 450-entry limit and privacy across two scenes. A phone test read an attachment before Cancel Roll finished saving. It now holds the write open and verifies the saved cancellation and a single delivery. | 66 | 97 | 14 |
| 0.3.47 | Show the latest 12 turns using the scene index. A 442-entry save went from 40 history and scene-part requests to zero when opening the list. Tested a 0.3.45 upgrade, four towns, deleted and replaced artwork, a missing record, refreshed selections, a double tap, a failed write and a background interruption during a held save. The campaign test now waits for the saved play mode, checks the checkpoint and reopens both timelines. | 67 | 98 | 14 |
| 0.3.48 | Ordinary speech can draw distinct responses from the room. Verified named invitations, an interested stranger, household privacy, a public market, independent reply limits, one Rewind point, stop, retry and reopening with an unfinished turn. The 0.3.47 baseline passed all 67 unit files, 98 interface scenarios, 14 additional checks and 8 Blood tests. | 68 | 99 | 14 |
| 0.3.49 | Generate lasting character cards from spoken names and asserted family roles. Covered 0.3.48 saves, name clarifications, a narrow screen, private calls and texts, a second speaker, cast capacity, regeneration, edits and a Rewind point. | 69 | 100 | 14 |
| 0.3.50 | Human cards get facial details and more everyday choices. Checked two phone widths, an interrupted 0.3.49 setup with an obsolete illusion choice, a new cast draft, changing race, all four settings, old lineage drafts, cross-race imports, small portraits and portrait text. | 70 | 101 | 14 |
