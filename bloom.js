import {createSpace} from './space.js?v=8'

// A flower grown in object coordinates. Every petal, stamen, seed and leaf
// has a parameterized surface. Geometry stays independent of the camera.
const garden=`
out vec4 pixel;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 p=(uv-anchor())*frame();
 vec2 q=p+vec2(orbit.x,-orbit.y)*.043;
 float beams=cloud(vec3(q.x*4.+q.y*2.,q.y*.87,time*.084));
 float light=exp(-length(p-vec2(.21,.24))*2.);
 vec3 c=mix(vec3(.001,.004,.008),vec3(.027,.18,.156),light*beams);
 c+=vec3(.003,.018,.029)*cloud(vec3(q*9.,time*.08));
 for(int i=0;i<3;i++){
   float id=float(i);
   vec2 tile=q*(4.+id*6.)+vec2(.08*time,id*7.+.034*time);
   vec2 cell=floor(tile);
   float seed=n(vec3(cell,31.+id)+.5);
   float r=length(fract(tile)-.5);
   float bokeh=1.-smoothstep(.08,.37,r);
   bokeh+=.27*exp(-sq((r-.25)*18.));
   c+=mix(vec3(.048,.17,.17),vec3(.52,.25,.052),step(.968,seed))*bokeh*smoothstep(.81,1.,seed)*.38;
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
const vertex=camera+`
uniform highp int kind;
out vec2 param;
out vec3 normal,world,bary;
flat out float seed,layer;
flat out int material;

