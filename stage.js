// All studies share one context. Only compile a scene on its first visit.
const scenes=[
  async()=> (await import('./ashfall.js?v=24')).createAshfall,
  async()=> (await import('./undertow.js?v=22')).createUndertow,
  async()=> (await import('./flux.js?v=22')).createFlux,
  async()=> (await import('./redline.js?v=33')).createRedline,
  async()=> (await import('./monolith.js?v=22')).createMonolith,
  async()=> (await import('./eclipse.js?v=22')).createEclipse,
  async()=> (await import('./bloom.js?v=22')).createBloom,
  async()=> (await import('./orrery.js?v=2')).createOrrery
]

export function createStage(canvas){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
  if(!gl)throw new Error('WebGL 2 unavailable')
  const field=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_3D,field)
  const data=new Uint8Array(64**3)
  let seed=5125
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed>>>24
  }
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  const studies=[],pending=[]
  let shot=-1,request=0
  async function select(index){
    const ticket=++request
    if(!studies[index]){
      // A return visit can share a compile without reviving its old selection.
      if(!pending[index]){
        const create=await scenes[index]()
        if(ticket!==request)return false
        pending[index]=Promise.resolve(create(gl,field))
          .then(study=>{studies[index]=study})
          .finally(()=>{pending[index]=null})
      }
      await pending[index]
      if(ticket!==request)return false
    }
    shot=index
    return true
  }
  function draw(t,x,y,pass=0,energy=.65,controls={}){
    if(shot<0)return
    if(shot===2){
      const {yaw,pitch,steering,split,amount,tap,quality}=controls
      return studies[2](t,x,y,pass,energy,yaw,pitch,steering,split,amount,tap,quality)
    }
    return studies[shot](t,x,y,pass,energy,controls)
  }
  return {select,draw}
}
