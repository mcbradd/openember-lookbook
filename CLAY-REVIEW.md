# Ashfall • measuring the camera orbit

## What the numbers mean

The reference is an 800 × 352 video. No reference surface, camera calibration or ground-truth depth was supplied. The measurable target here is **projected** fit. The strict check is normalized root mean square error below 5% for each measured region of each sampled frame. A good result does not certify hidden geometry, maximum point error or surface distance in 3D.

| Largest per-view error | Previous release 64a4857 | Revised |
| --- | ---: | ---: |
| Helmet across 27 views | 20.90% | 4.79% |
| Armor across 21 views | 8.68% | 4.89% |

The first six close-ups only have head annotations. The armor is too cropped there for reliable paired measurements. The supplied orbit ends at the upper thighs, so there is no reference gate for the knees. Each width is a manually estimated visible region width in source pixels. Each silhouette edge contributes its horizontal distance at the annotated row. The four glass bounds contribute four distances. Each visible ear hub, rail control or filter center contributes a Euclidean distance. Square these distances, average within a single part and frame, take the square root and divide by the fixed reference width. Never pool parts or frames to compensate for a bad view.

Run from the checkout with Playwright, Chrome, NumPy and OpenCV available. Serve the checkout on port 8241 or set SITE to the deployed base URL with a trailing slash.

```sh
node tests/clay.cjs
python tests/fit.py .git/qa/clay-fit
```

The capture uses the ordinary stage, pose and depth test. A diagnostic fragment output records the visible component IDs at twice the reference resolution. A second draw saves the clay view. The test prints individual residuals in source pixels. Annotations are in tests/fit.py. They have manual placement uncertainty, especially on dark edges. At frame 174 the right armor edge at row 329 is still 29.5 pixels out. Review that frame even though its aggregate passes. The site does not ship the source video.

## What failed and what changed

1. Adding fasteners and increasing triangle count left the apparent visor width and high ear axis wrong. Lock exposure, remove shading and check the camera track first. Camera-only changes brought the initial twelve-frame maximum to 9.43%. The side profile still placed the torso too far forward.
2. A faceted rear box produced a sharp break at the temples. Lofting the back over transverse sections, adjusting the visor bow and sweeping the lower rim improved the profile. Lower shoulder returns, overlapping rib facets and a recessed pack separated the hard shells from their carrier. Narrowing hoses exposed the pack junction, which needed an actual mounting boss.
3. Ten intermediate checks found a 12.96% helmet miss at frame 99, between the original camera keys. Smooth offsets during the rear pan fixed that registration. These ten views became tuning data. Five more frames (30, 93, 143, 192 and 226) were checked after fitting. At 192 the detector combined two visible ear hubs and measured empty space. Selecting the largest connected hub corrected the detector for every view. The model and camera stayed fixed during this last check.
4. Recheck the shaded material pass. A shoulder marking no longer fit its shortened panel. Joint and material IDs caught gross alignment problems but could not detect the clipped ink.

## Tools and performance

[meshoptimizer](https://github.com/zeux/meshoptimizer) 1.3.0 runs offline. The vertex-cache order plus byte and index differences retained the triangle count and reduced the revised mesh from 4,857,732 to 2,693,427 bytes. The alternate size order reached 2,289,207 bytes but increased simulated FIFO-32 misses from 399,300 to 451,718. These counts are a proxy, not GPU timings. Keep seams and aperture edges intact before trying attribute-aware simplification.

Chrome on an RTX 4090, 1600 × 704, ten warm-ups then 60 synchronous draws per pass with one-pixel readback. Median clay time fell from roughly 5.1 ms to 0.4 ms, wireframe from 4.9 ms to 1.1 ms after skipping unused sky, shadow and surface work. Beauty medians were about 5 ms on both builds. Slow samples followed the second tab when run order was reversed. Do not infer a reliable tail improvement or mobile GPU speed from this benchmark.

[SAM 3](https://github.com/facebookresearch/sam3) supports prompted mask tracking. Use it to propose dense masks when available, then manually check occlusions and gaps. [nvdiffrast](https://github.com/NVlabs/nvdiffrast) offers differentiable rasterization for fitting against verified masks. Neither was used to manufacture reference depth. Direct instrumented WebGL captures preserve the actual browser deformation path.

## Applying this to the other scenes

Keep a separate calibration and validation set. Freeze geometry, simulation time and lens independently. Include shots between keys, oblique edges and one view where moving parts overlap. Record the largest part error, missing observations, absolute outliers and validation frames. Inspect a shaded replay after the clay test. Compare frame times with the same input path in both test orders.

| Scene | Geometry check | Motion or shading check |
| --- | --- | --- |
| Undertow | Eye socket, mantle and individual tentacle roots | Isolate bell contraction from camera drift |
| Flux | Core and stream envelope at a fixed phase | Compare trail lengths at equal elapsed time |
| Redline | Wheel centers, windshield rake and roof outline | Trace contact to secondary splash and runoff |
| Monolith | Inner and outer ring, horizon and robe outline | Check occlusion and reflection through wobble |
| Eclipse | Disc and limb radii | Compare edge exposure through alignment |
| Bloom | Petal bases, tips and overlapping layers | Verify opening sequence and translucency |

For luminous effects without a solid surface, measure temporal and radiance behavior separately. A clay score alone cannot establish their visual quality.
