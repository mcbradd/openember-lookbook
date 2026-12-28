// Four original photographic plates, lit in real time. All spatial calculations
// use the full plate, so a phone crop keeps the same light sources as a wide shot.
import {createFlux} from './flux.js'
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
  return shot==4?.69:.63;
}
vec2 crop(){
  float h=max(frame(),aspect()/2.25);
  return vec2(aspect()/2.25,1.)/h;
}
vec2 origin(){
  return vec2(focal(),.43)*(1.-crop()*vec2(1.,frame()))-vec2(0.,shift()*crop().y);
}
`

const light = `#version 300 es
${uniforms}
precision highp sampler3D;
uniform sampler2D plate;
uniform sampler3D field;
in vec2 uv;
out vec4 frag;

float noise(vec3 p){return texture(field,p/64.).r;}
float fbm(vec3 p){
  float v=noise(p)*.51;
  p=p.yzx*2.08+9.1;
  v+=noise(p)*.26;
  p=p.zxy*2.03-8.1;
  v+=noise(p)*.15;
  return v+.08*noise(p*2.11);
}
float band(float dist,float width){return exp(-abs(dist)*width);}

void main(){
  vec2 st=uv*crop()+origin();
  vec2 q=st*vec2(2.25,1.);
  vec2 mouse=(pointer*.5+.5-uv)*vec2(aspect(),1.);
  float pool=bell(mouse*4.);
  vec4 f=texture(flow,uv);
  vec2 gust=wind(f);
  float speed=length(gust);
  float ink=f.b, heat=f.a;
  float bias=2.*steering-1.;
  vec3 base=texture(plate,st).rgb, fx=vec3(0.);
  float lum=dot(base,vec3(.26,.64,.1));
  float t=time, a=energy;
  if(shot==0){
    // Moving billows in the backlight, with a cool, thinner layer in front.
    vec2 p=q-vec2(1.07,.75);
    float height=-p.y;
    float width=.11+.42*abs(height);
    float rim=1.-smoothstep(1.08,1.15+sq(q.y-.38)*.42,q.x);
    vec3 c=vec3(p*vec2(6.,4.7),.18*t);
    c.x+=sin(p.y*5.-t*.55)*.38+.32*sin(t*.62);
    c.y+=t*.53;
    c.x-=height*bias*3.2;
    c.xy-=gust*.95;
    float billow=fbm(c+vec3(1.7*noise(c*.68),-.6,1.));
    float detail=fbm(c*1.56+billow*3.8+vec3(0.,.65*t,0.));
    float density=smoothstep(.28,.79,.6*billow+.4*detail);
    float smoke=exp(-sq((p.x+(.32-bias*.85)*height)/width))*rim*smoothstep(-.10,.17,height);
    float pulse=.6+.18*sin(4.6*t)+.10*sin(9.7*t)+.09*sin(17.4*t)+.27*sin(1.9*t);
    float flash=sq(sat(noise(vec3(t*1.3,1.,1.))+.3))*pulse;
    float hot=smoothstep(.08,.55,base.r-base.b)*smoothstep(.18,.99,base.r);
    vec3 fire=vec3(1.,.32,.036);
    fx+=fire*hot*(.18+.55*flash+pool*.4);
    fx+=vec3(1.,.29,.055)*smoke*density*(1.18+.44*pulse)*sat(1.14-height);
    fx-=base*smoke*smoothstep(.24,.74,density)*.82;
    fx+=fire*bell(p*vec2(4.8,10.))*(.13+.46*pulse);
    fx+=fire*pool*(.14+.23*hot);
    // Specular sweep follows the curved bright rim of the visor.
    vec2 sun=q-vec2(1.157+.018*pointer.x,.29+.076*sin(.92*t)+pointer.y*.06);
    fx+=vec3(1.,.54,.19)*(.43*bell(sun*10.)+.35*band(sun.y,320.)*band(sun.x,4.))*(.7+.3*pulse);
    float veil=fbm(vec3(q*vec2(3.,7.)-vec2(t*.48,-t*.33),.19*t));
    fx+=vec3(.34,.29,.25)*smoothstep(.45,.89,veil)*smoothstep(.5,1.1,q.y);
    // Inject hot eddies where the viewer draws, cooling into soft smoke.
    float flame=ink*(.35+1.4*detail+.55*speed);
    fx+=vec3(.84,.26,.034)*flame+vec3(1.,.76,.32)*heat*heat*.84;
    fx+=vec3(.20,.18,.17)*ink*(1.-heat)*smoothstep(.4,.86,density);
  }else if(shot==1){
    // Sample a moving wave field in angular coordinates around the surface light.
    vec2 p=q-vec2(1.51+.12*pointer.x+bias*.68,-.22);
    float slope=p.x/(p.y+.25);
    float shafts=noise(vec3(slope*19.-t*.36,t*.28,1.))*.65+
                 noise(vec3(slope*47.,t*.32,2.))*.35;
    float fine=noise(vec3(slope*128.,t*.6,4.));
    float beams=pow(shafts,2.)*(.6+fine*.66)*bell(vec2(slope*.96,p.y*.74));
    vec2 s=q*vec2(7.,16.)-gust*1.6;
    float waves=noise(vec3(s*.6,t*.29));
    float lens=fbm(vec3(s+waves*2.4+vec2(.5*t,0.),.44*t));
    float caustic=band(lens-.51,37.)+.52*band(lens-.5,10.);
    fx+=vec3(.29,.76,1.)*beams*(.38+lum*.62);
    fx+=vec3(.7,1.,1.)*caustic*lum*.48;
    fx+=vec3(.02,.66,.88)*(pool*.21+sq(sat((base.g-base.r)*4.))*waves*.16);
    fx-=base*(.18-.15*waves);
    float edge=length(vec2(dFdx(ink),dFdy(ink)))*resolution.y*.038;
    fx+=vec3(.13,.85,1.)*(min(edge,.4)+ink*(.38+caustic*.44)+.37*heat);
  }else if(shot==3){
    // Pool streaks, spray and a moving band of light on metallic paint.
    float ground=smoothstep(.71,.98,q.y);
    vec2 road=vec2(q.x*27.,.93/(max(.06,q.y-.61)));
    float ripples=noise(vec3(road,t*1.85));
    float glint=band(ripples-.48,21.)*ground;
    float sweep=mod(time*.60+1.5,4.3)-.87;
    float light=band(q.x+q.y*.35-sweep,6.);
    float wet=fbm(vec3(q*vec2(3.,10.)-vec2(t*.48,0.),time*.23));
    fx+=base*glint+vec3(.76,.82,.98)*light*(lum*.92+.048);
    fx+=vec3(.78,.15,.13)*(.12+base.r)*sq(wet)*.66;
    fx+=vec3(.6,.71,.82)*smoothstep(.48,.92,wet)*band(q.y-.73,7.)*.58;
    vec2 head=q-vec2(1.351,.599);
    fx+=vec3(.65,.76,1.)*(band(head.y+.061*head.x,131.)*band(head.x,3.4)*.67+
        bell(head*vec2(6.,18.))*.35)*(.65+light);
    fx+=vec3(.87,.23,.15)*pool*.23;
    fx+=vec3(.55,.66,1.)*ink*(.14+wet*.56)+vec3(1.,.14,.05)*heat*(.18+base.r*.98);
    fx+=vec3(.72,.81,1.)*band(mouse.y,180.)*band(mouse.x,3.)*heat;
  }else{
    // Wind sculpts a low sheet of dust. The water catches the solar highlight.
    vec2 s=q*vec2(4.,11.);
    float swirl=fbm(vec3(s*.54-vec2(t*.55+bias*q.y*3.,.21*t)-gust,.13*t));
    float dust=fbm(vec3(s+swirl*2.-vec2(t*1.49,0.),time*.14));
    float ground=band(q.y-.69+.095*(swirl-.5),10.);
    float fog=ground*smoothstep(.24,.87,dust)*1.1;
    vec2 sun=q-vec2(1.736,.304);
    float light=bell(sun*4.5)*(.8+.2*sin(1.67*t));
    vec2 axis=vec2(.93,.37);
    float shafts=noise(vec3(dot(sun,axis)*39.,t*.21,sun.y*.93));
    fx+=(vec3(1.,.72,.43)-base)*fog;
    fx+=vec3(1.,.71,.44)*(.19*light+shafts*.31*band(length(sun),2.6)+pool*.18);
    float lake=smoothstep(.73,.84,q.y)*band(sun.x,3.);
    float glitter=noise(vec3(q*vec2(48.,241.),t*1.6));
    fx+=vec3(1.,.87,.67)*lake*smoothstep(.64,.94,glitter)*.88;
    fx+=(vec3(1.,.72,.36)-.73*base)*ink*(.3+dust)+vec3(1.,.83,.5)*heat*.47;
  }
  vec3 col=(pass==1||(pass==3&&uv.x<split))?base:pass==2?max(fx,vec3(0.))*1.6:base+fx*(a*1.32);
  float tail=1.-smoothstep(frame()-min(.24,frame()*.28),frame()+.003,uv.y-shift());
  col*=mix(1.,smoothstep(-.01,.16,st.y),sat(shift()*16.));
  col*=mix(tail,1.,smoothstep(.80,1.,frame()));
  frag=vec4(col,1.);
}`

// Layered depth distribution. Each particle follows an analytic trajectory so
// a seek, paused comparison and offline capture agree on the same time sample.
const particles = `#version 300 es
${uniforms}
out vec4 color;
out vec3 shape;
float hash(float x){return fract(sin(mod(x,728.19)*13.721)*4385.312);}
void main(){
  float id=float(gl_VertexID)+1.;
  float x=hash(id), y=hash(id+364.), z=hash(id+132.), seed=hash(id+572.);
  float nearZ=pow(z,5.), t=time, bias=2.*steering-1.;
  float angle=0., ratio=1., size=1., intensity=1.;
  vec3 tint;
  vec2 pos;
  if(shot==0){
    float life=fract(y+t*(.065+.135*seed+.032*z));
    float up=life*(.46+.69*z);
    float dx=sin(seed*113.+life*11.+t*1.4);
    pos=vec2(.94+(x-.46)*1.56+(-.53+bias*.91)*up+.095*sin(life*6.+seed*31.)+.021*dx,
             .97+.26*(x-.5)-up+.038*sin(life*14.+x*61.));
    float flick=sq(sin(t*(2.+seed*4.)+x*193.));
    size=(3.+z*4.+nearZ*15.)*(.6+flick*.63);
    angle=.44+.63*cos(life*5.+x*176.)+.41*dx;
    ratio=1.4+seed*3.;
    intensity=smoothstep(.0,.17,life)*(1.-smoothstep(.58,1.,life))*(.28+.9*flick);
    tint=mix(vec3(1.,.117,.009),vec3(1.,.67,.15),seed*seed);
  }else if(shot==1){
    pos=vec2(fract(x+.031*sin(y*79.+t*.41)+t*.009)*2.25,fract(y-t*(.012+seed*.019)+.017*cos(t*.58+x*136.)));
    size=2.+nearZ*11.+2.*seed;
    intensity=(.09+.39*seed)*sq(.55+.45*sin(t*.87+x*142.));
    tint=vec3(.35,.92,1.);
  }else if(shot==3){
    float life=fract(y+t*(.87+z*.64));
    pos=vec2(2.25*x+.23+(-.31+bias*.74)*life,life*1.21-.15);
    size=12.+38.*z+nearZ*42.;
    ratio=10.+17.*z;
    angle=atan((.31-bias*.74)/1.21)+.02*sin(t*2.+seed*91.);
    intensity=(.064+seed*.27)*(.35+.65*sin(life*3.14));
    tint=x>.59?vec3(1.,.53,.56):vec3(.73,.83,1.);
  }else{
    float life=fract(x+t*(.03+z*.06));
    pos=vec2(fract(life+bias*(y-.5)*.33)*2.25,y*.83+.12+.033*sin(life*16.+seed*52.));
    size=3.+nearZ*14.+seed*3.;
    intensity=(.08+.46*seed)*sin(life*3.14);
    tint=vec3(1.,.78,.43);
    ratio=1.6;
    angle=1.35;
  }
  vec2 st=(pos/vec2(2.25,1.)-origin())/crop();
  vec4 f=texture(flow,clamp(st,0.,1.));
  st+=wind(f)*(.038+.094*z)/vec2(aspect(),1.);
  intensity*=1.+f.b*3.+f.a*5.;
  vec2 delta=(st-(pointer*.5+.5))*vec2(aspect(),1.);
  float field=bell(delta*4.3);
  st+=vec2(delta.y,-delta.x)*field*(1.2+z)*energy/vec2(aspect(),1.);
  st+=vec2(pointer.x*.017,pointer.y*.012)*nearZ;
  gl_Position=vec4(st*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize=max(1.4,size*resolution.y/860.*(.74+.56*energy));
  color=vec4(tint,intensity*(.14+1.24*energy)*(.61+field*2.1+seed*.73));
  shape=vec3(angle,ratio,nearZ);
}`
const glow = `#version 300 es
precision highp float;
uniform float clipX;
in vec4 color;
in vec3 shape;
out vec4 frag;
void main(){
  if(gl_FragCoord.x<clipX)discard;
  vec2 p=gl_PointCoord*2.-1.;
  float a=shape.x;
  vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  float bloom=exp(-dot(p,p)*4.6);
  r.x*=shape.y;
  float streak=exp(-dot(r,r)*4.1);
  float intensity=shape.y>8.?streak:(.27*bloom+streak*1.55);
  frag=vec4(color.rgb*(intensity*color.a),0.);
}`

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
  for(const key of ['resolution','pointer','shot','pass','time','energy','plate','field','flow','split','steering','clipX'])
    loc[key]=gl.getUniformLocation(p,key)
  return {p,loc}
}

export function createStage(canvas){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
  if(!gl) throw new Error('WebGL 2 unavailable')
  const sky=link(gl,screen,light), sparks=link(gl,particles,glow)
  const texture=gl.createTexture(), field=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.bindTexture(gl.TEXTURE_3D,field)
  const data=new Uint8Array(64**3)
  let seed=5125
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed>>>24
  }
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  let flux, flow, shot=-1, request=0
  async function select(index){
    const ticket=++request
    if(index===2){
      if(!flux) flux=createFlux(gl)
    } else {
      const img=new Image()
      img.src=new URL(''+plates[index]+'.webp',import.meta.url).href
      await img.decode()
      if(ticket!==request)return false
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    }
    flow?.reset()
    shot=index
    return true
  }
  function draw(t,x,y,pass=0,energy=.65,controls={}){
    const {yaw=0,pitch=0,steering=.5,split=.5,down=false,flowTime=t}=controls
    if(shot<0)return
    if(shot===2)return flux(t,x,y,pass,energy,yaw,pitch,steering,split)
    if(!flow)flow=createFlow(gl)
    flow.update(flowTime,x,y,down,canvas.width/canvas.height,shot)
    flow.bind(2)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.bindVertexArray(null)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.disable(gl.CULL_FACE)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_3D,field)
    function bind({p,loc}){
      gl.useProgram(p)
      gl.uniform2f(loc.resolution,canvas.width,canvas.height)
      gl.uniform2f(loc.pointer,x,y)
      gl.uniform1i(loc.flow,2)
      gl.uniform1f(loc.split,split)
      gl.uniform1f(loc.steering,steering)
      gl.uniform1f(loc.clipX,pass===3?split*canvas.width:0)
      gl.uniform1i(loc.shot,shot)
      gl.uniform1i(loc.pass,pass)
      gl.uniform1f(loc.time,t)
      gl.uniform1f(loc.energy,energy)
    }
    bind(sky)
    gl.uniform1i(sky.loc.plate,0)
    gl.uniform1i(sky.loc.field,1)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(pass===1)return
    bind(sparks)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.drawArrays(gl.POINTS,0,[1060,2300,0,4100,1300][shot])
    gl.disable(gl.BLEND)
  }
  return {select,draw,reset:()=>flow?.reset()}
}
