// Supplemental motion regressions on the served scene. No source footage
// or fitted camera samples are used to locate the tower in the beauty pass.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const site=process.env.SITE||'http://127.0.0.1:8241/'
const opening=[0,4,10,12,18,24,26,32,36]
const returning=Array.from({length:40},(_,i)=>285+i).filter(f=>f%12!==7)

async function capture({opening,returning}){
  const html=await (await fetch('./')).text()
  const app=await (await fetch(html.match(/site\.js\?v=\d+/)[0])).text()
  const {createStage}=await import('./'+app.match(/stage\.js\?v=\d+/)[0])
  const canvas=document.createElement('canvas')
  canvas.width=800
  canvas.height=352
  const stage=createStage(canvas),gl=canvas.getContext('webgl2')
  if(!await stage.select(3))throw Error('Redline unavailable')
  const url=performance.getEntriesByType('resource').find(e=>e.name.includes('redline-motion.js')).name
  const {redlineMotion,project}=await import(url)
  function read(frame,pass,x,y,w,h){
    if(frame%12===7)throw Error('Reserved frame')
    const shot=frame/24
    stage.draw(shot,0,0,pass,.65,{shot})
    const bytes=new Uint8Array(w*h*4)
    gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    if(gl.isContextLost()||gl.getError())throw Error('Failed read at '+frame)
    return bytes
  }
  const body=opening.map(frame=>{
    const rgba=read(frame,5,0,0,800,352)
    function meanRow(material,part){
      let sum=0,count=0
      for(let i=0;i<rgba.length;i+=4){
        if(rgba[i]===1&&rgba[i+1]===material&&rgba[i+2]===part){
          sum+=351-Math.floor(i/3200)
          count++
        }
      }
      if(count<30)throw Error('Missing part '+part+' at '+frame)
      return sum/count
    }
    return {frame,nose:meanRow(1,5),lamp:meanRow(7,12),wing:meanRow(1,9),
      hub:meanRow(9,14),pitch:redlineMotion(frame/24).suspension[0]}
  })
  // Same stationary axis as the lattice at 420 m. Compare its projection
  // with the independently detected ridge, using pixel-center coordinates.
  const d=-420/Math.hypot(.76823,.64018)
  const tower=returning.map(frame=>{
    const pixels=read(frame,0,60,352-69,146,69)
    const x=project(redlineMotion(frame/24),[d*.76823,65,d*.64018])[0]-.5
    return {frame,x,crop:btoa(String.fromCharCode(...pixels))}
  })
  return {body,tower}
}

function checkLift(body){
  assert.deepEqual(body.map(p=>p.frame),opening)
  const at=f=>body.find(p=>p.frame===f)
  const dy=(part,f)=>at(f)[part]-body[0][part]
  for(const part of ['nose','lamp']){
    assert(dy(part,4)>.5&&dy(part,12)<-5,'Missing launch lift '+part)
    assert(dy(part,18)>1&&dy(part,26)<-3&&dy(part,32)>1,'Missing rebound '+part)
  }
  assert(dy('wing',12)>2&&dy('wing',18)<0,'Wing must pitch opposite the nose')
  for(const f of opening.filter(f=>f<=24))assert(Math.abs(dy('hub',f))<.5,'Moving hub at '+f)
  assert(at(12).pitch>.008&&at(18).pitch<0&&at(26).pitch>0&&at(32).pitch<0,'Pitch sequence')
}

// Isolate narrow red features with a difference of horizontal Gaussians.
// Sum over rows to distinguish a mast from rain, glints and point lights.
function ridge(crop){
  const bytes=Buffer.from(crop,'base64'),w=146,h=69
  assert.equal(bytes.length,w*h*4)
  const v=Float64Array.from({length:w*h},(_,i)=>bytes[4*i]-(bytes[4*i+1]+bytes[4*i+2])/2)
  function blur(sigma){
    const r=Math.round(3*sigma)
    const k=Array.from({length:2*r+1},(_,i)=>Math.exp(-.5*((i-r)/sigma)**2))
    const sum=k.reduce((a,b)=>a+b)
    const out=new Float64Array(v.length)
    for(let x=0;x<w;x++)for(let i=0;i<k.length;i++){
      const a=Math.abs(x+i-r),j=a<w?a:2*w-a-2
      for(let y=0;y<v.length;y+=w)out[y+x]+=v[y+j]*k[i]/sum
    }
    return out
  }
  const fine=blur(1.1)
  const centers=[3.2,5.6,8].map(sigma=>{
    const broad=blur(sigma),scores=new Float64Array(w)
    for(let i=0;i<v.length;i++)scores[i%w]+=Math.max(0,Math.min(29,fine[i]-broad[i])-1)
    let peak=5,mass=0,total=0,other=0
    for(let x=6;x<w-5;x++)if(scores[x]>scores[peak])peak=x
    for(let x=0;x<w;x++){
      if(Math.abs(x-peak)>9)other=Math.max(other,scores[x])
      if(Math.abs(x-peak)<=5){mass+=scores[x];total+=x*scores[x]}
    }
    assert(scores[peak]>150&&scores[peak]-other>80,'Missing or ambiguous tower')
    return 60+total/mass
  })
  assert(Math.max(...centers)-Math.min(...centers)<2.5,'Ambiguous ridge position')
  return centers[1]
}

function checkTower(rows){
  assert.deepEqual(rows.map(r=>r.frame),returning)
  let previous,adjacent=0
  for(const r of rows){
    assert(Math.abs(r.actual-r.x)<1.5,'Tower departs from stationary axis at '+r.frame)
    if(previous&&previous.frame+1===r.frame){
      const dx=r.actual-previous.actual
      assert(dx<0&&dx>-5,'Tower reversal or jump at '+r.frame)
      adjacent++
    }
    previous=r
  }
  assert.equal(adjacent,33)
  assert(rows[0].actual-rows.at(-1).actual>50,'Missing tower travel')
}

async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:800,height:352}})
    await page.goto(new URL('site.css',site).href)
    const {body,tower}=await page.evaluate(capture,{opening,returning})
    checkLift(body)
    const rows=tower.map(({frame,x,crop})=>({frame,x,actual:ridge(crop)}))
    checkTower(rows)
    // Mutate observations to prove both checks reject a plausible failure.
    assert.throws(()=>checkLift(body.map(p=>({...p,nose:body[0].nose}))),/Missing launch lift/)
    const reversed=structuredClone(rows)
    reversed[1].actual=reversed[1].x=rows[0].actual+1
    assert.throws(()=>checkTower(reversed),/Tower reversal/)
    console.log({body,towerSamples:rows.length,travel:rows[0].actual-rows.at(-1).actual,
      maxProjectionError:Math.max(...rows.map(r=>Math.abs(r.actual-r.x)))})
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
