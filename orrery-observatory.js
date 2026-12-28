import {optics} from './orrery-optics.js?v=1'

// Wall coordinates are measured in metres from the centre of each bay.
const hall = optics + `
const float floorY=-1.42;
const float radius=5.25;
float box(vec2 p,vec2 size){
  vec2 d=abs(p)-size;
  return max(d.x,d.y);
}
float edge(float d,float blur){return 1.-smoothstep(-blur,blur,d);}
vec2 wallDistance(vec3 start,vec3 ray){
  vec2 direction=sign(ray.xz);
  return (radius-start.xz*direction)/max(abs(ray.xz),vec2(.000001));
}
float arch(vec2 p,float size){
  return max(length(vec2(p.x,max(p.y,0.)))-size,-p.y-2.5);
}
vec3 stone(vec2 p,float blur){
  vec3 color=vec3(.013,.018,.021);
  float panel=box(vec2(abs(mod(p.x+1.,2.)-1.)-.5, p.y+.35),vec2(.39,1.47));
  color*=1.+.6*edge(abs(panel)-.04,blur)-.5*edge(abs(panel+.08)-.024,blur);
  return color;
}
vec3 masonry(vec3 q,float blur){
  float x=abs(q.x), y=q.y;
  float lit=q.z<-5.?1.:.44;
  float sky=lit*mix(.65,.15,smoothstep(-.15,.15,q.x));
  vec2 window=vec2(x-2.47,y-1.49);
  float d=arch(window,.68);
  vec3 color=stone(q.xy,blur);
  color*=.58+.5*sat(y+.85);
  color+=vec3(.027,.032,.031)*edge(abs(d-.13)-.056,blur);
  color*=1.-.83*edge(d-.075,blur);
  float archTop=window.y;
  float vertical=min(abs(window.x),abs(abs(window.x)-.386));
  float horizontal=abs(mod(window.y+.23,.46)-.23);
  float radial=min(abs(abs(window.x)-.55*archTop),abs(abs(window.x)-1.75*archTop));
  float bars=mix(min(vertical,horizontal+.009),min(radial,abs(length(window)-.39)),smoothstep(-blur,blur,archTop));
  float pane=1.-edge(bars-.026,blur);
  float cloudiness=cloud(vec3(q.xy*1.65,4.));
  float light=sat(.08+.37*(y+1.16));
  vec3 glass=vec3(.25,.55,.68)*sky*(.025+light*light)*(.33+1.12*cloudiness);
  color=mix(color,glass*(.09+.91*pane),edge(d,blur));
  color+=vec3(.06,.11,.12)*sky*edge(abs(y+1.06)-.042,blur)*edge(abs(window.x)-.86,blur);
  float frame=box(vec2(mod(x,.8)-.4,y+1.91),vec2(.32,.21));
  color*=1.+edge(abs(frame)-.028,blur)*.6;
  float door=box(vec2(x-.47,y+.23),vec2(.43,1.84));
  color*=1.-.44*edge(door,blur);
  color+=vec3(.03,.026,.021)*edge(abs(door)-.042,blur);
  float col=min(abs(x-1.28),abs(x-3.68));
  float molding=min(abs(y+1.02),min(abs(y+1.13),abs(y+1.32)));
  float flutes=.5+.5*cos(col*125.);
  float shaft=edge(col-.24,blur);
  vec3 brass=vec3(.068,.064,.048)*(.33+cloudiness);
  vec3 pillar=vec3(.018,.019,.021)*(.65+.5*flutes)*(.6+sat((.25-col)*3.));
  pillar+=brass*edge(molding-.04,blur);
  color=mix(color,pillar,shaft);
  color+=brass*edge(molding-.019,blur)*edge(col-.38,blur);
  color+=brass*.6*edge(abs(y+1.05)-.035,blur)*edge(abs(window.x)-.96,blur);
  color*=.6+.5*cloudiness;
  color*=.66+.34*sat(2.6-y);
  return color;
}
vec3 walls(vec3 start,vec3 ray,float blur){
  vec2 plane=wallDistance(start,ray);
  vec3 pos=start+min(plane.x,plane.y)*ray;
  if(plane.x<plane.y)pos.xz=pos.zx;
  return masonry(pos,blur);
}
vec3 marble(vec3 p,vec3 ray){
  float shade=cloud(p*2.3);
  vec3 reflection=walls(p,vec3(ray.x,-ray.y,ray.z),.11);
  float vein=cloud(p*5.5+3.*shade);
  float seam=edge(abs(mod(p.x+.6,1.2)-.6)-.014,.018);
  vec3 floorColor=vec3(.016,.022,.024)*(.52+shade)*(1.-.56*seam);
  floorColor+=vec3(.018,.021,.018)*edge(abs(vein-.52)-.008,.031);
  floorColor+=reflection*(.22+.33*shade);
  floorColor+=vec3(.07,.1,.11)*exp(-sq((p.z+2.3)/.89))*(.23+.56*shade);
  return floorColor*(.21+.79*smoothstep(.625,.93,length(p.xz)));
}
vec3 lamp(vec3 ro,vec3 ray,vec3 center,float size,float limit){
  vec3 offset=center-ro;
  float z=dot(offset,ray);
  if(z<0.||z>limit+.14)return vec3(0.);
  vec3 local=ray*z-offset;
  float r=length(local)/size;
  float globe=edge(r-.95,.16);
  float highlight=exp(-sq((r-.8)*7.))*sat(local.y/size+.4);
  float filament=exp(-sq((local.y/size+.53)*6.))*edge(r-.7,.25);
  return vec3(1.,.5,.16)*(.25*globe+.36*highlight+2.8*filament+.19*exp(-r*.67));
}
vec3 furnishing(vec3 ro,vec3 ray,inout float limit,vec3 color){
  // Cabinet carcases with recessed doors, brass pulls and turned lamp stems.
  vec3 center=vec3(sign(ray.x)*3.38,floorY+.29,-1.86);
  vec3 lower=(center-vec3(.87,.29,.46)-ro)/ray;
  vec3 upper=(center+vec3(.87,.29,.46)-ro)/ray;
  vec3 enter=min(lower,upper),leave=max(lower,upper);
  float t=max(max(enter.x,enter.y),enter.z);
  if(t>0.&&t<min(limit,min(min(leave.x,leave.y),leave.z))){
    vec3 p=ro+ray*t-center;
    float rail=abs(p.y-.245);
    vec2 panel=vec2(mod(p.x+.41,.82)-.41,p.y+.02);
    float frame=box(panel,vec2(.32,.19));
    float light=.45+.42*edge(abs(frame)-.028,.027);
    color=vec3(.036,.016,.012)*light;
    color+=vec3(.059,.041,.016)*edge(rail-.012,.016);
    color+=vec3(.18,.098,.033)*edge(length(panel)-.033,.014);
    if(t==enter.y)color=vec3(.024,.021,.017);
    limit=t;
  }
  vec3 bulb=vec3(sign(ray.x)*2.83,floorY+.76,-1.54);
  float h=(bulb.z-ro.z)/ray.z;
  vec3 p=ro+h*ray-bulb;
  float stem=box(p.xy+vec2(0.,.1),vec2(.019,.096));
  if(h>0.&&h<limit)color+=vec3(.09,.053,.021)*edge(stem,.012);
  color+=lamp(ro,ray,bulb,.033,limit);
  // Brass clock and globe sit on a turned stand with a flared foot.
  vec3 clock=vec3(sign(ray.x)*3.02,floorY+1.21,-2.08);
  h=(clock.z-ro.z)/ray.z;
  p=ro+h*ray-clock;
  if(h>0.&&h<limit){
    float r=length(p.xy);
    float height=p.y+.63;
    float profile=.033+.04*sq(cos(height*22.))+.11*exp(-sq(height*23.));
    float leg=box(vec2(p.x,height-.205),vec2(profile,.224));
    float rim=abs(p.y+.226)-.026;
    vec3 gold=vec3(.11,.07,.033);
    float gleam=.35+.72*sq(sin(p.x*31.+p.y*4.));
    color=mix(color,gold*gleam,edge(leg,.022));
    color+=gold*edge(max(rim,abs(p.x)-.22),.019);
    if(ray.x>0.){
      color=mix(color,vec3(.017,.027,.029),edge(r-.218,.019));
      float marks=abs(cos(atan(p.y,p.x)*12.));
      float engraving=edge(abs(r-.153)-.014,.01)*smoothstep(.74,.93,marks);
      color+=gold*(4.*edge(abs(r-.205)-.015,.018)*gleam+engraving);
      color+=gold*3.*edge(abs(r-.035)-.012,.018);
      color+=vec3(.24,.085,.014)*edge(r-.029,.015);
      color+=gold*edge(box(p.xy-vec2(.054,.02),vec2(.07,.007)),.009);
    }else{
      color+=.27*lamp(ro,ray,clock,.155,limit);
      color+=gold*.6*edge(abs(r-.17)-.01,.019);
    }
  }
  return color;
}
void main(){
  vec3 ro=eye(),ray=viewRay(gl_FragCoord.xy);
  vec2 plane=wallDistance(ro,ray);
  float t=min(plane.x,plane.y);
  float floorDist=(floorY-ro.y)/ray.y;
  float ceiling=(5.4-ro.y)/ray.y;
  float blur=.037+.079*pushIn();
  vec3 color=walls(ro,ray,blur);
  if(ceiling>0.&&ceiling<t){
    t=ceiling;
    color=vec3(.01,.016,.018);
  }
  if(floorDist>0.&&floorDist<t){
    t=floorDist;
    color=marble(ro+t*ray,ray);
  }
  for(int i=0;i<6;i++){
    float stepHeight=.072*float(i+1);
    float stepDepth=3.38+.23*float(i);
    float front=(-stepDepth-ro.z)/ray.z;
    float top=(floorY+stepHeight-ro.y)/ray.y;
    vec3 p=ro+ray*max(top,front);
    if(ray.z<0.&&ray.y<0.&&max(top,front)>0.&&max(top,front)<t&&abs(p.x)<3.17){
      t=max(top,front);
      color=vec3(.009,.012,.013)*(.52+edge(abs(p.z+stepDepth)-.05,.055));
    }
  }
  color=furnishing(ro,ray,t,color);
  if(pass==2)color=vec3(.0009,.002,.004);
  if(pass==4)color=vec3(.002,.006,.009);
  if(!before()&&pass!=4){
    // Integrate the changing density along the ray in the shafts of window light.
    float mist=0.;
    float march=min(t,9.)/8.;
    vec3 drift=vec3(cos(phase()),sin(phase()),0.);
    for(int i=0;i<8;i++){
      vec3 p=ro+(float(i)+.5)*march*ray;
      float shaft=exp(-sq((p.x+.58*p.y+1.48)/.84)-sq((p.z+.46*p.y+2.11)/2.8));
      shaft*=.45+.55*sq(sin((p.x+.58*p.y)*5.));
      mist+=shaft*(.48+.52*n(p*.9+drift*.2));
    }
    color+=vec3(.009,.026,.035)*mist*march;
    float r=length(cross(ro,ray));
    color+=vec3(.39,.085,.018)*(.62+.58*energy+.28*burst())*exp(-r*4.6);
    color*=1.-.44*sat(dot(ray+cameraAxis(),ray+cameraAxis())*3.);
  }
  vec4 clip=project(ro+t*ray);
  gl_FragDepth=.5+.5*clip.z/clip.w;
  outColor=vec4(film(color),1.);
}
`

