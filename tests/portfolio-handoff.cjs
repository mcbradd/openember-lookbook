'use strict'
// Exercise the public portfolio without injecting a replacement renderer.
const {chromium}=require('../.git/qa/node_modules/playwright')
const assert=require('node:assert/strict')
const site=process.env.PORTFOLIO||'http://127.0.0.1:8350/Bradd_VFX/'
async function check(browser,mode){
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:mode==='reduce'?'reduce':'no-preference'})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 let release,phase=1.5
 const gate=new Promise(resolve=>release=resolve)
 try{
  if(mode==='late')await page.route('**/studies/redline.js*',async route=>{await gate;await route.continue()})
  if(mode==='fallback')await page.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:original.call(this,kind,...args)}
  })
  await page.addInitScript(()=>{
   const api=WebGL2RenderingContext.prototype,raw=api.uniform1f,loc=api.getUniformLocation
   const clocks=new WeakSet()
   api.getUniformLocation=function(p,n){
    const u=loc.call(this,p,n)
    if(u&&n==='shotTime')clocks.add(u)
    return u
   }
   api.uniform1f=function(u,t){
    if(clocks.has(u))window.lastClock=t
    return raw.call(this,u,t)
   }
  })
  await page.goto(site,{waitUntil:'domcontentloaded',timeout:60000})
  const play=page.locator('#play'),video=page.locator('video')
  await play.waitFor()
  if(mode==='reduce'){
   assert.equal(await play.getAttribute('aria-label'),'Play animation')
   assert.equal(await video.evaluate(v=>v.paused),true)
   assert.equal(await video.getAttribute('src'),null)
  }else{
   await page.waitForFunction(()=>document.querySelector('video').currentTime>0)
   assert.equal(await video.evaluate(v=>v.duration),15)
   await video.evaluate(v=>{v.playbackRate=2})
   await page.waitForFunction(()=>document.querySelector('video').currentTime>=13.9)
   await play.click()
   const position=await video.evaluate(v=>v.currentTime)
   assert.ok(position>=13.9&&position<15,'Late preview '+position)
   phase=(position+1.5)%15
  }
  release()
  if(mode==='fallback'){
   await page.waitForFunction(()=>document.querySelector('#mode').textContent==='Film preview')
   await play.click()
   await page.waitForFunction(()=>document.querySelector('video').currentTime<2)
  }else{
   await page.waitForSelector('#surface.active',{timeout:90000})
   const clock=await page.evaluate(()=>window.lastClock)
   assert.ok(Math.abs(clock-phase)<.05,'Handoff phase '+clock)
   assert.equal(await play.getAttribute('aria-label'),'Play animation')
   assert.equal(await video.evaluate(v=>v.paused),true)
   await play.click()
   assert.equal(await play.getAttribute('aria-label'),'Pause animation')
  }
  assert.deepEqual(errors,[])
  console.log(mode,'passed')
 }finally{release();await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const mode of ['late','fallback','reduce'])await check(browser,mode)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
