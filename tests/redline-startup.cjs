// Run each startup path in a fresh process. The ordinary viewport suite
// still checks the gallery's ten-second interaction deadline separately.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const site=new URL(process.env.SITE||'http://127.0.0.1:8241/')

async function inspect(parallel){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:800,height:352}})
    await page.goto(new URL('site.css',site).href)
    const report=await page.evaluate(async parallel=>{
      const html=await (await fetch('./')).text()
      const app=await (await fetch(html.match(/site\.js\?v=\d+/)[0])).text()
      const {createStage}=await import('./'+app.match(/stage\.js\?v=\d+/)[0])
      const canvas=document.createElement('canvas')
      canvas.width=800
      canvas.height=352
      const stage=createStage(canvas),gl=canvas.getContext('webgl2')
      let ashfall
      if(parallel){
        await stage.select(0)
        stage.draw(0,0,0)
        ashfall=canvas.toDataURL()
      }
      const extension=gl.getExtension.bind(gl),link=gl.linkProgram.bind(gl)
      const query=gl.getProgramParameter.bind(gl)
      const khr='KHR_parallel_shader_compile'
      const ext=parallel&&extension(khr)
      if(parallel&&!ext)throw Error('This check requires Chrome with parallel compilation')
      gl.getExtension=name=>name===khr&&!parallel?null:extension(name)
      let submitted,links=0,holding=parallel
      const started=new Promise(resolve=>{submitted=resolve})
      gl.linkProgram=p=>{links++;link(p)}
      gl.getProgramParameter=(p,key)=>{
        if(holding&&key===ext.COMPLETION_STATUS_KHR){submitted();return false}
        return query(p,key)
      }
      const begin=performance.now(),first=stage.select(3)
      if(parallel){
        // Keep activation pending through a real switch, even with warm drivers.
        await Promise.race([started,first.then(()=>{throw Error('Missed completion query')})])
        if(!await stage.select(0))throw Error('Could not return to Ashfall')
        const count=links,returning=stage.select(3)
        if(!await stage.select(0))throw Error('Later selection failed')
        holding=false
        if(await first||await returning)throw Error('Stale activation')
        stage.draw(0,0,0)
        if(canvas.toDataURL()!==ashfall)throw Error('Late result replaced the active scene')
        if(!await stage.select(3)||links!==count)throw Error('Repeated Redline build')
      }else if(!await first)throw Error('Missing synchronous fallback')
      const elapsed=Math.round(performance.now()-begin)
      const frames={}
      for(const [frame,pass] of [[0,0],[192,0],[288,0],[324,5]]){
        const shot=frame/24
        stage.draw(shot,0,0,pass,.65,{shot})
        if(gl.isContextLost()||gl.getError())throw Error('Invalid draw')
        frames[frame+'-'+pass]=canvas.toDataURL().split(',')[1]
      }
      if(parallel){
        // Reject a single link status check. A failed build must be retryable.
        const retry=createStage(canvas),expected=links,remove=gl.deleteProgram.bind(gl)
        let deleted=0
        gl.deleteProgram=p=>{deleted++;remove(p)}
        gl.getProgramParameter=(p,key)=>key===gl.LINK_STATUS?false:query(p,key)
        const rejected=await retry.select(3).then(()=>false,()=>true)
        gl.getProgramParameter=query
        if(!rejected||deleted!==expected||!await retry.select(3))throw Error('Failed build leaked or stuck')
        retry.draw(0,0,0,0,.65,{shot:0})
        if(canvas.toDataURL().split(',')[1]!==frames['0-0'])throw Error('Different retry image')
      }
      return {elapsed,frames}
    },parallel)
    for(const [key,value] of Object.entries(report.frames))
      report.frames[key]=createHash('sha256').update(Buffer.from(value,'base64')).digest('hex')
    console.log(parallel?'parallel':'fallback',report)
    return report.frames
  }finally{await browser.close()}
}
;(async()=>{
  const frames=await inspect(true)
  assert.equal(new Set(Object.values(frames)).size,4)
  assert.deepEqual(await inspect(false),frames)
})().catch(e=>{console.error(e);process.exitCode=1})
