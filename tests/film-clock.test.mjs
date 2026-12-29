import assert from 'node:assert/strict'
import test from 'node:test'
import { films, poseAt, atTime, stepFrame, mixIndex } from '../realtime/clock.mjs'

// Independent fixtures from the signed edit register in FILM-PIPELINE.md.
const short = {
  width: 912, height: 608, fps: 16, frames: 240, samples: 720000,
  cuts: [0, 80, 160]
}
const register = {
  'still-water': { ...short, width: 960, height: 544 },
  'last-orders': short,
  contour: short,
  'forest-delivery': short,
  'salt-circuit': {
    width: 1280, height: 720, fps: 24, frames: 447, samples: 891840,
    cuts: [0, 66, 138, 215, 253, 339]
  }
}
const rate = 48000

test('the five masters preserve native dimensions, edit starts and sample counts', () => {
  assert.deepEqual(films, register)
})

for (const [slug, { fps, frames, cuts, samples }] of Object.entries(register)) {
  test(slug + ' preserves every pose through seek, playback and cyclic stepping', () => {
    for (let frame = 0; frame < frames; frame++) {
      const shot = cuts.findLastIndex(start => start <= frame)
      const localFrame = frame - cuts[shot]
      const time = frame / fps
      const expected = { frame, shot, localFrame, time, localTime: localFrame / fps }
      for (const cycle of [-3, 0, 2]) {
        const index = frame + cycle * frames
        assert.deepEqual(poseAt(slug, index), expected)
        assert.deepEqual(atTime(slug, index / fps), expected)
        assert.deepEqual(atTime(slug, (index + 0.999) / fps), expected)
        assert.equal(stepFrame(slug, index - 1, 1), frame)
        assert.equal(stepFrame(slug, index + 1, -1), frame)
        assert.equal(stepFrame(slug, frame, cycle * frames), frame)
      }
      const sample = frame * (rate / fps)
      assert.equal(mixIndex(slug, time), sample < samples ? sample : null)
      assert.equal(atTime(slug, time - 1e-8).frame, frame === 0 ? frames - 1 : frame - 1)
    }
  })

  test(slug + ' keeps the last sample and restarts exactly on picture wrap', () => {
    const duration = frames / fps
    for (const cycle of [-2, 0, 1]) {
      const start = cycle * duration
      assert.equal(mixIndex(slug, start), 0)
      assert.equal(mixIndex(slug, start + (samples - 1) / rate), samples - 1)
      assert.equal(mixIndex(slug, start + (samples - 0.5) / rate), samples - 1)
      assert.equal(mixIndex(slug, start + samples / rate), samples / rate < duration ? null : 0)
    }
  })
}

test('Salt Circuit holds the final picture across all 2160 silent samples', () => {
  const slug = 'salt-circuit'
  for (let sample = 891840; sample < 894000; sample++) {
    const seconds = sample / rate
    assert.equal(mixIndex(slug, seconds), null)
    assert.equal(atTime(slug, seconds).frame, sample < 892000 ? 445 : 446)
  }
  assert.equal(mixIndex(slug, -1 / rate), null)
  assert.equal(mixIndex(slug, 18.625), 0)
  assert.equal(stepFrame(slug, 0, -448), 446)
})

test('the signed timing checks reject a shifted cut and an early wrap', () => {
  const slug = 'salt-circuit'
  const checkCut = pose => {
    assert.equal(pose(slug, 214).shot, 2)
    assert.equal(pose(slug, 215).shot, 3)
    assert.equal(pose(slug, 215).localFrame, 0)
  }
  const checkTail = mix => {
    assert.equal(mix(slug, 18.58), null)
    assert.equal(mix(slug, 18.625), 0)
  }
  checkCut(poseAt)
  checkTail(mixIndex)
  assert.throws(() => checkCut((film, frame) => poseAt(film, frame - 1)), assert.AssertionError)
  assert.throws(() => checkTail((film, seconds) => mixIndex(film, seconds % 18.58)), assert.AssertionError)
})

test('invalid inputs throw before coercion or inherited property lookup', () => {
  const slug = 'still-water'
  for (const invalid of ['', 'unknown', '__proto__', 'constructor', null, undefined, [slug]]) {
    assert.throws(() => poseAt(invalid, 0))
    assert.throws(() => atTime(invalid, 0))
    assert.throws(() => stepFrame(invalid, 0, 1))
    assert.throws(() => mixIndex(invalid, 0))
  }
  for (const invalid of [NaN, Infinity, -Infinity, null, undefined, '1', false, [], {}]) {
    assert.throws(() => atTime(slug, invalid))
    assert.throws(() => mixIndex(slug, invalid))
  }
  for (const invalid of [NaN, Infinity, -Infinity, null, undefined, '1', false, [], {}, 0.5, -1.5]) {
    assert.throws(() => poseAt(slug, invalid))
    assert.throws(() => stepFrame(slug, invalid, 1))
    assert.throws(() => stepFrame(slug, 0, invalid))
  }
})

import {presentationAt} from '../realtime/clock.mjs'
import {test as checkPresentation} from 'node:test'
import {strict as verifyPresentation} from 'node:assert'
import {films as edits} from '../realtime/clock.mjs'
for (const [slug, edit] of Object.entries(edits)) {
  checkPresentation(slug + ' fractional samples preserve cut ownership and loop phase', () => {
    for (let i=0;i<edit.frames;i++) {
      const pose = presentationAt(slug, (i+.5)/edit.fps)
      verifyPresentation.equal(pose.frame,i)
      verifyPresentation.ok(Math.abs(pose.presentationFrame-i-.5)<1e-9)
      verifyPresentation.equal(pose.shot,edit.cuts.findLastIndex(c=>c<=i))
    }
    for (let loop=1;loop<=100;loop++) {
      const end=loop*edit.frames/edit.fps
      verifyPresentation.equal(presentationAt(slug,end).presentationFrame,0)
      verifyPresentation.equal(presentationAt(slug,end-1/48000).frame,edit.frames-1)
    }
  })
}
