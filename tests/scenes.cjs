// Run from the checkout root with Playwright installed. Set SITE to test Pages.
// --capture writes the browser's WebP previews when running against localhost.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { writeFileSync } = require('node:fs')
const site = process.env.SITE || 'http://127.0.0.1:8241/'
const capture = process.argv.includes('--capture')
const names = ['ashfall','undertow','flux','redline','monolith','eclipse','bloom','orrery']

async function test(browser){
  const errors = []
  const page = await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|GL ERROR/.test(m.text()))errors.push(m.text())
  })
  page.setDefaultTimeout(15000)
  await page.goto(site)
  await page.waitForSelector('#studio.ready')
  assert.equal(await page.locator('#toggle').getAttribute('aria-label'),'Resume motion')
  await page.evaluate(async()=>{
    const {createStage} = await import('./stage.js?v=33')
    window.target = document.createElement('canvas')
    window.stage = createStage(window.target)
  })
  for(const [index,name] of names.entries()){
    await page.locator('#strip').getByRole('button',{name:new RegExp(name,'i')}).click()
    await page.waitForSelector('#studio.ready')
    assert.equal(await page.locator('#title').innerText().then(s=>s.toLowerCase()),name)
    await page.click('#explore')
    await page.locator('#amount').press('End')
    assert.equal(await page.locator('#amountValue').textContent(),'100%')
    await page.click('#restore')
    assert.equal(await page.locator('#amountValue').textContent(),'65%')
    await page.click('#switchMode')
    for(const pass of [1,2,4,3,0]){
      await page.click('[data-pass="'+pass+'"]')
      assert.equal(await page.evaluate(()=>document.querySelector('#film').getContext('webgl2').getError()),0)
    }
    await page.click('#back')

    const stats = await page.evaluate(async index=>{
      await stage.select(index)
      const w=900,h=400
      target.width=w
      target.height=h
      const gl=target.getContext('webgl2')
      function frame(t,pass=0,amount=.65,yaw=0,tap,split=.5){
        stage.draw(t,0,0,pass,.65,{amount,yaw,tap,split})
        const pixels=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        if(gl.getError())throw Error('Invalid WebGL operation')
        return pixels
      }
      function changed(a,b,left=0,right=w){
        let count=0
        for(let y=0;y<h;y++)for(let x=left;x<right;x++){
          const i=4*(y*w+x)
          if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)count++
        }
        return count
      }
      const a=frame(1.6),split=frame(1.6,3)
      // An orbit, an effect and a reverse seek must not leave trails or
      // stale shadow data on an earlier frame. Check an active tap too.
      const tap={x:.62,y:.6,time:1.41}
      const active=frame(1.6,0,.83,-.52,tap)
      frame(4.9,0,.42,1.3)
      // Flux compares the raw render (including meteors) with bloom.
      // Strands omits meteors, so use a fully open raw split as reference.
      const diagnostic=frame(1.6,index===2?3:1,.83,-.52,tap,1)
      const replay=frame(1.6,0,.83,-.52,tap)
      const activeSplit=frame(1.6,3,.83,-.52,tap)
      return {
        diagnostic:changed(diagnostic,activeSplit,0,w/2-1),
        replay:changed(active,replay),
        lit:changed(active,activeSplit,w/2+1),
        restored:changed(a,frame(1.6)),
        pulse:changed(a,frame(1.6,0,.65,0,tap)),
        motion:changed(a,frame(2.2)),
        orbit:changed(a,frame(1.6,0,.65,1.28)),
        control:changed(frame(1.6,0,0),frame(1.6,0,1)),
        mesh:changed(a,frame(1.6,4)),
        left:changed(a,split,0,w/2-1),
        right:changed(a,split,w/2+1)
      }
    },index)
    console.log(name,stats)
    assert(stats.motion>1000 && stats.control>100 && stats.left>500 && stats.right<10)
    assert(stats.diagnostic<10 && stats.replay<10 && stats.restored<10 && stats.lit<10)
    assert(stats.pulse>100)
    assert(stats.mesh>1000)
    assert(stats.orbit>10000)
    if(capture && (!process.env.SHOT || process.env.SHOT.split(',').includes(name))){
      assert.equal(new URL(site).hostname,'127.0.0.1')
      for(const suffix of ['pass0','pass1','pass2','sm']){
        const data=await page.evaluate(({suffix,index})=>{
          const small=suffix==='sm'
          target.width=small?360:1800
          target.height=small?160:800
          stage.draw([1.4,2.2,1.6,1.8,1.6,1.2,1.6,0][index],0,0,small?0:Number(suffix.at(-1)))
          return target.toDataURL('image/webp',small?.82:.9)
        },{suffix,index})
        assert(data.startsWith('data:image/webp;base64,'))
        writeFileSync(name+'-'+suffix+'.webp',Buffer.from(data.split(',')[1],'base64'))
      }
    }
  }
  assert.deepEqual(errors,[])
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
