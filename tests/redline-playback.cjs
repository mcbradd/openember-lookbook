// Observe scheduled audio and the shotTime uniform without modifying the scene.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const site=process.env.SITE||'http://127.0.0.1:8241/'
const out=process.env.EVIDENCE||'.git/qa/redline-playback'
const pcmHash='840a5368db407d822c7369eb2385d8d39ec9e4eeb1473a721f9e412daa67c94e'
fs.mkdirSync(out,{recursive:true})

async function open(browser,width,height,touch=false,reduced=true){
  const page=await browser.newPage({
    viewport:{width,height},hasTouch:touch,isMobile:touch,
    deviceScaleFactor:touch?2:1,reducedMotion:reduced?'reduce':'no-preference'
  })
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{
    if(/GL_INVALID|GL ERROR|Using the still edition/.test(message.text()))errors.push(message.text())
  })
  page.setDefaultTimeout(20000)
  await page.addInitScript(()=>{
    const trace=window.trace={starts:[],stops:[],frames:[],orbit:[0,0]}
    const nodes=new WeakMap()
    const start=AudioBufferSourceNode.prototype.start
    const stop=AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.start=function(when,offset){
      start.apply(this,arguments)
      const id=trace.starts.length
      nodes.set(this,id)
      trace.starts.push({when,offset,at:this.context.currentTime})
      window.active=this
    }
    AudioBufferSourceNode.prototype.stop=function(){
      stop.apply(this,arguments)
      trace.stops.push({id:nodes.get(this),at:this.context.currentTime})
      if(window.active===this)window.active=null
    }
    const gl=WebGL2RenderingContext.prototype
    const get=gl.getUniformLocation, one=gl.uniform1f, two=gl.uniform2f
    const uniforms=new WeakMap()
    gl.getUniformLocation=function(program,name){
      const location=get.call(this,program,name)
      if(location)uniforms.set(location,name)
      return location
    }
    gl.uniform2f=function(location,x,y){
      if(uniforms.get(location)==='orbit')trace.orbit=[x,y]
      two.call(this,location,x,y)
    }
    gl.uniform1f=function(location,time){
      if(uniforms.get(location)==='shotTime'&&time!==trace.time){
        trace.time=time
        const node=window.active
        const sample={time,now:performance.now(),width:this.drawingBufferWidth,height:this.drawingBufferHeight}
        if(node){
          const id=nodes.get(node), {when,offset}=trace.starts[id]
          const output=node.context.getOutputTimestamp()
          Object.assign(sample,{id,output,context:node.context.currentTime,
            estimated:offset+output.contextTime-when})
        }
        trace.frames.push(sample)
      }
      one.call(this,location,time)
    }
  })
  const hit=async selector=>{
    if(!touch)return page.click(selector)
    // Separate touch gestures so Chromium does not merge rapid taps.
    await page.waitForTimeout(550)
    await page.tap(selector)
  }
  return {page,errors,hit}
}

