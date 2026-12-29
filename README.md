# Bradd McBrearty · Real-time VFX and technical art

[Explore the eight interactive studies](https://mcbradd.github.io/openember-lookbook/) · [Watch Films](https://mcbradd.github.io/openember-lookbook/films/) · [Inspect the Redline drift](https://mcbradd.github.io/openember-lookbook/?shot=redline)

## Performance and production planning

[Read the production plan](PERFORMANCE.md) · [Live Chrome measurements](PERFORMANCE-AUDIT.md) · [Review findings](PERFORMANCE-REVIEW.md)

Start with the [visibility rules](VISIBILITY.md) before removing geometry or textures. The [gallery](SHOT-PERFORMANCE.md), [film](FILM-PERFORMANCE.md) and [media](MEDIA-PERFORMANCE.md) backlogs cover 60 Hz playback, visual repairs and delivery. The 100× goal remains unverified. The [research library](VFX-RESEARCH.md) includes [49 additional project references](SOURCE-OPTIONS.md).

## Films

Open **Films** to browse the collection. Use these direct links to inspect all five edits. Pause at a cut, drag to orbit and switch between Clay and Final on the same frame.

- [Still Water](https://mcbradd.github.io/openember-lookbook/still-water/) follows a heron off the lake. Watch the ripples spread as its feet leave the water.
- [Last Orders](https://mcbradd.github.io/openember-lookbook/last-orders/) opens under a red awning. Listen for the call at 4.28 seconds, then look for the kitten in the lantern light.
- [Contour](https://mcbradd.github.io/openember-lookbook/contour/) brings the emerald into close view. Turn the hand to see where the fingers cross and the setting meets the stone.
- [Forest Delivery](https://mcbradd.github.io/openember-lookbook/forest-delivery/) follows a bouncing pack over a log. Pause the handoff to see how the frog holds the fruit.
- [Salt Circuit](https://mcbradd.github.io/openember-lookbook/salt-circuit/) cuts from a walker to a rover pursuit. Follow the dust from the wheels to the twin tracks across the flats.

The films adapt scenes and audio from [local-atelier](https://github.com/mcbradd/local-atelier/tree/829f0edc52d446c8aec7514867f1a012d4b9aac3). The [film pipeline](FILM-PIPELINE.md) explains how independent portfolio review judges each cut in motion and from other angles. Strict source comparisons measure numerical error separately. Some tolerances remain open. The [sprint log](FILM-SPRINTS.md) records the iterations behind these ports. The work establishes no one-shot savings.

### Rebuild and check the films

Use Node and Git from this checkout. Keep the pinned source revision available in `C:/Projects/ComfUI_Codex` or pass `--source CHECKOUT` to either rebuild command. Install Three.js from the source lockfile.

- `node tools/rebuild-films.mjs --check` compares the rebuilt assets with the checkout.
- `node tools/rebuild-films.mjs --out NEW_DIRECTORY` writes a separate build to a new directory.
- Install Playwright and Sharp in `.git/qa` and serve the checkout on `127.0.0.1:8241` for `node tools/film-rc.mjs --local`. Use `node tools/film-rc.mjs --live` with GitHub CLI access to check the published revision against HEAD. Add `--dry-run` to preview either run.

## Interactive studies

[Play Orrery](https://mcbradd.github.io/openember-lookbook/?shot=orrery) and pause at 7.5 seconds. The moon crosses the sun as the camera closes in on the brass rings. Compare the [silent 15-second master](https://mcbradd.github.io/openember-lookbook/orrery.mp4) with the live shot, then open **Explore scene** to turn the gimbals and move the window light.

[Orrery worked example](ORRERY.md) · [Scene guide](SCENE-GUIDE.md) · [Revision history](REVISION-HISTORY.md)

[Play the Ashfall camera shot](https://mcbradd.github.io/openember-lookbook/?shot=ashfall). The ten-second WebGL sequence moves from the reflected lava field past the hose fittings to the eruption behind the astronaut. Pause to inspect the suit, drag to offset the camera and use the slider to seek in 1/24-second increments. Replay clears the camera offset. Reduced motion starts on a still frame.

[Play the Redline camera shot](https://mcbradd.github.io/openember-lookbook/?shot=redline). Follow a 15-second drift from the garage to the open apron. The supplied mix plays by default. Choose **Sound on** to mute while the shot continues. If your browser blocks autoplay, choose **Play sound** to hear the mix. Pause seven seconds in and orbit the car inside the tire smoke, then step forward to the high view of the tracks. The [reconstruction plan and evaluation procedure](REDLINE-SPEC.md) document the remaining differences from the source. The shot still misses the 5% target.

**Explore scene** opens four live controls. Drag across the image to orbit the 3D studies or move light through the rain. Reset clears the interaction and returns to the first frame.

**Breakdown** lets you compare lighting and geometry. In **Split**, both sides share one clock. **Mesh** shows the actual triangles. Eclipse has a ray diagnostic instead. Devices without WebGL 2 get three saved frames per scene.

[Compare all seven scenes before and after](SCENE-AUDIT.md#seven-studies-in-motion) at matched camera positions and times. The [research notes](VFX-RESEARCH.md) cover the 20 suggested tools and the 32-project companion map.

## Procedural studies

- [Orrery](https://mcbradd.github.io/openember-lookbook/#orrery) pairs a moving brass instrument with a procedural observatory. Tap for a solar burst. Drag around the dial to see how the moon rides its rail.
- [Eclipse](https://mcbradd.github.io/openember-lookbook/#eclipse) traces paths through a rotating plasma disc. Orbit, change inclination and vary the strength of the central force. Compare **Straight** and **Final** to see lensing. **Rays** shows closest approach and disc crossings. The force law is a visual approximation.
- [Bloom](https://mcbradd.github.io/openember-lookbook/#bloom) generates petals, sepals, stamens and pollen from parametric surfaces and projected 3D points. Use **Unfurl** and rotate the light. **Clay** and **Mesh** expose the changing form.

The [scene audit](SCENE-AUDIT.md) covers the strengths, limitations and next technical goals of the first seven studies.

## Original studies

The first release at [65cd37a](https://github.com/mcbradd/openember-lookbook/commit/65cd37a3616681a69f7eb6ed1349ebc6977a7128) used a shared point-sprite shader on four still images. A bright filled Explore button made it look selected before the controls opened. Both choices now share one button style.

| Study | What held the first version back | What to try |
| --- | --- | --- |
| [Ashfall](https://mcbradd.github.io/openember-lookbook/#ashfall) | The visor had a moving highlight over a fixed reflection. The same lava stayed frozen in the glass. | Tap to trigger an eruption. Orbit the helmet and watch the reflected volcano slide over its curved surface. Change **Lava flow** to vary the travel of the crust. Wind pushes the plume and sparks. |
| [Undertow](https://mcbradd.github.io/openember-lookbook/#undertow) | The creature stayed rigid beneath the caustics. Tiny points drifted at a steady rate. | Increase **Approach** and watch a full swim cycle. The eye closes, fins flex and the thirteen tendrils trail behind. Each jellyfish rises in bursts as its bell contracts. |
| [Flux](https://mcbradd.github.io/openember-lookbook/#flux) | The knot already had depth and self-occlusion. Its points had no direction of travel. | Tap the braid to launch two pulses. Open **Mesh** to inspect its core. Extend **Trail length** and isolate **Trails**. The renderer samples each trajectory eight times to build a ribbon that narrows and fades with age. |
| [Redline](https://mcbradd.github.io/openember-lookbook/#redline) | The cursor vortex bent rain into arcs. The car, the haze behind it and the wet glass were baked together. | Orbit the parked car in **Explore**, tap to flash the headlights and adjust **Runoff**. Choose **Play shot** to follow the moving car and scrub through the slide. |
| [Monolith](https://mcbradd.github.io/openember-lookbook/#monolith) | The ring, robe and suspended rocks moved together with the still. Gold points drifted past the opening. | Increase **Pull** to accelerate the orbit and inward spiral. Watch the robe and debris catch the same gust, then compare the two skies and the reflection below. |

### How the renderer works

All eight studies use WebGL 2. The original images remain available for historical reference. The scene modules load on demand and receive one simulation clock. No study requires a full-frame photograph or a projected subject texture.

- **Orrery** shares its geometry, pose and shading with the offline film. The live renderer samples the shutter around the current time and wraps each sample across the loop.
- **Ashfall** traces the same volcanic terrain and plume from the camera and the curved visor. The pressure shell, bolts, hoses and air pack are separate surfaces. The lava crossfades two advected noise samples. Technique references include [Guerrilla’s cloud presentation](https://www.guerrilla-games.com/read/the-real-time-volumetric-cloudscapes-of-horizon-zero-dawn) and [Valve’s flow animation slides](https://www.gamedevs.org/uploads/water-flow-in-portal2.pdf#page=24).
- **Undertow** uses one deformation field for the body, eyes and fins. The lamp and caustics use world positions. Tap to trigger a luminous wave and blink.
- **Flux** picks the nearest visible section of the braid in a small depth pass. Tap to send two pulses around the closed curve.
- **Redline** samples rain contacts from the car mesh. The steering rack, four wheel rotations, suspension, marks and spray share the shot clock. Pause the opening shot and drag upward to see the hood vents, panel edges and fasteners catch the light. Exit the shot and choose **Breakdown → Mesh** to inspect the construction. Supported GPUs combine up to eleven views in the fastest pass.
- **Monolith** intersects a tilted portal with a second terrain, forest and stream. Leaves, stone shards and the robe respond to wind. Tap to discharge lightning. Both this lake and Redline’s asphalt use a mirrored camera at half resolution on each axis.
- **Eclipse** traces multiple intersections with the plasma. Tap to send a flare toward the inner edge.
- **Bloom** grows surfaces around a common center. Tap to ripple the petals and release pollen.

### Browser checks

Serve the checkout with `python -m http.server 8241 --bind 127.0.0.1`. With Chrome and the Playwright Node package available, run `node tests/scenes.cjs`. Set the `SITE` environment variable to the published URL including the trailing slash to check Pages. The optional local `--capture` flag refreshes the thumbnails and saved passes.

Run `node tests/ashfall.cjs` to check the camera shot, reduced motion, frame stepping, drag, replay, exit and opening from the hero.

Run `node tests/orrery.cjs` for the loop, mechanics, controls and fallback. The [master comparison](ORRERY.md#verify-the-reproduction) checks the live output against the fixed film.

Run `node tests/interactive-shots.cjs` for gallery order, drag hints, shot controls and looping across all playable scenes.

Run `node tests/redline-playback.cjs` for transport, input, audio decoding and synchronization. Use `python tests/redline.py --self-test` to exercise the scoring rules. [Redline publication checks](REDLINE-SPEC.md#publication-checks) cover the private reference, the independent holdout and the distinction between working controls and visual fidelity.

Run `node tests/viewports.cjs` under the same conditions to exercise seven viewport profiles. Screenshots and frame interval samples go to `.git/qa/views` by default. Set `EVIDENCE` to choose a different location. The tests simulate layouts and touch on the host GPU.

Run `node tests/compat.cjs` with Playwright Firefox and WebKit installed to check cross-engine startup, reduced motion, controls and saved frames.

Use the arrows or thumbnails to change scenes. Drag on the opening view or during playback to orbit. Camera shots loop automatically. Pause or scrub to inspect Clay, Mesh, Effects, Split and Final on the same frame. In Explore, dragging works on the scene itself. Sliders keep their own gestures and longer dialogs scroll separately. Left and right arrow keys change the scene or adjust a focused slider. Space on the stage toggles motion. Escape closes an overlay.

For the fixed edit, open **About → Watch original reel**. The MP4 preserves the first edition of the studies. The interactive scenes, thumbnails and WebGL fallback frames include the later work.

## Provenance

Bradd's headshot and three production images come from his [public creative leadership portfolio](https://github.com/mcbradd/creative-leadership/tree/eb1b1a399314770cc1ce10cd9f4716acb66231c8/public/media). The production links credit his individual contributions to team projects. Rights in each game and its images remain with their respective holders.

These eight studies were created with AI assistance for this portfolio. OpenAI image generation produced the original plates and four additional environment textures. A local Z-Image Turbo run produced the Orrery concept. Codex assisted with design, implementation and editing. All eight current studies are procedural. Sound generated the reel's instrumental score. The Redline shot uses the supplied reference's stereo soundtrack, trimmed and decoded to PCM. Its video stays private. The reel captures the browser renderer with a scripted performance and adds typeset titles. The interactive trails and orbit are available in Explore. The shipped gameplay credits are separate from these studies.

Manrope and Barlow Condensed use the SIL Open Font License. License files are included alongside the fonts.
