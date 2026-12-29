# What could invalidate the optimization plan?

[Production specification](PERFORMANCE.md) · [Measurements](PERFORMANCE-AUDIT.md) · [VFX library](VFX-RESEARCH.md)

These review rounds changed the proposed implementation and tests. They are a design review, not certification of future code. Retain the following checks when dividing work among agents.

## Round 1 · Attack the diagnosis

**“The homepage just needs smaller images.”** Chrome observed 458 KiB yet 2,587 ms of simulated mobile blocking. The five-film collection transferred more and blocked for only 51 ms. [Lighthouse scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) gives blocking substantial weight. The [Web Vitals guidance](https://web.dev/articles/vitals) concerns actual visits. Protect both by timing earliest interaction and long work through first orbit. Existing high poster priority does not prevent a wrong URL fetching twice. [Priority](https://web.dev/articles/fetch-priority) and [lazy loading](https://web.dev/articles/browser-level-image-lazy-loading) inform P05–09. Compare the actual network selection by viewport.

**“Compilation is already asynchronous.”** Re-audit found batched linking in space.js but multi-second getProgramParameter calls on other paths. [WebGL guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) explains synchronous queries. [KHR completion polling](https://developer.mozilla.org/en-US/docs/Web/API/KHR_parallel_shader_compile) changes when to check link success. Queue independent programs first, poll, verify status, then reflect uniforms. Test no-extension devices separately. [Task yielding](https://web.dev/articles/optimize-long-tasks) helps divisible JS work. It cannot split an in-flight driver call. The [Three renderer API](https://threejs.org/docs/pages/WebGLRenderer.html) motivates compileAsync. Actual nested mirror, shadow and composite draws still need measurement. F06 retains first-loop checks.

**“Lower the pixel count until the graph is green.”** The feedback threshold tolerates a stable 33 ms. Redline and Orrery can respond to a smaller buffer by drawing more exposures. Require monotonic measured work, fixed-quality A/B tests and orbit, mesh and split checks. Review rejected promises to count opaque driver program bytes precisely. Track owned allocations, estimate driver-only resources separately and report peak process memory. A cached stale shader can also invalidate the test. Verify resolved URLs and bytes.

## Round 2 · Break the clock and the evidence

**“A 60 Hz callback proves playback.”** The live probe found 16 or 24 draw-bearing callbacks per second on the films. A new DOM timestamp can advance with a frozen scene. [Android FrameTimeline](https://perfetto.dev/docs/data-sources/frametimeline) has surface-coverage limits. [PresentMon](https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md) separates presents from display changes. Retain dropped rows and validate scene attribution against optical evidence. Never feed OS-only presentation counters directly into production adaptive quality logic. Calibrate browser timing proxies first.

**“Interpolate everything.”** The film review found discrete fades, rally take duplication, and burst exposures that overlap when advancing six 360 Hz ticks per display slot. Re-reading compositor.js, rally/index.js and burst.js changed F03, F21 and F23. Compare the original discrete representation separately. Drive fades continuously, restrict interpolation to one cut, preserve intentionally black frames and report Salt's 18.55 s blackout separately from audio ending at 18.58 s and wrap at 18.625 s. Preserve exact source mode even when continuous mode passes. A fractional noise index or a restarted forward simulation fails. P24 supplements the legacy audio probe that suppresses repeated integer labels.

**“The same tests fit every route.”** The collection has no canvas. A pre-DOM click cannot prove UI latency. A black first frame cannot prove visible readiness. P01 separates collection coverage, P05 preserves direct-entry framing and the release contract uses available controls and visible presentation. Under sustained testing an all-black Effects output exercises timing and correctness only. An unintended black frame during Final always fails.

## Round 3 · Try to disprove delivery feasibility

A local Node zlib experiment compressed the original checkout buffers with Brotli quality 5 without changing production. The middle column is the actual Lighthouse transfer, including transport overhead. The last is an offline payload size, not a proposed server setting.

| Input | Wire B | Brotli B | Decision |
|---|---:|---:|---|
| Ashfall pressure.mesh | 2,940,447 | 2,914,395 | Inspect existing packing and silhouette-preserving LOD. |
| Salt flats surface | 1,091,701 | 711,701 | Compare unpack cost and bounds. |
| Salt pilot surface | 1,865,901 | 1,165,342 | Test block-local attributes. |
| Salt pixal.glb | 7,542,910 | 7,491,189 | Separate maps before geometry tuning. |
| Salt noise | 1,471,821 | 1,467,921 | Preserve seeded values. Repacking alone saves little. |
| Contour hand | 2,892,054 | 2,816,054 | Test pose-specific packing. |
| Forest 20 / 90 / 180 meshes | 2,044,701 / 3,000,990 / 2,525,712 | 1,652,455 / 2,558,417 / 2,145,367 | Inspect repeated attributes and working set by cut. |

Parsing the GLB JSON and buffer views found two PNGs of 3,322,394 and 3,483,394 bytes in a 7,944,868-byte file. Geometry-only compression leaves 6.8 MB of images. Even that exceeds the entire theoretical first-loop budget on the slower link. The current shader reads paint RGB and finish GB. Test decoded values through lighting and mip transitions. Compare [meshoptimizer](https://github.com/zeux/meshoptimizer) for attribute-aware simplification and quantization against the existing packer. Compare [KTX2](https://threejs.org/docs/pages/KTX2Loader.html) against native image decode only after counting capability detection, wrapper, WASM, transcode and fallback. Record visual errors, peak memory and time. GPU compression need not reduce transfer.

P14 and P22 now require the last-cut-first experiment. No assumed compression ratio funds the schedule. If a full, visually approved 3D base cannot fit, report a failed bandwidth target independently of Lighthouse and steady cadence. Do not replace controls with a movie or defer work past an audit window.

## Production decision

The smallest coherent first integration is route layout and asset selection, stall instrumentation, asynchronous program preparation, a measured gallery controller and a separate continuous film clock. Work on the four highest-risk trials before applying any lossy option across scenes. Record one decision per experiment with cost, crop, failure mode and reversal. A successful single release depends on these preflight results. No physical phone or integrated laptop measurement is available in this audit. The main uncertainties are minimum acceptable shading cost, sustained thermals and all-cut availability under bandwidth pressure.

Local Atelier doctor reported RTX 4090, installed models, FFmpeg and no missing nodes. Use that workstation for offline bake, matched reference and crop work. Preserve deterministic geometry and simulation. The [source options](SOURCE-OPTIONS.md) include optional tools for future assets. A fresh generated mesh, cloud upload or paid Tripo job would change the benchmark and was unnecessary. Keep source footage and unapproved work local.

## Round 4 · Challenge the removals

The new audit reran the first plan against the published runtime. All trials below used a01c060 source. Browser experiments changed only isolated test responses. No altered scene shipped.

**First, try the obvious model cut.** In [signet.js](realtime/scenes/contour/signet.js) keep the shoulder at 216 × 80. Change only the inside bore width subdivisions, in the order 80 → 1 → 4 → 80, with a fresh reduced-motion Chrome page each time. At frames 40, 120 and 200 compare native Final and Mesh, yaw 0, 1.24, π and −1.24, pitch 0 for the default and 0.32 otherwise, using decoded RGB PNGs from the canvas. Both original runs matched at all 24 settings. The one-strip variant saved 34,128 triangles per bore submission but changed 1,028 pixels in Stone Final at yaw 1.24, maximum channel difference 8. In Mesh 984 pixels changed by up to 190. Four strips still changed 559 Palm Final pixels by up to 37. The [CPU analysis](FILM-PERFORMANCE.md#two-cpu-trials-changed-the-proposed-order) explains the interpolation risk. Keep the original Mesh grid. F36 must reconstruct the original material coordinates and normal field before testing any reduction. A small global average cannot justify the visible wire loss.

**Then try viewing the scene from the other side.** Across 87 Final captures, the strongest observed issue was the disappearance of the main subject in all three rear Contour poses. F55–58 address the actual occluders before optimizing the geometry. Still Water's detached red disk and Last Orders' underside require separate art checks. A suspected lost foot on Scout instead survived a geometry and camera-clearance check. F61 verifies that low view before any change. Preserve correct natural occlusion. Fix the shot, never crop the validation orbit.

**Finally, disable the instrument.** Two plain replays each passed within a launch but failed nine rows between launches. The [loadStage](realtime/scenes/salt/base/stage.js) object loop can register materials and meshes after independent map promises resolve. In a local Chrome fixture, fetch all maps first, then instantiate objects in manifest order, reverse order and manifest order again. Keep source geometry, texture binding by original part, camera and inputs fixed. At frames 33 and 102, reuse the three visibility poses and five modes, seek twice and hash bottom-up RGBA8. Reversing construction changed 15/30 hashes. Restoring order reproduced 30/30. This demonstrates sensitivity to construction order. It does not establish that asynchronous completion is the sole cause of the live differences. The eight **within-run** query deviations are a separate diagnostic failure.

| Sprint 0 ticket · role | Required experiment | Rejection test |
|---|---|---|
| R01 · H | After F01 separate parallel map decoding from deterministic material and mesh creation in the Salt fixture. Compare registration, transparent sort keys, depth ties and shader variants before changing public code. | Randomize completion with recorded seeds and two independent launches per order. All 30 poses plus cut boundaries must match the frozen correct reference. Abort and dispose mid-load. Include failed sibling and memory pressure. |
| R02 · H | After R01 isolate depth ties and material order in Station, then Pilot as a separate ticket. Check initial frame before a second seek. | Swap overlapping surfaces and detect an unintended winner. Verify stable output through restoration, slow links, reverse and all light angles. Re-measure startup before retaining a serialization cost. |
| R03 · H | After P03 localize query drift for Call, Station and Rover separately. Run plain/plain, plain/query, query/plain and query/query pairs from cold and warm starts. Record order, active target format, sample coverage, clears, sort and resolve before the earliest divergence. | Match reference and repeat in the same process and across launches. If query insertion perturbs output, keep it diagnostic only and replace its evidence with isolated untimed counterfactuals. Never loosen an RGB comparison because a delta is small. |

## Round 5 · Try to break the production sequence

* The classifier now requires conservative appearance bounds over the **entire** validity interval of a dynamic substitute. The zero-sample test is not a removal oracle. A retained blocker must survive the very culling it justifies. Rebuild proofs after fixing an occluder or adding a far shore.
* F02 now precedes F32. F63–64 retest calibration before optimization, and Q6 follows S3.1. P02a verifies synthetic counters. P02b and the external part of M24 wait for actual hardware. The starting matrix logs missing capabilities instead of requiring the finished evaluator before work begins.
* M22 can test clock behavior on the raw path if the codec misses a packet deadline. The miss remains a delivery failure. Redline's 32 kHz loop spans a fractional output frame at 48 kHz, so clock correctness now has its own repeated-wrap test.
* 100× uses matched duration quantiles. The target does not become a faster shader or a smaller texture when the full endpoint misses. A fixed transport floor can disprove the cold-load multiplier. Keep the failure visible and continue physical verification of absolute targets.
* No single run closes the plan. For every open residual rerun its smallest failing fixture, write one new hypothesis with an expected measurable change, attack it with a withheld case, then repeat the integrated matrix. A failed reduction restores the last approved version. A proven floor escalates to P26 with a quantified deficit. Retest all dependent paths after any changed assumption.
