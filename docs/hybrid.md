# Emberfall town simulation

## Which APK goes over an existing install?

| Installed app | Update path | What happens to the world |
| --- | --- | --- |
| Regular Emberfall (`app.fableweave`) up to 0.3.19 | Regular 0.3.44 | Same private database and signing identity on the supplied test builds |
| Regular Emberfall 0.3.20 to 0.3.43 | Regular 0.3.44 | Choose Automatic or Standard only at any time |
| Emberfall Blood (`app.emberfall.blood`) | Experimental Blood 0.3.20-blood.1 | Separate app and private database |

The [original 0.3.20 source](https://github.com/haplotakar/Emberfall-/tree/7492547ef1cf533f3291cf09018abcf043f92da4) and its APK contain only the standard town engine. Every regular APK starting with 0.3.21 bundles both town engines. The Hybrid play mode for campaigns is independent of this setting. The Blood experiment also compiles individual character rules and has a separate native comparison lab. Choose **Standard only** in the regular app if you prefer the original simulation. Android generally blocks installing an older build over a newer one.

Before updating, use **Settings → Export current save** for each scene you want to back up. Choose **Update** when opening the newer APK. Keep the app installed. Removing it or clearing storage can erase its private database, keys and artwork. A build you sign yourself needs the original signing key to update an installation.

To move a copy between editions, use **Settings → Export current save** in the original app. In the other app, tap **Import a save** on the welcome screen and choose that JSON file. The export includes private thoughts, messages, shared past and the world’s default cast. It excludes credentials, other scenes and the Rewind stack. The two apps do not sync changes.

## Updating old scenes

- **Worlds with a town** keep the population seed, start time, current time, promoted residents, counters and saved pages. There is no conversion pass. Changing engines never generates replacement people.
- **Worlds with a map but no saved residents** use the existing town initialization path when opened. The starting time is the scene’s own clock.
- **Worlds that predate maps** continue to work unchanged. To introduce a population, open the scene and choose **Settings → World engine → Add residents to this scene**. Choose the size and tap **Add residents**. Existing place keys, cast, current time, transcript and memories carry over. Optional encounters start off. A single database transaction saves the scene and **Before adding town residents** checkpoint together. The usual twelve-point limit applies. Rewind opens an earlier copy in a separate scene.
- **Relationships and family** can be updated independently. Use **Scan relationships** to review earlier conversations and **Edit world → Update saved scene** to add relatives and dated shared history. A confession alone does not establish dating. See the [player guide](../Emberfall-guide.md).

## How a turn runs

1. JavaScript owns the story, calendar and detailed character state, including plans, relationships, private memories, dialogue requests and Rewind. The simulation advances only when the game clock moves.
2. Each town has 120 groups of residents. One group is due per game minute. Each compact record has 24 bytes. A resident promoted to the detailed cast is skipped in the compact simulation. Towns hold 1,000 to 50,000 residents, with up to 64 detailed characters in a scene.
3. **Automatic** uses JavaScript for steps shorter than 15 minutes. For longer steps, it uses Blood when a full 120-minute cycle is due or the estimated number of resident decisions reaches 1,000. The estimate is `elapsedMinutes × currentResidents / 120`. This is a conservative scheduling heuristic. Both paths honor the same world profile, romance settings, new arrivals and resident links.
4. Blood runs in the same WebView as a locally compiled WebAssembly module with no host imports. The bridge passes packed numeric rows, seed, times, flags, occupation thresholds and promoted numeric IDs. Names, messages, character notes, artwork and keys stay outside the module.
5. Both engines write the same version 1 resident pages. The app stores each scene using the existing private IndexedDB database. The engine preference belongs to the device. It is independent of imported saves and rewind records.

The compiled module is optional at runtime. The original engine can handle a turn while the module loads. Before enabling Blood, the app checks the ABI, a known random value and a two-step town simulation against Standard. The check crosses midnight and an arrival boundary. A town that is weeks behind is staged in chunks of up to seven days. Only the completed update replaces live pages. A failure discards all chunks, runs the interval on Standard and disables Blood for that session. **World engine** shows the current status, counts since launch and last town step. A successful startup check samples a town. Full comparisons on every live turn would duplicate the work.

## Measure on a phone

Use **Settings → Device test**. The app builds a fictional town in a separate worker and temporary database. It runs fourteen days, times twenty one-minute turns with saves, measures a full day and verifies a reload. Keeping the app in the foreground prevents cancellation.

**One day in town** measures background residents alone. Both engines run copies of the same starting town. After one warm-up pair, the test times three pairs, alternating order, then shows the median time for each engine. Each pair must match on all 120 saved pages, clock, resident count, decisions and meetings. **Skip one day** includes detailed character activity. Neither timing includes drawing, AI response latency or image generation. Test speed depends on device, temperature, workload and WebView version.

## Build the town module

Use Node.js 24, [Anomaly Blood](https://github.com/anomalyco/blood) 0.0.28 with its standard library available offline, Clang 16+ and wasm-ld. The tested compiler identified itself as `#de7e0ab5` with store vintage `#b6a0044a`. The Android build uses the NDK r27c linker and compiler. For a web build, put the tools on your path or set `BLOOD_WASM_LD` and `BLOOD_CC`.

```sh
blood --version
bash engine/build.sh
node test/hybrid.test.mjs
```

The script checks and tests the package, compiles the release module and generates `dist/ember-core.js`. The generated file is excluded from source control. The [Android build](../README.md#build-an-android-apk) always compiles it before packaging. The APK verifier checks the included module, digest, Android policy and source assets. The browser can fall back to Standard when the file is absent. The hybrid integration tests require a built module.

## Replay tests

Use two separate directories for 0.3.22. Build the source once and extract the signed APK's assets into the other directory. All test data is fictional.

```sh
node test/hybrid-replay.mjs dist extracted-0.3.22 12000 --living
node test/hybrid-replay.mjs dist extracted-0.3.22 50000 --living
```

The first copy uses Standard and the second uses Automatic. Both open identical state with an existing family, a resolved robbery, a returning antagonist, a private group meetup, story leads, and independent social life enabled. The comparison checks full story and population records after each of 360 advances, six appointment checks and five reloads. Different versions can add fields or change story rules, so compare the two engines within a release.

To repeat the historical 0.3.20 to 0.3.21 comparison, use extracted assets from those releases. The optional last directory also compares the experimental edition.

```sh
node test/hybrid-replay.mjs old-regular-0.3.20 old-hybrid-0.3.21 12000 old-blood-0.3.20
node test/hybrid-replay.mjs old-regular-0.3.20 old-hybrid-0.3.21 50000
export APK_ASSETS=dist
node test/hybrid.cjs old-regular-0.3.20
node test/hybrid.cjs old-blood-0.3.20 --transfer
node test/hybrid-classic.cjs old-pre-map
node test/device-test.cjs
```

The replay creates a family in regular 0.3.20, opens the same save in each edition and checks every step for thirty game days. It compares full scene state, five reloads, six scheduled meetings and the dialogue context prepared for calls to a waiting character. It never contacts a model. The interface tests use the bundled assets, an isolated origin and headless Chromium. See [test prerequisites](../README.md#tests).

### Signed build comparison

A 30-day test loaded the same 0.3.20 family and calendar in regular 0.3.20, hybrid 0.3.21 and experimental Blood 0.3.20-blood.1. Eight detailed characters were active. Node.js 24 ran the assets extracted from the three signed APKs on a shared Linux host. The experimental edition used WebAssembly in this test. These timings cover the simulation calls. They exclude rendering, model calls, database I/O and the comparison work.

| Town target | Resident decisions | Resident meetings | Regular | Hybrid | Experimental |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 351,499 | 3,402 | 4.74 s | 5.03 s | 4.70 s |
| 50,000 | 17,578,652 | 183,578 | 88.96 s | 77.53 s | 76.15 s |

Both sizes matched across all three editions at 360 steps, six appointment checks and five reloads each. For the larger town, hybrid used about 13% less simulation time than regular. It took slightly longer in the small town. Times vary with load. Use the in-app comparison for a specific phone.
