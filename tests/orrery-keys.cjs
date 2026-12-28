// Exercise the real gallery and keyboard events without compiling WebGL.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:8241/'

;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage({reducedMotion:'reduce'})
    await page.route('**/stage.js*',route=>route.fulfill({
      contentType:'text/javascript',
      body:`export function createStage(){
        return {select:()=>true,draw(time,x,y,pass,energy,controls){
          window.frame={time,...controls}
        }}
      }`
    }))
    const frame=()=>page.evaluate(()=>window.frame)
    const press=key=>page.keyboard.press(key)
    await page.goto(site+'#orrery')
    await page.waitForSelector('#studio.ready')
    await page.focus('#explore')
    await press('d')
    assert.equal((await frame()).yaw,0)
    await press('Enter')
    await press('d')
    await press('w')
    await press('f')
    const pose=await frame()
    assert.ok(pose.yaw>0&&pose.pitch<0)
    assert.equal(pose.time,0)
    assert.equal(pose.time-pose.tap.time,.14)
    await press('Shift+d')
    assert.deepEqual(await frame(),pose)
    await press('Escape')
    await page.goto(site+'?shot=orrery')
    await page.waitForSelector('#transport')
    await press('a')
    await press('s')
    await press('f')
    const shot=await frame()
    assert.ok(shot.yaw<0&&shot.pitch>0)
    assert.equal(shot.shot,0)
    assert.equal(shot.tap,null)
    await press('ArrowRight')
    assert.equal((await frame()).shot,1/24)
    await press('Escape')
    assert.equal((await frame()).shot,-1)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
