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
| 4 | Reloading the scene erased a partially typed message and its private thought. | Composer, phone transitions and local preferences | Drafts survive an interruption and stay specific to a scene and conversation. Sent and discarded text stays cleared. |
| 5 | A 442-message scene repeatedly rebuilt 4,098 descendant nodes, even on a routine refresh. | Screen, transcript and keyboard | Bound the initial visible history, keep old rows reachable and preserve the reader’s place through keyboard movement and replies. |
| 6 | Opening Rewind read every version of every part in a scene, then read the current story again. Selecting a point repeated that work. | Frame index, scene store and Rewind | Opening the picker does not load image, resident or character records. Restore the exact point selected with intact artwork and no writes to the original scene. |
| 7 | There is no way to find a particular earlier exchange while playing. A player wanting to check a promise must scroll through the scene. | Actions, transcript and search | Search retained messages by phrase and speaker, jump to a result, then return to the latest message. Keep private phone content and other scenes separate. |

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
