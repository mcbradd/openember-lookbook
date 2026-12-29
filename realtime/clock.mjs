// Picture boundaries are also exact 48 kHz sample boundaries for these edits.
export const sampleRate = 48000
const short = {
  width: 912, height: 608, fps: 16, frames: 240, samples: 720000,
  cuts: Object.freeze([0, 80, 160])
}
export const films = Object.freeze({
  'still-water': Object.freeze({...short, width: 960, height: 544}),
  'last-orders': Object.freeze(short),
  contour: short,
  'forest-delivery': short,
  'salt-circuit': Object.freeze({
    width: 1280, height: 720, fps: 24, frames: 447, samples: 891840,
    cuts: Object.freeze([0, 66, 138, 215, 253, 339])
  })
})

function edit(slug) {
  if (typeof slug !== 'string' || !Object.hasOwn(films, slug)) throw RangeError('Unknown film')
  return films[slug]
}

function wrap(index, count) {
  if (!Number.isSafeInteger(index)) throw TypeError('Expected a whole index')
  return ((index % count) + count) % count
}

// Allow for the round trip through fractional seconds at an exact cut or wrap.
function ticks(seconds, rate) {
  if (!Number.isFinite(seconds)) throw TypeError('Invalid time')
  const value = seconds * rate
  return Math.floor(value + Math.abs(value) * Number.EPSILON * 2)
}

export function stepFrame(slug, frame, delta) {
  const {frames} = edit(slug)
  return (wrap(frame, frames) + wrap(delta, frames)) % frames
}

export function poseAt(slug, index) {
  const {frames, cuts, fps} = edit(slug)
  const frame = wrap(index, frames)
  const shot = cuts.findLastIndex(start => start <= frame)
  const localFrame = frame - cuts[shot]
  return {frame, shot, localFrame, time: frame / fps, localTime: localFrame / fps}
}

export function atTime(slug, seconds) {
  return poseAt(slug, ticks(seconds, edit(slug).fps))
}

export function mixIndex(slug, seconds) {
  const {frames, fps, samples} = edit(slug)
  const index = wrap(ticks(seconds, sampleRate), frames * sampleRate / fps)
  return index < samples ? index : null
}

// Keep source indices exact for lookup, with continuous time for moving poses.
export function presentationAt(slug, seconds) {
  const {fps} = edit(slug)
  const pose = atTime(slug, seconds)
  const phase = Math.max(0, seconds * fps - ticks(seconds, fps))
  return {...pose, presentationFrame: pose.frame + phase}
}