async function layout(browser,width,height,touch){
  const {page,errors,hit}=await open(browser,width,height,touch)
  const requests=[]
  page.on('request',r=>{if(r.url().includes('redline.wav'))requests.push(r.url())})
  await page.goto(site+'?shot=redline')
  await page.waitForSelector('#studio.cinema.ready')
  assert.equal(await page.getAttribute('#roll','aria-label'),'Play shot')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  assert.equal(await page.textContent('#sound'),'Sound on')
  assert.equal(await page.inputValue('#seek'),'0')
  assert.equal(await page.getAttribute('#seek','max'),'360')
  assert.equal(await page.getAttribute('#seek','step'),'1')
  const rects=await page.evaluate(()=>Object.fromEntries(
    ['film','exit','transport','roll','seek','counter','sound','again'].map(id=>[id,document.getElementById(id).getBoundingClientRect().toJSON()])))
  const {film,transport,exit}=rects
  assert(Math.abs(film.width-film.height*25/11)<.1)
  assert(film.bottom<transport.top&&exit.bottom<transport.top)
  if(width<height||height>560)assert(film.top>exit.bottom)
  for(const rect of Object.values(rects))assert(rect.top>=0&&rect.left>=0&&rect.right<=width&&rect.bottom<=height)
  for(const id of ['roll','seek','counter','sound','again']){
    assert(rects[id].left>=transport.left&&rects[id].right<=transport.right)
  }
  await page.screenshot({path:path.join(out,'shot-'+width+'.png'),scale:'css'})
  await page.focus('#seek')
  await page.keyboard.press('End')
  assert.equal(await page.textContent('#counter'),'15.00 s')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.inputValue('#seek'),'359')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.inputValue('#seek'),'360')
  await page.keyboard.press('Home')
  if(touch){
    const session=await page.context().newCDPSession(page)
    const swipe=async(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
    const x=film.x+film.width*.4,y=film.y+film.height*.5
    await swipe('touchStart',x,y)
    await swipe('touchMove',x+50,y+18)
    await swipe('touchEnd')
    await hit('#seek')
    assert(Math.abs(Number(await page.inputValue('#seek'))-180)<=1)
  }else{
    await page.mouse.move(width*.45,height*.5)
    await page.mouse.down()
    await page.mouse.move(width*.6,height*.5,{steps:3})
    await page.mouse.up()
  }
  assert(await page.evaluate(()=>trace.orbit[0]!==0))
  assert.deepEqual(requests,[])
  await hit('#again')
  await page.waitForFunction(()=>trace.orbit[0]===0&&window.active)
  assert.equal(await page.evaluate(()=>trace.starts[0].offset),0)
  assert.deepEqual(await page.evaluate(()=>trace.orbit),[0,0])
  await hit('#sound')
  await hit('#again')
  assert.equal(await page.textContent('#sound'),'Sound off')
  await page.waitForFunction(()=>trace.time>0)
  await hit('#exit')
  assert.equal(await page.textContent('#sequence'),'Play shot')
  await hit('#sequence')
  assert.equal(await page.textContent('#sound'),'Sound off')
  assert.equal(await page.evaluate(()=>trace.starts.length),1)
  await page.keyboard.press('Escape')
  assert(await page.isVisible('#explore'))
  assert.equal(await page.evaluate(()=>document.querySelector('#film').getContext('webgl2').getError()),0)
  assert.equal(requests.length,1)
  if(touch){
    await hit('#sequence')
    await hit('#roll')
    const sound=page.locator('#sound')
    const color=await sound.evaluate(el=>getComputedStyle(el).color)
    const bounds=await sound.boundingBox()
    await page.focus('#seek')
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowRight')
    await hit('#sound')
    await page.waitForFunction(()=>window.active&&trace.time>0)
    assert.equal(await page.evaluate(()=>trace.starts[1].offset),1/24)
    assert.equal(await page.textContent('#sound'),'Sound on')
    assert.notEqual(await sound.evaluate(el=>getComputedStyle(el).color),color)
    assert.deepEqual(await sound.boundingBox(),bounds)
    assert.equal(await page.getAttribute('#roll','aria-label'),'Pause shot')
    const before=await page.evaluate(()=>trace.time)
    await hit('#sound')
    assert.equal(await page.textContent('#sound'),'Sound off')
    assert.equal(await sound.evaluate(el=>getComputedStyle(el).color),color)
    assert.equal(await page.evaluate(()=>window.active),null)
    await page.waitForFunction(t=>trace.time>t,before)
    assert.equal(await page.getAttribute('#roll','aria-label'),'Pause shot')
  }
  assert.deepEqual(errors,[])
  await page.close()
  return {width,height,touch,rects}
}

