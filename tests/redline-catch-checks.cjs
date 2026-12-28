// Shared motion and image checks for the WebGL and CPU close passes.
const assert=require('node:assert/strict')
const {meanSlip}=require('./redline-slip.cjs')
const frames=Array.from({length:61},(_,i)=>276+i).filter(f=>f%12!==7)
const earlyFrames=Array.from({length:69},(_,i)=>96+i).filter(f=>(f<=124||f>=144)&&f%12!==7)

// Independent 240 Hz central difference of the world hub projected along
// its steered wheel. Unwrapped phase includes this wheel's own signed slip.
function rollingError({frame,steer,yaw,before,after},j){
  const x=j===0?.982:-.982
  const hub=q=>[q.car[0]+x*Math.cos(q.yaw)+1.64*Math.sin(q.yaw),
    q.car[2]-x*Math.sin(q.yaw)+1.64*Math.cos(q.yaw)]
  const [p,r]=hub(before),[q,s]=hub(after),angle=yaw+steer[j]
  const along=120*((q-p)*Math.sin(angle)+(s-r)*Math.cos(angle))
  const phase=120*.348*(after.spin[j]-before.spin[j])
  const discrepancy=Math.abs(along+meanSlip(frame/24,j,240)-phase)
  assert(discrepancy<.005,'Paired front rolling '+j+' at '+frame)
  return discrepancy
}

// Engineering envelopes for the two early steering excursions in this
// fitted maneuver. They do not identify a unique rack angle from the film.
function validateEarly(rows){
  assert.deepEqual(rows.map(r=>r.frame),earlyFrames)
  const at=f=>rows.find(r=>r.frame===f)
  let peak=0
  for(const j of [0,1]){
    for(const [start,lock,end] of [[96,108,122],[144,156,164]]){
      const a=at(lock).steer[j]
      assert(a>(j===0?.38:.30)&&a-at(start).steer[j]>.15&&a-at(end).steer[j]>.08,
        'Lost early steering excursion '+j+' at '+lock)
    }
    assert(at(160).steer[j]>0&&at(164).steer[j]<0,'Lost early reversal '+j)
    for(const r of rows){
      assert(Math.abs(r.steer[j])<.45,'Early steering lock '+j+' at '+r.frame)
      const a=r.before.spin[j],b=r.spin[j],c=r.after.spin[j]
      assert(a<b&&b<c,'Stuck or reversed front phase '+j+' at '+r.frame)
      assert(Math.abs(a-2*b+c)*240**2<180,'Front phase discontinuity '+j+' at '+r.frame)
      peak=Math.max(peak,rollingError(r,j))
    }
  }
  return peak
}

function checkEarly(rows){
  const peak=validateEarly(rows)
  for(const j of [0,1])for(const [start,end] of [[108,122],[150,160]]){
    const held=rows.find(r=>r.frame===start)
    const fault=change=>{
      const copy=structuredClone(rows)
      for(const r of copy)if(r.frame>=start&&r.frame<=end)change(r)
      return copy
    }
    assert.throws(()=>validateEarly(fault(r=>{r.steer[j]=held.steer[j]})),
      /Lost early steering excursion|Paired front rolling/)
    assert.throws(()=>validateEarly(fault(r=>{
      r.before.spin[j]=r.spin[j]=r.after.spin[j]=held.spin[j]
    })),/Stuck or reversed front phase/)
    // A front wheel rolling 20% too fast still passes monotonicity.
    assert.throws(()=>validateEarly(fault(r=>{
      const delta=(r.after.spin[j]-r.before.spin[j])*.1
      r.before.spin[j]-=delta
      r.after.spin[j]+=delta
    })),/Paired front rolling/)
  }
  return peak
}

function validateMotion(rows,assisted=false){
  assert.deepEqual(rows.map(r=>r.frame),frames)
  const peak={phaseRate:[0,0,0,0],steerRate:[0,0],speed:0,yawRate:0}
  let previous
  for(const [i,r] of rows.entries()){
    const f=r.frame
    assert.equal(r.spin.length,4)
    assert.equal(r.steer.length,2)
    assert([...r.spin,...r.steer,...r.car,r.yaw].every(Number.isFinite),'Invalid motion '+f)
    for(const [j,angle] of r.steer.entries()){
      // The image changes dominant tire while both road wheels still point
      // toward -X. Only constrain the sign outside the transition interval.
      assert(Math.abs(angle)<.45,'Steering lock '+j+' at '+f)
      if(assisted&&f<=290)assert(angle>0,'Missing approach steering '+j+' at '+f)
      if(assisted?(f>=300&&f<=327):f<=326)assert(angle<0,'Missing negative steering '+j+' at '+f)
      if(f>=328)assert(angle>0,'Missing positive steering '+j+' at '+f)
    }
    if(!i)continue
    const p=rows[i-1],dt=(f-p.frame)/24
    const rate=r.spin.map((a,j)=>(a-p.spin[j])/dt)
    const velocity=r.car.map((a,j)=>(a-p.car[j])/dt)
    const speed=Math.hypot(...velocity),yawRate=(r.yaw-p.yaw)/dt
    assert(speed>0&&speed<6&&Math.abs(yawRate)<2.9,'Chassis discontinuity at '+f)
    peak.speed=Math.max(speed,peak.speed)
    peak.yawRate=Math.max(Math.abs(yawRate),peak.yawRate)
    for(const [j,w] of rate.entries()){
      // Unwrapped radians. All wheels roll forward on this interval.
      // A mean or a nonnegative lower bound would admit one stuck tire.
      assert(w>0&&w<60,'Invalid phase rate for '+(14+j)+' at '+f)
      peak.phaseRate[j]=Math.max(peak.phaseRate[j],w)
    }
    for(const [j,a] of r.steer.entries()){
      const slew=Math.abs(a-p.steer[j])/dt
      assert(slew<2,'Steering discontinuity '+j+' at '+f)
      peak.steerRate[j]=Math.max(peak.steerRate[j],slew)
    }
    if(previous){
      // Secants are centered on the interval. Account for skipped frames.
      const step=(dt+previous.dt)/2
      assert(Math.hypot(...velocity.map((v,j)=>v-previous.velocity[j]))/step<(assisted?14.85:9.4),
        'Acceleration discontinuity at '+f)
      assert(Math.abs(yawRate-previous.yawRate)/step<4.8,'Yaw discontinuity at '+f)
      for(const [j,w] of rate.entries())
        assert(Math.abs(w-previous.rate[j])/step<180,'Phase discontinuity for '+(14+j)+' at '+f)
    }
    previous={velocity,yawRate,rate,dt}
  }
  if(assisted)for(const j of [0,1]){
    const angles=rows.filter(r=>r.frame>=284&&r.frame<=287).map(r=>r.steer[j])
    // One degree is a minimum engineering movement check on these four
    // steering uploads. The camera cannot uniquely recover the true angles.
    assert(Math.max(...angles)-Math.min(...angles)>Math.PI/180,'Near-frozen steering in 284-287')
  }
  if(assisted){
    peak.rollError=0
    for(const row of rows)for(const j of [0,1])
      peak.rollError=Math.max(peak.rollError,rollingError(row,j))
    for(const j of [0,1]){
      const peakLock=Math.min(...rows.filter(r=>r.frame>=300&&r.frame<=321).map(r=>r.steer[j]))
      const recovered=rows.find(r=>r.frame===326).steer[j]
      assert(peakLock<-.08 && recovered>peakLock+.04,'Late steering did not recover')
    }
  }
  return peak
}

