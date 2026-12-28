// Private evidence only. Capture calibration first, then --holdout after candidate lock.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto')
const hash=data=>crypto.createHash('sha256').update(data).digest('hex')
const site=new URL(process.env.SITE||'http://127.0.0.1:8241/')
const blind=process.argv.includes('--holdout'), split=blind?'holdout':'calibration'
const root=path.resolve(process.env.EVIDENCE||'.git/qa/redline-local')
const out=path.join(root,split)
const frames=Array.from({length:361},(_,i)=>i).filter(i=>(i%12===7)===blind)
const manifest={split,site:site.href,frames,assets:{},files:{},draws:{},motion:{},started:Date.now(),
  controls:{shot:'frame / 24',yaw:0,pitch:0,x:0,y:0,energy:.65,amount:.65,steering:.5},
  os:[os.platform(),os.release(),os.arch()],dimensions:[800,352],dpr:1,touch:false,adaptive:false}
function save(name,data){
  fs.writeFileSync(path.join(out,name),data,{flag:'wx'})
  manifest.files[name]=hash(data)
}

async function run(){
  fs.mkdirSync(root,{recursive:true})
  fs.mkdirSync(out)
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:800,height:352},deviceScaleFactor:1})
    const pending=[],errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('response',r=>{
      if(r.url().startsWith(site.href))pending.push(r.body().then(data=>{
        const url=r.url().slice(site.href.length)
        manifest.assets[url]=hash(data)
        if(url.startsWith('redline.wav?'))save('mix.wav',data)
      }).catch(e=>errors.push(String(e))))
    })
    // Read cache keys from the actual entry point. The CSS document isolates
    // captures from the UI's animation loop without replacing any module.
    await page.goto(new URL('site.css',site).href)
    manifest.browser=browser.version()
    manifest.device=await page.evaluate(async()=>{
      const html=await (await fetch('./')).text()
      const ui=await (await fetch(html.match(/site\.js\?v=\d+/)[0])).text()
      await (await fetch(ui.match(/redline\.wav\?v=\d+/)[0])).arrayBuffer()
      const {createStage}=await import('./'+ui.match(/stage\.js\?v=\d+/)[0])
      const canvas=document.createElement('canvas')
      canvas.width=800
      canvas.height=352
      const stage=createStage(canvas)
      if(!await stage.select(3))throw Error('Selection failed')
      const gl=canvas.getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
      const motionURL=performance.getEntriesByType('resource').find(r=>r.name.includes('redline-motion.js')).name
      const {redlineMotion}=await import(motionURL)
      let calls,triangles
      for(const key of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced']){
        const draw=gl[key].bind(gl)
        gl[key]=(...args)=>{
          const n=args[key.includes('Arrays')?2:1],instances=key.endsWith('Instanced')?args.at(-1):1
          calls++
          if(args[0]===gl.TRIANGLES)triangles+=Math.floor(n/3)*instances
          if(args[0]===gl.TRIANGLE_STRIP)triangles+=Math.max(0,n-2)*instances
          draw(...args)
        }
      }
      window.capture=([frame,pass,yaw=0,pitch=0,scale=1])=>{
        const shot=frame/24
        if(canvas.width!==800*scale){canvas.width=800*scale;canvas.height=352*scale}
        calls=triangles=0
        stage.draw(shot,0,0,pass,.65,{shot,yaw,pitch,amount:.65,steering:.5})
        if(gl.isContextLost()||gl.getError()||!calls||gl.drawingBufferWidth!==canvas.width||
          gl.drawingBufferHeight!==canvas.height)throw Error('WebGL capture failed at '+frame+' pass '+pass)
        const motion=redlineMotion(shot)
        motion.track=Array.from(motion.track)
        return {png:canvas.toDataURL().split(',')[1],calls,triangles,motion}
      }
      return {renderer:gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
        width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,viewport:[innerWidth,innerHeight]}
    })
    await Promise.all(pending)
    const assets=manifest.assets
    for(const name of ['site.js','stage.js','redline.js','redline-car.js','redline-motion.js','redline-fx.js','redline-post.js','redline-rain.js','space.js','redline.wav']){
      if(!Object.keys(assets).some(url=>url.split('?')[0]===name))throw Error('Missing '+name)
    }
    manifest.build=hash(JSON.stringify(Object.entries(assets).sort()))
    manifest.candidate=process.env.CANDIDATE||manifest.build
    if(blind){
      const locked=JSON.parse(fs.readFileSync(path.join(root,'calibration','manifest.json')))
      if(locked.build!==manifest.build||locked.candidate!==manifest.candidate)throw Error('Candidate changed')
    }
    console.log(split,manifest.device,manifest.build)
    for(const frame of frames){
      for(const pass of [0,1,5,6]){
        const {png,calls,triangles,motion}=await page.evaluate(input=>window.capture(input),[frame,pass])
        const name=frame+'-'+pass+'.png'
        save(name,Buffer.from(png,'base64'))
        manifest.draws[name]={calls,triangles}
        if(!pass)manifest.motion[frame]=motion
      }
      if(frame%48===(blind?7:0))console.log('Captured',frame)
    }
    if(!blind){
      for(const [name,...args] of [
        ['side',0,0,.95],['rear',0,0,2.57],['above',0,0,.8,-1.23],
        ['split',168,3],['double',168,5,0,0,2],['reset',168,0],['reverse',96,0],['replay',0,0]
      ]){
        const {png}=await page.evaluate(input=>window.capture(input),args)
        save(name+'.png',Buffer.from(png,'base64'))
      }
    }
    if(errors.length)throw Error(errors.join('\n'))
    manifest.completed=Date.now()
    fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2),{flag:'wx'})
    console.log('Completed',frames.length,'frames')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
