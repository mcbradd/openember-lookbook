// Run with node tests/redline-force.mjs. Check wheel-to-road and wheel-to-shaft
// power in SI units, independently of the spline derivatives used at runtime.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const file=await readFile(new URL('../redline-motion.js',import.meta.url))
const {redlineMotion:pose,redlineDynamics:forces}=await import('data:text/javascript;base64,'+file.toString('base64'))
const {abs,sin,cos,hypot,max}=Math
const mass=1120,g=9.81,cgHeight=.40,halfTrack=.982,halfBase=1.64
const radius=.348,yawInertia=1450,wheelInertia=1.65,mu=.84,cgForward=.235
const hz=2400,step=1/hz,substeps=hz/240
const peaks={},violations={},lastViolation={}
function check(name,value,bound,t){
  assert.ok(Number.isFinite(value),name+' at '+t+' s')
  if(!peaks[name]||value>peaks[name].max)peaks[name]={max:value,at:t}
  if(value>bound && lastViolation[name]!==t){
    violations[name]=(violations[name]||0)+1
    lastViolation[name]=t
  }
}
function kinetic(d){
  let energy=mass*(d.forward**2+d.side**2)+yawInertia*d.rate**2
  for(const tire of d.tires)energy+=wheelInertia*(tire.tread/radius)**2
  return energy*.5
}

// Sample both sides of every 240 Hz integration step. The 2400 Hz
// midpoint sweep below independently checks the intervals between them.
for(let i=0;i<=15*240;i++){
  const t=i/240
  for(const {load,fx,fz,tread} of forces(t).tires){
    assert.ok(load>0 && hypot(fx,fz)<=mu*load,'contact load or grip at '+t+' s')
    assert.ok(tread>=-.00001,'reverse tread at '+t+' s')
  }
}

