'use strict'
const assert = require('node:assert/strict')
const {analyze, controls} = require('./film-sound-metrics.cjs')
const {randomBytes} = require('node:crypto')

for (const edit of [{frames: 240, fps: 16, samples: 720000}, {frames: 447, fps: 24, samples: 891840}]) {
  const step = 48000 / edit.fps
  const length = step * edit.frames
  const pcm = randomBytes(edit.samples * 8)
  for (let i = 0; i < pcm.length; i += 4)
    pcm.writeFloatLE(pcm.readInt32LE(i) / 2147483648, i)
  const master = Buffer.alloc(length * 8)
  pcm.copy(master)
  const graph = Buffer.concat([Buffer.alloc(4800 * 8), master, master, master])
  const rows = Array.from({length: 2 * edit.frames + 1}, (_, i) => ({
    frame: i % edit.frames, wall: i * 1000 / edit.fps, clock: 4800 + step * i, uncertainty: .001
  }))
  const cues = [{id: 'start', sourceOnset: 0, interval: 1}, {id: 'end', sourceOnset: 13, interval: 1}]
  const run = () => analyze(edit, pcm, graph, rows, cues)
  const baseline = run()
  assert.ok(baseline.passed)
  assert.deepEqual(controls(edit, pcm, graph, rows, cues, baseline), {lateShiftRejected: true, earlyWrapRejected: true})
  graph[4800 * 8 + 4] ^= 1
  assert.equal(run().mismatch.channel, 1)
  graph[4800 * 8 + 4] ^= 1
  if (length > edit.samples) {
    graph[(4800 + edit.samples) * 8] = 1
    assert.equal(run().quietTail.verified, 4319)
    graph[(4800 + edit.samples) * 8] = 0
  }
  rows[2].uncertainty = .2
  cues[0].sourceOnset = 2 / edit.fps
  assert.equal(run().cues[0].passed, false)
  rows.splice(3, 1)
  assert.ok(run().coverage.missing.length)
  console.log(edit.frames, 'synthetic stereo, cadence, timing, quiet tail and wrap controls passed')
}
