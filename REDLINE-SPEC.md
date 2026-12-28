# Redline · Real-time reconstruction

**Release criterion.** In the [live shot](https://mcbradd.github.io/openember-lookbook/?shot=redline), each of the six measured categories must stay strictly below 5% error. The implementation must also pass the interaction, rendering, performance and visual checks below. This document defines the target. A release report must supply the results. Missing evidence leaves the corresponding claim open.

**Current interpretation.** The reconstruction assumes a fictional fan-assisted prototype to fit the close pass. It reverses the previous steering assumption at frames 284–287. The clip supports a wider visible rim there. It provides no direct evidence of powered extraction, tire forces or a unique steering history. The [eleventh review](#eleventh-review-of-steering-and-load) explains the revised assumptions, tests and remaining disagreements. The [twelfth review](#twelfth-review-of-shutter-continuity-and-reflections) covers the revised steering, shutter and reflections. The [thirteenth review](#thirteenth-review-of-launch-and-camera-motion) records the launch preload assumption, the revised tower motion and the remaining grip, camera and lighting gaps. The [fourteenth review](#fourteenth-review-of-wheel-slip-and-the-moving-shot) introduces signed slip at the powered front wheels and tests how the wet disc reflects the ground during steering. Earlier reports describe their own revisions.

## Inspect the construction

1. Open [Play shot](https://mcbradd.github.io/openember-lookbook/?shot=redline). Pause near the beginning, then drag up a little to see over the nose. Orbit sideways. The narrow white reflections should move along the curved fenders, break at the service cover and pick up the rolled edges. Fasteners, pigment, flakes and beads should stay attached to their panels.
2. Scrub to 5.5–6 seconds. Advance with the arrow keys. Watch the rubber outside each front corner as the inside and outside wheels turn through different angles. Orbit upward to see the front wheels countersteer as the tail swings out. At 7 seconds look down on the vented engine cover and wing supports through the plume. Check the contact shadow below the tires as the camera rises. Pause again at 13.50 seconds, frame 324. Step forward once to see which front tire becomes more exposed. Step three more frames to see the steering cross neutral. The two events occur at different times.
3. Press **Escape** to leave the shot. In [Redline](https://mcbradd.github.io/openember-lookbook/#redline) choose **Breakdown** on the parked car. Drag to an elevated angle. **Clay** exposes the height of the hood, the sides of each duct and the depth of the louvers. **Mesh** reveals the panel returns, fasteners and moving wheel assemblies. **Final** restores paint and wetness. **Split** compares the shaded and clay passes from the selected angle. **Explore scene** gives access to runoff and a headlight flash on tap.
4. In the directed shot, pause at 11.875 s, frame 285. Step each way and check the changing width of the near front rim through the blur. Orbit to inspect the curved shoulder and the opening between the wheel arches. At 11.5 s, frame 276, look for the thin mist leaving the side outlet. Compare with frame 348 after the fans stop.

## What must change

At revision `25fde7b`, Redline presents a stationary red prototype under rain. The front intake is a dark patch across a vertical face. A broad roof, exposed spokes, hard rectangular neon and bright pinprick rain dominate the frame. The slight idle camera move cannot reveal an accelerating car or a trail that stays behind. The existing reflected camera, common clock, orbit input, seeded noise field and scene selector are useful foundations.

The previous live renderer had the following full-frame mean absolute RGB differences from the film, divided by 255. These are exploratory. At frame 168 the old scene faces the camera while the source looks over the wing through smoke. A frame average cannot describe that failure or certify a match.

| Frame | 0 | 48 | 132 | 168 | 252 | 288 | 360 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Previous release | 12.22% | 16.07% | 16.35% | 24.63% | 18.84% | 16.16% | 12.41% |

In the supplied clip the first read is a near-black wedge under a narrow, lacquered scarlet shell. The low camera sees two blade-like running lights, a dark canopy with a white curved reflection, an air scoop and a very high rear wing. The car lights up, launches, spins across a wet apron and returns to its mark. Two moving contact patches leave smoke and curved tracks in the puddles. The lamps color the smoke. The camera rises enough to reveal the circle, then dives to axle height for a close pass. The final car must hold still while the last streak dissipates.

Keep the generated image interactive at any time. The scene must work from a new eye position with time stopped. Source frames, projected subjects, timed image sequences, screen-space replacements of car parts and video playback are excluded from rendering. The only media carried over from the clip is an audio-only conversion of the supplied mix. Keep the clip, cover, embedded identifiers, frame extracts, annotations containing imagery and comparison sheets in private local storage.

### Evidence and working assumptions

- The source is progressive H.264, 800 × 352, square pixels, 25∶11, limited-range BT.709. Stream `0:v:0` contains 361 frames at 24 fps. Ignore the attached JPEG. Use presentation indices 0–360 inclusive. The last image begins at 15.000 s and runs to 361/24 s. The stereo AAC stream declares 481,333 samples per channel at 32 kHz. Decode the declared interval and discard codec padding.
- No focal metadata, camera survey, mesh, tire telemetry, separate audio stems or scene-linear light readings accompany the film. Measure visible projections, timing and displayed color. A single view cannot certify unseen topology, mass, true focal length, tire friction or photometric power. Record those as assumptions. Do not infer a physical error bound from a projected fit.
- Frames where `n % 12 === 7` form a 30-frame holdout. Only the independent evaluator may view or measure them before the candidate is frozen. The other 331 frames are available for calibration. Do not fit pose, masks, exposure, simulation curves or thresholds on held-out results. If any validation image informs an edit, record the loss of independence and identify untouched evidence before making another validation claim.

## Lessons from the first study

The [Ashfall clay review](CLAY-REVIEW.md) found that 63 of 429 individual distances still failed when grouped RMS passed. Intermediate views exposed camera error. Even after all sampled points passed, the armor needed a new construction to get the seams right. Use the same production vertex path and depth test for diagnostics. Keep shell, canopy, lamps, wheel hubs, wing ends, splitter and duct edges separately identifiable. Inspect internal cuts and wet highlights on the shaded pass after locking the camera.

The [scene audit](SCENE-AUDIT.md) asks us to orbit the frozen object, test contact against actual surfaces and trace the same light through paint, road and atmosphere. Apply the VFX field guide's reconstruction, optics, water, motion and visual-review procedures. The local research catalog was useful for comparing geometry fitting, shader, replay and capture options. The installed WebGL 2 stack, FFmpeg, NumPy, SciPy, OpenCV and Playwright already cover the necessary work. A generated single-view mesh would still need its apertures, tire pivots and profiles rebuilt. Use editable sections and measured anchors. No cloud upload or new runtime service is required.

Three local knowledge-base entries informed concrete tests. GDC's *Audio QA Protects Design Intent of Sound as Gameplay Signal* motivates scoring audible cues against the associated action. *Animation Systems Should Preserve Player Agency in Spectacle* motivates a working drag offset during the move and an immediate exit. Sakurai-EN's *Camera and Motion Must Protect Comfort as UX* motivates checking a motionless first frame in reduced motion and an accessible pause control throughout.

## Shot sheet

Use this sequence to detect missing or reversed action. Frame numbers below are calibration inspection points. Measure precise onsets and extrema from the native frames before scoring.

| Frames | Direction and camera | Material, atmosphere and sound checks |
| --- | --- | --- |
| 0–12 | Front three-quarter hero. Nose at lower left, near front wheel right of center, right fin at the edge. | Narrow white running lights become bright beams. Keep the intake dark beneath the glare. Check the engine attack against the first pulse. |
| 24–60 | Low truck left as the car begins to slide. Silhouette remains long and low. | Spin builds on the wheels. Spray fans from the near tire and a red-tinted cloud grows behind the wing. White reflections shorten and spread. |
| 72–108 | Car clears the right-hand garage. Reveal the high road, traffic lights and lane lines to the left. | Smoke peels off the rear contact patches. Retain a narrow bright ground layer beneath the buoyant volume. |
| 120–156 | Pull back and rise. The nose points toward camera near 132, screen right near 144, exposing the opposite flank. | Rear motion draws a curved plume independent of the moving camera. Rim blur, side channel and canopy stripe must survive the turn. |
| 168–216 | Look across the wing and paired rear lights, through foreground vapor and onto the apron. The car recedes and pivots again. | Tail lamps illuminate translucent smoke. Tires, lane paint, old arcs and mirrored white traffic lights alternately disappear and reappear. Check squeal and engine transitions. |
| 228–264 | Wide side drift, then a smaller frontal approach around 252. Drop toward the original low angle. | Concentric tire arcs separate from standing water. Distinct white beams reflect between red bays. Distant smoke remains visible on the left. |
| 276–312 | Side pass, rear close-up near 288, then a very close crossing near 300. Keep the intentional edge cropping. | A red tail streak sweeps across the frame. Keep the moving contact shadow, tire rotation and red spill on the road coherent. Check the passing rush. |
| 324–360 | Front-on around 324, then settle into the opening three-quarter composition by 348. | The streak fades. The low LED strip, dark intake, canopy glint and city beacon re-emerge. Preserve the supplied final impact and last audio tail. |

### Matchmove starting marks

The following top-left pixel pairs identify visible objects in the source. Relative azimuth, camera height and horizon are estimates from a first rigid fit to 29 views. They guide blocking. Use the observed features to score the result. The first fit missed a splitter corner by 27 pixels in frame zero, so do not treat its camera values as a final solve.

| Frame | Relative azimuth | Eye height (m) | Horizon row | Source checks (x, y) |
| --- | --- | --- | --- | --- |
| 0 | 33° | 0.43 | 203 | Near front hub (628,212), rear hub (782,195), scoop (543,89), fin (793,102), nose (300,238), near LED ends (401,220) and (549,208) |
| 96 | 40° | 0.67 | 162 | Near front hub (376,212), rear hub (630,185), scoop (398,101), fin (667,105) |
| 132 | −12° | 1.44 | 85 | Scoop (278,109), splitter corners (145,289) and (466,270), nose (312,257) |
| 144 | −68° | 1.94 | 40 | Opposite front hub (455,257), rear hub (86,224), outer fin (7,122) |
| 168 | −180° | 2.32 | −1 | Rear-facing apex. Paired red tails must be visible below the wing. |
| 192 | −238° | 2.69 | 10 | High trailing view at approximately 15 m range, plume masking wheel contacts |
| 228 | −98° | 2.15 | 60 | Front hub (475,175), rear hub (267,175), scoop (356,115) |
| 252 | −6° | 1.20 | 127 | Scoop (453,128), splitter corners (391,223) and (582,221) |
| 276 | 82° | 0.65 | 175 | Near hubs (326,209) and (700,203), right fin at the crop |
| 288 | 149° | 0.52 | 188 | Wing ends (466,60) and (756,80), inner tails (576,145) and (657,145) |
| 300 | 231° | 0.48 | 195 | Opposite hubs (546,208) and (221,209), near rear arch crest (214,137) |
| 324 | 364° | 0.44 | 203 | Scoop (473,101), front LED outer ends (278,207) and (671,207) |
| 348–360 | 393° | 0.42 | 203 | Recheck the opening marks, including the scoop and both lamps |

Start at about 932 source pixels of focal length. Unwrap azimuth through the close pass. Resolve heading reversal around 186–201 and rapid rotation around 283–305 with observations at most two calibration frames apart. Check the sign of projected angular velocity on both sides of the extrema. Do not draw a short path across the 360° wrap.

Initial local cue measurements give the effects team independent timing checks. In the opening rectangle `x=355…529, y=195…267`, the approximate mean display code rises from 41 at frame 0 to 59 at 5, 90 at 10, 108 at 11 and 117 at 18. On return it falls from 62 at 336 to 53 at 344 and 46 at 360. In `x=739…784, y=118…164`, rear vapor raises green from about 15 through frame 17 to 25 at 20, 40 at 22 and 55 at 24. Use these as initial observations. Once the car moves, follow annotated features rather than fixed rectangles.

The first nine red strip centers in frame 0 lie near (275,110), (320,103), (358,96), (404,89), (457,80), (519,70), (612,55), (691,41) and (773,28). The distant end moves through (393,84) at 96, (667,22) at 132, (509,16) at 228, (459,64) at 252, (360,102) at 276, (329,109) at 288 and (276,110) at 336. Fit fixed points first. Independently compare the beacon top, column foot, bridge railing and road convergence.

## Team and integration order

The table records the implementation and review assignments for the first candidate. Scene integration also owns the specification and release engineering. Matchmove synchronized the lamp contact positions in the effects module. The coordinator performs the independent publication audit.

| Owner | Model | Effort | Files and work | Handoff |
| --- | --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Schedule owners, challenge this plan, preserve the blind set, inspect evidence and decide release status. No implementation. | Baseline, review findings, independent category verdicts and outstanding risks |
| Matchmove | `gpt-6.3-astra` | Max | `redline-motion.js` and private fitting tools. Solve camera, vehicle pose, steering, spin, slip, lamps and history. | CPU and shader projections agree at measured landmarks. Send the floor and light coordinates to the environment owner. |
| Coachwork | `gpt-6.3-astra` | Max | `redline-car.js`. Build parametric indexed surfaces, moving wheels, material groups, paint, glass, contact profiles, clay, mesh and ID outputs. | Multi-angle close-ups, material and group map, triangles and pivot checks |
| Scene integration and lighting | `gpt-6.3-astra` | Max | `redline.js`, `redline-post.js` and `REDLINE-SPEC.md`. Compose the layers, rebuild architecture and wet road, ground the tires, share light sources, handle state and shutter integration, edge filtering and bloom. | Beauty, reflection and breakdown captures at the same poses, GPU state and frame-cost checks |
| Effects | `gpt-6.3-astra` | Max | `redline-fx.js`. Author wheel spray, drift smoke, red light trails, lamp glare, depth occlusion and deterministic replay. | Time-scrub tests, effect isolation and close inspections of the contacts |
| Playback and sound | `gpt-6.2-sol` | xhigh | `site.js`, `site.css`, `index.html`, `stage.js`, `redline.wav` and `tests/redline-playback.cjs`. Generalize transport, sound, keyboard and touch, lifecycle and cache versions. | Existing Ashfall checks plus Redline routing, audio and seek evidence |
| Evaluation | `gpt-6.3-astra` | High | `tests/redline.cjs`, `tests/redline.py`, `tests/redline_marks.py` and independent reference annotations. Capture and score geometry, camera, physics, lighting, effects and audio. Keep raw media private. | Immutable metric definitions, visible-sample counts, worst failures and paired local evidence |
| Release engineering | `gpt-6.3-astra` | Max | Integrate reviewed changes, verify digest coverage in both browser tests, verify `tests/scenes.cjs` and `tests/clay.cjs` load the current stage, ignore `tests/__pycache__`, regenerate just Redline's previews, update README and scene audit, run checks, publish through main and verify Pages. | Candidate revision, deployed asset comparison, live test logs and reproducible report |

Rounds three through five divided work inside the car module to resolve the construction, steering and paint review. Coordination and audit are one role assigned to `gpt-6.3-astra` at Ultra, with no implementation work. Independent evaluation remains assigned to `gpt-6.3-astra` at High.

| Owner | Model | Effort | Additional assignment |
| --- | --- | --- | --- |
| Coachwork | `gpt-6.3-astra` | Max | Rebuild the clamshell, open channels, engine cover, gaps, fasteners, side seals and wheel hardware. Supply the new finish IDs and hardware shader. Verify triangle area, bounds and rain contacts. In round four reshape the wheel housings, add `tests/redline-clearance.mjs` and extend the construction test to both visible front tires. |
| Matchmove | `gpt-6.3-astra` | Max | Fit the new drift path and camera. Integrate wheel spin and load response, independent steering, suspension, the vertex transforms and front spray directions. Add `tests/redline-motion.mjs` and the uniform cubic history reconstruction to the evaluator. |
| Scene integration and lighting | `gpt-6.3-astra` | Max | Develop the fragment shader for lacquer and brushed rims, refine shadows, reflections and sampling. Test the construction with `tests/redline-construction.cjs`. Extend the diagnostic range to the four real new materials, strengthen signed review and preserve all numerical tolerances. In round four refit the older tire grooves, approaching traffic, wet-road lighting and neutral hood highlight. |
| Effects | `gpt-6.3-astra` | Max | In round four recheck plume births against the changed drift path, rebalance lit vapor across the rear and side views, and check the older wake in the wide turn. |
| Release engineering | `gpt-6.3-astra` | Max | Refresh previews and cache versions, rerun the local and live regressions and verify each published module. |

Round five retained the following assignments for the return at 13.5 seconds.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Matchmove | `gpt-6.3-astra` | Max | Adjust eight XZ control positions in the return without changing the heading controls. Verify countersteer direction, rolling error, suspension travel and left versus right rubber visibility. |
| Coachwork | `gpt-6.3-astra` | Max | Reshape the lamp pockets, wrap the light guides into the nose, check the oblique views and repeat wheel clearance. |
| Scene integration and release | `gpt-6.3-astra` | Max | Carry the white reflection over the glass seal onto the hood. Check the angled reflections and preserve parked rain. Include the rain module in both test manifests. Refresh the Redline previews and release through Pages. |

Round six used the following assignments. Playback and the supplied audio conversion carried forward unchanged.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate owners, audit local and live evidence, challenge force balance and the closing pose, and decide publication. No implementation. |
| Coachwork and finish | `gpt-6.3-astra` | Max | Refine the canopy, lamp housings and returns, rear body, intake vanes, lacquer and tire highlights. Check the new mesh, contact samples and wheel clearance. |
| Matchmove | `gpt-6.3-astra` | Max | Refit camera position, bearing, lens and bank at the opening, intermediate turns and return. Retain the fifth chassis path and wheel model. Check the last frame explicitly. |
| Effects | `gpt-6.3-astra` | Max | Rebalance the launch vapor, recirculating plume, lamp scatter, dipped modules and light trail against the new guides. Check five visible event frames. |
| Integration, lighting and release | `gpt-6.3-astra` | Max | Fit the wet-road response in the production renderer, verify the integrated shot, update this specification and cache keys, regenerate four previews, run regressions, publish and verify delivered bytes. |
| Evaluation | `gpt-6.3-astra` | High | Add the supplemental late-turn test in `tests/redline-catch.cjs`. Check the actual rendered wheel response, visibility crossover, motion continuity, width and rejection of deliberately broken cases. Preserve the original scorer. |
| Independent review | `gpt-6.3-astra` | xhigh | Inspect the return without changing code. Challenge the relationship between steering and visible wheel area, test coverage after the close pass and the combined silhouette width. |
| Vehicle dynamics study | `gpt-6.3-astra` | Max | Investigate force-constrained alternatives privately with CasADi and IPOPT. Keep experimental paths and solver dependencies out of the sixth release. |

Round seven separates construction from finish and tests force balance alongside visible motion. The returning owners keep their original model and effort assignments. Scoring, playback and sound retain their earlier assignments. The thresholds and reserved frames stay fixed.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate handoffs, preserve the blind set, inspect local and live output, challenge the solver assumptions and decide publication. No implementation. |
| Coachwork | `gpt-6.3-astra` | Max | Revise the manufactured body geometry, verify part IDs and tire clearance and deliver a mesh that supports rain contact and material inspection. |
| Layered finish | `gpt-6.3-astra` | xhigh | Refine the optical response of paint, glass, flakes and clearcoat under the common environment. Inspect angled and grazing highlights, construction details and filtered motion at native resolution. |
| Vehicle dynamics and camera | `gpt-6.3-astra` | Max | Fit the route under tire-force and moment constraints. Keep wheel phases, body motion, steering and camera registration synchronized. Check the exported browser path against the private solve, including the catch and final rebound. |
| Effects | `gpt-6.3-astra` | Max | Refit headlamp glare and trail falloff, tire spray, vapor and their timing against the new lamp and axle poses. Verify visible events, depth and repeatable seeks. |
| Scene integration, lighting and release | `gpt-6.3-astra` | Max | Resolve reflected-light occlusion and the angular spread of wet pavement. Verify the four display passes, shot controls and ordinary regressions. Update the specification, previews and cache keys, publish the approved build and check public bytes and behavior. |
| Independent evaluation | `gpt-6.3-astra` | High | Review the revised motion and this specification. Challenge the force assumptions, width and wheel-visibility checks, and the interpretation of the charts. Preserve the original scoring definitions. |

Round eight targets the differences found in the signed review of the seventh release. Optics and environment are new assignments. No running worker changed model or effort. Vehicle dynamics, camera, playback and the supplied audio carry forward. New cache keys must leave the calibrated trajectory and projection intact.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate handoffs and audit the candidate. Compare independent live captures, performance and signed review, keep the blind set sealed and decide whether the build can be published. No implementation. |
| Optics | `gpt-6.3-astra` | High | In `redline-car.js`, revise the lamp guides, projector faces, sockets and emitting surfaces. Compare both the visible illuminated tips and geometric endpoints. Preserve the component and material IDs, tire clearance and other construction details. |
| Environment | `gpt-6.2-sol` | Medium | In `redline.js`, refine the skyline, tower, bridge, signs, distant traffic, their light sources and wet reflections. Check line of sight, parallax and exposure in the high turn, low return and parked orbit. |
| Layered finish | `gpt-6.3-astra` | xhigh | In the car shader, fit the overhead and side reflections across the hood, canopy and fenders. Preserve fasteners, dark edges, lacquer and grain. Recheck highlights with the new emitters and surrounding light. |
| Effects | `gpt-6.3-astra` | Max | In `redline-fx.js`, adjust the light streak, glare and attenuation through the wake. Preserve depth at the wing and wheels and the five measured cue frames. Recheck the rear light cores and smoke in motion. |
| Integration and release | `gpt-6.3-astra` | Max | Refit the projected aperture of the wet-road lights to the new optics. Maintain this specification, verify the combined modules and their imports, refresh only the four Redline previews, run regressions, audit staged files, publish after approval and verify Pages bytes and behavior. |
| Independent evaluation | `gpt-6.3-astra` | High | Challenge the combined result and the interpretation of the evidence. Keep the original labels, scales and threshold fixed. Check what the unlit material IDs, sparse projected marks and isolated effects may conceal in the shaded player. |

Round nine follows the signed eighth review. The same workers retain their assigned model and effort. There is no separate environment assignment in this round. The shot clock, audio, player controls, source split, annotations and strict threshold stay fixed.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate handoffs and audit both the candidate and the public result. Require the same chart, signed visual review and blind split. Authorize publication. No implementation. |
| Dynamics and camera | `gpt-6.3-astra` | Max | Fit front cornering response, thrust, steering, body pose and camera together. Update `redline-motion.js` and the independent numerical reconstruction in `tests/redline-force.mjs`. Check the late rim, rack direction, fixture movement and force balance between knots. |
| Coachwork | `gpt-6.3-astra` | Max | Rebuild the upper and lower inlets, engine cover, rear shoulders, wing saddles and diffuser in `redline-car.js`. Inspect their profile in orbit and check each wheel against the indexed chassis. |
| Layered finish | `gpt-6.3-astra` | xhigh | Fit the lacquer, panel reflections and carbon lining to the revised body. Check the side opening, mica and water at rest and in motion. |
| Optics | `gpt-6.3-astra` | High | Refine the light-guide bend, shoulder baffle, emitter visibility and brake current. Check width and endpoints at subpixel offsets and multiple resolutions. |
| Effects | `gpt-6.3-astra` | Max | Split emission by rear tire loss, refit spray transport, decay, streaks and glare in `redline-fx.js`. Retain repeatable seeks, depth ordering and all five cue times. |
| Integration, lighting and release | `gpt-6.3-astra` | Max | Refine lamp aperture, reflection spread and wet asphalt in `redline.js`. Update the specification, cache keys and four Redline previews. Verify the assembled build and stage only its files. On approval publish to Pages and verify bytes and regressions. |
| Independent evaluation | `gpt-6.3-astra` | High | Challenge the fit using active contact forces, inertia perturbations, steering, projected widths and shaded material comparisons. Keep supplemental diagnostics separate from the original score. |

Round ten keeps the existing assignments and adds one shutter study. No running worker changed model or effort. Preserve the original score, steering tests, interactions, audio and blind split.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate the owners and independently audit the release. Check camera and wheel evidence, surfaces, wake movement, playback and timing on Pages. No implementation. |
| Dynamics and camera | `gpt-6.3-astra` | Max | Fit steering, contact forces, the projected rim, wheel centers and shared camera path in `redline-motion.js`. Audit power, rolling speed, brush response and sensitivity at 2,400 Hz. |
| Coachwork | `gpt-6.3-astra` | Max | Shape the curved fenders, bonnet and inset openings in `redline-car.js`. Inspect the exposed tire shoulders throughout the maneuver, check lamp visibility and repeat the indexed wheel sweep. |
| Layered finish | `gpt-6.3-astra` | xhigh | Refit hood, fender, glass and seal reflections to the revised curvature. Check material separation and the stability of highlights in orbit, playback and close views. |
| Effects | `gpt-6.3-astra` | Max | Refit smoke transport and light-trail brightness in `redline-fx.js`. Compare tracked features with the film, recheck frame 312 and preserve five event times. |
| Lighting, integration and release | `gpt-6.3-astra` | Max | Revise wet-road lighting and garage fixtures in `redline.js`. Check reflection coverage with the new viewpoint and plume. Update documentation, cache keys and previews. Test the approved build locally, then publish and verify the public resources and player. |
| Independent evaluation | `gpt-6.3-astra` | High | Challenge the combined fit, including angle assumptions, rim exposure, guide visibility and paint. Leave validation frames closed. |
| Shutter study | `gpt-6.2-sol` | Medium | Investigate separated motion samples at the wheel and front mounts. The trial stopped without a usable artifact. It contributed no runtime code or conclusion on feasibility. |

For release 10b the same `gpt-6.3-astra` Max integration lead owns startup profiling, program compilation, scene switching, regression coverage, documentation and deployment. The `gpt-6.3-astra` Ultra coordinator independently audits the candidate and public playback. No model or effort changed.

Round eleven keeps the existing owners and adds separate optical and adversarial reviews. The assignments below preserve the model and effort of every running worker. An earlier bounded shutter trial assigned to `gpt-6.2-sol` Medium ended without an artifact.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate the assembly, challenge the assumptions independently, sign the comparisons and audit local and public playback. No implementation. |
| Dynamics and camera | `gpt-6.3-astra` | Max | Compare unassisted and assisted paths. Fit the steering and shared camera. Account for wheel torque, load, extraction power and air momentum. Maintain the motion, force, steering, timing and fault tests. |
| Coachwork | `gpt-6.3-astra` | Max | Rebuild the front shoulders, wing, engine cover, tail guides, underfloor seal and outlet geometry. Check visibility, clearance and the moving seal. |
| Optical exposure | `gpt-6.3-astra` | High | Develop and verify the depth and motion filter. Compare against denser shutter integration. Test the first drag step, split view, state restoration and render cost. |
| Effects | `gpt-6.3-astra` | Max | Couple both outlets to pressure and the moving chassis. Check spray, wake and tail guide response under the revised shutter and preserve five event times. |
| Layered finish | `gpt-6.3-astra` | xhigh | Shape paint and glass highlights over the revised panel curvature. Check sparkle, reflected light and canopy transitions in motion. |
| Lighting, integration and release | `gpt-6.3-astra` | Max | Fit wet light footprints, the fixed scuff and fixture housings. Assemble the five revised runtime modules, update cache keys, regenerate the four Redline previews, document results and verify the approved publication. |
| Independent visual evaluation | `gpt-6.3-astra` | High | Compare visible rims, shoulder profile, wing thickness, spray, haze and fixed light registration with the preceding live build and source. Review only. |
| Independent challenge | `gpt-6.3-astra` | xhigh | Test whether projected wheel evidence warrants changing the old sign. Challenge the inferred grip, pressure, body package, outlet coupling, camera and test sensitivity. Conditional clearance covers incremental work only. |

Round twelve preserves the active assignments. The original integration and technical writing lead continues at Max. The wet-road study has a separate optics specialist. No running worker changed models or effort.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and independent auditor | `gpt-6.3-astra` | Ultra | Coordinate release decisions and independently check the assembled renderer, replay, outlet response, measurements and public result. No implementation. |
| Shutter | `gpt-6.3-astra` | High | Remove the jumps between spatial and temporal sampling. Verify the interval partition, rendering cost and optical center. |
| Wet lamp optics | `gpt-6.3-astra` | High | Measure spatial frequency, registration and pool boundaries. Test a finite emitter against the actual road and shared camera. |
| Coachwork | `gpt-6.3-astra` | Max | Rebuild shoulder returns, running light and projector hardware. Check shoulder closure, visible steering, wing section and steering clearance. |
| Effects | `gpt-6.3-astra` | Max | Couple spray beneath the diffuser to the rear guides, tire wake and extraction. Check opacity, travel, timing and draw cost. |
| Layered finish | `gpt-6.3-astra` | xhigh | Inspect canopy corners and hood highlights as the view moves. Preserve the flake response, construction details and lamp openings. |
| Dynamics | `gpt-6.3-astra` | Max | Challenge the front traction assumption, investigate the approach and assess motion and background registration together. Fit the accepted early steering path and distinguish it from rejected alternatives. |
| Integration and release | `gpt-6.3-astra` | Max | Build a deterministic shutter regression and challenge the early steering and wheel phases in the CPU and WebGL tests. Integrate the approved modules, update cache keys and Redline previews, maintain this record and verify local and public releases. |
| Rubber | `gpt-6.2-sol` | Medium | Refine tread grooves, shoulder sheen and wear in wheel coordinates. Check their behavior under the shutter without changing geometry. |
| Independent visual evaluation | `gpt-6.3-astra` | High | Compare parts, apertures, smoke, spray, reflections and fixed photographic marks. Challenge apparent gains against small samples and boundary sensitivity. |
| Independent physical review | `gpt-6.3-astra` | xhigh | Challenge approach steering, rolling speed, tire force allocation and phase continuity. Compare the alternative trajectory separately from the final fit. |
| Camera study | `gpt-6.3-astra` | xhigh | Investigate the conflict between rigid fixture registration and the camera path with the existing vehicle kinematics. The study is separate from the released camera. |

Round thirteen keeps all ongoing assignments and their effort levels. The camera study now contributes the shared return path. No running worker changed model.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate and independently audit the assembly, photographic comparisons, live player and release decision. No implementation. |
| Camera | `gpt-6.3-astra` | xhigh | Fit the shared camera path, fixed beacon and rail observations. Measure speed, direction, fixture registration and sensitivity. |
| Launch motion | `gpt-6.3-astra` | Max | Fit the sprung-body response, bound its stroke, check pressure and power and preserve the planted wheels and trajectory. |
| Coachwork | `gpt-6.3-astra` | Max | Build the roof intake, carrier and duct returns. Check glazing and wheel clearance, hardware, shoulder and aperture. |
| Wet optics | `gpt-6.3-astra` | High | Revise the ground reflection and glare for the moving lamp and camera. Verify pool boundaries, color and viewing-angle sensitivity. |
| Layered finish | `gpt-6.3-astra` | xhigh | Refine lacquer, metallic grain and light from the lamp housing across the lift and closing views. |
| Effects | `gpt-6.3-astra` | Max | Adjust the spinning wake, low mist and illuminated trails. Verify opacity, motion, depth order and cues. |
| Independent physical review | `gpt-6.3-astra` | xhigh | Audit forces, energy, center-of-mass sensitivity, accumulator and clearances. |
| Independent visual review | `gpt-6.3-astra` | High | Compare calibrated frames and motion, challenge the visibility and photometry claims and inspect regressions. |
| Integration and release | `gpt-6.3-astra` | Max | Integrate the approved modules, write the launch and tower regression, maintain the specification, refresh previews and verify local and public builds. |

Round fourteen retains the existing assignments. No running model changed. The coordinator and auditor remained a single role.

| Owner | Model | Effort | Assignment |
| --- | --- | --- | --- |
| Coordinator and auditor | `gpt-6.3-astra` | Ultra | Coordinate, audit the combined scene and review live evidence. No implementation. |
| Vehicle dynamics | `gpt-6.3-astra` | Max | Fit signed front slip, examine combined force and wheel phase, and check motor and grip limits. |
| Independent physical review | `gpt-6.3-astra` | xhigh | Reconstruct the command and audit forces, activation masks, loss and sensitivities at 4,800 Hz. |
| Surroundings | `gpt-6.2-sol` | Medium | Study the elevated road, rail and traffic light reflections during the high turn. |
| Layered finish | `gpt-6.3-astra` | xhigh | Restore the moving reflection at the windscreen edge and inspect side occlusion. |
| Coachwork | `gpt-6.3-astra` | Max | Refine fender curvature, nose and blade intersections, edge radii and the intake opening. |
| Wheel optics | `gpt-6.3-astra` | High | Fit the steered front disc and wet rubber response. Verify the motion of port detail and reflected light. |
| Effects | `gpt-6.3-astra` | Max | Review shape, transport, illumination and cost of the wide plume across the spin. |
| Independent visual review | `gpt-6.3-astra` | High | Examine competing explanations for visible changes, residuals and regressions. |
| Integration and release | `gpt-6.3-astra` | Max | Verify signed control, motor work, unwrapped angle and real WebGL uploads. Integrate approved modules, update this specification and verify delivery. |

### Integration sequence

1. Freeze the source split, shot clock, units, landmarks, component IDs and pass numbers. Capture the previous release. Write reference observations independently of the renderer.
2. Matchmove and coachwork agree on anchors before fitting. Build the shell, environment, effects, playback and evaluator in parallel against the contracts below. Keep changes within assigned files.
3. Lock projection with clay and the background grid first. Inspect the dark openings and contacts. Add direct and reflected light. Add wetness, secondary motion and atmosphere. Verify the mix and replay after the integrated frame cost is known.
4. Run calibration checks and review shaded comparisons before opening the blind set. Freeze the candidate and evaluator revision. Reject missing evidence, wrong timing and visible cheats even when the associated scalar scores look good.

## Shared runtime

`stage.select(3)` must still load lazily in the existing WebGL 2 context. From 10b onward, `await createRedline(gl, field)` returns the draw function `(time, x, y, pass, energy, controls)`. Use `controls.shot >= 0` for the directed shot in seconds, including zero. Absent or negative values select the freely orbitable exhibit. With no input, the directed camera must exactly reproduce the fitted projection at 800 × 352 and 1600 × 704. The exhibit starts from `redlineMotion(0)` with `motion.directed=false`, responsive framing, parked vehicle, live rain and a moving reflected key. Explore uses the same pose and running clock. User yaw and pitch offset the eye around the pivot. Prevent the eye passing through asphalt. Clamp only interactive offsets, never the calibrated frame.

- Right-handed coordinates in meters. Asphalt is `y=0`. The car points along +Z, with +X nearest the opening camera. Positive yaw turns +Z toward +X. Use radians. A positive wheel spin rotates +Y toward +Z around X. Use one consistent local-to-world transform for meshes, emitters, tire paths, shadow and lamp endpoints.
- `redlineMotion(t)` returns `{car, yaw, camera, target, lens, center, steer, spin, wheelSpin, slip, lamp, brake, pan, tilt, bank, shotTime, directed, track}`. Camera, target and chassis positions are world triples. The normalized center has two entries and wheel spin has four. Lens is in frame heights. `project(motion, world)` returns top-left reference pixels. `carToWorld(motion, local)` returns a world position. Keep spin and yaw continuous across complete turns. `wheelSpin` follows IDs 14–17. `spin` is rear mean only. Keep front tires planted during the initial rear burnout. `slip`, `lamp` and `brake` run from zero to one. The base LED strips remain visible at zero.
- `installMotion(gl,u,motion)` binds `motionGLSL` for each draw, including reflected layers. Supply `camera()`, `basis()`, `center()`, `lens()`, `project(world)`, `carToWorld(local)`, `worldToCar(world)` and `carBasis()`. `track[96]` contains successive `vec4(car.xz,yaw,slip)` values at 0.1 s intervals. Use absolute birth times and cubic interpolation in `history(ageSeconds)`. Clamp poses at both endpoints and suppress emissions before their birth. Reconstruct the same rear-wheel contact at two later times to within 1 cm. Rebuild from absolute time so a direct seek, reverse scrub and sequential play reach the same state.
- `carLayer(gl,scene,lighting)` returns one layer descriptor with `vertex`, `fragment`, `reflect:true` and `draw(gl,small,pass,u)`. The scene string includes motion GLSL. Lighting supplies `vec3 panels(vec3 worldPos,vec3 worldReflection)` in linear values. The integrator binds motion before invoking every draw, including fullscreen draws. Bind and release the car VAO. Explicitly set depth, blend and write state for transparent layers. Leave the shared context ready for the other six studies.
- `track[2]` is the knot at `floor(10 × shotTime) / 10`. Indices 1 and 0 are the two newer knots. Higher indices move into the past. Clamp history ages to 0–9.1 s. JS and GLSL use the same uniform cubic B-spline, identified by `trackSpline`. Steering history in `rack[96]` follows the same convention. `frontSteer(age)` returns the two front angles. The `directed` integer uniform and `shotTime` float identify the pose clock. The standard `time` uniform continues to run for rain and tap pulses on a parked car.
- The pose also supplies `wheelSteer` for wheels 14 and 15, `suspension` for pitch, roll and heave and the history fields above. Use `axleToWorld`, `worldToAxle` and `axleBasis` for wheels and asphalt contacts. Use the sprung car transform for panels, lamps and rain on the shell. `sampleOffset` is zero for all diagnostic views. Only final exposures supply subpixel offsets through `sampleX` and `sampleY`.
- `fxLayers(gl,scene,lighting,contact,car)` in `redline-fx.js` returns an array of the same descriptors. The fifth constructor argument is the vehicle layer. Redraw its VAO for smoke depth so the volume ends at the visible metal without a cross-framebuffer depth blit. The optional fifth draw argument is the current motion, so effects can use `draw(gl,small,pass,u,motion)`. Coachwork exports `roofContacts(512)` as the contact argument, a JS array of objects with three-number `position` and `normal` arrays in car space. Sample the highest visible triangle by barycentric coordinates, skip holes and upload once for rain. Verify a hood, canopy, wing, arch and an empty-space rejection.
- Keep the shared GLSL preamble in `createSpace`, which supplies `#version 300 es`, high precision, `field`, state uniforms and the fragment-only `before()` helper. Append the scene and lighting strings only once per shader needing them. Build programs once at selection. Use a per-scene closure for the current motion. On each draw sample motion once, apply a tap to `motion.lamp` as `max(lamp, 3 exp(−5 age))` for nonnegative age, and pass the same object to every layer. Orbit comes through the existing `orbit` uniform. Leave the directed light independent of cursor hover.
- Draw the environment, skid ribbons, car and then the ordered effects array. Wrap each layer's `draw(gl,small,pass,u)` to call `installMotion` on the active program before the layer. Fullscreen layers without a draw function need the same binding and `drawArrays(TRIANGLES,0,3)`. Check active uniform names including `track[0]`. Skip optimized-out locations. Keep the noise sampler on unit 1 and the mirror on unit 3. Reset VAO, depth mask and blending on layer exit.
- Reuse the `createSpace` half-size mirror and seeded volume field. The mirror never samples its own color target. Use the real camera mirrored around asphalt and exclude the receiver. In Split, render the full-width final exposure and then scissor the clay pass to the left. This preserves the neighbors used by the final image at the seam. Use consistent transfer functions at the reflection boundary. Check black levels and strip intensity for a double tone curve. Do not apply display correction to IDs.

| Pass | Required result |
| --- | --- |
| 0 | Complete lit scene |
| 1 | Untextured clay under a neutral light, preserving openings and self-occlusion |
| 2 | Effects, including water, glare, spray and smoke against a subdued scene |
| 3 | Clay left and final right at the same instant. Reflected color must remain identical to pass 0 on the right. |
| 4 | Actual mesh edges with depth. Hide weather and glare. |
| 5 | Evaluation only. Opaque RGB bytes `[1,material,component]` on the car, black elsewhere. Preserve the production pose, surface and depth test. |
| 6 | Evaluation only. Black background and black depth-writing car. Composite visible smoke in white with the ordinary opacity, order and occlusion. No glare, film curve, reflection, rain or streak. Pair this density image with the simultaneous color pass. |

Material IDs 1–9 are paint, glass, rubber, rim, carbon, intake, front LED, rear LED and metal. IDs 10–13 are seals and witness marks, machined steel hardware, carbon duct lining and the cavity interior. Component IDs 1–13 are central core, canopy, scoop, front fenders, nose, sidepods, rear fenders, tail, wing, splitter, diffuser, front lamps and rear lamps. IDs 14–17 are front +X, front −X, rear +X and rear −X wheels. Within each wheel ID reserve material 9 for the central lock so the detector can isolate that hub.

## Construction and simulation

### Camera and physics

Fit the horizon, converging neon, lane edges, bridge, beacon and columns independently of the moving body. Resolve the remaining scale ambiguity with wheelbase. Use a single rigid shell and a smooth camera curve. Check reprojection between keys and at heading reversals. Fit repeated viewpoints together. Do not move the entire city with the car. Preserve the natural perspective changes when the lens drops near the road.

In the sixth fit the opening camera offset from the chassis is `(2.59654, 0.43115, 6.00470)` m. Pan is 0.561826 rad, downward pitch −0.017210 rad, optical roll −0.003132 rad and focal length 976.71 source pixels. The plane of the garage strip is `z = 0.4834386 x − 14.56444` m, with height `3.840 − 0.00497 x` m. A small bank angle around the optical axis corrects the relative tilt of the axles during the drift. These values supersede the starting estimates above. Check the center of each lit segment independently of the vehicle at different ranges.

Estimate the velocity of each contact from adjacent world poses, including the angular contribution from yaw. Resolve into the rolling direction and its lateral normal. For rolling tires, angular speed follows forward speed divided by radius. During burnout, use excess tread speed and lateral velocity to drive slip. Countersteer the front axle. Use continuous spin, phase-stable spoke blur and anchored contact shadows. Compare wheel speed, slip angle, spray, smoke and changing marks together. The reconstruction fits the visible trajectory. Friction and engine torque cannot be recovered uniquely from the images.

The handling review for the third through sixth fits follows [Stanford’s drifting dynamics study](https://ddl.stanford.edu/publications/thesis/dynamics-and-control-drifting-automobiles) in considering steering, drive and lateral force together. The fitted chassis path is a uniform cubic spline. Sample contact velocity from both translation and yaw. Feed the front axle’s cross velocity to a rate-limited steering rack. Compute separate inside and outside angles from Ackermann geometry. At 240 Hz, integrate front roll from each wheel’s longitudinal velocity. Integrate rear spin from drive torque, braking, differential coupling and combined slip with load transfer. Use filtered tire dissipation for the smoke source. The damped shell moves relative to the planted wheels.

Check both directions of countersteer, stationary fronts at launch, rear wheel overspeed, front scrub, rates, contact height, splitter clearance, settling and suspension travel at 120 Hz. These tests bound the fitted stunt’s behavior. The assumed 1,120 kg mass, 0.40 m center-of-gravity height and 0.84 friction coefficient have no independent telemetry. The path and heading are constrained by the shot. This is not a predictive vehicle simulator.

The fourth fit reached about 9.03 m/s² near frame 312. The fifth reaches 8.73 m/s² near frame 322. An elementary wet-grip estimate with the chosen coefficient gives only 0.84 × 9.81 ≈ 8.24 m/s². The fifth path exceeds that estimate by about 0.49 m/s². Torque and tire forces inform wheel motion and spray, while the fitted path determines chassis motion. Inferring unmeasured downforce to close that gap would give a false impression of certainty.

**Force imbalance in the sixth fit.** The sixth candidate preserves the route in [0ead5c6](https://github.com/mcbradd/openember-lookbook/commit/0ead5c6). A separate 240 Hz audit differentiated its position, yaw and rear wheel angles, resolved velocity and acceleration into vehicle axes, and reconstructed rear tire forces using the same slip and load assumptions. With zero aerodynamic forces, the residual horizontal force required at the front axle is the vehicle mass times acceleration less the combined rear contribution. Compare its magnitude with the inferred front normal load multiplied by 0.84.

- At this sampling rate peak planar acceleration is 8.75 m/s². It exceeds the simple 8.24 m/s² bound for 1.56 seconds in total. The ordinary 120 Hz regression samples the same path and measures 8.73 m/s².
- The required front force divided by front normal load exceeds 0.84 for 4.15 seconds and reaches 1.52 at frame 192. Even a perfect projected path cannot establish force balance. These estimates describe the fitted model under the stated assumptions. The film supplies no measured tire loads.
- The next dynamics fit must constrain the balance of horizontal forces and yaw moments, positive wheel loads, combined tire grip, torque, rolling speed, steering and suspension together. Replay the result on a finer time grid and rerun the original visual checks. Report the duration and peak of every force violation separately.

The private study uses CasADi 3.8.2 with IPOPT. [CasADi's optimal control guide](https://web.casadi.org/docs/#optimal-control-with-casadi) describes how to impose continuity across time intervals and check integrated dynamics. [Porsche's description of the 919 Hybrid](https://newsroom.porsche.com/en/motorsports/porsche-motorsport-fiawec-919-hybrid-technology-lmp1-race-car-12724.html) illustrates a rear combustion drive with electrical assistance on the front axle. That architecture is one possible assumption to investigate. It cannot establish the reference car's drivetrain or increase available tire grip by itself. The sixth candidate used the prescribed trajectory. The seventh fit applies explicit grip limits as described below.

**Seventh fit and force checks**

The seventh fit uses the same offline solver to optimize the vehicle’s position on the road, yaw, steering rack, two rear slip controls and lateral force distribution on equal-time cubic intervals. During the first second the front wheels hold the car while the rear tires spin under power. Both front steering angles stay negative from frame 276 through frame 327 and turn positive at 328. The rack is close to neutral at 336 and centered at rest by 348. Use actual sample times to distinguish a zero crossing, a stationary wheel and a change of visible tire area.

The offline solve assumes a mass of 1,120 kg, center-of-gravity height of 0.40 m and yaw moment of inertia of 1,450 kg·m². The center of mass sits 0.235 m forward of the axle midpoint, putting 57.16% of static load on the front. The radius of gyration is 1.14 m. Each wheel assembly has 1.65 kg·m² of rotating inertia. There are no aerodynamic forces. A common friction coefficient of 0.84 bounds the magnitude of each contact's horizontal force divided by its vertical load. The rear tires share available grip between lateral scrub and longitudinal slip, with a soft transition over 0.78 m/s. The front wheels roll with no prescribed overspeed. Independent front motor and brake torques and a fitted split of lateral force provide the remaining thrust and yaw moment. Compare these assumptions with the drivetrain example above. The clip supplies no measured mass, inertia, motor layout or force traces.

The camera uses an off-axis pinhole projection. A bounded moving crop shifts the principal point consistently for all layers, the mirror and the CPU projection. Evaluate the same world fixtures during the turn to expose motion hidden by this extra degree of freedom. The browser evaluates the fitted curves and analytic derivatives. Wheel phase and filtered tire dissipation use a 240 Hz step. Body springs respond independently of the planted contact points. A uniform cubic history sampled at 10 Hz drives the GPU wake. The offline optimizer is absent from the browser. The car follows the fitted maneuver, and viewer input orbits the camera.

Run `node tests/redline-force.mjs` against the same exported motion used to render the shot. Differentiate the exported signals at 2,400 Hz and check all four loads, force and yaw balance, tire utilization, motor and brake torque, power, work and energy, including between controls. Through release 10b, the per-wheel grip margin was `0.84 − hypot(F_long, F_lat) / F_normal`. A small positive margin depends on the stated assumptions and sampling resolution. It cannot establish reserve grip on a real road. Compare the power used to accelerate rotating assemblies with contact dissipation and braking. Report any positive work generated by a tire and the remaining energy mismatch. Keep these engineering checks separate from the original 62 photographic tests.

**Tire response remains an assumption.** A friction circle tests whether the horizontal force could fit inside the available grip. The sign of contact work tests whether a sliding tire dissipates energy. Many force vectors can satisfy both conditions. A tire law must also predict a force from the measured slip angle, longitudinal slip, vertical load and cornering stiffness. [Goh, Goel and Gerdes, sections 2.2–2.3](https://ddl.stanford.edu/sites/g/files/sbiybj25996/files/media/file/marty_avec2018_fullpaper_0.pdf#page=2) model the front steering response separately from the fully sliding rear contact. [Hsu, chapter 2, page 38](https://ddl.stanford.edu/sites/g/files/sbiybj25996/files/media/file/2009_thesis_hsu_estimation_control_of_lateral_tire_forces_0.pdf#page=57) explains how drive or braking consumes part of the same contact capacity. Front motor assistance can satisfy a required thrust or yaw moment within the bound while leaving an implausibly weak steering force.

At frame 210 in releases seven and eight, one front tire moved sideways at 1.79 m/s and rolled at 5.14 m/s. Lateral force was only 0.0049 times normal load, with almost all of the 0.84 friction budget unused. Check this by resolving each front wheel force along and across its rolling direction. Plot lateral force divided by normal load against slip angle, grouped by drive or brake force and speed. The ninth fit adds a penalty for departures from a coupled front tire response. Inspect the peak discrepancy as well as the mean.

### Vehicle

The first candidate had 93,782 indexed car triangles. The second had 59,302 vertices and 99,388 triangles. The third has 117,668 vertices and 185,098 triangles with 32-bit indices. Its measured bounds are 5.173 m long, 2.307 m wide and 1.157 m high. All use 512 mesh-derived rain contacts. The design anchors below include the 0.032 m ride-height reduction following the wheel review. The mesh is built from profiles on the original datum and then lowered. Apply the offset once to chassis points, light emitters and rain contacts. The garage stays fixed. If fitting requires changes, update every dependent anchor before comparing.

| Feature | Car-local position or extent |
| --- | --- |
| Wheels | Centers `(±0.982, 0.348, ±1.64)`, radius 0.348, outer faces at `x=±1.125` |
| Body and splitter | Maximum sides `x=±1.14`, nose `(0, 0.240, 2.640)`, splitter tip `(0, 0.058, 2.690)` and corners `(±1.046, 0.061, 2.505)` |
| Fenders | Front crest `(±0.995, 0.769, 1.622)` and rear crest `(±0.970, 0.793, −1.625)` |
| Scoop and wing | Scoop top `(0, 1.141, −0.015)`, roof `(0, 1.047, −0.250)`, fin corners `(±1.120, 1.157, −2.477)` |
| Headlamp blades | Each runs from `(±0.437, 0.311, 2.534)` to `(±1.026, 0.365, 2.305)` |
| Taillamps | Each runs from `(±0.293, 0.699, −2.458)` to `(±0.990, 0.667, −2.353)` |

Loft a depressed central nose between broad front arches. Give the front cavities real returns, guide vanes and a razor-thin projecting splitter. Open an undercut channel between front and rear wheel pods. Separate the canopy, roof intake, dorsal line, wing supports, rear light recess and diffuser. Build tire shoulders, dark hubs, sidewalls and a turning assembly. Test the underside, far-side arches and fin supports from behind and above. Preserve track width across turns. Wet beads belong in object coordinates. Reflected strips slide over them as the viewer moves.

Layer a sharp dielectric highlight over a darker scarlet base. Reduce the base contribution at grazing incidence as clearcoat reflection increases. Separate glass, metal, deep rubber and carbon roughness. Use the [Khronos clearcoat model](https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/2.0/Khronos/KHR_materials_clearcoat/README.md) as a lighting reference. Initial frame-0 display RGB checks include dark hood near (85, 0, 1), near fender (113, 0, 2), lit hood (165, 65, 69), glass (7, 5, 6), tire (16, 8, 10) and LED (241, 240, 244). These are inspection points, never per-frame replacement colors.

Use [Racecar Engineering’s prototype construction photographs](https://www.racecar-engineering.com/cars/porsche-919/) to check how a real panel turns into a duct and how removable covers meet the shell. Keep the supplied design. Sculpt the raised central fairing between the open front channels. Give it a separate lip, support surfaces and access hardware. Inspect the return under the lip, the rear engine cover and its vents, side glass seal and make-up of the wheel cooling slots from oblique views. The actual seam must interrupt the reflected light. Geometry and hardware seen from unseen angles are an interpretation.

The [VRED metallic car paint reference](https://help.autodesk.com/view/VREDPRODUCTS/2025/ENU/?guid=VRED_Truelight_Materials_Metallic_Carpaint) distinguishes pigment, metallic flakes, clearcoat and orange peel. In this shader the dark red pigment carries the body color. The flake layer samples broad reflections through a tinted binder. A separately perturbed clearcoat sees sharper neutral sources over that color. Seed the fine surface in object space and filter the detail as it falls below a pixel. Break the highlights at gaps and catch light on fasteners. Water changes the lobe width independently. Inspect neutral glints, colored shadow and black returns in motion. This artistic approximation includes fitted reflector shapes and model-space bevel accents. It has no measured paint sample or spectral calibration.

### Location and light

Build the concrete deck, stained fascia, inset openings, uprights and interrupted red luminaires in world coordinates. On the opposite side, stage a guardrail, elevated road, overhead signs, distant traffic, a red beacon tower and separately layered buildings softened by distance. Model the painted lane separators, hatched taper and continuous wet road beyond the turn. Source the paint reflections, road reflections and red smoke spill from the same lamp positions. Keep bright details sparse against the black skyline.

The ground needs dark aggregate, fine directional ripples, wet patches, tire contact occlusion and curved rubber marks. Vary roughness and perturb reflected coordinates with the same world-fixed normal field. Break long vertical white and red reflections without detaching them from their sources. Preserve the broad black underside of the car and avoid a second bright upside-down body. Wheel marks remain in place when the car moves, dim reflections locally and fade with age.

For the sixth fit, vary the apparent aperture of the running lights, beam slope, longitudinal and transverse spread, reflected energy and roughness in the actual WebGL renderer. Compare support, mean, contrast, boundaries and channel error across calibration views. Optimize one shared response using the physical lamp endpoints, lateral bearing, eye height, range and lamp state. Use a wider scattering term around the reflected brake lights and evaluate the garage strips where the reflected ray meets the facade. No per-frame correction table or source texture enters the renderer. Recheck from free orbit, with rain controls and flash, after each camera fit.

Use four sparse ribbons on the plane, emitted on a fixed temporal grid. Each vertex reconstructs a past wheel path and projects it through today's eye. Offset the edges perpendicular to the path with fading and slip at each endpoint. Skip future and zero-length segments. This costs a small number of vertex samples per segment and avoids a 96-sample history loop for each road pixel. Test in a high fixed view while scrubbing forward and backward. Existing arcs must retain the same location at later times. Existing water rings are anchored in world space independently of the fresh tracks.

### Atmospheric effects

Birth spray at moving tires and rain contacts. Keep coarse rain subordinate to the source's wet sheen. Ground impact children move along ballistic arcs under gravity and terminate at the next surface. Water down glass follows projected gravity. Catch streaks at the seal. In Explore, vary wetness and rain direction, sweep a highlight with the pointer and flash the headlights on tap.

Emit a low dense wake and rising, expanding lobes at both rear contact patches. Reconstruct the emitting pose at each birth time. Carry part of the wheel velocity outward, then apply drag, lift and a seeded world-space turbulence field. Tint by nearby red bays, brakes and headlights. Older volumes remain in world space. Depth-test against the body and road, attenuate through thickness and check overlaps around the wing. Keep highlights narrow at the lamp and scatter more broadly into wet air. Sweep the red streak along prior taillamp positions with a short fading exposure. It must turn with the car and change when the eye moves.

Use separate exposure envelopes around frames 156–168 and 288–324. Sample each lamp endpoint at subframe intervals over the previous fraction of a second, join the points into a tapered ribbon in world space and modulate by brake, velocity and age. Inspect the bright pass around frame 300, the trailing edge at 324, and extinction by 348. Keep the two light guides separate. Check the nearest wheel, wing endplate and body for incorrect light showing through them.

Profile overdraw at 168–216. If needed, reduce the resolution of the low-frequency smoke alone and preserve depth-aware silhouette edges. Keep drops and crisp lamps full resolution. [GPU Gems 3, chapter 23](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) describes the depth and reconstruction tradeoffs.

### Exposure and device budgets

`redline-post.js` samples one instant for ordinary playback and Explore. On supported devices a centered subpixel grid smooths thin lamps and seams. Use four positions below 480,000 pixels, two below 1.7 million and one beyond. In the directed turns between frames 121 and 171 and between 244 and 331, integrate three freshly rendered views over up to 1/76 s. The close pass at frames 280–319 uses a 1/48 s shutter with eleven, seven or three samples at those same resolution thresholds. Sample the midpoint of each equal time interval, easing the shutter at the turn boundaries. Recompute the camera, car, reflection, tracks and smoke for every sample. Average the opaque RGB8 results without reading the previous frame. This display-space approximation can leave discrete steps at high speeds.

The multi-sample path recognizes GeForce RTX, Radeon RX and Apple M2–M9 renderer strings. Other or masked renderers and coarse pointers keep one sample. A final tangent filter smooths silhouette edges. A small cross filter reduces isolated sparkle. Three levels of highlight diffusion soften wet lights. Clay, effects, wireframe and both diagnostic passes bypass exposure and bloom. Verify identical right-hand Split pixels, context state, non-empty smoke and component masks, and the same frame after seek, resize and scene switch.

### Playback and sound

Provide **Play shot** on the Redline hero and resolve `?shot=redline` on load. Keep `#redline` available for the exhibit and preserve Ashfall's independent 240-frame endpoint. Set seek to 0–360 with step one and display the last frame at 15.00 s. Pause on scrub. Arrow keys advance one frame on the focused slider. Reset the drag offset and clock on replay. Escape and exit restore the exhibit. Reduced motion starts paused. Give the shot its 25∶11 aspect on narrow screens without cropping away the car, and keep the controls, focus rings and safe areas clear. Offer saved still passes if WebGL 2 is unavailable.

Convert only the supplied stereo mix to 16-bit PCM WAV at 32 kHz, exactly 481,333 samples per channel. Include the engine, tire, air, score and final impact already in that mix. Strip video, picture, chapters and source metadata. Start with sound on. If the browser blocks autoplay, continue the visuals and enable audio on the next play or sound gesture. Preserve an explicit mute for the session. Leave the separate historical reel untouched. Handle load failure without freezing the transport.

Use one elapsed-time origin. When audible, schedule a looping source at the seek offset and derive image time from the same clock. On pause, seek, replay, hidden tab, scene switch, modal or exit, stop the previous source and invalidate pending asynchronous starts. Do not let the clock drift during a slow frame. Hold frame 360 through the last 1/24 s of sound, then wrap picture and sound together. Compare timestamps against [Web Audio buffer scheduling](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start) and [estimated device output time](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp). An estimated output timestamp cannot prove speaker-to-screen latency.

## Acceptance and release

### Measurement procedure

Freeze the labeled points, visibility flags, region boundaries, event intervals and denominators independently of the generated imagery. Reference coordinates are top-left source pixels. Decode BT.709 limited-range video to full-range RGB once. Capture the unmodified production stage at the same instants and aspect. For IDs use nearest-neighbor mapping or measure coordinates directly at 2× and divide by two. For beauty, area-average any 2× capture to the source resolution. Never align, warp, crop, grade or time-shift the render after capture to improve a score.

Use FFmpeg `-map 0:v:0 -vf "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24"` on the private clip. Split frames by their original presentation index. Do not renumber after filtering. A capture manifest records the source digest privately, candidate revision, served asset digests, browser and renderer, frame numbers, controls and dimensions. Reject an incomplete sequence, stale files, invalid pixels, unexpected dimensions, shader errors, swapped channels and empty required masks. Never infer success from an absent file or NaN.

For each observation report `100 × absolute error / reference scale`. Use Euclidean distance for two-dimensional features and perpendicular error for a line or outline. Record per-region RMS and individual maximum. The category fails if **any required result reaches 5%**. Report counts, median, p95, worst frame and region, units, uncertainty, missing detections and exclusions. Show calibration and blind scores separately. Omit only features independently marked invisible or indeterminate in the source. An expected feature missing from the render fails. Material ambiguity or insufficient coverage cannot earn a passing category.

| Category | Checks and fixed scales |
| --- | --- |
| Models | Visible left and right edges at multiple heights, canopy arc and rake, nose apex, intake seam, wheel centers, wing ends and lamp endpoints. Scale by the visible annotated span of the corresponding part or assembly. Score separated sides independently. Check a second angle and shaded interior contours. |
| Effects | Compare visible source and render envelopes for tire spray, low and rising smoke, headlamp halo, red streak and wet reflection breakup. Measure lobe extent and location relative to the marked effect span. For apparent density compare normalized luma contrast in each marked region. Measure births and fade times against the individual event duration. |
| Sound | Compare decoded stereo samples at 32 kHz per channel against the declared source interval, accounting only for codec padding. Require the converted asset to match its normalized PCM reference. Compare per-window RMS, peaks and transient timings. Check browser playback separately. A/V offset must be below one frame and below 5% of the corresponding cue interval. |
| Physics | Trace projected wheel contacts, observed car travel and arc radii against the measured visible path. Measure heading reversals and slip onsets against each maneuver's duration. Include contact-to-spray separation and stationary marks. Flag floating wheels, ground penetration, pre-emission or time-dependent drift. Label hidden forces unobservable. |
| Camera control | Compare car center, size, framing, horizon, fixed architectural anchors, vanishing directions and parallax through approach, rise, side pass and return. For frame positions use the corresponding image axis, for subject size use its annotated span, and for timed turns use the individual move duration. Test free offsets, seek and exact reset independently. |
| Lighting | Compare RGB and BT.709 luma in locked local masks on red paint, canopy, dark ducts, white lamps, red neon, lit smoke and corresponding reflected bands. For each channel and mask use mean absolute display-code error divided by 255. Measure highlight position and reflected length against their annotated spans. Inspect clipped whites, contrast, hue, texture, flicker and reflection alignment at speed. |

Inspect all key poses and their transitions in synchronized full-resolution comparisons. At a fixed time orbit to side, rear and above. Look for cards, missing backs, detached wheels, glass decals, highlights glued to the eye, light leakage, popping, wrong skid direction or a smoke curtain that follows the lens. Repeat a direct seek after a slow frame, resize, reverse scrub and replay. Validate that user controls affect the expected layer and passing scenes still render correctly after a switch. A convincing one-frame match cannot substitute for continuous motion.

Challenge the scorer using copies of calibration evidence. Offset an annotated hub by 6% of its region, shift a turn beyond its timing limit, erase a smoke bank, move a light bar, force identical camera matrices, freeze one wheel path and replace the decoded mix with silence. Each corresponding test must fail. Also check a perfect synthetic fixture and the strict boundary at 5.000%. Report which checks are automated and which rely on signed visual review.

### Publication checks

From the checkout root, run `python -m http.server 8241 --bind 127.0.0.1` in a separate terminal. The browser tests use Playwright, Chrome, Firefox and WebKit. The scorer uses Python, NumPy, OpenCV and FFmpeg. The following PowerShell example assumes the local dependency directory and a fresh private evidence folder. Set `REDLINE_REFERENCE` to the original clip’s absolute path outside the repository. The independent evaluator freezes `REDLINE_HOLDOUT` before the first score. The default private label path is `.git/qa/red-eval/holdout.json`.

```powershell
$env:NODE_PATH = (Resolve-Path .git/qa/node_modules).Path
$env:SITE = 'http://127.0.0.1:8241/'
$env:SHOT = 'redline'
node tests/scenes.cjs --capture
node tests/ashfall.cjs
$env:EVIDENCE = Join-Path (Resolve-Path .git/qa) ('regression-' + [guid]::NewGuid())
node tests/clay.cjs
python tests/fit.py $env:EVIDENCE --strict-points
node tests/viewports.cjs
node tests/compat.cjs
node tests/redline-motion.mjs
node tests/redline-force.mjs
node tests/redline-clearance.mjs
node tests/redline-construction.cjs
node tests/redline-catch-cpu.mjs
node tests/redline-timing.mjs
node tests/redline-exposure.mjs
node tests/redline-camera.cjs
node tests/redline-catch.cjs
node tests/redline-startup.cjs
python tests/redline.py --self-test
$env:EVIDENCE = Join-Path (Resolve-Path .git/qa) ('redline-' + [guid]::NewGuid())
node tests/redline-playback.cjs
node tests/redline.cjs
python tests/redline.py --capture $env:EVIDENCE --reference $env:REDLINE_REFERENCE
```

`node tests/redline.cjs` captures 331 calibration frames at 800 × 352 in passes 0, 1, 5 and 6. It also captures orbit, double-resolution IDs, split and repeat draws. The manifest records each served asset digest and the build digest. `CANDIDATE` can name a frozen revision. If omitted the build digest identifies the candidate. Keep the same site, browser, source, evaluator and candidate for both sets. Save `redline-playback.json` beside the calibration folder. Its JavaScript and WAV digests must match the capture. A failed measurement or incomplete review produces a nonzero scorer exit. Inspect `calibration/report.json`, the component measurements and the paired images before proceeding. Only the independent auditor opens the blind set after lock.

```powershell
node tests/redline.cjs --holdout
python tests/redline.py --capture $env:EVIDENCE --reference $env:REDLINE_REFERENCE --holdout
```

Each split has a `review-template.json`. Copy it into the same folder as `review.json`, preserve the candidate, manifest and build identifiers, then supply reviewer, verdict, notes, local supporting files and the applicable measurements for every check. Each measurement records frame, region, actual value, reference, scale and units. Keep all reference media, evidence and labels private. Review adds observations and cannot turn an existing failure into a pass.

```powershell
python tests/redline.py --capture $env:EVIDENCE --reference $env:REDLINE_REFERENCE --rescore
python tests/redline.py --capture $env:EVIDENCE --reference $env:REDLINE_REFERENCE --holdout --rescore
```

Run the independent Redline capture, scoring and transport checks alongside these regressions. Recheck Ashfall's strict clay fit if shared projection or rendering changes. Record renderer, OS, browser build, physical drawing buffer, CSS viewport, DPR, input emulation, adaptive quality, draw count and triangle count. After warm-up measure median and p95 display intervals through a full shot, including the smoke-heavy turn. Target sustained presentation at least at source cadence on the named workstation. Report stalls, dropped source frames and actual resolution separately. Emulated touch profiles do not establish physical mobile performance.

Refresh the four Redline WebP previews only. Update technique text, controls, provenance, linked documentation and nested cache versions. Check the staged file list for private inputs. Push the reviewed candidate through the repository's main-branch Pages path. Confirm the published revision and delivered bytes of the entry point, nested modules, audio and previews. Repeat regressions without `--capture` with `SITE` set to `https://mcbradd.github.io/openember-lookbook/`. Repeat the shot, sound and six-category measurements against that release. Preserve the exact failing frames and logs. Any unverified category or live deployment leaves the task incomplete.

### Adversarial review record

The first review found that the initial integration plan underspecified uniform binding, contact samples, smoke visibility, timing evidence and negative tests. The updated contracts use one shared pose, explicit diagnostic passes and independent evidence for each category. The motion review exposed two physical discontinuities. A single spin angle would turn the front wheels during a rear burnout, and moving history knots would move old marks. The revised sampler has four angles and fixed-time history.

The vehicle review identified a roughly 166-pixel predicted front wheel against an estimated 142-pixel visible diameter in the opening view. The next fit reduced the tire radius from 0.380 m to 0.348 m and corrected ride height, camera, wheel rotation and emitter origins together. A separate review of the moving skyline and garage brought back missing fixtures, rail and roadway lighting. The wide turn needed less pink spill and weaker crossing skid lines so the original rings remained legible. Firefox exposed a fragile depth transfer. Smoke now uses the actual car geometry as its depth boundary.

The integration review replayed the turns in Chrome, Firefox and WebKit. The right side of Split matched Final pixel for pixel and the diagnostic images remained stable after reverse seeks. In a local RTX 4090 probe with 16 warm synchronous draws per selected pose, the slowest sampled draw including readback took 1.9 ms at 800 × 352 and 7.4 ms at 1600 × 704. These figures exclude browser presentation and cannot establish delivered cadence. The close rear pass can still show discrete wheel positions.

The first candidate’s **live calibration** at [8ed0cdd](https://github.com/mcbradd/openember-lookbook/commit/8ed0cdd) reproduced the local automated counts below. The camera and sound results cover only the available observations. No blind-set success is implied.

| Measurement | Failed observations | Observations |
| --- | ---: | ---: |
| Models | 35 | 153 |
| Effects | 61 | 345 |
| Sound | 0 | 926 |
| Physics | 1 | 62 |
| Camera control | 0 | 207 |
| Lighting | 555 | 651 |

At that release the independent playback test found a peak estimated audio offset of 14.22 ms. A Chrome replay at 1904 × 838 drawing-buffer pixels showed all 361 slider indices. Across 825 animation intervals, the median was 18.1 ms and p95 was 18.7 ms. None exceeded 1/24 s. The Ashfall regression retained all 429 measured points. These are workstation results.

#### Second review and correction order

The public calibration and signed visual review both rejected the first release for model, effect, physics and lighting errors. The following observations guided the next pass.

1. Check the car’s unlit IDs against the shaded outlines. Twenty model failures involved LED endpoints and thirteen involved the glass contour. A point at the extreme column of a connected lamp mask can differ from a bright highlight corner or disappear behind a real housing. Inspect apertures, guide ends and normals from multiple directions. Preserve the distinction between a physical feature and its apparent edge.
2. Check projected motion between marks. Both rear hub observations at 264 and 276 passed individually, yet their displacement was (46.38, 11.69) pixels against (45, 8). Keep the same limits when the uncertainty of a hand mark is close to the tolerance. Inspect wheel roll separately from the hub trajectory.
3. Fit permanent grooves on the ground independently of fresh contact marks. The outer rut at frame 228 spanned 116 pixels below the wheel contact against a source span of 142. Intersect observations across the wide turn with the asphalt plane and fit the older tracks as concentric ellipses. Verify the central trough near row 339 in columns 350–393 and inspect both sides of the curve.
4. Check wet luminaires and headlamps separately from the mirror. The white pool at frame 96 originally averaged RGB (142, 143, 152) against (90, 81, 87). Set position, width and spread before adjusting the wet aggregate and irregular falloff. A two-pixel displacement of the reference pool in frame 0 alone produces over 7% channel error in the overlapping area. Texture position matters even when contrast and mean brightness agree.
5. Inspect unconstrained visual evidence alongside thresholded masks. A smoke plume or streak may fill a measurement rectangle and still extend too far beyond it. In frame 288, the first release covered 34.02% of the outboard streak region against 89.14%. Check its reach, color and falloff along with the center of the departing trace in frame 324.
6. Track the fixed city independently. A fixture detected anywhere inside its search window may pass the camera check while failing the 1.55-pixel light-center tolerance. The beacon’s apparent travel between frames 0 and 252 also differed by 8.77% in the first candidate. Keep this as a diagnostic warning. Retain the frozen scoring rules.

#### Second candidate

The revised camera and chassis solve, additional body geometry, revised light guides, wet-road reflections, drift plume and streaks were checked on all 331 local calibration frames. The automated evaluation found no missing samples. These observations describe the frozen local candidate. Repeat the measurements on the published build and keep signed review and blind evidence separate.

| Category | Failed checks | Median error | Worst observation |
| --- | ---: | ---: | --- |
| Models | 24 of 153 | 2.20% | 28.40% at the lamp end in frame 300 |
| Effects | 34 of 345 | 0.00% | 19.39% streak coverage error in frame 168 |
| Sound | 0 of 926 | 0.00% | 0.95% estimated timing error relative to the cue interval |
| Physics | 0 of 62 | 1.44% | 4.44% wheel contact row error in frame 216 |
| Camera control | 0 of 207 | 0.18% | 4.60% vehicle height error in frame 228 |
| Lighting | 476 of 651 | 8.16% | 31.98% red-channel error in the reflection in frame 96 |

The measured beacon travel error fell below 2.2% in the camera fit. The outer groove now falls near row 340 in the wide turn. The new red reflections break around the grooves, but their shape and intensity still differ in close views. The outgoing tail-light end and plume coverage need further correction.

#### Construction and handling review

The [second release](https://github.com/mcbradd/openember-lookbook/commit/2c1a8c7) reproduced the 1,333 local capture hashes and passed 31 control checks. The live 1904 × 838 replay showed all 361 indices, with an 18.3 ms p95 interval and a peak estimated audio offset of 9.985 ms. Its 62 passing physics observations and visual review missed excessive tire scrub and a near-stationary pivot. The hood, panel construction and plastic-looking reflections also needed direct inspection. The failure exposed limits in relying on tracks of a few visible points.

The third review adds the independent rolling and steering checks above. The 120 Hz regression measured peak front-wheel lateral RMS speed of 1.70 m/s, down from 5.20 m/s. Peak yaw acceleration fell from about 1,368 to 254 degrees/s². Maximum front rolling error was 0.00074 m/s and arch travel peaked at 18.49 mm. The history check reconstructed 1,148 past contacts from later poses with less than one micrometer of numerical drift. These are internal consistency checks. The construction test renders four angles to verify that the hardware, seals, cavities and lining are visible in production IDs. It checks dry and wet paint, neutral highlights, pigment and repeatable projection. Judge construction quality and perceived metal separately in the shaded image.

#### Third candidate

The local automated calibration covered 331 frames with no missing samples. A local replay at 1904 × 838 showed every index with an 18.6 ms p95 interval. The visible construction and steering changes came with **more failed observations** for the model, effects and lighting. The shifted wake in particular misses the bright pink volume near frame 228. Recheck its travel from the moving tires before adjusting brightness. Keep the lamp endpoints and their apparent glow separate during the next model fit.

| Category | Failed checks | Median error | Worst observation |
| --- | ---: | ---: | --- |
| Models | 27 of 153 | 2.29% | 35.15% at the left lamp endpoint in frame 144 |
| Effects | 55 of 345 | 0.00% | 25.45% smoke brightness error in frame 228 |
| Sound | 0 of 926 | 0.00% | 2.00% estimated timing error at frame 10 |
| Physics | 0 of 62 | 1.72% | 4.51% wheel travel error at frame 192 |
| Camera control | 0 of 207 | 0.23% | 4.73% vehicle width error at frame 228 |
| Lighting | 500 of 651 | 9.40% | 35.02% smoke red-channel error in frame 240 |

#### Wheel clearance and wet-road review

The [third release](https://github.com/mcbradd/openember-lookbook/commit/f107ea7) reproduced the calibration counts above on the live site. A new clearance check then found the front wheel’s swept volume intersecting a painted arch triangle. This explains how a turning wheel could pass the kinematic checks while appearing hidden in a head-on view. The fourth model uses deeper tubs and rolls the leading shoulders inward. It has 127,432 vertices and 203,198 triangles. Its overall dimensions are 5.173 × 2.306 × 1.157 m.

Test each wheel against all 161,678 chassis triangles. The clearance envelope covers full wheel rotation, ±0.45 radian front steering, 18.5 mm vertical movement at the hub, 11.5 mrad of pitch and 19 mrad of roll. Include a known intersecting wall as a positive control. The previous geometry fails the test at wheel 14, front fender triangle 10,380. All four wheel sweeps clear the rebuilt body. The 1600 × 704 material pass shows 3,205 and 2,373 front rubber pixels at frame 132 and 6,506 and 1,005 at frame 324. The visibility floor of 400 pixels per tire only guards against hidden steering. Review the motion itself from above and at ground level.

Scene integration retained the fitted camera and vehicle path. The fourth pass refits the older tire rings to the apron, adjusts the approaching traffic and its reflection, and changes the breakup of both lamp colors on wet asphalt. A narrow neutral strip now follows the rolled shoulder beside the central hood. Inspect the reflection as it crosses the panel break. The mean of a hood patch can match while the highlight sits on the wrong edge.

#### Fourth candidate

The local automated calibration covered all 331 designated frames with no missing samples. At frame 0 the hood region averaged RGB (167, 81, 85) against (170, 81, 85). Of the 518 pixels, 70 exceeded 140 in the green channel against 91 in the reference. At frame 228 the outer tire groove reached its minimum near row 337 across columns 350–393, close to the target near row 339. The revised plume and light response reduced the count of effect failures from 55 to 24. One more model observation missed the limit.

| Category | Failed checks | Median error | Worst observation |
| --- | ---: | ---: | --- |
| Models | 28 of 153 | 2.59% | 35.15% lamp endpoint error in frame 144 |
| Effects | 24 of 345 | 0.00% | 12.20% smoke top error in frame 24 |
| Sound | 0 of 926 | 0.00% | 1.14% estimated timing error at frame 315 |
| Physics | 0 of 62 | 1.72% | 4.51% wheel travel error at frame 192 |
| Camera control | 0 of 207 | 0.21% | 4.73% vehicle width error at frame 228 |
| Lighting | 491 of 651 | 8.70% | 33.41% tail reflection red-channel error in frame 204 |

#### Fifth candidate

The [fourth release](https://github.com/mcbradd/openember-lookbook/commit/5a8c15c) passed the clearance and visibility checks but the dominant front tire changed sides about two frames early in the return. Both tires can remain visible while the projected catch reads incorrectly. The new regression sorts the tires by screen position. At 13.5 seconds the left tire must show more rubber than the right. After the route correction the 1600 × 704 pass shows 4,623 pixels on the left and 2,122 on the right. At 5.5 seconds the counts are 2,343 and 3,188.

The 120 Hz motion checks measured a peak steering rate of 1.59 rad/s and a maximum rolling error of 0.00071 m/s. Front scrub rose from 1.70 to 1.77 m/s. Suspension travel fell from 18.49 to 18.24 mm. The revised lamp returns bring the car to 128,242 vertices and 204,222 triangles. Each wheel clears all 162,702 chassis triangles.

The glass and hood now sample the reflected overhead rails with a continuous curved normal and different lobe widths. The rail blend changes with the viewing direction. The brightest part rolls over the seal onto the central fairing. At frame 324 the measured canopy channel errors are 4.12%, 4.38% and 4.25%. The opening hood still has a 14.61% green-channel error. The [gallery update](https://github.com/mcbradd/openember-lookbook/commit/8f90271) also added rain behavior for the parked exhibit. Both capture and playback require a digest for `redline-rain.js`.

The fifth local automated calibration covered the 331 designated frames with no missing observations.

| Category | Failed checks | Median error | Worst observation |
| --- | ---: | ---: | --- |
| Models | 26 of 153 | 2.61% | 28.42% lamp endpoint error in frame 276 |
| Effects | 24 of 345 | 0.00% | 12.20% smoke top error in frame 24 |
| Sound | 0 of 926 | 0.00% | 0.79% estimated timing error at frame 305 |
| Physics | 0 of 62 | 1.68% | 4.51% wheel travel error at frame 192 |
| Camera control | 0 of 207 | 0.23% | 4.73% vehicle width error at frame 228 |
| Lighting | 477 of 651 | 8.70% | 33.41% tail reflection red-channel error in frame 204 |

#### Sixth candidate

The [fifth release](https://github.com/mcbradd/openember-lookbook/commit/9012462) reproduced all 1,333 local capture hashes on Pages. Review of the return identified a gap in the visible-wheel tests. Which tire occupies more pixels can change as the body turns, even with both front wheels still steered in the same direction.

The sixth car has 128,546 vertices, 204,750 triangles and 512 rain contacts. Its measured length, width and height are 5.208 × 2.306 × 1.157 m. Each wheel's steering, spin and suspension envelope clears all 163,230 chassis triangles. The lens and body changes affect how much tire is visible. The 1600 × 704 rubber-only test measures 2,340 left and 3,170 right pixels at frame 132, then 4,508 left and 2,122 right at frame 324.

The supplemental `node tests/redline-catch.cjs` test samples 56 calibration frames from 276 through 336. It verifies the uploaded steering and unwrapped wheel phases, deliberately freezes each wheel in turn, and checks that individual uniform changes alter their own rendered assemblies. In the native 800 × 352 pass, left/right rubber counts are 1,126/516 at frame 324, 699/1,017 at 325 and 337/1,637 at 326. Both steering angles are still negative in frame 327 and positive in frame 328. Keep the visibility crossover and the steering reversal as distinct checks.

**Two width measurements still fail.** At frame 324, the full body spans 397 of the reference 421 pixels on row 191 and 394 of 429 pixels on row 239. The errors are 5.70% and 8.16%. On row 239 the two edges individually pass at 3.96% and 4.20%, but both move inward. The supplemental widths expose the combined error without changing the original scoring table.

**Closing motion remains uncertain.** A local Lucas–Kanade feature track relative to frame 360 held the tower within about 0.1 pixel. The fender was 4.7 pixels lower at frame 342, nearly level at 345, about 2 pixels higher at 348 and 0.5 pixel lower at 353. The lamp and hood also rose near 348. This suggests a damped rebound. Lighting and blur can shift feature tracks, so verify against several rigid landmarks before fitting suspension. Between frames 0 and 348 the largest mean absolute channel change in the source was 17.9% on the hood and 17.7% on the lamp, compared with about 2.4% and 3.6% in the local reconstruction.

The frozen local calibration covered 331 frames, with no missing samples. All five visible event detections agreed at frames 10, 22, 24, 330 and 345. The wet-road response passed all 39 white-reflection coverage, brightness and contrast checks. White-reflection lighting still missed 74 of 117 checks, including every RGB and luma region comparison. Red reflections missed 15 of 28. Overall frame RGB error was 9.94% at the median, 11.64% at p95 and 12.95% at worst. These full-frame values are diagnostic only.

| Category | Failed checks | Median | p95 | Worst observation |
| --- | ---: | ---: | ---: | --- |
| Models | 9 of 153 | 2.29% | 6.27% | 21.56% right endpoint of a front lamp at frame 276 |
| Effects | 11 of 345 | 0.00% | 4.66% | 12.20% smoke top at frame 24 |
| Sound | 0 of 926 | 0.00% | 0.00% | 0.88% estimated A/V offset at frame 282 |
| Physics | 0 of 62 | 2.03% | 4.29% | 4.51% wheel travel at frame 192 |
| Camera control | 0 of 207 | 0.23% | 3.36% | 4.82% visible height at frame 96 |
| Lighting | 449 of 651 | 7.84% | 16.81% | 26.99% neon red channel at frame 336 |

In the sixth candidate the 62 physics checks covered visible motion and contact. The separate force audit and width diagnostics exposed additional failures. Manual marks have roughly 1–4 pixels of uncertainty, blurred hubs up to 8 pixels, event times about one frame and reversals about two. No allowance is subtracted from any error.

#### Seventh review

The [sixth release](https://github.com/mcbradd/openember-lookbook/commit/3cd639c) reproduced all 1,333 local capture hashes on Pages. Its 62 passing motion checks left the force imbalance described above unresolved. The seventh fit introduces the separate force test and revised wet-surface response. Its live-image criterion remains strictly below 5% for every required observation.

The seventh mesh contains 131,886 vertices and 210,204 triangles, including 168,684 chassis triangles tested against each wheel sweep. The roof sampler provides 512 surface contacts. The front tire material masks at 1,600 × 704 measure 2,550 left and 2,670 right pixels at frame 132, then 3,425 left and 2,005 right at 324 and 2,105 left and 3,381 right at 325. Check each wheel's phase and direction at the catch separately from visible tire area. A wider tire silhouette can be caused by the camera, wheel opening, body roll or steering.

The sixth road added light from long neon tubes even where the reflected car obscured the source. In the seventh treatment the existing half-resolution mirror carries opacity in its alpha channel. The background clears this channel, solid bodywork writes one and the wake blends over it. The pavement uses the same perturbed rays for reflected color and visibility. A wider sample softens the lower shadow at a broadside angle. Two surface scales, anchored to the ground, perturb the reflected beam and break its edge into glints. The rough water around the reflected tail streak picks up a softer red return. The bright garage filament sits about 8 mm below the center of its dark recessed housing. A secondary lobe models the rough red return from the sill and the painted lip beside the white running light. Angular aperture, lamp power and road scattering are fitted in vehicle and world coordinates. These are approximations of indirect illumination. Scrub and orbit to catch temporal discontinuities and verify wetness in the parked view.

For a supplemental check, inspect columns 400–799 and rows 283–351 of the native image. Record mean red minus green in 8-bit code values and the fraction of pixels with red minus green above 85. At frame 276 the source gives 30.8 and 3.7%, against 74.6 and 41.7% in the sixth release. Check the opening, launch and return too. The statistics reveal a large bright spill but cannot verify stripe placement or surface detail. Keep the existing region, brightness, edge and length tests.

**Fixed-world cross-check.** Partial fits could align the body and pass the annotated camera samples while displacing the garage on the rapid return. The separate private chart records 137 measurements, including 76 rail coordinates, four beacon measurements and 57 strip centers. Mark the measurement frame, horizontal and vertical residuals and image dimensions. Plot observed and reconstructed coordinates on the same axes without recentering them on the car. Leave the measured gaps visible. Use the chart as a diagnostic, with the original camera gate unchanged. Check body width and visible rim area separately even if the two endpoint errors each pass. The 76 rail measurements have root mean square residuals of 2.27 pixels horizontally and 1.48 vertically. The largest two-dimensional separation is 11.68 pixels at frame 315. These landmarks contributed to the fit. They cannot replace the blind comparison.

#### Seventh candidate

**Mechanical measurements.** The 120 Hz test finds a peak acceleration of 9.34 m/s² at the axle midpoint. The grip calculation uses the center of mass. Rotation about that point makes the acceleration of the axle midpoint different. Independent differentiation at 2,400 Hz measures 8.17 m/s² at the center of mass. At 120 Hz the root mean square of the two front tires' sideways speeds peaks at 1.48 m/s. A single tire reaches 1.80 m/s near 8.772 s in the independent check. Maximum wheel rolling error is 0.00055 m/s and maximum arch travel is 18.33 mm.

| Force test | Measured result |
| --- | --- |
| Highest force divided by normal load at any wheel | Front 0.837916 and rear 0.839415. Minimum margins of 0.002084 and 0.000585 against the assumed 0.84 limit |
| Lowest normal force | 1,516 N |
| Maximum imbalance | 0.00074 N in force and 0.00061 N·m in yaw moment |
| Peak shaft torque magnitude | Front 1,131 N·m and rear 1,172 N·m |
| Maximum drive power | 100.22 kW total. Peak front assistance 15.25 kW |
| Integrated motor work | 702.02 kJ total including 60.14 kJ at the front |
| Braking and tire dissipation | 29.51 kJ and 672.51 kJ respectively |
| Positive contact work and residual energy | 0.0051 J of positive contact work, energy balance residual −0.0019 J |

**Sensitivity.** The sampled path has no measured grip exceedance under the stated assumptions. Holding the path, rear forces and front lateral allocation fixed, a 5% change in yaw inertia in either direction increases the required peak front ratio to 0.879 or 0.888. Both exceed 0.84. Across the two front tires, 0.396 tire-seconds combine sideways speed greater than 0.4 m/s, lateral force below 0.05 times normal load and available lateral capacity above 0.4 times normal load. This sums the duration for each tire separately. These results establish one numerical force allocation and leave steering-force fidelity open.

**Two silhouette spans.** At frame 324 the measured row 191 spans 401 pixels against 421 in the source. The edges are on front tire parts 15 and 14, giving a span error of 4.75%. Row 239 spans 412 against 429, a 3.96% error. Both edges are on body part 4, with no visible tire rubber on that row. These are full silhouette widths. The lower row cannot establish tire exposure. At the native 800 × 352 resolution, the front rubber counts from the material-ID pass change from 859 left and 498 right at frame 324 to 529 left and 834 right at frame 325.

**Local calibration before publication.** All 331 calibration frames were present. The table counts automated observations only. The additional measurements below check what these scores miss.

| Category | Failed observations | Median error | 95th percentile | Largest error |
| --- | --- | --- | --- | --- |
| Models | 0 of 153 | 2.40% | 4.62% | 4.977% left LED endpoint at frame 276 |
| Effects | 2 of 345 | 0.00% | 4.17% | 10.00% streak bottom at frame 252 |
| Sound | 0 of 926 | 0.00% | 0.00% | 1.05% estimated A/V offset at frame 319 |
| Physics | 0 of 62 | 2.04% | 4.17% | 4.44% wheel 15 contact row at frame 216 |
| Camera control | 0 of 207 | 0.25% | 3.33% | 4.965% visible height at frame 276 |
| Lighting | 441 of 651 | 7.08% | 16.76% | 29.27% green channel in traffic at frame 228 |

**Where the image still differs.** At frame 252 the streak ends two pixels short on a twenty-pixel scale. Its coverage at frame 312 is 91.68% against 98.02%, a 6.35 percentage point gap. At frame 0, locate each lamp's visible start in the largest connected patch with green above 158. The far start at (182, 209) differs from the source at (181, 212) by 5.36% of 59 pixels. The near start at (396, 211) differs from (402, 206) by 5.28% of 148 pixels. Both shaded measurements miss despite all geometric endpoints passing. The optical shape of the emitter, its housing and the glare still need work.

**Wet-road check.** At frame 276 the new red-minus-green mean and bright fraction are 32.76 and 6.43%. The excessive red spill has receded, but too much of the pavement remains bright red. At frame 72 the same measures are 37.60 and 18.82% against 42.62 and 13.51%. At frame 324 they are 32.28 and 15.13% against 32.52 and 12.52%. All 39 light-pool effects measurements pass. In the same pools, 62 of 104 lighting observations still fail. Review the direction and breakup of the reflections, light transport through the wake, and the exposure of the far traffic before a new fit.

#### Seventh release on Pages

At [938ebd8](https://github.com/mcbradd/openember-lookbook/commit/938ebd85453e45ddbce84d11ac49b32a710e65b8), all 21 checked URLs matched the committed bytes. All 1,333 capture files from the public site matched the local calibration hashes. The player reproduced 31 of 31 selected frames and passed the replay and orbit checks. All 12 regression jobs passed both locally and in the live verification run, including all 429 Ashfall landmarks.

Chrome 159 on the RTX 4090 presented all 361 distinct source indices at 1,904 × 838 pixels with sound enabled. The median presentation interval was 17.6 ms, the 95th percentile 18.1 ms and the longest 18.9 ms. This run measures one desktop configuration. Browser timing excludes the physical speaker path.

**Signed live calibration.** The signed review adds measured samples and a separate pass or fail verdict to each category. The table includes those verdicts in the failure counts. A failed verdict is a Boolean result, so the final column lists the largest numerical deviation separately. Errors are relative to the scales defined above.

| Category | Failed observations including review | Median | 95th percentile | Largest numerical error |
| --- | --- | --- | --- | --- |
| Models | 3 of 157 | 2.40% | 4.73% | 5.36% far illuminated tip at frame 0 |
| Effects | 3 of 348 | 0.00% | 4.26% | 10.00% streak bottom at frame 252 |
| Sound | 0 of 927 | 0.00% | 0.00% | 1.90% estimated A/V offset at frame 1 |
| Physics | 1 of 68 | 2.03% | 4.19% | 4.44% wheel 15 contact row at frame 216 |
| Camera control | 0 of 227 | 0.27% | 3.44% | 4.965% visible height at frame 276 |
| Lighting | 442 of 652 | 7.13% | 16.86% | 29.27% traffic green channel at frame 228 |

The two illuminated tips and the failed model review account for all three model failures. The two streak errors and visible glow through the close mist account for the effects result. The physical review remains open because front rim exposure differs at frame 288 and the front tire model can produce very little lateral force during a slide. The small force residual certifies consistency with the selected assumptions. The film supplies no force telemetry to validate those assumptions. The lighting verdict adds to 441 numerical failures. The independent review found differences in fender and canopy highlights, distant headlights, the regularity of red road reflections and separation of the two rear light cores in the mist.

#### Eighth review plan

1. Compare the same frame at the mouth of each front guide in the shaded pass and the material-ID pass. At frame 0 retain the green threshold of 158 and the source tip spans of 59 and 148 pixels. Check the far lamp again at 132, when the car is nearly head-on. An apparent improvement from dimming or changing the outline must also preserve the lamp endpoints, neighboring housing and glare.
2. Combine optics with finish before approving either one. In a paused orbit, follow the reflected strip from glass to the hood lip and over the fenders. Check that it moves with the eye, keeps the seals and fasteners legible and breaks at physical panel cuts. Test movements on either side of the directed camera and at double resolution.
3. At frame 228 check the traffic through the wake as well as its reflected light on the road. Compare each channel against the fixed traffic region. Check the tower and rail against the existing chart. At 252 inspect the bottom of the streak. At 288 check both the rear lamp cores and the exposed rim. At 312 check where the wing actually obscures the streak. Preserve the outboard extent at 288, the trailing centroid at 324 and cue times at 10, 22, 24, 330 and 345.
4. Measure the combined renderer at every calibration frame before assessing gains. Lighting, reflections, glare and opacity can compensate for one another at one angle. An isolated shader test or a single improved crop cannot certify the assembled shot. Keep the remaining tire-response uncertainty visible when the motion module carries over.

#### Eighth candidate

The revised guides widen from the inner tip, thin toward the outer return and sit above four inset projector faces per side. The shader keeps the bright reflection inside the actual lens section as the view approaches grazing incidence. The dark carrier and molded seal retain separate material IDs. Tracing the overhead and side lights over the hood hem and canopy helps expose the panel boundaries. The final mesh has 132,526 vertices and 210,908 triangles. All four wheel sweeps clear the 169,388 chassis triangles. The roof sampler still returns 512 contacts.

The road shader now lets the curved inner lip expose more of the aperture under the projector bank. Apparent width, beam slope and returned energy vary with eye height and angle to the car. Three distant vehicles, their headlamps and the overhead sign structure share the road perspective. In the wake, projected lamp light and attenuation vary with the age and orientation of the spray. The volume still uses the car depth test. No change was made to the trajectory, steering, suspension or the mixed audio.

**Local automated calibration.** The frozen modules supplied all 331 calibration frames with no missing observations. Compare this table to the seventh candidate’s automated table. The signed review adds observations and its denominators differ.

| Category | Failed observations | Median | 95th percentile | Largest numerical error |
| --- | --- | --- | --- | --- |
| Models | 0 of 153 | 2.38% | 4.60% | 4.826% left endpoint of the second lamp at frame 288 |
| Effects | 0 of 345 | 0.00% | 3.85% | 4.703% smoke coverage at frame 228 |
| Sound | 0 of 926 | 0.00% | 0.00% | 0.71% estimated A/V offset at frame 129 |
| Physics | 0 of 62 | 2.04% | 4.17% | 4.44% wheel 15 contact row at frame 216 |
| Camera control | 0 of 207 | 0.25% | 3.33% | 4.965% visible height at frame 276 |
| Lighting | 388 of 651 | 6.22% | 15.42% | 22.93% tail red channel at frame 288 |

**Changes from the seventh release.** At frame 252 the streak ends on the measured row. At frame 312 the coverage error falls from 6.35 to 3.95 percentage points. The table compares selected lighting errors using the same regions, channel ranges and length scales in both versions. Lower is closer.

| Frame and measurement | Seventh | Eighth |
| --- | --- | --- |
| 0, front lamp green channel | 15.51% | 4.80% |
| 120, left edge of the reflected pool | 11.96% | 2.17% |
| 216, tail blue channel | 12.99% | 15.42% |
| 228, distant traffic green channel | 29.27% | 8.43% |
| 252, reflection length | 6.38% | 2.13% |
| 264, light pool luminance | 13.12% | 14.90% |
| 324, duct green channel | 3.56% | 5.23% |
| 324, right edge of the reflected pool | 5.77% | 1.92% |

**Optical cross-checks.** At frame 0 the far and near illuminated starts now lie at (182, 211) and (402, 206), errors of 2.40% and 0% using the previously specified spans. Test length separately. With green above 158 the connected far blade is 56 pixels wide against 59 at frame 0, a 5.08% difference. At frame 132 it spans 85 against 95, a 10.53% difference. These bright regions can narrow even when the geometric endpoints agree.

An earlier optics trial nearly lost the light at grazing angles. For a separate check count pixels with green above 180 in 200 × 88 windows centered at (575, 260), (604, 258) and (629, 255) on frames 144, 145 and 146. The early trial gave 135, 26 and 19. Limiting the highlight to the lens section gives 315, 271 and 212 against 318, 278 and 206 in the source. At frame 150 the window centered at (697, 239) still contains only 37 bright pixels against 73. These counts measure visible light in a local area and depend on glare and exposure. Keep them separate from the fixed geometry tests.

All 39 effects measurements in the pools pass, while 57 of 104 pool lighting measurements fail. All 20 tail lighting checks remain outside tolerance. Inspect the near wing, rear lights, spray and reflected brightness together before changing exposure. The force and steering caveats from the seventh review remain applicable.

#### Eighth release on Pages

[Release ea61e32](https://github.com/mcbradd/openember-lookbook/commit/ea61e32183c538dd321a0ed3a4112b9b3103fadd) matched Git at all 21 public URLs. All 1,333 public capture hashes matched their local counterparts. The player matched all 31 sampled frames. All 12 regression jobs passed locally and on Pages, including 429 Ashfall landmarks. A warm Chrome run with audio on the RTX 4090 at 1904 × 838 presented all 361 indices. The 95th percentile frame interval was 18.1 ms and the longest was 18.6 ms.

The signed audit adds measurements and a visual or listening verdict in each category. Failed verdicts are included in the counts. The last column reports numerical errors only, excluding the binary verdicts.

| Category | Failed observations | Median | 95th percentile | Largest numerical error |
| --- | --- | --- | --- | --- |
| Models | 1 of 157 | 2.375% | 4.611% | 4.826% second lamp, left endpoint at frame 288 |
| Effects | 1 of 348 | 0.000% | 3.880% | 4.703% smoke coverage at frame 228 |
| Sound | 0 of 927 | 0.000% | 0.000% | 2.003% estimated A/V offset at frame 1 |
| Physics | 1 of 68 | 2.033% | 4.186% | 4.444% wheel 15 contact row at frame 216 |
| Camera control | 0 of 227 | 0.257% | 3.438% | 4.965% visible height at frame 276 |
| Lighting | 389 of 652 | 6.243% | 15.426% | 22.933% tail red channel at frame 288 |

Reviewers found differences in the illuminated guide at 132, side channel, engine spine, wing ends and diffuser. At frame 168 low spray moved left by about 1.6 pixels per frame against 6.5 in the film. Glare obscured the rear cores. The front rim became edge-on too early and some front loads produced little turning force. All twelve hood channel checks missed. These findings drove the ninth review.

#### Ninth review of steering and tire forces

The ninth fit retains the masses, inertias, grip limit and powered front axle specified above. The offline solver now penalizes the difference between fitted front cornering force and a combined-slip brush model. Force and yaw balance take priority. The model uses an assumed normalized stiffness of 12 per radian. With longitudinal force divided by normal load `T`, the remaining lateral capacity is `M = sqrt(max(0, 0.84² − T²))`. Set `u = lateral scrub speed / hypot(tread speed, 0.78 m/s)` and `q = min(1, 12 abs(u) / (3 M))`. The target lateral force divided by load is `−sign(u) M (1 − (1 − q)³)`, or zero at zero capacity.

Run `node tests/redline-force.mjs` against the integrated motion. At 2,400 Hz substitute this target at the front contacts while holding longitudinal force and the rear axle fixed. A contact below 0.8 m/s contributes zero difference because its slip direction is poorly defined. The RMS values below span the full 15 seconds. Count weak cornering separately for each tire when lateral speed exceeds 0.4 m/s, remaining lateral capacity exceeds 0.4 and absolute cornering force is below 0.05 of normal load. The previous motion fails all four new cornering checks when substituted into this test.

| Engineering diagnostic | Eighth | Ninth | Required maximum, exclusive |
| --- | --- | --- | --- |
| Weak cornering, tire-seconds | 0.39625 | 0.07667 | 0.1 |
| RMS lateral force difference divided by load | 0.24842 | 0.08630 | 0.11 |
| RMS acceleration difference, m/s² | 1.14271 | 0.39336 | 0.5 |
| RMS yaw acceleration difference, rad/s² | 1.21732 | 0.40170 | 0.55 |
| Seconds with two-tire RMS difference above 0.2 | 6.065 | 0.80458 | Diagnostic only |
| Largest single-tire difference divided by load | 0.83517 | 0.83222 | Diagnostic only |
| Integrated positive contact work, J | 0.00505 | 0.02097 | 0.1 |

Peak front and rear grip ratios are 0.83926 and 0.83943. Minimum normal load is 1,443 N. Peak drive power is 100.55 kW and the front axle supplies up to 15.86 kW. The energy residual is −0.00193 J. With the same trajectory and force allocation, changing yaw inertia by ±5% gives peak front ratios of 0.865 and 0.892. Both exceed the assumed limit. Substituting stiffnesses of 8 and 16 gives acceleration differences of 0.5162 and 0.3633 m/s² RMS. The fit and the check share the nominal stiffness. The film supplies no tire telemetry.

**Where the force fit still breaks down.** When only moving contacts are included, the independent RMS discrepancy falls from 0.306 to 0.106 of normal load. Frames 276–278 account for about 20% of the remaining squared discrepancy. Around 277.1 the substitution changes acceleration by up to 2.29 m/s² and yaw acceleration by 2.71 rad/s². At 277.2, as braking changes to drive, one front tire provides 0.0074 of load in lateral force against a target of 0.8396. At 210 the other now provides 0.5124 against 0.7945. A passing force budget can still hide a visibly incorrect wheel response.

**The exposed front rim remains too narrow.** Project the outer lip of the near front wheel at the fitted camera, reject the back face and measure the horizontal span of its central chord at 800 × 352. The film widths are manual estimates. The last column varies only steering at that pose and gives the approximate angle that fits the observed width.

| Frame | Film span, px | Projected span, px | Fitted steering | Steering inferred from width alone |
| --- | --- | --- | --- | --- |
| 285 | 52 | 16.6 | −18.1° | +20.2° |
| 286 | 45 | 12.4 | −16.0° | +17.1° |
| 287 | 37 | 8.4 | −13.9° | +13.9° |
| 288 | 27 | 3.1 | −13.3° | +9.3° |

At frame 285.6 the inner front hub moves at −0.30 m/s longitudinally and −1.33 m/s laterally in the chassis frame. The exposed outer wheel in the table is component 14. On the inner wheel, component 15, the fitted −20.52° steering angle gives a forward rolling speed of only 0.182 m/s, about 5 rpm at a 0.348 m radius. Setting the rack to neutral at the same pose and velocity would require that wheel to roll backward. In local trial fits a positive sweep changed heading relative to the environment by up to 22°. Briefly approaching neutral still cost about 8°. These trials leave the coupled steering, wheel phase and camera problem open. Refit them together and check the intermediate times before accepting any reversal.

At 324 the silhouette spans 400 of 421 pixels on row 191. The 4.988% error has **zero whole-pixel margin**. One more lost pixel fails. Row 239 spans 411 of 429. Both measure the silhouette, including bodywork. Rubber changes screen dominance at 325 and the fitted rack crosses neutral around frame 327.055. On the 76 rail observations used in fitting, horizontal RMS is about 2.26 pixels. On ten separate tower-tip estimates every three frames from 288 to 315, horizontal RMS worsens from 12.70 to 15.51 pixels, with a 33.14-pixel discrepancy at 288. The passing camera observations miss this local drift.

#### Ninth candidate

**Structure and finish.** The upper cooling channel now turns into a deep carbon return. The lower inlet rises into the rear heel. The paired wheel covers meet a rolled engine spine and wing saddles. The diffuser has a continuous flange and a backing skin between the tunnel vanes. The red shelf contributes reflected color to the dark upper lining. Mica contrast is filtered over the projected pixel footprint and 19 ms of body motion. Inspect that the lip still separates from the lining and the flakes remain attached to the body in orbit. The final mesh has 140,134 vertices and 223,020 triangles. Each wheel sweep clears 181,500 chassis triangles. The rain sampler returns 512 contacts.

**Lamp and wake.** The shoulder guide bend rises 9.5 mm. A swept black baffle shields the return between the brow and sill. In a subpixel test at frame 276 both endpoints passed 25 of 25 offsets at 800 × 352 and 9 of 9 at each of 1600 × 704 and 2400 × 1056. Worst left and right errors were 4.92% and 3.09%. Check the illuminated surface separately. In an intermediate optics trial the near-grazing bright widths at frames 144, 276 and 312 were 53, 34 and 77 pixels against 72, 35 and 94. Paired rear cores became visible again but still lacked the source’s broader spill. Keep these trial widths separate from the final measurements.

The effects shader apportions smoke between the rear tires using their individual power losses. A 2 kW floor damps the split near free rolling. Reconstruct birth positions from the shared path, check the low bank moving past the rear wheel and compare the under-wing filament to the illuminated wake. The plume displacement, optical depth and shutter envelopes remain empirical. Matching event frames and occupied area does not establish local spray velocity.

**Wet pavement.** The reflected aperture now accounts for the curved lip, offset lens and housing cutoff seen at shallow angles. Three samples from the reflected scene spread the brightest streak across ripples while retaining vehicle occlusion. The rear tires and tray bound the footprint of brake light scattered along the flanks. All four asphalt checks pass. Reflected pool lighting misses fall from 57 to 54 of 104 and reflection length misses from 3 to 1 of 13 compared with the eighth release. All 39 pool effects checks pass. Fifteen of 28 red pool, 27 of 73 neon, all 20 tail and all 12 hood lighting observations still exceed tolerance.

For a separate check at frame 0, take mean display RGB on the road from x 404–537, y 300–349. The film reads (64, 59, 65), release eight (35, 25, 28) and this candidate (68, 55, 59). At 324 the left road at x 0–249, y 231–290 has mean red 104 against 105 in the film, up from 31. The right side at x 692–797, y 220–290 only reaches 70 against 98. The nearer foreground at x 0–253, y 292–349 overshoots at 147 against 127. The same wider return that helps the left edge can overfill a nearby wet patch.

| Lighting error | Eighth | Ninth |
| --- | --- | --- |
| 240, reflection length | 8.89% | 2.22% |
| 252, red pool red channel | 21.82% | 17.00% |
| 252, first neon core | 16.12% | 21.88% |
| 264, pool luminance | 14.90% | 15.46% |
| 288, tail red channel | 22.93% | 19.24% |
| 312, pool red channel | 15.39% | 12.46% |
| 324, pool right edge | 1.92% | 2.88% |

**Frozen local automated calibration.** All 331 calibration frames were present with no missing observations. The full-frame RGB diagnostic had a median of 9.121%, 95th percentile of 10.972% and maximum of 13.082%. Keep the individual regions and signed review decisive. An improvement in aggregate cannot offset the rim and force discrepancies.

| Category | Failed observations | Median | 95th percentile | Largest numerical error |
| --- | --- | --- | --- | --- |
| Models | 0 of 153 | 2.375% | 4.601% | 4.790% canopy left edge on row 130 at frame 96 |
| Effects | 0 of 345 | 0.000% | 3.563% | 4.878% smoke top at frame 24 |
| Sound | 0 of 926 | 0.000% | 0.000% | 0.982% estimated A/V offset at frame 306 |
| Physics | 0 of 62 | 2.048% | 4.611% | 4.762% wheel 15 contact row at frame 156 |
| Camera control | 0 of 207 | 0.256% | 3.174% | 4.965% visible height at frame 276 |
| Lighting | 371 of 651 | 6.052% | 15.401% | 21.880% first neon core at frame 252 |

All 12 functional jobs passed locally. Desktop and mobile runs initially hit the 10-second scene-ready timeout during concurrent browser launches. Both passed when run separately without changing the timeout. Report cold startup and steady playback separately when repeating this check.

#### Ninth release on Pages

[Release 67f315c](https://github.com/mcbradd/openember-lookbook/commit/67f315c0459deeb215f05ba83291ca29d99118c6) matched Git at all 21 public URLs. All twelve jobs passed locally and against Pages. On the first public run 1,328 of 1,333 capture hashes matched. Five shaded frames differed at 22, 23, 24, 30 and 54. Only three pixels differed by more than one code value. The maximum change in a common visual score was 0.021 percentage point, with no change in verdicts. Five repeats at each location and a second complete public run matched the local captures. The cause of the first differences remains unknown.

The signed review uses the second run. All 1,333 hashes and 31 sampled player views matched. Warm Chrome playback with audio at 1904 × 838 on the RTX 4090 presented all 361 indices. The 95th percentile frame interval was 18.1 ms and the longest interval was 18.6 ms. Counts include signed judgments. The last column excludes binary judgments.

| Category | Failed observations | Median | 95th percentile | Largest numerical error |
| --- | --- | --- | --- | --- |
| Models | 1 of 157 | 2.375% | 4.601% | 4.790% canopy left edge on row 130 at frame 96 |
| Effects | 1 of 348 | 0.000% | 3.613% | 4.878% smoke top at frame 24 |
| Sound | 0 of 927 | 0.000% | 0.000% | 0.921% estimated A/V offset at frame 312 |
| Physics | 1 of 68 | 2.041% | 4.637% | 4.762% wheel 15 contact row at frame 156 |
| Camera control | 0 of 227 | 0.265% | 3.476% | 4.965% visible height at frame 276 |
| Lighting | 372 of 652 | 6.056% | 15.434% | 21.880% first neon core at frame 252 |

The illuminated guide at 132 spanned 93 pixels against 95. The shoulder remained too sharp in front view, and the surface below the windshield ended too abruptly. The hood still missed all twelve channel checks. At 144 the smoke moved left by 3.8 pixels per frame against 4.8 in the film. At 168 the low bank moved left by 2.9 against 6.6 over four usable pairs. It cleared the foreground too quickly at 192. Steering and front force assumptions remained open despite the passing contact and timing measurements.

#### Tenth review of motion and camera

The new path keeps positive steering from frame 252 until about 266.22, compared with 254.55 in the ninth fit. Negative steering then persists until the catch around 327.09. The solve penalizes large departures from the assumed front tire response, weak lateral force during the transition from braking to front drive, changes under yaw-inertia perturbation and discrepancies in the projected metal rim. It retains the same mass, inertia, wheel dimensions, grip, powered front axle, control spacing and integration rates.

| Supplemental measure | Ninth | Tenth |
| --- | --- | --- |
| High scrub with weak cornering, tire-seconds | 0.07667 | 0 |
| Peak brush force discrepancy divided by load | 0.8322 | 0.7413 |
| Share of squared discrepancy at frames 276–278 | 20.01% | 12.23% |
| RMS force discrepancy divided by load | 0.08630 | 0.10067 |
| RMS acceleration discrepancy, m/s² | 0.39336 | 0.45951 |
| RMS yaw acceleration discrepancy, rad/s² | 0.40170 | 0.46865 |
| Seconds above 0.2 two-tire RMS discrepancy | 0.805 | 1.213 |
| Rim span RMS, five estimates at frames 262–273, px | 19.14 | 13.79 |
| Rim span RMS, ten estimates at frames 281–291, px | 25.74 | 25.36 |
| Tower horizontal RMS, ten estimates at frames 288–315, px | 15.51 | 17.30 |

The short interval with almost no steering force disappears. At 277.2 the fitted lateral force rises from 0.007 to 0.100 of load, still well below the brush estimate of 0.833. Whole-shot RMS discrepancy increases. The sampled peak grip ratios are 0.83861 front and 0.83943 rear, and the minimum normal load is 1,472.5 N. With a fixed path and lateral split, changing yaw inertia by ±5% requires peak grip of 0.8593 and 0.8918 over the shot. Both exceed 0.84. The result depends on the physical assumptions.

**Steering direction is an assumption.** The supplemental catch test requires negative steering from 276 through 326. The film challenges this sign at 284–287. At 285 the new −16.37° near wheel gives a projected rim span of 17.68 pixels. Neutral gives 34.4. The estimated film span is 52 ± 6. A separate perspective estimate for neutral uses projected wheel separation, the ratio of front rim height to rear tire height and the tire diameter divided by wheelbase. It gives `298 × (64 / 119) × (0.696 / 3.28) ≈ 34.0` pixels. Both estimates suggest a positive angle. Blur and uncertainty in centers, rim size and focal projection limit that inference. At 288 the fitted span is still only 3.29 against about 27. Keep the original tests intact. Before adopting a different sign, require a physically consistent path, independent scrutiny and mutation checks that catch an inverted, frozen or mistimed wheel.

A **hypothetical engineering experiment** added vertical force through the mass center. At 1.65 times static load a coarse 20 Hz positive-steering trial reached a peak heading discrepancy of 0.22° at sampled anchors. The largest sampled displacement at those anchors was 0.41 m. This trial changed the acceleration envelope and omitted full brush, shaft inertia and between-sample checks. [McMurtry’s fan car](https://mcmurtry.com/mcmurtry-speirling-production-form/) illustrates how a real car can add load at low speed. The clip offers no evidence of such a system. The tenth release added no fan load.

**Camera between anchors.** Fit one viewpoint, lens, pan, bank and optical center to the car and scenery. In a pilot using six estimates across frames 281–287, front and rear wheel-center horizontal RMS fell from 8.38 and 17.35 pixels to 3.94 and 3.14. Rear tire height RMS reached 10.65 pixels in the revised A2 camera trial with mesh K, compared with 6.11 in the preceding H8 trial with mesh E. The geometry also changed, so the difference cannot be assigned to the camera alone. The revised camera preserves its preceding trial’s projections at 264, 276, 288 and 300. The 76 rail points used for fitting give horizontal RMS of about 2.26 pixels in both releases. Camera velocity is continuous through the close pass, but peak camera Z acceleration rose from 39.91 to 44.73 m/s² compared with the preceding trial. Review the tower drift and apparent rim angle even if all camera controls pass.

#### Tenth candidate

**Body and finish.** The revised fenders carry a curved shoulder farther forward while preserving the swept openings for steering. Inspect the folded edge by each vent, the canopy seal above the bonnet and the narrow reflection around the wheel lip. The lacquer uses two angled overhead rails and a moving water film. The mesh has 140,382 vertices and 223,430 triangles, with 512 rain contacts. Each wheel sweep cleared 181,910 chassis triangles. The geometric sweep tests clearance throughout the prescribed motion. Visibility still depends on lighting, exposure and view.

**Road and lamps.** At an oblique angle the running light and recessed projector return two different spreads in the wet surface. The brighter core narrows where the housing clips the broader lobe. Capillary ripples disturb the reflected light along the brush direction of the asphalt. The red return now includes the rolled edges of the side intake and the lower lip of the nose. A visor over the distant tubes changes the exposed length with incidence angle. Compare the reflected pool at frame 240, the lower edge at 264, the red return at 312 and the alignment of the overhead tube at 336. The projector spread and visor response are fitted approximations.

**Wake motion.** The suspended layer now carries two scales of turbulence along the same path, with the initial tire velocity giving way to a slower return flow. The wake responds to yaw as the chassis unwinds. Compare motion as well as density. In a window of three frames on each side of the indicated frame, track green-channel features with Lucas–Kanade flow. Use shared pairs from the source and both renders. Require at least ten features, at least 50% retained and a forward–backward error below one pixel in all three. The table gives median two-dimensional screen motion error in pixels per frame.

| Center frame | Usable pairs | Ninth | Tenth |
| --- | --- | --- | --- |
| 108 | 6 | 1.74 | 1.70 |
| 144 | 6 | 1.37 | 1.41 |
| 168 | 3 | 4.16 | 1.80 |
| 192 | 3 | 8.19 | 0.80 |
| 240 | 4 | 4.74 | 2.01 |

These small samples combine camera movement, illumination, occlusion and changes in apparent texture. They cannot identify a physical air velocity. The foreground at 192 remains too transparent even though its tracked features move closer to the reference.

At frame 324, the full silhouette spans 401 of 421 pixels on row 191 and 411 of 429 on row 239. The first span can lose one more pixel before reaching the rejection boundary. At native resolution the left and right visible front rubber counts change from 929 and 435 at 324 to 533 and 791 at 325, then 310 and 1,383 at 326. This confirms a shift in visibility before the steering changes sign.

**Frozen local automated calibration.** All 331 calibration frames were present. The 1,333 capture hashes matched the assembled pilot. The full-frame RGB diagnostic has a median of 9.157%, 95th percentile of 11.007% and maximum of 13.326%. The original scorer exits with status 1. The strict lighting requirement remains unmet.

| Category | Failed observations | Median | 95th percentile | Largest numerical error |
| --- | --- | --- | --- | --- |
| Models | 0 of 153 | 2.375% | 4.523% | 4.790% canopy left edge on row 130 at frame 96 |
| Effects | 0 of 345 | 0.000% | 3.447% | 4.878% smoke top at frame 24 |
| Sound | 0 of 926 | 0.000% | 0.000% | 0.631% estimated A/V offset at frame 319 |
| Physics | 0 of 62 | 2.058% | 4.605% | 4.762% wheel 15 contact row at frame 156 |
| Camera control | 0 of 207 | 0.247% | 3.344% | 4.965% visible height at frame 276 |
| Lighting | 358 of 651 | 5.541% | 14.845% | 21.640% neon red channel at frame 336 |

The ninth and tenth automated comparisons use the same regions. At frame 240 the revised road covers 32.11% of the pool window against 30.55% in the film. The early trial with the revised camera and old road covered 36.21%. All 39 effects checks for the pools pass. Lighting still fails 54 of the 104 pool observations and 15 of 28 red pool observations. Hood lighting failures fall from 12 to 8 of 12. All 20 tail and 8 wing lighting checks still miss.

| Selected error | Ninth | Tenth |
| --- | --- | --- |
| Frame 96, second neon core | 10.31% | 3.49% |
| Frame 240, right pool edge | 7.32% | 2.44% |
| Frame 240, reflection length | 2.22% | 4.44% |
| Frame 252, second neon core | 7.61% | 12.14% |
| Frame 264, bottom pool edge | 3.92% | 7.84% |
| Frame 288, first neon core | 19.44% | 12.20% |
| Frame 312, streak brightness | 3.72% | 1.82% |

The independent reviewer cleared an incremental release. The ledge at frame 324, transparent foreground mist at 192 and the direction of the front wheel in the close pass remain visible concerns. No threshold or steering-sign requirement changed. These results do not authorize opening the blind set.

#### Tenth release on Pages

[Release 0c3f807](https://github.com/mcbradd/openember-lookbook/commit/0c3f8070c92993c123e2675d9847e0580ae1228d) matched all 21 public URLs, 1,333 capture hashes and 31 sampled player views. Warm Chrome playback with audio on the RTX 4090 at 1904 × 838 presented all 361 indices. The 95th percentile interval was 18.1 ms and the longest was 18.7 ms. The public review adds the signed observations below. The final column excludes binary judgments.

| Category | Failed observations | Median | 95th percentile | Largest numerical error |
| --- | --- | --- | --- | --- |
| Models | 1 of 157 | 2.375% | 4.530% | 4.790% canopy left edge on row 130 at frame 96 |
| Effects | 1 of 348 | 0.000% | 3.541% | 4.878% smoke top at frame 24 |
| Sound | 0 of 927 | 0.000% | 0.000% | 0.720% estimated A/V offset at frame 138 |
| Physics | 1 of 68 | 2.048% | 4.618% | 4.762% wheel 15 contact row at frame 156 |
| Camera control | 0 of 227 | 0.250% | 3.476% | 4.965% visible height at frame 276 |
| Lighting | 359 of 652 | 5.571% | 14.874% | 21.640% neon red channel at frame 336 |

The reviewer flagged the shoulder above the tires at 324, the rear wing crossing the engine spine, smoke transparency at 192, the steering discrepancy at 285 and the short reflection at 264. The hood passed all four channel checks at 348 but missed all eight at 0 and 360.

#### Startup correction in 10b

All twelve local functional jobs passed on the tenth release. The public mobile job exceeded the ten-second ready limit at 820 × 1180. The other six layouts passed. A separate cold run reached ready in 10.18 s with scripts received in 384 ms. A trace of the first render attributed 9.92 s to waiting on nine successive WebGL links, including 4.02 s for the road and 3.49 s for the car. These are Chrome touch profiles on the desktop GPU.

Submit all nine programs before checking link status or looking up uniforms. Follow [MDN’s parallel shader compilation guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices#prefer_khr_parallel_shader_compile) to poll completion without holding the main thread when the extension is present. Otherwise check the batch synchronously. A pending build can be shared by several selections. Only the newest selection can activate a scene. A failed link discards its programs and allows a retry. Mark the scene ready after drawing it. Preserve all shader sources, shot parameters, asset versions for unchanged files and the existing ten-second deadline.

`node tests/redline-startup.cjs` starts a fresh Chrome process for each path. It interrupts Redline with Ashfall, confirms the old draw still produces the same image after both Redline requests finish, checks for duplicate links and retries an injected link failure. Compare beauty frames 0, 192 and 288 and component IDs at 324 with the extension masked. Check the full capture set separately. This work only addresses startup.

The local prototype reached its first draw in 5.48 s at 820 × 1180 and 5.25 s at 390 × 844. Startup varied between runs. One instrumented browser with script overrides still exceeded the selector deadline even though it drew after 9.87 s. The frozen local stage test took 5.13 s with the interrupted selection and 5.32 s in the fallback process. The two paths produced identical samples. Independently, all 1,333 capture files, pose records and draw counts matched the published tenth release. The automated visual results were unchanged. All 926 sound checks passed with a peak estimated timing error of 0.727% at frame 279.

[Public release 10b](https://github.com/mcbradd/openember-lookbook/commit/14eecd77837dd6fdd8e611eecbc03a4878d92c07) matched all 21 URLs, all 1,333 calibration files and all 31 player comparisons. All 13 local and public jobs passed, including the original ten-second ready check at 820 × 1180. In separate fresh Chrome processes the public stage test took 4.414 s with the parallel extension and 4.579 s with it masked. The signed public result still missed 1/157 model checks, 1/348 effects checks, 1/68 physics checks and 359/652 lighting checks. Sound passed 927/927 and camera passed 227/227.

#### Eleventh review of steering and load

**Visible steering.** The near front rim is much wider in the film than the tenth fit allowed. At frame 285 the previous projected span was about 18 pixels against a hand measurement of 52 ± 6. A new 3× raster of the actual rim, sampled across the projected hub and reported in native pixels, gives the following results. Angles are inferred from the fitted model.

| Frame | Film chord in px | Visible chord in px | Near wheel angle |
| --- | ---: | ---: | ---: |
| 284 | 55 | 51.67 | 12.92° |
| 285 | 52 | 47 | 14.83° |
| 286 | 45 | 41 | 14.30° |
| 287 | 37 | 34 | 11.52° |

This supports positive steering on approach with the fitted camera and body. It cannot identify a unique angle or reversal time. A held positive lock can also reproduce those widths. The rack crosses zero near frames 297.61 and 327.61. At 324 the left front tire occupies more screen area. At 325 and 326 the right dominates, before the second reversal. Frame 324 silhouette widths at rows 191 and 239 are 404 and 412 pixels against 421 and 429. These are edges of the entire visible assembly. The lower edge can be bodywork.

**What changed in validation.** The old supplemental rule required negative steering through the approach and a 9.4 m/s² limit at the midpoint of the axles. This fit would fail both. The new supplemental checks require positive steering over 276–290, negative lock over 300–327 and a positive catch over 328–336. They constrain midpoint acceleration by `min(14.85, 9.4 + 0.84 D / 1120)` in m/s², with added downward force `D` in newtons. The original six-category evaluator, its regions, sampling split and strict 5% boundary are unchanged. Passing the photographic checks does not validate either engineering assumption.

Check front wheel rolling against the hub velocity at 240 Hz and independently at 2,400 Hz. Test four faults by reversing or advancing the steering samples over 284–287, holding 285 through the approach, and holding 322 over 300–318. Check the rendered wheel response to the uploaded controls as well as the CPU motion. Width alone can miss all four faults.

**Alternatives tested.** Four preliminary optimizations used the same initial conditions, objective, 20 Hz sampling, locked endpoints at 228 and 336 and visible rim constraint. The added force in this experiment acted at the mass center. The final model uses a different pressure center, timing and load response.

| Normal load / weight | Midpoint cap in m/s² | Peak heading change at anchors | Peak displacement in m | Rim RMS in px |
| ---: | ---: | ---: | ---: | ---: |
| 1.00 | 9.399 | 11.491° | 1.130 | 12.59 |
| 1.00 | 13.596 | 12.607° | 1.095 | 12.73 |
| 1.65 | 9.399 | 1.364° | 0.401 | 6.08 |
| 1.65 | 13.596 | 0.091° | 0.391 | 4.37 |

The two unassisted runs did poorly from this seed. Other passive solutions remain possible. These coarse trials omitted smooth fan ramps, final power limits and the full wheel inertia checks. The eleventh fit joins the prior path continuously in position, velocity and acceleration at 228 and 336. Its largest changes at twelve-frame anchors were 1.133 m and 0.990°. Wheel phase can differ after the two paths rejoin.

**Assumed prototype.** Cubic controls at 10 Hz specify the route and steering. Wheel phases integrate at 240 Hz. The assumed 1,120 kg mass includes all new equipment, with no independent mass breakdown. Retain 1,450 kg m² yaw inertia, 1.65 kg m² per wheel, a 3.28 m wheelbase, 1.964 m track, 0.348 m tire radius and a mass center 0.235 m ahead of the midpoint and 0.40 m above the road. [McMurtry’s twin fans](https://mcmurtry.com/mcmurtry-speirling-production-form/) provide a real precedent for low-speed downforce. The clip offers no evidence of this particular hardware, control schedule or pressure.

- Paired fans ramp from rest between 9.5 and 10.75 seconds, hold until 12.917 seconds and stop by 14 seconds. Pressure follows squared speed. At peak a 2,648 Pa depression acts on 2.15 × 1.38 m centered 0.358 m ahead of the axle midpoint. The resulting 7,856 N is about 71.5% of static weight.
- An effective 8 mm gap along 7.06 m of seal, discharge coefficient 0.67 and air density 1.2 kg/m³ imply a peak flow of 2.514 m³/s. Two opposed 0.050 m² ports at mass-center height discharge at up to 25.14 m/s. Their nominal thrust cancels. Inlet drag peaks at 16.93 N and removes 220 J.
- The electrical estimate includes duct loss, jet head, fan and motor efficiencies of 62% and 90%, rotor inertia, a 93% driveline and 2 kW of suspension support. The 2,400 Hz audit finds peak wheel drive of 146.0 kW against a 150 kW limit, peak fan input of 23.32 kW and a peak combined demand of 175.61 kW against 178 kW. Total electrical energy is 1.114 MJ without regeneration. The maxima occur at different times.
- The moving seal follows a flat plane through a sliding sleeve with a ±13 mm stop. A separate 240 Hz geometry sweep excluded the reserved intervals. All 15,824 sampled lower lip points while active met the 8 mm target. After shutdown the travel stop reduced the minimum gap to 6.99 mm. There is no test of wear, debris, rough pavement, wheel hop or water ingestion. See [Szudarek et al. on fan-assisted downforce](https://www.mdpi.com/1996-1073/15/15/5549) for physical context.

**Limits of the fit.** The nominal per-wheel coefficient is `0.84 × max(1, N / 4050)^−0.16` for normal force `N` in newtons. The load dependence, its exponent and the 4,050 N threshold are assumptions. Peak axle-midpoint acceleration is 14.77 m/s² and peak mass-center acceleration is 13.42 m/s². Demand exceeds 0.84 times static weight for 2.248 s. At nominal pressure, demand reaches 97.70% of aggregate capacity and one rear tire reaches 99.94% utilization. Sampled force and yaw residuals stay below 0.001 N and 0.001 N m. That numerical agreement describes the specified force allocation.

With the route held fixed, 1% less pressure exceeds available grip for 0.015 s. A sustained 9 mm gap at regulated pressure would need an estimated 178.2 kW. Changing yaw inertia by −5% or +5% gives peak utilization of 1.002 and 1.018 over the assisted interval. The small nominal margin depends on ideal sealing and fast control. No transient suspension, fluid or wet tire simulation verifies those assumptions.

The rear tires share grip between scrub and longitudinal slip. The fronts roll ideally along their steered axes. Their thrust and lateral force come from balancing the prescribed motion, with a penalty for disagreement with a combined brush law at stiffness 12. The lateral test keeps the fitted thrust. It assigns zero discrepancy below 0.8 m/s resultant rolling and scrub speed in the whole-shot statistic and omits those samples from the active statistic. The RMS front lateral discrepancy divided by load fell from 0.101 to 0.060 overall and from 0.124 to 0.074 for active contacts. Substituting the brush forces changes the acceleration by 0.359 m/s² RMS and yaw acceleration by 0.413 rad/s² RMS. Peak acceleration disagreement rose from 2.20 to 2.53 m/s².

At frame 290.375 one front contact needs lateral force of −0.469 times its load at only 0.0049 m/s lateral slip. The steady estimate is −0.012 and a 0.15 m relaxation length gives −0.166. [Measurements of tire relaxation](https://pmc.ncbi.nlm.nih.gov/articles/PMC9459800/) illustrate why the lag depends on operating conditions. An independent challenge found that even the most favorable lateral split needs at least 0.405 and 0.446 times load on one front tire near 276.005 and 290.375, against estimated magnitudes of 0.016 and 0.012. Across the shot the fronts spend a summed 0.649 tire-seconds below 0.1 m/s tread speed while scrubbing above 0.4 m/s and delivering axial force above 40% of load. This is a fitted stunt with unresolved tire behavior.

A separate force and yaw check asks how much longitudinal traction at the fronts is unavoidable, even allowing both rear tires any force within their grip disks and the fronts independent full lateral reactions. Projecting force and moment onto 483 directions gives a lower bound of 0.547 times load on at least one front contact at frame 290.375, peaking at 0.663 near frame 304.795. A smooth combined-slip law driven by exact longitudinal rolling gives zero longitudinal force. In an illustrative model with longitudinal stiffness 18, lateral stiffness 12 and a 0.78 m/s low-speed regularizer, even the allowed rolling tolerance and short relaxation give at most 0.00063 times load. The lower bound exceeds this for 3.238 of the 4.5 seconds from 228 through 336. The release therefore assumes ideal longitudinal rolling with static reaction forces. Replacing both front force components in this diagnostic gives 2.94 m/s² RMS acceleration change, much larger than the lateral-only comparison above. This experiment preserves the motion. A predictive test would need a new trajectory with compliant, energy-accounted contact dynamics.

**Geometry and camera.** The mesh has 151,510 vertices and 242,350 triangles. Each wheel clears all 200,830 chassis triangles in the steering, rotation and suspension sweep. Open the inspection passes and orbit above the nose, across the wing endplate and below the side outlet. Follow the raised front shoulders, engine spine, separate wing and twin light guides. The floor feeds two rounded ducts through 216 mm barrels to 420 × 120 mm apertures at (±1.091, 0.400, 0.235) m. The guides and sliding seal are modeled. Internal rotor motion, pressure recovery and heating are unverified. The rear glare and road reflections share the updated guide endpoints.

At native size the actual WebGL rim chords are 51, 47, 41 and 34 pixels over 284–287. Neutralizing the uploaded steering reduces them to 41, 36, 31 and 24. Reversing its sign gives 29, 20, 15 and 11. The 1,600 × 704 construction check sees 2,190 and 2,679 front rubber pixels at 132, then 3,288 and 1,977 at 324. All 430 rear endpoint perturbations passed in the geometry trial. The nominal front endpoint pass at 276 is fragile. Left/right misses under subpixel offsets were 18/25 and 13/25 at native resolution, 5/9 and 0/9 at double size, and 8/9 and 0/9 at triple size.

The single camera follows the new path. Across 29 fixture marks horizontal RMS changed from 3.58 to 3.49 pixels, and the tower from 17.30 to 14.25. Fitting a single stationary first rail to eight views worsened RMS from 2.69 to 5.30 pixels, with a maximum of 11.25 pixels. The inferred optical stabilization includes large eye, pan and focal accelerations of 43.4 m/s², 371°/s² and 28,370 px/s². The original camera tests do not bound all background or lens errors.

**Exposure and materials.** Each shutter sample renders the scene and shares the existing opaque depth. Reproject visible surfaces in axle space across that sample interval, add tangential motion inside the steered wheel cylinders and average 3–19 bilinear taps before blending the temporal samples. Subpixel motion skips this filter. The full orbit follows the same camera. There are no extra draw calls, links or persistent history textures. The filter works in display space and approximates edge depth. Reflections and translucent spray have no independent velocity.

In the exposure study, tail error at frame 156 at 1,920 × 845 fell from 6.31 to 1.90 RGB codes against 35 full draws. The first tiny orbit step changed 0.482 codes instead of 6.571. Native silhouette-band errors rose by 0.017 and 0.020 codes at 145 and 280. These comparisons measure convergence to a denser render. Lighting failures on the 25-view subset stayed at 85/233.

The finish follows the curved glass, rolled hood edge and upper fender grain with footprint and shutter filtering. Isolating this shader with the other four modules fixed reduced canopy failures from 36 to 32 of 56 and hood failures from 9 to 8 of 12. Fender RMS worsened from 3.50% to 3.58%. At frame 192 the worst canopy channel still differed by 19.08%. The opening arch texture remains smoother than the reference.

The road uses the revised guide geometry, a finite ceiling emitter and incidence-dependent changes to the aperture, spread and intensity of the reflected beam. The additional shallow scuff has a fixed 3.687 m radius in the road plane. Its contrast varies with viewing height and incidence. The lighting pilot reduced reflection-length errors from 13.33% to 2.22% at 240 and 6.38% to 4.26% at 252. The opening length and the distant reflected neon remain problems.

**Air and spray.** The wake now thins at the bow and settles behind the rear axle. Both lateral jets use the 10 Hz pressure and sprung pose history. Wet mist samples prior poses at 60 Hz, slows under quadratic drag and lasts under 0.4 seconds. The same air displaces overlapping vapor. An independent test of the integrated prototype disabled and restored just the duct upload at 18 frames. All restores matched exactly. Across 406 active samples the largest mount and speed discrepancies were 0.722 mm and 0.146 m/s. Removing flow changed 20,374 beauty pixels at frame 276 and 13,076 at 324. The early stationary sample and those at 342, 348 and 360 were unchanged. Water pickup, outlet balance and mist opacity are assumptions. The soundtrack retains the supplied audio without adding a speculative fan track.

Against the first wake on this new camera the mean spray motion error near 240 improved from 2.06 to 1.54 px/frame over six pairs. A separate comparison used only jointly reliable pairs with public 10b. Median errors rose from 1.80 to 1.90 at 168 (three pairs), 1.05 to 1.22 at 192 (six) and 1.39 to 2.31 at 240 (three). These small samples use different baselines and statistics. The foreground and tail connection read more clearly but haze still overlaps the spray at 240.

**Independent visual review.** Relative to 10b the visible chords at 285 and 288 grew from 18 and 3 to 47 and 27 pixels against approximately 52 and 27. Mean wing error over RGB and luminance fell from 15.45% to 13.42%. At 192 the mean absolute RGB difference inside x 455–725 and y 166–266 fell from 30.8 to 20.7 codes. The first neon center at 276 moved from an error of (−2.03, −2.80) to (−7.75, −4.10) pixels. Strip 3 at 288 moved from (−0.36, +2.65) to (−3.90, +5.33). The shoulder overhang at 324, thick dark wing at 132 and spray beneath the diffuser at 288 remain open.

**Frozen local comparison.** All 331 calibration frames were present. All 15 serial functional jobs passed, including all seven viewport sizes, the 429 Ashfall projection checks and the CPU and browser steering faults. The fresh Chrome stage test took 4.843 seconds with parallel compilation and 4.888 with the extension masked. All four sampled outputs matched between the two processes. The original automated checks gave the following results before independent signed review.

| Category | Misses / checks | Median % | 95th percentile % | Maximum % | Worst observation |
| --- | ---: | ---: | ---: | ---: | --- |
| Models | 0/153 | 2.375 | 4.512 | 4.790 | 96, left canopy edge at row 130 |
| Effects | 0/345 | 0 | 3.423 | 4.615 | 228, smoke coverage |
| Sound | 0/926 | 0 | 0 | 0.670 | 313, estimated synchronization |
| Physics | 0/62 | 2.009 | 4.431 | 4.762 | 156, wheel 15 contact |
| Camera | 0/207 | 0.364 | 3.104 | 4.268 | 312, visible height |
| Lighting | 360/651 | 5.644 | 15.308 | 28.290 | 276, first neon core |

Full-frame RGB error had a median of 9.088%, a 95th percentile of 10.808% and a maximum of 14.943%. This is descriptive only. The tenth release and 10b missed 358 lighting observations, two fewer than this candidate. The scorer correctly exits with failure. The independent reviews conditionally support publishing the steering, geometry and shutter changes as work in progress after verifying the outlet coupling and supplemental tests. Neither review certifies the physical model or the visual target.

[Public release eleven](https://github.com/mcbradd/openember-lookbook/commit/a3a8250e566e07cfdcf61e70002f935fd6bcf941) matched the approved bytes at 21 URLs, all 1,333 calibration captures and 31 player comparisons. All 15 functional jobs passed in isolation. Firefox exceeded the unchanged 16-second selection limit while the capture ran concurrently. In an isolated trace it needed 13.91 seconds, with the last module received after 0.34 seconds. Fresh Chrome stage tests took 5.424 seconds with parallel compilation and 5.979 seconds with the extension masked. The warm 1,904 × 838 player on the RTX 4090 with audio presented all 361 indices at 18.1 ms p95 and 19.1 ms maximum. Estimated synchronization error stayed within 17.7 ms. Speaker latency was unmeasured.

The signed result missed 1/157 model, 1/348 effects, 1/68 physics and 361/652 lighting checks. Camera passed 227/227 and sound passed 927/927. The independent review identified raised shoulder tips, a heavy wing, diffuse mist over the road and too little spray beneath the diffuser. The rendered front wheel was closer to the source. The associated propulsion, downforce and force allocation remained assumptions.

#### Twelfth review of shutter continuity and reflections

**Shutter.** A threshold in the previous renderer replaced the spatial sampling grid with centered samples in one step. The duration and draw count also changed together as the car approached. These changes could flash a high-contrast edge even when the pose barely moved. Use a single partition of the exposure. Start new intervals at zero duration, draw at each midpoint and blend in proportion to its share of the accumulated time. Reproject each interval from its own endpoints, including the current subpixel offset in the camera. Collapse the spatial grid over two frames. Ease the longer exposure in and out over three frames and retain the full 1/48 second throughout the close pass.

Run `node tests/redline-exposure.mjs` separately from the six-category score. It drives the production exposure module with a mock WebGL context. A known angular speed makes the uploaded wheel rotation an independent measure of each interval. Reconstruct the final weights from actual blend calls. Require adjacent endpoints, matching midpoints and widths, a centered optical axis, one draw for coarse pointers, and peaks of 11, 7 and 3 draws at widths of 800, 1,904 and 2,100. The sweep excludes reserved samples and leaves a margin for the full shutter. Across ±0.0001 frame, changes in weighted absolute spatial offsets in pixels, temporal offsets in frames and mean interval width in frames must each stay below 0.0002. This is a continuity check in synthetic units. Display-code differences are measured separately.

The test rejected the previous module at nine boundaries across the three widths and passed the new one. In the isolated shutter study the mean number of draws rose by 3.46%, 2.35% and 0% respectively, with unchanged maxima. The following paired measurements compare RMS display-code changes across the same small timing step. Each entry shows the previous and revised results.

| Image width | Frame 121 | Frame 171 | Frame 244 | Frame 280 |
| ---: | ---: | ---: | ---: | ---: |
| 800 | 5.224 → 0.210 | 4.192 → 0.219 | 4.858 → 0.772 | 2.333 → 0.183 |
| 1,904 | 4.032 → 0.249 | 4.097 → 0.217 | 4.071 → 0.794 | 2.557 → 0.183 |
| 2,100 | 0.306 → 0.306 | 0.252 → 0.252 | 0.815 → 0.815 | 2.890 → 0.182 |

At 2,100 pixels the first three boundaries have no spatial grid switch. A single channel still changed by as much as 124 codes at frame 121. The remaining frame 244 change also appears without the grid. Rasterization and other moving layers warrant separate checks. Replacing just the shutter on release eleven changed only the beauty captures at 122, 170, 245, 278, 279, 320, 321 and 330. The original automated calibration statistics were unchanged.

**Body and steering visibility.** The front cover has a tucked crown, a rolled flange and a supporting strip over its leading return. A folded carrier closes the lamp aperture at oblique angles. Three dipped-beam lenses and a small outer fill sit on a bracket behind the forward-curving guide. The final assembled body has 151,876 vertices and 242,770 triangles, including 201,250 chassis triangles per wheel sweep. A wider shoulder trial completely hid the right tire at 322. A thinner wing increased red error at 168 from 16.7% to 19.6%. Both changes were rejected.

In the body trial the lateral variation of the leading red edge over rows 143–175 fell from 13 to 7 pixels on each side at 324. The upper contour remains squarer than the reference. The 284–287 rim chords remained 51, 47, 41 and 34 pixels. At 276 all 43 discrete subpixel trials passed at both lamp ends, with worst errors of 4.45% and 2.76%. These are sampled offsets at three resolutions. The left endpoint was sensitive to these offsets in the previous release. The bright width at 312 grew only from 76 to 77 pixels against 94. The steering envelope remains ±0.45 radian. A wider 0.46 radian sweep already finds potential interference with the floor and front liner.

**Wet reflections.** On the previous release, averaging over the 13 marked pools gave 11.595% mean absolute RGB and luminance error despite a mean absolute signed RGB bias of only 1.309%. Within each rectangle a cosine decomposition attributed 0.4% of squared luminance error to the mean level. Periods of at least 24 pixels accounted for 31.6%, periods from 8 to 24 pixels for 34.0% and shorter periods for 34.0%. In the finest band both images had similar RMS contrast but nearly uncorrelated detail. Allowing a five-pixel translation reduced luminance error only from 11.286% to 10.832%. A shared angular fit that reached 9.621% on its inputs rose to 13.311% when poses were left out. These are diagnostics on calibration views only. The render uses no translated images or fitted image textures.

The finite emitter now averages part of the unresolved facet variation inside the brightest area and keeps discrete glints near the outer edges. A short capillary wave and diagonal aggregate texture use ground coordinates. In the isolated trial mean pool error fell to 11.199%. Twelve views improved, while 348 rose from 15.524% to 16.163%. All 52 color and luminance measurements still missed. All 52 edges, 13 lengths and 39 pool effects checks passed. Shifting the rendered diagnostic cutoff by one code either way preserved the extent passes. Raising it by three codes lost passes at 240 and 348. The official cutoff did not change.

An independent check compared adjacent-frame luminance RMS in each pool window, using up to four calibration pairs on either side. Mean absolute disagreement over 13 windows fell from 3.56 to 2.17 codes with the revised road and exposure. The pools at 312 and 324 were too smooth. At the end the last four intervals averaged 3.25 codes against 1.19 in the film and 1.30 in release eleven. The fixed windows include motion of the lamps as well as the water.

**Spray and rear lighting.** Four guide-lit regions beneath the wing and near the diffuser respond to body velocity, tire losses, brake brightness and the two outlet flows. A thin film leaves the diffuser lip under gravity and drag. In an isolated trial the mean of the four tail channel errors fell from 16.92% to 13.82% at 204 and from 12.48% to 10.53% at 216. At 240 the median horizontal motion of spray changed from −9.92 to −8.96 px/frame against −7.95. Median two-dimensional error fell from 2.31 to 1.44 px/frame over just three reliable pairs of six. Overall effects RMS rose slightly from 1.365% to 1.374%. The spray remains too fast in that view, the under-wing center too open at 168 and glints too red and sparse at 288.

An independent interruption of the outlet upload in the integrated pilot changed 42,737 beauty pixels at 288 with a peak difference of 105 codes. Restoring the upload reproduced the same output exactly. The additional interaction with lighted mist affects that count. It measures coupling in the renderer and provides no evidence of the actual strength or existence of fans in the film.

**Rejected motion trial.** An alternative route reduced time spent with high thrust on almost stationary, scrubbing front tires from 0.649 to 0.322 summed tire-seconds. Its active lateral brush discrepancy fell from 0.074 to 0.069 times load, but substituting both force components still changed acceleration by about 2.93 m/s² RMS. Peak camera acceleration increased from 43.4 to 49.3 m/s² and peak tower error rose from 24.76 to 26.34 pixels. That route was rejected. The visible changeover of the dominant tire around 325 has about one frame of uncertainty. It does not give the instant of steering reversal. The rim chord at 285 also has about six pixels of uncertainty.

Earlier in the maneuver the visible face of the first front wheel persists too long. In the film it appears about 47–52 pixels wide at 96 and 13–19 pixels at 108, nearly closing by 111–114. The rendered near-side metal remains visible too long around 110–120 and again near 156, when the opposite tire should already show more tread. Blur and lighting affect both observations. The new path below addresses this visible mismatch. No new photographic tolerances follow from them.

In release eleven, across the return from 312 to 336 the endpoint wheel labels refer to different wheels. Tracking the left lamp instead with two band heights and five cutoffs gives displacement errors of 1.06–1.80% over the full interval but 3.87–5.50% and 4.84–7.51% over its two halves. In the combined pilot the second half gave 4.38–7.24%. These ranges describe detector sensitivity to glare and window choice. They are separate from the fixed score and do not establish confidence intervals.

**Early steering fit.** The final solve changes 36 adjacent control rows of the 10 Hz cubic spline. Their support covers frames 84–177.6. Position, heading, rack, rear slip, lateral force allocation and the camera arm move together. The lens, moving crop, wheelbase, mass, yaw inertia, pressure and motor models are unchanged. The updated path preserves the registration at 120, 132 and 168 to within 0.03 pixel at the reflected lamp endpoints. The early body moves by up to 60 mm and 0.401°, and the eye by up to 101 mm. Relative yaw stays fixed. Peak chassis jerk increases from 34.35 to 41.46 m/s³ and peak early pan acceleration from 71.39 to 106.75°/s².

The following comparison holds the revised materials and body fixed. It measures the largest connected rim and center-lock component across five rows around the projected hub at 800 × 352. The measurements differ from projected, unoccluded lip widths. They also use a different convention from the single-row finish-4 test on the closing pass.

| Frame | Prior path, px | New path, px |
| ---: | ---: | ---: |
| 96 | 51 | 49 |
| 102 | 41 | 33 |
| 108 | 23 | 18 |
| 114 | 17 | 10 |
| 118 | 11 | 6 |
| 120 | 6 | 4 |
| 122 | 1 | 2 |
| 156 | 19 | 14 |
| 158 | 14 | 9 |

The visible metal narrows sooner but persists too long. At 114 the area is 736 px². At 123 it is still 25 px² and disappears a frame later than on the old path. Across 18 larger wheel crops mean RGB error barely changed, from 6.987% to 6.993% on the same materials, versus 7.071% on release eleven. Near 156 the tread and outer rim are still sensitive to lighting and blur. The fit reaches 0.44853 radian. The conservative clearance check found potential contact with the liner and floor at 0.46 radian, so the steering stop remains at 0.45 radian.

**Supplemental steering regression.** At frame 108 the two fitted steering angles increased from 20.5° and 17.0° to 24.4° and 19.6°. At 156 they increased from 17.7° and 14.9° to 24.0° and 19.3°. Both now reverse between 161 and 162, one frame later. An independent control run rejected the previous steering at 108. The CPU and served WebGL checks take 46 calibration samples across frames 96–124 and 144–164. For both front wheels, check positive steering near 108 and 156, release from both locks, the sign change by 164, unwrapped phase and 240 Hz centered hub velocity along each wheel. These are movement checks on the fitted model. The peak absolute rolling discrepancy is 0.0000893 m/s, below the existing 0.005 m/s bound. For each wheel in each excursion the test must reject frozen steering, frozen phase and a 20% change in local rotation rate. The late steering, phase, clearance and shader fault checks still run.

At 108 and 156, changing just the visible front wheel phase by 0.37 radian changed 142 and 65 material or part pixels respectively. Setting that wheel’s steering to zero changed 3,298 and 1,196 pixels. Restoring its controls reproduced the original ID buffer. The 1,600 × 704 construction check found 2,115 and 2,534 front rubber pixels at 132 and 3,064 and 1,733 at 324. Rubber still changes screen dominance at 325. The earlier rim fit did not change the mechanism of the catch.

**Physical tradeoff.** An independently reviewed alternative lowered the early active brush discrepancy to 3.14% of load but missed the reflected pool. That assessment applied to a different trajectory. The selected solution passes the unchanged force and power bounds. It increases active lateral discrepancy at stiffness 12 from 2.11% to 5.12% over 110 up to 122 and from 2.44% to 5.08% over 154 up to 160, omitting reserved intervals. In the first interval, stiffnesses 8 and 16 yield 4.23% and 10.36%. Only one front tire is above the active-speed cutoff throughout the second interval. Over the full shot the active discrepancy rises from 7.40% to 7.58%. The front tires still use ideal rolling with inferred longitudinal reaction. These checks cannot establish predictive combined-slip physics.

The peak rear heat rate rises from 85.47 to 92.51 kW over the early maneuver. A rear wheel can differ in phase by 303° during the turn. Phase is never reset. Across 15,401 later samples, body position, rack, tire state, lens and camera agree with the previous fit, while the retained wheel offsets are about +8.55°, −3.70°, +0.016° and +0.012°. The film provides no independent wheel phase or drive torque measurements. The final 2,400 Hz audit reports 175.61 kW peak electrical input, 146.00 kW wheel power, 1.116 MJ total input, 0.0257 J positive contact work and −0.00166 J mechanical imbalance.

**Canopy and tires.** A swept lacquered carbon post now closes the rear glass. An earlier variant left only 2.98 mm between seal centerlines with 13.5 mm combined radii. The revised separation is 17.09 mm at the closest sampled point, giving 3.59 mm nominal clearance. Two curved fixture returns follow glass normal and viewing direction. A narrow drainage ripple changes the service-panel glint. In the material trial canopy RMS fell from 7.95% to 6.73%, with 32 of 56 checks still outside tolerance. Hood RMS fell from 5.61% to 5.55%, with eight of twelve misses. Canopy red at 192 worsened from 19.08% to 19.69%. At 96 the canopy edge is eight pixels out over a 167-pixel span. One more pixel would fail the original gate.

With motion fixed, the revised rubber reduced mean tire error over selected approach views from 5.77% to 5.27%. Median green on the upper shoulder increased from 18.73 to 24.55 codes against 21.91. Lower tread fell from 13.64 to 10.64 against 2.64. Across 14 adjacent pairs the median green change increased from 2.21 to 2.74 codes RMS against 2.93. The grooves and highlights follow the wheel but some shoulders overshoot and the tread is still too bright.

**Final spray and trail.** The selected effect varies light with the age of the dense droplet layer. Against the preceding spray trial on the same path, the beauty changed at 37 calibration frames between 141 and 180 and in two player views. Smoke-density and component masks matched. At frame 168 the streak’s red mean is 199.76 against 200.72, but its standard deviation is 25.86 against 38.43. Tail red error grew by 0.45 percentage point. Across the five motion windows at 108, 144, 168, 192 and 240 the median reliable two-dimensional error changed from 1.73, 1.41, 1.90, 1.22 and 2.31 to 1.49, 1.23, 1.65, 1.07 and 1.44 px/frame respectively. Half of the low-bank and spray pairs were unreliable. At 192 a small median drift changed direction. These samples cannot establish overall motion accuracy.

**Camera review reopened.** The original camera checks pass, yet the distant red tower reverses direction during the return. In 37 calibration views over 285–324, three horizontal high-pass kernels located the ridge within 2.5 pixels of one another. The film moved left in all 33 adjacent pairs. The render moved right in 13. Horizontal position error was 13.50 pixels RMS and reached 26.48 pixels at 311. Median velocity was −1.64 px/frame in the film and −1.23 in the render. The respective ranges were −4.48 to −0.69 and −15.40 to +7.71. Both releases use the same late camera. This evidence withdraws the earlier positive visual camera verdict. The historical signed record and original calibration remain intact. Correct the rigid world registration and camera trajectory together, then repeat this motion test alongside the original checks.

**Frozen local comparison.** All 331 calibration frames and all expected automated observations were present.

| Category | Misses / checks | Median % | 95th percentile % | Maximum % | Worst observation |
| --- | ---: | ---: | ---: | ---: | --- |
| Models | 0/153 | 2.375 | 4.540 | 4.790 | 96, left canopy edge at row 130 |
| Effects | 0/345 | 0 | 3.542 | 4.623 | 228, smoke coverage |
| Sound | 0/926 | 0 | 0 | 0.853 | 298, estimated synchronization |
| Physics | 0/62 | 2.009 | 4.431 | 4.762 | 156, wheel 15 contact |
| Camera | 0/207 | 0.378 | 3.104 | 4.268 | 312, visible height |
| Lighting | 355/651 | 5.491 | 15.252 | 28.290 | 276, first neon core |

Lighting misses fell from 360 to 355, with RMS error falling from 8.083% to 7.821%. Effects RMS increased from 1.365% to 1.432%. The cold stage test took 5.537 seconds with parallel compilation and 5.563 with the extension masked. The four sampled outputs matched. Peak estimated local synchronization error was 17.05 ms. Full-frame RGB median, 95th percentile and maximum were 9.033%, 10.803% and 14.895%. The original scorer still exits with failure. The incremental changes leave substantial visual, camera and physical discrepancies.

[Public release twelve](https://github.com/mcbradd/openember-lookbook/commit/7f887e60155dd64323bccc6e1aeef1c90cbd6d54) matched all 21 requested URLs, 1,333 calibration files and 31 player views. All 16 functional jobs passed locally and publicly. Warm Chrome playback with audio on the RTX 4090 at 1,904 × 838 presented all 361 frame indices with an 18.1 ms 95th percentile interval and 18.6 ms maximum. The signed review missed one check each in models (157 total), effects (348), physics (68) and camera (227). It missed 356/652 lighting checks. All 927 audio checks passed.

#### Thirteenth review of launch and camera motion

**Launch.** The film shows the nose rising and the wing dropping while the front wheel center stays nearly still. The first crest precedes appreciable rear wheel torque in the fitted motion. A driver-commanded hydraulic preload is one possible explanation. The film and mixed audio cannot establish its presence. The shot uses a symmetric settling pulse followed by 11 overlapping 0.27-second force pulses. The sprung body responds in pitch and heave at 240 Hz with an assumed 940 kg mass, 980 kg m² pitch inertia, 12 rad/s natural frequency and 0.20 damping ratio. The trim settles by 1.64 seconds, with peak pitch 11.16 mrad and peak launch stroke 18.32 mm. The nominal horizontal dynamics and four wheel phases are unchanged.

Across 34 opening calibration frames, mean absolute vertical tracking errors fell from 3.47 to 0.97 pixels for the nose, 2.79 to 0.85 for the hood and 3.32 to 0.71 for the near lamp. At frame 12 the nose rises six pixels against ten in the film, the hood rises ten against eight and the wing drops two against four. The hood highlight also shifts eleven pixels horizontally against three. Across the opening hood box (0–24), mean absolute green-channel error fell from 14.43% to 8.21%, while at 348–360 it rose from 5.22% to 5.36%. The assumed 18.5 mm stroke at each end of a 3.28 m wheelbase limits pure pitch to about 11.3 mrad. The nose would rise only about 6.8 pixels at that limit.

**Engineering assumptions.** The selected trim accounts for the small longitudinal displacement of the sprung mass as it pitches. The first trial exceeded the assumed rear capacity by 0.079% near frame 32.2 when this displacement was included. Adjusting seven rear force pulses after 0.602 seconds changed projected nose height by less than 0.05 pixel. Under the geometric sensitivity check, peak tire utilization is 0.99943 at nominal center height, 0.99975 at +10 mm and 1.00011 at +20 mm. Adding wheel spin and baseline vertical acceleration in a separate stress check gives a peak of 1.00318 and exceeds unity for 0.371 s, versus 0.357 s previously. These sensitivities go beyond the nominal planar torque and force checks. A fully coupled suspension and tire solution remains open.

The separate launch circuit assumes 800 mm² struts, a 5 MPa regulated rail, a 5.1–5.5 MPa header and a 2 kW pump. With ideal delivery and 65% efficiency two analyses require 22.34–22.37 mL from a precharged reserve with 30 mL usable. At 60% efficiency demand reaches 31.44 mL and exceeds that reserve. The usable volume excludes the compressed gas volume. Modeled recharge costs 2.90 kJ over two seconds, outside the existing wheel and fan totals. Real valve delay, pump response and friction are unknown.

**Camera.** The shared rig adjusts orbit, dolly, view angles, focal length and optical center. One outer emitter moves 60 mm along X on its existing support, with the same position for direct and reflected light. The tower stays fixed. A camera trial that reduced tower error but lost the streak and reflected lamp boundaries was rejected. The selected view reduces peak eye acceleration over 210–334 from 43.40 to 35.05 m/s² and peak pan acceleration from 371 to 217°/s². It increases peak focal rate from 508 to 986 px/s and peak optical-center speed from 234 to 302 px/s. The mechanism of this apparent stabilization is unknown.

| Tower diagnostic at 285–324 | Release twelve | Revised camera |
| --- | ---: | ---: |
| Wrong direction in adjacent pairs | 13/33 | 0/33 |
| Horizontal position RMS | 13.50 px | 4.39 px |
| Peak horizontal error | 26.48 px at 311 | 9.75 px at 286 |
| Horizontal speed RMS error | 5.86 px/frame | 0.85 px/frame |

The same 37 visible positions informed the camera fit. The direction is corrected in these calibration pairs, but peak leftward speed is only 2.66 px/frame against 4.48 in the film. This evidence does not establish the path at unseen times.

Run `node tests/redline-camera.cjs` against the served build. Verify that the nose and lamps move together, the rear wing moves in the opposite direction, the front hub stays within half a pixel of its initial height before release, and the pitch rebounds. In the shaded return, locate the narrow red ridge with three horizontal difference-of-Gaussian filters without using the projected point to select a peak. Check each center against the same fixed tower axis, then test net travel and all 33 adjacent movements. The old build failed both the nose and tower checks in buffer replay. On the local candidate the tower travels 62.79 pixels and stays within 0.26 pixel of its projected axis. This measures internal agreement only. Frozen nose and reversed tower mutations must also fail. These checks use rendered controls and pixels alone. They remain separate from the original photographic scorer.

**Construction and finish.** The roof intake has a 322 mm outer lip, 284 mm opening, recessed seal and a 164 mm carbon passage that rises 6 mm over the glass. The measured minimum vertical separation is 10.52 mm at the bore and 10.15 mm at the gasket. Hood ducts have tapered lower returns and deeper vanes. The clearcoat catches the lamp housing at the turned edge and grain varies beneath the upper reflection. All four wheel sweeps clear 206,154 chassis triangles in a 154,674-vertex, 247,674-triangle mesh. In the opening view the thresholded aperture spans columns 524–563, previously 537–566. It remains one row too tall at each end. Eight of twelve tagged hood checks still miss.

**Wet optics.** The outer return and front aperture share one corner. Subtracting their overlap as the lens turns toward the viewer keeps the housing from doubling the reflected beam. Grazing rays can still see beneath the lip. The angular spread and slope distribution remain estimates. Check the area above 150 luma codes around the side return as well as the fixed pool windows. The revised counts at 276, 277 and 304 were 458, 374 and 410 pixels against 445, 368 and 407. A matching area cannot establish the intensity, shape or timing of individual glints. In a separate road comparison mean error rose from 5.04% to 5.24% over 273–284 but fell from 10.10% to 6.16% over 299–312. All 65 white-pool extent and length checks and 39 effects checks pass. All 52 pool color and luminance checks miss.

**Rear wake.** During the spin, yaw rate at emission controls how the tire film rises, narrows and settles. Crossflow moves mist beneath the wing. The historic lamp axis and droplet age control the direct streak. At 306 the illuminated red fraction over the upper 170 rows falls from 52.4% to 23.5%, against 24.4% in the film. In the last 112 rows mean luminance falls from 67.9 to 39.8 codes against 36.6. These regions also contain bodywork and reflections. They cannot isolate a physical fog density. Mean full-frame RGB error over 300–312 falls from 12.37% to 9.42%, then increases from 9.17% to 9.42% over 313–324.

**Frozen local result.** All 331 calibration frames and expected observations were present. This table uses the original automated checks before signed visual review.

| Category | Misses / checks | Median % | 95th percentile % | Maximum % | Worst observation |
| --- | ---: | ---: | ---: | ---: | --- |
| Models | 0/153 | 2.395 | 4.601 | 4.790 | 96, left canopy edge at row 130 |
| Effects | 0/345 | 0 | 3.639 | 4.737 | 252, streak coverage |
| Sound | 0/926 | 0 | 0 | 0.691 | 301, estimated synchronization |
| Physics | 0/62 | 2.058 | 4.435 | 4.762 | 156, wheel 15 contact |
| Camera | 0/207 | 0.194 | 3.115 | 4.819 | 96, visible height |
| Lighting | 335/651 | 5.233 | 14.512 | 33.297 | 288, first neon core |

Lighting misses fell from 355 to 335 and RMS error from 7.821% to 7.669%. The duct red channel at 300 was the only new miss. The largest error rose from 28.290% to 33.297%. Estimated synchronization error peaked at 13.83 ms. Exploratory full-image RGB mean fell from 9.0605% to 8.8951%. Median, 95th percentile and maximum were 9.042%, 10.325% and 11.001% with the maximum at 297. The score remains a failure. The improved return movement does not establish film agreement, tire force closure or a unique mechanical explanation.

All 17 serial functional checks passed locally, including seven viewport sizes. The two cold startup runs took 6.03 s with parallel compilation and 6.13 s with the fallback. All four sampled renders agreed exactly between those runs.

**Thirteenth release verification.** The [deployed revision](https://github.com/mcbradd/openember-lookbook/commit/d0510d667db7607663fb7a0e7d97c9f67d37b242) matched all 21 checked URLs, 1,333 capture files and 31 player captures. The 17 serial functional checks passed locally and publicly. The warm sound-on Chrome run reached all 361 indices at 1,904 × 838 on an RTX 4090. Frame time was 18.1 ms at the 95th percentile and 19.0 ms at worst. The public synchronization estimate peaked at 19.55 ms. Signed review put the miss counts at 1/157 for models, 1/348 for effects, 0/927 for sound, 1/68 for physics, 1/227 for camera and 336/652 for lighting. The camera direction check alone could not establish the full return match.

#### Fourteenth review of wheel slip and the moving shot

**Physical interpretation.** The new fit permits wheelspin and braking slip at the powered front axle. All 3,601 states sampled at 240 Hz preserve the preceding camera, chassis path, steering, launch, contact loads, inferred forces and rear wheel motion. For each front tire let `u` be hub speed along the steered axis and `s` be lateral speed. A signed 20 Hz cubic spline supplies longitudinal slip speed `d`. Integrate `(u + d)/0.348` from zero at 240 Hz to render wheel angle. Relative to ideal rolling the offsets peak at 2.75 and 2.46 radians. The first 1.70 s and parked angles are preserved by design. With longitudinal force `T` and lateral force `Y`, road heating is `T d − Y s` and shaft torque is `0.348 T + 1.65 (u′ + d′)/0.348` in SI units. Only the rear loss drives visible tire smoke.

This is a conditional planar inverse fit. Wheel 15 at frame 324 has a hub speed of 0.005 m/s, tread speed of 1.058 m/s and lateral scrub of 1.164 m/s. Neither a finite contact patch nor a fully coupled suspension response is solved. Tracking the seven modeled cooling ports over 90 visible adjacent wheel pairs confirmed that the diagnostic geometry rotates with its own phase. Only four pairs distinguished the two laws clearly. Reflections, occlusion and shutter integration obscure the pattern in the shaded shot. Matching ports in the film are unverified. The film cannot select a unique wheel law from this evidence.

**Tests.** Run `node tests/redline-motion.mjs`, `node tests/redline-force.mjs`, `node tests/redline-catch-cpu.mjs` and `node tests/redline-catch.cjs` against the same candidate. Only the zero longitudinal targets in the three ideal rolling checks change. Evaluate the signed command and derivative from the 301 independently exported control pairs in `tests/redline-slip.json` with a cardinal cubic basis. Keep every earlier photographic threshold, steering and lateral check. Peak speed residuals were 0.000000613 m/s against the 0.000010 m/s limit at 2,400 Hz and 0.00099424, 0.00024744 and 0.00022815 m/s against 0.005 m/s at 120 Hz, on the full 240 Hz grid and on the late 240 Hz pairs respectively.

Reconstruct both world hub velocities at each of 3,600 midpoints using two symmetric secants. Compare unwrapped angles from zero on the CPU and in the served module. Read the actual wheel uniform on the sampled draws and retain the rendered influence checks. The CPU and served module matched the integral within 0.000000001 radian. Frozen, swapped, unsigned, inverted, stale and scaled slip or phase, a missing torque derivative and inverted loss were rejected. A sustained 0.37 radian offset applied equally to the previous, current and next sample over 110–122 evades a local speed check. The absolute phase test rejected it on either wheel. Injecting that offset at upload alone also failed on each front wheel.

**Independent comparisons.** The lateral check holds thrust fixed and limits available grip accordingly. The radial comparison substitutes both front force components. With `v = hypot(u, 0.78)`, form the pair `(18 d/v, −12 s/v)` of length `q`. Retain direction and set magnitude to `μ [1 − max(0, 1 − q/(3 μ))³]` in normal-load units, using zero at zero length. Stiffness and low-speed response remain assumptions. The same 46,412 tire samples at `hypot(u, s) ≥ 0.8` m/s enter both moving-contact comparisons at the 2,400 Hz midpoints. Acceleration changes use the entire shot.

| RMS discrepancy | Previous | Revised |
| --- | ---: | ---: |
| Held thrust, lateral force / load, original tread cutoff | 0.07578 | 0.07754 |
| Held thrust, lateral force / load, fixed hub cutoff | 0.07578 | 0.07623 |
| Radial law, longitudinal force / load | 0.58561 | 0.10910 |
| Radial law, lateral force / load | 0.33656 | 0.16782 |
| Both fronts substituted, acceleration in m/s² | 2.9403 | 1.2175 |
| Both fronts substituted, yaw acceleration in rad/s² | 2.7809 | 0.8989 |

The original tread cutoff now omits a whole wheel in the inspected approach interval from 110 up to 122. High thrust and scrub near standstill fall from 0.644 to 0.105 tire-seconds by tread speed but remain 0.644 by hub speed. The proposed law cannot reproduce every fitted reaction. At 134 the braking demand on wheel 14 is 0.837 of load. Nonnegative spin caps it at 0.537. At 204 exact drive inversion would need 16.35 m/s of slip versus at most 2.14 under the front power and acceleration assumptions. Large lateral discrepancies remain near 276 and 290.

**Margins.** Front heat rises from 15.67 to 35.30 kJ. Additional longitudinal heat is 10.52 and 9.11 kJ per tire. Positive front drive work rises from 83.26 to 92.97 kJ while braking falls from 33.02 to 23.09 kJ. The signed wheel energy residual is −0.00170 J. The 4,800 Hz audit found peak front shaft torque of 1,193.07 Nm, front drive of 19.781 kW, total drive of 147.525 kW and electrical draw of 177.247 kW. Reducing assumed efficiency from 93% to 92.5% raises peak draw to 178.105 kW, above the 178 kW budget. A 9 mm seal gap at 93% also exceeds it.

Nominal grip utilization peaks at 0.99943. Independently transferring just the change in wheel angular momentum onto the fixed loads shifts normal load by up to 20.87 N and reaches 1.00265 utilization, above capacity for 1.573 s. Including all wheel axes and steering rates raises the previous sensitivity peak of 1.06128 to 1.06323 and the time above one from 10.371 to 10.396 s. Moving the mass center 10 mm vertically in either direction also breaks the full-shot bound. These are one-way perturbations without retuning. The nominal checks cannot certify physical closure.

**Front panels and lamps.** The hatch corner now shares its edge with the cooling channel. The cover turns up into the fender valley. A common leading section for the arch and shoulder removes a 58 mm fold in the surface. The cheek turns under the lens and the inner ramp rolls over a separate carbon return. Panel joins, louver blades and fasteners remain separate geometry. The assembly has 161,172 vertices and 259,310 triangles. Its four wheel sweeps clear 217,790 chassis triangles at the original 1.00 mm padding and at 1.05 mm. On the preceding and revised meshes, a conservative 1.25 mm probe overlaps the part 4 intake at wheel 14. This does not establish contact or a manufacturing tolerance.

Lowering the fixed light guide by 8 mm at the apex and recessing the shield by 7 mm opens the aperture through the turn. At 276 the previous camera and lens could miss one tip under a fractional pixel shift even when the nominal view passed. Changing only front spin left those masks identical. The revised geometry passed 187 whole-stage perturbations in the assembly preceding the disc shader, with a maximum endpoint discrepancy of 4.41%. The outer lens still shows a kink at a high orbit, and the hood gap remains conspicuous. At 324 the measured silhouette widths on rows 191 and 239 are 403 and 409 pixels against 421 and 429.

**Disc and glass.** The floor reflection on the brushed wheel cover follows steering and the view, with a wider reflection when rolling on water. The brushed pattern rotates with the wheel. Across the same 90 qualifying wheel pairs, alignment between the seventh angular harmonic of rendered green and predicted rotation improved from 0.358 to 0.621. The port geometry stayed at 0.961. Mean masked RGB error in 136 front-wheel views fell from 8.22% to 7.91% relative to the assembly before this shader. Errors rose at 204, 264 and 300. The highlight can still look stationary.

The revised windshield uses a ceiling diffuser beyond the low baffle and a reflected inner edge. The post catches less of the light and the gasket interrupts the arc. In the isolated 39-view material study, mean visible glass RGB error fell from 10.99% to 9.75%. The fixed canopy checks still missed 28 of 56 channels, with local regressions around 310–312. The source shape and glass curvature are inferred.

**Traffic and wet pavement.** The crossing now has an underside, joists and breaks in the parapet. Distant vehicles cast narrower elongated headlight reflections with separate edge sheen. A proposed service lamp 7.5 m above the road at lane coordinates (4.8, −25) m feeds both direct and reflected light. The long white reflection near the high turn is consistent with several possible sources. Its height, obstruction and true origin remain uncertain. In an earlier trial, aligning adjacent views by the fitted ground motion gave a median high-frequency green correlation of 0.814 in the 13 white-pool windows versus only 0.042 in the film. That gap still warrants checking wave motion, reflection direction and camera translation.

**Mist transport.** Fresh spray starts at the moving rear contact. Older droplets enter a crosswind over about 0.125 s and the extra velocity fades over 0.3 s. The lower sheet, upper bank and cooling vapor have distinct scattering and settling responses. Around 288 all five common tracked pairs move left in the new render, up from none in the previous release. The foreground near 192 still has nearly zero median horizontal motion against +0.41 px/frame. At 240 only two common pairs survive and median horizontal motion is too fast at −9.67 against −6.72 px/frame. The median two-dimensional error near 144 rose slightly from 1.26 to 1.27 px/frame. These measurements track projected appearance and cannot determine actual air speed.

**Frozen local result.** All 331 calibration frames were present. The original automated scorer returned a failure. The table excludes the separate signed judgments.

| Category | Misses / checks | Median % | 95th percentile % | Maximum % | Worst observation |
| --- | ---: | ---: | ---: | ---: | --- |
| Models | 0/153 | 2.525 | 4.630 | 4.790 | 96, left canopy edge at row 130 |
| Effects | 0/345 | 0 | 3.455 | 4.705 | 252, streak coverage |
| Sound | 0/926 | 0 | 0 | 0.631 | 319, estimated synchronization |
| Physics | 0/62 | 2.058 | 4.277 | 4.762 | 156, wheel 15 contact |
| Camera | 0/207 | 0.194 | 3.135 | 4.819 | 96, visible height |
| Lighting | 325/651 | 4.939 | 14.515 | 33.446 | 288, first neon core |

Lighting misses fell from 335 to 325 and RMS error fell from 7.669% to 7.535%. The largest lighting error rose from 33.297% to 33.446%. The only new miss was the smoke green channel at 120, up from 4.891% to 5.201%. Smoke misses fell from 61 to 54 of 96. All 24 spray and all four traffic channels still miss. Traffic RMS improved from 12.25% to 8.67%, while the wet streak RMS rose from 9.19% to 9.20%. The overall median crossing below 5% leaves hundreds of regional failures unresolved.

The synchronization estimate peaked at 11.76 ms. The worst percentage uses an individual cue interval as the denominator and can occur at a different time. Exploratory full-image mean RGB error fell from 8.8951% to 8.7944%. Median, 95th percentile and maximum were 8.915%, 10.145% and 10.964%, with the maximum at 297. The change does not establish a match in unseen views.

The implementation contracts are executable and the live candidate demonstrates the full shot. Multiple checks share the same pixels, view or physical cause. Their counts cannot establish a probability of success. Visible disagreement in the body, smoke, reflections and other lighting prevents a credible claim of 95% confidence in meeting every tolerance in one pass. The release remains a work in progress until the independently verified live result clears every category. The blind set remains sealed.
