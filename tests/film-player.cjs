// SITE is the portfolio root. FILM is the route slug. Run with Node + Playwright + Chrome.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const slug = process.env.FILM || 'still-water'
const site = (process.env.SITE || 'http://127.0.0.1:8241/').replace(/\/?$/, '/')
const salt = slug === 'salt-circuit'
const cuts = salt ? [0, 66, 138, 215, 253, 339] : [0, 80, 160]
const frames = salt ? 447 : 240
const fps = salt ? 24 : 16
const size = salt ? [1280, 720] : slug === 'still-water' ? [960, 544] : [912, 608]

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

  // Read the native framebuffer. CSS labels or a screen capture of another
  // canvas cannot satisfy the comparisons. Test both halves at a new angle.
  const result = await page.evaluate(frame => {
    const p = atelierPlayer
    p.seek(frame)
    p.orbit(.12, -.05)
    const gl = p.canvas.getContext('webgl2')
    const {width, height} = p.canvas
    function read(pass) {
      p.setPass(pass)
      const data = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return data
    }
    function mismatch(data, left, right, ratio) {
      let count = 0
      const split = Math.round(width * ratio) * 4
      for (let i = 0; i < data.length; i++) {
        const reference = i % (4 * width) < split ? left : right
        if (reference[i] !== data[i]) count++
      }
      return count
    }
    const clay = read('clay'), final = read('final')
    const differences = [.25, .5, .75].map(value => {
      p.setSplit(value)
      return mismatch(read('split'), clay, final, value)
    })
    const duplicate = mismatch(final, clay, final, .5)
    const mesh = read('mesh'), effects = read('effects')
    p.setIntensity(0)
    const zero = read('final')
    p.setIntensity(.5)
    const half = read('final')
    p.setIntensity(1)
    const restored = read('final')
    return {
      differences, duplicate, error: gl.getError(),
      changed: [mesh, effects, zero, half].map(data => mismatch(data, final, final, 1)),
      midpoint: mismatch(half, zero, zero, 1),
      restored: mismatch(restored, final, final, 1)
    }
  }, salt ? 230 : 102)
  assert.deepEqual(result.differences, [0, 0, 0])
  assert.ok(result.duplicate > 0, 'duplicate split half escaped detection')
  assert.equal(result.error, 0)
  assert.ok(result.changed.every(count => count > 0) && result.midpoint > 0, JSON.stringify(result))
  assert.equal(result.restored, 0)
  await action('reset')
  const reset = await state()
  assert.deepEqual([reset.yaw, reset.pitch, reset.light, reset.intensity, reset.split, reset.pass, reset.frame],
    [0, 0, 0, 1, .5, 'final', salt ? 230 : 102])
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
  console.log(slug, 'passed transport, cuts, orbit, pass pixels, intensity, sound loop and reopen')
}

;(async () => {
  const browser = await chromium.launch({channel: 'chrome'})
  try { await verify(browser) }
  finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
