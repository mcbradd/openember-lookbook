# Orrery · One still, one transit, two render paths

[Play the WebGL 2 shot](https://mcbradd.github.io/openember-lookbook/?shot=orrery) · [Watch the master](https://mcbradd.github.io/openember-lookbook/orrery.mp4) · [Scene guide](SCENE-GUIDE.md) · [Revision history](REVISION-HISTORY.md)

Pause at 7.5 seconds. The moon crosses the center of the sun and spans about 37% of its apparent diameter. Step back a few frames to see the moon move against the bright surface. The camera approaches high, lines up with both bodies and returns low. At 15 seconds the instrument is ready for another pass.

## Read the still

| Generated concept | Live opening pose in the gallery |
| --- | --- |
| ![A brass dial around a bright sun, with a blue moon above right and tall windows behind](orrery-concept.webp) | ![The procedural instrument and observatory at time zero](orrery-pass0.webp) |

One local Z-Image Turbo BF16 run produced the 1344 × 768 still in 32.23 seconds with seed 274021. The shot uses authored motion throughout. It has no generated video or audio.

Start with the round outer dial, the diagonal ring in front of the sun and the small blue moon above right. The cool window on the left gives the brass a second light source. The pedestal anchors the instrument. The gallery uses a wider crop than the film. Use the directed shot to inspect the opening composition.

The still leaves the back of the dial, the depth of the pivots and the path of the moon open to interpretation. Those choices become visible as soon as the camera moves.

## Build the motion

1. **Give the edges depth.** [The instrument](orrery-instrument.js) turns cross sections into rims, shafts and collars. Each bevel catches a separate highlight. The meridian pivots on the fixed dial. The ecliptic follows that tilt and turns on its own axis. The supports meet the offset rail where it intersects the moving plane.
2. **Solve the transit first.** [The optics](orrery-optics.js) use a 15-second phase and a squared sine for the push toward the sun. At the halfway point the camera axis points along the moon’s position from the sun. The camera distance falls from 4.5 to 1.55 scene units. A separate sine gives the approach and return different elevations.
3. **Check the foreground.** In the first preview a support hid the moon at 7.5 seconds. Changing the orbital tangent and the rail offset moved the obstruction. The next pass adjusted shadow, lighting and contrast. Review the frames on either side of the transit as well as frame 180. A clear center frame can still hide the approach.
4. **Make every effect seekable.** [The observatory](orrery-observatory.js) integrates changing density along the window light and moves dust on closed paths. Sparks take their direction at birth. Gravity and linear drag determine their position at any later time. Seeking backwards needs no simulation history.

The mechanism is a visual model. The moon follows a timed path with a change of speed through the push. The metal uses shaped highlights and the moon’s shadow uses a softened distance test. These choices approximate the appearance of the instrument, celestial motion and lighting.

## Freeze the offline film

Run from the checkout root with Node, Playwright, Sharp, Chrome and FFmpeg available. The [offline driver](tools/orrery-master.cjs) uses Chrome with ANGLE on D3D11 and requires WebGL 2 floating-point render targets. Set `ORRERY_OUTPUT` to a fresh directory for each candidate. The default is an `orrery` folder under the system temporary directory. Encoding replaces the MP4 there.

```sh
node tools/orrery-master.cjs preview
node tools/orrery-master.cjs proof 0 168 180 192 359 360
node tools/orrery-master.cjs encode
```

Preview writes individual 960 × 540 frames. The default contact sheet arranges 12 reduced views in a 1440 × 1080 image. Proof uses the full 1920 × 1080 finish. Compare frames 0 and 360, then inspect the moon against the supports. Encode writes frames 0 through 359 at 24 fps. Frame 360 exists only for the closure check.

[The offline renderer](tools/orrery-film.js) runs in a separate page with a local server that serves only the scene and film modules. The shutter covers 0.42 frame centered on each frame time. The renderer divides that interval into four equal parts and takes one subpixel sample at each midpoint. Samples wrap across the join. The finish approximates linear light by squaring the display values before accumulation, then adds bloom, falloff and grain. FFmpeg encodes the result as H.264 with BT.709 tags.

**Master record.** The RTX 4090 encode took about 132 seconds. All 360 source frames were distinct, as were all 360 decoded frames. The source proofs at 0 and 15 seconds matched exactly. Mean absolute RGB change in the decoded film was 4.103 from 358 to 359, 4.145 across the join and 3.980 from 0 to 1 on the 8-bit scale. The join has motion comparable to its neighbors.

The [frozen MP4](orrery.mp4) is 24,680,800 bytes. Check it with `Get-FileHash orrery.mp4` in PowerShell.

```text
F6AD2C5BB7DCFF98C8315EF376F4A3675874F7A702AA0790C115A803971E9161
```

## Verify the reproduction

[The live renderer](orrery.js) shares the scene, pose and shading code with the offline film. It draws from time and controls without reading the movie. It adds orbit limits, portrait framing and diagnostic passes. Its exposure uses additive blending and drops from four samples to two on mobile or above 2.5 million pixels. Devices without floating-point targets use 8-bit buffers. Expect differences in fine edges, highlights and grain, especially after video compression.

Serve the checkout in one terminal with `python -m http.server 8241 --bind 127.0.0.1`. In another, run the checks below. Comparison also needs Python with NumPy and OpenCV, FFmpeg and FFprobe. For a published build, set `SITE` to the public base URL with a trailing slash and keep the frozen reference local.

```sh
node tests/orrery.cjs
node tests/orrery.cjs --smoke orrery.mp4
node tests/orrery.cjs --compare orrery.mp4
```

The [viewer checks](tests/orrery.cjs) exercise the mechanics, reverse seek, closure, controls and fallback. Smoke compares 12 poses at both sizes. The full [comparison](tests/orrery-compare.py) checks all 360 frames at 960 × 540 and the same 12 keys at full size. It reports the worst frames and requires median luminance SSIM of at least 0.95 and better agreement than a reference delayed by one second. Each adjacent pair must show motion, including the join. The median correlation of the two motion signals must exceed 0.5.

Inspect the worst frames and the transit directly. The 12 keys include poses used during development. The comparison covers the entire film without a held-out set. The two paths can share an error in the model. The comparison measures reproduction of the film and leaves the original design and physical assumptions to visual review.

### Local results on Chrome and RTX 4090

The full run matched screenshots of the visible `#stage` against decoded film frames. At 960 × 540, luminance SSIM reached a minimum of 0.95968 at frame 133, a fifth percentile of 0.96036 and a median of 0.96581. Mean absolute RGB error was 2.911 levels on the 8-bit scale. Delaying the film by 24 frames lowered median SSIM to 0.4758.

Across the 12 full-size views, SSIM ranged from 0.95585 at frame 168 to 0.98427 at frame 0. Frame 180 scored 0.95794. Directional agreement between smoothed luminance changes had a minimum of 0.9757, a median of 0.9954 and a value of 0.9858 across the join. No pair froze. These scores describe similarity under this test. They establish neither a percentage of visual quality nor independent model validity.

Run `node tests/orrery.cjs --benchmark --timing` for the readback and playback probes. Over four seconds at 1920 × 1080, 223 animation callbacks covered every index from 0 through 96. The 95th percentile interval was 18.6 ms. Physical mobile performance remains unmeasured.

### Isolate a failure

- Run `node tests/orrery.cjs --context` to repeat context loss and recovery. After the fix for WebGL error 1282, the restored image matched the paused image pixel for pixel. Use `--live-only` to skip saved previews during iteration.
- Run [the precision check](tests/orrery-precision.cjs) with `node tests/orrery-precision.cjs`. A paused tap now shows a burst without advancing time. Gimbal travel changes the resting pose. With floating-point targets disabled, mean absolute red-channel error in shadows fell from 6.87 to 0.85 levels against the floating-point pass.
- Run [the keyboard check](tests/orrery-keys.cjs) with `node tests/orrery-keys.cjs`. It substitutes a stub for the renderer to inspect controls without compiling shaders. In Explore, use **W A S D** to orbit and **F** for a burst. In the directed shot, orbit with the same keys and step with the arrow keys. **Escape** exits.

## Divide the work

| Assignment | Model and effort | Responsibility |
| --- | --- | --- |
| Shot lead | GPT-6.3 Astra Ultra | Planning, coordination, evidence and visual review only |
| Release readiness | GPT-6.2 Sol Low | Routine release checks |
| Workstation readiness | GPT-6.1 Sol Low | Initial local setup check |
| Production and review lanes | GPT-6.2 Sol Medium each | Publication audit, guide, read-only pipeline check, original still, instrument, observatory and physics, optics and offline film, gallery, QA harness, real-time renderer and worked example |
| Independent reviewer | GPT-6.2 Astra High | Consequential independent review only |
| Release | GPT-6.2 Sol Medium | Regression suite and release |

For another shot, agree on the clock, camera and attachment points before splitting the work. Give each lane an observable check. Keep the approved film fixed during live tuning and reserve independent review for the integrated candidate.

**Measured shortcut.** Two matched trials read 360 times × 144 particles × 18 Float32 values. Replacing 360 synchronous GPU reads with one transferred the same volume and returned byte-identical results in each trial. Sequential reads took 100.1 and 98.1 ms. Batched reads took 4.8 and 5.1 ms. The roughly 19–21× gain applies only to this readback test. The [scene guide](SCENE-GUIDE.md#8-keep-the-work-small-and-measure-the-savings) describes how to measure a complete delivery.
