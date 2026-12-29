import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { assertRelease } from './film-evidence.mjs'
import { films } from '../realtime/clock.mjs'

const { chromium } = createRequire(new URL('../.git/qa/package.json', import.meta.url))('playwright')
const site = 'https://mcbradd.github.io/openember-lookbook/'
const slugs = process.argv.slice(2)
assert(slugs.length && slugs.every(slug => /^[a-z0-9-]+$/.test(slug)), 'Supply film slugs')
const run = (command, args) => execFileSync(command, args, { maxBuffer: 128 * 1024 * 1024 })
const git = (...args) => run('git', args)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const revision = git('rev-parse', 'HEAD').toString().trim()
const output = '.git/qa/film-' + revision + '-' + Date.now()
mkdirSync(output, { recursive: true })
const proof = { revision, slugs, assets: [], served: [], requests: [], frames: [], audio: [], errors: [] }

function pages() {
  const build = JSON.parse(run('gh', ['api', 'repos/mcbradd/openember-lookbook/pages/builds/latest']))
  assert.equal(build.status, 'built')
  return build.commit
}

function inventory() {
  const paths = ['index.html', 'films/index.html', 'site.js', 'site.css', 'shared.css', 'favicon.svg', 'manrope.woff2', 'barlow.woff2']
  for (const slug of slugs) {
    paths.push(slug + '/index.html', 'realtime/audio/' + slug + '.f32', 'realtime/scenes/' + slug + '.js')
  }
  const tracked = git('ls-tree', '-r', '--name-only', revision, 'realtime').toString().trim().split('\n')
  for (const path of tracked) {
    if (path.startsWith('realtime/audio/')) continue
    if (path.startsWith('realtime/data/') && !slugs.includes(path.split('/')[2])) continue
    if (path && !path.endsWith('/LICENSE')) paths.push(path)
  }
  const tree = new Set(git('ls-tree', '-r', '--name-only', revision).toString().trim().split('\n'))
  for (const path of tree) if (/^(films\/[\w-]+|[\w-]+-pass0-\d+)\.webp$/.test(path)) paths.push(path)
  for (const slug of slugs) {
    const html = git('cat-file', 'blob', revision + ':' + slug + '/index.html').toString()
    if (!html.includes('content="noindex"')) paths.push('films/' + slug + '.webp')
  }
  return [...new Set(paths)].map(path => {
    assert(tree.has(path), 'Missing canonical path ' + path)
    const bytes = git('cat-file', 'blob', revision + ':' + path)
    return { path, sha256: hash(bytes), size: bytes.length }
  })
}

async function fetchAsset(asset, diagnostic = false) {
  const url = new URL(asset.path, site)
  if (diagnostic) url.searchParams.set('revision', revision)
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(45000) })
  const bytes = Buffer.from(await response.arrayBuffer())
  const result = { path: asset.path, status: response.status, sha256: hash(bytes), size: bytes.length }
  if (!response.ok || result.sha256 !== asset.sha256) {
    const local = git('cat-file', 'blob', revision + ':' + asset.path)
    let offset = 0
    while (offset < local.length && local[offset] === bytes[offset]) offset++
    result.firstDifference = offset
    if (!diagnostic) {
      proof.errors.push('Delivery mismatch ' + asset.path)
      result.retry = await fetchAsset(asset, true)
    }
  }
  return result
}

async function verifyLinks(browser) {
  const page = await browser.newPage()
  const docs = {}
  proof.links = []
  try {
    for (const folder of ['', 'films/', ...slugs.map(slug => slug + '/')]) {
      const path = folder + 'index.html'
      const url = site + folder
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(45000) })
      const body = Buffer.from(await response.arrayBuffer())
      const sha256 = hash(body)
      proof.links.push({ url, sha256, status: response.status })
      assert(response.ok && sha256 === proof.assets.find(asset => asset.path === path).sha256, url)
      docs[folder] = body.toString()
    }
    const links = await page.evaluate(({ docs, slugs }) => {
      const parse = folder => new DOMParser().parseFromString(docs[folder], 'text/html')
      const gallery = parse('')
      const collection = parse('films/')
      return slugs.map(slug => {
        const route = parse(slug + '/')
        const card = collection.querySelector('.films a[id="' + slug + '"]')
        return {
          slug, staged: route.querySelector('meta[name="robots"]')?.content === 'noindex',
          gallery: !!gallery.querySelector('a[href="films/"]'),
          href: card?.getAttribute('href'), thumbnail: card?.querySelector('img')?.getAttribute('src'),
          route: route.querySelector('[data-film]')?.dataset.film,
          back: route.querySelector('a.return')?.getAttribute('href'),
        }
      })
    }, { docs, slugs })
    proof.navigation = links
    for (const link of links) {
      assert.equal(link.route, link.slug)
      if (link.staged) continue
      assert(link.gallery, 'Missing gallery link')
      assert.equal(link.href, '../' + link.slug + '/')
      assert.equal(link.thumbnail, link.slug + '.webp')
      assert.equal(link.back, '../films/#' + link.slug)
    }
  } finally {
    await page.close()
  }
}

