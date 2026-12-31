# Emberfall Blood · Engineering notes

This is the experimental Android build for comparing **world simulation** with regular Emberfall 0.3.18. Both editions read the same story format. Use the stable app for an important ongoing game and make a copy for testing.

## Try it on Android

1. Install the ARM64 test APK as **Emberfall Blood**. Its application ID is `app.emberfall.blood`. The regular app keeps `app.fableweave`, a different signing identity and its own files.
2. On the welcome screen open **Blood lab**, pick the district and population, then tap **Run comparison**. Keep the app open. The lab runs a temporary simulation without a model, an account or your saved game. Try 12,000 first. Repeat with a cool device before comparing small timings.
3. For a story, use **Settings → Export current save** in the regular app, then **Import a save** in Blood. Keep your original. Phone settings, provider keys and downloaded models stay with their respective app. Keep exported stories private, since they contain the author's character notes.
4. To define prior relationships, choose **Your cast → Character connections** in setup or **Edit world → Character connections** later. Enter what the two people share and what each knows. A one-way recognition needn't make the other person aware of them. Choose **Add to this scene** to apply a new default to an ongoing story.

The lab compares the original JavaScript town engine against Blood compiled to WebAssembly, plus the Blood ARM64 library when the Android bridge passes startup checks. Each runs on its own copy of the same seven-day starting state. After a warm-up, five rounds rotate execution order. One-minute timings average ten consecutive short steps within a round. The lab also measures a day skip. It checks the outcomes after both parts of every round, including the warm-up. These are simulation times. Story rendering, saves, character prose and network calls have separate costs.

## Where the code runs

| Component | Implementation |
| --- | --- |
| Population, routine selection, jobs, resources, progression and paired social contact | Blood in `engine/town.blood`, `routine.blood` and `people.blood`. The Android app uses native batches when possible. Browser and worker code use WebAssembly. |
| Personal choices, feelings, relationships, scheduling, exchanges, time and RPG rules | Blood exports called through the WebAssembly adapters. See `engine/decisions.blood`, `feelings.blood`, `connections.blood`, `calendar.blood`, `social.blood`, `pace.blood` and `play.blood`. |
| Story orchestration, personal histories, saves and UI | JavaScript, HTML, CSS and IndexedDB. Java runs the Android host and services. |
| Language models and portraits | Same optional provider stack as regular Emberfall. Simulation can proceed offline. A faster world update does not improve the model's writing. |

`dist/blood.js` verifies the WebAssembly ABI and seed stream. `dist/blood-town.js` compares a small native probe against WebAssembly before enabling the Android bridge. A failed native batch can retry using WebAssembly without writing a partial batch to the save. The native API sees numeric simulation metadata and pages. It has no reason to receive dialogue, character notes or API keys. A working WebAssembly implementation is required in all builds. Update Android System WebView if the app reports that it cannot start.

Compact residents use 24 bytes of simulation state plus deterministic identity and shared metadata. Their updates are spread over 120 minute groups. Each person has a recurring peer, a short activity history and a rolling week of highlights. Detailed characters have their own decision log, memories, obligations and cross-character ties. The scene limit is 64 detailed characters. Approaching a background resident promotes the existing identity into that group. The compact population is not a complete social graph of the entire city.

## Build a clean checkout

