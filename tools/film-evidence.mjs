import assert from 'node:assert/strict'

function uniqueMap(items, key) {
  assert(Array.isArray(items) && items.length, 'Empty evidence')
  const entries = new Map()
  for (const item of items) {
    const id = key(item)
    assert(typeof id === 'string' && id.trim(), 'Missing identifier')
    assert(!entries.has(id), `Duplicate evidence for ${id}`)
    entries.set(id, item)
  }
  return entries
}

export function assertRelease({ revision, before, after, assets, served, frames, audio }) {
  assert(typeof revision === 'string' && /^[a-f0-9]{40}$/.test(revision), 'Invalid revision')
  assert.equal(before, revision, 'Initial Pages revision')
  assert.equal(after, revision, 'Final Pages revision')
  const expected = uniqueMap(assets, item => item.path)
  const actual = uniqueMap(served, item => item.path)
  assert.equal(actual.size, expected.size, 'Asset count')
  for (const [path, { sha256 }] of expected) {
    assert(typeof sha256 === 'string' && /^[a-f0-9]{64}$/.test(sha256), `Invalid digest for ${path}`)
    assert.equal(actual.get(path)?.sha256, sha256, path)
  }
  assert.equal(audio.revision, revision, 'Audio revision')
  assert(expected.has(audio.path), 'Missing audio')
  assert(Array.isArray(frames) && frames.length, 'Missing frames')
  for (const frame of frames) {
    assert.equal(frame.revision, revision, 'Frame revision')
    assert(Number.isSafeInteger(frame.width) && frame.width > 0, 'Native width')
    assert(Number.isSafeInteger(frame.height) && frame.height > 0, 'Native height')
    assert.equal(frame.pngWidth, frame.width, 'PNG width')
    assert.equal(frame.pngHeight, frame.height, 'PNG height')
  }
}

export function assertMeasurements(expectedIds, observations) {
  const expected = uniqueMap(expectedIds, id => id)
  const actual = uniqueMap(observations, item => item.id)
  assert.equal(actual.size, expected.size, 'Observation count')
  for (const id of expected.keys()) {
    const error = actual.get(id)?.errorPct
    assert(Number.isFinite(error) && error >= 0 && error < 5, `Invalid or excessive error for ${id}`)
  }
}
