const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:8241/'

async function check(browser,fallback){
  const page=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
  try{
    await page.addInitScript(fallback=>{
      // Preserve paused pixels for readback after the browser composites the canvas.
      const context=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,options){
        return context.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options)
      }
      if(fallback){
        const get=WebGL2RenderingContext.prototype.getExtension
        WebGL2RenderingContext.prototype.getExtension=function(name){
          return name==='EXT_color_buffer_float'?null:get.call(this,name)
        }
      }
    },fallback)
    await page.goto(site)
    await page.waitForSelector('#studio.ready')
    await page.locator('#strip button').nth(7).click()
    await page.waitForSelector('#studio.ready')
    await page.click('#explore')
    await page.evaluate(()=>{
      const gl=document.querySelector('#film').getContext('webgl2')
      window.capture=()=>{
        const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        if(gl.getError())throw Error('WebGL readback failed')
        return pixels
      }
      window.initial=capture()
      window.changed=reference=>capture().reduce((sum,v,i)=>sum+(Math.abs(v-reference[i])>3),0)
    })
    const box=await page.locator('#studio').boundingBox()
    await page.mouse.click(box.x+box.width*.635,box.y+box.height*.46)
    const pulse=await page.evaluate(()=>{
      window.active=capture()
      return changed(initial)
    })
    await page.waitForTimeout(300)
    const motion=await page.evaluate(()=>changed(active))
    await page.click('#restore')
    const reset=await page.evaluate(()=>changed(initial))
    await page.locator('#amount').press('End')
    const travel=await page.evaluate(()=>changed(initial))
    const dark=await page.evaluate(()=>initial.reduce((sum,v,i)=>sum+(i%4===0&&v<25),0))
    console.log({fallback,pulse,motion,reset,travel,dark})
    assert(pulse>10000 && travel>10000)
    assert.equal(motion,0)
    assert.equal(reset,0)
    return page.evaluate(()=>Array.from(initial.filter((v,i)=>i%4===0)))
  }finally{await page.close()}
}

;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const normal=await check(browser,false)
    const fallback=await check(browser,true)
    const shadows=normal.filter(v=>v<60).length
    const error=normal.reduce((sum,v,i)=>sum+(v<60?Math.abs(v-fallback[i]):0),0)/shadows
    console.log({shadowError:error})
    assert(error<3,'Eight-bit exposure lost shadow detail')
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
