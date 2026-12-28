// Cross-engine startup, still fallback and control checks on the current host.
const engines=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const site=process.env.SITE||'http://127.0.0.1:8241/'
const out=process.env.EVIDENCE||'.git/qa/compat'
fs.mkdirSync(out,{recursive:true})
async function verify(engine,mode){
  const browser=await engines[engine].launch(engine==='chromium'?{channel:'chrome'}:{})
  try{
    const page=await browser.newPage({viewport:{width:1060,height:728},reducedMotion:'reduce'})
    const issues=[]
    page.on('pageerror',e=>issues.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/Using the still/.test(m.text()))console.log(engine,m.text().slice(0,520))})
    page.on('response',r=>{if(r.status()>=400)issues.push(r.url())})
    if(mode==='still')await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}
    })
    await page.goto(site,{waitUntil:'domcontentloaded',timeout:45000})
    const gl=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))
    console.log(engine,browser.version(),mode,gl?'WebGL 2':'fallback')
    const ready=gl?'#studio.ready':'#studio.inactive'
    page.setDefaultTimeout(60000)
    await page.waitForSelector(ready)
    await page.waitForLoadState('load')
    assert.equal(await page.locator('video').getAttribute('src'),null)
    for(let i=0;i<8;i++){
      await page.locator('#strip button').nth(i).click()
      await page.waitForSelector(ready)
      await page.locator('#poster').evaluate(img=>img.decode())
      if(gl){
        assert.equal(await page.locator('#toggle').getAttribute('aria-label'),'Resume motion')
        await page.click('#explore')
        await page.mouse.click(680,249)
        await page.mouse.move(603,209)
        await page.mouse.down()
        await page.mouse.move(719,251,{steps:3})
        await page.mouse.up()
        await page.click('#restore')
        await page.click('#back')
      }
      await page.screenshot({path:out+'/'+engine+'-'+mode+'-'+i+'.jpg',quality:92})
      await page.click('#inspect')
      assert.equal(await page.locator('[data-pass="4"]').isVisible(),gl)
      for(const pass of [1,2,0]){
        await page.click('[data-pass="'+pass+'"]')
        if(!gl)await page.locator('#poster').evaluate(img=>img.decode())
      }
      await page.click('#back')
    }
    if(engine==='chromium'&&gl){
      await page.locator('[data-open="about"]:visible').first().click()
      await page.click('[data-open="reel"]')
      await page.waitForFunction(()=>document.querySelector('video').currentTime>.07)
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>document.querySelector('video').paused)
    }
    assert.deepEqual(issues,[])
  }finally{await browser.close()}
}
;(async()=>{
 for(const engine of (process.env.ENGINES||'chromium,firefox,webkit').split(','))await verify(engine,'auto')
 await verify('chromium','still')
})().catch(e=>{console.error(e);process.exitCode=1})