export const room = [{
  fragment:'out vec4 outColor;\n'+hall,
  draw(gl){
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}]
const sparkCount=144
const sparkLife=3
const drag=1.35
const gravity=-.12

// Emit five times per loop. Birth orientation is evaluated at emission, so
// existing sparks coast even while their source continues to rotate.
function sparkSeed(index){
  const random=k=>(index*k+37)%149/149
  const azimuth=Math.PI*2*random(53)
  const height=random(71)*1.87-.94
  const horizontal=Math.sqrt(1-height*height)
  return {
    phase:random(89),
    direction:[horizontal*Math.cos(azimuth),height,horizontal*Math.sin(azimuth)],
    speed:.36+.56*random(41),
    radius:.0011+.0025*random(79)**4
  }
}

const seeds=Array.from({length:sparkCount},(_,index)=>sparkSeed(index))
export function sparkState(index,seconds){
  const seed=seeds[index]
  const age=((seconds+seed.phase*sparkLife)%sparkLife+sparkLife)%sparkLife
  const angle=(seconds-age)*Math.PI*2/15
  const [x,y,z]=seed.direction
  const axis=[x*Math.cos(angle)-z*Math.sin(angle),y,x*Math.sin(angle)+z*Math.cos(angle)]
  const origin=axis.map(component=>component*.285)
  const launch=axis.map(component=>component*seed.speed)
  // dv/dt = g - drag*v, integrated with constant gravity.
  const decay=Math.exp(-drag*age)
  const displacement=(1-decay)/drag
  const terminal=[0,gravity/drag,0]
  const velocity=launch.map((v,k)=>v*decay+terminal[k]*(1-decay))
  const position=origin.map((p,k)=>p+launch[k]*displacement+terminal[k]*(age-displacement))
  return {age,origin,launch,position,velocity}
}

const particles=optics+`
out vec2 uv;
out float intensity;
out float tint;
const float drag=${drag};
const float lifetime=${sparkLife}.;
const float gravity=${gravity};
float random(int index,int k){return float((index*k+37)%149)/149.;}
void main(){
  int i=gl_InstanceID;
  int k=gl_VertexID;
  uv=vec2(k==1||k>3,k==2||k==3||k==5)*2.-1.;
  float clock=phase();
  float pulse=burst();
  float a=TAU*random(i,53);
  float h=random(i,71)*1.87-.94;
  float radial=sqrt(1.-h*h);
  float age=mod(sceneTime()+random(i,89)*lifetime,lifetime);
  vec3 axis=vec3(radial*cos(a),h,radial*sin(a));
  axis.xz=turn(clock-TAU*age/15.)*axis.xz;
  vec3 launch=axis*(.36+.56*random(i,41));
  vec3 terminal=vec3(0.,gravity/drag,0.);
  float decay=exp(-drag*age);
  float displacement=(1.-decay)/drag;
  vec3 velocity=launch*decay+terminal*(1.-decay);
  vec3 pos=.285*axis+launch*displacement+terminal*(age-displacement);
  vec3 right=cameraBasis()[0],up=cameraBasis()[1];
  float size=.0011+.0025*sq(sq(random(i,79)));
  float visibility=smoothstep(.01,.12,age)*(1.-smoothstep(1.5,lifetime,age));
  float flare=1.+pulse*1.3;
  intensity=visibility*(.35+.65*energy)*flare*(.52+.48*random(i,17));
  tint=1.;
  if(i>=${sparkCount}){
    // Dust drifts on closed paths in the window light.
    float offset=hash(float(i)*11.);
    pos=vec3(5.*random(i,53)-2.5,3.*random(i,89)-1.22,5.*random(i,79)-3.7);
    pos+=.13*vec3(sin(clock+a),cos(clock+a),sin(clock-a))+.19*offset;
    velocity=vec3(0.);
    intensity=.21*sq(sin(clock+a))*exp(-sq((pos.x+.58*pos.y+1.48)/1.35));
    tint=0.;
    size*=2.;
  }
  vec2 projected=vec2(dot(velocity,right),dot(velocity,up));
  vec2 dir=normalize(projected+vec2(.00001));
  float extent=size*2.9+length(projected)*(.023+.06*pulse);
  vec2 offset=dir*(uv.x*extent)-vec2(dir.y,-dir.x)*(uv.y*size*2.9);
  gl_Position=project(pos+right*offset.x+up*offset.y);
}
`

const sparks= `
in vec2 uv;
in float intensity;
in float tint;
out vec4 outColor;
void main(){
  if(before())discard;
  float core=exp(-sq(uv.y*3.)-sq(uv.x*1.5));
  float halo=exp(-dot(uv,uv)*2.9);
  vec3 color=mix(vec3(.59,.83,.99),vec3(1.,.52,.16),tint);
  outColor=vec4(intensity*(color*(core+.26*halo)+vec3(.35,.63,.68)*core*core),0.);
}
`

const ribbons=optics+`
out vec2 uv;
out float strength;
out vec3 ribbon;
void main(){
  int k=gl_VertexID%6;
  int segment=gl_VertexID/6;
  float id=float(gl_InstanceID);
  float group=floor(id/7.);
  float strand=mod(id,7.)-3.;
  uv=vec2((float(segment)+float(k==1||k>3))/64.,float(k==2||k==3||k==5)*2.-1.);
  float t=uv.x,clock=phase(),seed=hash(group*91.);
  float angle=group*2.39996+.17*sin(clock+group)+clock;
  float tilt=.72*(hash(group*37.)-.5);
  vec3 radial=vec3(cos(angle)*cos(tilt),sin(angle)*cos(tilt),sin(tilt));
  vec3 side=vec3(-sin(angle),cos(angle),0.);
  vec3 normal=cross(radial,side);
  float activity=.55+.45*sin(clock*3.+5.*seed);
  float pulse=burst();
  float bend=sin(t*TAU*.5);
  float amplitude=(.045+.071*seed)*(.56+.44*activity)*(1.+.75*pulse);
  float noisy=n(vec3(14.*t,seed*45.+strand*.16,2.*sin(clock)+6.));
  float rise=amplitude*bend*(1.+.3*sin(13.*t+3.*clock)+.37*(noisy-.5));
  float drift=(t-.5)*(.08+.085*seed)+.017*sin(10.*t+clock*2.+seed*8.);
  drift+=.017*strand*bend+.023*bend*sin(t*15.+strand*.56+clock);
  float width=.022+.013*bend;
  ribbon=radial*(.274+rise)+side*(drift+uv.y*width)+normal*(.044*sin(t*TAU+seed*6.)+.012*strand);
  strength=(.34+.6*energy)*(.68+.32*activity)*(1.+.7*pulse)*(1.-.14*abs(strand));
  gl_Position=project(ribbon);
}
`
const flames=optics+`
in vec2 uv;
in float strength;
in vec3 ribbon;
out vec4 outColor;
void main(){
  if(before())discard;
  float phaseAngle=phase();
  vec3 wind=vec3(cos(phaseAngle),sin(phaseAngle),0.);
  float noise=cloud(ribbon*104.+wind*3.);
  float filament=uv.y+.63*(noise-.5)+.1*sin(uv.x*43.+phaseAngle*4.);
  float core=exp(-sq(filament*9.));
  float skirt=exp(-sq(filament*2.4));
  float fade=sin(uv.x*TAU*.5);
  float detail=smoothstep(.26,.71,noise);
  vec3 heat=vec3(1.,.33,.025)*(.28*skirt+.56*core)+vec3(.36,.54,.35)*core*detail;
  outColor=vec4(heat*strength*fade*detail,0.);
}
`

const glow=optics+`
out vec4 outColor;
void main(){
  if(before())discard;
  vec3 ray=viewRay(gl_FragCoord.xy);
  float radius=length(cross(eye(),ray));
  if(radius>.9)discard;
  float depth=dot(-eye(),ray);
  vec4 clip=project(eye()+ray*(depth-.28));
  gl_FragDepth=.5+.5*clip.z/clip.w;
  float falloff=abs(radius-.285);
  float haze=exp(-falloff*14.)+.49*exp(-falloff*4.);
  float power=(.39+.5*energy+burst()*.59)*(1.-smoothstep(.46,.81,radius));
  outColor=vec4(vec3(.36,.106,.023)*haze*power,0.);
}
`

function additive(gl){
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE,gl.ONE)
  gl.depthMask(false)
}

export const corona=[
  {
    fragment:glow,
    draw(gl,small,pass){
      if(pass===1||pass===4)return
      additive(gl)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
  },
  {
    vertex:ribbons,
    fragment:flames,
    draw(gl,small,pass){
      if(pass!==1&&pass!==4)gl.drawArraysInstanced(gl.TRIANGLES,0,64*6,14*7)
    }
  },
  {
    vertex:particles,
    fragment:sparks,
    draw(gl,small,pass){
      if(pass!==1&&pass!==4)gl.drawArraysInstanced(gl.TRIANGLES,0,6,sparkCount+280)
    }
  }
]
