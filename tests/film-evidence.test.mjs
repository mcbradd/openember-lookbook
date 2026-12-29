import test from 'node:test'
import assert from 'node:assert/strict'
import { assertRelease, assertMeasurements } from '../tools/film-evidence.mjs'

const revision = 'a'.repeat(40)
const stale = 'b'.repeat(40)

function release() {
  const assets = ['index.html', 'style.css', 'type.woff2', 'shot.mjs', 'worker.js', 'data.bin', 'cue.wav']
    .map((path, index) => ({ path, sha256: String(index).repeat(64) }))
  const frame = { revision, width: 1920, height: 1080, pngWidth: 1920, pngHeight: 1080 }
  return {
    revision, before: revision, after: revision, assets,
    served: structuredClone(assets).reverse(),
    frames: [frame, { ...frame }],
    audio: { revision, path: 'cue.wav' },
  }
}

test('a portfolio study can verify delivery independently of measurement', () => {
  assert.doesNotThrow(() => assertRelease(release()))
})

const mutations = {
  'stale initial Pages build': r => { r.before = stale },
  'Pages changed during capture': r => { r.after = stale },
  'absent Pages confirmation': r => { delete r.after },
  'missing served chunk': r => { r.served.pop() },
  'unexpected worker import': r => { r.served.push({ ...r.served[0], path: 'extra.js' }) },
  'duplicate response': r => { r.served.push({ ...r.served[0] }) },
  'stale chunk bytes': r => { r.served.find(a => a.path === 'shot.mjs').sha256 = 'f'.repeat(64) },
  'stale audio bytes': r => { r.served[0].sha256 = 'f'.repeat(64) },
  'missing hashes on both sides': r => {
    delete r.assets[0].sha256
    delete r.served.at(-1).sha256
  },
  'audio omitted from both lists': r => {
    r.assets.pop()
    r.served.shift()
  },
  'missing audio evidence': r => { delete r.audio },
  'mixed audio revision': r => { r.audio.revision = stale },
  'mixed frame revision': r => { r.frames[1].revision = stale },
  'no captures': r => { r.frames = [] },
  'scaled PNG width': r => { r.frames[1].pngWidth = 960 },
  'scaled PNG height': r => { r.frames[1].pngHeight = 540 },
  'unknown native size': r => {
    delete r.frames[0].width
    delete r.frames[0].pngWidth
  },
}

for (const [name, mutate] of Object.entries(mutations)) {
  test(`rejects ${name}`, () => {
    const evidence = release()
    mutate(evidence)
    assert.throws(() => assertRelease(evidence))
  })
}

const expected = ['model:1', 'model:2']
const first = { id: expected[0], errorPct: 0 }
const second = { id: expected[1], errorPct: 4.999 }

test('accepts complete observations strictly below five percent', () => {
  assert.doesNotThrow(() => assertMeasurements(expected, [second, first]))
})

test('a low grouped RMS cannot hide an individual miss', () => {
  for (const errorPct of [5, 6]) {
    assert.throws(() => assertMeasurements(expected, [first, { ...second, errorPct }]))
  }
})

test('rejects missing, duplicate, unexpected and invalid observations', () => {
  assert.throws(() => assertMeasurements([], []))
  assert.throws(() => assertMeasurements(expected, [first]))
  assert.throws(() => assertMeasurements(expected, [first, first]))
  assert.throws(() => assertMeasurements(expected, [first, second, { id: 'extra', errorPct: 0 }]))
  for (const errorPct of [undefined, null, NaN, Infinity, -1, '0']) {
    assert.throws(() => assertMeasurements(expected, [first, { ...second, errorPct }]))
  }
})
