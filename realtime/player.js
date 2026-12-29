import * as THREE from 'three'
import {presentationAt, films, poseAt, sampleRate, stepFrame} from './clock.mjs'
import {resetView, sliderOwnsKey, updateView} from './inspection.mjs'
import {compositor} from './compositor.js'

const root = document.querySelector('[data-film]')
const slug = root.dataset.film
const edit = films[slug]
const duration = edit.frames / edit.fps
const assetURL = path => new URL(path, import.meta.url).href
const find = selector => root.querySelector(selector)
const button = name => find('[data-action="' + name + '"]')
const slider = name => find('[data-control="' + name + '"]')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const reference = new URLSearchParams(location.search).get("timing") === "source"
const initial = resetView({...poseAt(slug, 0), playing: false, sound: false, ready: false})
let state = {...initial}
let canvas = find('canvas')
let session, renderer, layers, film, pending, failedImport = false
let audio, mix, source, loadingSound = false, soundError = false
let preview = false, resumeWhenVisible = false
let rate = 1
let start = 0, raf = 0, offset = 0, interval = 1000 / 60, priorTick, renderTime = 0

function status(message = '', retry = false) {
  const label = find('[data-status]')
  label.textContent = message
  label.hidden = !message
  button('retry').hidden = !retry
}

function label(action, text, pressed) {
  const control = button(action)
  control.setAttribute('aria-label', text)
  control.title = text
  const caption = control.querySelector('[data-label]') ?? control
  caption.textContent = text
  if (pressed !== undefined) control.setAttribute('aria-pressed', pressed)
}

function range(name, value, suffix = '') {
  const input = slider(name)
  input.value = value
  input.style.setProperty('--progress', 100 * (value - input.min) / (input.max - input.min) + '%')
  const output = find('[data-value="' + name + '"]')
  output.value = value + suffix
  output.setAttribute('aria-live', 'off')
}

const shots = root.querySelectorAll('button[data-shot]')
const passes = root.querySelectorAll('button[data-pass]')
function showTime() {
  range('frame', state.frame)
  for (const shot of shots) shot.setAttribute('aria-current', Number(shot.dataset.shot) === state.shot)
}

function refresh() {
  find('fieldset').disabled = !state.ready
  root.dataset.pass = state.pass
  root.dataset.playing = state.playing
  root.style.setProperty('--split', state.split * 100 + '%')
  label('play', state.playing ? 'Pause' : 'Play')
  label('sound', loadingSound ? 'Loading sound' : soundError ? 'Retry sound' :
    state.sound ? 'Mute sound' : 'Enable sound', state.sound)
  button('sound').setAttribute('aria-busy', loadingSound)
  for (const pass of passes) pass.setAttribute('aria-pressed', pass.dataset.pass === state.pass)
  for (const node of root.querySelectorAll('[data-split-only]')) node.hidden = state.pass !== 'split'
  range('intensity', Math.round(100 * state.intensity), '%')
  range('light', Math.round(state.light * 180 / Math.PI), '°')
  range('rate', rate, '×')
  range('split', Math.round(100 * state.split), '%')
  showTime()
}

// Derive the inspection orbit from the directed camera anew at every pose.
// The scene can change cameras, lenses and pivots at a cut.
function render(pass, view = state) {
  const pose = {...poseAt(slug, view.frame),
    presentationFrame: view.presentationFrame ?? view.frame,
    continuous: Boolean(view.continuous), yaw: view.yaw, pitch: view.pitch, light: view.light, intensity: view.intensity, pass}
  film.update(pose)
  const {camera, orbitTarget} = film
  if (view.yaw || view.pitch) {
    const pivot = orbitTarget ?? camera.getWorldDirection(new THREE.Vector3()).add(camera.position)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
    const turn = new THREE.Quaternion().setFromAxisAngle(up, view.yaw)
    turn.multiply(new THREE.Quaternion().setFromAxisAngle(right, view.pitch))
    camera.position.sub(pivot).applyQuaternion(turn).add(pivot)
    camera.quaternion.premultiply(turn)
    camera.updateMatrixWorld()
  }
  if (film.render) film.render(pose)
  else renderer.render(film.scene, camera)
}