function validateCatch(catchRows){
  assert.deepEqual(catchRows.map(r=>r.frame),[323,324,325,326])
  for(const {frame,rubber,full} of catchRows){
    for(const pair of [rubber,full]){
      const [left,right]=pair
      assert(left.count>0&&right.count>0&&left.x<right.x,'Wheel visibility at '+frame)
      assert(frame<=324?left.count>right.count:right.count>left.count,
        'Wrong screen dominance at '+frame)
    }
  }
}

function challenge(rows,catchRows,assisted=false){
  const rejected=[]
  function reject(name,change,reason){
    const copy=structuredClone(rows)
    change(copy)
    assert.throws(()=>validateMotion(copy,assisted),reason,name)
    rejected.push(name)
  }
  for(let j=0;j<4;j++){
    reject('freeze '+(14+j)+' from 288',copy=>{
      const phase=copy.find(r=>r.frame===288).spin[j]
      for(const r of copy)if(r.frame>288)r.spin[j]=phase
    },/Invalid phase rate/)
  }
  reject('zero steering through 336',copy=>{
    for(const r of copy)if(r.frame>=288)r.steer=[0,0]
  },assisted?/Missing approach steering/:/Missing negative steering/)
  reject('chassis jump',copy=>{copy.find(r=>r.frame===300).car[0]+=1},/Chassis discontinuity/)
  for(const key of ['full','rubber']){
    const copy=structuredClone(catchRows)
    copy.at(-1)[key][0].count=copy.at(-1)[key][1].count+1
    assert.throws(()=>validateCatch(copy),/Wrong screen dominance at 326/)
    rejected.push('lost '+key+' persistence')
  }
  if(assisted){
    reject('invert approach steer',copy=>{for(const r of copy)if(r.frame<=290)r.steer=r.steer.map(x=>-x)},/Missing approach steering/)
    for(const j of [0,1]){
      reject('freeze only 284-287 steering '+j,copy=>{
        const fixed=copy.find(r=>r.frame===284).steer[j]
        for(const r of copy)if(r.frame>=284&&r.frame<=287)r.steer[j]=fixed
      },/Near-frozen steering/)
      reject('tiny 284-287 steering movement '+j,copy=>{
        for(const r of copy)if(r.frame>=284&&r.frame<=287)r.steer[j]=.225+(r.frame-285)*.0002
      },/Near-frozen steering/)
    }
    reject('wrong phase only 284-287',copy=>{
      for(const r of copy)if(r.frame>=284&&r.frame<=287)r.steer=[-.04,-.04]
    },/Missing approach steering/)
    for(const [name,remap] of [
      ['284-287 time reversed',f=>f>=284&&f<=287?571-f:f],
      ['284-287 one frame ahead',f=>f>=284&&f<=287?f+1:f],
      ['276-285 held at 285',f=>f<=285?285:f],
      ['300-318 held at 322',f=>f>=300&&f<=318?322:f]
    ])reject(name,copy=>{
      for(const r of copy)r.steer=rows.find(v=>v.frame===remap(r.frame)).steer.slice()
    },/Paired front rolling/)
    reject('wrong late lock',copy=>{copy.find(r=>r.frame===324).steer=[.12,.12]},/Missing negative steering/)
    reject('miss neutral transition',copy=>{copy.find(r=>r.frame===328).steer=[-.05,-.05]},/Missing positive steering/)
  }
  return rejected
}


// Frame, estimated lip center X, chord at the hub row and lip height at
// 800 x 352. Blur leaves uncertainty in the projected shape and steering.
const rimMarks=[[284,212,55,64],[285,202,52,64],[286,198,45,64],[287,194,37,63]]

module.exports={frames,validateMotion,validateCatch,challenge,rimMarks,earlyFrames,checkEarly}
