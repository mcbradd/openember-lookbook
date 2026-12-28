// From the checkout root, with Playwright on NODE_PATH. SITE defaults to localhost.
// node tests/orrery.cjs                    Viewer, physics, replay, fallback
// Optional --live-only skips fallback previews. --benchmark times matched GPU readbacks.
// --timing samples four seconds of directed playback. --context isolates loss and restore.
// node tests/orrery.cjs --smoke orrery.mp4  12 pairs at both sizes
// node tests/orrery.cjs --compare orrery.mp4  All 360 frames plus 12 full-size keys
// Comparison requires Python with numpy and OpenCV, plus FFmpeg and FFprobe.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { join } = require('node:path')
const site = process.env.SITE || 'http://127.0.0.1:8241/'
const keys = [0,48,96,132,156,168,180,192,204,228,264,359]
const errors = []

async function open(browser, suffix, fallback=false){
  const page = await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  page.setDefaultTimeout(20000)
  page.on('pageerror', e=>errors.push(e.message))
  page.on('console', m=>{
    if(m.type()==='error'||/GL_INVALID|GL ERROR/.test(m.text()))errors.push(m.text())
  })
  page.on('request', r=>{
    if(/\.(mp4|webm|mov)$|orrery-concept/i.test(new URL(r.url()).pathname))
      errors.push('Unexpected asset request: '+r.url())
  })
  if(fallback)await page.addInitScript(()=>{
    const native = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:native.call(this,type,...args)
    }
  })
  await page.goto(new URL(suffix,site).href)
  await page.waitForSelector(fallback?'#studio.inactive':'#studio.ready')
  assert.equal((await page.locator('#title').innerText()).toLowerCase(),'orrery')
  return page
}

async function setup(page){
  const gpu = await page.evaluate(async()=>{
    const {createStage} = await import('./stage.js?v=33')
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
    const source = gl.shaderSource
    gl.shaderSource=function(shader,code){
      if(code.includes('gl_InstanceID')&&code.includes('vec3 velocity=launch'))
        window.sparkShader=code
      source.call(this,shader,code)
    }
    const stage = createStage(canvas)
    await stage.select(7)
    delete gl.shaderSource
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    window.render = (frame,width=960,pass=0,controls={},energy=.65)=>{
      if(canvas.width!==width){
        canvas.width=width
        canvas.height=width*9/16
      }
      const t=frame/24
      stage.draw(t,0,0,pass,energy,{shot:t,amount:.65,steering:.5,split:.5,...controls})
      if(gl.getError())throw Error('WebGL error on frame '+frame)
      return canvas
    }
    return gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  })
  console.log('Renderer',gpu)
}

async function compare(page,path,smoke){
  const stage=page.locator('#stage')
  let currentSize=0
  const command = [join(__dirname,'orrery-compare.py'),path]
  if(smoke)command.push('--smoke')
  const child = spawn(process.env.PYTHON||'python',command,{stdio:['pipe','inherit','inherit']})
  const done = once(child,'close')
  child.stdin.on('error',e=>errors.push(e.message))
  try{
    for(const frame of smoke?keys:Array.from({length:360},(_,i)=>i)){
      for(const width of keys.includes(frame)?[960,1920]:[960]){
        const height=width*9/16
        if(currentSize!==width){
          // Leave room around the 16:9 frame for the transport and exit button.
          await page.setViewportSize({width:width+16,height:height+160})
          await page.waitForFunction(width=>document.querySelector('#film').width===width,width)
          currentSize=width
        }
        await page.evaluate(frame=>{
          const seek=document.querySelector('#seek')
          seek.value=frame
          seek.dispatchEvent(new Event('input',{bubbles:true}))
        },frame)
        const bytes=await stage.screenshot()
        assert.equal(bytes.readUInt32BE(16),width)
        assert.equal(bytes.readUInt32BE(20),height)
        assert.equal(bytes.toString('ascii',bytes.length-8,bytes.length-4),'IEND')
        const size=Buffer.alloc(4)
        size.writeUInt32LE(bytes.length)
        await new Promise((resolve,reject)=>child.stdin.write(Buffer.concat([size,bytes]),
          err=>err?reject(err):resolve()))
      }
      if(!smoke&&frame%60===0)console.log('Captured frame',frame)
    }
  }finally{
    child.stdin.end()
  }
  assert.equal((await done)[0],0)
}