let effort=0,assist=0,braking=0,heat=0,positive=0
let minimumLoad=Infinity,lowCorneringSeconds=0
// Compare the inverse fit with a combined-slip brush. K is an assumed
// initial slope in normal-load units per radian. Scale the tangent by
// rolling speed with a low-speed floor, then saturate the cubic at the
// lateral grip remaining after longitudinal thrust or braking.
const stiffness=12
function brush(scrub,tread,available){
  const tangent=scrub/hypot(tread,.78)
  const q=Math.min(1,stiffness*abs(tangent)/max(1e-12,3*available))
  return -Math.sign(tangent)*available*(1-(1-q)**3)
}
let ratioSq=0,accelSq=0,yawSq=0,largeGapSeconds=0
const cg=m=>[m.car[0]+cgForward*sin(m.yaw),m.car[2]+cgForward*cos(m.yaw)]
let previous=pose(0),before=forces(0)
const start=kinetic(before)
for(let i=0;i<15*hz;i++){
  // The endpoints and center all fall within one polynomial piece. Even
  // the time of maximum steering need not coincide with a 10 Hz control.
  const t=(i+.5)/hz,m=pose(t),d=forces(t),next=pose((i+1)/hz),after=forces((i+1)/hz)
  const second=(a,b,c)=>(a+c-2*b)*4*hz**2
  const a=cg(previous),b=cg(m),q=cg(next)
  const vx=(q[0]-a[0])*hz,vz=(q[1]-a[1])*hz
  const ax=second(a[0],b[0],q[0])
  const az=second(a[1],b[1],q[1])
  const w=(next.yaw-previous.yaw)*hz,alpha=second(previous.yaw,m.yaw,next.yaw)
  const c=cos(m.yaw),s=sin(m.yaw)
  const lateral=c*ax-s*az,longitudinal=s*ax+c*az
  check('CG velocity error m/s',hypot(d.side-(c*vx-s*vz),d.forward-(s*vx+c*vz)),.00001,t)
  check('CG acceleration error m/s²',hypot(d.lateral-lateral,d.longitudinal-longitudinal),.00001,t)
  check('CG acceleration m/s²',hypot(lateral,longitudinal),mu*g,t)
  check('yaw rate error rad/s',abs(d.rate-w),.00001,t)
  check('yaw acceleration error rad/s²',abs(d.alpha-alpha),.00001,t)
  let fx=0,fz=0,moment=0,weight=0,driveW=0,frontW=0,rearLoss=0
  let pitchMoment=0,rollMoment=0
  let deltaX=0,deltaZ=0,deltaMoment=0,deltaSq=0
  const integrate=i%substeps===0
  const end=integrate?pose((i+substeps)/hz):null
  const mid=integrate?forces((i+substeps*.5)/hz):null
  for(let j=0;j<4;j++){
    const front=j<2,label=front?'front':'rear'
    const x=j%2?-halfTrack:halfTrack,axle=front?halfBase:-halfBase,z=axle-cgForward
    const tire=d.tires[j],steer=front?m.wheelSteer[j]:0
    const {load,tread,torque}=tire
    const norm=mass*.25*(g*(1+cgForward/axle)-cgHeight*(lateral/x+longitudinal/axle))
    const side=c*vx-s*vz+w*z,forward=s*vx+c*vz-w*x
    const along=side*sin(steer)+forward*cos(steer)
    const slip=tread-along,scrub=side*cos(steer)-forward*sin(steer)
    const thrust=tire.fx*sin(steer)+tire.fz*cos(steer)
    const corner=tire.fx*cos(steer)-tire.fz*sin(steer)
    const contactW=scrub*corner-slip*thrust
    const motorW=torque*tread/radius
    const spinAccel=(after.tires[j].tread-before.tires[j].tread)*hz/radius
    fx+=tire.fx
    fz+=tire.fz
    moment+=z*tire.fx-x*tire.fz
    weight+=load
    check('load error N',abs(load-norm),.002,t)
    minimumLoad=Math.min(minimumLoad,load)
    assert.ok(load>0,'wheel unloaded at '+t+' s')
    pitchMoment+=z*load+cgHeight*tire.fz
    rollMoment+=x*load+cgHeight*tire.fx
    check(label+' grip',hypot(tire.fx,tire.fz)/load,mu,t)
    check('reverse tread m/s',-tread,.00001,t)
    check('slip error m/s',max(abs(tire.slip-slip),abs(tire.scrub-scrub)),.00001,t)
    check('wheel torque error Nm',abs(torque-radius*thrust-wheelInertia*spinAccel),.02,t)
    check(label+' shaft torque Nm',abs(torque),front?1200:1300,t)
    check(label+' positive contact W',contactW,front?1:.002,t)
    if(front){
      const available=Math.sqrt(max(0,mu**2-(thrust/load)**2))
      if(abs(scrub)>.4 && available>.4 && abs(corner)<.05*load)lowCorneringSeconds+=step
      // Substitute the target lateral force while holding longitudinal
      // thrust and the other axle fixed. At speeds below 0.8 m/s leave
      // the contact unchanged because slip direction is poorly defined.
      if(hypot(tread,scrub)>=.8){
        const difference=brush(scrub,tread,available)-corner/load
        const dx=difference*load*cos(steer),dz=-difference*load*sin(steer)
        deltaX+=dx
        deltaZ+=dz
        deltaMoment+=z*dx-x*dz
        deltaSq+=.5*difference**2
        check('front brush gap / load',abs(difference),Infinity,t)
      }
      check('front steering rad',abs(steer),.45,t)
      check('front slew rad/s',abs(next.wheelSteer[j]-previous.wheelSteer[j])*hz,2,t)
      check('front rolling error m/s',abs(slip),.00001,t)
      frontW+=max(0,motorW)
    }else{
      const response=mu*load/hypot(slip,scrub,.78)
      check('rear tire law error N',hypot(corner+scrub*response,thrust-slip*response),.01,t)
      rearLoss-=contactW
    }
    if(integrate){
      // Rendered phases must integrate the same tread speeds, independently
      // on all four wheels, including the stationary front during burnout.
      const rolled=(end.wheelSpin[j]-previous.wheelSpin[j])*radius*240
      check('wheel phase error m/s',abs(rolled-mid.tires[j].tread),1e-6,t)
    }
    driveW+=max(0,motorW)
    braking+=max(0,-motorW)*step
    heat-=contactW*step
    positive+=max(0,contactW)*step
  }
  // Time averages span the entire shot, including the resting car.
  ratioSq+=deltaSq*step
  accelSq+=(deltaX**2+deltaZ**2)*step/mass**2
  yawSq+=deltaMoment**2*step/yawInertia**2
  if(deltaSq>.2**2)largeGapSeconds+=step
  check('rear loss error W',abs(rearLoss-d.watts),.05,t)
  check('weight error N',abs(weight-mass*g),1e-6,t)
  check('load transfer error Nm',hypot(pitchMoment,rollMoment),1e-6,t)
  check('force error N',hypot(fx-mass*lateral,fz-mass*longitudinal),.002,t)
  check('yaw moment error Nm',abs(moment-yawInertia*alpha),.002,t)
  check('drive kW',driveW/1000,150,t)
  check('front assist kW',frontW/1000,20,t)
  assist+=frontW*step
  effort+=driveW*step
  previous=next
  before=after
}
const energyError=effort-braking-heat-(kinetic(before)-start)
for(const [label,v] of Object.entries(violations)){
  console.error(label,peaks[label],'time over limit (s)',v/hz)
}
const cornering={stiffness,rmsForceOverLoad:Math.sqrt(ratioSq/15),
  rmsAcceleration:Math.sqrt(accelSq/15),rmsYawAcceleration:Math.sqrt(yawSq/15),largeGapSeconds}
console.log('Redline force audit at 2400 Hz',peaks,{minimumLoad,lowCorneringSeconds,cornering,
  driveJ:effort,frontAssistJ:assist,brakingJ:braking,heatJ:heat,positiveContactJ:positive,energyErrorJ:energyError})
assert.deepEqual(violations,{})
assert.ok(abs(energyError)<.05,'drive, braking, heat and kinetic energy must balance')
assert.ok(positive<.1,'positive contact work exceeded interpolation tolerance')
assert.ok(assist>0 && assist<100000,'front axle energy budget')
// Engineering regression budgets for this assumed response. The film
// provides no measured tire stiffness or contact force time series.
assert.ok(lowCorneringSeconds<.1,'high scrub with little cornering force exceeds 0.1 tire-seconds')
assert.ok(cornering.rmsForceOverLoad<.11,'front brush RMS exceeds 0.11 normal loads')
assert.ok(cornering.rmsAcceleration<.5,'brush substitution RMS exceeds 0.5 m/s²')
assert.ok(cornering.rmsYawAcceleration<.55,'brush substitution RMS exceeds 0.55 rad/s²')
