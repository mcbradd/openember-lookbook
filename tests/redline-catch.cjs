// Supplemental engineering checks for the close pass. No film, reference
// labels or fitness scores are loaded. Uses the modules served by SITE.
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {chromium}=require('playwright')
const site=new URL(process.env.SITE||'http://127.0.0.1:8241/')
const frames=Array.from({length:61},(_,i)=>276+i).filter(f=>f%12!==7)

function validateMotion(rows){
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
      if(f<=326)assert(angle<0,'Missing negative steering '+j+' at '+f)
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
      assert(Math.hypot(...velocity.map((v,j)=>v-previous.velocity[j]))/step<9.4,
        'Acceleration discontinuity at '+f)
      assert(Math.abs(yawRate-previous.yawRate)/step<4.8,'Yaw discontinuity at '+f)
      for(const [j,w] of rate.entries())
        assert(Math.abs(w-previous.rate[j])/step<180,'Phase discontinuity for '+(14+j)+' at '+f)
    }
    previous={velocity,yawRate,rate,dt}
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

function challenge(rows,catchRows){
  const rejected=[]
  function reject(name,change,reason){
    const copy=structuredClone(rows)
    change(copy)
    assert.throws(()=>validateMotion(copy),reason,name)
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
  },/Missing negative steering/)
  reject('chassis jump',copy=>{copy.find(r=>r.frame===300).car[0]+=1},/Chassis discontinuity/)
  for(const key of ['full','rubber']){
    const copy=structuredClone(catchRows)
    copy.at(-1)[key][0].count=copy.at(-1)[key][1].count+1
    assert.throws(()=>validateCatch(copy),/Wrong screen dominance at 326/)
    rejected.push('lost '+key+' persistence')
  }
  return rejected
}

async function probe(indices){
  const html=await (await fetch('./')).text()
  const app=await (await fetch(html.match(/site\.js\?v=\d+/)[0])).text()
  const {createStage}=await import('./'+app.match(/stage\.js\?v=\d+/)[0])
  const canvas=document.createElement('canvas')
  const W=canvas.width=800,H=canvas.height=352
  const stage=createStage(canvas),gl=canvas.getContext('webgl2')
  const names=new WeakMap(),locate=gl.getUniformLocation.bind(gl)
  gl.getUniformLocation=(program,name)=>{
    const location=locate(program,name)
    if(location)names.set(location,name)
    return location
  }
  if(!await stage.select(3))throw Error('Selection failed')
  const url=performance.getEntriesByType('resource').find(r=>r.name.includes('redline-motion.js')).name
  const {redlineMotion}=await import(url)
  let mutation,seen
  for(const [method,key] of [['uniform4fv','wheelSpin'],['uniform2fv','wheelSteer']]){
    const original=gl[method].bind(gl)
    gl[method]=(location,data,...rest)=>{
      if(names.get(location)===key){
        seen[key]=Array.from(data)
        if(mutation?.key===key){
          data=Array.from(data)
          data[mutation.index]=mutation.value
        }
      }
      return original(location,data,...rest)
    }
  }
  function draw(frame,override){
    const shot=frame/24
    mutation=override
    seen={}
    stage.draw(shot,0,0,5,.65,{shot})
    const pixels=new Uint8Array(W*H*4)
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    if(gl.getError()||gl.isContextLost()||gl.drawingBufferWidth!==W||gl.drawingBufferHeight!==H)
      throw Error('Invalid WebGL draw at '+frame)
    return pixels
  }
  // Use the native, bottom-up ID buffer. The X coordinates are unchanged.
  function fronts(p,rubber){
    const a=[14,15].map(id=>({id,count:0,x:0}))
    for(let i=0;i<p.length;i+=4){
      const wheel=a[p[i+2]-14]
      if(!wheel||p[i]!==1||(rubber&&p[i+1]!==3))continue
      wheel.count++
      wheel.x+=(i/4)%W
    }
    for(const w of a)w.x/=w.count
    return a.sort((l,r)=>l.x-r.x)
  }
  const rows=[],catchRows=[],widths=[],influence=[]
  for(const frame of indices){
    const m=redlineMotion(frame/24),p=draw(frame)
    for(const key of ['wheelSpin','wheelSteer']){
      if(!seen[key]||seen[key].length!==m[key].length||
         seen[key].some((v,j)=>Math.fround(v)!==Math.fround(m[key][j])))
        throw Error('Motion upload mismatch '+key+' at '+frame)
    }
    rows.push({frame,spin:m.wheelSpin,steer:m.wheelSteer,car:m.car,yaw:m.yaw})
    if(frame>=323&&frame<=326)
      catchRows.push({frame,rubber:fronts(p,true),full:fronts(p,false)})
    if(frame===324){
      // Additional width diagnostics only. Use endpoint differences as in
      // the calibration outline convention, never an inclusive pixel count.
      for(const [y,span] of [[191,421],[239,429]]){
        const xs=[]
        for(let x=0;x<W;x++)if(p[4*((H-1-y)*W+x)]===1)xs.push(x)
        if(!xs.length)throw Error('Empty silhouette')
        const actual=xs.at(-1)-xs[0]
        widths.push({y,left:xs[0],right:xs.at(-1),actual,span,errorPct:100*Math.abs(actual-span)/span})
      }
    }
    // A/B draws change exactly one uniform element in this isolated test
    // context. Count only material or silhouette changes on its own wheel.
    if(frame!==276&&frame!==312)continue
    const side=frame===276?0:1
    for(const [key,index] of [['wheelSpin',side],['wheelSpin',side+2],['wheelSteer',side]]){
      const value=key==='wheelSpin'?m[key][index]+.37:0
      const altered=draw(frame,{key,index,value}),id=14+index
      let changed=0
      for(let i=0;i<p.length;i+=4){
        if(p[i+2]!==id&&altered[i+2]!==id)continue
        if(p[i+1]!==altered[i+1]||p[i+2]!==altered[i+2])changed++
      }
      if(!changed)throw Error('No rendered '+key+' influence on wheel '+id)
      influence.push({frame,key,id,changed})
    }
    if(!draw(frame).every((v,i)=>v===p[i]))throw Error('Unstable control draw '+frame)
  }
  return {rows,catchRows,widths,influence}
}

async function run(){
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:800,height:352}})
    const pending=[],assets={},errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('response',r=>{
      if(!r.url().startsWith(site.href)||!new URL(r.url()).pathname.endsWith('.js'))return
      pending.push(r.body().then(bytes=>{
        assets[r.url().slice(site.href.length)]=createHash('sha256').update(bytes).digest('hex')
      }).catch(e=>errors.push(String(e))))
    })
    await page.goto(new URL('site.css',site).href)
    const {rows,catchRows,widths,influence}=await page.evaluate(probe,frames)
    await Promise.all(pending)
    assert.deepEqual(errors,[])
    for(const name of ['stage.js','redline.js','redline-motion.js','redline-car.js'])
      assert(Object.keys(assets).some(k=>k.split('?')[0]===name),'Missing '+name)
    const peak=validateMotion(rows)
    validateCatch(catchRows)
    const rejected=challenge(rows,catchRows)
    const steeringDegrees=rows.filter(r=>r.frame>=323&&r.frame<=328)
      .map(r=>[r.frame,...r.steer.map(a=>a*180/Math.PI)])
    console.log(JSON.stringify({site:site.href,browser:browser.version(),assets,
      samples:rows.length,peak,catchRows,steeringDegrees,diagnosticWidths:widths,influence,rejected},null,2))
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
