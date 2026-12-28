const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:8241/'
const names=['Redline','Ashfall','Undertow','Flux','Monolith','Eclipse','Bloom','Orrery']
const passes=['Clay','Mesh','Effects','Split','Final']

async function verify(browser){
  const page=await browser.newPage({viewport:{width:1120,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=s=>page.click(s)
  const frame=async()=>Number(await page.inputValue('#seek'))
  const ready=()=>page.waitForSelector('#studio.ready')
  const hint=async()=>{
    await page.waitForSelector('#gesture',{timeout:5000})
    assert(await page.evaluate(()=>document.querySelector('#gesture g').getAnimations()[0]?.playState==='running'))
  }
  await page.goto(site)
  for(const [i,name] of names.entries()){
    if(i)await click('#next')
    await ready()
    await hint()
    assert.equal(await page.textContent('#title'),name)
    assert.equal(await page.getAttribute('#strip [aria-current]','aria-label'),'0'+(i+1)+' '+name)
    if(!i){
      await page.screenshot({path:'.git/qa/landing.png'})
      await page.waitForSelector('#gesture',{state:'hidden',timeout:5500})
    }
    if(!['Redline','Ashfall','Orrery'].includes(name))continue
    await click('#sequence')
    await hint()
    assert.deepEqual(await page.locator('#player .passes button').allTextContents(),passes)
    await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>2)
    const running=await frame()
    await click('[data-pass="2"]')
    await page.locator('#intensity').press('ArrowRight')
    assert.equal(await page.inputValue('#intensity'),'66')
    await page.waitForFunction(n=>Number(document.querySelector('#seek').value)>n,running)
    for(const id of [1,4,3,0]){
      await click('[data-pass="'+id+'"]')
      assert.equal(await page.getAttribute('#roll','aria-label'),'Pause shot')
      if(id===3)await page.locator('#comparison').press('ArrowRight')
    }
    await click('#roll')
    const paused=await frame()
    await page.locator('#seek').press('ArrowRight')
    assert.equal(await frame(),paused+1)
    const shots=new Set()
    const film=page.locator('#film')
    for(const id of [1,4,2,3,0]){
      await click('[data-pass="'+id+'"]')
      assert.equal(await frame(),paused+1)
      if(id===3){
        const box=await film.boundingBox()
        const y=box.y+box.height/2
        await page.mouse.move(box.x+box.width/2,y)
        await page.mouse.down()
        await page.mouse.move(box.x+box.width*.7,y,{steps:4})
        await page.mouse.up()
        assert.equal(await page.inputValue('#comparison'),'70')
        await page.locator('#comparison').press('ArrowLeft')
        assert.equal(await page.inputValue('#comparison'),'69')
      }
      shots.add((await film.screenshot()).toString('base64'))
    }
    assert.equal(shots.size,5)
    await page.locator('#intensity').press('Home')
    const low=await film.screenshot()
    await page.locator('#intensity').press('End')
    const high=await film.screenshot()
    assert(!low.equals(high),name+' intensity')
    await page.mouse.move(475,300)
    await page.mouse.down()
    await page.mouse.move(650,325,{steps:3})
    await page.mouse.up()
    assert(!high.equals(await film.screenshot()),name+' orbit')
    assert.equal(await frame(),paused+1)
    await page.locator('#seek').press('End')
    await page.keyboard.press('ArrowLeft')
    await click('#roll')
    await page.waitForFunction(()=>Number(document.querySelector('#seek').value)<60)
    assert.equal(await page.getAttribute('#roll','aria-label'),'Pause shot')
    for(const [width,height] of [[320,568],[390,844],[844,390],[1120,720]]){
      await page.setViewportSize({width,height})
      const bounds=await film.boundingBox()
      for(const box of await page.locator('#player :is(button,input,output):visible').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()))){
        assert(box.top>=bounds.y+bounds.height&&box.bottom<=height&&box.left>=0&&box.right<=width,JSON.stringify({name,width,box,bounds}))
      }
    }
    await click('#exit')
    await click('#inspect')
    assert.deepEqual(await page.locator('#lab .passes button').allTextContents(),passes)
    await click('#back')
    console.log(name,'interactive shot passed')
  }
  await click('#next')
  assert.equal(await page.textContent('#title'),'Redline')
  assert.deepEqual(errors,[])
  console.log('All eight gallery scenes passed',site)
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{await verify(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
