// Run with node tests/redline-force.mjs. Check wheel-to-road and wheel-to-shaft
// power in SI units, independently of the spline derivatives used at runtime.
import slipFit from './redline-slip.cjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const file=await readFile(process.argv[2]||new URL('../redline-motion.js',import.meta.url))
const {redlineMotion:pose,redlineDynamics:forces,redlineFan:fan,fanModel,carToWorld}=await import('data:text/javascript;base64,'+file.toString('base64'))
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
const assisted=typeof fan==='function'
const cop=.358,suction=.715,strokeHeight=.045
const tireLimit=n=>assisted?mu*Math.max(1,n/4050)**(-.16):mu
if(assisted)assert.deepEqual(fanModel,{ratio:suction,center:cop,gap:.008,on:30/24,off:26/24})
let airJ=0,fanJ=0,preloadJ=0,batteryJ=0,active=0
let previousTravel,previousGap
// Independent motor and pneumatic law. Include both the energy of
// entrained air and non-regenerative fan spin-up. Pressures in Pa.
function supply(t,m,d){
  if(!assisted)return {D:0,flow:0,air:0,electric:0,preload:0}
  const law=(x,slope)=>{
    const q=Math.max(0,Math.min(1,x))
    return [q*q*(3-2*q),6*q*(1-q)*slope]
  }
  const [i,di]=law((t-9.5)*24/30,24/30),[o,doo]=law((14-t)*24/26,-24/26)
  const ref=suction*mass*g,command=i*o,dot=di*o+doo*i
  const area=2.15*1.38,pressure=ref*command**2/area,D=pressure*area
  const flow=.67*7.06*.008*Math.sqrt(pressure/.6),air=1.2*flow
  const rpm=13800*Math.sqrt(ref/(3000*area)),omega=command*rpm*Math.PI/30
  const rotor=.008*omega*dot*rpm*Math.PI/30
  const electric=flow*(1.25*pressure+.6*(flow/.1)**2)/(.62*.9)+max(0,rotor)/.9
  const preload=2000*Math.min(1,4*command)
  const f=fan(t)
  for(const [k,v] of Object.entries({command,force:D,pressure,flow,inflow:air,omega,rotorW:rotor,electricW:electric,supportW:preload,front:D*(1+cop/halfBase)/4,rear:D*(1-cop/halfBase)/4})){
    assert.ok(Number.isFinite(f[k])&&abs(v-f[k])<1e-7,'fan '+k+' at '+t)
    assert.ok(abs(d.fan[k]-f[k])<1e-7,'force fan '+k+' at '+t)
  }
  check('fan power W',electric,24000,t)
  check('suction N',D,7900,t)
  check('pressure Pa',pressure,2650,t)
  check('flow cubic m/s',flow,2.52,t)
  check('rotor rpm',omega*30/Math.PI,13000,t)
  check('peak jack load N',max(f.front,f.rear),4000,t)
  const travel=[],gap=[]
  for(const a of [1,-1])for(const x of [1,-1]){
    travel.push(carToWorld(m,[x*halfTrack,.348,a*halfBase])[1]-.348)
    gap.push(carToWorld(m,[x*.69,strokeHeight,cop+1.075*a])[1]-.008)
  }
  if(previousTravel&&D>0){
    let volume=0
    for(let j=0;j<4;j++){
      check('jack stroke m',abs(travel[j]),.020,t)
      check('seal reach m',gap[j],.053,t)
      check('minimum seal reach m',-gap[j],-.022,t)
      check('seal follower m/s',abs(gap[j]-previousGap[j])*hz,.050,t)
      volume+=.0008*abs(travel[j]-previousTravel[j])*hz
    }
    check('jack pump input W',volume*5e6/.65,2000,t)
  }
  previousTravel=travel
  previousGap=gap
  return {D,flow,air,electric,preload}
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
    assert.ok(load>0 && hypot(fx,fz)<=tireLimit(load)*load,'contact load or grip at '+t+' s')
    assert.ok(tread>=-.00001,'reverse tread at '+t+' s')
  }
}

