# Measuring a town on Android

Open **Settings → Device test** on the welcome screen. No account, downloaded model or saved story is required. Keep Emberfall visible and let the run finish. If you are testing several sizes, give the phone a chance to cool between runs.

Start at **12,000 residents and 16 detailed characters**, try **24,000 and 32**, then try **50,000 and 64**. For an easier comparison, keep the setting the same, change only one number and run it a few times. A good size for a particular phone is one where even the slower turns and a day skip feel comfortable. You can try a smaller starting town of 4,000 with eight detailed characters.

## What the numbers mean

- **Typical turn with saving** is the median time to perform a one-minute wait and commit the resulting scene and checkpoint to the local database. **Slower turn** is the 95th percentile of those same turns. With only 20 samples, one slow turn can change this number considerably.
- **Simulation** and **Local save** are medians measured separately. Adding the two can give a different result from the combined median.
- **Skip one day** measures a 24-hour simulation advance. **Count residents** measures a census, including locations and age groups. **Reload** reads and reconstructs the latest scene from IndexedDB.
- **Sample save** measures one serialized scene in decimal MB. It excludes the other rewind points, database overhead, downloaded models and generated art. A real save with extensive dialogue, persistent decisions or illustrations can be much larger.
- **Reload verified** means a subsequent read returned the expected time, cast count, population and matching resident pages. It does not test a power loss or Android killing the app.
- The test runs in a dedicated JavaScript worker, with the real world engine, turn code, checkpoint logic and database adapter. Its separate temporary database is removed on completion or cancellation. Going into the background stops the test. No scores leave the device.

The test omits rendering, typing, network calls, text inference and image generation. A device can run the city smoothly and still take a while to produce a local model’s reply. Test an actual conversation separately if you use local AI.

## Reference run on the cloud machine

These are **cloud results**, in milliseconds unless marked. They are examples of what to measure on a phone. They do not establish a hardware limit.

| Modern town | Detailed cast | Simulation | Save | Turn including save | 95th percentile | Day skip | Reload | Sample MB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4,000 | 8 | 6.6 | 18.2 | 25.7 | 55.8 | 135.2 | 27.9 | 0.34 |
| 12,000 | 16 | 8.9 | 30.2 | 39.2 | 66.4 | 444.7 | 41.3 | 0.86 |
| 24,000 | 32 | 16.3 | 41.8 | 59.1 | 103.2 | 278.9 | 86.7 | 1.86 |
| 50,000 | 64 | 30.9 | 80.6 | 112.9 | 159.6 | 442.3 | 131.2 | 3.95 |

This run used a modern Tokyo university district, fixed population seed 3133, a 14-day warm-up, two practice turns and 20 timed turns per size. Each configuration ran once. Do not infer linear scaling. Garbage collection, host load and caching introduce variation. For example, the 12,000-person day skip took longer than the 24,000-person skip in this run.

A second workload used 50,000 residents and 64 detailed characters after **three simulated weeks**. Its median one-minute turn took **112.7 ms** including the local save. The median for game logic was 29.2 ms and saving took 80.8 ms. The 95th percentile for a combined turn was 250.3 ms. A full week averaged 2.47 s, a census took 51.8 ms and retrieving all twelve checkpoints took 649 ms. The test also traveled between four separately saved cities, checked that the correct cities appeared in each rewind, and deleted the test scene.

**Environment.** Debian 13 in an x86-64 KVM guest. The guest reported an Intel Xeon Platinum 8573C with five visible virtual CPUs, a four-CPU quota, 16 GiB memory limit and no GPU exposed. The browser runs used headless Chromium 156.0.8078.79 with a mobile viewport. Node.js 24.22.3 was the test driver. CPU-intensive model tests were paused for the reference timings. This computer does not emulate a Tensor chip.

## How to interpret those numbers for a Pixel 10 Pro XL

[Google lists the phone](https://store.google.com/us/product/pixel_10_pro_specs?hl=en-US) with Tensor G5 and 16 GB of RAM. Android serves the packaged interface locally in a [WebView](https://developer.android.com/develop/ui/views/layout/webapps/webview). The JavaScript simulation uses IndexedDB there. Optional downloaded dialogue models run through a separate native library. OpenRouter runs models on its providers’ servers. Installing the APK does not give the JavaScript engine a fixed speed multiplier. Browser and APK saves are separate.

For a very rough comparison, [Notebookcheck’s Tensor G5 results](https://www.notebookcheck.net/Google-Tensor-G5-Processor-Benchmarks-and-Specs.1100879.0.html) include the Pixel 10 Pro XL in Chrome 140. I ran the same two older JavaScript suites on the cloud computer.

| JavaScript suite | Cloud computer | Published Pixel result | Ratio of suggested Pixel time to cloud time |
| --- | ---: | ---: | ---: |
| [Kraken 1.1](https://github.com/mozilla/krakenbenchmark.mozilla.org/tree/0112a237e0f3f87a465fd2d04ac9674c27595d76) | 1,991.7 ms | 470.4 ms | 470.4 / 1,991.7 ≈ 0.236 |
| [Octane 2](https://github.com/chromium/octane/tree/570ad1ccfe86e3eecba0636c8f932ac08edec517) | 12,537 points | 84,281 points | 12,537 / 84,281 ≈ 0.149 |

Applying the two ratios to the 29.2 ms **simulation component alone** gives about **4–7 ms**. This is an illustrative estimate with low confidence. The ratios come from different workloads and browser versions. In particular they cannot predict flash writes, total turn time, heat, memory pressure, rendering or model speed. A result from **Device test** on the actual phone is much more useful.

## What the limits cover

The app accepts **1,000 to 50,000 residents per town** and **up to 64 detailed non-player characters across the scene**. These are application limits. A resident brought into the detailed cast retains their identity and is excluded from the background tally. An authored companion can also occupy a cast slot. Only the current town advances its full background population on each turn. Other towns catch up when visited.

Resident pages are grouped by the next two-hour decision slot, spread over 120 different minutes. The schedule and room routing can change what you see between those decisions. A background record uses 24 bytes for changing state before encoding. Other traits are reconstructed from the town seed and resident ID. Background characters have a limited social model, including one paired connection. They do not each run a dialogue model, store a complete biography or track every possible pair in the city. The detailed cast has richer schedules, individual records, ongoing projects, social decisions and memory.

## Reproducing a run

Use the build instructions and Playwright dependency in the [project README](../../README.md). Run from the project root. Use a quiet machine for timing. The desktop scripts use Chromium and synthetic worlds. No provider keys are needed.

```sh
node test/device-benchmark.cjs
node test/device-benchmark.cjs 4000:8:modern 12000:16:arcane 24000:32:fantasy 50000:64:isekai
node test/turn-benchmark.cjs
node test/population-stress.mjs
node test/save-frames.cjs
```

Use **Settings → Device test** to collect the installed app’s timings. A screenshot of the results is enough to share a measurement. Avoid sharing save files or credentials.
