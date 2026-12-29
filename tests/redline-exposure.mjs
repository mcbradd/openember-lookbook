/* Deterministic shutter regression. Exercise the actual draw callbacks and
 * alpha uploads on the CPU. No scene assets, renderer or film are needed. */
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const source=await readFile(process.argv[2]||new URL('../redline-post.js',import.meta.url))
const {createExposure}=await import('data:text/javascript;base64,'+source.toString('base64'))
const near=(a,b)=>assert(Math.abs(a-b)<1e-10,a+' != '+b)
const allowed=f=>Math.round(f)%12!==7

function capture(width,coarse,quality){
  const height=Math.round(width*.44)
  let draws,edges,links=0
  const pose=(t,sampleX=0,sampleY=0)=>{
    assert(allowed(t*24),'reserved sample')
    return {camera:[0,1,5],car:[0,0,0],center:[.5,.5],yaw:0,pan:0,tilt:0,
      bank:0,lens:1,sampleX,sampleY,wheelSpin:[t,t,t,t],wheelSteer:[0,0]}
  }
  // One radian per second encodes the reprojected time span in rotation.
  const noop=()=>{}
  let blending=false,alpha=0,accumulating=0
  const gl=new Proxy({
    drawingBufferWidth:width,drawingBufferHeight:height,
    getExtension:()=>({}),getParameter:()=>'GeForce RTX',
    uniform4f(name,x,y){
      if(name!=='filmNow')return
      const d=draws.at(-1)
      near(x,.5+d.x/width)
      near(y,.5+d.y/height)
    },
    uniform4fv(name,values){if(name==='rotation')draws.at(-1).span=values[0]*24},
    uniform1i(name,value){if(name==='accumulate')accumulating=value},
    BLEND:1,CONSTANT_ALPHA:2,ONE_MINUS_CONSTANT_ALPHA:3,
    enable(key){if(key===gl.BLEND)blending=true},
    disable(key){if(key===gl.BLEND)blending=false},
    blendColor(r,g,b,a){alpha=a},
    blendFunc(src,dst){
      if(blending)assert(src===gl.CONSTANT_ALPHA&&dst===gl.ONE_MINUS_CONSTANT_ALPHA)
    },
    drawArrays(){if(accumulating)draws.at(-1).alpha=blending?alpha:1}
  },{get:(obj,key)=>obj[key]??noop})
  globalThis.matchMedia=()=>({matches:coarse})
  const batch={add(){links++;return {p:{},u:{filmNow:'filmNow',rotation:'rotation',accumulate:'accumulate'}}}}
  const expose=createExposure(gl,batch,t=>{edges.push(t*24);return pose(t)})
  assert.equal(links,1)
  return f=>{
    assert(allowed(f))
    edges=[]
    draws=[]
    expose(f/24,(t,x,y)=>{
      draws.push({time:24*t-f,x:x*width,y:y*height,alpha:1,span:0})
      return pose(t,x,y)
    },{quality})
    assert(!blending)
    // Undo the running mean to recover each draw's final contribution.
    let rest=1
    for(let i=draws.length-1;i>=0;i--){
      const d=draws[i]
      assert(d.alpha>0&&d.alpha<=1)
      d.weight=rest*d.alpha
      rest*=1-d.alpha
    }
    near(rest,0)
    const mean=fn=>draws.reduce((n,d)=>n+fn(d)*d.weight,0)
    for(const k of ['x','y','time'])near(mean(d=>d[k]),0)
    if(edges.length){
      assert.equal(edges.length,draws.length+1)
      const duration=edges.at(-1)-edges[0]
      assert(duration>0&&duration<=.5+1e-10)
      for(const [i,d] of draws.entries()){
        near(d.time+f,(edges[i]+edges[i+1])/2)
        near(d.span,edges[i+1]-edges[i])
        near(d.weight*duration,d.span)
      }
    }
    return {count:draws.length,profile:['x','y','time','span'].map(k=>mean(d=>Math.abs(d[k])))}
  }
}

const jumps=[]
for(const [width,grid,peak] of [[800,4,11],[1904,2,7],[2100,1,3]]){
  const render=capture(width,false),touch=capture(width,true)
  // Compare spatial spread (px), temporal spread and integration span
  // (frames). All three must be continuous as samples appear or disappear.
  for(const frame of [121,123,169,171,244,246,277,280,322,329]){
    const a=render(frame-.0001),b=render(frame+.0001)
    const jump=Math.max(...a.profile.map((x,i)=>Math.abs(x-b.profile[i])))
    if(jump>=.0002)jumps.push({width,frame,jump})
  }
  for(let f=0;f<=360;f+=.125){
    // Leave a quarter-frame for the complete exposure on each side.
    if(!allowed(f)||!allowed(f-.26)||!allowed(f+.26))continue
    const d=render(f)
    assert.equal(touch(f).count,1)
    assert(d.count<=peak)
    if(f===0||f===360)assert.equal(d.count,grid)
    if(f===144||f===264)near(d.profile[3],24/76/3)
    if(f===288||f===312){
      assert.equal(d.count,peak)
      near(d.profile[3],.5/peak)
    }
  }
  console.log(width,'maximum draws',peak,'coarse pointer 1')
}
assert.deepEqual(jumps,[],'Discontinuous shutter samples '+JSON.stringify(jumps))

// A resolution cut must not increase the number of scene draws.
for(const pixels of [479999,480000,480001,1699999,1700000,1700001]){
  const quality={width:pixels,height:1}
  const parked=pixels<480000?4:pixels<1700000?2:1
  const peak=pixels<480000?11:pixels<1700000?7:3
  for(const width of [2100,1904,800,1904,2100]){
    const render=capture(width,false,quality)
    assert.equal(render(0).count,parked)
    assert.equal(render(288).count,peak)
    assert.equal(capture(width,true,quality)(288).count,1)
  }
}
