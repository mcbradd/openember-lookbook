# Bradd McBrearty · Real-time VFX and technical art

[Explore the interactive portfolio](https://mcbradd.github.io/openember-lookbook/)

**Explore scene** opens four live controls. Drag across the image to orbit the 3D studies or move light through the rain. Reset clears the interaction and returns to the first frame.

**Breakdown** opens the render passes. On the remaining camera-based shot, compare the original **Plate** with **Final**, inspect the projected triangles in **Mesh**, or isolate the light and particle overlay in **Effects**. **Split** keeps both sides at the same time. In Flux, split compares the unbloomed render and the finished knot. Devices without WebGL 2 get three saved frames per scene.

## New procedural studies

- [Eclipse](https://mcbradd.github.io/openember-lookbook/#eclipse) traces paths through a rotating plasma disc. Orbit, change inclination and vary the strength of the central force. Compare **Straight** and **Final** to see lensing. **Rays** shows closest approach and disc crossings. The force law is a visual approximation.
- [Bloom](https://mcbradd.github.io/openember-lookbook/#bloom) generates petals, sepals, stamens and pollen from parametric surfaces and projected 3D points. Use **Unfurl** and rotate the light. **Clay** and **Mesh** expose the changing form.

See the [scene audit](SCENE-AUDIT.md) for the strengths, limitations and next technical goals of all seven studies.

## Original studies and second edition

The first release at [65cd37a](https://github.com/mcbradd/openember-lookbook/commit/65cd37a3616681a69f7eb6ed1349ebc6977a7128) used a shared point-sprite shader on four still images. A bright filled Explore button made it look selected before the controls opened. Both choices now share one button style.

| Study | What held the first version back | What to try |
| --- | --- | --- |
| [Ashfall](https://mcbradd.github.io/openember-lookbook/#ashfall) | The visor had a moving highlight over a fixed reflection. The same lava stayed frozen in the glass. | Tap to trigger an eruption. Orbit the helmet and watch the reflected volcano slide over its curved surface. Change **Lava flow** to vary the travel of the crust. Wind pushes the plume and sparks. |
| [Undertow](https://mcbradd.github.io/openember-lookbook/#undertow) | The creature stayed rigid beneath the caustics. Tiny points drifted at a steady rate. | Increase **Approach** and watch a full swim cycle. The eye closes, fins flex and the thirteen tendrils trail behind. Each jellyfish rises in bursts as its bell contracts. |
| [Flux](https://mcbradd.github.io/openember-lookbook/#flux) | The knot already had depth and self-occlusion. Its points had no direction of travel. | Tap the braid to launch two pulses. Open **Mesh** to inspect its core. Extend **Trail length** and isolate **Trails**. The renderer samples each trajectory eight times to build a ribbon that narrows and fades with age. |
| [Redline](https://mcbradd.github.io/openember-lookbook/#redline) | The cursor vortex bent rain into arcs. The car, the haze behind it and the wet glass were baked together. | Slow **Speed** and watch drops burst against the body. **Runoff** adjusts the glass and paint. The road catches the neon flicker and steam rises behind the car. |
| [Monolith](https://mcbradd.github.io/openember-lookbook/#monolith) | The ring, robe and suspended rocks moved together with the still. Gold points drifted past the opening. | Increase **Pull** to accelerate the orbit and inward spiral. Watch the robe and debris catch the same gust, then compare the two skies and the reflection below. |

### How the renderer works

Monolith still uses shallow textured meshes. The other six studies can be orbited. Redline renders its mirrored camera at half resolution. The road shader perturbs that view with noise and impact ripples. In `ashfall.js`, the pressure shell, visor, seals, hoses and life support pack are separate surfaces. View and reflection rays trace the same volcanic height field and plume. In `undertow.js`, a single deformation field moves the body, fins and eyes. The lamp and caustics sample positions in the same space. `geometry.js` shares the visible triangles between shaded and mesh views.

- `worlds.js` renders the environment. The clouds integrate density and light along a short ray through 3D noise. The lava crossfades two offset samples along an authored downhill path. Technique references include [Guerrilla’s volumetric cloud presentation](https://www.guerrilla-games.com/read/the-real-time-volumetric-cloudscapes-of-horizon-zero-dawn) and [Valve’s flow animation slides](https://www.gamedevs.org/uploads/water-flow-in-portal2.pdf#page=24).
- `surfaces.js` and `actors.js` build and animate the meshes. The visor and eye sample a rendered environment texture. The visor falls back to the wider landscape beyond the visible frame. The robe uses a traveling wave with a fixed shoulder.
- `composite.js` samples the current scene for the lake and combines lighting with the interactive flow field. The water, lava and cloth are shader approximations. The screen-space reflections are limited to the authored camera.
- `weather.js` gives each study its own motion. Mid-depth embers slide around a convex helmet proxy. Rain contacts are sampled from the car profile and road. Each impacting drop and its three ballistic children share an impact time and location. This avoids reading pixels back from the GPU during playback.

### Browser checks

Serve the checkout with `python -m http.server 8241 --bind 127.0.0.1`. With Chrome and the Playwright Node package available, run `node tests/scenes.cjs`. Set the `SITE` environment variable to the published URL including the trailing slash to check Pages. The optional local `--capture` flag refreshes the thumbnails and saved passes.

Run `node tests/viewports.cjs` under the same conditions to exercise seven viewport profiles. Screenshots and frame interval samples go to `.git/qa/views` by default. Set `EVIDENCE` to choose a different location. The tests simulate layouts and touch on the host GPU.

Use the arrows or thumbnails to change scenes. A short horizontal swipe on the opening view also changes scenes. In Explore, dragging works on the scene itself. Sliders keep their own gestures and longer dialogs scroll separately. Left and right arrow keys change the scene or adjust a focused slider. Space on the stage toggles motion. Escape closes an overlay.

For the fixed edit, open **About → Watch original reel**. The MP4 preserves the first edition of the studies. The interactive scenes, thumbnails and WebGL fallback frames include the later work.

## Provenance

Bradd's headshot and three production images come from his [public creative leadership portfolio](https://github.com/mcbradd/creative-leadership/tree/eb1b1a399314770cc1ce10cd9f4716acb66231c8/public/media). The production links credit his individual contributions to team projects. Rights in each game and its images remain with their respective holders.

These seven studies were created with AI assistance for this portfolio. OpenAI image generation produced the original plates and four additional environment textures. Codex assisted with design, implementation and editing. Ashfall, Undertow, Flux, Redline, Eclipse and Bloom are entirely procedural. Sound generated the instrumental score. The reel captures the browser renderer with a scripted performance and adds typeset titles. The interactive trails and orbit are available in Explore. The shipped gameplay credits are separate from these studies.

Manrope and Barlow Condensed use the SIL Open Font License. License files are included alongside the fonts.
