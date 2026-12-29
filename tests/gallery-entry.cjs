/* Browser contract for early shot selection, before any scene is compiled.
   SITE must include the gallery root and any Pages subdirectory. */
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=(process.env.SITE||'http://127.0.0.1:8241/').replace(/\/?$/,'/')
const names=['Redline','Ashfall','Undertow','Flux','Monolith','Eclipse','Bloom','Orrery']
const cameras=['Redline','Ashfall','Orrery']
const pages=['films','still-water','last-orders','contour','forest-delivery','salt-circuit']
const desktop={width:1440,height:900},phone={width:390,height:844}
const stub=`export function createStage(canvas){
  return {select:()=>new Promise(resolve=>window.begin=()=>resolve(true)),
    draw(time,x,y,pass,energy,controls){
      window.drawn=controls
      const context=canvas.getContext('2d')
      context.fillStyle='#334466'
      context.fillRect(0,0,canvas.width,canvas.height)
    }}
}`

async function checkEntry(browser,viewport,deviceScaleFactor,route,name,launch=false,exitEarly=false){
  const page=await browser.newPage({viewport,deviceScaleFactor,reducedMotion:'reduce'})
  const posters=[],errors=[]
  page.on('request',request=>{
    const file=new URL(request.url()).pathname.split('/').pop()
    if(file.includes('-pass0'))posters.push(file)
  })
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/stage.js*',r=>r.fulfill({contentType:'text/javascript',body:stub}))
  await page.goto(base+route)
  await page.waitForFunction(()=>window.begin!==undefined)
  await page.locator('#poster').evaluate(img=>img.decode())
  assert.equal(await page.textContent('#title'),name)
  assert.equal(await page.getAttribute('#strip [aria-current]','aria-label'),'0'+(names.indexOf(name)+1)+' '+name)
  assert.equal(posters.length,1,route+': '+posters.join(','))
  assert.ok(posters[0].startsWith(name.toLowerCase()+'-pass0'))
  assert.equal(await page.locator('#studio.cinema').count(),+launch)
  const stage=page.locator('#stage')
  if(launch){
    assert.deepEqual(await stage.boundingBox(),await page.locator('#poster').boundingBox())
    if(exitEarly)await page.click('#exit')
  }
  const initial=await stage.boundingBox()
  await page.evaluate(()=>window.begin())
  await page.waitForSelector('#studio.ready')
  assert.deepEqual(await stage.boundingBox(),initial)
  assert.equal(await page.evaluate(()=>window.drawn.shot),launch&&!exitEarly?0:-1)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'')
  if(launch&&!exitEarly){
    assert.equal(await page.getAttribute('#roll','aria-label'),'Play shot')
    await page.setViewportSize({width:viewport.height,height:viewport.width})
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#studio.cinema').count(),0)
    assert.equal(await page.evaluate(()=>document.activeElement.id),'sequence')
  }
  assert.deepEqual(errors,[])
  await page.close()
}

async function verify(browser){
  for(const [viewport,dpr] of [[phone,1],[phone,2],[desktop,1]]){
    for(const name of cameras)await checkEntry(browser,viewport,dpr,'?shot='+name.toLowerCase(),name,true)
    for(const [route,name] of [['','Redline'],['?shot=flux','Redline'],['?shot=unknown','Redline'],
      ['?shot=ashfall#NOT-A-SHOT','Redline'],['?shot=orrery#AshFaLL','Ashfall'],
      ...names.map(name=>['#'+name.toLowerCase(),name])]){
      await checkEntry(browser,viewport,dpr,route,name)
    }
  }
  await checkEntry(browser,phone,1,'?shot=OrReRy','Orrery',true,true)
  const noScript=await browser.newPage({javaScriptEnabled:false,viewport:phone})
  await noScript.goto(base+'?shot=ashfall')
  await noScript.locator('#poster').evaluate(img=>img.decode())
  assert.match(await noScript.getAttribute('#poster','src'),/redline-pass0/)
  assert.equal(await noScript.locator('.simple a[href="films/"]').isVisible(),true)
  await noScript.close()
  for(const name of cameras){
    const failed=await browser.newPage({viewport:phone})
    const images=[]
    failed.on('request',request=>{if(request.url().includes('-pass0'))images.push(request.url())})
    await failed.route('**/stage.js*',r=>r.abort())
    await failed.goto(base+'?shot='+name.toLowerCase())
    await failed.waitForSelector('#studio.inactive:not(.cinema)')
    await failed.locator('#poster').evaluate(img=>img.decode())
    assert.equal(images.length,1,images.join(','))
    await failed.click('#inspect')
    for(const pass of [1,2,0]){
      await failed.click('[data-pass="'+pass+'"]')
      await failed.locator('#poster').evaluate(img=>img.decode())
      assert.match(await failed.locator('#poster').evaluate(img=>img.currentSrc),new RegExp(name.toLowerCase()+'-pass'+pass))
    }
    await failed.close()
  }
  const descriptions=new Set()
  for(const slug of pages){
    const page=await browser.newPage({viewport:phone})
    await page.route('**/player.js*',r=>r.abort())
    await page.goto(base+slug+'/')
    const description=await page.getAttribute('meta[name=description]','content')
    assert.ok(description.includes((await page.textContent('h1')).trim())||slug==='films')
    descriptions.add(description)
    if(slug==='films'){
      assert.equal(await page.getByRole('link',{name:/Bradd McBrearty Technical Art Director, Home/}).count(),1)
      const cards=page.locator('.films img')
      assert.equal(await cards.count(),5)
      for(const viewport of [phone,desktop]){
        await page.setViewportSize(viewport)
        // Let the responsive candidate change after rotation before awaiting decode.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        await page.waitForFunction(()=>[...document.querySelectorAll('.films img')].every(img=>img.complete&&img.naturalWidth))
        await cards.evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())))
        assert.ok(await cards.evaluateAll(imgs=>imgs.every(img=>img.naturalWidth>0&&img.currentSrc.includes(img.closest('a').id))))
      }
    }
    await page.close()
  }
  assert.equal(descriptions.size,6)
  console.log('Gallery entry, reserved camera framing, navigation, still previews and film cards passed')
}

;(async()=>{
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome'})
  try{await verify(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
