# Model workshop

Rebuild from the checkout root with Python, NumPy, SciPy and embreex. The website uses the checked-in binary meshes. It requires no Python runtime or CDN.

```sh
python -m pip install numpy scipy embreex
python models/pressure.py
```

Each source defines sections, mounting surfaces and materials. The exporter samples short-range visibility in both hemispheres with Embree. Its baked accessibility values supply contact shading. The suit uses 1/2048-unit position steps so the arms and legs fit the signed 16-bit range. The default for smaller models is 1/8192. Each 12-byte vertex also carries a normal, material, joint and accessibility. A 32-bit triangle list shares vertices. The loader expands the index buffer only on the first wireframe inspection.

The suit's origin is the helmet pivot. Positive Z faces out through the glass. The ear hubs share the X axis. The collar remains on the torso and a weighted pipe follows the head. The animated suit extends below the waist for the final pullback and the portrait crop. It contains 259,938 triangles and occupies 2,590,225 bytes on disk.

## Review against the original art

The earlier model's rotating lathe looked much like a ball with headphones. Its seal had a uniform radius, its jaw was level with the collar and its front profile was circular. That erased three important signs of construction in [the concept](../ashfall.webp).

The current model uses different profiles for the chin, temple and brow. The lower seal follows the jaw into the cheek plates, and the crown has a separate arch over each ear pivot. The glass bulges ahead of the face opening. Move from a head-on view to a profile to inspect the seal depth, fasteners, cable connections and chin clearance.

The supplied ten-second orbit provided additional views of the rear hose sockets, the shoulder plates, chest and belt. The mesh keeps one rigid helmet design throughout the move. The character is built for the camera range in the shot, with simplified hands and lower legs.