async function replay(page){
  const result = await page.evaluate(()=>{
    const frame = (...args)=>{
      const canvas=render(...args)
      const gl=canvas.getContext('webgl2')
      const pixels=new Uint8Array(canvas.width*canvas.height*4)
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      if(gl.getError())throw Error('Readback failed')
      return pixels
    }
    const difference = (a,b,start=0,end=960)=>{
      let sum=0,changed=0
      for(let y=0;y<540;y++)for(let x=start;x<end;x++){
        const i=(y*960+x)*4
        const delta=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
        sum+=delta
        if(delta)changed++
      }
      return {changed,mae:sum/(3*540*(end-start))}
    }
    const start=frame(0), before=frame(359), end=frame(360), after=frame(1)
    const center=frame(180), interior=frame(96)
    const split=frame(96,960,3), clay=frame(96,960,1)
    const effects=frame(96,960,2), mesh=frame(96,960,4)
    const orbit=frame(96,960,0,{yaw:.45,pitch:-.16})
    const amount=difference(frame(96,960,0,{amount:0}),frame(96,960,0,{amount:1}))
    const steering=difference(frame(96,960,0,{steering:0}),frame(96,960,0,{steering:1}))
    const energy=difference(frame(96,960,0,{},0),frame(96,960,0,{},1))
    const tap=difference(interior,frame(96,960,0,{tap:{x:.5,y:.5,time:3.86}}))
    frame(220,1920)
    return {
      closure:difference(start,end),backwards:difference(before,frame(359)),
      resize:difference(interior,frame(96)),reset:difference(start,frame(0)),
      pre:difference(before,end),post:difference(start,after),
      transit:difference(start,center),orbit:difference(interior,orbit),
      clay:difference(interior,clay),effects:difference(interior,effects),
      mesh:difference(interior,mesh),amount,steering,energy,tap,
      splitLeft:difference(clay,split,0,478),splitRight:difference(interior,split,482)
    }
  })
  console.log('Stage',result)
  for(const name of ['closure','backwards','resize','reset'])assert.equal(result[name].changed,0,name)
  for(const name of ['transit','orbit','clay','effects','mesh','amount','steering','energy','tap'])
    assert(result[name].changed>100,name)
  assert(result.pre.changed>100&&result.post.changed>100)
  assert(result.pre.mae/result.post.mae>.5&&result.pre.mae/result.post.mae<2)
  assert(result.splitLeft.mae<.1&&result.splitRight.mae<.1)
}

