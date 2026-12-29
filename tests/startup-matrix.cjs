// Chrome symptom reproduction. Never use these timings to certify a phone or laptop.
const {chromium} = require('../.git/qa/node_modules/playwright')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const site = process.env.SITE || 'http://127.0.0.1:8241/'
const profiles = [
  {name:'phone', width:390,height:844,dpr:3,cpu:4,touch:true},
  {name:'laptop',width:1366,height:768,dpr:1,cpu:1,touch:false}
]
const studies = ['redline','ashfall','undertow','flux','monolith','eclipse','bloom','orrery']
const cameras = ['redline','ashfall','orrery']
const out = path.resolve('.git/qa','starts-'+Date.now()+'.jsonl')

async function sample(browser, profile, route) {
  const {width,height,dpr,touch,cpu} = profile
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,
    isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'})
  const errors=[]
  const result={profile:profile.name,route,errors}
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400 && !(route==='missing/' && r.status()===404 &&
    r.request().isNavigationRequest())) errors.push([r.url(),r.status()])})
  try {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
    await cdp.send('Network.emulateNetworkConditions',{
      offline:false, latency:80,downloadThroughput:1250000,uploadThroughput:250000
    })
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu})
    await page.addInitScript(()=>{
      window.draws=0
      const gl=WebGL2RenderingContext.prototype
      for (const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
        const original=gl[method]
        gl[method]=function(...args) {
          if (this.canvas.isConnected) window.draws++
          return original.apply(this,args)
        }
      }
    })
    const response=await page.goto(new URL(route,site).href,{waitUntil:'domcontentloaded',timeout:90000})
    assert.equal(response.status(),route==='missing/'?404:200)
    assert.equal(page.url(),new URL(route,site).href)
    if (route==='missing/') {
      assert.equal(await page.textContent('h1'),'Shot not found')
      assert.equal(await page.locator('main a').evaluate(a=>a.href),site)
    } else if(route==='films/') {
      const urls = await page.locator('.films a').evaluateAll(async cards=>{
        await Promise.all(cards.map(c=>c.querySelector('img').decode()))
        return cards.map(c=>c.href)
      })
      assert.deepEqual(urls.sort(),Object.keys((await import('../realtime/clock.mjs')).films)
        .map(s=>new URL(s+'/',site).href).sort())
    } else {
      const film=route.endsWith('/')
      await page.waitForFunction(()=>window.atelierPlayer?.state.ready ||
        document.querySelector('#studio.ready'),null,{timeout:90000})
      result.readyMs=await page.evaluate(()=>Math.round(performance.now()))
      if(film) {
        assert.equal(await page.getAttribute('[data-film]','data-film'),route.slice(0,-1))
        assert.ok(await page.evaluate(()=>atelierPlayer.state.playing))
      } else {
        const expected=route.replace(/^(#|\?shot=)/,'') || 'redline'
        assert.equal((await page.textContent('#title')).toLowerCase(),expected)
        assert.equal(await page.locator('#player').isVisible(),route.startsWith('?'))
      }
      const stats=await page.evaluate(async()=>{
        const canvas=document.querySelector('canvas')
        const begin=performance.now()
        let t=begin,prev=window.draws,updates=0
        while(t-begin<1200) {
          await new Promise(requestAnimationFrame)
          t=performance.now()
          if(window.draws!==prev) updates++
          prev=window.draws
        }
        return {updates,elapsedMs:Math.round(t-begin),size:[canvas.width,canvas.height],
          lost:canvas.getContext('webgl2').isContextLost()}
      })
      Object.assign(result,stats)
      assert.ok(!stats.lost && stats.updates>1)
    }
    result.checked=true
  } catch(e) { errors.push(e.message) }
  finally { await page.close() }
  return result
}

async function run() {
  fs.mkdirSync(path.dirname(out),{recursive:true})
  const {films}=await import('../realtime/clock.mjs')
  const routes=['',...studies.map(s=>'#'+s),...cameras.map(s=>'?shot='+s),
    'films/',...Object.keys(films).map(s=>s+'/'),'missing/']
  const browser=await chromium.launch({channel:'chrome'})
  const failures=[]
  console.log(out)
  try {
    fs.writeFileSync(out,JSON.stringify({site,version:browser.version(),profiles,routes})+'\n')
    for (const p of profiles) {
      for (const route of routes) {
        const r=await sample(browser,p,route)
        fs.appendFileSync(out,JSON.stringify(r)+'\n')
        console.log(r.profile,route||'home',r.readyMs??'-',r.updates??'-',r.errors)
        if(!r.checked||r.errors.length) failures.push(r)
      }
    }
    assert.deepEqual(failures,[])
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
