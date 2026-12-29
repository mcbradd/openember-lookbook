// SITE points to the portfolio root, including any Pages subdirectory.
// REQUIRE_ALL=1 requires the five-film release. FILM=still-water limits the smoke.
const assert = require('node:assert/strict')
const path = require('node:path')
const qa = path.resolve(__dirname, '../.git/qa')
const { chromium } = require(path.join(qa, 'node_modules/playwright'))
const site = new URL((process.env.SITE || 'http://127.0.0.1:8241/').replace(/\/?$/, '/'))
const passes = ['clay', 'mesh', 'effects', 'split', 'final']
const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }
const failures = []

async function screenshot(page, name) {
  const { width, height } = page.viewportSize()
  await page.screenshot({ path: path.join(qa, 'gallery-' + name + '-' + width + 'x' + height + '.png') })
}

async function layout(page, selector) {
  const issues = await page.locator(selector).evaluate(root => {
    const errors = []
    if (root.scrollWidth > root.clientWidth + 1) errors.push('horizontal overflow')
    const canvas = root.querySelector('canvas')
    if (canvas && root.scrollHeight > root.clientHeight + 1) errors.push('vertical overflow')
    for (const node of root.querySelectorAll('h1, h2, a, img, canvas, button, input, output')) {
      const rect = node.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      const { left, top, right, bottom, width, height } = rect
      const name = node.outerHTML.slice(0, 65)
      if (left < -1 || right > innerWidth + 1 || (canvas && (top < -1 || bottom > innerHeight + 1))) {
        errors.push('outside viewport ' + name)
      }
      if (node.matches('canvas,img') && Math.abs(width - height * node.width / node.height) > 2) {
        errors.push('aspect ratio ' + name)
      }
      if (canvas && node.matches('canvas,button,input,a')) {
        const hit = document.elementFromPoint(left + width / 2, top + height / 2)
        if (!node.contains(hit) && !hit?.closest('[data-divider]')) errors.push('covered ' + name)
      }
    }
    return errors
  })
  if (issues.length) failures.push(page.url() + ' ' + JSON.stringify(page.viewportSize()) + ' ' + issues.join(', '))
}

async function focus(page, selector, action) {
  try {
    await page.waitForSelector(selector, { timeout: 2500 })
  } catch {
    const active = await page.evaluate(() => document.activeElement.outerHTML.slice(0, 70))
    failures.push(action + ' ' + page.url() + ' expected ' + selector + ', got ' + active)
  }
}

async function gallery(page, mobile) {
  assert.equal((await page.goto(site.href)).ok(), true)
  await page.waitForSelector('#studio.ready')
  assert.equal(await page.textContent('#title'), 'Redline')
  assert.equal(await page.getAttribute('#strip [aria-current=true]', 'aria-label'), '01 Redline')
  const menu = '[data-open=navigation]'
  const entry = mobile ? '#navigation a' : '.bar a[href="films/"]'
  if (mobile) {
    await page.locator(menu).press('Enter')
    await page.waitForSelector('#navigation[open]')
    await page.keyboard.press('Escape')
    await focus(page, menu + ':focus', 'Escape')
    await page.keyboard.press('Enter')
  }
  const collection = await page.locator(entry).evaluate(link => link.href)
  assert.equal(collection, new URL('films/', site).href)
  await page.locator(entry).press('Enter')
  await page.waitForURL(collection)
  assert.equal(await page.textContent('h1'), 'Films')
  assert.equal(await page.locator('.collection .return').evaluate(link => link.href), site.href)
  await page.locator('.films img').evaluateAll(images => Promise.all(images.map(image => image.decode())))
  await screenshot(page, 'films')
  await layout(page, '.collection')
  const cards = await page.locator('.films a').evaluateAll(links => links.map(link => ({
    slug: link.id, url: link.href, title: link.querySelector('h2').textContent,
    time: link.querySelector('span').textContent
  })))
  const { films } = await import('../realtime/clock.mjs')
  assert.ok(cards.length)
  const slugs = cards.map(card => card.slug)
  assert.equal(new Set(slugs).size, cards.length)
  if (process.env.REQUIRE_ALL === '1') assert.deepEqual(slugs.sort(), Object.keys(films).sort())
  for (const card of cards) {
    const edit = films[card.slug]
    assert.ok(edit, card.slug)
    assert.equal(card.url, new URL(card.slug + '/', site).href)
    assert.equal(card.time, '0:' + Math.round(edit.frames / edit.fps))
  }
  await page.goBack()
  await focus(page, mobile ? '#navigation[open] a:focus, ' + menu + ':focus' : entry + ':focus', 'Back')
  if (mobile && await page.locator('#navigation[open]').count()) await page.keyboard.press('Escape')
  assert.equal(await page.textContent('#title'), 'Redline')
  if (mobile) await page.locator(menu).press('Enter')
  await page.locator(entry).press('Enter')
  await page.waitForURL(collection)
  return cards
}

