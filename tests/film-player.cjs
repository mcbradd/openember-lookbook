// SITE is the portfolio root. FILM is the route slug. FULL=1 checks every shot.
// Run with Node + Playwright + Chrome.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const slug = process.env.FILM || 'still-water'
const full = process.env.FULL === '1'
const site = (process.env.SITE || 'http://127.0.0.1:8241/').replace(/\/?$/, '/')
const salt = slug === 'salt-circuit'
const cuts = salt ? [0, 66, 138, 215, 253, 339] : [0, 80, 160]
const frames = salt ? 447 : 240
const fps = salt ? 24 : 16
const size = salt ? [1280, 720] : slug === 'still-water' ? [960, 544] : [912, 608]

// Runs inside Chrome. Read immediately after step, without redrawing via a
// pass setter or capture(), so a stale framebuffer cannot repair itself.
function compareCut({cut, frames, cuts, fps}) {
  const p = atelierPlayer
  const gl = p.canvas.getContext('webgl2')
  const {width, height} = p.canvas
  const pixels = () => new Uint8Array(width * height * 4)
  function read(index, path, data) {
    const frame = (index + frames) % frames
    const shot = cuts.findLastIndex(start => start <= frame)
    const localFrame = frame - cuts[shot]
    const expected = {frame, shot, localFrame, time: frame / fps, localTime: localFrame / fps,
      pass: 'final', yaw: .12, pitch: -.05, playing: false, ready: true}
    const state = p.state
    for (const [key, value] of Object.entries(expected)) {
      if (state[key] !== value) throw Error(`cut ${cut}, ${path} to ${frame}: ${key} = ${state[key]}, expected ${value}`)
    }
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
    if (gl.getError()) throw Error(`cut ${cut}, ${path} to ${frame}: WebGL read failed`)
    return data
  }
  p.reset()
  p.orbit(.12, -.05)
  const direct = new Map()
  for (const index of [cut + 1, cut - 1, cut]) {
    p.seek((index + frames) % frames)
    direct.set(index, read(index, 'seek', pixels()))
  }
  const stepped = pixels()
  for (const delta of [1, -1]) {
    p.seek((cut - delta * 2 + frames) % frames)
    for (let offset = -1; offset <= 1; offset++) {
      const index = cut + offset * delta
      p.step(delta)
      read(index, 'step ' + delta, stepped)
      const expected = direct.get(index)
      for (let i = 0; i < stepped.length; i++) {
        if (stepped[i] !== expected[i]) throw Error(`cut ${cut}, step ${delta} to ${index}: pixel mismatch at byte ${i}`)
      }
    }
  }
}

// Native framebuffer comparisons keep CSS, labels and overlays out of the result.
function inspectFrame({frame, full, salt}) {
  const p = atelierPlayer
  const gl = p.canvas.getContext('webgl2')
  const {width, height} = p.canvas
  function check(condition, message) {
    if (!condition) throw Error(`frame ${frame}: ${message}`)
  }
  function read(pass, name = pass) {
    if (p.state.pass !== pass) p.setPass(pass)
    const state = p.state
    check(state.ready && !state.playing && state.frame === frame && state.pass === pass, name + ' lost pose')
    const data = new Uint8Array(width * height * 4)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
    check(gl.getError() === gl.NO_ERROR, name + ' WebGL error')
    if (full) {
      // Reject solid clears (including tinted ones), single hot pixels and
      // near-uniform dither. Count spatial RGB contrast against a corner.
      let contrast = 0
      for (let i = 4; i < data.length; i += 4) {
        if (Math.abs(data[i] - data[0]) > 4 || Math.abs(data[i+1] - data[1]) > 4 ||
            Math.abs(data[i+2] - data[2]) > 4) contrast++
      }
      const discharge = salt && state.shot === 3 && pass === 'final'
      const pureEmissionOff = discharge && state.intensity === 0
      if (pureEmissionOff) {
        check(data.every((value, i) => i % 4 === 3 || value === 0), 'disabled discharge must be black')
        // The same black image must fail the ordinary default-intensity check.
        check(!validContrast(contrast, 1), 'default discharge blackout escaped detection')
      }
      function validContrast(count, intensity) {
        return count >= 64 || (discharge && intensity === 0)
      }
      check(validContrast(contrast, state.intensity), name + ' is empty')
    }
    return data
  }
  function mismatch(data, left, right = left, ratio = 1) {
    let count = 0
    const split = Math.round(width * ratio) * 4
    for (let i = 0; i < data.length; i++) {
      const reference = i % (4 * width) < split ? left : right
      if (reference[i] !== data[i]) count++
    }
    return count
  }
  p.reset()
  p.seek(frame)
  if (full) {
    const directed = read('final')
    p.orbit(Math.PI / 3, 0)
    const side = read('final', 'side')
    p.orbit(0, -Math.PI / 4)
    const high = read('final', 'high')
    for (const [name, a, b] of [['side', side, directed], ['high', high, directed], ['side vs high', side, high]]) {
      let visible = 0
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2]) >= 12) visible++
      }
      check(visible > width * height * .01, name + ' changed less than 1% of pixels')
    }
  }
  p.orbit(.12, -.05)
  check(p.state.yaw === .12 && p.state.pitch === -.05, 'orbit lost')
  const clay = read('clay'), final = read('final')
  for (const value of [.25, .5, .75]) {
    p.setSplit(value)
    const errors = mismatch(read('split'), clay, final, value)
    check(errors === 0, `split ${value} differs in ${errors} components`)
  }
  check(mismatch(final, clay, final, .5) > 0 && mismatch(clay, clay, final, .5) > 0,
    'duplicate split half escaped detection')
  const passes = {clay, final, mesh: read('mesh'), effects: read('effects')}
  const names = Object.keys(passes)
  for (const [i, name] of names.entries()) {
    for (const other of names.slice(0, i)) {
      check(mismatch(passes[name], passes[other]) > 0, name + ' identical to ' + other)
    }
  }
  const levels = new Map([[1, final]])
  p.setPass('final')
  for (const level of full ? [0, .5, 1.5] : [0, .5]) {
    p.setIntensity(level)
    const data = read('final', 'intensity ' + level)
    for (const [prior, reference] of levels) {
      check(mismatch(data, reference) > 0, `intensity ${level} identical to ${prior}`)
    }
    levels.set(level, data)
  }
  p.setIntensity(1)
  check(mismatch(read('final'), final) === 0, 'authored intensity did not restore exactly')
}

