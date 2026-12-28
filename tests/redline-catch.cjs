// Supplemental engineering checks for the close pass using the modules
// served by SITE. The tests use coarse rim measurements and no film files.
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {chromium}=require('playwright')
const site=new URL(process.env.SITE||'http://127.0.0.1:8241/')
const {sampleTrace,checkTrace}=require('./redline-slip.cjs')
const {frames,validateMotion,validateCatch,challenge,rimMarks,earlyFrames,checkEarly}=require('./redline-catch-checks.cjs')

async function probe({indices,fault=''}){
  const html=await (await fetch('./')).text()
  const app=await (await fetch(html.match(/site\.js\?v=\d+/)[0])).text()
  const {createStage}=await import('./'+app.match(/stage\.js\?v=\d+/)[0])
  const canvas=document.createElement('canvas')
  const W=canvas.width=800,H=canvas.height=352
  // Test-only GLSL substitutions affect the actual isolated pivot, after
  // all original CPU and uniform uploads. The control shader is untouched.
  let substitutions=0
  if(fault){
    const prototype=WebGL2RenderingContext.prototype
    const original=prototype.shaderSource
    prototype.shaderSource=function(shader,source){
      const pivot=/mat2\s+pivotYaw\s*=\s*turn\(wheelSteer\[axle\]\)\s*;/
      if(pivot.test(source)){
        substitutions++
        const expr={stuck:'0.225',invert:'-wheelSteer[axle]',ignored:'0.',tiny:'0.224+0.0001*wheelSteer[axle]'}[fault]
        if(!expr)throw Error('Unknown fault')
        source=source.replace(pivot,'mat2 pivotYaw=turn((axle==0 && shotTime*24.>283.5 && shotTime*24.<287.5)?('+expr+'):wheelSteer[axle]);')
      }
      return original.call(this,shader,source)
    }
  }
  const stage=createStage(canvas),gl=canvas.getContext('webgl2')
  const programs=new WeakMap(),names=new WeakMap(),locate=gl.getUniformLocation.bind(gl)
  gl.getUniformLocation=(program,name)=>{
    const location=locate(program,name)
    if(location){names.set(location,name);programs.set(location,program)}
    return location
  }
  if(!await stage.select(3))throw Error('Selection failed')
  const url=performance.getEntriesByType('resource').find(r=>r.name.includes('redline-motion.js')).name
  const {redlineMotion,redlineFan}=await import(url)
  const assisted=typeof redlineFan==='function'
  if(fault&&!substitutions)throw Error('Pivot GLSL mutation did not attach')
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
      original(location,data,...rest)
      if(key==='wheelSpin'&&names.get(location)===key)
        seen.upload=Array.from(gl.getUniform(programs.get(location),location))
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
  function visibleRim(p){
    // Connected components in the same bottom-up pass-5 material and
    // part buffer. Finish 9 gives the actual projected center-lock row.
    let count=0,hx=0,hy=0
    const face=new Uint8Array(W*H)
    for(let k=0;k<W*H;k++){
      if(p[4*k]!==1||p[4*k+2]!==14)continue
      const finish=p[4*k+1]
      if(finish===4)face[k]=1
      if(finish===9){count++;hx+=k%W;hy+=H-1-Math.floor(k/W)}
    }
    if(!count)return {chord:0,area:0,x:-1,y:-1,hub:null}
    hx/=count;hy/=count
    const row=Math.round(hy)
    let best={area:0,chord:0,x:-1,y:-1}
    for(let k=0;k<W*H;k++)if(face[k]){
      const q=[k]
      face[k]=0
      let area=0,xs=0,ys=0,lo=W,hi=-1
      while(q.length){
        const a=q.pop(),x=a%W,y=H-1-Math.floor(a/W)
        xs+=x;ys+=y;area++
        if(y===row){lo=Math.min(lo,x);hi=Math.max(hi,x)}
        for(const d of [-W-1,-W,-W+1,-1,1,W-1,W,W+1]){
          const n=a+d
          if(face[n]&&Math.abs(n%W-x)<=1){q.push(n);face[n]=0}
        }
      }
      if(area>best.area)best={area,chord:Math.max(0,hi-lo+1),x:xs/area,y:ys/area}
    }
    return {...best,hub:[hx,hy]}
  }
  function wheelChanges(a,b,id){
    let n=0
    for(let k=0;k<a.length;k+=4)if((a[k+2]===id||b[k+2]===id)&&(a[k+1]!==b[k+1]||a[k+2]!==b[k+2]))n++
    return n
  }
  const rows=[],catchRows=[],widths=[],influence=[],rims=[],early=[],earlyInfluence=[]
  for(const frame of indices){
    const m=redlineMotion(frame/24),p=draw(frame)
    for(const key of ['wheelSpin','wheelSteer']){
      if(!seen[key]||seen[key].length!==m[key].length||
         seen[key].some((v,j)=>Math.fround(v)!==Math.fround(m[key][j])))
        throw Error('Motion upload mismatch '+key+' at '+frame)
    }
    const sideSample=t=>{
      const q=redlineMotion(t)
      return {car:q.car,yaw:q.yaw,spin:q.wheelSpin}
    }
    const before=sideSample(frame/24-1/240),after=sideSample(frame/24+1/240)
    if(seen.upload?.length!==4)throw Error('Missing wheel spin uniform at '+frame)
    const sample={frame,upload:seen.upload,spin:m.wheelSpin,steer:m.wheelSteer,car:m.car,yaw:m.yaw,before,after}
    if(frame<276){
      early.push(sample)
      if(frame===108||frame===156){
        const index=frame===108?0:1
        for(const key of ['wheelSpin','wheelSteer']){
          const value=key==='wheelSpin'?m[key][index]+.37:0
          const changed=wheelChanges(p,draw(frame,{key,index,value}),14+index)
          if(key==='wheelSpin'&&(seen.upload[index]!==Math.fround(value)||seen.upload[index]===sample.upload[index]))
            throw Error('Front phase mutation did not reach GPU at '+frame)
          if(!changed)throw Error('Missing early '+key+' influence at '+frame)
          earlyInfluence.push({frame,key,changed})
        }
        if(!draw(frame).every((v,i)=>v===p[i]))throw Error('Unstable early draw '+frame)
      }
      continue
    }
    rows.push(sample)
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
    if(assisted&&frame>=284&&frame<=287){
      const entry=visibleRim(p)
      const zero=draw(frame,{key:'wheelSteer',index:0,value:0})
      const inverted=draw(frame,{key:'wheelSteer',index:0,value:-m.wheelSteer[0]})
      rims.push({frame,...entry,zero:visibleRim(zero).chord,inverted:visibleRim(inverted).chord,
        changedNeutral:wheelChanges(p,zero,14),changedInverted:wheelChanges(p,inverted,14)})
      if(!draw(frame).every((v,i)=>v===p[i]))throw Error('Unstable close draw '+frame)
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
  return {url,rows,catchRows,widths,influence,assisted,rims,substitutions,early,earlyInfluence}
}

function validateRims(rims){
  assert.deepEqual(rims.map(r=>r.frame),[284,285,286,287])
  for(const [i,r] of rims.entries()){
    const [,x,w,h]=rimMarks[i]
    const refArea=w*h*Math.PI/4
    assert(r.hub&&Math.abs(r.x-x)<11&&Math.abs(r.y-r.hub[1])<4,'rim center '+r.frame)
    assert(Math.abs(r.chord-w)<=6,'rim chord '+r.frame)
    assert(r.area>.68*refArea&&r.area<1.08*refArea,'rim area '+r.frame)
    assert(r.changedNeutral>100&&r.changedInverted>100,'rim ignored steering '+r.frame)
    assert(r.chord>r.zero+3&&r.chord>r.inverted+6,'rim steering response '+r.frame)
  }
  assert(rims[0].chord-rims[3].chord>10&&rims[0].area>rims[3].area*1.23,'rim change')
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
    const {url,rows,catchRows,widths,influence,assisted,rims,early,earlyInfluence}=
      await page.evaluate(probe,{indices:[...earlyFrames,...frames]})
    await Promise.all(pending)
    assert.deepEqual(errors,[])
    for(const name of ['stage.js','redline.js','redline-motion.js','redline-car.js'])
      assert(Object.keys(assets).some(k=>k.split('?')[0]===name),'Missing '+name)
    const peak=validateMotion(rows,assisted)
    peak.earlyRollError=checkEarly(early)
    Object.assign(peak,checkTrace(await page.evaluate(sampleTrace,url),[...early,...rows]))
    assert.equal(earlyInfluence.length,4)
    validateCatch(catchRows)
    const rejected=challenge(rows,catchRows,assisted)
    const shaderMutants=[]
    if(assisted){
      console.log('Unmodified native WebGL rims',rims)
      validateRims(rims)
      for(const fault of ['stuck','invert','ignored','tiny']){
        const child=await browser.newPage({viewport:{width:800,height:352}})
        try{
          const problems=[]
          child.on('pageerror',e=>problems.push(String(e)))
          await child.goto(new URL('site.css',site).href)
          const result=await child.evaluate(probe,{indices:[276,312,284,285,286,287],fault})
          assert.deepEqual(problems,[])
          assert(result.assisted&&result.substitutions>0)
          assert.deepEqual(result.influence,influence,'Outside-patch influences changed')
          assert.throws(()=>validateRims(result.rims),/rim (center|chord|area|ignored|steering|change)/)
          shaderMutants.push({fault,rims:result.rims,substitutions:result.substitutions})
        }finally{await child.close()}
      }
    }
    const steeringDegrees=rows.filter(r=>r.frame>=323&&r.frame<=328)
      .map(r=>[r.frame,...r.steer.map(a=>a*180/Math.PI)])
    console.log(JSON.stringify({site:site.href,browser:browser.version(),assets,
      samples:rows.length,earlySamples:early.length,earlyInfluence,assisted,peak,catchRows,steeringDegrees,diagnosticWidths:widths,influence,rejected,rims,shaderMutants},null,2))
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
