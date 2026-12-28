import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Use the actual indexed mesh, including every small finish and return.
// No alternative low resolution collision proxy is maintained by this test.
const file=await readFile(new URL('../redline-car.js',import.meta.url),'utf8')
const source=Buffer.from(file+'\nexport {assemble,stride}').toString('base64')
const {assemble,stride}=await import('data:text/javascript;base64,'+source)
const {vertices:v,indices}=assemble()
const {abs,sin,cos,PI,max,hypot}=Math
assert(v.every(Number.isFinite)&&indices.every(i=>i*stride<v.length),'Corrupt render mesh')

// For a given plane normal, maximize the projection over a full spin of
// every vertex. For steering we bound each arc by the line between its
// samples plus its sagitta. The closed half spaces also cover every point
// inside the triangles and all intermediate steering and rotation angles.
function envelope(id){
  const s=id%2?-1:1,front=id<16
  const profile=new Map()
  for(let i=0;i<v.length;i+=stride)if(v[i+7]===id){
    const x=v[i]*s-.982,r=hypot(v[i+1]-.348,v[i+2]-(front?1.64:-1.64))
    profile.set(x,max(profile.get(x)||0,r))
  }
  assert(profile.size>=10,'Missing wheel '+id)
  const points=[...profile]
  assert(abs(max(...profile.values())-.348)<1e-6,'Tire radius changed on wheel '+id)
  const radius=max(...points.map(([x,r])=>hypot(x,r)))
  const lock=front?.45:0,n=front?18:1
  const planes=[]
  function add(x,y,z){
    let h=0
    for(let j=0;j<=n;j++){
      const a=lock*(2*j/n-1),u=x*cos(a)-z*sin(a),t=hypot(y,x*sin(a)+z*cos(a))
      for(const [dx,r] of points)h=max(h,dx*u+t*r)
    }
    // The shell moves about hub height. Allow 18.5 mm vertical travel
    // at the pivot plus rotation of the wheel's bounding sphere, with
    // 11.5 mrad pitch and 19 mrad roll as independent worst cases.
    h+=.0185*abs(y)+radius*(1-cos(lock/n))
    h+=.0115*radius*hypot(y,z)+.019*radius*hypot(x,y)
    // Cover submillimetre pivot translation in the other two axes.
    planes.push([x*s,y,z,h+.001])
  }
  for(const k of [1,-1]){add(k,0,0);add(0,k,0);add(0,0,k)}
  for(const t of [0,-1,1,-2,2,-3,3,-4,4,-5,5]){
    const a=t*PI/12
    for(let j=0;j<36;j++){
      const b=j*PI/18
      add(sin(a),cos(a)*cos(b),cos(a)*sin(b))
    }
  }
  return planes
}

// Clip a chassis triangle against the swept volume. Checking only the
// three vertices would miss the old, very wide inner wheelhouse panel.
function overlaps(planes,poly){
  for(const [x,y,z,h] of planes){
    const side=p=>p[0]*x+p[1]*y+p[2]*z-h
    let prev=poly.at(-1),d=side(prev)
    const inside=[]
    for(const p of poly){
      const m=side(p)
      if((d>0)!==(m>0))inside.push(p.map((v,i)=>v+(prev[i]-v)*m/(m-d)))
      if(m<=0)inside.push(p)
      prev=p;d=m
    }
    if(!inside.length)return false
    poly=inside
  }
  return true
}

for(let id=14;id<=17;id++){
  const x=id%2?-.982:.982,z=id<16?1.64:-1.64
  const planes=envelope(id)
  const point=k=>[v[k]-x,v[k+1]-.348,v[k+2]-z]
  if(id<16){
    // Positive control. A flat wall at the old 816 mm offset cuts
    // the turning tire even with all its corners beyond the tread.
    const wall=Math.sign(x)*.816-x
    assert(overlaps(planes,[[wall,-.28,-.5],[wall,-.28,.5],[wall,.45,0]]))
  }
  let checked=0
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*stride,b=indices[j+1]*stride,c=indices[j+2]*stride
    if(v[a+7]>=14)continue
    checked++
    const tri=[point(a),point(b),point(c)]
    if(planes.some(([X,Y,Z,h])=>tri.every(([u,w,q])=>u*X+w*Y+q*Z>h)))continue
    assert(!overlaps(planes,tri),
      'Wheel '+id+' intersects part '+v[a+7]+', finish '+v[a+6]+', triangle '+j/3)
  }
  assert(checked>0,'Missing coachwork')
  console.log('Wheel',id,'clears',checked,'chassis triangles')
}