async function orbit(page) {
  const session = await page.context().newCDPSession(page)
  const { x, y, width, height } = await page.locator('canvas').boundingBox()
  const point = { x: x + width / 3, y: y + height / 2 }
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove', touchPoints: [{ x: point.x + 50, y: point.y - 25 }]
  })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction(() => atelierPlayer.state.yaw > 0 && atelierPlayer.state.pitch > 0)
  await session.detach()
}

async function inspect(page, card, mobile) {
  const state = () => page.evaluate(() => atelierPlayer.state)
  const button = pass => page.locator('button[data-pass=' + pass + ']')
  const play = page.locator('[data-action=play]')
  const selector = '#' + card.slug
  const collection = new URL('films/', site).href
  const link = page.locator(selector)
  if (mobile) await link.tap()
  else await link.press('Enter')
  await page.waitForURL(card.url)
  await page.waitForFunction(() => window.atelierPlayer?.state.ready, null, { timeout: 90000 })
  assert.equal(await page.textContent('h1'), card.title)
  assert.equal(await page.getAttribute('main', 'data-film'), card.slug)
  assert.equal(await page.locator('.return').evaluate(node => node.href), collection + selector)
  assert.deepEqual(await page.locator('button[data-pass]').evaluateAll(nodes => nodes.map(n => n.dataset.pass)), passes)
  await screenshot(page, card.slug)
  await layout(page, 'main')
  if (mobile) await orbit(page)
  else {
    await page.locator('canvas').press('ArrowRight')
    assert.ok((await state()).yaw > 0)
  }
  await play.press('Space')
  for (const pass of passes) {
    const before = await state()
    await button(pass).press('Enter')
    assert.equal(await button(pass).getAttribute('aria-pressed'), 'true')
    assert.equal((await state()).pass, pass)
    assert.equal((await state()).playing, true)
    await page.waitForFunction(frame => atelierPlayer.state.frame !== frame, before.frame)
  }
  await play.press('Space')
  assert.equal((await state()).playing, false)
  await button('split').press('Enter')
  for (const control of ['frame', 'light', 'intensity', 'rate', 'split']) {
    const slider = page.locator('[data-control=' + control + ']')
    const before = await state()
    await slider.press('ArrowLeft')
    const after = await state()
    assert.ok(after[control] < before[control], control)
    assert.equal(after.yaw, before.yaw)
    assert.equal(after.pitch, before.pitch)
    if (control !== 'frame') assert.equal(after.frame, before.frame)
  }
  if (mobile) {
    for (const viewport of [{ width: 844, height: 390 }, { width: 320, height: 568 }, phone]) {
      await page.setViewportSize(viewport)
      await screenshot(page, card.slug + '-split')
      await layout(page, 'main')
    }
  } else await layout(page, 'main')
  await page.goBack()
  await focus(page, selector + ':focus', 'Back')
  await link.press('Enter')
  await page.waitForURL(card.url)
  await page.locator('.return').press('Enter')
  await page.waitForURL(collection + selector)
  await focus(page, selector + ':focus', 'Films link')
  console.log(card.slug, mobile ? 'mobile' : 'desktop', 'checked')
}

async function fallback(browser, cards) {
  const page = await browser.newPage({ viewport: phone, hasTouch: true })
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/i.test(type) ? null : getContext.call(this, type, ...args)
    }
  })
  await page.goto(site.href)
  await page.waitForSelector('#studio.inactive')
  assert.match(await page.textContent('#prompt'), /Still preview/)
  assert.equal(await page.textContent('#title'), 'Redline')
  for (const card of cards) {
    await page.goto(card.url)
    await page.waitForSelector('[data-action=retry]:visible')
    assert.match(await page.textContent('[data-status]'), /3D unavailable.*WebGL 2/)
    assert.equal(await page.locator('fieldset :is(button,input):enabled').count(), 0)
    await screenshot(page, card.slug + '-fallback')
    await page.locator('.return').tap()
    await focus(page, '#' + card.slug + ':focus', 'Fallback return')
  }
  await page.close()
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    let selected
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        viewport: mobile ? phone : desktop, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce'
      })
      page.setDefaultTimeout(15000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      const cards = await gallery(page, mobile)
      selected = cards.filter(card => !process.env.FILM || card.slug === process.env.FILM)
      assert.ok(selected.length, 'No matching public film')
      for (const card of selected) await inspect(page, card, mobile)
      await page.locator('.collection .return').press('Enter')
      await page.waitForURL(site.href)
      assert.equal(await page.textContent('#title'), 'Redline')
      assert.deepEqual(errors, [])
      await page.close()
    }
    await fallback(browser, selected)
    assert.deepEqual(failures, [])
    console.log('Gallery and WebGL fallback passed')
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
