import {createSpace} from './space.js?v=8'

// A flower grown in object coordinates. Every petal, stamen, seed and leaf
// has a parameterized surface. Geometry stays independent of the camera.
const garden=`
out vec4 pixel;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 p=(uv-anchor())*frame();
 vec2 q=p+vec2(orbit.x,-orbit.y)*.043;
 vec2 lightDir=vec2(cos(steering*TAU-2.),sin(steering*TAU-2.));
 float beams=cloud(vec3(q.x*4.+q.y*2.,q.y*.87,time*.084));
 float light=exp(-length(p-lightDir*.36)*2.);
 vec3 c=mix(vec3(.0007,.002,.006),vec3(.019,.136,.135),light*beams);
 c+=vec3(.002,.013,.019)*cloud(vec3(q*9.,time*.08));
 c+=vec3(.15,.093,.026)*smoothstep(.38,.78,beams)*light;
 for(int i=0;i<3;i++){
   float id=float(i);
   vec2 tile=turn(id*1.37)*(q*(3.+id*5.)+vec2(.046*time,id*7.+.021*time));
   vec2 cell=floor(tile);
   float seed=n(vec3(cell,31.+id)+.5);
   vec2 offset=vec2(n(vec3(cell,1.5)),n(vec3(cell,3.5)))-.5;
   float r=length(fract(tile)-.5+.44*offset)*(.72+.66*fract(37.*seed));
   float bokeh=1.-smoothstep(.07,.26,r);
   bokeh+=.28*exp(-sq((r-.18)*31.));
   vec3 hue=mix(vec3(.019,.132,.126),vec3(.48,.235,.06),smoothstep(.94,.99,seed));
   c+=hue*bokeh*smoothstep(.79,1.,seed)*(.085+.42*light);
 }
 if(before()||pass==4)c=vec3(.03,.04,.05);
 if(pass==2)c=vec3(.001);
 pixel=vec4(film(c),1.);
}`
const camera=`
vec3 view(vec3 p){
 p.xy=turn(.14+.13*sin(time*.27))*p.xy;
 p.xz=turn(-.29+orbit.x+.16*pointer.x+.12*sin(time*.39))*p.xz;
 p.yz=turn(.21-orbit.y+.12*pointer.y+.098*cos(time*.53))*p.yz;
 return p;
}
vec4 project(vec3 p){
 float distance=5.7-p.z;
 vec2 v=(anchor()*2.-1.)*distance+p.xy*2.44/frame();
 return vec4(v,(distance-5.)*.86,distance);
}
`
const lighting=`
vec3 sun(){return normalize(vec3(cos(steering*TAU-2.),sin(steering*TAU-2.),.61));}
vec3 lightView(vec3 p){
 vec3 z=sun(),x=normalize(vec3(z.y,-z.x,0.));
 return vec3(dot(p,x),dot(p,cross(z,x)),-dot(p,z))/2.5;
}
`
// Use one bending filament for the anther, the stem and each pollen birth.
const filament=`
vec3 stamen(float id,float u,float t,float age){
 float angle=id*2.39996323;
 float tier=id/143.;
 float rod=.24+.11*(1.-tier)+.16*hash(id+191.);
 float kick=sin(13.*age)*exp(-age*3.)*.095;
 float lean=.04*sin(angle+t*1.7)+kick*(.73+.27*cos(id));
 vec2 dir=vec2(cos(angle),sin(angle));
 return vec3(dir*(.17*sqrt(tier)+(.17+lean)*u*u),.28+(rod-kick*.47)*u);
}
`
const vertex=camera+lighting+filament+`
uniform highp int kind;
out vec2 param;
out vec3 normal,world,bary,tangent;
flat out float seed,layer;
flat out int material;

vec3 surface(vec2 uv,float id,float rnd,float tier){
 float u=uv.x,v=uv.y*2.-1.;
 float angle=id*2.39996323;
 vec2 dir=vec2(cos(angle),sin(angle)), side=vec2(-dir.y,dir.x);
 float delay=max(0.,strike.z-.14*(1.-tier)-.09*u);
 float gust=.32*sin(7.6*delay)*exp(-delay*2.45);
 float breath=gust+.09*sin(time*.79+rnd*.6)+.039*sin(time*1.62+id);
 float unfurl=clamp(.064+amount*1.24+breath,0.,1.18);
 if(kind==0||kind==4){
   bool leaf=kind==4;
   float reach=leaf?1.91+rnd*.19:mix(1.94,.64,tier)*(.94+.12*rnd);
   float bow=leaf?-.43:.94-unfurl*1.02+.68*tier+.19*(rnd-.5);
   float at=clamp(bow+.33*sin(u*3.2)-.10*u,-.63,1.42);
   float width=(leaf?.48:.414-.23*tier)*pow(max(0.,sin(3.14159*u)),.52)*(.67+.65*u);
   width*=1.+.027*sin(38.*u+9.*rnd);
   float radial=.059+u*reach*cos(at)+tier*.13+.024*u*u*sin(u*13.+id)*v*v;
   float height=u*reach*sin(at)+tier*.18+.016*id/50.;
   height+=width*(.46*v*v+.12*v*sin(u*7.+rnd*12.)+.037*sin(8.*v+3.*u));
   height+=u*u*(.046*sin(12.*v+time*1.4+id)*width+.032*sin(12.*u+time*.9+id));
   vec2 pos=dir*radial+side*(width*v+.12*u*u*sin(id+time*.52));
   return vec3(pos,height-(leaf?.18:0.));
 }
 if(kind==5){
   float arc=TAU*uv.y;
   float b=u*3.14159;
   return vec3(.265*sin(b)*cos(arc),.265*sin(b)*sin(arc),.19+.52*cos(b));
 }
 float arc=uv.y*TAU;
 if(kind==1)return stamen(id,u,time,strike.z)+vec3(.0075*cos(arc),.0075*sin(arc),0.);
 float radius=kind==2?.011+.015*rnd:.022;
 float b=u*3.14159;
 vec3 ellipsoid=radius*vec3(sin(b)*cos(arc),sin(b)*sin(arc),cos(b)*1.35);
 if(kind==2)return stamen(id,1.,time,strike.z)+ellipsoid;
 return vec3(.184*dir*sqrt(tier),.71-.09*tier)+ellipsoid;
}
void main(){
 float id=float(gl_InstanceID);
 seed=hash(id+191.);
 material=kind;
 layer=kind==0?id/56.:kind==4?0.:kind==3?id/92.:id/143.;
 int corner=gl_VertexID%6;
 int face=gl_VertexID/6;
 int width=kind==0||kind==4?20:kind==1?6:8;
 int lengthSteps=kind==0||kind==4?36:kind==1?9:6;
 vec2 offset=vec2(corner==1||corner==4||corner==5,corner==2||corner==3||corner==5);
 param=(vec2(face/width,face%width)+offset)/vec2(lengthSteps,width);
 vec3 p=surface(param,id,seed,layer);
 #ifdef SHADOW_PASS
 gl_Position=vec4(lightView(view(p)),1.);
 #else
 vec2 a=clamp(param,.005,.995);
 vec2 d=vec2(.002,0.);
 vec3 du=surface(a+d,id,seed,layer)-surface(a-d,id,seed,layer);
 vec3 dv=surface(a+d.yx,id,seed,layer)-surface(a-d.yx,id,seed,layer);
 normal=view(normalize(cross(du,dv)));
 tangent=view(normalize(du));
 world=view(p);
 gl_Position=project(world);
 bary=vec3(corner%3==0,corner%3==1,corner%3==2);
 #endif
}`
const fragment=lighting+`
in vec2 param;
in vec3 normal,world,bary,tangent;
flat in float seed,layer;
flat in int material;
uniform highp sampler2DShadow canopy;
out vec4 pixel;
float directLight(vec3 p,vec3 N,vec3 L){
 float bias=.004+.012*(1.-abs(dot(N,L)));
 vec3 q=.5+.5*lightView(p+L*.004+N*sign(dot(N,L))*bias);
 float vis=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
   vis+=texture(canopy,q+vec3(float(x),float(y),0.)*.0017);
 return vis/9.;
}
void main(){
 vec3 N=normalize(normal);
 vec3 V=normalize(vec3(0,0,5.7)-world);
 if(dot(N,V)<0.)N=-N;
 vec3 L=sun();
 // Clay and Mesh skip the depth pass. Their shading must be independent
 // of the last pose that happened to write the shadow map.
 float lit=(before()||pass==4)?1.:directLight(world,N,L);
 float diffuse=sat(dot(N,L));
 float scatter=pow(sat(dot(-N,L)),2.);
 float fresnel=pow(1.-sat(dot(N,V)),2.3);
 float spec=pow(sat(dot(N,normalize(L+V))),38.)*lit;
 vec3 c;
 if(material==0||material==4){
   float u=param.x,v=param.y*2.-1.;
   float rib=v*(.42+.58*sin(u*2.1))+.034*sin(7.*u+v*8.+seed*13.);
   float veins=pow(.5+.5*cos(rib*58.),5.)+.45*pow(.5+.5*cos(rib*174.),6.);
   float grain=n(vec3(u*156.,v*36.,seed*33.));
   float edge=pow(abs(v),7.)+.66*pow(u,14.);
   vec3 base=mix(vec3(.106,.001,.035),vec3(.84,.012,.112),sat(.1+u*.75+.44*layer+.08*seed));
   base=mix(base,vec3(1.,.294,.047),smoothstep(.32,1.2,layer+.27*u+.09*seed));
   base=mix(base,vec3(.89,.113,.31),.5*pow(u,2.)*(1.-layer));
   if(material==4)base=mix(vec3(.002,.024,.025),vec3(.036,.155,.08),u);
   float occlusion=.052+.948*pow(u,1.43);
   float transmitted=lit*(.31+scatter*.88+edge*.49);
   c=base*occlusion*(vec3(.163,.116,.206)+lit*diffuse*vec3(.89,.93,.78)+transmitted*vec3(1.,.56,.31));
   c*=.8+.21*grain+.31*veins;
   c+=base*(.05+.28*lit)*(edge+.53*exp(-abs(v)*54.));
   vec3 rim=material==4?vec3(.25,.51,.21):mix(vec3(.74,.136,.05),vec3(1.,.72,.35),u);
   c+=rim*(lit+.26)*(.16*pow(abs(v),29.)+.185*pow(u,9.)+.039*veins*u);
   c+=vec3(.92,.76,.65)*(spec*.145+fresnel*(.027+.135*lit))*(.31+u);
   if(material==0)c+=vec3(1.,.133,.012)*layer*layer*.065*energy;
   // A sparse layer of dew. Reconstruct each cap in the tangent plane,
   // with a reflected key light and a small caustic on the far edge.
   vec2 cell=vec2(u*11.,v*3.2);
   float wet=n(vec3(floor(cell),floor(seed*64.))+.5);
   vec2 drop=fract(cell)-.5+.13*sin(wet*vec2(81.,169.));
   drop.y*=.68+.43*sqrt(max(0.,sin(u*3.14159)));
   float radius=.107+.229*pow(fract(wet*24.),1.38);
   vec2 unit=drop/radius;
   float d=length(unit);
   if(wet>.81&&d<1.&&u>.25){
     vec3 T=normalize(tangent),B=normalize(cross(normal,T));
     vec3 cap=normalize(N*sqrt(1.-d*d)+T*unit.x+B*unit.y);
     float gleam=pow(sat(dot(cap,normalize(V+L))),39.);
     float caustic=exp(-sq(length(unit+vec2(dot(L,T),dot(L,B))*.71)*3.6));
     c=c*(.35+.46*d)+vec3(.99,.95,.91)*(gleam*2.8+1.24*caustic+.4*pow(d,7.))*(.19+.81*lit);
   }
 }else{
   vec3 gold=material==1?vec3(.86,.11,.017):vec3(1.,.49,.046);
   if(material==5)gold=mix(gold,vec3(.019,.11,.053),smoothstep(.26,.54,param.x));
   c=gold*(.09+diffuse*(.12+lit*.63)+seed*.22)+spec*vec3(1.,.99,.65);
   c+=gold*fresnel*energy*(.29+lit*.71);
 }
 c*=.54+energy*1.04;
 if(before())c=vec3(.54,.53,.49)*(.13+diffuse*.81)+.07*spec;
 if(pass==2)c=vec3(.006,.008,.012)+lit*fresnel*vec3(.33,.123,.065)+spec*vec3(.74,.8,1.);
 if(pass==4){
   vec3 e=smoothstep(vec3(0.),fwidth(bary)*.91,bary);
   c=mix(vec3(.15,.8,.76),vec3(.02,.047,.048)*(.38+diffuse),min(e.x,min(e.y,e.z)));
 }
 pixel=vec4(film(c),1.);
}`
const pollen=camera+filament+`
out float alpha,defocus;
void main(){
 float id=float(gl_VertexID);
 bool burst=id<164.;
 float duration=burst?1.37+hash(id)*1.05:6.+hash(id)*7.;
 float age=burst?max(0.,strike.z-hash(id+3.)*.15):fract(hash(id+23.)+time/duration)*duration;
 float life=sat(age/duration);
 float source=mod(id,143.);
 vec3 p=stamen(source,1.,time-age,burst?strike.z-age:10.);
 float a=source*2.39996323+hash(id+905.)*1.6-.8;
 float coast=1.-exp(-life*(burst?3.6:1.55));
 float r=coast*(1.2+hash(id+172.)*2.);
 p+=vec3(cos(a)*r,sin(a)*r,coast*(.11+hash(id+17.)*1.86)-.86*life*life);
 p.xy+=life*vec2(.34*sin(time+7.*life+id),.47*cos(7.*life+id)+.91);
 p=view(p);
 gl_Position=project(p);
 defocus=smoothstep(.18,2.3,abs(p.z-.65));
 gl_PointSize=clamp((3.+3.*hash(id+182.)+defocus*defocus*28.)*resolution.y/800.,1.5,86.);
 alpha=(1.-.84*defocus)*smoothstep(0.,.064,life)*(1.-smoothstep(.34,1.,life))*(.35+energy)*(.39+hash(id+145.));
}`
const dust=`
in float alpha,defocus;
out vec4 pixel;
void main(){
 if(before())discard;
 float d=length(gl_PointCoord*2.-1.);
 float k=exp(-d*d*7.)+(.17+.25*defocus)*(1.-smoothstep(.5,.93,d));
 pixel=vec4(vec3(1.,.65,.23)*alpha*k,0.);
}`
export function createBloom(gl,field){
 const parts=[[0,36*20,56],[1,9*6,143],[2,6*8,143],[3,6*8,92],[4,36*20,11],[5,6*8,1]]
 function flower(u){
   for(const [part,cells,count] of parts){
     gl.uniform1i(u.kind,part)
     gl.drawArraysInstanced(gl.TRIANGLES,0,cells*6,count)
   }
 }
 // Compare depths from the moving key. Render the same opened surfaces from
 // this light before either half of Split, including the thin stamens.
 const depth=gl.createTexture(),shadow=gl.createFramebuffer()
 gl.activeTexture(gl.TEXTURE2)
 gl.bindTexture(gl.TEXTURE_2D,depth)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.bindFramebuffer(gl.FRAMEBUFFER,shadow)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0)
 gl.drawBuffers([gl.NONE])
 gl.readBuffer(gl.NONE)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.bindTexture(gl.TEXTURE_2D,null)
 gl.activeTexture(gl.TEXTURE0)
 return createSpace(gl,field,[
  {fragment:garden},
  {vertex:'#define SHADOW_PASS\n'+vertex,fragment:'void main(){}',draw(gl,small,pass,u){
    if(pass===1||pass===4)return
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadow)
    gl.viewport(0,0,1024,1024)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    flower(u)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
  }},
  {vertex,fragment,draw(gl,small,pass,u){
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D,depth)
    gl.uniform1i(u.canopy,2)
    flower(u)
    gl.bindTexture(gl.TEXTURE_2D,null)
    gl.activeTexture(gl.TEXTURE1)
  }},
  {vertex:pollen,fragment:dust,draw(gl,small,pass){
    if(pass===1||pass===4)return
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.drawArrays(gl.POINTS,0,small?350:660)
  }}
 ])
}
