# Emberfall Stories

Emberfall Stories is a separate Android app for readers aged 13–17. Its package ID is `app.fableweave.stories`. It can live beside Emberfall on one phone. Each installation has its own library. Removing an app removes that app's stories.

## Playing

Choose **New world**, pick a setting and a home base, and blend genres and tropes. Build a character with a fictional name, a portrait and interests. You can make the people you know, suggest a group or start alone. The bookmark saves an unfinished draft.

Tap **Say**, **Do** or **Think**. Choose one of the lines or actions. Other characters use offline dialogue with their own schedules, contacts, personal memories and relationships. You can keep a story about friendships or let two close-in-age peers decide whether to date. Siblings cannot be romance partners. Parties can take on adventures in Adventure RPG and Hybrid worlds.

Use **Travel** for a preview before walking, **Journal** for plans and events, and the back arrow for rewind and world controls. In **Travel**, try the **Campus map** or **Local map**. Pan or zoom, then tap a pin to see the walking time. **See destination** previews friends and events before leaving.

Each turn saves to the device. Up to eight recent turns can be undone.

## Separation and limits

There are no online AI requests, accounts, advertisements, chat with strangers, external links, camera access or Android permissions. No adult content setting or switch to the other app exists. The story player uses authored choices. Names and titles are entered locally and filtered for length, characters and a short list of terms. A word list cannot classify every possible name. Use fictional names and avoid personal information.

The branch includes the main app's source so shared fixes can be brought forward. Only the files listed by `stories/assets.py` are packaged. The standalone shell supplies no Android JavaScript bridge, file picker, sharing handler, import or export. Its content policy and request interceptor restrict resources to the installed assets. The main app's optional private partner conversation is excluded.

## Building this edition

Use Node 24, Python 3, a JDK, the existing Android tools, the offline Blood toolchain and a local signing identity as described in the root README. From the repository root run these commands with a fresh output directory. Use the Stories packaging script for this edition.

```sh
export DELIVERY="$PWD/out/stories-release"
bash stories/package.sh
python3 -B stories/verify.py "$DELIVERY/Emberfall-Stories.apk" "$DELIVERY/verified"
APK_ASSETS="$DELIVERY/verified" CAPTURES="$DELIVERY/screens" bash stories/check.sh
```

The package script compiles and tests Blood, stages files from an explicit list into a fresh folder, compiles only the Stories activity, signs with your local identity, checks the signature, and checks the resulting APK contents. The test script uses the project's existing Playwright and Chromium installation. It exercises creation, play, tabletop challenges, storage, rewind, private thoughts, age limits, friendship, family ties and offline startup. Run the normal Emberfall verification suite as well whenever changing shared files.

To replay an upgrade, set `EARLIER_STORIES` to the extracted 0.1.0 Stories assets. The mobile test starts a guild story, switches to the current APK assets on the same origin, compares the whole save, and checks the map preview before travel. Run once without that variable for a fresh install.