async function physics(page){
  const result=await page.evaluate(async bench=>{
    const {sparkState}=await import('./orrery-observatory.js?v=1')
    const gl=document.createElement('canvas').getContext('webgl2')
    const program=gl.createProgram()
    // Probe the submitted vertex shader with its own uniforms and instance IDs.
    const vertex=sparkShader.replace('void main(){',`
      out vec3 probePosition,probeVelocity,probeMoon,probeEye,probeProjection,probeParticle;
      void main(){`).replace('vec2 projected=',`
      probePosition=pos;
      probeVelocity=velocity;
      vec4 sparkClip=project(pos);
      probeParticle=sparkClip.xyz/sparkClip.w;
      probeMoon=moonCenter();
      probeEye=eye();
      vec4 clip=project(probeMoon);
      probeProjection=clip.xyz/clip.w;
      vec2 projected=`)
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,
      '#version 300 es\nprecision highp float;out vec4 color;void main(){color=vec4(0.);}']]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,code)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
    }
    gl.transformFeedbackVaryings(program,['probePosition','probeVelocity','probeMoon',
      'probeEye','probeProjection','probeParticle'],gl.INTERLEAVED_ATTRIBS)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const uniform=name=>gl.getUniformLocation(program,name)
    gl.uniform2f(uniform('resolution'),1920,1080)
    gl.uniform4f(uniform('framing'),0,0,1,1)
    gl.enable(gl.RASTERIZER_DISCARD)
    const buffer=gl.createBuffer()
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buffer)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer)
    const stride=18*144
    function extract(times,batch){
      const data=new Float32Array(times.length*stride)
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,data.byteLength,gl.STREAM_READ)
      if(batch)gl.beginTransformFeedback(gl.POINTS)
      times.forEach((t,i)=>{
        gl.uniform1f(uniform('time'),t)
        if(!batch)gl.beginTransformFeedback(gl.POINTS)
        gl.drawArraysInstanced(gl.POINTS,0,1,144)
        if(!batch){
          gl.endTransformFeedback()
          gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,data,i*stride,stride)
        }
      })
      if(batch){
        gl.endTransformFeedback()
        gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,data)
      }
      if(gl.getError())throw Error('Transform feedback failed')
      return data
    }
    const times=[0,.001,1.6,3.1,7.5,12.2,14.999,15]
    const data=extract(times,true)
    const error={position:0,velocity:0,acceleration:0,seam:0,signs:0,slope:0}
    const max=(name,d)=>error[name]=Math.max(error[name],Math.abs(d))
    for(const [j,t] of times.entries()){
      for(let i=0;i<144;i++){
        const state=sparkState(i,t)
        const offset=j*stride+i*18
        const before=sparkState(i,t-.0001),after=sparkState(i,t+.0001)
        for(let k=0;k<3;k++){
          const v=state.velocity[k]
          const accel=(k===1?-.12:0)-1.35*v
          max('position',data[offset+k]-state.position[k])
          max('velocity',data[offset+3+k]-v)
          if(Math.abs(v)>.0001&&data[offset+3+k]*v<=0)error.signs++
          // Rebirth resets position and velocity while the spark is invisible.
          if(after.age<before.age)continue
          max('velocity',(after.position[k]-before.position[k])/.0002-v)
          max('acceleration',(after.velocity[k]-before.velocity[k])/.0002-accel)
        }
      }
    }
    for(let i=0;i<stride;i++){
      max('seam',data[i]-data[data.length-stride+i])
      const spark=Math.floor(i/18)
      if(sparkState(spark,.001).age<sparkState(spark,14.999).age)continue
      const slope=(data[stride+i]-data[i])/.001
      const prior=(data[data.length-stride+i]-data[data.length-2*stride+i])/.001
      max('slope',slope-prior)
    }
    const transit=4*stride
    const moon=Array.from(data.slice(transit+6,transit+9))
    const eye=Array.from(data.slice(transit+9,transit+12))
    const projection=Array.from(data.slice(transit+12,transit+15))
    const alignment=moon.reduce((sum,x,k)=>sum+x*eye[k],0)/Math.hypot(...moon)/Math.hypot(...eye)
    let benchmark
    if(bench){
      const frames=Array.from({length:360},(_,i)=>i/24)
      const measure=batch=>{
        const start=performance.now()
        const pixels=extract(frames,batch)
        return {pixels,ms:performance.now()-start}
      }
      const sequential=measure(false),batched=measure(true)
      if(!batched.pixels.every((x,i)=>x===sequential.pixels[i]))throw Error('Mismatched extraction')
      benchmark={frames:360,sparksPerFrame:144,floatsPerSpark:18,
        sequentialMs:sequential.ms,batchedMs:batched.ms}
    }
    return {error,moon,eye,projection,alignment,benchmark}
  },process.argv.includes('--benchmark'))
  console.log('Physics',result)
  for(const name of ['position','velocity','acceleration','seam'])assert(result.error[name]<.0001,name)
  assert(result.error.slope<.01&&result.error.signs===0)
  assert(result.alignment>.99999&&Math.hypot(...result.eye)>Math.hypot(...result.moon))
  assert(Math.hypot(...result.projection.slice(0,2))<.0001)
}