function draw(pose) {
  if (!state.ready) return
  const begin = performance.now()
  Object.assign(state, pose)
  try {
    layers.draw(state, render)
    showTime()
    renderTime = .75 * renderTime + .25 * (performance.now() - begin)
  } catch (error) {
    fail(error)
  }
}

// A single looping PCM buffer is the epoch. Salt Circuit's remaining 2,160
// samples stay zero rather than looping the 891,840-sample mix prematurely.
async function loadMix(context, signal) {
  const response = await fetch(assetURL('audio/' + slug + '.f32'), {signal})
  if (!response.ok) throw Error('Sound download failed')
  const data = new DataView(await response.arrayBuffer())
  if (data.byteLength !== edit.samples * 8) throw Error('Incorrect sound duration')
  const buffer = context.createBuffer(2, duration * sampleRate, sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const output = buffer.getChannelData(channel)
    for (let i = 0; i < edit.samples; i++) output[i] = data.getFloat32(i * 8 + channel * 4, true)
  }
  return buffer
}

function clock() {
  const now = performance.now()
  if (!source) return now / 1000
  const stamp = audio.getOutputTimestamp?.()
  if (!stamp?.performanceTime) return audio.currentTime - (audio.outputLatency || 0) - (audio.baseLatency || 0)
  return Math.min(audio.currentTime, stamp.contextTime + (now - stamp.performanceTime) / 1000)
}

function elapsed(lead = 0) {
  return offset + rate * Math.max(0, clock() - start + lead)
}

function tick(stamp) {
  if (!state.playing) return
  const delta = stamp - priorTick
  if (delta > 0 && delta <= 50) interval = .8 * interval + .2 * delta
  priorTick = stamp
  // Choose the nearest display opportunity. Never move the origin after a
  // delayed frame, and never schedule a second source at a picture wrap.
  const lead = Math.min(1000 / edit.fps, renderTime + interval / 2)
  const pose = presentationAt(slug, elapsed(lead / 1000))
  pose.continuous = !reference
  if (reference) pose.presentationFrame = pose.frame
  if (pose.presentationFrame !== (state.presentationFrame ?? state.frame)) draw(pose)
  if (state.playing) raf = requestAnimationFrame(tick)
}

function stop() {
  cancelAnimationFrame(raf)
  state.playing = false
  source?.stop()
  source?.disconnect()
  source = undefined
}

function pause() {
  resumeWhenVisible = false
  if (!state.playing) return
  // Freeze the actual presented index even when the next boundary is near.
  offset = (state.presentationFrame ?? state.frame) / edit.fps
  stop()
  refresh()
}

function play() {
  if (!state.ready || state.playing || document.hidden) return
  if (preview) seek(0)
  if (!state.ready) return
  if (state.sound && audio.state === 'running') {
    source = audio.createBufferSource()
    source.buffer = mix
    source.loop = true
    source.playbackRate.value = rate
    source.connect(audio.destination)
    start = (Math.round(audio.currentTime * sampleRate) + 1280) / sampleRate
    source.start(start, offset)
  } else {
    if (state.sound) soundError = true
    state.sound = false
    start = performance.now() / 1000
  }
  state.playing = true
  priorTick = undefined
  refresh()
  raf = requestAnimationFrame(tick)
}

function seek(index) {
  if (!state.ready) return
  const pose = poseAt(slug, index)
  const resume = state.playing
  preview = false
  stop()
  pose.continuous = false
  pose.presentationFrame = pose.frame
  offset = pose.time
  draw(pose)
  if (resume) play()
}

function step(delta) {
  pause()
  seek(stepFrame(slug, state.frame, delta))
}

function inspect(change) {
  if (!state.ready) return
  state = updateView(state, change)
  draw()
  refresh()
}

function orbit(yaw, pitch) {
  root.dataset.inspected = 'true'
  inspect({yaw, pitch})
}
const reset = () => inspect(resetView(state))
const setLight = light => inspect({light})
const setPass = pass => inspect({pass})
const setSplit = split => inspect({split})
const setIntensity = intensity => inspect({intensity})

