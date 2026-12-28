// Engineering regressions on actual production draws. Reference matching
// and the judgment of the painted finish are separate review steps.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=new URL(process.env.SITE||'http://127.0.0.1:8241/')

async function run(){
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:1600,height:704}})
    await page.goto(new URL('site.css',site).href)
    const report=await page.evaluate(async()=>{
      const html=await (await fetch('./')).text()
      const app=await (await fetch(html.match(/site\.js\?v=\d+/)[0])).text()
      const {createStage}=await import('./'+app.match(/stage\.js\?v=\d+/)[0])
      const canvas=document.createElement('canvas')
      canvas.width=1600
      canvas.height=704
      const stage=createStage(canvas)
      if(!await stage.select(3))throw Error('Redline unavailable')
      const gl=canvas.getContext('webgl2')
      function read(pass,yaw=0,pitch=0,amount=.65,shot=0){
        stage.draw(shot,0,0,pass,.65,{shot,yaw,pitch,amount})
        const rgba=new Uint8Array(canvas.width*canvas.height*4)
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
        if(gl.isContextLost()||gl.getError())throw Error('WebGL readback failed')
        return rgba
      }
      const parked=read(5),lit=read(0),dry=read(0,0,0,0)
      const body=Array(14).fill(0),wheels=Array(14).fill(0)
      let scarlet=0,glints=0,wetChange=0
      for(const ids of [parked,read(5,-.38,-.49),read(5,1.01,-.18),read(5,2.56,-.28)]){
        for(let i=0;i<ids.length;i+=4){
          if(!ids[i])continue
          const material=ids[i+1],part=ids[i+2]
          if(ids[i]!==1||part<1||part>17||material<1||material>13)throw Error('Corrupt diagnostic ID')
          const counts=part<14?body:wheels
          counts[material]++
          if(ids!==parked||material!==1)continue
          if(lit[i]>85&&lit[i]>lit[i+1]*2)scarlet++
          if(lit[i+1]>140&&lit[i+2]>140)glints++
          if(Math.abs(lit[i+1]-dry[i+1])>=8)wetChange++
        }
      }
      // These two head-on shots show both front tires outside the nose.
      // Count rubber alone to exclude the rim, hub and rotating details.
      const sidewalls={}
      for(const frame of [132,324]){
        const ids=read(5,0,0,.65,frame/24)
        const counts=[0,0],sumX=[0,0]
        for(let i=0;i<ids.length;i+=4){
          const wheel=ids[i+2]-14
          if(ids[i]!==1||ids[i+1]!==3||(wheel!==0&&wheel!==1))continue
          counts[wheel]++
          sumX[wheel]+=(i/4)%canvas.width
        }
        // Sort the visible tires by their actual screen positions.
        sidewalls[frame]=sumX[0]/counts[0]<sumX[1]/counts[1]?counts:counts.reverse()
      }
      const reset=read(5)
      if(!reset.every((v,i)=>v===parked[i]))throw Error('Projection leaked into diagnostic view')
      return {body,wheels,scarlet,glints,wetChange,sidewalls}
    })
    console.log(report)
    for(const id of [1,2,7,8,10,11,12,13])assert(report.body[id]>0,'Missing body finish '+id)
    for(const id of [3,4,9,10,11,12])assert(report.wheels[id]>0,'Missing wheel finish '+id)
    assert(report.scarlet>1000&&report.glints>50,'Paint lost its pigment or neutral highlights')
    assert(report.wetChange>100,'Dry and wet paint appear identical')
    for(const [frame,counts] of Object.entries(report.sidewalls))
      assert(counts.every(n=>n>400),'Nose hides a front tire at frame '+frame)
    const [left,right]=report.sidewalls[324]
    assert(left>right,'The left tire should show more rubber on the return at frame 324')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