async function viewer(page){
  const seek=page.locator('#seek'), roll=page.locator('#roll')
  const shot=async()=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    return page.locator('#stage').screenshot()
  }
  assert.equal(await roll.getAttribute('aria-label'),'Play shot')
  assert.equal(await seek.getAttribute('max'),'360')
  assert.equal(await seek.inputValue(),'0')
  const start=await shot()
  assert.equal(await seek.inputValue(),'0')
  await seek.press('End')
  assert.equal(await seek.inputValue(),'360')
  assert.deepEqual(await shot(),start,'On-screen closure')
  await seek.press('ArrowLeft')
  assert.equal(await seek.inputValue(),'359')
  const last=await shot()
  assert.notDeepEqual(last,start)
  await seek.press('Home')
  await seek.press('End')
  await seek.press('ArrowLeft')
  assert.deepEqual(await shot(),last,'Backward seek')
  await roll.click()
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)<120)
  assert.equal(await roll.getAttribute('aria-label'),'Pause shot')
  await roll.click()
  const paused=await seek.inputValue()
  const still=await shot()
  assert.equal(await seek.inputValue(),paused)
  assert.deepEqual(await shot(),still)
  const track=await seek.boundingBox()
  await page.mouse.move(track.x+track.width*.25,track.y+track.height/2)
  await page.mouse.down()
  await page.mouse.move(track.x+track.width*.5,track.y+track.height+20)
  await page.mouse.up()
  assert(Math.abs(Number(await seek.inputValue())-180)<=1)
  const transit=await shot()
  assert.notDeepEqual(transit,start)
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>{
    const c=document.querySelector('#film')
    return c.width<390&&c.height>180&&Math.abs(c.width/c.height-16/9)<.02
  })
  assert(await roll.isVisible()&&await seek.isVisible())
  await page.setViewportSize({width:1280,height:720})
  await page.waitForFunction(()=>document.querySelector('#film').width>900)
  assert.deepEqual(await shot(),transit,'Resize and return')
  console.log('Reduced motion, seek, loop, pause, drag and resize passed')
}

async function playback(page){
  await page.setViewportSize({width:1936,height:1240})
  await page.waitForFunction(()=>document.querySelector('#film').width===1920)
  const timing=await page.evaluate(async()=>{
    const seek=document.querySelector('#seek')
    const roll=document.querySelector('#roll')
    const canvas=document.querySelector('#film')
    seek.value=0
    seek.dispatchEvent(new Event('input',{bubbles:true}))
    const frames=[],gaps=[]
    roll.click()
    const start=performance.now()
    let now=start
    while(now-start<4000){
      const next=await new Promise(requestAnimationFrame)
      gaps.push(next-now)
      now=next
      frames.push(seek.valueAsNumber)
    }
    roll.click()
    const elapsed=(now-start)/1000
    const unique=new Set(frames)
    return {width:canvas.width,height:canvas.height,elapsed,refreshes:frames.length,
      distinctFrames:unique.size,first:frames[0],last:frames.at(-1),
      unobserved:frames.at(-1)-frames[0]+1-unique.size,
      p95Ms:gaps.sort((a,b)=>a-b)[Math.floor(.95*gaps.length)]}
  })
  console.log('Directed playback, browser animation callbacks',timing)
  assert.equal(timing.width,1920)
  assert.equal(timing.height,1080)
  assert(Math.abs(timing.last/24-timing.elapsed)<.25)
}

