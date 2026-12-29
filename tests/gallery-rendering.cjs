// Run from the checkout root with Playwright on NODE_PATH. The baseline
// commit must exist locally. --gpu runs a separate timer-only diagnostic.
// Optional numeric arguments select stage IDs, e.g. --gpu 1 4 6.
const {chromium}=require('playwright')
const {execFileSync}=require('node:child_process')
const {readFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const ref='78ab49ba8368d6ce337e848d3be3932d5039d99b'
const gpu=process.argv.includes('--gpu')
const ids=process.argv.slice(2).filter(x=>x!=='--gpu').map(Number)
const names=['Ashfall','Undertow','Flux','Redline','Monolith','Eclipse','Bloom','Orrery']

// Compare complete RGBA display frames. Report even one-code differences.
function compare(id){
  const stats={frames:0,changes:[],max:0}
  const cases=[[481,269,1.05,0,0,.65],[264,471,4.71,1.3,-.31,0],[912,658,7.43,-.48,.4,1]]
  if(id===0)cases.push([642,365,9.57,0,0,.65],[642,365,10,0,0,.65])
  if(id===7)cases.push([642,365,7.5,0,0,.65],[642,365,359/24,0,0,.65])
  if(id===3)cases.push([642,365,12,0,0,.65])
  for(const [w,h,t,yaw,pitch,amount] of cases){
    const tap={time:t-.25,x:.57,y:.45}
    const options={yaw,pitch,amount,split:.49,shot:[0,3,7].includes(id)?t:-1,tap}
    for(const {canvas} of views){canvas.width=w;canvas.height=h}
    for(const pass of [0,1,2,3,4]){
      const [a,b]=views.map(({gl,stage})=>{
        const pixels=new Uint8Array(w*h*4)
        stage.draw(t,0,0,pass,.65,options)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        if(gl.getError()||gl.isContextLost())throw Error('GL error')
        return pixels
      })
      let count=0,max=0
      for(let k=0;k<a.length;k++)if(a[k]!==b[k]){count++;max=Math.max(max,Math.abs(a[k]-b[k]))}
      if(count)stats.changes.push({w,h,t,pass,count,max})
      stats.max=Math.max(stats.max,max)
      stats.frames++
    }
  }
  return stats
}

// Alternate submission order. Read the query results only after both
// contexts have submitted all frames. This does not measure presentation.
async function measure(id){
  const stats={}
  for(const view of views){
    const {canvas,gl}=view
    canvas.width=1280
    canvas.height=720
    view.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    if(!view.ext)throw Error('GPU timing unavailable')
  }
  for(const pass of [0,1,4]){
    const times=[[],[]],pending=[]
    for(let i=-5;i<40;i++){
      const t=6.9+i*.015
      for(const idx of (i%2?[0,1]:[1,0])){
        const {gl,stage,ext}=views[idx]
        const q=gl.createQuery()
        gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
        stage.draw(t,0,0,pass,.65,{shot:[0,3,7].includes(id)?t:-1,amount:.65})
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        pending.push({q,gl,idx,i,ext})
      }
    }
    for(const {gl} of views)gl.flush()
    for(const {q,gl,idx,i,ext} of pending){
      while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
        if(gl.isContextLost())throw Error('Context lost')
        await new Promise(r=>setTimeout(r,5))
      }
      if(gl.getParameter(ext.GPU_DISJOINT_EXT)||gl.getError())throw Error('Invalid timer')
      const ns=gl.getQueryParameter(q,gl.QUERY_RESULT)
      if(i>=0)times[idx].push(ns/1e6)
      gl.deleteQuery(q)
    }
    stats[pass]=times.map(values=>{
      values.sort((a,b)=>a-b)
      return {medianMs:(values[19]+values[20])/2,p95Ms:values[37]}
    })
  }
  return stats
}

async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID'))errors.push(m.text())})
    await page.route('http://runtime.test/**',r=>{
      const [,tree,...rest]=new URL(r.request().url()).pathname.split('/')
      const path=rest.join('/')
      if(!path)return r.fulfill({contentType:'text/html',body:'<!doctype html><body>'})
      if(!/^(models\/)?[a-z-]+\.(js|mesh)$/.test(path))return r.abort()
      const body=tree==='base'?execFileSync('git',['show',ref+':'+path],{maxBuffer:32e6}):readFileSync(path)
      return r.fulfill({body,contentType:path.endsWith('.js')?'text/javascript':'application/octet-stream'})
    })
    await page.goto('http://runtime.test/')
    const renderer=await page.evaluate(async()=>{
      window.views=[]
      for(const tree of ['base','next']){
        const {createStage}=await import('/'+tree+'/stage.js')
        const canvas=document.createElement('canvas')
        const stage=createStage(canvas),gl=canvas.getContext('webgl2')
        views.push({canvas,gl,stage})
      }
      const {gl}=views[0]
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    })
    console.log(browser.version(),renderer,ref,'vs working tree')
    for(const id of ids.length?ids:names.keys()){
      assert(names[id],'Unknown stage ID')
      await page.evaluate(async id=>{for(const {stage} of views)await stage.select(id)},id)
      const result=await page.evaluate(gpu?measure:compare,id)
      console.log(names[id],JSON.stringify(result))
      if(!gpu)assert(result.max<=1,'Pixel difference exceeds one 8-bit code')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
