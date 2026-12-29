'use strict'
// SITE=https://.../ REVISION=<full commit> node tests/film-sound.cjs still-water
const {chromium} = require('playwright')
const {createHash} = require('node:crypto')
const {readFileSync, mkdirSync, writeFileSync} = require('node:fs')
const {resolve, relative, join} = require('node:path')
const assert = require('node:assert/strict')
const {analyze, controls} = require('./film-sound-metrics.cjs')

const site = new URL(process.env.SITE)
const smoke = process.env.SMOKE === '1' && ['localhost', '127.0.0.1'].includes(site.hostname)
if (!smoke) assert.equal(site.protocol, 'https:')
site.pathname = site.pathname.replace(/\/?$/, '/')
const revision = smoke ? 'local-smoke' : process.env.REVISION
if (!smoke) assert.match(revision, /^[0-9a-f]{40}$/)
const output = resolve(process.env.EVIDENCE || 'G:/Atelier/runs/film-sound/' + Date.now())
const location = relative(process.cwd(), output)
assert.ok(location.startsWith('..') || require('node:path').isAbsolute(location), 'Use private evidence outside the checkout')
const reference = readFileSync(process.env.CUES || 'G:/Atelier/runs/realtime-films/player/1798480380844/audio.json')
const definitions = JSON.parse(reference).films
const hash = bytes => createHash('sha256').update(bytes).digest('hex')

const worklet = `
class Stereo extends AudioWorkletProcessor {
  constructor() {
    super()
    this.block = new Float32Array(8192 * 2)
    this.used = 0
    this.mono = 0
  }
  process(inputs, outputs) {
    const channels = inputs[0]
    const [left, right] = outputs[0]
    if (!this.used) this.start = currentFrame
    if (this.next !== undefined && this.next !== currentFrame)
      this.port.postMessage({gap: {expected: this.next, actual: currentFrame}})
    this.next = currentFrame + left.length
    if (channels.length === 2) {
      left.set(channels[0])
      right.set(channels[1])
    } else if (channels.length) this.mono++
    for (let i = 0; i < left.length; i++) {
      this.block[this.used++] = left[i]
      this.block[this.used++] = right[i]
    }
    if (this.used === this.block.length) {
      this.port.postMessage({start: this.start, end: this.next, block: this.block, mono: this.mono},
        [this.block.buffer])
      this.block = new Float32Array(8192 * 2)
      this.used = 0
    }
    return true
  }
}
registerProcessor('stereo', Stereo)
`

async function install(code) {
  const meter = window.soundProbe = {blocks: [], rows: [], wraps: 0, sources: 0, gaps: []}
  const resume = AudioContext.prototype.resume
  const connect = AudioNode.prototype.connect
  AudioContext.prototype.resume = async function() {
    await resume.call(this)
    if (meter.node) return
    meter.context = this
    const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}))
    await this.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const node = meter.node = new AudioWorkletNode(this, 'stereo', {
      channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2]
    })
    connect.call(node, this.destination)
    node.port.onmessage = ({data}) => {
      if (data.gap) {
        meter.gaps.push({quantum: data.gap})
        return
      }
      meter.base ??= data.start
      const expected = meter.base + 8192 * meter.blocks.length
      if (data.start !== expected || data.end !== expected + 8192)
        meter.gaps.push({block: meter.blocks.length, expected, actual: data.start, end: data.end})
      meter.mono = data.mono
      meter.blocks.push(data.block)
    }
    node.onprocessorerror = () => meter.gaps.push({processorError: true})
  }
  AudioNode.prototype.connect = function(target, ...rest) {
    if (target !== meter.context?.destination) return connect.call(this, target, ...rest)
    if (this instanceof AudioBufferSourceNode) {
      meter.sources++
      meter.channels = this.buffer.numberOfChannels
    }
    connect.call(this, meter.node, ...rest)
    return target
  }

  // Bracket the completed submission with the next animation opportunity.
  // Output timestamps map graph samples to the same performance clock.
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = callback => raf(stamp => {
    const previous = meter.rows.at(-1)
    if (previous && !previous.next && previous.stamp !== stamp) {
      previous.next = performance.now()
      previous.uncertainty += (previous.next - previous.wall) / 1000
    }
    const prior = window.atelierPlayer?.state
    callback(stamp)
    const state = window.atelierPlayer?.state
    if (!state?.playing || !state.sound || prior?.frame === state.frame) return
    const wall = performance.now()
    const audio = meter.context.getOutputTimestamp()
    if (!audio.performanceTime) meter.gaps.push({missingTimestamp: wall})
    const frameLabel = Number(document.querySelector('[data-control=frame]').value)
    if (frameLabel !== state.frame) meter.gaps.push({frameLabel, frame: state.frame})
    const clock = (audio.contextTime + (wall - audio.performanceTime) / 1000) * 48000
    if (state.frame < prior.frame) meter.wraps++
    if (meter.wraps >= 1 && meter.wraps <= 3) {
      if (previous && (audio.contextTime < previous.audioTime || audio.performanceTime < previous.audioWall))
        meter.gaps.push({clockRegression: state.frame})
      const mappingDelta = previous ? (clock - previous.clock) / 48000 - (wall - previous.wall) / 1000 : 0
      meter.rows.push({frame: state.frame, frameLabel, wall, stamp, clock, uncertainty: 128 / 48000,
        audioTime: audio.contextTime, audioWall: audio.performanceTime, mappingDelta})
    }
  })
}

