// P02a. Read normalized JSON on stdin with node tests/presentation-slots.mjs.
// Slots are an independent display schedule, never inferred from submissions.
// Each slot needs an OS observation, including explicit missed:true records.
// pictureId must describe the observed moving region, independent of UI IDs.
// This counter alone cannot certify the trace adapter or physical display.
import {pathToFileURL} from 'node:url'

function requireEvidence(ok, message) {
  if (!ok) throw new Error(message)
}

function id(value, name) {
  requireEvidence(typeof value === 'string' && value.trim() === value && value.length > 0,
    'Missing or invalid ' + name)
  return value
}

function time(value, name) {
  requireEvidence(Number.isFinite(value) && value >= 0, 'Invalid ' + name)
  return value
}

function refresh(value) {
  requireEvidence(Number.isSafeInteger(value) && value >= 0, 'Invalid refreshId')
  return value
}

function index(rows, key, surfaceId) {
  requireEvidence(Array.isArray(rows), 'Missing records for ' + key)
  const result = new Map()
  for (const row of rows) {
    requireEvidence(row?.surfaceId === surfaceId, 'Missing or ambiguous surface')
    const value = key === 'refreshId' ? refresh(row[key]) : id(row[key], key)
    requireEvidence(!result.has(value), 'Ambiguous ' + key)
    result.set(value, row)
  }
  return result
}

function tails(values) {
  const sorted = [...values].sort((a,b) => a-b)
  const percentile = p => sorted[Math.ceil(p*sorted.length)-1] ?? null
  return {p95Ms:percentile(.95), p99Ms:percentile(.99), worstMs:sorted.at(-1) ?? null}
}

// Evaluate every overlapping window, including those between whole seconds.
function worstWindow(slots, misses, length) {
  if (slots.length < length) return null
  let worst = null, count = 0
  for (let i=0; i<slots.length; i++) {
    count += misses[i]
    if (i >= length) count -= misses[i-length]
    if (i+1 >= length && (!worst || count > worst.misses))
      worst = {start:slots[i+1-length].refreshId, misses:count, fraction:count/length}
  }
  return worst
}

export function countPresentationSlots({surfaceId, slots, presents, composites, scenes, gpu=[]}) {
  id(surfaceId, 'surfaceId')
  requireEvidence(Array.isArray(slots) && slots.length >= 2, 'Missing display schedule')
  const display = index(presents, 'refreshId', surfaceId)
  const compositor = index(composites, 'compositorId', surfaceId)
  const updates = index(scenes, 'sceneId', surfaceId)
  requireEvidence(display.size === slots.length, 'Incomplete or extra display observations')
  for (const row of composites)
    requireEvidence(updates.has(id(row.sceneId,'sceneId')), 'Unknown sceneId')

  const seen = new Set(), misses = [], intervals = [], cuts = new Map()
  let lastPresent, lastUpdate, lastPicture, lastCredit, worstFrame = null
  let moving = 0, distinct = 0, missed = 0, streak = 0, longest = 0
  for (const [i,slot] of slots.entries()) {
    const key = refresh(slot.refreshId)
    const deadline = time(slot.deadlineMs,'deadline')
    const cut = id(slot.cut,'cut')
    const loop = refresh(slot.loop)
    if (i) {
      const prior = slots[i-1]
      requireEvidence(key === prior.refreshId+1 && deadline > prior.deadlineMs,
        'Non-contiguous refresh schedule')
      requireEvidence(loop === prior.loop || loop === prior.loop+1, 'Ambiguous loop boundary')
    }
    const still = slot.stillPictureId === undefined ? null : id(slot.stillPictureId,'stillPictureId')
    const p = display.get(key)
    requireEvidence(p?.foreground === true, 'Missing or background display observation')
    if (!cuts.has(cut)) cuts.set(cut, {slots:0, misses:0, intervals:[]})
    const bucket = cuts.get(cut)
    bucket.slots++
    if (!still) moving++
    let credit = false
    if (p.missed === true) {
      requireEvidence(p.compositorId === undefined && p.timeMs === undefined, 'Conflicting missed slot')
    } else {
      const stamp = time(p.timeMs,'presentation time')
      requireEvidence(lastPresent === undefined || stamp > lastPresent, 'Non-monotonic presentation time')
      lastPresent = stamp
      const composite = compositor.get(id(p.compositorId,'compositorId'))
      requireEvidence(composite, 'Unknown compositorId')
      const scene = updates.get(composite.sceneId)
      const picture = id(p.pictureId,'pictureId')
      const source = time(scene.timeMs,'scene time')
      const epoch = refresh(scene.loop)
      const target = refresh(scene.targetRefreshId)
      requireEvidence(typeof p.correct === 'boolean', 'Missing content verification')
      const advancing = !lastUpdate || epoch > lastUpdate.loop ||
        (epoch === lastUpdate.loop && source > lastUpdate.timeMs)
      const fresh = !seen.has(scene.sceneId) && advancing && picture !== lastPicture
      credit = stamp <= deadline && target === key && epoch === loop && p.correct &&
        (still ? picture === still : fresh)
      seen.add(scene.sceneId)
      lastPicture = picture
      if (advancing) lastUpdate = scene
      if (credit) {
        if (!still) distinct++
        if (lastCredit !== undefined) {
          const interval = stamp-lastCredit
          intervals.push(interval)
          bucket.intervals.push(interval)
          if (!worstFrame || interval > worstFrame.intervalMs)
            worstFrame = {refreshId:key, cut, intervalMs:interval}
        }
        lastCredit = stamp
      }
    }
    misses.push(+!credit)
    if (!credit) { missed++; bucket.misses++; streak++ } else streak = 0
    longest = Math.max(longest, streak)
  }

  const hz = 1000*(slots.length-1)/(slots.at(-1).deadlineMs-slots[0].deadlineMs)
  const rate = moving ? distinct*hz/moving : null
  const timing = tails(intervals)
  const worstTenSeconds = worstWindow(slots, misses, 600)
  const perCut = Object.fromEntries([...cuts].map(([cut,b]) =>
    [cut, {slots:b.slots, misses:b.misses, ...tails(b.intervals)}]))
  // Disjoint samples cannot contribute a GPU duration or change the OS count.
  const durations = []
  for (const sample of gpu) {
    requireEvidence(updates.has(id(sample.sceneId,'sceneId')), 'Unknown GPU sceneId')
    requireEvidence(typeof sample.disjoint === 'boolean', 'Unknown GPU disjoint state')
    if (!sample.disjoint) durations.push(time(sample.ms,'GPU duration'))
  }
  const passes60Hz = Math.abs(hz-60) < .1 && worstTenSeconds !== null &&
    (rate === null || rate >= 59) && timing.p95Ms !== null && timing.p95Ms <= 17.5 &&
    timing.p99Ms <= 33.5 && missed/slots.length <= .01 && worstTenSeconds.fraction <= .01 && longest < 2
  return {slots:slots.length, hz, moving, distinct, updatesPerSecond:rate, missed, longest,
    ...timing, worstFrame, worstSecond:worstWindow(slots,misses,60), worstTenSeconds, perCut,
    gpu:{valid:durations.length, disjoint:gpu.length-durations.length, ...tails(durations)}, passes60Hz}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let input = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) input += chunk
  const report = countPresentationSlots(JSON.parse(input))
  console.log(JSON.stringify(report,null,2))
  if (!report.passes60Hz) process.exitCode = 1
}