async function capture(browser, slug) {
  const page = await browser.newPage({ reducedMotion: 'reduce', deviceScaleFactor: 1 })
  const pending = []
  page.on('pageerror', error => proof.errors.push(error.message))
  page.on('requestfailed', request => proof.errors.push(request.url()))
  page.on('response', response => {
    pending.push((async () => {
      const url = new URL(response.url())
      assert(url.href.startsWith(site), url.href)
      const path = url.pathname.slice(new URL(site).pathname.length).replace(/\/$/, '/index.html')
      const asset = proof.assets.find(item => item.path === path)
      const bytes = await response.body()
      const sha256 = hash(bytes)
      const request = { slug, path, sha256, status: response.status(), size: bytes.length }
      proof.requests.push(request)
      if (asset && asset.sha256 !== sha256) {
        const local = git('cat-file', 'blob', revision + ':' + path)
        request.firstDifference = local.findIndex((byte, index) => byte !== bytes[index])
        if (request.firstDifference === -1) request.firstDifference = local.length
        request.lineEndingsOnly = local.toString().replaceAll('\r\n', '\n') === bytes.toString().replaceAll('\r\n', '\n')
        request.retry = await fetchAsset(asset, true)
      }
      assert(response.ok() && asset?.sha256 === sha256, url.href)
    })().catch(error => proof.errors.push(error.message)))
  })
  try {
    await page.goto(site + slug + '/')
    await page.waitForFunction(() => window.atelierPlayer?.state.ready, null, { timeout: 90000 })
    await page.click('[data-action="sound"]')
    await page.waitForFunction(() => window.atelierPlayer.state.sound)
    const size = await page.evaluate(() => {
      const player = window.atelierPlayer
      player.pause()
      const root = document.querySelector('[data-film]')
      root.dataset.capture = ''
      const { width, height } = player.canvas
      root.style.setProperty('--native-width', width + 'px')
      root.style.setProperty('--native-height', height + 'px')
      return { width, height }
    })
    assert.deepEqual(size, { width: films[slug].width, height: films[slug].height })
    await page.setViewportSize(size)
    const canvas = page.locator('[data-film][data-capture] #stage')
    assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, ...size })
    const png = await canvas.screenshot({ path: output + '/' + slug + '.png' })
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    proof.frames.push({ slug, revision, ...size, pngWidth: png.readUInt32BE(16),
      pngHeight: png.readUInt32BE(20), sha256: hash(png) })
    await page.waitForLoadState('networkidle')
    await Promise.all(pending)
    const path = 'realtime/audio/' + slug + '.f32'
    assert(proof.requests.some(item => item.slug === slug && item.path === path), 'PCM request missing')
    proof.audio.push({ revision, path })
  } finally {
    await page.close()
  }
}

try {
  proof.before = pages()
  assert.equal(proof.before, revision, 'Pages build differs from HEAD')
  assert.equal(git('diff', 'HEAD', '--', 'realtime/clock.mjs').length, 0, 'Local clock differs from HEAD')
  proof.assets = inventory()
  for (let start = 0; start < proof.assets.length; start += 4) {
    const batch = proof.assets.slice(start, start + 4)
    const results = await Promise.allSettled(batch.map(asset => fetchAsset(asset)))
    for (const result of results) {
      if (result.status === 'fulfilled') proof.served.push(result.value)
      else proof.errors.push(result.reason.message)
    }
  }
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    await verifyLinks(browser)
    for (const slug of slugs) await capture(browser, slug)
  } finally {
    await browser.close()
  }
} catch (error) {
  proof.errors.push(error.message)
} finally {
  try {
    proof.after = pages()
    assert.equal(git('rev-parse', 'HEAD').toString().trim(), revision)
    assert.equal(proof.audio.length, slugs.length)
    for (const audio of proof.audio) assertRelease({ ...proof, audio })
  } catch (error) {
    proof.errors.push(error.message)
  }
  writeFileSync(output + '/proof.json', JSON.stringify(proof, null, 2))
  console.log(output, proof.assets.length, 'assets', proof.frames.length, 'captures')
  if (proof.errors.length) {
    console.error(proof.errors)
    process.exitCode = 1
  }
}
