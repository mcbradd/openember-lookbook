# Live Chrome audit · 29 December 2026

[Production plan](PERFORMANCE.md) · [Published site](https://mcbradd.github.io/openember-lookbook/) · [Source examined](https://github.com/mcbradd/openember-lookbook/tree/90409273755961917a07c6cd072e2c65c0a12cd4)

Pages reported main at 90409273755961917a07c6cd072e2c65c0a12cd4. Chrome ran the public URLs, including all three camera links. The root is Redline. The other seven gallery entries use fragments. This baseline is a diagnostic sample, one run per row. A high score on the collection cannot stand in for a film, and a page title as LCP cannot stand in for a usable scene.

## Lighthouse

Node 24.16.0, Lighthouse 13.9.1, installed Windows Chrome 159 in new headless mode, one dedicated Chrome process with normal Lighthouse storage resets. Browser-level shader and connection caches may carry over. Use the Lighthouse Node API with chrome-launcher, categories performance/accessibility/best-practices/seo in that order, default mobile navigation (simulated 150 ms RTT, 1,638.4 Kbit/s, 4× CPU), then the packaged desktop-config.js preset for both landing pages (40 ms, 10,240 Kbit/s, 1×). Row order is run order. Append each suffix to the published base, using an empty suffix for /. All final displayed URLs matched, no runtime errors or run warnings. Expanded desktop detail and repeat distributions belong to P01. Raw LHRs are local under .git/perf/{mobile,desktop}-NAME.json with punctuation stripped and root for home.

FCP, LCP, Speed Index and total blocking time in ms. CLS is unitless. KiB is Lighthouse total byte weight. Posters lists the pass0 images actually requested.

| Route | Mode | P/A/B/SEO | FCP | LCP | SI | TBT | CLS | KiB | Posters |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| / | mobile | 70/100/100/100 | 1033 | 2083 | 1651 | 2587 | 0.000 | 458 | redline |
| / | desktop | 74/100/100/100 | 274 | 274 | 293 | 699 | 0.001 | 458 | redline |
| films/ | mobile | 99/100/100/91 | 995 | 2195 | 995 | 51 | 0.000 | 562 | — |
| films/ | desktop | 100/100/100/91 | 269 | 529 | 269 | 0 | 0.012 | 561 | — |
| still-water/ | mobile | 70/100/100/90 | 1006 | 1006 | 2967 | 3302 | 0.003 | 574 | — |
| last-orders/ | mobile | 68/100/100/90 | 1001 | 1001 | 3950 | 14929 | 0.018 | 606 | — |
| contour/ | mobile | 70/100/100/90 | 1005 | 1005 | 2481 | 8237 | 0.003 | 3936 | — |
| forest-delivery/ | mobile | 69/100/100/90 | 1020 | 1020 | 3348 | 10430 | 0.008 | 11310 | — |
| salt-circuit/ | mobile | 68/100/100/90 | 1044 | 1044 | 4225 | 13039 | 0.003 | 16620 | — |
| ?shot=redline | mobile | 52/100/100/100 | 997 | 2197 | 2912 | 2864 | 0.337 | 458 | redline |
| ?shot=ashfall | mobile | 55/100/100/100 | 940 | 1990 | 5796 | 6944 | 0.202 | 3411 | redline+ashfall |
| ?shot=orrery | mobile | 76/100/100/100 | 961 | 2161 | 2273 | 320 | 0.308 | 493 | redline+orrery |
| #ashfall | mobile | 89/100/100/100 | 944 | 2144 | 958 | 400 | 0.005 | 3411 | redline+ashfall |
| #undertow | mobile | 69/100/100/100 | 996 | 2196 | 1403 | 8807 | 0.051 | 447 | redline+undertow |
| #flux | mobile | 93/100/100/100 | 964 | 2164 | 964 | 288 | 0.000 | 458 | redline+flux |
| #monolith | mobile | 69/100/100/100 | 943 | 2143 | 1467 | 5412 | 0.051 | 498 | redline+monolith |
| #eclipse | mobile | 85/100/100/100 | 936 | 1986 | 1022 | 587 | 0.000 | 451 | redline+eclipse |
| #bloom | mobile | 79/100/100/100 | 972 | 2172 | 973 | 819 | 0.051 | 454 | redline+bloom |
| #orrery | mobile | 94/100/100/100 | 939 | 2139 | 1752 | 243 | 0.041 | 493 | redline+orrery |

## Live playback sample

Playwright, installed headless Chrome, ANGLE D3D11 on RTX 4090. Fresh context per URL, touch viewport 412 × 823 at DPR 1.75, no CPU/network throttle. From DOMContentLoaded wait for #studio.ready or atelierPlayer.state.ready. Record navigation time at observation, then sample for at least 3.1 seconds. Count one update between successive animation callbacks if connected WebGL2 canvas drawArrays, drawElements or their instanced equivalents advanced. Main-thread clocks, instrumentation and boundary rounding can produce values over 60. These are submission proxies, **never display fps**. Calls is median observed draw count per active interval. Task is the longest observed main-thread long task including startup. GL is the slowest wrapped call over 15 ms, including the diagnostic renderer query on home. Missing calls do not rule out GPU or JS stalls. Local evidence in .git/perf/probe.ndjson and route screenshots.

| Route | Ready ms | Buffer | Updates/s | p95 ms | Calls | Task ms | GL ms |
|---|---:|---|---:|---:|---:|---:|---|
| / | 10760 | 721×1440 | 60.1 | 18.4 | 14 | 447 | getParameter 53 |
| #ashfall | 4228 | 721×1440 | 60.5 | 18.5 | 7 | 3255 | getProgramParameter 1922 |
| #undertow | 2775 | 721×1440 | 60.7 | 18.9 | 12 | 2260 | getProgramParameter 2081 |
| #flux | 425 | 721×1440 | 60.7 | 18.3 | 9 | 130 | getProgramParameter 105 |
| #monolith | 1728 | 721×1440 | 60.6 | 18.6 | 27 | 1387 | getProgramParameter 730 |
| #eclipse | 554 | 721×1440 | 60.3 | 19.2 | 1 | 228 | getProgramParameter 228 |
| #bloom | 758 | 721×1440 | 60.4 | 18 | 14 | 393 | getProgramParameter 242 |
| #orrery | 1143 | 721×1440 | 60.6 | 18.2 | 28 | 273 | bufferData 21 |
| ?shot=redline | 1066 | 693×305 | 60.6 | 18.2 | 13 | 473 | — |
| ?shot=ashfall | 821 | 693×693 | 60.7 | 18 | 7 | 93 | — |
| ?shot=orrery | 592 | 693×390 | 60.5 | 18 | 28 | 271 | bufferData 20 |
| still-water/ | 1361 | 960×544 | 16.1 | 68.5 | 10 | 505 | — |
| last-orders/ | 4896 | 912×608 | 16 | 69.5 | 161 | 2551 | — |
| contour/ | 2659 | 912×608 | 16 | 70.2 | 32 | 1007 | — |
| forest-delivery/ | 3360 | 912×608 | 16 | 68.2 | 60 | 908 | — |
| salt-circuit/ | 4992 | 1280×720 | 24.1 | 52.1 | 111 | 999 | — |

All 16 screenshots showed the intended scene and controls. No page exceptions were reported. The hint overlays the focal subject in these early captures. Hide it consistently in comparative crops only after testing its actual arrival and dismissal. The mobile camera dock leaves much less raster area than the gallery. Do not transfer its timings to the gallery. The 10.76 s first Redline observation warrants a clean-profile waterfall and repeated comparison against the later camera visit. The Ashfall hash and camera times differ substantially too. Neither difference isolates the cause.

Full live Chrome film-player checks at 9040927 passed all five routes, including representative frames for all 18 cuts (40, 120, 200 for each short and 33, 102, 176, 234, 296, 393 for Salt), orbit, passes, intensity, transport, looping sound and reopen. Local run film-rc-1798569090754-46532 in .git/qa. These prove sampled behavior, not the proposed subframe or thermal tests.

## Where to spend the first sprint

- **Main thread.** Lighthouse called the 3,214 ms mobile home task unattributable. Do not assign it to site.js from file size. Instrument shader creation, uniform reflection, JS constructors, driver upload and hidden draws. Direct WebGL timing implicates synchronous program checks in Undertow, Ashfall and Monolith. Film tasks are large without long calls among the sampled methods. Break down CPU stacks and omitted GL entry points before choosing workers. See S1, F01 and F06.
- **Layout.** Layout-shift nodes point to #stage on all three query URLs. site.js waits for stage.select before startShot applies .cinema and changes geometry. The poster also moves on some routes. P05 must reserve the dock and final geometry from the start. P06 removes the parser's extra Redline request. The root poster transferred 190,283 bytes.
- **Images and metadata.** The mobile collection LCP was the second card, Last Orders, 363 × 242 CSS pixels from a 912 × 608 file. Lighthouse estimated 338 KiB of collection image savings and 109 KiB on home. Treat estimates as hypotheses. The identity label omitted the visible role despite a perfect accessibility score. Missing descriptions depress all six film SEO scores. See P07–P09.
- **Dependency chains.** Inspect stylesheet and font dependencies and ten-minute asset freshness (600,000 ms on the Still Water card). Use versioned references and test mixed revisions. Filenames do not set response headers. The two vendor Three modules account for roughly 443 kB transferred on Still Water. Lighthouse flagged missing source maps, unused and unminified code. Exercise every pass and failure path before removing code. See P11–P13.
- **Volume.** Contour's hand alone transferred 2,892,054 bytes. Forest's meshes transferred 2,044,701, 3,000,990 and 2,525,712 bytes. Salt's robot alone transferred 7,542,910. Pressure suit transfer was 2,940,447. A title or poster can finish early while these are still due. Distinguish network from JS, staging and resident GPU memory.

## Media checklist for P10

Reviewed the live production dialog at phone size and the lazy media declarations. All three cards rendered with titles, role, contribution and distinct images. These are portfolio links to team credits. They do not launch additional WebGL projects on this origin. Validate external destinations as links. Third-party page performance is outside the release.

| Surface | Current asset | Test and change |
|---|---|---|
| Tetris Beat · Falling Fantasy | 270,202 B | Preserve the green tunnel and instance detail in a thumbnail candidate. Check 500-instance attribution and qe5BrP destination. |
| Saw X · Survive the Obby | 100,398 B | Keep room-light contrast, lettering and crop. Check dKoq3J and sequencer credit. |
| Ultimate Rivals · The Rink | 43,670 B | Keep the team readable and pipeline credit intact. Check kNERqn. |
| About and Contact | 204,994 B portrait | Reserve intrinsic size, defer decode until requested, preserve byline, résumé, mail and keyboard return. |
| Original reel | 21,726,354 B H.264 1280 × 720, 30 s, 24 fps with AAC | Keep preload off, test range responses and seek, verify audio stops on close, check captions or text alternatives against actual content. |
| Orrery master | 24,680,800 B H.264 1920 × 1080, 15 s, 24 fps silent | Preserve the full-resolution comparison and concept link. Verify seek at 7.5 s, new-tab return and no unsolicited fetch. |
| Redline audio | 1,925,376 B WAV | Test gesture unlock, mute, background, reverse seek, drift and wrap on the direct link. Keep the supplied reference private. |

Sizes and stream facts use checkout byte counts and ffprobe. For the two fixed encodes measure dropped video frames at authored rate separately. The interactive Orrery camera and all five rendered films still require 60 Hz.

Live tests/scenes.cjs and tests/interactive-shots.cjs both exited zero for all eight studies and the three camera shots respectively. The scenes harness creates a separate test stage (v=33 versus the page import v=34). Use that result for tested pass behaviors and the live page probe for default entry.

## Simulated navigation after the first audit

On 29 December the published revision a01c060 still served the same runtime. The eight previously published documents, gallery, library, five film HTML files, site.js, stage.js and player.js matched their committed bytes. The entries below are additional tests. Do not pool them with the Lighthouse numbers.

Run [startup-matrix.cjs](tests/startup-matrix.cjs) with installed Chrome and the README Playwright dependency in .git/qa. Use the published base URL with trailing slash as SITE. The runner used Chrome 159.0.8154.113, host RTX 4090, separate page contexts, disabled HTTP cache, one browser process, requested 10/2 Mbit/s and 80 ms emulated latency. Profiles were 390 × 844 CSS at 3 DPR with touch and 4× CPU slowdown, then 1366 × 768 at 1 DPR and host CPU speed. They share the GPU, OS, driver cache and potential connection or shader reuse. Do not infer a device ratio from this order.

**38/38 navigations reached the expected route and passed the smoke checks.** Each cell gives navigation-to-observed-ready ms / animation callbacks with at least one connected WebGL draw over approximately 1.2 s. The flags precede proof of visibility and interaction. The collection decodes all five cards and checks destinations. A real missing path must return HTTP 404 with the custom return link. Neither has a render clock. This is one run per cell. Readiness, sustained speed and visual acceptance still require the production matrix.

| URL suffix | Simulated phone | Laptop viewport |
|---|---:|---:|
| / | 13026 / 73 | 1249 / 73 |
| #redline | 3687 / 71 | 1302 / 73 |
| #ashfall | 6661 / 69 | 3234 / 73 |
| #undertow | 3119 / 73 | 665 / 73 |
| #flux | 788 / 73 | 532 / 73 |
| #monolith | 2193 / 68 | 643 / 73 |
| #eclipse | 998 / 68 | 648 / 73 |
| #bloom | 1284 / 73 | 595 / 73 |
| #orrery | 2335 / 73 | 982 / 73 |
| ?shot=redline | 2811 / 74 | 1272 / 73 |
| ?shot=ashfall | 3506 / 73 | 3226 / 73 |
| ?shot=orrery | 1923 / 73 | 1029 / 73 |
| films/ | — / — | — / — |
| still-water/ | 2180 / 20 | 1857 / 20 |
| last-orders/ | 5986 / 20 | 2787 / 19 |
| contour/ | 6619 / 19 | 5077 / 19 |
| forest-delivery/ | 14106 / 20 | 11459 / 19 |
| salt-circuit/ | 17871 / 29 | 15887 / 30 |
| missing/ | — / — | — / — |

Phone home took 13.026 s, while #redline later took 3.687 s. Do not credit the hash with the difference. Alternate order on separate cold processes, split import time, shader and first-draw waits, then compare. Forest and Salt exceed 11 s in both rows. At 10 Mbit/s their earlier measured transfers alone require about 9.27 and 13.62 s respectively under ideal conditions. The 4 s target requires a different delivery path.

The unmodified [viewport test](tests/viewports.cjs) timed out on the first 1920 × 1080 entry at its 10 s readiness check. An instrumented copy extended **only the readiness observation** to 60 s and logged 11,308 ms for the first Redline selection. All seven profiles then completed 56 gallery cases including Explore, orbit, input, reset and Split. Keep the original failure open. The [gallery test](tests/film-gallery.cjs) with REQUIRE_ALL=1 passed all five films on desktop and phone along with the fallback test. These results do not waive startup or measured performance thresholds.

## Visibility and replay

[Visibility diagnostic](tests/visibility.cjs) · [Contribution rules](VISIBILITY.md) · [Counterexamples](PERFORMANCE-REVIEW.md)

On the same Chrome host at 1366 × 768 with reduced motion, test 29 subjects × 3 camera poses × 5 modes = **435 cases** per sweep. The 11 gallery subjects use the loaded stage module on a separate canvas. Sample free views at 2 s, 960 × 540, directed Redline at frame 176 (960 × 422), Ashfall at 184 (640²), Orrery at 180 (960 × 540). These are diagnostic buffers. They do not replay adaptive production state. The film subjects use the actual native player at 40, 120, 200 or Salt 33, 102, 176, 234, 296 and 393. Zero-based cut numbers follow the [film table](FILM-PERFORMANCE.md#preserve-the-edit). Front, side and back inputs are (0, 0), (1.24, 0.32) and (π, −0.43) in radians before scene-specific constraints.

Record a reference, then the same warm pose with one WebGL ANY_SAMPLES_PASSED query per draw. Read back before leaving the task. In the control, repeat without queries. No timing from either is valid for playback. **Aux** includes all triangles drawn to a non-default framebuffer, including intermediate scene color, not just shadows. **Empty** is the number of draws with no passing sample divided by total draws across all three Final views. **Empty triangles** counts all submitted triangles in those empty draws. Max is the largest submission across all 15 view/pass combinations, first tie listed. Points and lines contribute to draw counts but not triangle totals. The table is the first complete instrumented sweep, local evidence directory visibility-1798570501227.

| Subject | Front Final draws | Front Final triangles | Aux triangles | Empty | Empty triangles | Max mode/view | Max triangles |
|---|---:|---:|---:|---:|---:|---|---:|
| ashfall-study | 7 | 1071901 | 531414 | 5/21 | 11016 | final front | 1071901 |
| undertow-study | 12 | 108441 | 0 | 0/36 | 0 | final front | 108441 |
| flux-study | 9 | 138998 | 138997 | 0/27 | 0 | final front | 138998 |
| redline-study | 25 | 1625643 | 1037308 | 2/75 | 16 | split front | 1884954 |
| monolith-study | 27 | 136048 | 66343 | 8/81 | 8312 | final front | 136048 |
| eclipse-study | 1 | 1 | 0 | 0/3 | 0 | final front | 1 |
| bloom-study | 14 | 269161 | 134580 | 3/42 | 31392 | final front | 269161 |
| orrery-study | 28 | 797904 | 797903 | 0/84 | 0 | split front | 1542236 |
| redline-shot | 61 | 3282869 | 2082760 | 0/183 | 0 | split front | 3542180 |
| ashfall-shot | 7 | 1071901 | 531414 | 4/21 | 10224 | final front | 1071901 |
| orrery-shot | 28 | 797904 | 797903 | 0/84 | 0 | split front | 1542236 |
| still-water-0 | 10 | 2597012 | 1298504 | 1/30 | 79870 | split front | 3895520 |
| still-water-1 | 10 | 2636716 | 1318356 | 1/30 | 79870 | split front | 3955076 |
| still-water-2 | 10 | 2567584 | 1283790 | 0/30 | 0 | split front | 3851378 |
| last-orders-0 | 161 | 246526 | 246524 | 118/483 | 115852 | split front | 382122 |
| last-orders-1 | 201 | 366394 | 366392 | 162/603 | 118208 | split front | 565068 |
| last-orders-2 | 139 | 193176 | 193174 | 134/406 | 153552 | split front | 302836 |
| contour-0 | 32 | 237876 | 90516 | 18/96 | 95892 | split front | 475742 |
| contour-1 | 34 | 185924 | 72308 | 7/100 | 6992 | split front | 371850 |
| contour-2 | 386 | 235868 | 96104 | 261/1158 | 83488 | split front | 471738 |
| forest-delivery-0 | 61 | 796090 | 190850 | 35/168 | 239254 | split front | 1591222 |
| forest-delivery-1 | 78 | 775932 | 190850 | 54/221 | 238476 | split front | 1548446 |
| forest-delivery-2 | 86 | 860842 | 190850 | 50/245 | 242508 | split front | 1720726 |
| salt-circuit-0 | 111 | 366066 | 183032 | 46/210 | 104968 | split front | 724694 |
| salt-circuit-1 | 31 | 225620 | 0 | 32/87 | 85148 | split front | 447522 |
| salt-circuit-2 | 2 | 42000 | 0 | 0/6 | 0 | split front | 84002 |
| salt-circuit-3 | 8 | 14 | 12 | 0/24 | 0 | split front | 30 |
| salt-circuit-4 | 134 | 532064 | 166282 | 57/402 | 238760 | split front | 1064130 |
| salt-circuit-5 | 105 | 444348 | 216544 | 67/315 | 66886 | split front | 888698 |

The first sweep submitted 26,305 draws and 275,381,199 triangles across the 435 cases. Of those, 5,391 draws (20.5%) with 10,055,004 triangles (3.65%) passed no samples. A repeat returned 5,354 and 9,988,784 at identical total work. The ordering and visibility outcomes varied on some film draws. These are candidates for inspection. They are neither a list of removable assets nor a time estimate. The screen-sized triangle in Eclipse and the point-based Discharge show why triangle count alone is misleading.

Both instrumented sweeps failed the strict paired comparison on eight rows. Last Orders Call 120 front Effects changed 12 pixels in the first, by at most 4 levels per RGB channel. Salt Station 33 front Final/Clay/Effects/Split, Rover 296 front Final/Split and side Final each changed at most one level. A separate plain replay matched all 435 pairs. Keep the query runs and their failures. Investigate changes to pass boundaries, sample resolves and draw order before using instrumented output as a visual reference.

**Reproduction.** In PowerShell from the repository root, with the published version selected, run each command separately. Logs, raw rows and captures stay in .git/qa. A failing diagnostic exits nonzero and leaves the evidence intact. The scripts are opt-in measurement work, independent of the public renderer and the existing release suite.

```powershell
$env:SITE = 'https://mcbradd.github.io/openember-lookbook/'
node tests/startup-matrix.cjs
node tests/visibility.cjs --control
node tests/visibility.cjs
```

Use plan.json to validate the same route, viewport, profile, input and browser. Record Pages revision and runtime hashes before and after. Compare rows by key, view and pass. In the hardened probe, hashes cover bottom-up RGBA8 reference and repeat. Differences list up to 4,096 changed pixels in top-left x/y coordinates followed by reference and repeated RGB. Inspect lossless Final and mismatch captures. If a repeated hash differs, preserve the failure. If both agree but the clean and query reference differ, isolate the prior pose or instrumentation. A non-black frame and matching hashes can still show a wall instead of a hero. Use F55 and the art gates.

## Hardened replay checks

The additional control, instrumented and control runs at a01c060 used per-pair hashes and matching Chrome 159, viewport and pose settings. The two uninstrumented sweeps each matched **435/435 within-run pairs**. The query sweep again failed eight of 435 pairs, in the same modes and views as the first two instrumented sweeps. The controls themselves differed in **nine rows between launches**, all Station or Pilot, all Final, Clay or Split. Of their Final captures, Station front differed at 68 pixels (maximum channel delta 24), Pilot front at 10 (34) and Pilot rear at one (13). Preserve that separate cross-launch failure even when the within-run check exits zero. The hardened query run counted 5,359 empty draws with 10,017,584 triangles, again from 26,305 draws and 275,381,199 triangles.

Reproduce via two independent launches per condition and compare the reference hashes across launches too. Evidence directories under .git/qa are visibility-1798570926815 and visibility-1798571042482 for the controls, visibility-1798570974276 for the instrumented run. The original 435-case table is retained above. See [the isolated order and geometry experiments](PERFORMANCE-REVIEW.md#round-4--challenge-the-removals) before acting on these results.