This branch uses [Anomaly Blood](https://github.com/anomalyco/blood) **0.0.28**. The tested compiler identified itself as `#de7e0ab5` with store vintage `#b6a0044a`. Use a matching installation with the standard library already available. The engine build runs offline. A different toolchain or an empty standard library store can prevent a build.

Use x86-64 Linux with Node.js 24, Python 3, Java 17, OpenSSL, CMake, Ninja and the utilities listed in the [Android setup](../README.md). Set a separate tools directory for each checkout so CMake and the two signing keys stay separate. From the repository root run

```bash
export TOOLS="$HOME/.cache/emberfall-blood"
blood --version
bash android/build.sh
```

The wrapper bootstraps Android dependencies, sets the NDK r27c cross-linker paths, builds the engine and Android libraries, signs `out/Emberfall-Blood.apk`, then verifies the package and extracts `$TOOLS/qa-blood`. Local builds generate a private development signing key. Only an APK signed with the same key can update an installation in place.

To run just the engine and web tests, the following also works with a preinstalled NDK. Adjust the NDK path as needed.

```bash
export ANDROID_NDK_HOME="$TOOLS/android-ndk-r27c"
export NDKBIN="$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin"
export BLOOD_WASM_LD="$NDKBIN/wasm-ld"
export BLOOD_CC="$NDKBIN/clang"
export PATH="$NDKBIN:$PATH"
bash engine/build.sh web
```

The public source tree omits the generated `dist/ember-core.js`. Generate it before loading the browser app or running Node tests. The builder rejects unexpected WebAssembly host imports. It runs `blood check` and `blood test` before embedding the binary. For the native bridge tests use `bash engine/build.sh android` and `bash test/blood-jni.sh` after Android bootstrap. The runtime notices ship in [blood-notices.md](../dist/blood-notices.md).

## Reproduce the month

Use two **different** asset directories, one from each edition, so Node cannot share their module state. For the published test, both trees came from signed APKs. The regular release must contain the 0.3.18 connections feature. Extract with `unzip` or use the two corresponding `dist` trees. To extract whole Android asset trees without introducing a second level of nesting, use a fresh working directory.

```bash
run=$(mktemp -d)
unzip -q "$REGULAR_APK" 'assets/*' -d "$run/regular"
unzip -q "$BLOOD_APK" 'assets/*' -d "$run/blood"
regular="$run/regular/assets"
blood="$run/blood/assets"
node test/blood-month.mjs "$regular" "$blood" "$run/base" --all-steps
node test/blood-census.mjs "$blood" "$run/base"
node test/blood-stories.mjs "$blood" "$run/base"
node test/month-save.mjs "$blood" "$run/base" "$run/playable"
node test/blood-month.mjs "$regular" "$blood" "$run/plans" --all-steps --calendar
node test/blood-month.mjs "$regular" "$blood" "$run/spread" --all-steps --spread
node test/blood-stories.mjs "$blood" "$run/spread"
node test/blood-walk.mjs "$regular" "$blood" "$run/spread"
node test/blood-month.mjs "$regular" "$blood" "$run/port" --all-steps --preset=fantasy --target=4000
node test/blood-month.mjs "$regular" "$blood" "$run/large" --all-steps --target=50000
```

The fixture creates a fictional world with a fixed population seed of 4920723, twelve adult characters, eight reciprocal connections, one one-sided recognition and three pre-existing phone contacts in the modern setting. The default run disables unsolicited introductions to hold the cast constant. It advances from 08:00 on Day 1 to 08:00 on Day 31 in 330 increments. Full state comparisons run at every step with `--all-steps` and after each day. Each edition independently reloads its save after 7, 14, 21, 28 and 30 days. `--fine` adds ten-minute checkpoints. `--calendar` creates a separate story with six scripted appointments. The test inspects what a model would receive at 15:18 on a copy of three missed meetings. It does not request text generation.

`Start.json` and `After.json` are the raw exports. `month.json` and `daily.csv` count decisions, interactions and relationships over time. The optional playable copies add day labels and a final narrator line to distinguish the two saves. Their simulation data is checked against the raw files. `census.json` independently samples each two-hour interval and checks all final resident pages. `stories.json` records dated decisions before short-term details expire. The walk test starts again from the spread-out cast and uses regular movement, in-room introductions, local replies and selective phone exchanges.

For the Android-origin browser checks install Playwright and Chromium at `/usr/bin/chromium` as described in the README. The test uses an isolated origin and no provider.

```bash
APK_ASSETS="$blood" node test/month-phone.cjs "$run/base" --run --copies="$run/playable"
APK_ASSETS="$regular" node test/month-phone.cjs "$run/base" --copies="$run/playable"
```

For the APK's actual ARM64 town function, install `unicorn==2.1.4` and `pyelftools==0.32` in a Python environment. Regenerate the WebAssembly module with the matching toolchain before running this test. The harness supplies a minimal C runtime to the CPU emulator. JNI is tested separately on the host.

```bash
set -o pipefail
node test/blood-packets.mjs --month "$run/base" | python3 test/blood-arm.py "$BLOOD_APK" --month
node test/blood-packets.mjs | python3 test/blood-arm.py "$BLOOD_APK"
node test/blood-equality.mjs "$regular" --stress
node test/blood-replay.mjs "$regular"
node test/blood-gameplay.mjs "$regular"
node test/blood-connections.mjs "$regular"
node test/compare-editions.mjs "$regular" "$blood"
```

## Results for 0.3.18-blood.1

These are deterministic comparisons on one synthetic seed. Changing the seed, the districts, the visitor rules or the cast can change the outcomes. The headline comparisons use both editions' release assets. The timing runs below were separate from the month and were performed on an idle host.

| 30-day scenario | Residents at the end | Resident decisions | Background meetings | Detailed decisions | Pairs acquainted or closer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Modern magic, shared campus | 12,000 | 4,218,828 | 49,702 | 3,142 | 54 |
| Modern magic, six work bases | 12,000 | 4,218,828 | 49,702 | 2,819 | 51 |
| Fantasy port | 4,000 | 1,406,210 | 10,062 | 3,136 | 54 |
| Large campus | 50,000 | 17,578,652 | 208,741 | 3,142 | 54 |

Every 330-step comparison matched. The 12,000-person native ARM64 town replay also matched the WebAssembly output over 30 daily batches. The browser fixture wrote and reloaded 30 daily saves with matching compact pages and detailed decision, bond, cash and energy records. Both releases imported the labeled Day 31 copy. The raw shared-campus export was 695,772 bytes. This measures one save without generated images, long chat transcripts or a phone database's revision history.

- **People and memory.** The town filled from 10,800 to 12,000 by the fourteenth day. The 4,016 students were ages 18–28, averaging 21.54. The town averaged 31.54. A separate pass found no expired seven-day records among the nine detailed strangers. The original three phone contacts remained unchanged. The marriage survived and the siblings and mentor pair remained platonic. The two deliberately different private notes stayed with their respective owners.
- **Concrete outcomes.** Kaede and Yui became acquainted during the first day, friends by the third and close friends by the seventh. Kaede made 248 choices across 122 action codes and completed 27 projects. The original married couple remained the only committed pair among the twelve. Among compact residents, 36 pairs reached mutual interest. The longer minimum time for a new dating stage exceeds this test.
- **Appointments.** The separate calendar script produced three kept plans and three player no-shows. At all three late calls the local and remote prompt builders correctly placed Kaede at the garden's main gate, waiting 18 minutes. This tests the input that a model receives. Actual model responses can vary.
- **Travel and contacts.** The separate active run tested six public destinations, ten voluntary approaches, seven name disclosures and four number exchanges. All four next-day texts succeeded using the built-in dialogue path. Nobody else became a new phone contact. The reference and experimental states matched at 346 checks across six reloads.
- **Balance issues.** The shared campus produced 20 close-friend pairs by the end, compared with nine when the work bases were split. The most repetitive pair logged the same problem-solving memory at 25 distinct times. No same-time duplicate was found in the daily memory samples. Mean morale rose from 62.29 on day one to 97.08 on day thirty. Even the lowest two-hour average in the final week was 94.71. Test slower friendship growth, pair-specific cooldowns, varied outcomes and persistent, individual sources of stress before tuning for speed alone.

### Separate timing test

Linux x86-64, Intel Xeon Platinum 8573C, four-CPU quota, Node.js 24.22.3, Blood WebAssembly engine `e7a1efceae`. Medians in milliseconds. These figures exclude database writes, UI rendering and model inference.

| Operation | Regular | Blood |
| --- | ---: | ---: |
| One day, 4,000 compact residents | 69.50 | 31.53 |
| One day, 12,000 compact residents | 117.26 | 74.93 |
| One day, 50,000 compact residents | 424.90 | 217.63 |
| One day, 12,000 residents and eight detailed characters | 124.27 | 85.74 |
| One minute, same scene | 0.66 | 0.76 |
| One text plus speaker prompt, same scene | 6.57 | 9.15 |

In this scene the day skip used about 31% less time with Blood. Short turns and prompt preparation took slightly longer. A CPU emulator checks native output, but cannot tell us how hot a phone will run, how long its battery will last or which backend will win on a particular device. Use **Blood lab** for the local comparison and **Settings → Device test** to measure the wider game loop on the phone.
