'use strict'
// CPU-only diagnostic for saved film-sound.cjs reports. No playback, no
// recalibration, and no replacement for the original release verdict.
// node tests/cue-audit.cjs path/to/audio-first.json path/to/audio-repeat.json
// node tests/cue-audit.cjs --self-test
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {createHash} = require('node:crypto')

const rate = 48000
const quantum = 128/rate
const allowance = .010
const floor = quantum + allowance
const ms = seconds => seconds == null ? null : Number((seconds*1000).toFixed(6))
const close = (a,b,label) => assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8,label)
const digest = bytes => createHash('sha256').update(bytes).digest('hex')

// Reproduce the legacy strict gate at full precision. Rounding is for output
// only. The max over the interval may be a later frame, not the onset.
function auditCue(cue, observations, edit) {
  const {id,sourceOnset,interval,measurements}=cue
  assert.ok(Number.isFinite(sourceOnset)&&sourceOnset>=0&&Number.isFinite(interval)&&interval>0)
  const step=rate/edit.fps
  const start=Math.round(sourceOnset*rate)
  const end=Math.min(edit.samples,Math.round((sourceOnset+interval)*rate))
  assert.ok(start<end && measurements.length===2,'invalid cue or cycle count')
  const limit=Math.min(1/edit.fps,.05*interval)
  const cycles=measurements.map((m,cycle)=>{
    if (!m) return null
    assert.equal(m.cycle,cycle)
    const active=observations.filter(row=>row.cycle===cycle && row.frame*step<end && (row.frame+1)*step>start)
    const matched=active.filter(row=>row.position!=null)
    assert.equal(active.length,m.frames)
    assert.equal(matched.length,m.matched)
    assert.equal(active[0]?.frame,Math.floor(start/step),'missing onset frame')
    const picture=active[0].clock+start%step
    const error=(m.audio-picture)/rate
    close(m.picture,picture,'picture estimate')
    close(m.error,error,'onset residual')
    close(m.uncertainty,active[0].uncertainty+allowance,'onset uncertainty')
    const points=[{frame:active[0].frame,kind:'onset',error,uncertainty:m.uncertainty}]
    for (const row of matched) {
      assert.ok(Number.isFinite(row.next)&&row.next>=row.wall,'incomplete presentation bracket')
      close(row.uncertainty,quantum+(row.next-row.wall)/1000,'unexpected uncertainty model')
      points.push({frame:row.frame,kind:'picture',error:(row.position-row.clock)/rate,
        uncertainty:row.uncertainty+allowance})
    }
    const bound = point => Math.abs(point.error)+point.uncertainty
    const worst=points.reduce((a,b)=>bound(a)>=bound(b)?a:b)
    close(m.bound,bound(worst),'interval bound')
    const peak=Math.max(...points.map(point=>Math.abs(point.error)))
    const zeroError=Math.max(...points.map(point=>point.uncertainty))
    return {cycle,frames:m.frames,matched:m.matched,onsetOffsetMs:ms(error),
      onsetRangeMs:[ms(error-m.uncertainty),ms(error+m.uncertainty)],
      maxAbsOffsetMs:ms(peak),zeroErrorBoundMs:ms(zeroError),
      minimumBoundAtMeasuredOffsetsMs:ms(peak+floor),boundMs:ms(m.bound),
      worst:{frame:worst.frame,kind:worst.kind,signedOffsetMs:ms(worst.error),
        nextCallbackMs:ms(worst.uncertainty-floor)},
      offsetAloneAtOrAboveLimit:peak>=limit}
  })
  const complete=cycles.every(Boolean)
  const maximum=complete?Math.max(...measurements.map(m=>m.bound)):null
  if (complete) close(cue.maxOffset,maximum,'reported maximum')
  else assert.equal(cue.maxOffset,null)
  assert.equal(cue.passed,complete&&maximum<limit,'reported cue gate disagrees with evidence')
  return {id,sourceOnset,intervalMs:ms(interval),strictLimitMs:ms(limit),
    impossibleEvenAtZeroError:floor>=limit,
    remainingBudgetAfterFixedUncertaintyMs:ms(limit-floor),
    reportedPassed:cue.passed,reportedBoundMs:ms(maximum),cycles}
}

