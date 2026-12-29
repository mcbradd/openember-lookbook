export const PASSES = Object.freeze(['clay', 'mesh', 'effects', 'split', 'final'])
export const PASS_IDS = Object.freeze(Object.fromEntries(PASSES.map((pass, index) => [pass, index])))

export function resetView(state) {
  return {...state, yaw: 0, pitch: 0, light: 0, split: .5, intensity: 1, pass: 'final'}
}

function limit(value, low, high) {
  if (!Number.isFinite(value)) throw TypeError('Invalid inspection setting')
  return Math.min(high, Math.max(low, value))
}

function angle(value) {
  if (!Number.isFinite(value)) throw TypeError('Invalid angle')
  const turn = value % (2 * Math.PI)
  if (turn > Math.PI) return turn - 2 * Math.PI
  if (turn < -Math.PI) return turn + 2 * Math.PI
  return turn
}

export function updateView(state, patch) {
  const view = {...state, ...patch}
  // The IDs pass is available to instrumented captures only.
  if (view.pass !== 'ids' && !PASSES.includes(view.pass)) throw RangeError('Unknown pass')
  view.yaw = angle(view.yaw)
  view.light = angle(view.light)
  view.pitch = limit(view.pitch, -Math.PI / 3, Math.PI / 3)
  view.split = limit(view.split, 0, 1)
  view.intensity = limit(view.intensity, 0, 2)
  return view
}

export function sliderOwnsKey(target, key) {
  return ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key) &&
    ((target?.tagName === 'INPUT' && target.type === 'range') || target?.getAttribute?.('role') === 'slider')
}
