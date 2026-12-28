// Layout and interaction evidence. Touch and DPR are simulated by Chromium.
// The host GPU remains the same across profiles.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=process.env.SITE||'http://127.0.0.1:8241/'
const out=process.env.EVIDENCE||'.git/qa/views'
const sizes=[[1920,1080,1,false],[1366,768,1,false],[1024,768,2,true],
  [820,1180,2,true],[390,844,3,true],[844,390,3,true],[320,568,2,true]]
const errors=[]
fs.mkdirSync(out,{recursive:true})
async function inspect(browser,[width,height,deviceScaleFactor,hasTouch]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor,hasTouch,isMobile:hasTouch})
 const profile=width+'x'+height
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>errors.push([profile,e.message]))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push([profile,m.text().slice(0,255)])})
 await p.goto(root)
 const capture=async name=>p.screenshot({path:path.join(out,profile+'-'+name+'.jpg'),quality:89,scale:'css'})
 const activate=async el=>hasTouch?el.tap():el.click()
 const report=[]
 const count=await p.locator('#strip button').count()
 assert.equal(count,8)
 for(let i=0;i<count;i++){
   const button=p.locator('#strip button').nth(i)
   const name=(await button.getAttribute('aria-label')).slice(3)
   await activate(button)
   await p.waitForSelector('#studio.ready')
   await p.waitForTimeout(520)
   assert.equal((await p.locator('#title').textContent()).toLowerCase(),name.toLowerCase())
   await capture(name)
   const home=await p.evaluate(()=>{
     const visible=el=>el.getClientRects().length>0
     const rects=Array.from(document.querySelectorAll('#deck button, #hero button')).filter(visible)
     const issues=[]
     for(const [i,a] of rects.entries()){
       const r=a.getBoundingClientRect()
       if(r.x<0||r.right>innerWidth+1||r.y<0||r.bottom>innerHeight+1)issues.push('offscreen '+i)
       for(const b of rects.slice(i+1)){
         const s=b.getBoundingClientRect()
         if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)issues.push('overlap '+i+' '+b.outerHTML.slice(0,60))
       }
     }
     return issues
   })
   await activate(p.locator('#explore'))
   const timing=await p.evaluate(async()=>{
     const delta=[]
     let t=await new Promise(requestAnimationFrame)
     for(let i=0;i<18;i++){
       const now=await new Promise(requestAnimationFrame)
       delta.push(now-t)
       t=now
     }
     delta.sort((a,b)=>a-b)
     const canvas=document.querySelector('#film')
     return [Math.round(delta[9]*10)/10,canvas.width,canvas.height]
   })
   await capture(name+'-lab')
   if(hasTouch){
     const session=await p.context().newCDPSession(p)
     const gesture=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:height*.32}]:[]})
     await gesture('touchStart',width*.58)
     await gesture('touchMove',width*.73)
     await gesture('touchEnd')
     await session.detach()
   }else{
     await p.mouse.move(width*.58,height*.32)
     await p.mouse.down()
     await p.mouse.move(width*.73,height*.32)
     await p.mouse.up()
   }
   await p.waitForTimeout(150)
   await capture(name+'-orbit')
   await activate(p.locator('#restore'))
   const slider=p.locator('#amount')
   const r=await slider.boundingBox()
   if(r.y<0||r.y+r.height>height+1)home.push('slider offscreen')
   await activate(slider)
   if(await slider.inputValue()==='65')home.push('slider did not respond')
   await activate(p.locator('#switchMode'))
   await activate(p.locator('[data-pass="3"]'))
   if(width<400)await capture(name+'-split')
   await activate(p.locator('#back'))
   report.push({name,home,timing})
   if(home.length)errors.push([profile,name,home])
 }
 await p.close()
 fs.writeFileSync(path.join(out,profile+'.json'),JSON.stringify(report,null,2))
 console.log(profile,report.map(r=>r.timing[0]))
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
   for(const profile of sizes)if(!process.env.ONLY||process.env.ONLY.split(',').includes(String(profile[0])))await inspect(browser,profile)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e,errors.slice(0,5));process.exitCode=1})