async function verify(browser, film, edit) {
  const reference = definitions.find(entry => entry.film === film)
  assert.ok(reference?.cues.length)
  const pcm = readFileSync('realtime/audio/' + film + '.f32')
  assert.equal(hash(pcm), reference.sha256)
  const page = await browser.newPage({reducedMotion: 'reduce', viewport: {width: 1200, height: 800}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(message.text())) errors.push(message.text())
  })
  const route = new URL(film + '/', site).href
  try {
    await page.addInitScript(install, worklet)
    const response = page.waitForResponse(new URL('realtime/audio/' + film + '.f32', site).href)
    await page.goto(route)
    await page.waitForFunction(() => window.atelierPlayer?.state.ready, null, {timeout: 90000})
    await page.click('[data-action=sound]')
    await page.waitForFunction(() => atelierPlayer.state.sound && soundProbe.blocks.length > 0)
    const served = await response
    assert.ok(served.ok())
    assert.ok(pcm.equals(await served.body()), 'Delivered PCM differs')
    const warmupStart = process.env.PROBE_SHORT_WARMUP === '1' ? edit.frames - 20 : 0
    if (warmupStart) await page.evaluate(index => atelierPlayer.seek(index), warmupStart)
    const started = new Date().toISOString()
    await page.click('[data-action=play]')
    await page.waitForFunction(() => soundProbe.wraps >= 3 && soundProbe.rows.at(-1)?.next &&
      soundProbe.base + soundProbe.blocks.length * 8192 > soundProbe.rows.at(-1).clock + 12000,
      null, {timeout: 150000, polling: 200})
    const transport = await page.evaluate(() => {
      atelierPlayer.pause()
      const {blocks, rows, gaps, mono, base, channels, sources, context} = soundProbe
      return {count: blocks.length, rows, gaps, mono, base, channels, sources,
        sampleRate: context.sampleRate, latency: [context.baseLatency, context.outputLatency]}
    })
    const ended = new Date().toISOString()
    const parts = []
    for (let i = 0; i < transport.count; i += 32) {
      const encoded = await page.evaluate(start => soundProbe.blocks.slice(start, start + 32).map(block => {
        const data = new Uint8Array(block.buffer)
        let text = ''
        for (let j = 0; j < data.length; j += 8192)
          text += String.fromCharCode(...data.subarray(j, j + 8192))
        return btoa(text)
      }), i)
      parts.push(...encoded.map(data => Buffer.from(data, 'base64')))
    }
    const graph = Buffer.concat(parts)
    const {rows, base, ...capture} = transport
    for (const row of rows) row.clock -= base
    const result = analyze(edit, pcm, graph, rows, reference.cues)
    const mutations = controls(edit, pcm, graph, rows, reference.cues, result)
    const passed = result.passed && !errors.length && capture.channels === 2 && capture.sampleRate === 48000 &&
      capture.sources === 1 && !capture.gaps.length && capture.mono === 0 && Object.values(mutations).every(Boolean)
    return {...result, passed, film, route, started, ended, revision, errors, mutations, base, warmupStart,
      sha256: hash(pcm), sampleRate: capture.sampleRate, channels: capture.channels, samplesPerChannel: edit.samples,
      transport: capture, graphSha256: hash(graph)}
  } finally {
    await page.close()
  }
}

async function main() {
  const {films} = await import('../realtime/clock.mjs')
  const selected = process.argv.slice(2)
  assert.ok(selected.length && selected.every(slug => Object.hasOwn(films, slug)), 'Provide film slugs')
  mkdirSync(output, {recursive: true})
  const file = join(output, 'audio.json')
  const browser = await chromium.launch({channel: 'chrome'})
  const report = {site: site.href, revision, version: browser.version(), cueTable: hash(reference),
    method: 'Stereo AudioWorklet, exact local matches, submission to next rAF estimate, 128 samples plus 10 ms cue uncertainty',
    films: []}
  try {
    for (const film of selected) {
      try {
        const result = await verify(browser, film, films[film])
        report.films.push(result)
        console.log(film, JSON.stringify({passed: result.passed, cadence: result.cadence,
          frames: result.coverage.actual, skipped: result.coverage.missing.length,
          pcm: result.pcmIdentical, quiet: result.quietTail, wraps: result.wraps,
          gaps: result.transport.gaps.slice(0, 2), failedCues: result.cues.filter(c => !c.passed).length,
          mutations: result.mutations}))
        if (!result.passed) process.exitCode = 1
      } catch (error) {
        report.films.push({film, passed: false, error: error.message})
        console.error(film, error.message.slice(0, 240))
        process.exitCode = 1
      }
      writeFileSync(file, JSON.stringify(report))
    }
    console.log(file)
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
