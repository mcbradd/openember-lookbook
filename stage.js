// Render the environment, shaded subjects, then screen effects and weather.
// Map camera coordinates through the same crop in every pass.
import {createFlux} from './flux.js?v=5'
import {createFlow} from './flow.js'
const plates = ['ashfall', 'undertow', 'flux', 'redline', 'monolith']

const screen = `#version 300 es
out vec2 uv;
void main(){
  vec2 p = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv = vec2(p.x,1.-p.y);
  gl_Position = vec4(p*2.-1.,0.,1.);
}`

const uniforms = `
precision highp float;
precision highp int;
uniform vec2 resolution, pointer;
uniform float time, energy, steering, split;
uniform highp sampler2D flow;
vec2 wind(vec4 f){return (f.rg*255.-128.)/160.;}
uniform int shot, pass;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(vec2 v){return exp(-dot(v,v));}
float aspect(){return resolution.x/resolution.y;}
float shift(){
  return sat((1.-aspect())*2.)*(shot==0?0.:shot==3?.136:.092);
}
float frame(){return min(1.,.46+aspect()*.51)-1.96*shift();}
float focal(){
  if(shot==1) return .54;
  if(shot==3) return .46;
  return shot==4?.76:.59;
}
vec2 crop(){
  float h=max(frame(),aspect()/2.25);
  return vec2(aspect()/2.25,1.)/h;
}
vec2 origin(){
  return vec2(focal(),.43)*(1.-crop()*vec2(1.,frame()))-vec2(0.,shift()*crop().y);
}
`

function link(gl, vs, fs) {
  const p=gl.createProgram()
  for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(p,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p)+' '+gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(' '))
  const loc={}
  for(const key of ['resolution','pointer','shot','pass','time','energy','plate','field','flow','split','steering','clipX','amount','landscape','scene','world','haven'])
    loc[key]=gl.getUniformLocation(p,key)
  return {p,loc}
}

import {surfaces} from './surfaces.js'
import {common,background} from './worlds.js'
import {deform,material} from './actors.js'
import {finish} from './composite.js'
import {contacts,trajectories,sprite} from './weather.js'

export function createStage(canvas){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
  if(!gl)throw new Error('WebGL 2 unavailable')
  const prefix='#version 300 es\n'+uniforms+common
  const sky=link(gl,screen,prefix+background)
  const actor=link(gl,prefix+deform,prefix+material)
  const composite=link(gl,screen,prefix+finish)
  const particles=link(gl,prefix+trajectories,prefix+sprite)
  function texture(){
    const tex=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,tex)
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    return tex
  }
  const textures={plate:texture(),landscape:texture(),haven:texture(),world:texture(),scene:texture()}
  function target(tex){
    const fb=gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    return fb
  }
  const world=target(textures.world),scene=target(textures.scene)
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
  const studies=[]
  let flux,flow,shot=-1,request=0,width=0,height=0
  const meshes=[],rain=contacts(gl)
  async function select(index){
    const ticket=++request
    if(index<=1||index===3||index>=5){
      if(!studies[index]){
        const module=index===3?await import("./redline.js"):index===0?await import("./ashfall.js"):index===1?await import("./undertow.js"):index===5?await import("./eclipse.js"):await import("./bloom.js")
        if(ticket!==request)return false
        studies[index]=(index===3?module.createRedline:index===0?module.createAshfall:index===1?module.createUndertow:index===5?module.createEclipse:module.createBloom)(gl,field)
      }
    }else if(index===2){
      if(!flux)flux=createFlux(gl)
    }else{
      const names=[plates[index],['caldera',null,null,'garage','storm'][index],index===4?'haven':null]
      const images=await Promise.all(names.map(async name=>{
        if(!name)return
        const img=new Image()
        img.src=new URL(name+'.webp',import.meta.url).href
        await img.decode()
        return img
      }))
      if(ticket!==request)return false
      gl.activeTexture(gl.TEXTURE0)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      images.forEach((img,i)=>{
        if(!img)return
        gl.bindTexture(gl.TEXTURE_2D,Object.values(textures)[i])
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
      })
      meshes[index]??=surfaces(gl,index)
    }
    flow?.reset()
    shot=index
    return true
  }
  function draw(t,x,y,pass=0,energy=.65,controls={}){
    const {yaw=0,pitch=0,steering=.5,split=.5,down=false,flowTime=t,amount=.65}=controls
    if(shot<0)return
    if(studies[shot])return studies[shot](t,x,y,pass,energy,controls)
    if(shot===2)return flux(t,x,y,pass,energy,yaw,pitch,steering,split,amount,controls.tap)
    if(!flow)flow=createFlow(gl)
    flow.update(flowTime,x,y,down,canvas.width/canvas.height,shot)
    flow.bind(2)
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.disable(gl.CULL_FACE)
    const resize=width!==canvas.width||height!==canvas.height
    width=canvas.width;height=canvas.height
    gl.viewport(0,0,width,height)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_3D,field)
    const slots={plate:0,landscape:3,haven:4,world:5,scene:6}
    for(const [key,unit] of Object.entries(slots)){
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,textures[key])
      if(resize&&unit>=5)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    }
    function bind({p,loc}){
      gl.useProgram(p)
      gl.uniform2f(loc.resolution,width,height)
      gl.uniform2f(loc.pointer,x,y)
      for(const [key,unit] of Object.entries(slots))gl.uniform1i(loc[key],unit)
      gl.uniform1i(loc.flow,2)
      gl.uniform1i(loc.field,1)
      gl.uniform1f(loc.split,split)
      gl.uniform1f(loc.steering,steering)
      gl.uniform1f(loc.amount,amount)
      gl.uniform1f(loc.clipX,pass===3?split*width:0)
      gl.uniform1i(loc.shot,shot)
      gl.uniform1i(loc.pass,pass)
      gl.uniform1f(loc.time,t)
      gl.uniform1f(loc.energy,energy)
    }
    if(pass!==1){
      gl.bindFramebuffer(gl.FRAMEBUFFER,world)
      bind(sky)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene)
      gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER,scene)
      bind(actor)
      gl.bindVertexArray(meshes[shot].vao)
      gl.drawArrays(gl.TRIANGLES,0,meshes[shot].count)
      gl.bindVertexArray(null)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    bind(composite)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(pass===1||pass===4)return
    bind(particles)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,shot===4?gl.ONE_MINUS_SRC_ALPHA:gl.ONE)
    if(shot===3){
      gl.bindVertexArray(rain)
      gl.drawArraysInstanced(gl.POINTS,0,4,3400)
      gl.bindVertexArray(null)
    }else gl.drawArrays(gl.POINTS,0,[1170,42,0,0,590][shot])
    gl.disable(gl.BLEND)
  }
  return {select,draw,reset:()=>flow?.reset()}
}
