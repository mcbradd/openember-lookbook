// Independent evaluation of the two signed 20 Hz longitudinal commands.
// The fixture is the separately exported fit. No runtime spline or forces.
const assert=require('node:assert/strict')
const knots=require('./redline-slip.json')
assert.equal(knots.length,301)
assert(knots.every(row=>row.length===2&&row.every(Number.isFinite)))

function command(t,j,rate=false){
  const q=t*20,i=Math.floor(q)
  let result=0
  for(let k=i-1;k<=i+2;k++){
    if(k<0||k>=knots.length)continue
    const x=Math.abs(k-q)
    const weight=x<1?2/3-x*x+x**3/2:(2-x)**3/6
    const slope=x<1?1.5*x*x-2*x:-((2-x)**2)/2
    result+=knots[k][j]*(rate?20*Math.sign(q-k)*slope:weight)
  }
  return result
}

// Average over the same two-sided interval used by each speed check.
function meanSlip(t,j,hz){
  let sum=0
  for(let i=-240/hz;i<240/hz;i++)sum+=command(t+(i+.5)/240,j)
  return sum*hz/480
}

// Run identically on the CPU or inside the browser using the loaded URL.
// Estimate instantaneous world hub velocities at interval midpoints with
// two symmetric secants, eliminating the leading squared-step error.
async function sampleTrace(pose){
  if(typeof pose==='string')pose=(await import(pose)).redlineMotion
  function hub(m,j){
    const x=j?-.982:.982,c=Math.cos(m.yaw),s=Math.sin(m.yaw)
    return [m.car[0]+x*c+1.64*s,m.car[2]-x*s+1.64*c]
  }
  let previous,a=pose(0)
  const trace=[a.wheelSpin.slice(0,2)]
  for(let i=0;i<3600;i++){
    const b=pose((i+.25)/240),m=pose((i+.5)/240),c=pose((i+.75)/240),d=pose((i+1)/240)
    const row=d.wheelSpin.slice(0,2)
    for(const j of [0,1]){
      const project=(p,reference=m)=>{
        const angle=reference.yaw+reference.wheelSteer[j]
        const [x,z]=hub(p,j)
        return x*Math.sin(angle)+z*Math.cos(angle)
      }
      if(previous)trace[i].push(120*(project(d,a)-project(previous,a)))
      row.push(80*(8*(project(c)-project(b))-(project(d)-project(a))))
    }
    trace.push(row)
    previous=a
    a=d
  }
  return trace
}

function checkTrace(trace,rows){
  assert.equal(trace.length,3601)
  let absolutePhaseRad=0,fullRollError=0
  const ideal=[0,0],delta=[0,0],expected=[[0,0]],creep=[[0,0]]
  for(let i=1;i<=3600;i++){
    for(const j of [0,1]){
      const dv=command((i-.5)/240,j)
      ideal[j]+=trace[i][2+j]/(240*.348)
      delta[j]+=dv/(240*.348)
      if(i<=408||i>=3480)assert(Math.abs(delta[j])<1e-8,'Unsettled phase at '+i)
      assert(Math.abs(delta[j])<3,'Excess front phase excursion')
    }
    expected.push(ideal.map((a,j)=>a+delta[j]))
    creep.push(delta.slice())
  }
  function verify(i,j,spin){
    const error=Math.abs(spin-expected[i][j])
    assert(error<1e-7,'Absolute front phase '+j+' at step '+i)
    return error
  }
  for(const [i,p] of trace.entries())for(const j of [0,1]){
    absolutePhaseRad=Math.max(absolutePhaseRad,verify(i,j,p[j]))
    if(i===0||i===3600)continue
    const speed=120*.348*(trace[i+1][j]-trace[i-1][j])
    const error=Math.abs(speed-p[4+j]-meanSlip(i/240,j,240))
    fullRollError=Math.max(fullRollError,error)
  }
  assert(fullRollError<.005,'Full paired speed')
  function compare(rows){
    for(const r of rows)for(const j of [0,1]){
      const i=r.frame*10
      verify(i-1,j,r.before.spin[j])
      verify(i,j,r.spin[j])
      verify(i+1,j,r.after.spin[j])
      if(r.upload)assert.equal(r.upload[j],Math.fround(r.spin[j]),'Front phase upload')
    }
  }
  compare(rows)
  // Offsets applied equally to all three samples evade local speed checks.
  for(const j of [0,1]){
    for(const [name,offset] of [
      ['stale',i=>-creep[i][j]],['reversed',i=>-2*creep[i][j]],
      ['scaled',i=>.1*creep[i][j]],['swapped',i=>creep[i][1-j]-creep[i][j]],
      ['phase shift',()=>.37]
    ]){
      const copy=structuredClone(rows.filter(r=>r.frame>=110&&r.frame<=122))
      assert(copy.length>8)
      for(const r of copy)for(const [k,p] of [r.before,r,r.after].entries())
        p.spin[j]+=offset(10*r.frame+k-1)
      assert.throws(()=>compare(copy),/Absolute front phase/,name+' wheel '+j)
    }
  }
  return {absolutePhaseRad,fullRollError}
}

module.exports={command,meanSlip,sampleTrace,checkTrace}