let effort=0,assist=0,braking=0,heat=0,positive=0
let minimumLoad=Infinity,lowCorneringSeconds=0,nearStoppedThrustSeconds=0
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
// Check the load scaling and cubic at half saturation independently.
// A rolling speed of 1.04 with the low-speed floor gives 1.30 m/s.
assert.ok(abs(brush(.0975,1.04,.6)+.525)<1e-12)
assert.ok(abs(brush(-.0975,1.04,.6)-.525)<1e-12)
assert.equal(brush(.4,1.04,.6),-.6)
assert.equal(Math.abs(brush(1,0,0)),0)
// Compare a two-axis radial brush on a fixed set of moving contacts.
// Hub speed is independent of the front spin command. Neither this law
// nor its assumed 18 and 12 slopes is an observation from the film.
let hubActive=0,hubHeldSq=0,oldHeldSq=0,hubStopped=0,frontHeat=0,frontBrake=0
const longitudinalHeat=[0,0]
function comparison(){
  return {x:0,y:0,ax:0,az:0,yaw:0,a2:0,yaw2:0}
}
const ideal=comparison(),fitted=comparison()
function radial(test,offset,hub,scrub,limit,thrust,corner,load,steer,x,z){
  const speed=hypot(hub,.78),u=18*offset/speed,v=-12*scrub/speed
  const q=hypot(u,v)
  const k=q?limit*(1-max(0,1-q/(3*limit))**3)/q:0
  const long=u*k-thrust/load,side=v*k-corner/load
  if(hypot(hub,scrub)>=.8){
    test.x+=long**2
    test.y+=side**2
  }
  // Substitute both front reactions over the whole run, including rest.
  const dx=load*(long*sin(steer)+side*cos(steer))
  const dz=load*(long*cos(steer)-side*sin(steer))
  test.ax+=dx
  test.az+=dz
  test.yaw+=z*dx-x*dz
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
  const {D,air,electric,preload}=supply(t,m,d)
  const dragX=air*(c*vx-s*vz),dragZ=air*(s*vx+c*vz)
  const contactX=lateral+dragX/mass,contactZ=longitudinal+dragZ/mass
  const bx=second(previous.car[0],m.car[0],next.car[0])
  const bz=second(previous.car[2],m.car[2],next.car[2])
  check('midpoint to CG m/s²',hypot(c*bx-s*bz+cgForward*alpha-lateral,s*bx+c*bz-cgForward*w*w-longitudinal),.00002,t)
  check('axle midpoint m/s²',hypot(bx,bz),Math.min(14.85,9.4+mu*D/mass),t)
  check('CG acceleration m/s²',hypot(lateral,longitudinal),mu*(g+D/mass)+hypot(dragX,dragZ)/mass,t)
  check('yaw acceleration rad/s²',abs(alpha),4.8,t)
  check('yaw rate rad/s',abs(w),2.9,t)
  let totalCapacity=0
  airJ+=air*(vx**2+vz**2)*step
  fanJ+=electric*step
  preloadJ+=preload*step
  check('yaw rate error rad/s',abs(d.rate-w),.00001,t)
  check('yaw acceleration error rad/s²',abs(d.alpha-alpha),.00001,t)
  let fx=0,fz=0,moment=0,weight=0,driveW=0,frontW=0,rearLoss=0
  let pitchMoment=0,rollMoment=0
  let deltaX=0,deltaZ=0,deltaMoment=0,deltaSq=0,frontLoss=0
  const integrate=i%substeps===0
  const end=integrate?pose((i+substeps)/hz):null
  const mid=integrate?forces((i+substeps*.5)/hz):null
  for(let j=0;j<4;j++){
    const front=j<2,label=front?'front':'rear'
    const x=j%2?-halfTrack:halfTrack,axle=front?halfBase:-halfBase,z=axle-cgForward
    const tire=d.tires[j],steer=front?m.wheelSteer[j]:0
    const {load,tread,torque}=tire
    const norm=mass*.25*(g*(1+cgForward/axle)-cgHeight*(contactX/x+contactZ/axle))+.25*D*(1+cop/axle)
    const limit=tireLimit(norm)
    totalCapacity+=norm*limit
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
    check(label+' grip',hypot(tire.fx,tire.fz)/load,limit,t)
    check('wheel '+j+' utilization',hypot(tire.fx,tire.fz)/(load*limit),1,t)
    check('reverse tread m/s',-tread,.00001,t)
    check('slip error m/s',max(abs(tire.slip-slip),abs(tire.scrub-scrub)),.00001,t)
    check('wheel torque error Nm',abs(torque-radius*thrust-wheelInertia*spinAccel),.02,t)
    check(label+' shaft torque Nm',abs(torque),front?1200:1300,t)
    check(label+' positive contact W',contactW,front?1:.002,t)
    if(front){
      const available=Math.sqrt(max(0,limit**2-(thrust/load)**2))
      if(abs(scrub)>.4 && available>.4 && abs(corner)<.05*load)lowCorneringSeconds+=step
      // Check the fitted contact on both masks. Substantial
      // thrust can coincide with sideways slip at very low tread speeds,
      // including below the cutoff for the brush comparison.
      if(tread<.1 && abs(thrust)>.4*load && abs(scrub)>.4)nearStoppedThrustSeconds+=step
      if(along<.1 && abs(thrust)>.4*load && abs(scrub)>.4)hubStopped+=step
      if(hypot(along,scrub)>=.8){
        hubActive++
        oldHeldSq+=(brush(scrub,along,available)-corner/load)**2
        hubHeldSq+=(brush(scrub,tread,available)-corner/load)**2
      }
      // Substitute the target lateral force while holding longitudinal
      // thrust and the other axle fixed. At speeds below 0.8 m/s leave
      // the contact unchanged because slip direction is poorly defined.
      if(hypot(tread,scrub)>=.8){
        active++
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
      const offset=slipFit.command(t,j),slope=slipFit.command(t,j,true)
      check('front rolling error m/s',abs(slip-offset),.00001,t)
      check('front slip command m/s',abs(tire.slip-offset),2e-11,t)
      check('front slip magnitude m/s',abs(offset),2.11,t)
      check('front slip acceleration m/s²',abs(slope),16.05,t)
      // Reconstruct spindle acceleration from the differentiated world
      // path, the steering rate and the commanded tread-speed derivative.
      const dv=longitudinal+w*(c*vx-s*vz)-alpha*x
      const du=lateral-w*(s*vx+c*vz)+alpha*z
      const rack=(next.wheelSteer[j]-previous.wheelSteer[j])*hz
      const rate=du*sin(steer)+dv*cos(steer)+rack*scrub+slope
      check('front torque from command Nm',abs(torque-radius*thrust-wheelInertia*rate/radius),.002,t)
      check('longitudinal generation W',-offset*thrust,1e-4,t)
      longitudinalHeat[j]+=offset*thrust*step
      frontLoss+=offset*thrust-scrub*corner
      frontBrake+=max(0,-motorW)*step
      radial(ideal,0,along,scrub,limit,thrust,corner,load,steer,x,z)
      radial(fitted,offset,along,scrub,limit,thrust,corner,load,steer,x,z)
      frontW+=max(0,motorW)
    }else{
      const response=limit*load/hypot(slip,scrub,.78)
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
  for(const test of [ideal,fitted]){
    test.a2+=(test.ax**2+test.az**2)*step/mass**2
    test.yaw2+=test.yaw**2*step/yawInertia**2
    test.ax=test.az=test.yaw=0
  }
  check('front loss error W',abs(frontLoss-d.frontLossW),.05,t)
  frontHeat+=frontLoss*step
  check('rear loss error W',abs(rearLoss-d.watts),.05,t)
  check('weight error N',abs(weight-mass*g-D),1e-6,t)
  check('load transfer error Nm',hypot(pitchMoment-(cop-cgForward)*D,rollMoment),1e-6,t)
  check('force error N',hypot(fx-mass*lateral-dragX,fz-mass*longitudinal-dragZ),.002,t)
  check('yaw moment error Nm',abs(moment-yawInertia*alpha),.002,t)
  check('force divided by capacity',hypot(fx,fz)/totalCapacity,1,t)
  if(assisted&&D>1000){
    check('assisted force divided by capacity',hypot(fx,fz)/totalCapacity,.98,t)
  }
  const draw=driveW/.93+electric+preload
  check('electric kW',draw/1000,178,t)
  batteryJ+=draw*step
  check('drive kW',driveW/1000,150,t)
  check('front assist kW',frontW/1000,20,t)
  assist+=frontW*step
  effort+=driveW*step
  previous=next
  before=after
}
const hubHeld=Math.sqrt(hubHeldSq/hubActive),oldHeld=Math.sqrt(oldHeldSq/hubActive)
const summary=r=>({longitudinal:Math.sqrt(r.x/hubActive),lateral:Math.sqrt(r.y/hubActive),
  acceleration:Math.sqrt(r.a2/15),yaw:Math.sqrt(r.yaw2/15)})
const baseline=summary(ideal),combined=summary(fitted)
console.log('Front reaction comparison',{hubActive,oldHeld,hubHeld,hubStopped,baseline,combined,
  longitudinalHeat,frontHeat,frontBrake})
const energyError=effort-braking-heat-airJ-(kinetic(before)-start)
for(const [label,v] of Object.entries(violations)){
  console.error(label,peaks[label],'time over limit (s)',v/hz)
}
const cornering={stiffness,active,aboveCut:Math.sqrt(2*ratioSq*hz/active),rmsForceOverLoad:Math.sqrt(ratioSq/15),
  rmsAcceleration:Math.sqrt(accelSq/15),rmsYawAcceleration:Math.sqrt(yawSq/15),largeGapSeconds}
console.log('Redline force audit at 2400 Hz',peaks,{minimumLoad,lowCorneringSeconds,nearStoppedThrustSeconds,cornering,
  batteryJ,fanJ,preloadJ,airJ,driveJ:effort,frontAssistJ:assist,brakingJ:braking,heatJ:heat,positiveContactJ:positive,energyErrorJ:energyError})
assert.deepEqual(violations,{})
assert.ok(abs(batteryJ-effort/.93-fanJ-preloadJ)<.00001,'electrical accounting error')
if(assisted){
  assert.ok(fanJ>50000&&fanJ<62000,'fan energy budget')
  assert.ok(cornering.aboveCut<.08,'active contact brush gap')
}
assert.ok(abs(energyError)<.05,'drive, braking, heat and kinetic energy must balance')
assert.ok(positive<.1,'positive contact work exceeded interpolation tolerance')
assert.ok(assist>0 && assist<100000,'front axle energy budget')
// Engineering regression budgets for this assumed response. The film
// provides no measured tire stiffness or contact force time series.
assert.ok(lowCorneringSeconds<.1,'high scrub with little cornering force exceeds 0.1 tire-seconds')
assert.ok(cornering.rmsForceOverLoad<.11,'front brush RMS exceeds 0.11 normal loads')
assert.ok(cornering.rmsAcceleration<.5,'brush substitution RMS exceeds 0.5 m/s²')
assert.ok(cornering.rmsYawAcceleration<.55,'brush substitution RMS exceeds 0.55 rad/s²')

// Preserve the original held-thrust bound when changing the active mask.
// The radial comparison tests for improvement against ideal rolling on
// this same path. Neither is a force-closure certificate.
assert.ok(hubActive>0&&hubHeld<.08,'fixed-mask held-thrust gap')
for(const key of Object.keys(combined))
  assert.ok(combined[key]<baseline[key],'combined contact regression '+key)
assert.ok(longitudinalHeat.every(e=>e>0)&&frontHeat>0&&frontBrake>0,'front axle energy')
