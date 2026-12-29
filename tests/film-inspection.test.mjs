import assert from 'node:assert/strict'
import test from 'node:test'
import { PASSES, PASS_IDS, updateView, resetView, sliderOwnsKey } from '../realtime/inspection.mjs'

const defaults = { yaw: 0, pitch: 0, light: 0, split: 0.5, intensity: 1, pass: 'final' }
const transport = { frame: 168, shot: 1, playing: false }

test('public pass order and QA identifiers stay aligned', () => {
  assert.deepEqual(PASSES, ['clay', 'mesh', 'effects', 'split', 'final'])
  assert.deepEqual(PASS_IDS, { clay: 0, mesh: 1, effects: 2, split: 3, final: 4 })
})

test('orbit and relight wrap across multiple turns while pitch stops at both limits', () => {
  for (const sign of [-1, 1]) {
    const view = updateView(defaults, { yaw: sign * 7.5 * Math.PI, pitch: sign * Math.PI, light: sign * 4.5 * Math.PI })
    assert.ok(Math.abs(view.yaw + sign * Math.PI / 2) < 1e-12)
    assert.ok(Math.abs(view.light - sign * Math.PI / 2) < 1e-12)
    assert.equal(view.pitch, sign * Math.PI / 3)
  }
})

test('divider and intensity respect their endpoints including zero effects', () => {
  const low = updateView(defaults, { split: -1, intensity: -1 })
  assert.equal(low.split, 0)
  assert.equal(low.intensity, 0)
  const high = updateView(defaults, { split: 2, intensity: 3 })
  assert.equal(high.split, 1)
  assert.equal(high.intensity, 2)
})

test('seek, cut and pass changes preserve the inspection settings', () => {
  const settings = { yaw: 1, pitch: -0.5, light: 2, split: 0.25, intensity: 0, pass: 'split' }
  const initial = Object.freeze({ ...transport, ...settings })
  const seek = updateView(initial, { frame: 288 })
  assert.deepEqual(seek, { ...initial, frame: 288 })
  const cut = updateView(seek, { shot: 2, frame: 324, playing: true })
  assert.deepEqual(cut, { ...seek, shot: 2, frame: 324, playing: true })
  for (const pass of PASSES) {
    assert.deepEqual(updateView(cut, { pass }), { ...cut, pass })
  }
})

test('reset restores the authored view at the current frame without changing playback', () => {
  for (const playing of [false, true]) {
    const state = { ...transport, playing, yaw: 2, pitch: 1, light: -1, intensity: 0, split: 0.8, pass: 'mesh' }
    assert.deepEqual(resetView(state), { ...transport, playing, ...defaults })
  }
})

test('focused sliders own arrows while other keys and controls remain available', () => {
  const range = { tagName: 'INPUT', type: 'range' }
  const slider = { getAttribute: name => name === 'role' ? 'slider' : null }
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
    assert.equal(sliderOwnsKey(range, key), true)
    assert.equal(sliderOwnsKey(slider, key), true)
    assert.equal(sliderOwnsKey({ tagName: 'BUTTON' }, key), false)
  }
  assert.equal(sliderOwnsKey(range, ' '), false)
})