async function verify(browser) {
  const page = await browser.newPage({reducedMotion: 'reduce', viewport: {width: 1200, height: 800}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(message.text())) errors.push(message.text())
  })
  const state = () => page.evaluate(() => atelierPlayer.state)
  const action = name => page.click('[data-action="' + name + '"]')
  const ready = () => page.waitForFunction(() => window.atelierPlayer?.state.ready, null, {timeout: 90000})
  await page.goto(site + slug + '/')
  await ready()
  assert.equal((await state()).frame, 8)
  assert.equal((await state()).playing, false)
  assert.deepEqual(await page.locator('canvas').evaluate(c => [c.width, c.height]), size)
  assert.deepEqual(await page.locator('button[data-pass]').evaluateAll(list => list.map(el => el.dataset.pass)),
    ['clay', 'mesh', 'effects', 'split', 'final'])
  assert.equal(await page.evaluate(() => {
    document.querySelector('[data-action=play]').click()
    return atelierPlayer.state.frame
  }), 0)
  await page.waitForFunction(() => atelierPlayer.state.frame > 0)
  await action('play')
  assert.equal((await state()).playing, false)
  await page.locator('canvas').focus()
  await page.keyboard.press('ArrowRight')
  const yaw = (await state()).yaw
  assert.ok(yaw > 0)
  await page.locator('[data-control=light]').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal((await state()).yaw, yaw)
  assert.ok((await state()).light > 0)
  for (const [shot, frame] of cuts.entries()) {
    await page.click('[data-shot="' + shot + '"]')
    await action('previous')
    const prior = await state()
    assert.equal(prior.frame, (frame + frames - 1) % frames)
    assert.equal(prior.shot, (shot + cuts.length - 1) % cuts.length)
    await action('next')
    const current = await state()
    assert.deepEqual([current.frame, current.shot, current.localFrame, current.time, current.yaw],
      [frame, shot, 0, frame / fps, yaw])
  }

  const targets = full ? cuts.map((cut, i) => Math.floor((cut + (cuts[i+1] ?? frames)) / 2)) : [salt ? 230 : 102]
  for (const [i, frame] of targets.entries()) {
    if (full) await page.evaluate(compareCut, {cut: cuts[i], frames, cuts, fps})
    await page.evaluate(inspectFrame, {frame, full, salt})
  }
  await action('reset')
  const reset = await state()
  assert.deepEqual([reset.yaw, reset.pitch, reset.light, reset.intensity, reset.split, reset.pass, reset.frame],
    [0, 0, 0, 1, .5, 'final', targets.at(-1)])
  await action('sound')
  await page.waitForFunction(() => atelierPlayer.state.sound)
  await page.evaluate(last => {
    atelierPlayer.seek(last)
    atelierPlayer.play()
  }, frames - 1)
  await page.waitForFunction(() => atelierPlayer.state.frame < 12)
  await page.click('button[data-pass=split]')
  assert.ok((await state()).playing)
  await page.evaluate(() => atelierPlayer.pause())
  await action('sound')
  assert.equal((await state()).sound, false)
  await page.emulateMedia({reducedMotion: 'no-preference'})
  await page.evaluate(() => {
    atelierPlayer.release()
    return atelierPlayer.open()
  })
  await ready()
  assert.ok((await state()).playing)
  await page.evaluate(() => atelierPlayer.release())
  assert.equal((await state()).ready, false)
  assert.deepEqual(errors, [])
  console.log(slug, full ? 'full' : 'focused', targets, 'passed transport, cuts, orbit, pass pixels, intensity, sound loop and reopen')
}

;(async () => {
  const browser = await chromium.launch({channel: 'chrome'})
  try { await verify(browser) }
  finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