vec3 surface(vec2 uv,float id,float rnd,float tier){
 float u=uv.x,v=uv.y*2.-1.;
 float angle=id*2.39996323;
 vec2 dir=vec2(cos(angle),sin(angle)), side=vec2(-dir.y,dir.x);
 float gust=.19*cos(6.*strike.z-tier*2.)*exp(-strike.z*1.8);
 float breath=gust+.09*sin(time*.79+rnd*.6)+.039*sin(time*1.62+id);
 float unfurl=clamp(.064+amount*1.24+breath,0.,1.18);
 if(kind==0||kind==4){
   bool leaf=kind==4;
   float reach=leaf?1.91+rnd*.19:mix(1.94,.64,tier)*(.94+.12*rnd);
   float bow=leaf?-.09:.96-unfurl*1.06+.75*tier+.23*(rnd-.5);
   float at=clamp(bow+.36*sin(u*3.2)-.12*u,-.43,1.42);
   float width=(leaf?.48:.39-.19*tier)*pow(max(0.,sin(3.14159*u)),.64)*(.67+.65*u);
   width*=1.+.027*sin(38.*u+9.*rnd);
   float radial=.059+u*reach*cos(at)+tier*.13;
   float height=u*reach*sin(at)+tier*.18+.016*id/50.;
   height+=width*(.61*v*v+.12*v*sin(u*9.+rnd*12.)+.057*sin(9.*v+3.*u));
   height+=u*u*(.047*sin(16.*v+time*1.4+id)+.028*sin(12.*u+time*.9+id));
   vec2 pos=dir*radial+side*(width*v+.15*u*u*sin(id+time*.52));
   return vec3(pos,height-(leaf?.14:0.));
 }
 if(kind==5){
   float arc=TAU*uv.y;
   float b=u*3.14159;
   return vec3(.214*sin(b)*cos(arc),.214*sin(b)*sin(arc),.25+.46*cos(b));
 }
 float spread=.17*sqrt(tier);
 float lean=.04*sin(angle+time*1.7);
 float rod=.24+.11*(1.-tier)+.16*rnd;
 float arc=uv.y*TAU;
 vec3 stem=vec3(dir*(spread+(.17+lean)*u*u),.28+rod*u);
 if(kind==1)return stem+vec3(.0075*cos(arc),.0075*sin(arc),0.);
 float radius=kind==2?.011+.015*rnd:.022;
 float b=u*3.14159;
 vec3 ellipsoid=radius*vec3(sin(b)*cos(arc),sin(b)*sin(arc),cos(b)*1.35);
 if(kind==2)return vec3(dir*(spread+.17+lean),.28+rod)+ellipsoid;
 return vec3(.184*dir*sqrt(tier),.71-.09*tier)+ellipsoid;
}
void main(){
 float id=float(gl_InstanceID);
 seed=hash(id+191.);
 material=kind;
 layer=kind==0?id/56.:kind==4?0.:kind==3?id/92.:id/143.;
 int corner=gl_VertexID%6;
 int face=gl_VertexID/6;
 int width=kind==0||kind==4?16:kind==1?6:8;
 int lengthSteps=kind==0||kind==4?26:kind==1?9:6;
 vec2 offset=vec2(corner==1||corner==4||corner==5,corner==2||corner==3||corner==5);
 param=(vec2(face/width,face%width)+offset)/vec2(lengthSteps,width);
 vec3 p=surface(param,id,seed,layer);
 vec2 a=clamp(param,.005,.995);
 vec2 d=vec2(.002,0.);
 vec3 du=surface(a+d,id,seed,layer)-surface(a-d,id,seed,layer);
 vec3 dv=surface(a+d.yx,id,seed,layer)-surface(a-d.yx,id,seed,layer);
 normal=view(normalize(cross(du,dv)));
 world=view(p);
 gl_Position=project(world);
 bary=vec3(corner%3==0,corner%3==1,corner%3==2);
}`
const fragment=`
in vec2 param;
in vec3 normal,world,bary;
flat in float seed,layer;
flat in int material;
out vec4 pixel;
void main(){
 vec3 N=normalize(normal);
 vec3 V=normalize(vec3(0,0,5.7)-world);
 if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(vec3(1.14*cos(steering*TAU-2.),1.18*sin(steering*TAU-2.),.67));
 float diffuse=sat(dot(N,L));
 float scatter=pow(sat(dot(-N,L)),2.);
 float fresnel=pow(1.-sat(dot(N,V)),2.3);
 float spec=pow(sat(dot(N,normalize(L+V))),34.);
 vec3 c;
 if(material==0||material==4){
   float u=param.x,v=param.y*2.-1.;
   float rib=v*(.42+.58*sin(u*2.1))+.034*sin(7.*u+v*8.+seed*13.);
   float veins=pow(.5+.5*cos(rib*76.),7.)+.5*pow(.5+.5*cos(rib*228.),9.);
   float grain=n(world*250.);
   float edge=pow(abs(v),7.)+.66*pow(u,14.);
   vec3 base=mix(vec3(.098,.001,.036),vec3(.92,.034,.18),sat(.12+u*.79+.44*layer+.08*seed));
   base=mix(base,vec3(1.,.32,.115),sat(1.32*layer+.47*u-.18));
   base=mix(base,vec3(.67,.19,.55),.47*pow(u,2.)*(1.-layer));
   if(material==4)base=mix(vec3(.002,.024,.025),vec3(.036,.155,.08),u);
   float occlusion=.04+.96*pow(u,2.05);
   c=base*(.16+diffuse*.71+scatter*.87+veins*.21+grain*.078)*occlusion;
   c+=base*edge*(.068+scatter*.73+veins*.13)+vec3(1.,.43,.24)*exp(-abs(v)*54.)*.115;
   c+=vec3(.63,.61,1.)*(spec*.16+fresnel*.14)*(.32+u);
   c+=vec3(1.,.18,.027)*layer*layer*.126*energy;
   // A sparse layer of dew. Reconstruct each cap in the tangent plane,
   // with a reflected key light and a small caustic on the far edge.
   vec2 cell=vec2(u*13.,v*3.7);
   float wet=n(vec3(floor(cell),floor(seed*64.))+.5);
   vec2 drop=fract(cell)-.5;
   float radius=.12+.19*fract(wet*24.);
   float d=length(drop)/radius;
   if(wet>.83&&d<1.){
     vec3 cap=normalize(N*sqrt(1.-d*d)+vec3(drop/radius,0.));
     float gleam=pow(sat(dot(cap,normalize(V+L))),64.);
     float caustic=exp(-sq(length(drop/radius+L.xy*.54)*4.2));
     c=c*(.64+.36*d)+vec3(.9,.92,1.)*(gleam*2.+.48*caustic+.19*pow(d,7.));
   }
 }else{
   vec3 gold=material==1?vec3(.86,.11,.017):vec3(1.,.49,.046);
   c=gold*(.16+diffuse*.58+seed*.35)+spec*vec3(1.,.99,.65);
   c+=vec3(1.,.46,.08)*fresnel*energy;
 }
 c*=.54+energy*1.04;
 if(before())c=vec3(.54,.53,.49)*(.13+diffuse*.81)+.07*spec;
 if(pass==2)c=vec3(.006,.008,.012)+fresnel*vec3(.33,.123,.065)+spec*vec3(.74,.8,1.);
 if(pass==4){
   vec3 e=smoothstep(vec3(0.),fwidth(bary)*.91,bary);
   c=mix(vec3(.15,.8,.76),vec3(.02,.047,.048)*(.38+diffuse),min(e.x,min(e.y,e.z)));
 }
 pixel=vec4(film(c),1.);
}`
const pollen=camera+`
out float alpha;
void main(){
 float id=float(gl_VertexID);
 float life=fract(hash(id)+time*(.041+.056*hash(id+47.)));
 if(id<201.&&strike.z<2.2)life=.13+.09*hash(id)+.76*strike.z/2.2;
 float a=hash(id+905.)*TAU;
 float r=.3+life*3.3;
 vec3 p=vec3(cos(a)*r,sin(a)*r,.71+life*(hash(id+17.)-.5)*5.);
 p.xy+=life*vec2(.39*sin(time+7.*life+id),.57*cos(7.*life+id)+.86);
 p=view(p);
 gl_Position=project(p);
 float blur=smoothstep(.18,2.1,abs(p.z-.65));
 gl_PointSize=clamp((3.+blur*blur*21.)*resolution.y/800.,1.5,86.);
 alpha=(1.-.82*blur)*sin(3.14159*life)*(.35+energy)*(.49+.51*hash(id+145.));
}`
const dust=`
in float alpha;
out vec4 pixel;
void main(){
 if(before())discard;
 float d=length(gl_PointCoord*2.-1.);
 float k=exp(-d*d*7.)+.28*(1.-smoothstep(.54,.97,d));
 pixel=vec4(vec3(1.,.62,.16)*alpha*k,0.);
}`
export function createBloom(gl,field){
 return createSpace(gl,field,[
  {fragment:garden},
  {vertex,fragment,draw(gl,small,pass,u){
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    const parts=[[0,26*16,56],[1,9*6,143],[2,6*8,143],[3,6*8,92],[4,26*16,11],[5,6*8,1]]
    for(const [part,cells,count] of parts){
      gl.uniform1i(u.kind,part)
      gl.drawArraysInstanced(gl.TRIANGLES,0,cells*6,count)
    }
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
