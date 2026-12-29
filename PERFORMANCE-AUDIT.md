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