function activateSound(enabled) {
  const resume = state.playing
  pause()
  state.sound = enabled
  if (resume) play()
  else refresh()
}

async function sound() {
  if (!state.ready || loadingSound) return
  if (state.sound) return activateSound(false)
  const signal = session.signal
  loadingSound = true
  soundError = false
  refresh()
  try {
    audio ??= new AudioContext({sampleRate})
    await audio.resume()
    if (signal.aborted) return
    const buffer = mix ?? await loadMix(audio, signal)
    if (signal.aborted) return
    mix = buffer
    activateSound(true)
  } catch {
    if (!signal.aborted) soundError = true
  } finally {
    if (!signal.aborted) {
      loadingSound = false
      refresh()
    }
  }
}

function release() {
  stop()
  session?.abort()
  session = pending = undefined
  audio?.close()
  audio = mix = undefined
  film?.dispose()
  layers?.dispose()
  renderer?.resetState()
  renderer?.dispose()
  film = renderer = layers = undefined
  state = {...initial}
  loadingSound = soundError = preview = resumeWhenVisible = false
  offset = renderTime = 0
  rate = 1
  interval = 1000 / 60
  delete root.dataset.inspected
  refresh()
}

function fail(error) {
  console.error(error)
  release()
  status('3D unavailable. This film requires WebGL 2. Retry or return to the gallery.', true)
}

// Compiling the scene alone misses mirror, shadow and post-processing programs.
// Use the real drawing buffer behind the loader to exercise the same output
// transform and antialiasing as playback. Keep the public clock at rest.
async function warmShots(gl, signal) {
  const yieldTask = () => new Promise(resolve => setTimeout(resolve, 4))
  for (const frame of edit.cuts) {
    const view = {...initial, ...poseAt(slug, frame)}
    film.update(view)
    renderer.compile(film.scene, film.camera)
    layers.draw(view, pass => render(pass, view))
    await yieldTask()
    if (signal.aborted) return
  }
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) throw Error('Unable to prepare WebGL playback')
  gl.flush()
  try {
    while (!signal.aborted) {
      const result = gl.clientWaitSync(fence, 0, 0)
      if (result === gl.WAIT_FAILED) throw Error('WebGL preparation failed')
      if (result !== gl.TIMEOUT_EXPIRED) return
      await yieldTask()
    }
  } finally {
    gl.deleteSync(fence)
  }
}

async function startScene(signal) {
  try {
    if (signal.aborted) return
    const attributes = {antialias: true, alpha: false, preserveDrawingBuffer: true}
    let context = canvas.getContext('webgl2', attributes)
    if (context?.isContextLost()) {
      const fresh = canvas.cloneNode()
      canvas.replaceWith(fresh)
      canvas = fresh
      bindCanvas()
      context = canvas.getContext('webgl2', attributes)
    }
    if (!context || context.isContextLost()) throw Error('WebGL 2 unavailable')
    renderer = new THREE.WebGLRenderer({canvas, context, antialias: true})
    renderer.setSize(edit.width, edit.height, false)
    layers = compositor(renderer, slug, edit)
    const module = await import('./scenes/' + slug + '.js').catch(error => {
      failedImport = true
      throw error
    })
    if (signal.aborted) return
    const instance = await module.createFilm({THREE, renderer, assetURL, signal})
    if (signal.aborted) {
      instance.dispose()
      return
    }
    film = instance
    await film.ready
    if (signal.aborted) return
    canvas.style.visibility = 'hidden'
    await warmShots(context, signal)
    if (signal.aborted) return
    state.ready = true
    seek(motion.matches ? 8 : 0)
    if (signal.aborted) return
    canvas.style.visibility = ''
    status()
    preview = motion.matches
    refresh()
    if (!preview) {
      if (document.hidden) resumeWhenVisible = true
      else play()
    }
  } catch (error) {
    if (!signal.aborted) fail(error)
  }
}

function open() {
  if (pending) return pending
  // A failed module dependency is cached by the browser for this document.
  if (failedImport) return location.reload()
  status('Loading 3D film…')
  session = new AbortController()
  const {signal} = session
  pending = Promise.resolve().then(() => startScene(signal))
  return pending
}

