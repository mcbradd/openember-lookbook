// node tools/film-capture.mjs BASE RUN SLUG SHA [approved frame numbers...]
// Custodian only: replace frame numbers with --evaluator all|ABSOLUTE_INDICES_JSON.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {isAbsolute, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {films, poseAt} from '../realtime/clock.mjs'

const {chromium} = createRequire(new URL('../.git/qa/package.json', import.meta.url))('playwright')
const repo = fileURLToPath(new URL('../', import.meta.url))
const output = 'G:/Atelier/runs/realtime-films/vfx-qa'
const site = 'https://mcbradd.github.io/openember-lookbook/'
const [origin, run, film, revision, ...selection] = process.argv.slice(2)
const base = new URL(origin)
const live = base.href === site
assert(live || (base.hostname === '127.0.0.1' && base.protocol === 'http:' && base.pathname === '/'))
assert(/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(run) && Object.hasOwn(films, film))
assert(/^[a-f0-9]{40}$/.test(revision))
const {width, height, fps, frames} = films[film]
const evaluation = selection[0] === '--evaluator'
let indices
if (evaluation) {
  const source = selection[1]
  assert(live && selection.length === 2 && (source === 'all' || isAbsolute(source)))
  indices = source === 'all' ? Array.from({length: frames}, (_, i) => i) : JSON.parse(await readFile(source))
} else {
  const approved = JSON.parse(await readFile('C:/Projects/ComfUI_Codex/.local/realtime/calibration/' + film + '/indices.json'))
  assert(selection.every(n => /^\d+$/.test(n)))
  indices = selection.length ? selection.map(Number) : approved.slice(0, 5)
  assert(indices.every(n => approved.includes(n)), 'Frame outside approved calibration')
}
assert(Array.isArray(indices) && indices.length && indices.every((n, i) =>
  Number.isInteger(n) && n >= 0 && n < frames && (!i || n > indices[i-1])), 'Invalid frame order')

const command = (exe, args) => execFileSync(exe, args, {cwd: repo, maxBuffer: 128 * 1024 * 1024})
const git = (...args) => command('git', args)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
function pages() {
  const build = JSON.parse(command('gh', ['api', 'repos/mcbradd/openember-lookbook/pages/builds/latest']))
  assert.equal(build.status, 'built')
  assert.equal(build.commit, revision)
  return build.commit
}

