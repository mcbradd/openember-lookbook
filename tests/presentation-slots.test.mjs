import test from 'node:test'
import assert from 'node:assert/strict'
import {countPresentationSlots as count} from './presentation-slots.mjs'

function trace(rate=60, seconds=10, hz=60) {
  const surfaceId = 'canvas', slots=[], presents=[], composites=[], scenes=[]
  let previous = -1
  for (let i=0;i<seconds*hz;i++) {
    const refreshId = i+37, deadlineMs = 500+(i+1)*1000/hz
    const frame = Math.floor(i*rate/hz)
    const sceneId = 's'+frame, compositorId = 'c'+i
    slots.push({refreshId,deadlineMs,cut:i<hz*5?'A':'B',loop:0})
    presents.push({refreshId,surfaceId,compositorId,foreground:true,timeMs:deadlineMs-.5,
      correct:true,pictureId:'pixel'+frame})
    composites.push({surfaceId,compositorId,sceneId})
    if (frame !== previous)
      scenes.push({surfaceId,sceneId,targetRefreshId:refreshId,timeMs:1000*frame/rate,loop:0})
    previous = frame
  }
  return {surfaceId,slots,presents,composites,scenes}
}

function skip(t,i) {
  const {refreshId,surfaceId,foreground}=t.presents[i]
  t.presents[i]={refreshId,surfaceId,foreground,missed:true}
}

for (const rate of [60,30,16,24]) test(rate+' distinct updates per second on a 60 Hz display',()=>{
  const t=trace(rate)
  t.composites.reverse()
  t.scenes.reverse()
  const r=count(t)
  assert.equal(r.distinct,rate*10)
  assert.equal(r.missed,(60-rate)*10)
  assert.equal(r.passes60Hz,rate===60)
  assert(Math.abs(r.updatesPerSecond-rate)<1e-8)
})

test('a 30 Hz display or a short sample cannot pass as 60 Hz',()=>{
  assert.equal(count(trace(30,20,30)).passes60Hz,false)
  assert.equal(count(trace(60,9)).passes60Hz,false)
})

test('one miss, consecutive misses and a window crossing two ten-second blocks',()=>{
  const t=trace(60,20)
  skip(t,599)
  const one=count(t)
  assert.equal(one.missed,1)
  assert.equal(one.passes60Hz,true)
  assert.equal(one.worstFrame.refreshId,t.slots[600].refreshId)
  assert.equal(one.perCut.B.misses,1)
  skip(t,600)
  assert.equal(count(t).longest,2)
  assert.equal(count(t).passes60Hz,false)
  const spread=trace(60,20)
  for(let i=570;i<=630;i+=10)skip(spread,i)
  const r=count(spread)
  assert.equal(r.longest,1)
  assert.equal(r.worstTenSeconds.misses,7)
  assert.equal(r.worstSecond.misses,6)
  assert.equal(r.passes60Hz,false)
})

test('duplicate IDs, frozen time, repeated regions, incorrect pictures and late frames earn no credit',()=>{
  const t=trace()
  t.composites[11].sceneId=t.composites[10].sceneId
  t.presents[20].compositorId=t.presents[19].compositorId
  t.presents[30].pictureId=t.presents[29].pictureId
  t.scenes[40].timeMs=t.scenes[39].timeMs
  t.presents[50].correct=false
  t.presents[60].timeMs+=1
  t.scenes[70].targetRefreshId--
  const r=count(t)
  assert.equal(r.missed,7)
  assert.equal(r.distinct,593)
  assert.equal(r.passes60Hz,false)
})

test('declared loop wraps and phase variation maintain distinct presentations',()=>{
  const t=trace()
  for(let i=0;i<t.slots.length;i++){
    t.slots[i].loop=t.scenes[i].loop=Math.floor(i/90)
    t.scenes[i].timeMs=(i%90)*1000/60
    t.presents[i].timeMs+=.3*Math.sin(i)
  }
  const r=count(t)
  assert.equal(r.missed,0)
  assert.equal(r.passes60Hz,true)
  assert(r.perCut.B.p95Ms>16.67)
  t.scenes[90].loop=0
  assert.equal(count(t).missed,1)
})

test('declared stills require the approved picture and fresh cadence',()=>{
  const t=trace()
  for(let i=120;i<180;i++){
    t.slots[i].stillPictureId='black'
    t.presents[i].pictureId='black'
  }
  const r=count(t)
  assert.equal(r.distinct,540)
  assert.equal(r.moving,540)
  assert.equal(r.passes60Hz,true)
  t.presents[121].pictureId='wrong'
  skip(t,122)
  assert.equal(count(t).missed,2)
})

test('disjoint GPU timings are excluded without changing display evidence',()=>{
  const t=trace()
  t.gpu=[{sceneId:'s1',ms:8,disjoint:false},{sceneId:'s2',ms:999,disjoint:true}]
  const r=count(t)
  assert.equal(r.gpu.disjoint,1)
  assert.equal(r.gpu.worstMs,8)
  assert.equal(r.distinct,600)
})

for(const [name,mutate] of Object.entries({
  'missing OS row':t=>t.presents.pop(),
  'missing scene ID':t=>delete t.composites[1].sceneId,
  'unbound scene':t=>t.scenes.pop(),
  'unbound compositor':t=>t.composites.pop(),
  'duplicate scene':t=>t.scenes.push({...t.scenes[1]}),
  'duplicate compositor':t=>t.composites.push({...t.composites[0]}),
  'ambiguous present':t=>t.presents.push({...t.presents[0]}),
  'missing content ID':t=>delete t.presents[1].pictureId,
  'ambiguous surface':t=>t.scenes[10].surfaceId='overlay',
  'background':t=>t.presents[8].foreground=false,
  'non-monotonic time':t=>t.presents[2].timeMs=t.presents[1].timeMs,
  'missing schedule slot':t=>t.slots[6].refreshId++,
  'conflicting miss':t=>t.presents[3].missed=true,
})) test('reject '+name,()=>{
  const t=trace()
  mutate(t)
  assert.throws(()=>count(t))
})
