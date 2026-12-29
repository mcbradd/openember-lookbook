import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { films, poseAt } from '../realtime/clock.mjs'

const source = process.env.FILM_RIG_SOURCE
const root = join(source || fileURLToPath(new URL('../realtime/', import.meta.url)), 'data')
const read = path => readFileSync(join(root, path))
const json = path => JSON.parse(read(path))
const selected = process.env.FILM
assert.ok(!selected || ['forest-delivery', 'salt-circuit'].includes(selected), 'Unknown FILM')

function image(bytes, name) {
  if (name.endsWith('.webp')) {
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', name)
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', name)
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, name)
  } else {
    assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', name)
    assert.equal(bytes.subarray(-8, -4).toString('ascii'), 'IEND', name)
  }
}

function track(rows, width, first, last, rotation = false) {
  assert.equal(rows[0][0], first)
  assert.equal(rows.at(-1)[0], last)
  rows.forEach((row, i) => {
    assert.ok(row.length === width && row.every(Number.isFinite))
    assert.ok(!i || row[0] > rows[i - 1][0])
    if (rotation)
      assert.ok(Math.abs(Math.hypot(...row.slice(4)) - 1) < 0.001)
  })
}

function geometry(positions, uv, indices) {
  const count = positions.length / 3
  assert.ok(Number.isInteger(count) && count > 0)
  assert.equal(uv.length, 2 * count)
  assert.ok(indices.length && indices.length % 3 === 0)
  assert.ok(indices.every(i => i < count), 'index outside mesh')
  assert.ok(positions.some((value, i) => value !== positions[i % 3]), 'collapsed mesh')
  return count
}

function rig(bytes, objects, dir, cameras) {
  let end = 0
  function view(Type, [offset, length]) {
    assert.equal(offset, Math.ceil(end / 4) * 4, 'gap or overlap')
    assert.ok(Number.isInteger(length) && length > 0)
    end = offset + length * Type.BYTES_PER_ELEMENT
    assert.ok(end <= bytes.length, 'truncated payload')
    const values = new Type(bytes.buffer, bytes.byteOffset + offset, length)
    if (Type === Float32Array) assert.ok(values.every(Number.isFinite))
    return values
  }
  for (const part of objects) {
    const texture = part.albedo || part.map
    if (part.name !== 'interior-pressure-lining') image(read(join(dir, texture)), texture)
    const pos = view(Float32Array, part.vertices || part.pos)
    const uv = view(Uint16Array, part.uv)
    const indices = view(Uint32Array, part.triangles || part.index)
    const count = geometry(pos, uv, indices)
    if (part.groups) {
      let start = 0
      for (const group of part.groups) {
        assert.equal(group.start, start)
        start += group.count
      }
      assert.equal(start, indices.length)
    }
    if (part.morph) {
      assert.equal(view(Float32Array, part.morph.offset).length, pos.length)
      track(part.morph.keys, 2, cameras[0][0], cameras.at(-1)[0])
    }
    const skin = part.skin
    if (!skin) continue
    const bones = view(Float32Array, skin.nodes).length / 3
    assert.ok(Number.isInteger(bones) && skin.stride >= 1 && skin.stride <= 4)
    const near = view(Uint8Array, skin.near)
    const weights = view(Uint8Array, skin.weights)
    assert.equal(near.length, count * skin.stride)
    assert.equal(weights.length, near.length)
    assert.ok(near.every(i => i < bones))
    for (let i = 0; i < weights.length; i += skin.stride)
      assert.ok(weights.subarray(i, i + skin.stride).some(w => w > 0))
    assert.deepEqual(skin.times, cameras.map(row => row[0]))
    const poses = view(Float32Array, skin.poses)
    const stride = 7 * bones
    assert.equal(poses.length, stride * skin.times.length)
    let moving = false
    for (let i = 0; i < poses.length; i += 7) {
      const q = poses.subarray(i + 3, i + 7)
      assert.ok(Math.abs(Math.hypot(...q) - 1) < 0.001)
      if (i < stride) continue
      const j = i - stride
      const step = Math.hypot(poses[i] - poses[j], poses[i+1] - poses[j+1], poses[i+2] - poses[j+2])
      const dot = Math.abs(q.reduce((sum, v, k) => sum + v * poses[j + 3 + k], 0))
      const frame = Math.floor(i / stride)
      assert.ok(step < skin.times[frame] - skin.times[frame - 1] && dot > 0.9, part.name)
      moving ||= step > 0.001 || dot < 0.999
    }
    assert.ok(moving, 'frozen ' + part.name)
  }
  assert.equal(end, bytes.length)
}

