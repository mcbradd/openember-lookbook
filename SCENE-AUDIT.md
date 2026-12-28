# 3D portfolio audit

Baseline [4e7f9d3](https://github.com/mcbradd/openember-lookbook/commit/4e7f9d38b3a93448d5240f724d1b460d18be707f) introduced motion on four projected subjects. The visual test for each conversion is to freeze time, change viewpoint, then verify depth, materials and contact from the new angle. A still preview is appropriate only as a loading or compatibility fallback.

Descriptions and improvement lists below refer to the baseline. Current build notes document the implementation and remaining approximations.

## Seven studies in motion

These matched frames use the same time, controls and camera as the [earlier release](https://github.com/mcbradd/openember-lookbook/commit/5a8c15cc571eb8dd21465ef6ec30987c843f18bf). Select a frame to enlarge it or open the live scene by name. The [toolbox audit](VFX-RESEARCH.md) documents the source material.

| Live study | Before | After |
| --- | --- | --- |
| [Ashfall](https://mcbradd.github.io/openember-lookbook/#ashfall) · 1.4 s | [![Ashfall before](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/ashfall-pass0.webp)](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/ashfall-pass0.webp) | [![Ashfall after](ashfall-pass0.webp)](ashfall-pass0.webp) |
| [Undertow](https://mcbradd.github.io/openember-lookbook/#undertow) · 2.2 s | [![Undertow before](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/undertow-pass0.webp)](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/undertow-pass0.webp) | [![Undertow after](undertow-pass0.webp)](undertow-pass0.webp) |
| [Flux](https://mcbradd.github.io/openember-lookbook/#flux) · 1.6 s | [![Flux before](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/flux-pass0.webp)](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/flux-pass0.webp) | [![Flux after](flux-pass0.webp)](flux-pass0.webp) |
| [Redline](https://mcbradd.github.io/openember-lookbook/#redline) · 1.8 s | [![Redline before](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/redline-pass0.webp)](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/redline-pass0.webp) | [![Redline after](redline-pass0.webp)](redline-pass0.webp) |
| [Monolith](https://mcbradd.github.io/openember-lookbook/#monolith) · 1.6 s | [![Monolith before](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/monolith-pass0.webp)](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/monolith-pass0.webp) | [![Monolith after](monolith-pass0.webp)](monolith-pass0.webp) |
| [Eclipse](https://mcbradd.github.io/openember-lookbook/#eclipse) · 1.2 s | [![Eclipse before](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/eclipse-pass0.webp)](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/eclipse-pass0.webp) | [![Eclipse after](eclipse-pass0.webp)](eclipse-pass0.webp) |
| [Bloom](https://mcbradd.github.io/openember-lookbook/#bloom) · 1.6 s | [![Bloom before](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/bloom-pass0.webp)](https://raw.githubusercontent.com/mcbradd/openember-lookbook/5a8c15cc571eb8dd21465ef6ec30987c843f18bf/bloom-pass0.webp) | [![Bloom after](bloom-pass0.webp)](bloom-pass0.webp) |

### What to look for

- **Ashfall** · Tap the crater and watch the arcs trail off in the wind. Move across the visor while the head dips. The reflected ridge stays continuous across the glass.
- **Undertow** · Follow a pulse from the eye through the rows of luminous organs. The fins respond and the pupil contracts. A diver kicks below, leaving bubbles at earlier mask positions.
- **Flux** · Orbit across a crossing. The ridged glass core occludes the rear ribbons. A tap leaves a moving wake. In Split, compare the raw render with the bright strands spreading light into the dark.
- **Redline** · In Explore, increase Runoff and tap the headlights. Watch the beams catch the rain, the canopy drain and the reflected strips break at impacts. The separate directed shot retains its own reconstruction targets.
- **Monolith** · Look down through the portal. The nearer aperture wins over the lake and reveals the waterfall. A flash picks out the gold inlay and branches across the sky. Rain disturbs the reflection at impact.
- **Eclipse** · Lower the inclination toward edge-on. A thin glowing layer remains visible. Hot regions shear around the disc while the stars follow the bent rays. The force law and disc thickness are artistic approximations.
- **Bloom** · Rotate the sun with the blossom partly closed. Petals shade one another, dew highlights turn and pollen lifts from the moving stamens when tapped.

### How to reproduce the checks

The renderer still uses one WebGL 2 context. Shader and particle behavior is implemented locally. No MCP service, editor or generated model is needed to play these studies. The original reel remains a historical edit.

Run `node tests/scenes.cjs` as described in the [README](README.md#browser-checks). The test renders a pulse at 1.60 seconds, changes the orbit and advances to 4.90 seconds, then returns to the earlier pose. It compares the replay, reset and both halves of Split at 900 × 400. The comparison counts pixels whose summed absolute RGB difference exceeds 12. It excludes the divider. Flux compares against its complete ungraded image with meteors, while Strands isolates the braid. Separate browser checks exercise the camera shots, mobile layouts and saved frames.

See the [Redline evaluation](REDLINE-SPEC.md) for the limits of the independent reference comparison. Passing a playback or replay check cannot certify the car, smoke or lighting against the source film.

## Original studies

### Ashfall

The helmet has a strong silhouette. At the baseline, its entire visible side comes from one horizontal profile loft. The volcano and rocks occupy a background texture, and the visor’s view is limited by that texture. The apparent spark collision uses an ellipse.

- Build a pressure shell, raised gasket, bolted visor, layered ear seal, articulating neck and ribbed life-support hoses. Expose the underside when the head turns. Keep fasteners attached in the wire view.
- Carve molten channels into a height field. Tie the light on the surrounding basalt to the same advected heat value as the flowing crust. Send hot fragments from the crater into a wind-sheared plume.
- Look across the visor at a shallow angle. Move the camera and check that the reflected crater slides across the glass while scratches remain fixed to the surface. Scatter and cool embers against the moving shell.

**Current build** · [Play the camera move](https://mcbradd.github.io/openember-lookbook/?shot=ashfall). The camera follows 27 measured views plus the end mark at frame 240. The [clay review](CLAY-REVIEW.md) records the calibration results and remaining uncertainties. The side vent flares near one second. The rear harness crosses the center at 3.6 seconds. The last three seconds show gravity-driven ejecta. Each trajectory is solved for a target height on the lava field, with a timed secondary flash at the first landing. The simulation uses procedural flow and analytical trajectories. Ashfall traces the terrain from the camera and from the curved visor. Turn the shell to inspect the pressure seal, fasteners, hoses and pack. The eruption responds to a tap. The [pressure suit rebuild](models/README.md) replaces the first orbitable model’s spherical shell and concentric rubber rings with fitted cross sections, mechanically stepped seals and a separate jaw. Nearby sparks slide over an ellipsoid fitted to the exterior. Small projections such as individual bolts have no separate collision shapes.

**Suit review** · The old arm rings stood clear of the fabric, the chest panels intersected and the metal and canvas caught similar highlights. Fitted bellows, curved pressings and separate shoulder plates now follow the body. A moving shadow from the key light separates the hardware from the fabric. Compare the steel hose ends, matte rubber and worn enamel as the camera crosses the pack. The final portrait framing also shows the gloves and thigh guards.

#### Cinematic atmosphere and performance references

[Berk Erdag’s visual breakdown of Helldivers 2](https://berkerdag.medium.com/why-helldivers-2-always-looks-like-a-movie-9d93f2cc1520) describes how weather and light falloff turn distant shapes into silhouettes. [Digital Foundry’s gameplay review](https://www.youtube.com/watch?v=fnRrBui6q0E&t=327s) examines the trade between image quality and frame pacing. The [Goodbye Kansas intro breakdown](https://jonasskoog.com/videos/helldivers-2) provides a separate cinematic reference for material and lighting decisions. The following checks apply those observations to Ashfall. They make no assumptions about Arrowhead’s renderer.

- **Read the depth in motion.** Following the [GDC talk on environment composition](https://www.youtube.com/watch?v=L27Qb20AYmc&t=410s), scrub between planned views. Watch the dark ear seal against the plume and the arm gap against the lava. The suit should remain distinct as each changes its background. At frame 184 the shoulder is readable but the gap under the shoulder plate is still narrower than the film.
- **Give the atmosphere a source.** Compare the early side vent, distant crater and landing flashes. The shader traces each plume up to the terrain depth, bends it with wind and lights it from the burst. Low steam softens distant rock. A uniform veil across the visor would erase the cheek step without conveying distance.
- **Measure the expensive overlap.** Profile the final pullback when the crater, secondary impacts and reflected light coincide. Each plume can take 22 density samples per ray. Reject empty rays and end the march at opaque terrain or saturation. Preserve the visor edge and shoulder silhouette when reducing resolution. Recheck frame pacing on target hardware before inferring mobile performance from a resized desktop browser.

### Undertow

At the baseline, eight thin strips move independently, but the far fin and mouth inherit the original perspective. The diver is part of a texture. Caustic lines follow screen coordinates. The eye can blink, yet there is no eyeball behind the lids.

- Give the creature a continuous body, ribbed throat, flexible wings and tapered tentacles with a traveling phase lag. Use a light-emitting lateral line to make the animation legible in silhouette.
- Couple a spherical cornea to an actual underwater environment. Test the near and far eyes from opposite sides. Cast a diver's lamp across the belly as the animal passes.
- Animate jellyfish bell volume, recovery and wake in world space. Shift the sun and watch the caustics slide across the animal, swimmer and seabed at different depths.

**Current build** · The creature, two animated eyelids, swimmer and jellyfish now use geometry. Turn the camera behind the animal to inspect the thirteen independent tails, then watch the lids close about 3.6 seconds after reset. The lamp is a depth-tested stack of light samples. The caustics use a procedural light pattern and the cornea reflects the procedural water surface. Neither traces multiple light bounces.

### Flux

The knot already has a 3D centerline, an opaque swept core, perspective, per-strand motion, depth-tested ribbons and bloom. The strongest improvement is direct cause and effect during an orbit.

- Inject a traveling pulse at the nearest strand. Show its two wavefronts meeting around the closed path and lighting adjacent trails.
- Inspect the opaque braid and trail ribbons separately. Rotate across a crossing and check that the rear bundle stays hidden. Compare trajectories with bloom disabled at identical time and shape.

**Current build** · Tap a crossing in Flux. A small depth pass finds the nearest visible section of the knot. Two pulses travel around the curve and briefly push the ribbons outward. The Mesh view isolates the triangular core. Strands hides the meteors and suppresses bloom.

### Redline

The roofline defines a flat projection of the car. Contacts sample a 2D profile, and the road and building lights are painted into the surrounding image. The wet highlights do not expose the full curvature.

- Model closed wheel arches, separate tires, splitter, diffuser, canopy and wing. Break the building into a real garage, luminaires, pillars, elevated roadway and distant skyline. Sweep a light across the fenders and inspect panel gaps.
- Share body sections between the geometry and collision queries. Emit impact crowns along the contact normal. Continue the same water down the glass and release it at the gutter.
- Let a neon power cut propagate to clear coat, wet road and drifting steam. Check side and front views at slow speed and verify drops never burst in empty air.

**Current build** · [Play the directed shot](https://mcbradd.github.io/openember-lookbook/?shot=redline) or orbit the stationary prototype in Explore. The moving camera follows a fitted 15-second path. Inspect the canopy, wing, cooling vanes and four steering and rolling assemblies in Mesh. Pause on the turn to see the lamp trails bend and the smoke wrap around the rear tires. Sound starts on request.

- Look for the tire shoulders beyond the nose at 5.5 and 13.5 seconds. The front wheels steer through different angles on a common rack. A swept-volume test checks the wheel housings through full rotation, steering lock and suspension travel. The rear wheels integrate drive torque, slip and load transfer. Fixed time samples let a seek rebuild the same wake.
- Pause the opening, then drag upward to inspect the hood channels and fasteners. Look for a neutral reflection crossing the red flakes and beads as the eye moves. Exit the shot and open **Breakdown**. Compare **Clay**, **Mesh** and **Final** for panel gaps, rim cooling slots, louvers and the rear engine cover.
- The car's triangles provide 512 potential rain contacts. A depth-only redraw of the vehicle clips the smoke against its body. Runoff remains a shader approximation. A half-resolution mirror and wet surface highlights carry the garage lighting onto the asphalt.
- On supported hardware, two or four subpixel samples smooth fine edges in slow views. Fast turns use three to eleven samples through the shutter interval, depending on resolution and speed. Split resolves the same final image before adding clay on the left.

**Open issues** · The chassis follows a fitted path. Peak acceleration exceeds the simple wet-grip estimate and the footage supplies no tire telemetry. Watch for stepped wheel motion in the close pass, changes in plume density, and differences in the size and brightness of reflected pools. [Redline's review record](REDLINE-SPEC.md#adversarial-review-record) explains why the visual target remains open.

### Monolith

The aperture, shards and cloak use projected fragments. The paradise behind the ring is a still. Water reflects screen pixels, which cannot reveal objects outside the frame.

- Build an eroded ring of individual fractured stones. Place a second rendered world behind its aperture so a sidestep reveals different trees, cliffs and waterfall layers.
- Render a reflected camera into the lake. Use wake and rain displacement to refract the same geometry. Release leaves into a spiral field whose gust also bends the robe.
- Couple cloud discharge to cliffs, fog and water. Freeze time and inspect the rim, figure and reflection from the side. Check which objects should disappear behind each stone.

**Current build** · The ring now consists of 33 individually displaced stones and a moving inner rim. Turn around it to inspect the portal depth and the reflected view. A second height field generates the valley, trees, waterfalls and stream. The scarf and robe use traveling waves. The lake uses analytic ripples and a mirrored camera. Tap to trigger a discharge.

## Additional studies

### Eclipse

This scene traces a 3D curved ray through an equatorial plasma disc. A second crossing can expose the far side. The trajectory is an artistic force model. Compare straight and curved rays and view the crossing diagnostic. A future extension could place a disintegrating satellite through the tidal field and trace its fragments along the same rays.

### Bloom

The blossom uses live parametric geometry for petals, sepals, stamens, pollen-bearing tips and the center. View-dependent lighting and dew follow the surfaces. Compare clay with the final materials while changing the opening angle. An extension could transfer water between petals as they open and bend the stamens at each impact.

## Evidence

Run the browser checks in the [README](README.md). Pixel differences are regression indicators. Inspect the resulting artwork, silhouettes and motion separately. A viewport and DPR profile can show clipping or layout errors. Only a run on identified hardware measures that device’s rendering performance.

### Ashfall orbit follow-up

The 3.6 s rear view in the reference separates silhouettes with backlit layers. At 6.9 s smoke cuts across a bright channel. At 10 s the belt sits above the lower edge and dark basalt frames the figure. The previous rendering had little moving air between camera and ridge. The arm swung as a rigid unit, and the upper legs met an exposed black seam. The new version adds a pelvic carrier, separate joint pivots, a bracing pose and a wider end crop. It keeps a clearer view of the instruments than the clip.

A 15-step integration samples wind-driven mist up to the first landscape hit. Both camera and visor trace it. The direct view adds heat distortion, and depth-tested ash passes the character. This is an approximation of atmospheric scattering. The suit and ejecta are separate draws, so the mist does not attenuate them. Compare the flare and the recovery with the camera paused at 9.6 and 10 seconds.

The [clay review](CLAY-REVIEW.md) records the revised orbit measurements, failed fits and validation plan for the remaining scenes.
