// Common render path for fully procedural studies. These own their camera
// and depth state. No screen-space subject textures are bound.
const common = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D field;
uniform float time,amount,energy,steering,split;
uniform int pass,mirrored;
uniform vec2 resolution,pointer,orbit;
uniform vec3 strike;
const float TAU=6.28318530718;
float sat(float v){return clamp(v,0.,1.);}
float sq(float x){return x*x;}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(float x){
 uint v=uint(x+317.)*2654435761u;
 v=(v^(v>>16))*2246822519u;
 v=(v^(v>>13))*3266489917u;
 return float(v^(v>>16))/4294967296.;
}
float n(vec3 p){return texture(field,p/64.).r;}
float cloud(vec3 p){
 float a=.5*n(p);
 p=p.zxy*2.05+9.7;
 a+=.27*n(p);
 p=p.yzx*2.17-5.2;
 return a+.15*n(p)+.08*n(p*2.13);
}
float aspect(){return resolution.x/resolution.y;}
float tall(){return 1.-smoothstep(.84,1.32,aspect());}
vec2 anchor(){return mix(vec2(.638,.52),vec2(.5,.677),tall());}
vec2 frame(){return vec2(aspect(),1.)/mix(1.,min(.65,aspect()),tall());}
vec3 film(vec3 linear){
 vec3 a=max(linear,vec3(0.));
 return pow(clamp((a*(2.51*a+.03))/(a*(2.43*a+.59)+.14),0.,1.),vec3(.476));
}
`
const compare='bool before(){return pass==1||(pass==3&&gl_FragCoord.x<split*resolution.x); }\n'
const screen=`void main(){
 vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(v*2.-1.,1.,1.);
}`

function compile(gl,vertex,fragment){
  const p=gl.createProgram()
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(p,shader)
    gl.deleteShader(shader)
  }
  return {p,u:{}}
}

function uniforms(gl,{p,u}){
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(p)+gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(' '))
  const count=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)
  for(let i=0;i<count;i++){
    const {name}=gl.getActiveUniform(p,i)
    u[name]=gl.getUniformLocation(p,name)
  }
}

// Redline can link its layers and exposure together. A link check or
// uniform lookup before the last submission would serialize that work.
export function createProgramBatch(gl){
  const ext=gl.getExtension('KHR_parallel_shader_compile')
  const programs=[]
  function add(vertex,fragment){
    const item=compile(gl,vertex,fragment)
    programs.push(item)
    return item
  }
  async function finish(){
    try{
      for(const {p} of programs)gl.linkProgram(p)
      if(ext){
        gl.flush()
        while(programs.some(({p})=>!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR))){
          if(gl.isContextLost())throw Error('WebGL context lost')
          await new Promise(resolve=>setTimeout(resolve,16))
        }
      }
      for(const item of programs)uniforms(gl,item)
    }catch(error){
      for(const {p} of programs)gl.deleteProgram(p)
      throw error
    }
  }
  return {add,finish}
}

// A study without a custom post pass can submit all of its layers together.
export async function createStudy(gl,field,layers){
  const batch=createProgramBatch(gl)
  const render=createSpace(gl,field,layers,batch)
  await batch.finish()
  return render
}

export function createSpace(gl,field,layers,batch){
  // An optional half-resolution reflected camera for horizontal surfaces.
  const reflect=layers.some(layer=>layer.reflect)
  const buffer=reflect?gl.createFramebuffer():null
  const depth=reflect?gl.createRenderbuffer():null
  const mirror=reflect?gl.createTexture():null
  let mw=0,mh=0
  const programs=layers.map(({vertex=screen,fragment,draw,reflect})=>{
    const vs=common+vertex,fs=common+compare+fragment
    const item=batch?batch.add(vs,fs):compile(gl,vs,fs)
    if(!batch){
      gl.linkProgram(item.p)
      uniforms(gl,item)
    }
    return {...item,draw,reflect}
  })
  return (time,x,y,pass,energy,{tap,amount=.65,steering=.5,yaw=0,pitch=0,split=.5,framing,neck,quality})=>{
    const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
    // Adaptive pixel scaling must leave the study's geometry unchanged.
    const axis=Math.min(quality?.width??width,quality?.height??height)
    function render(mirrored){
      const w=mirrored?Math.ceil(width/2):width,h=mirrored?Math.ceil(height/2):height
      const small=(mirrored?Math.ceil(axis/2):axis)<650
      gl.activeTexture(gl.TEXTURE3)
      if(mirrored){
        gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
        if(mw!==w||mh!==h){
          mw=w
          mh=h
          gl.bindTexture(gl.TEXTURE_2D,mirror)
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
          for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE)
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0)
          gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
          gl.bindRenderbuffer(gl.RENDERBUFFER,null)
        }
        gl.bindTexture(gl.TEXTURE_2D,null)
      }else{
        gl.bindTexture(gl.TEXTURE_2D,mirror)
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      }
      gl.bindVertexArray(null)
      gl.viewport(0,0,w,h)
      gl.disable(gl.BLEND)
      gl.disable(gl.CULL_FACE)
      gl.disable(gl.DEPTH_TEST)
      gl.depthMask(true)
      gl.clearDepth(1)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_3D,field)
      for(const {p,u,draw,reflect} of programs){
        if(mirrored&&!reflect)continue
        gl.useProgram(p)
        gl.uniform1i(u.pass??null,mirrored&&pass===3?0:pass)
        gl.uniform1i(u.mirrored??null,Number(mirrored))
        if(u.reflection)gl.uniform1i(u.reflection,3)
        gl.uniform1i(u.field??null,1)
        if(u.resolution)gl.uniform2f(u.resolution,w,h)
        if(u.orbit)gl.uniform2f(u.orbit,yaw,pitch)
        if(u.neck)gl.uniform2fv(u.neck,neck)
        if(u.framing)gl.uniform4fv(u.framing,framing)
        if(u.pointer)gl.uniform2f(u.pointer,x,y)
        if(u.strike)gl.uniform3f(u.strike,tap?.x??0,tap?.y??0,tap?time-tap.time:10)
        for(const [k,v] of Object.entries({time,amount,steering,energy,split}))
          if(u[k])gl.uniform1f(u[k],v)
        if(draw)draw(gl,small,pass,u)
        else gl.drawArrays(gl.TRIANGLES,0,3)
      }
    }
    if(reflect&&pass!==1&&pass!==4)render(true)
    render(false)
    gl.depthMask(true)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.activeTexture(gl.TEXTURE0)
  }
}
