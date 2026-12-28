# From one still to a 15-second loop and an interactive scene

Start with the strongest visual relationship in the still. In Ashfall it is the volcano reflected in a curved visor. In Redline it is the light under the car. Write down what should happen to that relationship when the camera moves, when the subject moves and when time stops. Those three observations give you a first shot, a construction problem and a test.

The historical examples cover revisions `65cd37a` through `9ea6aaf`. The reel is a separate edited film. Ashfall has a directed ten-second orbit. Redline has a finite drift with a terminal image at 15 seconds. The eighth study, [Orrery](ORRERY.md), applies this workflow to a 15-second loop with shared scene code and separate offline and live renderers. See the [scene comparisons](SCENE-AUDIT.md), [Ashfall measurements](CLAY-REVIEW.md) and [Redline evaluation](REDLINE-SPEC.md) for the earlier results.

## 1. Set the shot contract before generating motion

Keep a one-page sheet beside the source. Give each row a decision and an observable check.

| Record | Example decision and check |
| --- | --- |
| Source and rights | Identify the supplied or generated still, permitted uses, crop, orientation and color space. Record a private digest and recipe. Compare the opening frame at the agreed aspect. |
| Delivery | Choose dimensions, frame rate, duration, color conversion, audio rate and file format. A 24 fps loop has 360 distinct pictures. Specify a separate endpoint for a finite player if needed. |
| Composition | Mark the subject bounds, horizon, one near occluder, one distant anchor, the main light and a contact point in source pixels. Preserve the silhouette and the negative space around it. |
| Motion | Describe one action, its anticipation, contact, release and recovery. Give each a time interval. Decide which parts must return to their starting state and which can leave the frame. |
| Camera | Set the directed path, lens range, pivot, orbit limits, nearest inspection distance and portrait framing. List the surfaces that become visible at each extreme. |
| Interaction | Give each input a visible consequence. For example, a tap starts a pulse at the front strand under the pointer. Pause, reverse seek, reset and exit have explicit expected states. |
| Evidence | Set the tolerances, masks, visibility rules, device budget and independent review procedure before fitting. Separate what the still shows from assumptions about scale, depth, hidden structure and forces. |

Trace the visible contours on a copy. Draw the proposed side and rear views. Mark guessed surfaces and uncertain overlaps. A single image leaves many lens and depth combinations possible. If the master reveals a new side, check whether the design survives that turn before spending time on fine detail.

## 2. Make and freeze the master

Work privately. For a supplied still, preserve the original and work from a color-managed copy. For a generated still, save the model, seed, settings and selected output. Check anatomy, repeated parts, joins, text, reflections and perspective at full size. Correct a broken hinge while it is still one image.

For local work, follow the local-atelier instructions. Run `atelier.cmd doctor`, check the local queue and keep one heavy GPU job active. Reuse the loaded model for variants. Read the final job record for actual files and elapsed time. Free GPU memory before switching to another heavy application. Inspect results directly and keep prompts, source clips and rejected variants outside the public checkout.

1. **Test the hardest movement first.** Make a short low-resolution turn or contact test. Compare the silhouette, attachment points and reflections against the still. Reject a take that grows a second hose, trades left and right parts or slides a wheel through the floor.
2. **Plan the return.** For a first pass, use 0–3 s to establish the subject, 3–7 s to build the action, 7–11 s for its consequence and 11–15 s to return through a motivated camera or lighting change. Pick a path that can close naturally. A long one-way drift may need an occluded cut or a different route.
3. **Choose the time base once.** The local video workflow accepts `4n + 1` frames at 16 fps with dimensions divisible by 16. A 241-frame sequence includes the sample at 15 s. Check both ends. If converting to 24 fps, sample by presentation time and inspect fast edges for interpolation artifacts. A direct 24 fps render avoids that conversion.
4. **Test the seam.** For period `P = 15`, use `phase = t/P - floor(t/P)`. Evaluate frame `i` at `i/24` for `0 ≤ i < 360`. Frame 360 is a closure probe. Compare it to frame 0 and compare the motion from 359 to 0 with 0 to 1. Inspect two consecutive plays at speed. A repeated endpoint creates a one-frame pause.
5. **Close every moving layer.** Use integer cycles per period for oscillators. Unwrap angles before interpolation. Match position and velocity at the join. For an event at `b`, use `age = (t-b) - P*floor((t-b)/P)` and render only through its lifetime. For events lasting longer than a period, include earlier generations. Wrap shutter samples and trail history too. A seeded random walk still needs a periodic path or a hidden reset.
6. **Finish and lock.** Inspect the seam, each contact, the fastest turn and the darkest frame. Check frame count, timestamps, aspect, color tags and audio length with `ffprobe` and a decode. At 32 kHz the loop takes 480,000 samples per channel. Listen across the join for clicks, doubled transients and level changes. Save the approved master, settings, digest and shot sheet together.