assert.equal(git('rev-parse', 'HEAD').toString().trim(), revision)
const target = join(output, run)
const manifest = {
  schema: 1, film, revision, page: new URL(film + '/', base).href, width, height, fps,
  scope: live ? 'live' : 'local calibration', evaluation, frames: [], assets: {}, files: {},
  errors: [], started: new Date().toISOString(), complete: false
}
if (live) manifest.before = pages()
await mkdir(output, {recursive: true})
await mkdir(target)
let browser
try {
  browser = await chromium.launch({channel: 'chrome'})
  manifest.browser = browser.version()
  const page = await browser.newPage({
    viewport: {width: width + 240, height: height + 320}, deviceScaleFactor: 1,
    serviceWorkers: 'block', reducedMotion: 'reduce'
  })
  const pending = []
  const fail = error => manifest.errors.push(String(error))
  // DevTools transcodes legacy stylesheet encodings. Hash the actual response
  // passed to Chrome so the recorded digest covers the original bytes.
  const styles = new Map()
  await page.route('**/*', async route => {
    const url = route.request().url()
    if (!url.startsWith(base.href) || /\.(mp4|webm|mov)(?:\?|$)/i.test(url)) return route.abort()
    if (route.request().resourceType() !== 'stylesheet') return route.continue()
    const response = await route.fetch({maxRedirects: 0})
    const body = await response.body()
    assert.equal(styles.get(url) ?? hash(body), hash(body))
    styles.set(url, hash(body))
    return route.fulfill({response, body})
  })
  page.on('requestfailed', request => fail(request.url()))
  page.on('pageerror', fail)
  page.on('console', message => {
    if (message.type() === 'error' || /shader error|invalid_operation|framebuffer incomplete/i.test(message.text())) {
      fail(message.text())
    }
  })
  page.on('response', response => {
    pending.push((async () => {
      const url = response.url()
      assert(response.ok() && url.startsWith(base.href), url)
      const path = new URL(url).pathname.slice(base.pathname.length).replace(/\/$/, '/index.html')
      assert(/^[\w./-]+$/.test(path) && !path.startsWith('/') && !path.split('/').includes('..'))
      const bytes = await response.body()
      const sha256 = styles.get(url) ?? hash(bytes)
      const disk = hash(await readFile(join(repo, path)))
      const committed = hash(git('cat-file', 'blob', revision + ':' + path))
      if (live) assert.equal(sha256, committed, 'Revision mismatch ' + path)
      else assert.equal(sha256, disk, 'Disk mismatch ' + path)
      assert.equal(manifest.assets[url] ?? sha256, sha256, url)
      manifest.assets[url] = sha256
      manifest.files[path] = {sha256, committed, disk}
    })().catch(fail))
  })
  await page.goto(manifest.page)
  await page.waitForFunction(() => window.atelierPlayer?.state.ready, null, {timeout: 90000})
  await page.click('[data-action="sound"]')
  await page.waitForFunction(() => window.atelierPlayer.state.sound)
  await page.click('[data-action="sound"]')
  await page.evaluate(({width, height}) => {
    const player = window.atelierPlayer
    player.pause()
    player.reset()
    player.canvas.blur()
    const root = document.querySelector('[data-film]')
    root.dataset.capture = ''
    root.style.setProperty('--native-width', width + 'px')
    root.style.setProperty('--native-height', height + 'px')
  }, {width, height})
  await page.setViewportSize({width, height})
  const canvas = page.locator('[data-film][data-capture] canvas')
  manifest.renderer = await canvas.evaluate(node => {
    const gl = node.getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  })
  assert(manifest.renderer)
  for (const frame of indices) {
    const state = await page.evaluate(async frame => {
      const player = window.atelierPlayer
      player.seek(frame)
      await new Promise(requestAnimationFrame)
      const {canvas, state} = player
      return {...state, drawing: [canvas.width, canvas.height]}
    }, frame)
    const pose = poseAt(film, frame)
    for (const [key, value] of Object.entries(pose)) assert.equal(state[key], value, key)
    assert(state.ready && !state.playing && !state.sound)
    assert.deepEqual([state.pass, state.yaw, state.pitch, state.light, state.intensity], ['final', 0, 0, 0, 1])
    assert.deepEqual(state.drawing, [width, height])
    assert.deepEqual(await canvas.boundingBox(), {x: 0, y: 0, width, height})
    const file = String(frame).padStart(4, '0') + '.png'
    const png = await canvas.screenshot({path: join(target, file), animations: 'disabled'})
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height])
    manifest.frames.push({...pose, file, sha256: hash(png), light: state.light, yaw: state.yaw,
      pitch: state.pitch, pass: state.pass, intensity: state.intensity})
  }
  await page.waitForLoadState('networkidle')
  await Promise.all(pending)
  for (const path of [film + '/index.html', 'realtime/player.js', 'realtime/audio/' + film + '.f32']) {
    assert(manifest.files[path], 'Missing response ' + path)
  }
  if (live) manifest.after = pages()
  assert.deepEqual(manifest.errors, [])
  manifest.complete = true
  console.log(target, manifest.frames.length, 'frames', Object.keys(manifest.assets).length, 'responses')
} catch (error) {
  manifest.errors.push(String(error))
  throw error
} finally {
  await browser?.close()
  await writeFile(join(target, 'capture.json'), JSON.stringify(manifest, null, 2) + '\n')
}
