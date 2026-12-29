// Run with node tests/redline-motion.mjs. No film, browser or render is
// needed. These bounds test the stunt's physical assumptions in SI units.
import slip from './redline-slip.cjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// The production modules target browsers. Load the same source as ESM on
// Node versions that treat .js as CommonJS outside a package.
const file=await readFile(process.argv[2]||new URL('../redline-motion.js',import.meta.url))
const {redlineMotion:pose,carToWorld,axleToWorld,redlineFan:fan}=await import('data:text/javascript;base64,'+file.toString('base64'))
const {abs,sin,cos,hypot,max}=Math
const radius=.348,halfTrack=.982,halfBase=1.64,hz=120
const samples=Array.from({length:15*hz+1},(_,i)=>pose(i/hz))
const distance=(a,b)=>hypot(...a.map((x,i)=>x-b[i]))
const axle=(m,j)=>axleToWorld(m,[j%2?-halfTrack:halfTrack,radius,j<2?halfBase:-halfBase])
const limit=(ok,label,t)=>assert.ok(ok,label+' at '+t.toFixed(4)+' s')
const near=(a,b)=>assert.ok(abs(a-b)<1e-6,`${a} differs from ${b}`)
const peak={acceleration:0,yawAcceleration:0,steeringRate:0,rollingError:0,frontScrub:0,travel:0}
let moving=0,rearSliding=0,caughtLeft=0,caughtRight=0

// An actual burnout. The front brakes hold while both driven wheels build
// speed, dissipate power, and squat the rear. Body and tire motion diverge.
const idle=pose(0),launch=pose(1)
assert.deepEqual(idle.wheelSpin,[0,0,0,0])
assert.deepEqual(launch.car,idle.car)
assert.deepEqual(launch.wheelSpin.slice(0,2),[0,0])
assert.ok(launch.wheelSpin.slice(2).every(x=>x>2*Math.PI))
assert.ok(launch.slip>.75 && launch.suspension[0]>.001 && launch.suspension[2]<0)
assert.ok(pose(8).slip<pose(7).slip && pose(8).slip<pose(9).slip)

for(let i=1;i<samples.length-1;i++){
  const p=samples[i-1],m=samples[i],n=samples[i+1],t=i/hz
  const velocity=k=>(n.car[k]-p.car[k])*hz*.5
  const accel=k=>(n.car[k]+p.car[k]-2*m.car[k])*hz*hz
  const forward=velocity(0)*sin(m.yaw)+velocity(2)*cos(m.yaw)
  const speed=hypot(velocity(0),velocity(2))
  const w=(n.yaw-p.yaw)*hz*.5
  const a=hypot(accel(0),accel(2))
  const alpha=abs(n.yaw+p.yaw-2*m.yaw)*hz*hz
  peak.acceleration=max(peak.acceleration,a)
  peak.yawAcceleration=max(peak.yawAcceleration,alpha)
  // 9.4 remains in force without suction. Test the assisted excursion
  // against both a ramped allowance and the independent full force check.
  const pressureAllowance=fan ? .84*fan(t).force/1120 : 0
  limit(a<Math.min(14.85,9.4+pressureAllowance) && alpha<4.8,'discontinuity or excessive acceleration',t)
  limit(forward>=-.001 && abs(w)<2.9,'travel direction or spin rate',t)
  limit(m.slip>=0 && m.slip<=1,'unbounded tire emissions',t)
  if(t>=12 && t<=13)limit(speed>3 && forward>2,'pivoting about a stationary chassis',t)
  if(w>1 && m.steer<-.08)caughtRight++
  if(w< -1 && m.steer>.08)caughtLeft++

  // The two steering arms should aim at a common point on the extension
  // of the rear axle. Interpolation permits a small residual at rapid lock.
  const [left,right]=m.wheelSteer
  const expected=Math.atan2(halfBase*sin(left),halfBase*cos(left)+halfTrack*sin(left))
  limit(abs(expected-right)<.006 && max(abs(left),abs(right))<.45,'steering geometry',t)
  const scrub=[]
  for(let j=0;j<4;j++){
    const before=axle(p,j),after=axle(n,j)
    const vx=(after[0]-before[0])*hz*.5,vz=(after[2]-before[2])*hz*.5
    const steer=j<2?m.wheelSteer[j]:0
    const angle=m.yaw+steer
    const along=vx*sin(angle)+vz*cos(angle)
    const rim=(n.wheelSpin[j]-p.wheelSpin[j])*radius*hz*.5
    scrub.push(vx*cos(angle)-vz*sin(angle))
    near(axle(m,j)[1],radius)
    limit(rim>=-.001,'reversing tire '+j,t)
    if(j<2){
      const rate=abs(n.wheelSteer[j]-p.wheelSteer[j])*hz*.5
      peak.steeringRate=max(peak.steeringRate,rate)
      const residual=abs(along+slip.meanSlip(t,j,hz)-rim)
      peak.rollingError=max(peak.rollingError,residual)
      limit(rate<2 && residual<.005,'front wheel roll or steering slew '+j,t)
    }
    const body=carToWorld(m,[j%2?-halfTrack:halfTrack,radius,j<2?halfBase:-halfBase])
    peak.travel=max(peak.travel,abs(body[1]-radius))
    limit(abs(body[1]-radius)<.020,'suspension travel '+j,t)
  }
  const front=hypot(scrub[0],scrub[1])/Math.SQRT2
  peak.frontScrub=max(peak.frontScrub,front)
  limit(front<1.95,'excessive front scrub',t)
  if(speed>.7){
    moving++
    if(hypot(scrub[2],scrub[3])>front*Math.SQRT2)rearSliding++
  }
  for(const side of [-1,1]){
    limit(carToWorld(m,[side*1.08,.045,2.49])[1]>.01,'splitter touches road',t)
  }
}
assert.ok(moving>11*hz && rearSliding>.94*moving)
assert.ok(caughtLeft>1.8*hz && caughtRight>.8*hz,'lost countersteer through the reversal')
assert.ok(pose(7.9).yaw>pose(7.6).yaw && pose(8).yaw>pose(8.3).yaw)
assert.ok(pose(7.8).suspension[1]>.005 && pose(9).suspension[1]<-.005)
assert.ok(pose(14.2).suspension[0]<-.003,'missing braking dive')
const parked=pose(15)
near(distance(parked.car,idle.car),0)
near(parked.yaw+Math.PI*2,idle.yaw)
assert.ok(hypot(...parked.suspension)<.00002 && parked.slip===0)
assert.ok(distance(parked.wheelSpin,pose(14.75).wheelSpin)<.0001)

