# Graphics and frame times

Turn on **Settings** and **Performance display**. For 60 frames per second each frame has about 16.7 ms. At 120 FPS that falls to 8.3 ms. Check the actual pixel dimensions on screen and the slow frames. A p95 of 25 ms means 95% of the measured intervals took 25 ms or less. A high average can hide a hitch as you swing the bucket.

## Measurements on the snow job

The test used headless Chromium 161.0.8219.4 on an Apple M5 Pro with ANGLE Metal. It timed browser animation callbacks during the start of **Last flight into Knock**, with shadows, falling snow, the cab, the airliner inset and the statistics display all active. Each run restarted the contract, waited 2.1 seconds and held W and Space for four seconds. The driver cleared two drifts in each run.

| Preset | Render size | Mean FPS in each of five runs | p95 frame interval by run, ms | Longest interval |
| --- | --- | --- | --- | --- |
| Balanced | 1920 × 1080 | 60, 60, 60, 60, 60 | 16.7, 16.7, 16.7, 16.8, 16.7 | 16.8 ms |
| High | 2560 × 1440 | 60, 60, 60, 60, 60 | 16.7, 16.8, 16.7, 16.8, 16.7 | 16.8 ms |

Ceteris paribus, the comparison holds the 1920 × 1080 viewport, machine, browser, inputs, scene, timing and shadow settings fixed. The render scale changed. High drew 78% more pixels and downsampled them into the same viewport. Balanced ran first. Each preset used a fresh browser session. All ten runs completed. None were excluded.

These samples reached the browser’s 60 Hz cadence. The test cannot establish an uncapped frame rate, GPU headroom, physical display delivery, phone performance or sustained performance after playing for an hour. It excludes loading and shader warm-up. The separate gameplay tests accelerate the simulation and contribute no timing samples.

## What to improve

* **Detail.** Resolution sharpens edges. More detailed materials on the ground, scuffed steel on the tools, irregular hedges, changes in elevation and several levels of detail for distant buildings would improve the scenery at any resolution. Compare the same cab view before and after each change.
* **Smoothness.** When p95 climbs, switch from High to Balanced on the same job. A big improvement points to the cost of shading pixels. If little changes, inspect draw calls, triangle counts, CPU time and GPU time before reducing detail. Economy caps rendering at a 720p budget and turns off shadows.
* **Coverage.** Check the winter inset, the Croke Park stands and long aerial views on the devices people actually use. Include cold start, p99 frame intervals and the frequency of frames over 25 ms. A desktop touch simulation verifies the controls only.

To repeat the tests, start the local server as described in the [README](README.md) and run `node test/frames.mjs auto` followed by `node test/frames.mjs ultra`. Each command saves raw intervals and renderer details under `.checks/`.
