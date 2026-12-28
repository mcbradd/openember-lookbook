// Independent CPU raster. Original WebGL upload and influence checks remain separate.
import assert from 'node:assert/strict'
import slip from './redline-slip.cjs'
import suite from './redline-catch-checks.cjs'
// CPU validation of material/part channels using the renderer's triangle mesh.
import {readFileSync} from 'node:fs'
const moduleURL=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
const name=process.argv[2]||new URL('../redline-motion.js',import.meta.url)
const motion=await import(moduleURL(readFileSync(name,'utf8')))
const car=await import(moduleURL(readFileSync(process.argv[3]||new URL('../redline-car.js',import.meta.url),'utf8')+'\nexport {assemble}\n'))
const {vertices:v,indices:q}=car.assemble(),nv=v.length/10
const {cos,sin,abs,min,max,ceil,floor}=Math
const {redlineMotion,axleToWorld,carToWorld,project}=motion
const antialias=3,W=800*antialias,H=352*antialias,N=W*H
const depth=new Float64Array(N),face=new Uint16Array(N),visited=new Uint8Array(N)
const tx=new Float64Array(nv),ty=new Float64Array(nv),tz=new Float64Array(nv)
function raster(m){
 depth.fill(0);face.fill(0)
 const {pan,tilt,camera,bank}=m
 const sp=sin(pan),cp=cos(pan),st=sin(tilt),ct=cos(tilt),sb=sin(bank),cb=cos(bank)
 const cx=W*m.center[0],cy=H*(1-m.center[1]),f=H*m.lens
 const [x,y,z]=camera
 for(let i=0,j=0;i<nv;i++,j+=10){
  let X=v[j],Y=v[j+1],Z=v[j+2],k=v[j+7]-14
  if(k>=0){
   const x0=k%2===0?.982:-.982,z0=k<2?1.64:-1.64
   X-=x0;Y-=.348;Z-=z0
   const a=m.wheelSpin[k],u=cos(a)*Y-sin(a)*Z,w=sin(a)*Y+cos(a)*Z
   const b=k<2?m.wheelSteer[k]:0
   ;[X,Y,Z]=axleToWorld(m,[x0+X*cos(b)+w*sin(b),u+.348,z0+w*cos(b)-X*sin(b)])
  }else [X,Y,Z]=carToWorld(m,[X,Y,Z])
  X-=x;Y-=y;Z-=z
  const back=sp*X+cp*Z,right=cp*X-sp*Z,up=ct*Y-st*back
  const depth=1/(-st*Y-ct*back)
  tx[i]=cx+f*depth*(cb*right+sb*up)-.5
  ty[i]=cy-f*depth*(cb*up-sb*right)-.5
  tz[i]=depth
 }
 for(let i=0;i<q.length;i+=3){
  const a=q[i],b=q[i+1],c=q[i+2],xa=tx[a],xb=tx[b],xc=tx[c],ya=ty[a],yb=ty[b],yc=ty[c]
  const x0=max(0,ceil(min(xa,xb,xc))),x1=min(W-1,floor(max(xa,xb,xc)))
  if(x0>x1)continue
  const y0=max(0,ceil(min(ya,yb,yc))),y1=min(H-1,floor(max(ya,yb,yc)))
  if(y0>y1||min(tz[a],tz[b],tz[c])<0)continue
  const dx=xb-xa,dy=yb-ya,ex=xc-xa,ey=yc-ya,det=dx*ey-ex*dy
  if(abs(det)<1.e-13)continue
  const ux=ey/det,uy=-ex/det,vx=-dy/det,vy=dx/det
  const za=tz[a],zb=tz[b]-za,zc=tz[c]-za,k=v[10*a+7]*16+v[10*a+6]
  for(let j=y0;j<=y1;j++){
   const u0=uy*(j-ya),v0=vy*(j-ya)
   for(let l=x0;l<=x1;l++){
    const u=(l-xa)*ux+u0,b=(l-xa)*vx+v0
    if(u<0||b<0||u+b>1)continue
    const p=j*W+l,at=za+u*zb+b*zc
    if(at>depth[p]){depth[p]=at;face[p]=k}
   }
  }
 }
}
const round=(v)=>Math.round(v*100)/100
function metrics(m){
 const hub=project(m,axleToWorld(m,[.982+.145*cos(m.wheelSteer[0]),.348,1.64-.145*sin(m.wheelSteer[0])]))
 const r=floor(hub[1]*antialias)
 visited.fill(0)
 const part=14*16+4,components=[]
 const rubber=[0,0]
 for(let i=0;i<N;i++){
  if(face[i]===14*16+3)rubber[0]++
  if(face[i]===15*16+3)rubber[1]++
  if(visited[i]||face[i]!==part)continue
  const stack=[i]
  visited[i]=1
  let area=0,lo=W,hi=-1,mx=0,my=0
  while(stack.length){
   const p=stack.pop();area++;mx+=p%W+.5;my+=(p/W|0)+.5
   if((p/W|0)===r){lo=min(lo,p%W);hi=max(hi,p%W)}
   for(const k of [p-W,p-W-1,p-W+1,p-1,p+1,p+W,p+W+1,p+W-1]){
    if(!visited[k]&&face[k]===part&&abs(k%W-p%W)<=1){stack.push(k);visited[k]=1}
   }
  }
  components.push([area/(antialias*antialias),max(0,hi-lo+1)/antialias,mx/(area*antialias),my/(area*antialias)])
 }
 components.sort((a,b)=>b[0]-a[0])
 const [area,chord,x,y]=components[0]||[0,0,NaN,NaN]
 return {center:[x,y].map(round),angle:round(m.wheelSteer[0]*180/Math.PI),hub:hub.map(round),chord:round(chord),area:round(area),rubber:rubber.map(x=>round(x/(antialias*antialias)))}
}

