import {createSpace,createProgramBatch} from './space.js?v=12'
import {instrument} from './orrery-instrument.js?v=2'
import {room,corona} from './orrery-observatory.js?v=1'

const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`
const header = `#version 300 es
precision highp float;
uniform sampler2D image,nearGlow,farGlow;
uniform float weight,frame;
in vec2 uv;
out vec4 color;
`

// Resolve the display curve in linear light, then diffuse only the highlights.
const accumulate = `
void main(){
  vec3 sampleColor=texture(image,uv).rgb;
  color=vec4(encode(sampleColor*sampleColor)*weight,1.);
}`
const bloom = `
void main(){
  vec2 stepUV=1./vec2(textureSize(image,0));
  vec3 sum=vec3(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 s=decode(texture(image,uv+stepUV*vec2(x,y)).rgb);
    sum+=max(s-weight,0.);
  }
  color=vec4(encode(sum/9.),1.);
}`
const finish = `
void main(){
  vec3 base=decode(texture(image,uv).rgb);
  vec3 haze=.06*decode(texture(nearGlow,uv).rgb)+.12*decode(texture(farGlow,uv).rgb);
  vec3 value=sqrt(base+haze*vec3(1.,.86,.73)*(1.-base));
  vec2 point=uv-.5;
  value*=1.-.16*dot(point,point);
  vec2 seed=gl_FragCoord.xy+frame*vec2(2.,7.);
  float grain=fract(52.982*fract(dot(seed,vec2(.06711056,.00583715))))-.5;
  color=vec4(value+grain*.014,1.);
}`

const grid=[[-.375,-.125],[.125,-.375],[-.125,.375],[.375,.125]]
const pair=[[-.25,-.25],[.25,.25]]
const wrap=t=>((t%15)+15)%15

function camera(t,aspect,directed,yaw,pitch,compact){
  const phase=t*Math.PI*2/15
  const push=Math.sin(phase/2)**2
  const distance=4.5-2.95*push
  const radius=directed?distance:4.6-.55*push
  // Match the elevation of the line of transit in the shared optics.
  const elevation=.026487*push+.23*Math.sin(phase)
  const lower=Math.asin(-1.25/radius)
  const tilt=Math.max(lower,Math.min(1.18,elevation+pitch))-elevation
  if(directed)return {yaw,pitch:tilt,framing:[0,0,1,1]}
  const portrait=Math.max(0,Math.min(1,(1.44-aspect)/.58))
  // Reserve room for the header and controls on short, embedded canvases.
  const x=(.135-.07*compact)*(1-portrait)
  const y=.04+.14*portrait+compact*(.09-.11*portrait)
  const fit=Math.min(1,aspect*1.12)
  const span=Math.min(.85-.24*compact,aspect*(.94-2*x-.26*compact*portrait))
  const scale=span*radius/(3.65*fit*(1+.09*push*push))
  return {yaw,pitch:tilt,framing:[x,y-38/768*(1-push),scale,radius/distance]}
}

export async function createOrrery(gl,field){
  const batch=createProgramBatch(gl)
  const float=gl.getExtension('EXT_color_buffer_float')
  const depth=gl.createRenderbuffer()
  function target(divisor,format){
    return {divisor,format,texture:gl.createTexture(),fbo:gl.createFramebuffer()}
  }
  const sample=target(1,gl.RGBA8)
  const format=float?gl.RGBA16F:gl.RGBA8
  const exposure=target(1,format)
  const near=target(2,format),middle=target(4,format),far=target(8,format)
  let jitter=grid[0]
  const layers=[...room,...instrument,...corona].map((layer,index)=>({
    ...layer,
    draw(gl,small,pass,u){
      if(index===0){
        // The room covers every pixel. Each shutter sample owns its depth.
        gl.bindFramebuffer(gl.FRAMEBUFFER,sample.fbo)
        gl.clear(gl.DEPTH_BUFFER_BIT)
      }
      if(u.filmOffset)gl.uniform2fv(u.filmOffset,jitter)
      layer.draw(gl,small,pass,u)
    }
  }))
  const render=createSpace(gl,field,layers,batch)
  // Eight-bit targets need display-space storage to preserve dark tones.
  const storage=float?`
    vec3 encode(vec3 linear){return linear;}
    vec3 decode(vec3 linear){return linear;}
  `:`
    vec3 encode(vec3 linear){return sqrt(linear);}
    vec3 decode(vec3 display){return display*display;}
  `
  const resolve=batch.add(vertex,header+storage+accumulate)
  const blur=batch.add(vertex,header+storage+bloom)
  const present=batch.add(vertex,header+storage+finish)
  await batch.finish()

  function resize(w,h){
    gl.activeTexture(gl.TEXTURE0)
    for(const output of [sample,exposure,near,middle,far]){
      const {divisor,texture,fbo}=output
      output.w=Math.ceil(w/divisor)
      output.h=Math.ceil(h/divisor)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texImage2D(gl.TEXTURE_2D,0,output.format,output.w,output.h,0,gl.RGBA,
        output.format===gl.RGBA8?gl.UNSIGNED_BYTE:gl.HALF_FLOAT,null)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
    gl.bindFramebuffer(gl.FRAMEBUFFER,sample.fbo)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
    gl.bindRenderbuffer(gl.RENDERBUFFER,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }

  function post({p,u},dest,source,weight=0){
    gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fbo??null)
    gl.viewport(0,0,dest?.w??sample.w,dest?.h??sample.h)
    gl.useProgram(p)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,source.texture)
    gl.uniform1i(u.image,0)
    if(u.weight)gl.uniform1f(u.weight,weight)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }

  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
  return (time,x,y,pass,energy,controls)=>{
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    if(sample.w!==w||sample.h!==h)resize(w,h)
    const {shot=-1,yaw=0,pitch=0,split=.5,tap}=controls
    const directed=shot>=0
    const height=gl.canvas.clientHeight
    const compact=height?Math.max(0,Math.min(1,(760-height)/190)):0
    const t=wrap(directed?shot:time)
    const {width=w,height:fullHeight=h}=controls.quality??{}
    const offsets=mobile||width*fullHeight>2500000?pair:grid
    const count=offsets.length
    const edge=Math.max(0,Math.min(w,Math.ceil(split*w-.5)))

    function expose(mode,start,end){
      if(start===end)return
      for(let i=0;i<count;i++){
        const delta=((i+.5)/count-.5)*.42/24
        const seconds=wrap(t+delta)
        const view=camera(seconds,w/h,directed,yaw,pitch,compact)
        jitter=offsets[i]
        render(seconds,x,y,mode,energy,{
          ...controls,...view,tap:tap&&{...tap,time:seconds-(time-tap.time+delta)}
        })
        if(i){
          gl.enable(gl.BLEND)
          gl.blendFunc(gl.ONE,gl.ONE)
        }
        post(resolve,exposure,sample,1/count)
      }
      gl.disable(gl.BLEND)
      post(blur,near,exposure,.55)
      post(blur,middle,near)
      post(blur,far,middle)
      gl.useProgram(present.p)
      const {u}=present
      gl.uniform1f(u.frame,t*24)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D,middle.texture)
      gl.uniform1i(u.nearGlow,1)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D,far.texture)
      gl.uniform1i(u.farGlow,2)
      // Filter each complete image before clipping the comparison at the divider.
      if(pass===3){
        gl.enable(gl.SCISSOR_TEST)
        gl.scissor(start,0,end-start,h)
      }
      post(present,null,exposure)
      gl.disable(gl.SCISSOR_TEST)
    }
    if(pass===3){
      expose(1,0,edge)
      expose(0,edge,w)
    }else expose(pass,0,w)
  }
}