function capture(frame = state.frame) {
  pause()
  seek(frame)
  if (!state.ready) throw Error('Scene unavailable')
  return canvas.toDataURL('image/png')
}

function bindDrag(node, move) {
  let drag
  node.onpointerdown = event => {
    if (!state.ready || !event.isPrimary || event.button !== 0) return
    node.setPointerCapture(event.pointerId)
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, yaw: state.yaw, pitch: state.pitch}
  }
  node.onpointermove = event => {
    if (state.ready && drag?.id === event.pointerId) move(drag, event)
  }
  node.onlostpointercapture = () => { drag = undefined }
}

function bindCanvas() {
  bindDrag(canvas, (drag, event) => {
    const scale = Math.PI / canvas.clientWidth
    orbit(drag.yaw + (event.clientX - drag.x) * scale, drag.pitch + (drag.y - event.clientY) * scale)
  })
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    if (session) fail(Error('WebGL context lost'))
  })
}

bindCanvas()
bindDrag(find('[data-divider]'), (drag, event) => {
  const bounds = canvas.getBoundingClientRect()
  setSplit((event.clientX - bounds.left) / bounds.width)
})

const toggle = () => state.playing ? pause() : play()
button('play').onclick = toggle
button('previous').onclick = () => step(-1)
button('next').onclick = () => step(1)
button('reset').onclick = reset
button('sound').onclick = sound
button('retry').onclick = async () => {
  await open()
  if (state.ready) canvas.focus()
}
button('full').hidden = !document.fullscreenEnabled
button('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await root.requestFullscreen()
  } catch {
    label('full', 'Retry fullscreen', false)
  }
}
document.addEventListener('fullscreenchange', () => {
  const full = document.fullscreenElement === root
  label('full', full ? 'Exit fullscreen' : 'Fullscreen', full)
})
for (const shot of shots) {
  shot.onclick = () => {
    pause()
    seek(edit.cuts[Number(shot.dataset.shot)])
  }
}
for (const pass of passes) pass.onclick = () => setPass(pass.dataset.pass)
slider('frame').max = edit.frames - 1
slider('frame').oninput = event => {
  const frame = event.target.valueAsNumber
  pause()
  seek(frame)
}
slider('light').oninput = event => setLight(event.target.valueAsNumber * Math.PI / 180)
slider('rate').oninput = event => {
  const next = event.target.valueAsNumber
  const resume = state.playing
  pause()
  rate = next
  if (resume) play()
  else refresh()
}
slider('split').oninput = event => setSplit(event.target.valueAsNumber / 100)
slider('intensity').oninput = event => setIntensity(event.target.valueAsNumber / 100)

document.addEventListener('keydown', event => {
  const {key, target} = event
  if (!state.ready || event.altKey || event.ctrlKey || event.metaKey || sliderOwnsKey(target, key)) return
  if (target.matches('input,button,a') && (key === ' ' || key === 'Home' || key === 'End')) return
  const keys = {
    ArrowLeft: () => target === canvas ? orbit(state.yaw - .08, state.pitch) : step(-1),
    ArrowRight: () => target === canvas ? orbit(state.yaw + .08, state.pitch) : step(1),
    ArrowUp: () => orbit(state.yaw, state.pitch + .08),
    ArrowDown: () => orbit(state.yaw, state.pitch - .08),
    ',': () => step(-1), '.': () => step(1),
    Home: reset, ' ': toggle
  }
  if (Object.hasOwn(keys, key)) {
    event.preventDefault()
    keys[key]()
  }
})

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    const resume = state.playing
    pause()
    resumeWhenVisible = resume
  } else if (resumeWhenVisible) {
    resumeWhenVisible = false
    play()
  }
})
motion.addEventListener('change', () => { if (motion.matches) pause() })
window.addEventListener('pagehide', release)
window.addEventListener('pageshow', event => { if (event.persisted) open() })

window.atelierPlayer = {
  open, seek, play, pause, step, orbit, reset, setPass, setLight, setIntensity, setSplit, sound, capture, release,
  get canvas() { return canvas },
  get state() {
    return {...state, rate, elapsed: state.playing ? elapsed() % duration : offset, interval, renderTime}
  }
}
open()