async function sound(browser){
  const {page,errors,hit}=await open(browser,1024,640,false,false)
  const assets={}
  const reads=[]
  page.on('response',response=>{
    const url=new URL(response.url())
    if(!/\.(css|js|wav)$/.test(url.pathname))return
    const key=path.basename(url.pathname)+url.search
    if(!assets[key])reads.push(response.body().then(bytes=>{
      assets[key]=createHash('sha256').update(bytes).digest('hex')
    }))
  })
  const trace=()=>page.evaluate(()=>window.trace)
  const seek=frame=>page.locator('#seek').evaluate((el,value)=>{
    el.value=value
    el.dispatchEvent(new Event('input'))
  },frame)
  const waitSource=id=>page.waitForFunction(n=>trace.starts.length===n&&!!window.active,id)
  await page.goto(site+'?shot=redline')
  await page.waitForSelector('#studio.cinema.ready')
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>2)
  await page.waitForFunction(()=>window.active||document.querySelector('#sound').textContent==='Play sound')
  if(!await page.evaluate(()=>window.active)){
    assert.equal(await page.textContent('#sound'),'Play sound')
    await hit('#sound')
  }
  await waitSource(1)
  const decoded=await page.evaluate(async()=>{
    const buffer=active.buffer
    const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
    const pcm=new Int16Array(2*buffer.length)
    // Chromium maps +32767 to +1 and -32768 to -1.
    const sample=v=>Math.round(v*(v>0?32767:32768))
    for(let i=0;i<buffer.length;i++){
      pcm[i*2]=sample(left[i])
      pcm[i*2+1]=sample(right[i])
    }
    const digest=await crypto.subtle.digest('SHA-256',pcm)
    return {length:buffer.length,rate:buffer.sampleRate,channels:buffer.numberOfChannels,
      hash:[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')}
  })
  assert.deepEqual(decoded,{length:481333,rate:32000,channels:2,hash:pcmHash})
  await hit('#roll')
  assert.equal((await trace()).stops.length,1)
  await seek(168)
  await hit('#roll')
  await waitSource(2)
  assert.equal((await trace()).starts[1].offset,7)
  await page.evaluate(()=>{
    const until=performance.now()+310
    while(performance.now()<until){}
  })
  await page.waitForFunction(()=>trace.time>7.3)
  await seek(96)
  assert.equal((await trace()).stops.length,2)
  await hit('#roll')
  await waitSource(3)
  assert.equal((await trace()).starts[2].offset,4)
  await page.setViewportSize({width:800,height:550})
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  assert.equal((await trace()).stops.length,3)
  await page.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  assert.equal(await page.getAttribute('#roll','aria-label'),'Play shot')
  await hit('#again')
  await waitSource(4)
  assert.equal((await trace()).starts[3].offset,0)
  await page.evaluate(()=>document.querySelector('[data-open=reel]').click())
  assert.equal((await trace()).stops.length,4)
  const reel=page.locator('#reel video')
  assert.equal(await reel.evaluate(video=>video.muted),false)
  await reel.evaluate(video=>video.muted=true)
  await page.keyboard.press('Escape')
  await page.evaluate(()=>document.querySelector('[data-open=reel]').click())
  assert.equal(await reel.evaluate(video=>video.muted),true)
  await page.keyboard.press('Escape')
  await seek(360)
  await hit('#roll')
  await page.waitForFunction(()=>trace.starts.length===5&&active.loop&&trace.time<2)
  await hit('#roll')
  const tail=await trace()
  assert.equal(tail.starts[4].offset,15)
  assert(tail.stops[4].at-tail.starts[4].when>=481333/32000-15)
  assert(Number(await page.inputValue('#seek'))<72)
  await hit('#again')
  await waitSource(6)
  await page.evaluate(()=>location.hash='ashfall')
  await page.waitForSelector('#studio.ready:not(.cinema)')
  assert.equal((await trace()).stops.length,6)
  await hit('#sequence')
  assert.equal(await page.getAttribute('#seek','max'),'240')
  assert(!await page.isVisible('#sound'))
  await hit('#exit')
  await page.goto(site+'?shot=redline#redline')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.waitForSelector('#studio.ready:not(.cinema)')
  await hit('#sequence')
  await waitSource(1)
  await page.waitForFunction(()=>active?.loop&&trace.frames.some(f=>f.estimated>481333/32000&&f.time<2),null,{timeout:30000})
  const full=await trace()
  assert.equal(full.starts[0].offset,0)
  const samples=full.frames.filter(f=>f.output?.contextTime>0&&f.estimated>=0&&f.estimated<15&&f.time<15)
  const offsets=samples.map(f=>Math.abs(f.time-f.estimated)*1000)
  assert(offsets.length>0)
  const maximum=Math.max(...offsets)
  assert(maximum<1000/24,'Estimated offset '+maximum+' ms')
  assert(Number(await page.inputValue('#seek'))<72)
  assert.equal(full.stops.length,0)
  await hit('#sound')
  await hit('#sound')
  await waitSource(2)
  assert((await trace()).starts[1].offset<3)
  assert.deepEqual(errors,[])
  await Promise.all(reads)
  assert(Object.keys(assets).some(name=>name.split('?')[0]==='redline-post.js'),'Missing exposure module digest')
  assert(Object.keys(assets).some(name=>name.split('?')[0]==='redline-rain.js'),'Missing rain module digest')
  await page.close()
  return {assets,decoded,tail,full,estimatedOffsetMs:{count:offsets.length,maximum}}
}

async function failedLoad(browser){
  const {page,errors,hit}=await open(browser,800,550)
  await page.addInitScript(()=>{
    const resume=AudioContext.prototype.resume
    const timeout=window.setTimeout
    AudioContext.prototype.resume=function(){
      AudioContext.prototype.resume=resume
      window.setTimeout=(fn,delay,...args)=>{
        if(delay!==15000)return timeout(fn,delay,...args)
        window.setTimeout=timeout
        return timeout(fn,100,...args)
      }
      return new Promise(()=>{})
    }
  })
  let release
  const pending=new Promise(resolve=>{release=resolve})
  await page.route('**/redline.wav*',async route=>{
    await pending
    await route.fulfill({status:503})
  })
  await page.goto(site+'?shot=redline')
  await page.waitForSelector('#studio.cinema.ready')
  await hit('#roll')
  await page.waitForFunction(()=>document.querySelector('#sound').textContent==='Retry sound')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
  assert.equal(await page.evaluate(()=>trace.starts.length),0)
  await hit('#roll')
  await hit('#sound')
  await hit('#roll')
  release()
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(()=>trace.starts.length),0)
  await hit('#sound')
  await hit('#again')
  await page.waitForSelector('#sound[aria-pressed=false]')
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>2)
  await hit('#sound')
  await page.waitForFunction(()=>document.querySelector('#sound').textContent==='Retry sound')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
  await page.unroute('**/redline.wav*')
  await hit('#sound')
  await page.waitForFunction(()=>window.active&&trace.time>0)
  assert.equal(await page.textContent('#sound'),'Sound on')
  assert.deepEqual(errors,[])
  await page.close()
}

