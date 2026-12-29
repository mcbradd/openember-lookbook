'use strict'
const assert = require('node:assert/strict')
const rate = 48000
const bytes = 8

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const at = p => sorted[Math.ceil(p * sorted.length) - 1] ?? null
  return {count: sorted.length, median: at(.5), p95: at(.95), worst: at(1)}
}

// A unique, exact stereo window is a zero-residual correlation peak.
// Match independently at each picture and cue, including the two restarts.
function match(graph, master, start, end, estimate, radius) {
  const window = Math.min(128, end - start)
  let anchor = start, peak = 0
  for (let i = start; i + window <= end; i += window) {
    let power = 0
    for (let j = i * bytes; j < (i + window) * bytes; j += 4)
      power += master.readFloatLE(j) ** 2
    if (power > peak) {
      peak = power
      anchor = i
    }
  }
  if (!peak) return null
  const target = master.subarray(anchor * bytes, (anchor + window) * bytes)
  const center = estimate + anchor - start
  const area = graph.subarray(Math.max(0, center - radius) * bytes, (center + radius + window) * bytes)
  const index = area.indexOf(target)
  if (index < 0 || index % bytes || index !== area.lastIndexOf(target)) return null
  return Math.max(0, center - radius) + index / bytes - anchor + start
}

function analyze(edit, pcm, graph, rows, reference) {
  const {fps, frames, samples} = edit
  const step = rate / fps
  const length = step * frames
  assert.equal(pcm.length, samples * bytes)
  const master = Buffer.alloc(length * bytes)
  pcm.copy(master)
  const observed = rows.slice(0, 2 * frames + 1)
  const submitted = new Set()
  let sequence = 0
  const indices = new Set()
  const intervals = []
  const offsets = []
  const origins = new Set()
  let origin
  let identical = true
  let mismatch = null
  let tail = 0
  const observations = observed.map((row, i) => {
    const frame = row.frame
    if (i && frame < observed[i - 1].frame) sequence++
    const expected = sequence * frames + frame
    submitted.add(expected)
    indices.add(row.frame)
    if (i) intervals.push(row.wall - observed[i - 1].wall)
    const start = row.frame * step
    const position = match(graph, master, start, start + step, Math.round(row.clock), 4 * step)
    if (position !== null) {
      const candidate = position - expected * step
      origins.add(candidate)
      origin ??= candidate
      offsets.push(Math.abs(position - row.clock) / rate)
    }
    return {...row, position, cycle: sequence}
  })
  assert.ok(origin !== undefined, 'No unique stereo anchor')
  for (let cycle = 0; cycle < 2; cycle++) {
    const start = (origin + cycle * length) * bytes
    const actual = graph.subarray(start, start + master.length)
    if (!actual.equals(master)) {
      identical = false
      for (let j = 0; j < master.length; j += 4) {
        if (actual.length <= j || master.readUInt32LE(j) !== actual.readUInt32LE(j)) {
          mismatch ??= {cycle, sample: Math.floor(j / bytes), channel: j % bytes / 4}
          break
        }
      }
    }
    for (let i = samples; i < length; i++) {
      if (actual.length >= (i + 1) * bytes && !actual.readBigUInt64LE(i * bytes)) tail++
    }
  }
  const quietTail = {expected: 2 * (length - samples), verified: tail}
  const wraps = [1, 2].map(cycle => {
    const row = observations.find(row => row.cycle === cycle && row.frame === 0)
    return {cycle, position: row?.position ?? null,
      sampleError: row?.position == null ? null : row.position - origin - cycle * length}
  })
  const cues = reference.map(({id, sourceOnset, interval}) => {
    const start = Math.round(sourceOnset * rate)
    const end = Math.min(samples, Math.round((sourceOnset + interval) * rate))
    const measurements = [0, 1].map(cycle => {
      const active = observations.filter(row => row.cycle === cycle &&
        row.frame * step < end && (row.frame + 1) * step > start)
      const row = active[0]
      if (!row || row.frame !== Math.floor(start / step)) return null
      const picture = row.clock + start % step
      const audio = match(graph, master, start, end, Math.round(picture), 4 * step)
      if (audio === null) return null
      const error = (audio - picture) / rate
      const uncertainty = row.uncertainty + .01
      const frameBounds = active.filter(item => item.position !== null)
        .map(item => Math.abs(item.position - item.clock) / rate + item.uncertainty + .01)
      return {cycle, audio, picture, error, uncertainty, frames: active.length, matched: frameBounds.length,
        bound: Math.max(Math.abs(error) + uncertainty, ...frameBounds)}
    })
    const maxOffset = measurements.includes(null) ? null : Math.max(...measurements.map(m => m.bound))
    return {id, sourceOnset, interval, measurements, maxOffset,
      passed: maxOffset !== null && maxOffset < Math.min(1 / fps, interval * .05)}
  })
  const cadence = stats(intervals)
  const missing = Array.from({length: 2 * frames + 1}, (_, i) => i).filter(i => !submitted.has(i))
  const coverage = {expected: 2 * frames + 1, actual: observations.length, unique: indices.size, missing}
  const passed = identical && origins.size === 1 && tail === quietTail.expected &&
    wraps.every(w => w.sampleError === 0) && coverage.expected === coverage.actual &&
    !missing.length && cadence.worst <= 2000 / fps && cues.length > 0 && cues.every(c => c.passed)
  return {passed, pcmIdentical: identical, mismatch, quietTail, wraps, cadence, coverage, observations,
    pictureOffset: stats(offsets), cues, origin, distinctOrigins: origins.size}
}

function controls(edit, pcm, graph, rows, reference, baseline) {
  const length = edit.frames * rate / edit.fps
  const last = reference.at(-1)
  const late = baseline.origin + length + Math.round(last.sourceOnset * rate)
  const shift = 4800
  const delayed = Buffer.from(graph)
  delayed.copy(delayed, (late + shift) * bytes, late * bytes, (baseline.origin + 2 * length) * bytes)
  delayed.fill(0, late * bytes, (late + shift) * bytes)
  const shifted = analyze(edit, pcm, delayed, rows, reference)
  const early = Buffer.from(graph)
  const wrap = baseline.origin + 2 * length
  early.copy(early, (wrap - 960) * bytes, wrap * bytes)
  const shortened = analyze(edit, pcm, early, rows, reference)
  return {
    lateShiftRejected: !shifted.passed && !shifted.cues.at(-1).passed &&
      shifted.cues.at(-1).measurements[1]?.audio - baseline.cues.at(-1).measurements[1]?.audio === shift,
    earlyWrapRejected: !shortened.passed && shortened.wraps[1].sampleError === -960
  }
}

module.exports = {analyze, controls}
