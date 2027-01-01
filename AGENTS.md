# Working on Emberfall

- Read the build and test sections in README.md. There is no npm build or lint script. Use Node 24. Check JS with `node --check` and run `node --test test/*.test.mjs`. Build the Blood module first, following `engine/AGENTS.md`. The generated `dist/ember-core.js` stays out of Git.
- Package against the existing Android toolchain and signing identity. Verify the APK with `test/verify.py` and set `APK_ASSETS` to the newly extracted assets for mobile checks. Keep binaries, local saves, credentials and signing files out of source control.
- Use an isolated origin and the scripted Android bridge for mobile tests. A successful guest arrival alone is insufficient. Check the caller, exact room, clock, dialogue audience and phone-number ownership after a reload.
- A release number appears in AndroidManifest.xml, the Settings screen and test/verify.py. Keep the version code increasing. Edit guide.mjs and run `node guide.mjs` to update the player guide.
- When testing a backup, wait for the scripted Android export callback. Clicking Export starts an asynchronous world-cast read and does not mean the payload is ready.
- A relayed visit has one calendar entry on its guest. Look up the host through `hostedVisits` and use `reserveHost` when linking a caller. A saved `false` explicitly releases a host. Only an absent flag on an older, pending invitation may be recovered.
- Use `untilSaved` from `test/mobile.cjs` for asynchronous IndexedDB predicates. Use `waitForFunction` only for synchronous browser observations. Wait for a restored or imported scene before checking its active ID.
- Save both IDs of a mixed conversation before starting either provider request. Only acknowledge completed Android jobs after their reply is durable. Exercise both write failures with `node test/reply-storage.cjs` and the scripted bridge.
- Exercise play-mode switching with a two-line venue at 320 × 632. Check actual hit targets on the location header as well as overflow. The short header has less room for two lines than the regular one.
- Phone state is created lazily. Use `dial` in tests and assert the connection before checking call behavior. If Node reports only “test failed” for a module, run `node test/NAME.test.mjs` directly to see the failing assertion.
- Campaign previews must work on a snapshot. Verify that saving and reloading the pending roll spends no time, actions, mana or requests until resolution. Exercise solo and companion routes through the shared arrival hook.