const assisted=typeof motion.redlineFan==='function'
function sample(frame){
 const m=redlineMotion(frame/24)
 const sideSample=t=>{
   const q=redlineMotion(t)
   return {car:q.car,yaw:q.yaw,spin:q.wheelSpin}
 }
 const before=sideSample(frame/24-1/240),after=sideSample(frame/24+1/240)
 return {frame,spin:m.wheelSpin,steer:m.wheelSteer,car:m.car,yaw:m.yaw,before,after}
}
const rows=suite.frames.map(sample)
const early=suite.earlyFrames.map(sample)
console.log('Early front roll error (m/s)',suite.checkEarly(early))
const peak=suite.validateMotion(rows,assisted)
Object.assign(peak,slip.checkTrace(await slip.sampleTrace(redlineMotion),[...early,...rows]))
function fronts(rubber){
 const a=[14,15].map(id=>({id,count:0,x:0}))
 for(let i=0;i<N;i++){
  const wheel=a[(face[i]>>4)-14]
  if(!wheel||(rubber&&face[i]%16!==3))continue
  wheel.count++
  wheel.x+=(i%W+.5)/antialias
 }
 for(const w of a){w.x/=w.count;w.count/=antialias**2}
 return a.sort((l,r)=>l.x-r.x)
}
const catchRows=[323,324,325,326].map(frame=>{
 const m=redlineMotion(frame/24)
 raster(m)
 return {frame,rubber:fronts(true),full:fronts(false)}
})
suite.validateCatch(catchRows)
const rejected=suite.challenge(rows,catchRows,assisted)
const marks=[...suite.rimMarks,[290,null,13,null]]
function measure(change){
 return marks.map(([f])=>{
  const m=redlineMotion(f/24)
  if(change)change(m,f)
  raster(m)
  return {f,...metrics(m)}
 })
}
function validate(entries){
 for(const [i,{center,hub,chord,area,f}] of entries.entries()){
  const [,x,w,h]=marks[i]
  // These are coarse manual registration and anti-regression tolerances.
  // They do not identify the physical tire law or exact image opacity.
  assert.ok(abs(chord-w)<=6,'rim chord '+f)
  // By F290 the wheel is too oblique for a confident center and area
  // comparison. Its chord still constrains the visible metal.
  if(x===null)continue
  assert.ok(abs(center[0]-x)<11&&abs(center[1]-hub[1])<4,'rim center '+f)
  const refArea=w*h*Math.PI/4
  assert.ok(area>.68*refArea&&area<1.08*refArea,'rim area '+f)
 }
 // A stationary positive lock can pass the blur envelopes. Explicitly test
 // that the input to the rendered pivot varies across the observed sweep.
 const pass=entries.filter(r=>r.f>=284&&r.f<=287)
 assert.deepEqual(pass.map(r=>r.f),[284,285,286,287])
 const angles=pass.map(r=>r.angle)
 assert.ok(max(...angles)-min(...angles)>1,'steering frozen in 284-287')
 assert.ok(pass[0].chord-pass[3].chord>10&&pass[0].area>pass[3].area*1.23,'rim change in 284-287')
}
if(assisted){
 const entries=measure()
 console.log('Visible largest connected finish 4 / part 14 component at 3x',entries)
 validate(entries)
 const stuck=redlineMotion(276/24).wheelSteer
 for(const [name,fn] of [
  ['invert visual steering',m=>{m.wheelSteer=m.wheelSteer.map(x=>-x)}],
  ['freeze neutral',m=>{m.wheelSteer=[0,0]}],
  ['freeze visual steering',(m,f)=>{if(f<=287)m.wheelSteer=stuck}],
  ['near-freeze visual steering',(m,f)=>{if(f<=287)m.wheelSteer=stuck.map(x=>x+.0001*(f-284))}],
  ['wrong lock interval',(m,f)=>{if(f<=287)m.wheelSteer=redlineMotion((f+24)/24).wheelSteer}],
  ['camera displacement',m=>{m.center[0]+=.04}],
  ['camera scale',m=>{m.lens*=.72}]
 ]){
  const mutated=measure(fn)
  console.log('mutant',name,mutated.map(k=>k.chord))
  assert.throws(()=>validate(mutated),name.includes('freeze visual steering')?/steering frozen/:/rim (center|chord|area)/,name)
  rejected.push(name)
 }
 const occluded=structuredClone(entries)
 occluded[2].area*=.3
 assert.throws(()=>validate(occluded),/rim area/)
 rejected.push('loss of connected area')
}
console.log({peak,rejected,catchRows:catchRows.map(r=>[r.frame,r.rubber[0].count,r.rubber[1].count])})
