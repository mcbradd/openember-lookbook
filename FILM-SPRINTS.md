# Interactive film release plan

[Production guide](FILM-PIPELINE.md) · [Existing shot standard](REDLINE-SPEC.md) · [Source and edit decisions](https://github.com/mcbradd/local-atelier/blob/829f0ed/docs/production.md)

## Plan review

Ten independent specialists reviewed the same draft without author discussion, shared histories or access to one another's verdicts. Each received only the task, discipline and project paths. The second pass reviewed Git blob `1a51ecc23b852ea3e6b1f99fa42120ce04b989ae`. Every reviewer signed the plan. Film and measurement verdicts remain separate.

| Reviewer | First challenge | Second verdict |
| --- | --- | --- |
| form1 · modeling and art direction | Signed with multi-angle construction checks | Signed |
| lens1 · camera and edit | Require signed motion, offset persistence and exact pose at cut neighbors | Signed |
| motion1 · animation and physics | Reject tangential slide on a moving support even at zero gap | Signed |
| fx1 · effects | Reject hidden depth, duplicated split halves and non-restoring intensity | Signed |
| light1 · shading and color | Signed and recommended a mid-gray transfer check | Signed |
| sound1 · sound | Measure late cues, wraps and silence independently of launch | Signed |
| ux1 · accessibility | Give sliders keyboard ownership and verify focus and lifecycle | Signed |
| custody1 · QA | Freeze a per-cut rubric and protect the second reserve | Signed |
| ship1 · release | Bind every loaded asset and sound to one deployed SHA | Signed |
| economy1 · operations | Include planning, retries and cached usage and keep private inputs local | Signed |

## Sprint board

Each sprint is a short delivery cycle. Size is relative effort in points. A blocked item returns to its owner with a failing fixture. The next film inherits the previous film's updated guide and measurements. Review an actual playable build at each milestone.

| Sprint and epic | Stories in delivery order | Exit and dependency |
| --- | --- | --- |
| S0 · Evidence, 3 | E1 As director I can distinguish the brief from the current shot. E2 As producer I can trace effort and inspect reviewer objections. E3 As QA I can fail an absent or invalid implementation. | M0 signed guide, scope, test-first commit and release checklist. No production edits before M0. |
| S1 · Shared player, 8 | P1 As a viewer I can discover films and return to Redline. P2 I can hear the complete edit, seek to an exact frame and loop. P3 I can orbit, relight and compare passes, with mouse, touch or keyboard. P4 As an artist I can rebuild one scene without processing other films. | M1 after M0. Local player, isolated source imports, testable APIs and one vertical slice. |
| S2 · Still Water, 5 | W1 As a viewer I can watch the heron lift cleanly from the water. W2 I can inspect the carved wings and reflection separately. W3 As QA I can follow the flock across the disc. | M2 after M1. Inspect lake, lift and crossing. Record verdict, publish under the status justified by evidence and update playbook. |
| S3 · Last Orders, 5 | L1 I can orbit a coherent boat. L2 I can hear the call before the cut. L3 I can inspect the kitten, rain and two-cat ending. | M3 after M2 retrospective. Require the three interactions and cross-cut sound. |
| S4 · Contour, 8 | C1 I can follow light through a setting. C2 I can inspect grip, overlap and scale from another angle. C3 I can examine the ring on the portrait. | M4 after M3 retrospective. Check all three settings and attached materials. |
| S5 · Forest Delivery, 8 | F1 I can see a planted foot on bark. F2 I can follow the sheltered face in rain. F3 I can inspect fingers, fruit and snail through the handoff. | M5 after M4 retrospective. Reject sliding and missing forms. |
| S6 · Salt Circuit, 13 | S1 I can see the walker and pilot close up. S2 I can orbit the scout and isolate the discharge. S3 I can track two rally views and hear the quiet tail. | M6 after M5 retrospective. Inspect six shots, all timebase conversions, independent sound wrap and motion continuity. |
| S7 · Combined release, 8 | R1 As a reviewer I can reproduce the same five edits on a single revision. R2 As a visitor I can reach each production directly in the VFX portfolio. R3 As producer I can verify signed approvals, usage and unresolved deviations. | M7 after M6 and final retrospective. Freeze, robust tests, publish, repeat against public bytes and sign. For strict fidelity follow the separate reserve sequence in the guide. |

## Definition of ready

The film owner receives the source revision, approved calibration directory, cut table, risk checks, editable scene and data closure, named test and write boundaries. Before production edits, write failing unit tests for shared invariants. Before each new effect or defect fix, add the expected observation and a deliberate failing example. Keep private reports outside the web root. Do not infer approval from source publication.

## Validation and definition of done

- **Development.** Run the affected Node unit test and one focused browser inspection at the changed cut. Check one unchanged pose. Use the previously frozen calibration pack and no reserve pixels. Keep repeats limited to the changed component. Share the worst discrepancy and its location.
- **Unit fixtures.** `node --test tests/film-clock.test.mjs tests/film-inspection.test.mjs tests/film-evidence.test.mjs` covers every index, wrap and audio gap, preservation of the paused frame across controls, independent pass order and failure on stale or missing evidence. The suite must first fail against missing modules. It cannot prove visible quality.
- **Release candidate.** Freeze content, then run the guide's browser matrix, production sound and negative controls, directed and altered-angle native captures, performance and accessibility tests. Use desktop Chrome plus Firefox and WebKit where available, portrait and landscape touch simulation and a genuine WebGL-disabled path. Classify emulation and untested hardware. Recheck Redline and the existing gallery using `tests/interactive-shots.cjs`, `tests/scenes.cjs`, `tests/clay.cjs`, `tests/compat.cjs` and `tests/viewports.cjs` on release. Preserve existing scene-specific regressions. For failed checks reproduce, patch and re-freeze.
- **Independent acceptance.** For each shot record observer, revision, time range, camera, controls, browser and review media. Require the guide's rubric for geometry, camera, motion, lighting, effects, sound and controls. Keep each defect and its disposition, plus evidence of action at full speed. Only an independently accepted film can be presented as a finished study. Record the quantitative comparison separately, including any failed, unmeasurable or untested observations. A visual signature cannot override a measured failure.
- **Published.** Ship reviewed files through main, confirm the Pages build and actual response digests, exercise the exact public routes, and repeat independent inspection against the same files. Each film requires a reachable link, working native 3D, complete timing, audio and inspection controls. All five must coexist. The combined evidence package uses the frozen five-film protocol and distinct calibration, blind and full-film results. A preview, a different site or a local render does not complete delivery.
- **Retrospective.** Record first-candidate outcome, effort, proof links, failure cause, prevention and remaining risk. Revise the guide, regression fixtures and next milestone. For the final freeze, store the revision-bound report externally so recording the outcome does not change the build.

## Delivery log

| Milestone | Evidence | Status |
| --- | --- | --- |
| M0 | Redline a3e028d, Local Atelier 829f0ed, 18 cuts, 1,407 indices. Two plan rounds. | Guide approved. Runtime acceptance pending. |
| M1 · player | ff1ce16 preceded production. All 41 unit checks passed. Same-frame Split at three divider positions agreed with the two native passes. | Integrated |
| M2 · Still Water | [f55c7f1](https://github.com/mcbradd/openember-lookbook/commit/f55c7f1), water_jury, 2026-12-29 08:36 UTC. First portfolio verdict passed Lake, Lift and Crossing. The angled sun, brief flock overlap and lighter oar and feather detail preserved action and style. | Promote. Repair stylesheet encoding. Recheck a reported graph gap and combined release. |
| M3 entry | Reuse native frame capture, foreground depth, real pass comparisons and cue timing. The first usage snapshot after the pilot build reached 21,996,720 gross tokens, exceeding the aggregate 1% target. It includes the guide and all reviewer sessions. | Keep new work to the boat, rain, cats and their specific control checks. |
| M2 · published | [6dd8b7f](https://github.com/mcbradd/openember-lookbook/commit/6dd8b7f). All 24 delivered assets matched, gallery navigation worked and the native browser audio run recorded 481/481 presentations with exact stereo samples across two wraps. The production probe used a shortened warmup at 220. An earlier local discontinuity was absent live. | Portfolio approved. Source calibration still fails. |
| M3 · first verdict | [a4be627](https://github.com/mcbradd/openember-lookbook/commit/a4be627). The first play skipped five indices at each cut. Hidden full-frame preparation moved both first draws out of playback. Local two-loop recheck saw every index. | Blocked for public retest. |
| M3 · second candidate | [56cc87a](https://github.com/mcbradd/openember-lookbook/commit/56cc87a), water_jury, 08:49 UTC. All three cuts passed independent live portfolio review. Both cold loops delivered all indices, with maximum callback gaps of 18.6 and 18.4 ms. All 1,440,000 stereo pairs matched and the call arrived at 4.2813 s. A single one-code Split difference was visually negligible. | Portfolio approved on the second candidate. |
| M4 entry | Carry the same cold-cut witness into Contour. Track ring contact and caustics before and after a reverse seek. | Start from the existing articulated hand and rock geometry. |
| M3 · published | c5dcb1a passed the two-film public proof with 38 expected files and 44 observed browser responses. | Both approved studies linked. |
| M4 · pilot findings | Corrected the ring seat, camera and shading. The first inspection exposed an invalid hand deformation at the end of Palm. | A separate hand repair and independent review remain. |
| M5 · ready fixtures | Capture a directed, side, high and reverse view at 20, 90 and 180. Test the lid at 140 and lip at 157. Six geometry preflights passed on the original film data and failed on the absent ports. | Stage separate character and environment revisions. Hold integration for M4. |
| M4 · first verdict | f393063, water_jury. Paper and both audio loops passed. The rectangular rock edge, smeared hand texture and loose closing grip blocked promotion. Sparse comparison missed 372 of 585 observations, including 112 unavailable. No physics correspondence was reliable. | Return Stone and Palm for independent retest. |
| M5 · first candidate | 61 imported files. All three rig tests and the full per-shot player regression passed locally. Revised terrain, berries, eyelids and snail. | Live review required. |
| M6 entry | Validate Pixal, six independent clocks and resources, camera movement across the mesa, pilot helmet edge and full-player fade. | Keep diagnostic captures distinct from the assembled edit. |
| M4 · re-review | [e4801b5](https://github.com/mcbradd/openember-lookbook/commit/e4801b5), water_jury at 09:31 UTC. All seven dimensions passed for each cut. Geometry, pore mapping, room extent, finger curl and wrist shading repaired. Rounder fingers, smooth skin and the angular sill remain visible. Both 240-frame loops and PCM passed. | Portfolio approved on the second candidate. |
| M5 · first verdict | 7805b0c, forest_jury. All 67 served files matched. Motion and sound played through. Drag revealed the forest boundary, foreground leaf intrusions, stretched character surfaces and an unsupported berry. | Withhold the card and revisit the same poses. |
| M4 · published | 65f2f12, three linked player routes, 72 byte-identical assets and 78 matching browser responses. | Public navigation verified. |
| M6 · first candidate | Salt Circuit uses 84 checked imports including the separately stored Pixal model. All three CPU geometry checks passed. The complete local player test passed twice, including a black frame at zero discharge intensity and visible emission at normal power. Six touch targets verified at 390 × 844. | Require live inspection of all six cuts. |
| M5 · second verdict | 89aa5e3. Closed the visible forest boundary, restored clear lines of sight and supported both berries. The reviewer still found a duplicate fruit edge, torn strap, open sweater, wrist joins and buried rear toes. | Return the failing views to the character team. |
| M6 · first verdict | 89aa5e3. All 447 indices played twice with exact stereo and the intended quiet tail. Discharge passed. The pilot shell, hose joins, studio sole gaps, estuary coverage and below-road camera excursions blocked the other five cuts. | Separate actor and terrain work with a common retest. |
| M5 · third verdict | [d844c0e](https://github.com/mcbradd/openember-lookbook/commit/d844c0e), forest_jury. All three cuts passed including the prior limb, strap, chin, toe and berry failures. All 67 responses matched. Two complete loops. The far collar and distant moss are simpler away from the staged camera. | Portfolio approved. Replaced the first thumbnail with the accepted frame 20. |
| M6 · second verdict | d844c0e. The reviewer cleared each previous defect and the first four cuts. A closer inspection at the new side angle found unsupported arms on Rover and a floating cage and seats on Pursuit. Both 447-frame loops and stereo passed. | Hold both rally cuts for the side and elevated chassis checks. |
| M5 · published | [4bb1e57](https://github.com/mcbradd/openember-lookbook/commit/4bb1e57). The collection, approved route and new 912 × 608 poster matched the committed bytes at the public URLs after the Pages build. | Fourth card live. |
| M6 · third verdict | [5fbbdd2](https://github.com/mcbradd/openember-lookbook/commit/5fbbdd2), salt_jury. Six cuts passed across 205 repeated poses and four additional angles. The repaired uprights, seat rails, deck and suspension mounts hold. 91 URL checks, every index and exact stereo including the quiet tail across two loops. | Portfolio approved. Added the chassis regression and refreshed the frame 393 poster. |
| M7 · combined candidate | Five approved routes, 18 cuts. A clean private rebuild regenerated and verified 211 files in 8.884 s. A second check took 8.851 s and produced the identical SHA256SUMS digest `b97302cc64f4cd5903bc77bed8c714d7c9f79bf15d5ac99d815082c729ea1127`. | Freeze this candidate. Store final local, public and independent results under the resulting Git SHA outside the deployment tree. |

The build measurement covers a replay of five authored conversions on this workstation. It excludes creative decisions, new model work and browser validation. The first portfolio verdict passed for one film, the second for two, and the third for two. Qualification for the sealed source tests remains separate.

The first combined candidate b197d68 passed 21 of 22 local command groups. All 50 unit tests passed, and all five films rendered in Chrome, Firefox and WebKit. Salt Circuit overflowed at 320 × 568 and 844 × 390. After switching to two rows of three shot buttons and moving slider focus rings inboard, the unchanged gallery check passed for that route. The second candidate's 211-file preview took 9.237 s, confirmed separately in 8.762 s with matching inventory digest `c12cb7af6ace92c3c16f30ab17daf1f6f59ae9be4a1ff242a0d5494d8f04a58c`. Repeat both release suites and bind the final evidence externally to this revision.

**M7 · rain retest.** Candidate 01624d0 fixed the gallery check. The new local runs exposed intermittent Last Orders differences after a reverse step to 81 and after restoring intensity at 120. Thirty-two isolated comparisons missed the problem. A whole-scene sampling change produced unacceptable bands. The rain-only resolve passed eight fresh full player runs with the original assertions. The independent reviewer accepted all 18 night views for a new freeze. Mean RGB difference was 0.1125 on a 255 scale, with a maximum channel change of 76 at a splash edge under the pier. Four other views were identical. On the reference workstation there were no skips at the night cut. The extra texture allocation is approximately 21 MiB for this player. The refreshed 211-file preview replayed in 8.854 s and the check in 8.728 s, digest `3cf4f8a158ed7ec04634fd3a846b76077b55e593c4f2f4af97740783867f9315`.

### Measured effort through the first joint repair

The first 1 h 47 min 16 s included 12 published commits through d844c0e, two rounds of plan review and five adaptations of preexisting scene code. No paid asset generation was used. These are marginal **time windows**, including overlapping work on later films and shared tools. For example, the Contour window includes work on the forest. The short interval before 89aa5e3 cannot be used as an estimate of the cost of a forest.

| Work through commit | Elapsed mm:ss | Gross tokens | Excluding cached reads | Output |
| --- | ---: | ---: | ---: | ---: |
| Plan and failing tests · ff1ce16 | 10:30 | 8,990,423 | 376,173 | 36,996 |
| Player and Still Water · 6dd8b7f | 12:32 | 20,775,321 | 421,632 | 75,957 |
| Last Orders · c5dcb1a | 13:25 | 28,526,449 | 378,117 | 56,601 |
| Contour · 65f2f12 | 41:27 | 73,709,445 | 1,289,047 | 147,978 |
| Forest retest and Salt Circuit intake · 89aa5e3 | 04:34 | 15,421,287 | 86,371 | 16,419 |
| Joint repairs · d844c0e | 24:48 | 43,335,731 | 834,678 | 94,592 |
| Through d844c0e | 107:16 | 190,758,656 | 3,386,018 | 428,543 |

Each session contributes a delta when its cumulative counter is recorded. A request spanning two commits falls in the later window. This snapshot precedes final verification. It already represents **11.16% gross, 15.57% excluding cached reads and 14.36% output** of the Redline inventory. The 1% target was missed. Only Still Water cleared its first portfolio verdict. This sample cannot establish one-shot reliability for new concepts.

Use automation for replay and proof. The two most expensive windows both involved hidden surfaces and contacts that a front view failed to reveal. In the next production, hand the modeling team the reverse orbit and maximum deformation pose first. Run pose and timing sweeps locally and send only failing views to the specialist. Preserve one independent review record per decision rather than reloading the entire investigation. Charge the new film for all setup it needs, and keep recipe replay as a separate benchmark.

At 10:09 UTC the 42 recorded sessions comprised one Ultra coordinator, 3 Sol Low, 19 Sol Medium, 18 Astra High and one Extra High repair specialist. Of 204,590,765 gross tokens at this later snapshot, identifiable single-film roles used 3,390,383 for Last Orders, 19,980,842 for Contour, 36,770,945 for Forest Delivery and 23,097,936 for Salt Circuit. Still Water was the shared vertical slice, so its dedicated cost cannot be isolated. Shared roles used 15,678,041. The remaining 105,672,618 cover coordination, packaging, direction, cross-film review and calibration. Treat the dedicated figures as lower bounds and the time windows above as a separate view of the same work.

### Calibration ledger

At 89aa5e3 the 20-frame Forest Delivery selection missed 353 of 652 checks, including 80 unavailable. The 42-frame Salt Circuit selection missed 668 of 1,319, including 179 unavailable. The largest measured differences included the sweater edge during release and the diminishing blue discharge near the end of its decay. All 42 Salt timestamps agreed with the 24 fps edit. The measures are for those revisions only. Later candidates require new reports.

On 56cc87a Last Orders missed 464 of 677 checks with 81 unavailable. The gold reflection's area error at 169 fell from 40.46% to 8.89%. Its right edge regressed from 0.70% to 8.45%. Window and lantern area error at 157 rose to 100.05%. The reviewer accepted the revised glow and discovered no missing narrative action. Keep those quantitative issues open.

The first public comparison on a4be627 used 21 approved frames per film. Still Water missed 346 of 706 observations, including 78 unavailable correspondences. Last Orders missed 463 of 677, including 81 unavailable correspondences. A missing correspondence can mean the detector failed to identify a visible feature. It still prevents certification. In the lake the boat was visible, though the tracker could not find its endpoints. In the harbor a broad mask included other blue surfaces. Separate inspections identified real differences in wing pose, reflected detail and the size of warm pools of light. Neither film has passed the strict six-category test. No blind sample was used to select changes.