async function blockedAutoplay(browser){
  const {page,errors,hit}=await open(browser,800,550,false,false)
  await page.addInitScript(()=>{
    const resume=AudioContext.prototype.resume
    AudioContext.prototype.resume=function(){
      AudioContext.prototype.resume=resume
      return new Promise(()=>{})
    }
  })
  await page.goto(site+'?shot=redline')
  await page.waitForSelector('#studio.cinema.ready')
  await page.waitForFunction(()=>trace.time>.25&&document.querySelector('#sound').textContent==='Play sound')
  assert.match(await page.getAttribute('#sound','title'),/blocked autoplay/)
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
  assert.equal(await page.evaluate(()=>trace.starts.length),0)
  await hit('#roll')
  const paused=await page.textContent('#counter')
  await hit('#roll')
  await page.waitForFunction(()=>window.active)
  assert.equal(await page.evaluate(()=>trace.starts[0].offset.toFixed(2)+' s'),paused)
  assert.equal(await page.textContent('#sound'),'Sound on')
  assert.deepEqual(errors,[])
  await page.close()
}

async function allowedAutoplay(){
  const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
  try{
    const {page,errors}=await open(browser,800,550,false,false)
    await page.goto(site+'?shot=redline')
    await page.waitForSelector('#studio.cinema.ready')
    await page.waitForFunction(()=>window.active&&trace.time>0)
    assert.equal(await page.evaluate(()=>trace.starts[0].offset),0)
    assert.equal(await page.textContent('#sound'),'Sound on')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}

async function nativePlayback(browser,iphone=false){
  const {page,errors,hit}=await open(browser,iphone?390:800,iphone?844:550,iphone)
  await page.addInitScript(iphone=>{
    if(iphone)Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'})
    else window.AudioContext=window.webkitAudioContext=undefined
    const AudioElement=window.Audio
    window.Audio=function(url){
      const el=window.native=new AudioElement(url)
      const play=el.play.bind(el)
      el.play=()=>{
        if(el.muted)throw new Error('Started muted')
        return play()
      }
      return el
    }
  },iphone)
  await page.goto(site+'?shot=redline')
  await page.waitForSelector('#studio.cinema.ready')
  assert.equal(await page.evaluate(()=>window.native),undefined)
  const seek=frame=>page.locator('#seek').evaluate((el,value)=>{
    el.value=value
    el.dispatchEvent(new Event('input'))
  },frame)
  await seek(168)
  await hit('#roll')
  await page.waitForFunction(()=>window.native&&!native.muted&&trace.time>7.1)
  assert.equal(await page.evaluate(()=>trace.starts.length),0)
  assert(Math.abs(await page.evaluate(()=>native.currentTime-trace.time))<.1)
  await hit('#roll')
  assert(await page.evaluate(()=>native.paused))
  await seek(359)
  await hit('#roll')
  await page.waitForFunction(()=>native.loop&&!native.paused&&trace.time<2&&native.currentTime<2)
  await seek(96)
  await hit('#roll')
  await page.waitForFunction(()=>!native.paused&&trace.time>4.1&&trace.time<5)
  await hit('#sound')
  assert(await page.evaluate(()=>native.paused))
  const before=await page.evaluate(()=>trace.time)
  await page.waitForFunction(t=>trace.time>t,before)
  await hit('#sound')
  await page.waitForFunction(()=>!native.paused&&!native.muted)
  if(iphone){
    await page.evaluate(()=>native.pause())
    await page.waitForSelector('#roll[aria-label="Play shot"]')
    await hit('#roll')
    await page.waitForFunction(()=>!native.paused&&!native.muted)
  }
  await hit('#exit')
  assert(await page.evaluate(()=>native.paused))
  assert.deepEqual(errors,[])
  await page.close()
}

async function delayedLoad(browser){
  const {page,errors,hit}=await open(browser,320,568,true)
  await page.addInitScript(()=>{
    const Context=window.AudioContext
    window.AudioContext=class extends Context{
      constructor(options){
        if(options?.sampleRate===32000)throw new Error('Unsupported rate')
        super({sampleRate:48000})
      }
    }
  })
  let release
  const pending=new Promise(resolve=>{release=resolve})
  await page.route('**/redline.wav*',async route=>{
    await pending
    await route.continue()
  })
  await page.goto(site+'?shot=redline')
  await page.waitForSelector('#studio.cinema.ready')
  const button=page.locator('#sound')
  const bounds=await button.boundingBox()
  await hit('#sound')
  assert.equal(await button.textContent(),'Sound off')
  await page.focus('#seek')
  await page.keyboard.press('End')
  for(let i=0;i<48;i++)await page.keyboard.press('ArrowLeft')
  await hit('#roll')
  await hit('#sound')
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)<72)
  assert.equal(await button.textContent(),'Loading…')
  assert.deepEqual(await button.boundingBox(),bounds)
  release()
  await page.waitForFunction(()=>window.active&&trace.time>0&&trace.time<15)
  assert(await page.evaluate(()=>trace.starts[0].offset<4))
  assert.equal(await page.evaluate(()=>active.buffer.sampleRate),48000)
  assert.equal(await button.textContent(),'Sound on')
  assert.deepEqual(await button.boundingBox(),bounds)
  assert.deepEqual(errors,[])
  await page.close()
}

;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const report={site,browser:browser.version(),os:process.platform,layouts:[]}
    for(const profile of [[1366,768,false],[390,844,true],[844,390,true],[320,568,true]]){
      report.layouts.push(await layout(browser,...profile))
      console.log('Layout',...profile)
    }
    await failedLoad(browser)
    await blockedAutoplay(browser)
    await allowedAutoplay()
    await nativePlayback(browser)
    await nativePlayback(browser,true)
    await delayedLoad(browser)
    report.sound=await sound(browser)
    fs.writeFileSync(path.join(out,'redline-playback.json'),JSON.stringify(report,null,2))
    console.log(report.sound.decoded,report.sound.estimatedOffsetMs)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