async function contextRestore(page){
  const pixels=()=>page.evaluate(()=>{
    document.querySelector('#intensity').dispatchEvent(new Event('input',{bubbles:true}))
    return document.querySelector('#film').toDataURL()
  })
  const original=await pixels()
  await page.evaluate(()=>{
    const canvas=document.querySelector('#film')
    const ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    canvas.addEventListener('webglcontextlost',()=>window.lost=true,{once:true})
    canvas.addEventListener('webglcontextrestored',()=>window.restored=true,{once:true})
    window.restoreContext=()=>ext.restoreContext()
    ext.loseContext()
  })
  await page.waitForFunction(()=>window.lost&&document.querySelector('#studio.inactive'))
  await page.evaluate(()=>window.restoreContext())
  await page.waitForFunction(()=>window.restored&&document.querySelector('#studio.ready'))
  const same=original===await pixels()
  const code=await page.evaluate(()=>document.querySelector('#film').getContext('webgl2').getError())
  console.log('Context restored, matching pixels',same,'GL error',code,'console',errors)
  assert.equal(code,0)
  assert(same,'Restored canvas changed')
}

async function gallery(browser){
  const page=await open(browser,'#orrery')
  await contextRestore(page)
  if(process.argv.includes('--context'))return
  const stage=page.locator('#stage')
  assert.equal(await page.locator('#toggle').getAttribute('aria-label'),'Resume motion')
  assert.equal(await page.locator('#strip button').nth(7).getAttribute('aria-current'),'true')
  await page.click('#inspect')
  assert.equal(await page.locator('#lab .labLinks a:visible').count(),2)
  await page.click('#back')
  await page.click('#explore')
  const initial=await stage.screenshot()
  const area=await stage.boundingBox()
  await page.mouse.move(area.x+area.width*.53,area.y+area.height*.45)
  await page.mouse.down()
  await page.mouse.move(area.x+area.width*.6,area.y+area.height*.4,{steps:3})
  await page.mouse.up()
  assert.notDeepEqual(await stage.screenshot(),initial,'Paused orbit')
  await page.click('#switchMode')
  for(const pass of [1,2,4,3,0]){
    await page.click('[data-pass="'+pass+'"]')
    assert.equal(await page.evaluate(()=>document.querySelector('#film').getContext('webgl2').getError()),0)
  }
  await page.click('#switchMode')
  await page.locator('#amount').press('End')
  assert.equal(await page.locator('#amountValue').textContent(),'100%')
  await page.click('#restore')
  assert.equal(await page.locator('#amountValue').textContent(),'65%')
  assert.deepEqual(await stage.screenshot(),initial,'Restore')
  await page.close()
  if(process.argv.includes('--live-only'))return
  const fallback=await open(browser,'#orrery',true)
  assert(await fallback.locator('#toggle').isHidden())
  assert(await fallback.locator('#sequence').isHidden())
  await fallback.click('#inspect')
  for(const pass of [1,2,0]){
    await fallback.click('[data-pass="'+pass+'"]')
    await fallback.waitForFunction(pass=>{
      const poster=document.querySelector('#poster')
      return poster.naturalWidth>0&&poster.src.includes('orrery-pass'+pass+'.webp')
    },pass)
  }
  await fallback.close()
  console.log('Gallery, paused orbit, passes, restore and still fallback passed')
}

async function main(){
  const args = ['--enable-gpu','--ignore-gpu-blocklist']
  if(process.platform==='win32')args.push('--use-angle=d3d11')
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true,args})
  try{
    const mode=process.argv[2]
    if(mode==='--context'){
      await gallery(browser)
    }else if(mode==='--smoke'||mode==='--compare'){
      const page=await open(browser,'?shot=orrery')
      await compare(page,process.argv[3]||'orrery.mp4',mode==='--smoke')
    }else{
      const page=await open(browser,'?shot=orrery')
      await setup(page)
      await replay(page)
      await physics(page)
      await viewer(page)
      if(process.argv.includes('--timing'))await playback(page)
      await page.close()
      await gallery(browser)
    }
    assert.deepEqual(errors,[])
    console.log('Orrery checks passed')
  }finally{
    await browser.close()
  }
}

main().catch(e=>{console.error(e);process.exitCode=1})
