import {createSpace} from '../space.js'
import {instrument} from '../orrery-instrument.js?v=1'
import {room,corona} from '../orrery-observatory.js?v=1'

const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`
const header = `#version 300 es
precision highp float;
uniform sampler2D image,prior,glow;
uniform float weight,frame;
in vec2 uv;
out vec4 color;
`

// Accumulate in linear light. The scene already applies its own display curve.
const accumulation = `
void main(){
  vec3 s=texture(image,uv).rgb;
  color=vec4(mix(texture(prior,uv).rgb,s*s,weight),1.);
}`
const bloom = `
void main(){
  vec2 stepUV=1./vec2(textureSize(image,0));
  vec3 sum=vec3(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 s=texture(image,uv+stepUV*vec2(x,y)).rgb;
    sum+=weight>0.?max(s-.55,0.):s;
  }
  color=vec4(sum/9.,1.);
}`
const finishing = `
void main(){
  vec3 base=texture(image,uv).rgb;
  vec3 haze=.06*texture(prior,uv).rgb+.12*texture(glow,uv).rgb;
  vec3 value=sqrt(base+haze*vec3(1.,.86,.73)*(1.-base));
  vec2 point=uv-.5;
  value*=1.-.16*dot(point,point);
  vec2 seed=gl_FragCoord.xy+frame*vec2(2.,7.);
  float grain=fract(52.982*fract(dot(seed,vec2(.06711056,.00583715))))-.5;
  color=vec4(value+grain*.014,1.);
}`

export function setup(width,height){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,preserveDrawingBuffer:true,
    powerPreference:'high-performance'})
  if(!gl?.getExtension('EXT_color_buffer_float'))throw Error('Need WebGL2 with floating point targets')
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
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
  let jitter=[0,0]
  const layers=[...room,...instrument,...corona].map(layer=>({
    ...layer,
    draw(gl,small,pass,u){
      if(u.filmOffset)gl.uniform2fv(u.filmOffset,jitter)
      if(layer.draw)layer.draw(gl,small,pass,u)
      else gl.drawArrays(gl.TRIANGLES,0,3)
    }
  }))
  const draw=createSpace(gl,field,layers)

  function target(divisor,format=gl.RGBA16F){
    const w=Math.ceil(width/divisor),h=Math.ceil(height/divisor)
    const texture=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE)
    const fbo=gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete framebuffer')
    return {w,h,fbo,texture}
  }
  const capture=target(1,gl.RGBA8),near=target(2),middle=target(4),far=target(8)
  let front=target(1),back=target(1)
  function shader(source){
    const program=gl.createProgram()
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,header+source]]){
      const sh=gl.createShader(type)
      gl.shaderSource(sh,code)
      gl.compileShader(sh)
      gl.attachShader(program,sh)
      gl.deleteShader(sh)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    const loc=name=>gl.getUniformLocation(program,name)
    return (dest,sources,weight,frame=0)=>{
      gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fbo??null)
      gl.viewport(0,0,dest?.w??width,dest?.h??height)
      gl.useProgram(program)
      for(const [i,input] of sources.entries()){
        gl.activeTexture(gl.TEXTURE0+i)
        gl.bindTexture(gl.TEXTURE_2D,input.texture)
        gl.uniform1i(loc(['image','prior','glow'][i]),i)
      }
      gl.uniform1f(loc('weight'),weight)
      gl.uniform1f(loc('frame'),frame)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
  }
  const accumulate=shader(accumulation),blur=shader(bloom),finish=shader(finishing)
  const pixels=new Uint8Array(width*height*4)
  // Rotated grid with stratified shutter times. The center is exactly frame / 24.
  const offsets=[[-.375,-.125],[.125,-.375],[-.125,.375],[.375,.125]]
  window.capture=async(frame,samples)=>{
    frame=frame%360
    for(let i=0;i<samples;i++){
      const t=(frame+((i+.5)/samples-.5)*.42+360)%360/24
      jitter=samples===1?[0,0]:offsets[i]
      draw(t,.5,.5,0,.65,{framing:[0,0,1,1]})
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D,capture.texture)
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,width,height)
      accumulate(back,[capture,front],1/(i+1))
      ;[front,back]=[back,front]
    }
    blur(near,[front],1)
    blur(middle,[near],0)
    blur(far,[middle],0)
    finish(null,[front,middle,far],0,frame)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failed')
    const response=await fetch('/pixels',{method:'POST',body:pixels})
    if(!response.ok)throw Error('Frame transfer failed')
  }
  return gpu
}
