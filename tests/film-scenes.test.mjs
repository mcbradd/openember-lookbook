import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from '../realtime/vendor/three.module.js'
import {createFilm, basaltProbe} from '../realtime/scenes/contour.js'
import {emitter, exposureFrame, sourceFrame} from '../realtime/scenes/salt/burst.js'
import {loadStage} from '../realtime/scenes/salt/base/stage.js'
import {poseAt} from '../realtime/clock.mjs'

const assetURL = name => new URL('../realtime/' + name, import.meta.url)
const read = name => readFileSync(assetURL('data/salt-circuit/sim/' + name + '.bin'))
const localFetch = async url => new Response(readFileSync(url))

test('Salt burst retains all 38 source exposures and overlapping shutters after reverse seeks', () => {
  const sparks = new Float64Array(read('sparks').buffer)
  const noise = new Float32Array(read('noise').buffer)
  const run = emitter(sparks, noise)
  const points = new Float64Array(67600 * 5)
  function capture(simulate, frame) {
    let i = 0, vertices = 0
    simulate(frame, (x,y,z,heat,arc) => {
      points[i++] = x
      points[i++] = y
      points[i++] = z
      points[i++] = heat
      points[i++] = arc
      vertices += heat ? 2 : 1
    })
    assert.ok(vertices <= 67600 && vertices >= 6200)
    assert.ok(points.subarray(0,i).every(Number.isFinite))
    return Buffer.from(points.buffer, 0, 8 * i)
  }
  // Ordered x, y, z, heat, arc from the original Float64 integrator at 78ab49b.
  const baseline = createHash('sha256')
  for (let i = 0; i < 38; i++) {
    assert.equal(exposureFrame(i), sourceFrame(i))
    baseline.update(capture(run, exposureFrame(i)))
  }
  assert.equal(baseline.digest('hex'), 'd514d31fa836f3bf6dbdce1c1cae0ab3fd66e40cdfab5c2f8d7f23ba6b2c33b2')
  for (const frame of [9, 9.5, 9.75, 10, 15, 15.25, 15.75, 16, 46, 46, 47, 4.5, 0]) {
    const current = Buffer.from(capture(run, frame))
    assert.ok(current.equals(capture(emitter(sparks,noise), frame)), 'exposure ' + frame)
  }
  assert.throws(() => capture(run, 48), RangeError)
})

test('Salt registers meshes and material IDs in source order even with reversed texture completion', async t => {
  t.mock.method(globalThis, 'fetch', localFetch)
  for (const shot of ['flats','pilot']) {
    const pending = []
    class Loader {
      loadAsync() {
        return new Promise(resolve => {
          pending.push(resolve)
          if (pending.length === 1) setImmediate(() => {
            for (const done of pending.reverse()) done(new T.Texture())
          })
        })
      }
    }
    const stage = await loadStage({THREE:{...T,TextureLoader:Loader},assetURL}, shot)
    assert.ok(pending.length > 1)
    const meshes = Object.values(stage.groups).flatMap(g => g.children)
    const names = stage.surface.objects.map(part => part.name)
    assert.deepEqual(meshes.sort((a,b) => a.id-b.id).map(o => o.name), names)
    assert.deepEqual(meshes.sort((a,b) => a.material.id-b.material.id).map(o => o.name), names)
    stage.dispose()
  }
})

test('Contour admits the rear orbit and retains every directed Stone beam intersection', async t => {
  t.mock.method(globalThis, 'fetch', localFetch)
  // Geometry only. Stub the color atlas, keep the actual tracks and deformation.
  class Loader { async loadAsync() { return new T.Texture({width:1,height:1}) } }
  const context = {drawImage(){},getImageData:()=>({width:1,height:1,data:new Uint8Array(4)})}
  globalThis.document = {createElement:()=>({getContext:()=>context})}
  t.after(() => { delete globalThis.document })
  const renderer = {shadowMap:{}, render(scene){scene.updateMatrixWorld(true)}}
  const film = await createFilm({THREE:{...T,TextureLoader:Loader},renderer,assetURL})
  t.after(() => film.dispose())
  const {scene,camera,orbitTarget} = film
  const lava = scene.getObjectByName('vesicular basalt')
  const probe = basaltProbe(T,lava), ray = new T.Raycaster()
  let checked = 0
  const cast = lava.raycast.bind(lava)
  // Observe the actual beam ray, then independently compare the full mesh.
  let actual
  lava.raycast = (r,hits) => { actual = r; cast(r,hits) }
  for (let frame=0; frame<80; frame++) {
    actual = undefined
    film.update(poseAt('contour',frame))
    if (!actual) continue
    const expected = actual.intersectObject(lava)[0], result = probe(actual)
    assert.equal(result?.faceIndex,expected?.faceIndex)
    assert.equal(result?.distance,expected?.distance)
    checked++
  }
  assert.equal(checked, 80)
  const blockers = ['studio cyclorama','plaster wall','frosted glass','upright oak jamb','cross sash','window sill','table leaf','walnut tabletop']
  const rear = [40,120,200]
  for (const frame of rear) {
    const pose = {...poseAt('contour',frame), yaw:Math.PI, pitch:-.43}
    film.update(pose)
    const distance = camera.position.distanceTo(orbitTarget)
    const turn = new T.Quaternion().setFromEuler(new T.Euler(pose.pitch,pose.yaw,0,'YXZ'))
    camera.position.sub(orbitTarget).applyQuaternion(turn).add(orbitTarget)
    camera.quaternion.premultiply(turn)
    camera.updateMatrixWorld()
    film.render(pose)
    assert.ok(Math.abs(camera.position.distanceTo(orbitTarget)-distance)<1e-7)
    const root = scene.children[pose.shot]
    const objects = []
    root.traverseVisible(o => { if (o.isMesh) objects.push(o) })
    const hits = []
    for (const x of [-.6,0,.6]) for (const y of [-.6,0,.6]) {
      ray.setFromCamera({x,y},camera)
      hits.push(ray.intersectObjects(objects,false)[0]?.object.name)
    }
    assert.ok(hits.some(name => name && !blockers.includes(name)), frame + ' ' + hits)
    assert.ok(!blockers.includes(hits[4]), frame + ' blocked centre ' + hits[4])
  }
})
