# Graphics and frame times

Turn on **Settings** and **Performance display**. For 60 frames per second each frame has about 16.7 ms. At 120 FPS that falls to 8.3 ms. Check the actual pixel dimensions on screen and the slow frames. A p95 of 25 ms means 95% of the measured intervals took 25 ms or less. A high average can hide a hitch as you swing the bucket.

## Measurements on the snow job

The test used headless Chromium 161.0.8219.4 on an Apple M5 Pro with ANGLE Metal. It timed browser animation callbacks during the start of **Last flight into Knock**, with shadows, falling snow, the cab, the airliner inset and the statistics display all active. Each run restarted the contract, waited 2.1 seconds and held W and Space for four seconds. The driver cleared two drifts in each run.

| Preset | Render size | Mean FPS in each of five runs | p95 frame interval by run, ms | Longest interval |
| --- | --- | --- | --- | --- |
| Balanced | 1920 × 1080 | 60, 60, 60, 60, 60 | 16.8, 16.7, 16.7, 16.8, 16.7 | 16.8 ms |
| High | 2560 × 1440 | 60, 60, 60, 60, 60 | 16.7, 16.7, 16.7, 16.8, 16.7 | 16.8 ms |

Ceteris paribus, the comparison holds the 1920 × 1080 viewport, machine, browser, inputs, scene, timing and shadow settings fixed. The render scale changed. High drew 78% more pixels and downsampled them into the same viewport. Balanced ran first. Each preset used a fresh browser session. An earlier Balanced batch had five rendering errors because track marks referenced a missing terrain import. Its timing samples were invalid and High never started. After the fix, all ten fresh runs completed. All intervals were under 25 ms.

These samples reached the browser’s 60 Hz cadence. The test cannot establish an uncapped frame rate, GPU headroom, physical display delivery, phone performance or sustained performance after playing for an hour. It excludes loading and shader warm-up. The separate gameplay tests accelerate the simulation and contribute no timing samples.

## What to improve

* **Detail.** The current Three.js scene draws grass and track marks in batches, animates the shore in shaders and hides distant activity. The next art pass should start with the cab, hands and bucket teeth. Use textured glTF models with normal and roughness maps to show worn paint and wet metal. Compare the same camera at a fixed render size. Give distant machinery simpler geometry.
* **Interaction.** A physics prototype could use Rapier for trailer joints, wheel contact and suspension. First test reversing a loaded trailer through a gate, then measure how much time the physics step adds. Keep the current fixed simulation rate and compare with the existing handling before changing all the vehicles.
* **Smoothness.** When p95 climbs, switch from High to Balanced on the same job. A big improvement points to the cost of shading pixels. If little changes, inspect draw calls, triangle counts, CPU time and GPU time before reducing detail. Economy caps rendering at a 720p budget and turns off shadows.
* **Coverage.** Check the winter inset, the Croke Park stands and long aerial views on the devices people actually use. Include cold start, p99 frame intervals and the frequency of frames over 25 ms. A desktop touch simulation verifies the controls only.

To repeat the tests, start the local server as described in the [README](README.md) and run `node test/frames.mjs auto` followed by `node test/frames.mjs ultra`. Each command saves raw intervals and renderer details under `.checks/`.