For a procedural master, render fixed times offline. For generated motion, a crossfade can hide a brightness step and still leave two silhouettes. Inspect the overlap frame by frame. If the action cannot close, revise the motion or agree on a finite shot before locking the master.

## 3. Reconstruct independently

For a procedural master with reusable source, see [Orrery’s shared scene](ORRERY.md#build-the-motion). Keep the offline render fixed while adapting the live camera and finish. A comparison between those paths measures reproduction with shared assumptions.

Use the master as a measurement reference. Build an editable scene that can answer a new camera angle, a new light direction and a paused interaction. Keep the original media available for authorized comparison. The live renderer should be able to draw a new view with the reference media unavailable.

### Choose the representation by what has to move

| Need | Starting point | First check |
| --- | --- | --- |
| Repeating shapes with continuous controls | Parametric surfaces. See `geometry.js` and `bloom.js`. | Close the petal, rotate the light and check that the tip, shadow and pollen origin agree. |
| A fitted assembly with many fixed details | Offline editable sections and indexed geometry. See `models/pressure.py`, `models/formed.py` and `models/loader.js`. | Inspect the seal, shoulder gap and hose socket from front, side and back. |
| A moving assembly with measurable clearances | Generate shared sections, separate moving parts and explicit pivots. See `shell`, `bonnet`, `shoulder` and `assemble` in `redline-car.js`. | Sweep every wheel through steering and suspension travel. Check the entire path between poses. |
| A landscape, volume or curved ray | Evaluate a world-space field, with a depth bound and a diagnostic for intersections. See `monolith.js`, `ashfall.js` and `eclipse.js`. | Change elevation and look for the correct first hit, revealed background and stable horizon. |
| An isolated prop with useful existing geometry | Inspect an authorized imported mesh or a generated GLB from several angles. | Check scale, axes, origin, holes, normals, UV seams, material slots and deformation. Rebuild missing apertures and moving interfaces before fitting. |

The portfolio uses procedural and packed geometry. A generated prop is a possible starting point for another project. Keep one clearly separated object in the input. For an articulated hero, first prove the pivot and the clearance with a coarse proxy. A dense scan can make both harder to edit.

### Lock geometry before finishing

1. Choose world units and axes. Put the pivot at a meaningful joint. Establish a floor and a known span. Draw a coarse silhouette, major openings, attachment points and a second object at a different depth.
2. Fit camera position, rotation, field of view and framing against wide, close and oblique views. Use a fixed landmark in the environment as well as the subject. Otherwise subject scale and camera distance can trade places. Track occlusions explicitly.
3. Render flat component IDs and clay through the production vertex transforms and depth test. Measure visible edges at fixed rows, interior centers and gaps. Perturb one camera or joint variable at a time. If the residual follows the camera, fix the track. If it stays on one part across views, inspect the section in object space.
4. Lock the camera. Fit the internal contours and contacts. Check the back and underside, then inspect the shaded pass. A correct ID boundary can still carry a clipped marking.

Ashfall's early profile loft looked round and flattened the jaw. Transverse sections, a bowed visor, stepped seals and separate ear pivots restored the profile. A narrowed hose exposed a missing mount. The torso rebuild used a sloped strap to cure floating and penetration on opposite edges. A thinner liner stopped fabric breaking through the seam. See the [model workshop](models/README.md) and [locked-camera review](CLAY-REVIEW.md#torso-rebuild-with-the-camera-locked).

In `ashfall.js`, `track(t)` interpolates uneven frame marks with cubic segments. Opposite slopes give zero velocity at a turn. The angle, distance, screen pivot, tilt and neck motion stay separately editable. Check between keys. Frame 99 exposed a 12.96% helmet miss between earlier camera marks. Once those intermediate images informed the fit they became calibration data.

Redline's [fourteenth review](REDLINE-SPEC.md#fourteenth-review-of-wheel-slip-and-the-moving-shot) records a 58 mm fold removed by sharing the leading section of the arch and shoulder. A fractional-pixel shift could hide a lamp tip even when the nominal view passed. Lowering the guide and recessing the shield opened the aperture. Test a small grid of camera and subpixel offsets. At the final revision the wheel sweep cleared 1.05 mm padding and a conservative 1.25 mm probe overlapped the intake. That bounds the tested geometry under those assumptions.

## 4. Make time and contact reproducible

Define the scene as a function of time, camera, controls, event history and seed. Evaluate birth at the emitter's **past** pose. Store or derive position, normal, velocity, time, identity and lifetime. Sample the same trajectory for the head, trail, impact and secondary response. Once deposited, a skid mark stays in world space.

For a solver with memory, integrate at a fixed step and save checkpoints including random state. Seek from the nearest prior checkpoint and replay the same inputs. For a loop, compare checkpoint state across periods. Use analytical histories where they give the required motion. `ashfall.js` samples ballistic filaments by age and solves landing against terrain height. The nearby shell uses an ellipsoid proxy. Individual bolts have no collision shapes.

Keep exhibit time, directed time and device time distinct. In `site.js`, `loop` limits elapsed time for free exploration. `advanceShot` wraps elapsed time at the shot duration and holds the last image through any audio tail. `startShot` resets the camera offset. Test a direct seek, a reverse seek and a slow frame at the same target time. The output must depend on the target state even after visiting another scene.

**Redline has a different endpoint contract.** The source has 361 images at 24 fps. Image 360 begins at 15 s and holds through the final 1/24 s. The supplied stereo interval has 481,333 samples per channel at 32 kHz. Copying those counts into a 15-second loop would extend it. See [playback and sound](REDLINE-SPEC.md#playback-and-sound).

For audio, decode the declared interval and discard codec padding. In `site.js`, `loadMix` checks the sample count, channels and rate. `playMix` starts a new source at the elapsed offset. `clock` uses the estimated output timestamp when available. Stop the old source and invalidate pending starts on seek, pause, exit and scene change. Test sound on by default, blocked autoplay, mute persistence, retry after load failure, a hidden tab and a seek during decode. Compare actual cues against motion. A browser timestamp estimates output timing. Measure speaker-to-screen latency separately if it matters.

### Check a moving vehicle in its own axes

Use `redline-motion.js` as an inverse-fit example. `redlineMotion` supplies pose and wheel state. `axleToWorld`, `carToWorld`, `project` and `installMotion` connect the geometry and camera. `redlineDynamics` estimates forces and losses. The path and fan assistance are assumptions.

1. Differentiate hub positions on both sides of each sample. Include yaw and steering. Resolve velocity into along-wheel speed `u` and lateral scrub `s`. A chassis center speed misses the difference between inner and outer tires.
2. For radius `r` and signed longitudinal slip speed `d`, integrate `(u+d)/r` from a known starting angle. Compare unwrapped phase and local speed. A constant phase offset can pass every local derivative check. The front-wheel revision used `r = 0.348 m` and a 240 Hz integration grid.
3. Check load, combined grip, torque, energy and the signs of contact work. With longitudinal force `T` and lateral force `Y`, the loss in this convention is `T*d - Y*s`. Only rear loss drives visible smoke here. Verify emission against the moving contact and the resulting stationary track.
4. Compare a second force law on the same samples. Keep the inclusion rule fixed. In Redline, the new slip law moved a wheel below the tread-speed cutoff during approach. The hub-speed comparison retained 0.644 tire-seconds of high thrust and scrub near standstill. Perturbing loads for wheel angular momentum also pushed nominal grip utilization above one. A plausible path and an energy balance leave mechanical closure open.

## 5. Build the image from shared causes

Start with opaque depth, a key light and a neutral finish. Add reflection, transmission, particles and postprocessing one at a time. Keep a toggle for each contribution. Follow one source through the surface, atmosphere and reflection before adding another.

**Materials.** For imported maps, document UV scale, color encoding, normal convention and channel order. Decode color once. Read scalar data and normals as linear values. The local material workflow supplies periodic maps with OpenGL normals and occlusion, roughness and metallic in RGB. Test a grazing light and a rotated UV island for flipped relief. Check the seam and distant mip levels. These are optional inputs for a new asset.

Ashfall uses procedural grain in undeformed coordinates, edge exposure for wear and baked accessibility for recesses. `models/finishes.js` builds a mipmapped marking atlas and casts a directional shadow with the same joints as the visible mesh. In Redline, `redline-car.js` separates the colored binder, metallic grain and clearcoat. Rotate the wheel and check whether the brushed pattern turns while the reflected floor follows the view. At frame 204 the revised wheel treatment still increased local error.

**Optics.** Compare positive hit distances in one coordinate system. Stop volume integration at opaque depth. Test a near occluder against an effect behind it. For a plane, reflect the eye and direction across the plane and render visible geometry again. `space.js` uses half width and half height for the mirror. Monolith and Redline decode the stored reflection before lighting the surface. Check the display curve once at the end. A thin emitter can disappear from a reduced mirror. Compare a full-resolution crop and inspect any analytic supplement for doubled energy.

**Atmosphere.** Anchor the density to a source and evaluate illumination through the same field. Inspect an empty ray, a backlit rim and a dense core. In Ashfall the plume bends with wind and the light probe sees its density. In Redline the rear sheet, airborne mist and cooling vapor have different histories. Track projected motion across adjacent frames. A matching silhouette at one instant can hide a wake that follows the lens.

**Exposure.** In `redline-post.js`, `createExposure` samples fresh views over the shutter. For `N` equal intervals use `t + ((i+.5)/N-.5)*shutter`. Recompute pose, reflection and effects for each sample. `transition` preserves total weight and the optical center while sample counts change. `tests/redline-exposure.mjs` checks intervals and weights on the CPU. The implementation averages display-space RGB8. Inspect fast edges for discrete steps. For a new offline master, accumulate linear radiance before display conversion where possible.

### Seven inspection poses

| Study | Reproduce the failure and check the repair |
| --- | --- |
| Ashfall | Freeze the head dip. Orbit past the visor. The old fixed reflection stayed on the glass. In `ashfall.js` the scene and visor trace the same terrain. A smooth optical normal avoids a doubled horizon while the clay normals retain the fitted shape. Scratches stay attached. |
| Undertow | Turn behind the animal at the blink near 3.6 s. The earlier far fin and mouth inherited the plate perspective. In `undertow.js` the two lids, fins and thirteen tails move with the body. Follow the pulse along both flanks and the bubbles back to earlier swimmer positions. The caustics are procedural. |
| Flux | Tap a crossing, then reverse seek. The original knot had depth but lacked directed travel. `createFlux` reads a small depth-tested region to select the visible strand. Two fronts use circular distance and the age of each ribbon section. Check occlusion by the fluted core and the glow after a resize. |
| Redline | Compare the parked rain with the moving shot separately. In `redline-rain.js`, `groundStrike` shares event time and position with `rainWave`. `roofContacts` samples the highest eligible chassis triangle. In the shot, `fxLayers` uses motion history. Follow a streak through contact, reflected breakup and fade. |
| Monolith | Look down through the tilted aperture. The earlier ring and robe moved with the still. In `monolith.js` a nearer portal can win over the lake. Inspect the second valley, the 33 stones, the reflected discharge and the wind on the scarf from both sides. |
| Eclipse | Lower inclination to edge-on and compare Straight, Final and Rays. In `eclipse.js` thin midplane samples could produce bands. A finite glowing layer and integration over the step footprint preserve the edge. Follow a flare through both disc crossings. The force model is artistic. |
| Bloom | Open and close the blossom under a moving sun. In `bloom.js`, `stamen` supplies the bending source for the stem, anther and pollen birth. Compare a fresh clay draw with one after a shadowed pose. Check that the key's depth pass uses the same opening as both halves of Split. |

### Useful techniques left behind

At `65cd37a` the four plates shared point sprites. Flux already had its own renderer. At `4e7f9d3` the projected studies gained separate surfaces, weather and compositing. By `40e9255` the active stage had retired projection. At `9ea6aaf` the following files were outside the import graph rooted at `stage.js`.

- `surfaces.js` stores lofts in 1125 × 500 design coordinates. `weather.js` shares the profiles and a parent impact with secondary particles. Keep the event relationship. Replace the projected collision contour with a world-space surface for a moving eye.
- `worlds.js` renders the environment first so glass can sample its lighting. `actors.js` carries deformation, material response and runoff lanes. `composite.js` finishes the image. This is useful for a fixed camera. A reflected view needs information beyond the current image.
- `flow.js` alternates two textures carrying screen-space velocity, dye and heat. It subdivides elapsed time and resets after inactivity. This makes a responsive paint interaction. For exact scrubbing, preserve the stroke log and simulation checkpoints or derive the response analytically.
- The old plate and environment WebPs remain reference material. The saved pass images serve the live fallback. Keep these roles separate when checking network dependencies.

## 6. Run a short feedback loop with independent checks

Before fitting, let an evaluator reserve unseen frames across the action and freeze annotations, scales, masks and visibility. Keep source media and labels private. Redline reserves 30 indices where `n % 12 === 7` and uses 331 calibration images. Keep the reserved images out of contact sheets, previews, tuning and threshold choices. If they influence a change, record that exposure and reserve fresh evidence.

Use three passes for each defect.

1. **Localize.** Record revision, timestamp, controls, camera, dimensions, expected behavior and a crop. Compare the same view in clay, IDs, effect isolation and final color. For motion, include the previous and next images. Name one variable that could explain the difference.
2. **Change one cause.** Keep the baseline and capture the same crop plus a wide view and a second angle. Check the earliest and latest affected frames. If the improvement moves a failure elsewhere, report both. Preserve the fixture for the next edit.
3. **Challenge the test.** On disposable calibration copies, use a perfect control and a known failure. Move a hub by 6% of its span, freeze a wheel, reverse a camera move, remove a smoke bank or silence the mix. Confirm that each corresponding check fails and that the unchanged control passes. Test the exact threshold.

For independent checks, derive expected values from the source or a separate implementation. `tests/redline-catch-cpu.mjs` rasterizes the renderer's mesh independently. `tests/redline-catch.cjs` checks the served draw. A mesh shared by both can still have the wrong shape. `tests/redline-camera.cjs` challenges tower motion with a reversal. `tests/redline.py --self-test` exercises scoring controls. Keep production-path checks, independent calculations and source comparisons labeled separately.

For a Redline-style comparison, decode the source once to full-range RGB from limited-range BT.709. Preserve presentation indices. Use the same aspect and timestamp. At twice the source resolution, divide diagnostic coordinates by two and area-average beauty. Keep IDs discrete. Reject missing frames, stale assets, empty required masks, nonfinite values and shader errors. A visible source feature missing from the render fails. Record any independently established source ambiguity.

Report individual distances and per-region RMS divided by the fixed reference span. For color use mean absolute channel error divided by 255 inside the agreed mask. For timing use the event interval. Show counts, median, p95, maximum, worst frame, uncertainty and exclusions for each category. Redline requires each observation to fall strictly below 5%. The [measurement procedure](REDLINE-SPEC.md#measurement-procedure) defines the six categories.

Two examples show why the maximum matters.

- Ashfall once passed grouped RMS with 63 of 429 individual distances at or above 5%. The torso rebuild brought all 429 below 5% while the new seams still required visual review. All 27 views informed fitting. The result measures projected calibration only.
- At `9ea6aaf` Redline's local automated lighting median reached 4.939% while 325 of 651 checks missed. The worst was 33.446% at frame 288. All 24 spray channels missed. The full-image mean of 8.7944% cannot locate those failures. The blind set remained sealed in that record.

## 7. Protect playback and publish the exact candidate

Run the narrowest relevant test after a change. Then run the whole suite on a frozen build. See the [browser checks](README.md#browser-checks) and [publication procedure](REDLINE-SPEC.md#publication-checks) for dependencies and commands.

| Check | What to inspect |
| --- | --- |
| `node tests/scenes.cjs` | All eight scenes. At 900 × 400 the test counts summed RGB changes above 12. It returns to 1.60 s after visiting 4.90 s, exercises an active tap and compares both halves of Split away from the divider. Flux uses the complete raw image including meteors. |
| `node tests/orrery.cjs` | Check the transit, loop closure, seeking, controls and fallback. Use the [comparison modes](ORRERY.md#verify-the-reproduction) with the frozen MP4. |
| `node tests/ashfall.cjs` and `node tests/redline-playback.cjs` | Direct links, reduced motion, pause, stepping, orbit, replay, exit, audio and transport. Inspect the seam separately for a new loop. |
| `node tests/clay.cjs` then `python tests/fit.py .git/qa/clay-fit --strict-points` | Ashfall's projected points and clay. Use the actual capture directory if you set `EVIDENCE`. Inspect the interior contours alongside the numbers. |
| `node tests/viewports.cjs` and `node tests/compat.cjs` | Layout, gestures, startup, saved passes and cross-engine behavior. Check actual devices separately. |
| Redline's construction, clearance, motion, force, exposure, camera and startup checks | Run the applicable commands in the publication procedure against the same revision. Keep calibration and independent evidence in separate fresh folders. |

**Profile the expensive view.** Record cold startup separately from warm playback. Log device, renderer, browser, physical and CSS dimensions, DPR, controls, quality, sample count, warm-up and measurement window. Report median, p95, worst interval and dropped frames. A synchronous readback and a browser frame interval answer different questions. Reverse test order to expose tab effects.

**Spend pixels where they matter.** Skip unused shadow and sky work in clay and mesh passes. Ashfall's indexed packing kept the triangles and reduced 5,314,874 bytes to 2,938,530. A smaller encoding increased simulated cache misses. Measure the actual draw before choosing it. In `site.js` the adaptive budget uses a 32-interval median. In Redline the shutter can use eleven samples at low pixel counts on selected renderers. Coarse pointers and unsupported renderer paths use one. Check thin edges, moving spray and legibility after each reduction.

**Exercise failures.** `stage.js` shares pending scene creation and rejects stale selections. `space.js` batches shader links with optional parallel compilation. Switch away during startup, return, then force a failed import or shader. Check that the latest selection wins. `site.js` uses saved stills on startup failure and offers an audio retry. Check unavailable WebGL 2, blocked audio and a missing preview. For a new renderer, also test context loss during playback and define how to rebuild resources or enter a visible fallback.

**Ship the same bytes.** Serve the checkout locally. Refresh changed thumbnails and passes with `node tests/scenes.cjs --capture` on localhost. Use `SHOT` to limit the capture to changed scenes. Inspect the saved images and include them in the candidate before freezing it. Check module and asset version URLs, the public file list and private exclusions. Publish through the repository's Pages path. Match the deployed revision and served asset digests, then repeat the browser checks with `SITE` set to the public base URL including its trailing slash. Use a fresh capture directory. Report functional playback, performance, visual agreement and independent validation separately. A missing public check leaves that claim open.

## 8. Keep the work small and measure the savings

For a small study one person can own production. For parallel work, give each worker a narrow input, an owned output and a stopping test. Keep an independent evaluator outside the fitting loop.

| Role | Input and output | Stop when |
| --- | --- | --- |
| Shot owner | Still, rights and delivery brief → shot sheet, approved master and fixed comparison fixtures | Two plays close cleanly and the key action reads at speed. |
| Reconstruction | Calibration views and camera limits → editable geometry, pose and diagnostic IDs | The camera and silhouette survive the agreed views and the attachments stay connected. |
| Effects and finish | Locked transforms, light positions and event contract → materials, motion history and isolated passes | A contact, reflection and recovery agree across two views and direct seek. |
| Integrator | Candidate modules and controls → one build, saved passes and release record | Local and public bytes agree and the required checks have results. |
| Independent evaluator | Frozen candidate and sealed evidence → signed comparisons and failing controls | Every required observation has a result or an explicit gap. |

Start with one shared sheet and one fixture per risk. Send a worker the affected module, the failing crop, the expected invariant and the exact check. Return a patch, a before-and-after comparison and the remaining defect. Reuse a verified camera track and capture manifest until an input changes. Run cheap CPU checks before browser captures. Serialize jobs sharing a GPU or evidence folder. Escalate a repeated failure with the smallest reproducer and a fresh hypothesis.

**Shorten the defect cycle.** Isolate input with a stub, context recovery with one paused frame or exposure with a forced buffer format. The [Orrery shortcuts](ORRERY.md#isolate-a-failure) show each case. Batch GPU reads when the result can be checked against the original byte for byte. Report the worst frame, region, error and threshold first. Inspect those crops and the neighboring frames before reviewing the full shot. Bring the integrated candidate through the complete release checks, including real rendering, fallback and public verification.

**Proposed efficiency experiment.** Compare matched jobs with the same source complexity, duration, camera freedom, hardware, delivery checks and quality floor. Separate first builds from edits and cold runs from cached runs. Start the clock at intake and stop at verified publication. Log elapsed wall time, summed worker time, GPU time, retries, and input, cached input and output tokens for all workers. Include review and failed attempts. Report missing usage as unknown.

Use the median of repeated matched runs. Divide baseline time by new time and baseline tokens by new tokens separately. A 100× improvement would require at most 1% of the baseline on the measured axis with the same acceptance results. Treat 100× or more as an aspiration. The portfolio records specific render and packing measurements and supplies no matched end-to-end time or token baseline. Start by measuring one repeated defect cycle, then measure a complete delivery before claiming a workflow gain.