function audit(report,films) {
  assert.match(report.method,/128 samples plus 10 ms cue uncertainty/)
  assert.ok(report.films.length>0)
  return {diagnosticOnly:true,site:report.site,revision:report.revision,cueTable:report.cueTable,
    sign:'Positive = graph audio later than estimated picture. Physical presentation latency is unknown.',
    fixedFloorMs:ms(floor),quantumMs:ms(quantum),cueAllowanceMs:ms(allowance),
    minimumIntervalExclusiveMs:ms(floor/.05),
    films:report.films.map(f=>{
      if (f.error) return {film:f.film,error:f.error,reportedPassed:f.passed}
      const edit=films[f.film]
      assert.ok(edit && f.cues.length>0,'unknown film or missing cue table')
      assert.equal(f.sampleRate,rate)
      assert.equal(f.samplesPerChannel,edit.samples)
      assert.equal(f.revision,report.revision)
      const cues=f.cues.map(c=>auditCue(c,f.observations,edit))
      return {film:f.film,reportedPassed:f.passed,pcmIdentical:f.pcmIdentical,
        gaps:f.transport.gaps.length,missingFrames:f.coverage.missing.length,
        wraps:f.wraps,mutations:f.mutations,quietTail:f.quietTail,errors:f.errors,
        total:cues.length,failed:cues.filter(c=>!c.reportedPassed).length,
        impossible:cues.filter(c=>c.impossibleEvenAtZeroError).length,cues}
    })}
}

function selfTest() {
  const edit={fps:16,samples:720000}
  const rows=[],measurements=[]
  for (const cycle of [0,1]) {
    for (const frame of [0,1]) {
      const clock=cycle*720000+frame*3000
      rows.push({cycle,frame,clock,wall:0,next:0,uncertainty:quantum,position:clock+frame*96})
    }
    measurements.push({cycle,audio:cycle*720000,picture:cycle*720000,error:0,
      uncertainty:floor,frames:2,matched:2,bound:floor+.002})
  }
  const cue={id:'edge',sourceOnset:0,interval:.125,measurements,maxOffset:floor+.002,passed:false}
  const result=auditCue(cue,rows,edit)
  assert.ok(result.impossibleEvenAtZeroError)
  assert.equal(result.cycles[1].worst.frame,1)
  assert.equal(result.cycles[1].maxAbsOffsetMs,2)
  assert.throws(()=>auditCue({...cue,passed:true},rows,edit),/gate disagrees/)
  assert.throws(()=>auditCue({...cue,maxOffset:0},rows,edit),/reported maximum/)
  assert.equal(auditCue({...cue,measurements:[null,measurements[1]],maxOffset:null},rows,edit).cycles[0],null)
  console.log('Cue diagnostics checked short intervals, later-frame offsets, missing evidence and false verdicts')
}

async function main(paths) {
  if (paths.length===1&&paths[0]==='--self-test') return selfTest()
  assert.ok(paths.length,'Provide one or more existing film-sound audio.json reports')
  const {films}=await import('../realtime/clock.mjs')
  const reports=paths.map(path=>{
    const data=readFileSync(path)
    return {evidenceSha256:digest(data),...audit(JSON.parse(data),films)}
  })
  console.log(JSON.stringify(reports,null,2))
  // Batch tooling must not turn a failed or incomplete recorded run green.
  if (reports.some(r=>r.films.some(f=>!f.reportedPassed||f.failed))) process.exitCode=1
}
module.exports={audit,auditCue}
if (require.main===module) main(process.argv.slice(2)).catch(error=>{console.error(error);process.exitCode=2})