// Independently evaluate historical contact points at non-grid times.
// Test both the wheel track and spray direction after arbitrary seeks.
function past(data,stride,m,age){
  const q=max(0,m.shotTime-age)*10,h=q-Math.floor(q),u=1-h
  const j=2+Math.floor(m.shotTime*10)-Math.floor(q)
  const weights=[u**3,4-6*h*h+3*h**3,4-6*u*u+3*u**3,h**3]
  return Array.from({length:stride},(_,k)=>weights.reduce((s,w,i)=>s+w*data[(j+1-i)*stride+k],0)/6)
}
let historyError=0
for(let i=0;i<241;i++){
  const t=(137*i%241)/16.1,m=pose(t)
  assert.deepEqual(m,pose(t),'seek must be reproducible')
  for(const age of [0,.139,1.17,3.777,6.624,9.1]){
    const old=pose(t-age)
    const [x,z,yaw,slip]=past(m.track,4,m,age)
    near(slip,old.slip)
    near(distance(past(m.rack,2,m,age),old.wheelSteer),0)
    for(let j=2;j<4;j++){
      const error=distance(axle({car:[x,0,z],yaw},j),axle(old,j))
      historyError=max(error,historyError)
      limit(error<.01,'moving skid deposit',t)
    }
  }
}

// Adjacent exposure samples share a window. Reversing across a tick or
// wrapping must preserve the bytes held by an earlier shutter sample.
for(let tick=0;tick<150;tick++){
  const t=tick/10
  const first=pose(t+.0001),last=pose(t+.0999)
  assert.equal(first.track,last.track)
  assert.equal(first.rack,last.rack)
  assert.notEqual(first.shotTime,last.shotTime)
  if(tick===120)assert.notDeepEqual(first.camera,last.camera)
  const track=first.track.slice(),rack=first.rack.slice()
  const next=pose(t+.1001)
  assert.notEqual(first.track,next.track)
  assert.notEqual(first.rack,next.rack)
  pose(tick===0?15:t-.0001)
  assert.deepEqual(first.track,track)
  assert.deepEqual(first.rack,rack)
  assert.deepEqual(pose(t+.0001),first)
}
console.log('Redline kinematics and history windows passed at 120 Hz', {...peak,historyError})