if (!selected || selected === 'forest-delivery') {
  for (const [key, start, first, last, count] of [[20, 0, 3, 71, 9], [90, 80, 80, 159, 15], [180, 160, 160, 237, 16]]) {
    test('Forest Delivery ' + key, () => {
      const dir = 'forest-delivery/' + key
      const shot = json(dir + '/shot.json')
      assert.deepEqual([shot.key, shot.start, shot.end], [key, start, start + 80])
      track(shot.cameras, 8, first, last, true)
      assert.equal(shot.objects.length, count)
      assert.ok(shot.objects.some(part => part.name === 'courier-model' && part.skin))
      const mesh = read(dir + '/mesh.bin')
      rig(mesh, shot.objects, dir, shot.cameras)
      assert.throws(() => rig(mesh.subarray(0, -1), shot.objects, dir, shot.cameras), /truncated payload/)
    })
  }
}

if (!selected || selected === 'salt-circuit') {
  test('Salt Circuit rover and pursuit supports', { skip: Boolean(source) }, async () => {
    const T = await import('../realtime/vendor/three.module.js')
    const { vehicle } = await import('../realtime/scenes/salt/rally/vehicle.js')
    const { finishes } = await import('../realtime/scenes/salt/rally/workshop.js')
    const { base } = json('salt-circuit/rally/camera.json')
    for (const far of [false, true]) {
      const { body, L } = vehicle(T, finishes(T), base, far)
      body.scale.y = far ? 0.9 : 1
      body.updateMatrixWorld(true)
      function contact(name, x, y, z, dx, dz, distance) {
        const origin = new T.Vector3(x, y * body.scale.y, z)
        const ray = new T.Raycaster(origin, new T.Vector3(dx, 0, dz), 0, distance)
        assert.ok(ray.intersectObject(body).length, `${name} gap at ${x}, ${y}, ${z}`)
      }
      for (const side of [-1, 1]) {
        for (const axle of [-1, 1]) {
          for (const offset of [0, 0.22 - axle * 0.25, 0.22 + axle * 0.23])
            contact('inboard carrier', side * 0.3, far ? 0.745 : 0.955, axle * (L + offset), side, 0, 0.2)
        }
        if (!far) continue
        // Sweep from the chassis to each roof joint in unscaled body coordinates.
        for (const [x, top, z] of [[0.741, 1.349, -1.1], [0.685, 1.58, -0.51], [0.818, 1.54, 0.72]]) {
          for (let y = 0.9; y < top; y += 0.01)
            contact('cage upright', side * x, y, z - 0.08, 0, 1, 0.16)
        }
        for (const z of [-1.79, 1.77])
          contact('crossmember', side * 0.4, 0.75, z + 0.14, 0, -1, 0.28)
        for (const offset of [-0.14, 0.14]) {
          for (let y = 0.86; y < 1.15; y += 0.005)
            contact('seat rail', side * 0.3 + offset, y, -0.51, 0, 1, 0.23)
        }
      }
    }
  })

  const salt = 'salt-circuit/'
  for (const [name, first, last, action] of [['flats', 4, 65, 'walker'], ['pilot', 66, 137, 'garment']]) {
    test('Salt Circuit ' + name, () => {
      const dir = salt + 'station/' + name
      const motion = json(dir + '/motion.json')
      track(motion.cameras, 8, first, last, true)
      track(motion[action], 8, first, last, action === 'garment')
      const { objects } = json(dir + '/surface.json')
      assert.equal(objects.length, name === 'flats' ? 19 : 14)
      const mesh = read(dir + '/surface.bin')
      rig(mesh, objects, dir)
      assert.throws(() => rig(mesh.subarray(0, -1), objects, dir), /truncated payload/)
      if (name === 'pilot') {
        const { glass, tri, eyes } = json(dir + '/optics.json')
        assert.ok(glass.length && glass.every(Number.isFinite) && glass.length % 3 === 0)
        assert.ok(tri.length && tri.length % 3 === 0 && tri.every(i => Number.isInteger(i) && i >= 0 && i < glass.length / 3))
        assert.equal(eyes.length, 2)
        for (const eye of eyes) for (const lid of ['upper', 'lower']) {
          const file = eye.name + '-' + lid + '-lid.webp'
          image(read(join(dir, file)), file)
        }
      }
    })
  }

  test('Salt Circuit Pixal, discharge and rally', () => {
    const glb = source && process.env.FILM_RIG_PIXAL
      ? readFileSync(process.env.FILM_RIG_PIXAL) : read(salt + 'sim/pixal.glb')
    assert.equal(glb.toString('ascii', 0, 4), 'glTF')
    assert.equal(glb.readUInt32LE(8), glb.length)
    const length = glb.readUInt32LE(12)
    const model = JSON.parse(glb.toString('utf8', 20, 20 + length))
    function bytes(index) {
      const { byteOffset, byteLength } = model.bufferViews[index]
      const start = length + 28 + byteOffset
      assert.ok(start + byteLength <= glb.length)
      return glb.subarray(start, start + byteLength)
    }
    const primitive = model.meshes[0].primitives[0]
    function attr(index, Type, width) {
      const accessor = model.accessors[index]
      const data = bytes(accessor.bufferView)
      assert.equal(data.length, accessor.count * width * 4)
      const values = new Type(data.buffer, data.byteOffset, data.length / 4)
      assert.ok(values.every(Number.isFinite))
      return values
    }
    const vertices = geometry(attr(primitive.attributes.POSITION, Float32Array, 3),
      attr(primitive.attributes.TEXCOORD_0, Float32Array, 2), attr(primitive.indices, Uint32Array, 1))
    assert.equal(model.images.length, 2)
    for (const map of model.images) image(bytes(map.bufferView), 'Pixal.png')
    const { cuts, frames, fps, samples } = films['salt-circuit']
    assert.deepEqual([...cuts, frames], [0, 66, 138, 215, 253, 339, 447])
    assert.equal(fps, 24)
    assert.equal(frames * 48000 / fps - samples, 2160)
    cuts.forEach((frame, shot) => {
      const pose = poseAt('salt-circuit', frame)
      assert.deepEqual([pose.shot, pose.localFrame], [shot, 0])
      assert.equal(poseAt('salt-circuit', frame - 1).shot, (shot + 5) % 6)
    })
    const last = Math.floor((cuts[4] - cuts[3] - 0.5) * 30 / 24)
    const sizes = {
      'sim/housing': vertices * 4, 'sim/floor': 256 ** 2 * 4, 'sim/display': 331776,
      'sim/sparks': 2300 * 6 * 8, 'sim/noise': (last + 16 + 2) * 6200 * 4,
      'rally/strata': 49920, 'rally/storm': 148480,
      'rally/rover-visibility': 79 * 60 * 137 * 2, 'rally/pursuit-visibility': 79 * 60 * 137 * 2
    }
    for (const [name, size] of Object.entries(sizes)) {
      const payload = read(salt + name + '.bin')
      assert.equal(payload.length, size, name)
      assert.ok(payload.some(b => b), name)
      if (name === 'sim/sparks') assert.ok(new Float64Array(payload.buffer).every(Number.isFinite))
      if (name === 'sim/noise') assert.ok(new Float32Array(payload.buffer).every(Number.isFinite))
    }
    for (const name of ['crust', 'rover-finish', 'pursuit-finish'])
      image(read(salt + 'rally/' + name + '.png'), name)
    const camera = json(salt + 'rally/camera.json')
    assert.ok(camera.base.length === 8 && camera.base.every(Number.isFinite))
    track(camera.mesa, 2, 0, 1276)
    track(camera.poses, 7, cuts[4], cuts[5] - 1)
    track(camera.road, 4, cuts[4], cuts[5] - 1)
    track(camera.pursuit, 4, cuts[5], 440)
    assert.ok(json(salt + 'rally/clasts.json').length)
    assert.ok(json(salt + 'rally/emission.json').curves.length)
  })
}
