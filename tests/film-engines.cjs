const assert = require('node:assert/strict')
const engines = require('playwright')
const site = process.env.SITE || 'http://127.0.0.1:8241/'
const engine = process.env.ENGINES || 'chromium'

async function fallback(page) {
  const available = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2', {
      antialias: true, alpha: false, preserveDrawingBuffer: true
    })
    return !!gl && !gl.isContextLost()
  })
  assert.equal(available, false, 'WebGL 2 works but film startup failed')
  const retry = page.locator('[data-action=retry]')
  for (let attempt = 0; attempt < 2; attempt++) {
    await retry.waitFor()
    assert.ok(await retry.isEnabled())
    assert.ok(await page.locator('[data-status]').isVisible())
    assert.match(await page.locator('[data-status]').innerText(), /3D unavailable.*WebGL 2.*Retry/i)
    assert.ok(await page.locator('fieldset').isDisabled())
    assert.ok(await page.locator('a.return').isVisible())
    assert.equal(await page.evaluate(() => atelierPlayer.state.ready), false)
    if (!attempt) await retry.click()
  }
}

async function inspect(page, cut) {
  await page.click('[data-shot="1"]')
  const frame = () => page.evaluate(() => {
    const {canvas, state} = atelierPlayer
    const gl = canvas.getContext('webgl2')
    const pixels = new Uint8Array(canvas.width * canvas.height * 4)
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let hash = 0
    for (const byte of pixels) hash = (Math.imul(hash, 31) + byte) >>> 0
    return {state, hash, error: gl.getError(), lost: gl.isContextLost()}
  })
  const before = await frame()
  await page.locator('canvas').focus()
  await page.keyboard.press('ArrowRight')
  const after = await frame()
  for (const {state, error, lost} of [before, after]) {
    assert.ok(state.ready && !state.playing && !lost)
    assert.equal(error, 0, 'WebGL error')
    assert.deepEqual([state.shot, state.frame, state.localFrame], [1, cut, 0])
  }
  assert.ok(after.state.yaw > before.state.yaw)
  assert.notEqual(before.hash, after.hash, 'Orbit did not change the rendered image')
}

async function verify(browser, slug, cut) {
  const page = await browser.newPage({reducedMotion: 'reduce', viewport: {width: 1440, height: 900}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  page.on('console', message => {
    const text = message.text()
    if (message.type() === 'error' || /GL_INVALID|WebGL: INVALID|shader error|program.*failed/i.test(text)) {
      errors.push(text)
    }
  })
  try {
    await page.goto(new URL(slug + '/', site).href)
    await page.waitForFunction(() => window.atelierPlayer?.state.ready ||
      !document.querySelector('[data-action=retry]').hidden, null, {timeout: 90000})
    const ready = await page.evaluate(() => atelierPlayer.state.ready)
    if (ready) await inspect(page, cut)
    else await fallback(page)
    assert.deepEqual(errors.filter(text => ready || !/^(Error: )?WebGL 2 unavailable(?:\n|$)/.test(text)), [])
    console.log(engine, slug, ready ? 'cut and orbit passed' : 'WebGL 2 unavailable, fallback and retry passed')
  } finally {
    await page.close()
  }
}

async function main() {
  assert.ok(['chromium', 'firefox', 'webkit'].includes(engine))
  const {films} = await import('../realtime/clock.mjs')
  const browser = await engines[engine].launch(engine === 'chromium' ? {channel: 'chrome'} : {})
  try {
    console.log(engine, browser.version())
    for (const [slug, edit] of Object.entries(films)) {
      try {
        await verify(browser, slug, edit.cuts[1])
      } catch (error) {
        console.error(engine, slug, error)
        process.exitCode = 1
      }
    }
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
