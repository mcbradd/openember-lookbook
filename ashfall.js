import {createSpace} from './space.js?v=6'
import {grid,inputs,surfaces} from './geometry.js'

const scene=`
const vec2 peak=vec2(-5.42,-11.18);
const float floorY=-1.87;
vec2 center(){return mix(vec2(.742,.467),vec2(.62,.67),tall());}
float lens(){return mix(1.59,1.16,tall());}
vec3 camera(){
 float a=orbit.x-.048*pointer.x,b=clamp(.076-orbit.y,-.29,1.22);
 return 4.15*vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
}
mat3 basis(){
 vec3 z=normalize(camera()),x=normalize(cross(vec3(0,1,0),z));
 return mat3(x,cross(z,x),z);
}
vec4 project(vec3 p){
 vec3 q=(p-camera())*basis();
 float d=-q.z;
 return vec4((center()*2.-1.)*d+2.*lens()*q.xy/frame(),d*1.002-.13,d);
}
vec3 lightDir(){return normalize(vec3(-1.,.52,-.66));}
float burst(){return exp(-strike.z*2.7);}
float heat(){return .83+1.19*burst()+.09*sin(2.7*time)+.08*sin(8.91*time);}
float shift(){return (steering-.5)*2.+.28;}
vec3 fire(float f){
 return vec3(1.72,.17,.009)*f+vec3(1.2,.66,.09)*f*f;
}
`
const land=scene+`
float heightAt(vec2 p){
 float r=length(p-peak);
 float apron=max(0.,1.-max(.46,r)*.166);
 float b=n(vec3(p*1.9,21.3));
 float mountain=mix(n(vec3(p*.38,8.4)),n(vec3(p*1.2,4.1)),.31);
 return floorY+2.62*apron*apron+(.45*mountain+.19*b)*(1.+apron*.62)-.23
        +smoothstep(10.,26.,length(p))*sq(mountain)*4.9;
}
vec3 plume(vec3 ro,vec3 rd,float maxT,vec3 sky){
 vec3 core=vec3(peak.x,.76,peak.y);
 vec3 q=core-ro;
 float closest=dot(q,rd);
 if(closest<0.)return sky;
 vec3 p=ro+rd*closest-core;
 float falloff=length(p);
 float glow=heat()*(.34+energy);
 sky+=fire(.32*glow)*exp(-1.29*falloff);
 if(p.y<-.86||abs(p.x-shift()*p.y)>(3.+max(p.y,0.)))return sky;
 vec4 sum=vec4(0.);
 for(int i=0;i<16;i++){
   float t=closest-3.6+float(i)*.46;
   if(t>maxT||sum.w>.983)break;
   vec3 v=ro+t*rd-core;
   v.x-=shift()*v.y*.67;
   float h=max(v.y,0.);
   float dist=length(v.xz);
   vec3 flow=v*1.43-vec3(0.,.81*time,0.);
   float billow=cloud(flow+1.47*n(flow*.73));
   float density=smoothstep(.24,.59,billow-.343*dist+.114*h+.135)*smoothstep(-.75,.41,v.y);
   float scatter=sat(.36+1.43*(billow-cloud(flow+vec3(-.31,.32,.18))));
   vec3 c=mix(vec3(.005,.003,.004),vec3(.049,.026,.019),scatter);
   c+=fire(glow*2.6*exp(-1.69*h-1.58*dist))*(.52+.9*billow);
   float alpha=(1.-sum.a)*density*.88;
   sum+=alpha*vec4(c,1.);
 }
 return mix(sky,vec3(0.),sum.a)+sum.rgb;
}
float channels(vec2 q){
 float r=length(q);
 float angle=atan(q.y,q.x);
 float cut=sin(6.*angle+.71*sin(2.12*r+3.*angle)+.53*sin(r*.74+2.*angle)+.161*sin(6.*r+angle));
 return abs(cut);
}
vec3 terrain(vec3 p,float t){
 vec2 q=p.xz-peak;
 float r=length(q);
 vec3 local=vec3(q.x,p.y,q.y);
 float block=cloud(local*4.5);
 float chips=cloud(local*19.);
 float micro=n(local*134.);
 float seam=channels(q)+.96*(block-.5)+.39*(chips-.5);
 float veins=abs(n(local*3.8+block*1.6)-.48);
 vec2 flow=normalize(q+vec2(.01));
 float clock=time*(.035+.49*amount);
 vec3 uv=local*vec3(4.,5.,4.);
 uv.y+=clock;
 vec3 delta=vec3(flow.x,0.,flow.y)*1.87;
 float a=fract(clock),b=fract(clock+.5);
 float crust=mix(cloud(uv-a*delta),cloud(uv-b*delta),abs(a*2.-1.));
 float pool=1.-smoothstep(.039,.187,seam+.69*(crust-.5));
 float streak=exp(-veins*114.)*smoothstep(.36,.68,block)*.39;
 float glow=exp(-sq(seam*2.61));
 float vent=exp(-r*2.13)*3.;
 float m=(pool*(.24+1.33*smoothstep(.27,.78,crust))+streak+vent)*(.23+1.3*energy);
 vec2 d=vec2(.052,0.);
 vec3 N=normalize(vec3(heightAt(p.xz-d)-heightAt(p.xz+d),.104,heightAt(p.xz-d.yx)-heightAt(p.xz+d.yx)));
 float key=sat(dot(N,lightDir()));
 vec3 rock=mix(vec3(.002,.0016,.003),vec3(.141,.095,.091),sq(block)*chips*2.);
 rock*= (.14+key)*(.42+micro);
 vec3 c=rock+fire(m*heat())+vec3(.31,.031,.002)*glow*chips*energy;
 c+=vec3(.61,.17,.049)*exp(-.34*r)*heat()*chips;
 return mix(c,vec3(.071,.026,.018),smoothstep(8.,29.,t));
}
vec3 landscape(vec3 ro,vec3 rd){
 float d=.025,previous=0.;
 bool hit=false;
 for(int i=0;i<46;i++){
   vec3 p=ro+rd*d;
   float h=p.y-heightAt(p.xz);
   if(h<.009){for(int j=0;j<5;j++){
      float m=(previous+d)*.5;
      vec3 v=ro+rd*m;
      if(v.y>heightAt(v.xz))previous=m;else d=m;
     }
     hit=true;break;}
   previous=d;
   d+=max(.022+d*.016,h*.69);
   if(d>42.||p.y>4.4)break;
 }
 vec3 p=ro+rd*d;
 vec3 c;
 if(!hit&&rd.y<-.031){d=min(42.,abs((floorY-ro.y)/rd.y));p=ro+d*rd;hit=true;}
 if(hit)c=terrain(p,d);
 else{
   vec3 v=rd*3.6-vec3(.059*shift()*time,.019*time,0.);
   float sky=cloud(v*1.49+cloud(v*2.9));
   float sun=pow(sat(dot(rd,lightDir())),7.);
   c=mix(vec3(.018,.015,.019),vec3(.117,.059,.038),smoothstep(.29,.77,sky));
   c+=vec3(.47,.113,.027)*sun*sky+vec3(.036,.009,.006)*exp(-sq(rd.y*5.));
   d=50.;
 }
 return plume(ro,rd,d,c);
}`
const sky=land+`
out vec4 pixel;
void main(){
 vec2 p=(gl_FragCoord.xy/resolution-center())*frame();
 vec3 ray=basis()*normalize(vec3(p,-lens()));
 vec3 c=landscape(camera(),ray);
 if(before()||pass==4)c=vec3(.027,.023,.023);
 if(pass==2)c=max(c-vec3(.23,.11,.07),vec3(0));
 pixel=vec4(film(c),1.);
}`

const suit=scene+grid+`
vec3 place(vec3 p){
 if(kind<=6||kind==11||kind==12){
   p.yz=turn(.045-.15*pointer.y+.053*sin(.79*time))*p.yz;
   p.xz=turn(.727+.26*pointer.x+.107*sin(.53*time))*p.xz;
 }
 return p;
}
vec3 shell(float a,float b,float radius){
 vec3 p=vec3(sin(a)*cos(b),sin(a)*sin(b),cos(a))*radius;
 p.y*=1.057;
 p.z*=1.045;
 return p;
}
float opening(float a){return 1.036+.063*sin(a)+.035*cos(a*2.)-.038*cos(a*4.);}
vec3 surface(vec2 st){
 float u=st.x,a=TAU*st.y;
 vec3 orb=sphere(st);
 if(kind==0)return shell(mix(opening(a),TAU*.5,u),a,1.);
 if(kind==1)return shell(u*opening(a),a,.993);
 if(kind==2){
   float b=u*TAU;
   float span=id==0.?.063:id==1.?.032:.022;
   float start=opening(a)+(id==0.?0.:id==1.?.115:-.073);
   return shell(start+span*sin(b),a,1.009+span*cos(b));
 }
 if(kind==3){
   float b=TAU*id/28.;
   return shell(opening(b)+.006,b,1.076)+orb*.021;
 }
 if(kind==4){
   float s=mod(id,2.)*2.-1.;
   float ring=floor(id*.5);
   float radius=.451-.055*ring;
   float b=u*TAU;
   float r=radius+.041*cos(b);
   float x=.88+.041*ring+.064*sin(b);
   if(ring==7.){r=u*.134;x=1.226+.017*(1.-u*u);}
   return vec3(s*x,r*cos(a)-.045,r*sin(a)-.19);
 }
 if(kind==5){
   float s=mod(id,2.)*2.-1.;
   float b=floor(id*.5)*TAU/12.;
   return vec3(1.088*s,.294*cos(b)-.045,.294*sin(b)-.19)+.027*orb;
 }
 if(kind==6){
   float angle=mix(-1.34,1.34,u);
   float r=.857+.079*cos(a);
   return vec3(r*sin(angle),-.633+.112*sin(a)-.073*cos(angle),r*cos(angle));
 }
 if(kind==7){
   float r=.759+.099*cos(a)+.12*u+.048*sin(42.*u);
   return vec3(r*cos(a),-.74-u*.55,r*sin(a));
 }
 if(kind==8){
   vec3 p=vec3(orb.x*1.82,orb.y*.68,orb.z*1.23);
   p.y+=-1.67+.06*sin(18.*orb.x);
   return p;
 }
 if(kind==11){
   vec3 p=sign(orb)*pow(abs(orb),vec3(.38))*vec3(.104,.18,.274);
   return p+vec3(id==0.?.789:-.789,-.49,.276);
 }
 if(kind==12){
   float s=mod(id,2.)*2.-1.;
   return orb*.019+vec3(.887*s,-.516+.107*floor(id*.5),.431);
 }
 if(kind==9){
   float s=id==0.?1.:-1.;
   float thick=.117+.016*sin(178.*u);
   float b=2.47*u;
   return vec3(s*(.659+.654*sin(b)+thick*cos(a)*sin(b)),-.624-u*u*.89+thick*sin(a),.035+.854*(cos(b)-1.)+thick*cos(a)*cos(b));
 }
 // Ribbed life support pack with chamfered rectangular sections.
 vec3 p=sign(orb)*pow(abs(orb),vec3(.23))*vec3(.81,.96,.36);
 p.y-=.89;
 p.z-=1.04;
 return p;
}`
const material=land+inputs+`
out vec4 pixel;
void main(){
 vec3 V=normalize(camera()-pos);
 vec3 N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 vec3 R=reflect(-V,N);
 vec3 L=lightDir();
 float key=sat(dot(N,L));
 float edgeLight=pow(1.-sat(dot(N,V)),3.);
 float grit=cloud(raw*33.);
 float dust=n(raw*319.);
 float fleck=cloud(raw*111.);
 float pits=smoothstep(.68,.793,fleck);
 float polish=pow(sat(dot(R,L)),35.);
 float seam=abs(sin(9.*raw.y+3.*raw.z));
 vec3 c;
 if(part==1){
   vec3 rock=landscape(pos,R);
   float horizon=exp(-sq(6.*R.y));
   float band=exp(-sq(26.*(uv.x-.955)));
   float scratch=pow(n(raw*vec3(12.,160.,87.)),12.);
   float filmTint=.43+.73*edgeLight;
   c=rock*vec3(1.14,.66,.31)*filmTint;
   c+=vec3(.49,.094,.012)*(.14+.046*dust+edgeLight+scratch+.12*horizon);
   c+=vec3(1.,.63,.27)*(polish*3.+.14*pits+.3*band);
   c*=.24+.76*(1.-smoothstep(.89,1.,uv.x));
 }else{
   vec3 enamel=vec3(.47,.39,.315);
   vec3 carbon=vec3(.026,.021,.019);
   vec3 metal=vec3(.104,.086,.077);
   vec3 red=vec3(.67,.071,.013);
   vec3 base=enamel;
   float ao=1.;
   if(part==0){
     float stripe=abs(abs(raw.x)-.37);
     if(stripe<.116||abs(raw.x)<.021)base=red;
     if(abs(stripe-.14)<.007||abs(uv.x-.27)<.004||seam<.024)base=carbon;
     ao*=smoothstep(.026,.19,uv.x);
     ao*=.28+.72*smoothstep(.41,.64,length(raw.yz+vec2(.045,.19)));
   }
   if(part==2)base=id==0.?metal:id==1.?red:carbon;
   if(part==3||part==5)base=metal*.81;
   if(part==4){
     int band=int(id/2.);
     base=band==1||band==5?red:band==3||band==7?metal:carbon;
     if(band==7){
       if(uv.x>.63&&uv.x<.72)base=carbon;
       if(abs(raw.y+.045)<.012)base=red;
     }
     ao=.51+.49*sat(abs(N.x));
   }
   if(part==6||part==7||part==9)base=carbon;
   if(part==11){
     base=metal;
     if(abs(raw.y+.48)<.094&&abs(raw.z-.25)<.102){
       base=carbon;
       if(fract(34.*raw.z)<.37)base*=.05;
     }
   }
   if(part==12)base=carbon;
   if(part==8){
     ao=.25+.75*smoothstep(.72,1.22,length(raw.xz));
     if(abs(raw.x)>1.34||abs(raw.z)>.99)base=red;
     if(abs(abs(raw.x)-1.24)<.012||seam<.061)base=carbon;
     base*=.86+.14*cos(383.*raw.x)*sin(291.*raw.z);
   }
   if(part==10){
     if(abs(raw.x)>.66||abs(raw.y+.91)<.23)base=carbon;
     if(abs(raw.y+.91)<.143&&abs(raw.x)<.56)base=metal*(.56+.44*cos(149.*raw.x));
   }
   base=mix(base,carbon,smoothstep(.64,.73,grit)*.84);
   base=mix(base,metal,pits);
   float direct=sat(dot(N,normalize(vec3(.26,.86,.53))));
   vec3 diffuse=vec3(.068,.058,.056)+vec3(.51,.44,.38)*direct+vec3(1.74,.34,.045)*key*heat();
   diffuse+=vec3(.98,.09,.006)*sat(-N.y)*energy*heat();
   c=base*diffuse*(.43+.62*grit+.34*dust)*ao;
   c+=vec3(.76,.49,.34)*polish*(.39+fleck);
   c+=vec3(.53,.28,.135)*edgeLight*(.13+key+.42*grit)*ao;
   if(pass==2)c=vec3(1.,.197,.013)*base*key*heat();
 }
 if(before())c=vec3(.52,.47,.41)*(.15+.79*key+.28*edgeLight);
 if(pass==4)c=wire(key);
 pixel=vec4(film(c),1.);
}`
const embers=scene+`
out float intensity;
void main(){
 float id=float(gl_VertexID);
 float a=hash(id+78.)*TAU;
 float age=fract(hash(id+356.)+time*(.19+.23*hash(id)));
 float b=hash(id+155.);
 vec3 p;
 if(id<258.&&strike.z<1.6){
   vec2 aim=(strike.xy-center())*frame();
   float t=strike.z+.032;
   p=basis()*vec3(aim*3.53/lens(),.62);
   p+=vec3(cos(a)*t*(.42+1.8*b),t*(1.71*sin(a)+.8)-1.1*t*t,t*hash(id+488.));
   if(length(p)<1.116)p=normalize(p)*1.116;
   age=.47+.53*sat(t/1.37);
 }else if(id<820.){
   float r=age*(.26+1.14*b);
   p=vec3(peak.x,.65,peak.y)+vec3(cos(a)*r+shift()*age,age*(5.6+4.*hash(id+881.)-10.4*age),sin(a)*r);
 }else{
   p=vec3((hash(id+706.)-.5)*8.,-1.93+age*4.8,(hash(id+106.)-.5)*4.9);
   p.x+=.17*sin(age*7.+a)+shift()*(age-.5)*2.;
   p.z+=.19*cos(age*9.+a);
   // Slide along an expanded helmet ellipsoid and cool during contact.
   float d=length(p*vec3(1.,.94,.97));
   if(d<1.09){
     p=normalize(p+vec3(.1*cos(a),0.,.1*sin(a)))*1.109;
     b*=.57;
   }
 }
 intensity=sin(age*3.14159)*(.29+energy)*(.39+1.31*b);
 gl_Position=project(p);
 gl_PointSize=clamp((1.31+13.*pow(b,4.))*resolution.y/680.*3.8/gl_Position.w,1.,34.);
}`
const spark=`
in float intensity;
out vec4 pixel;
void main(){
 if(before())discard;
 vec2 q=gl_PointCoord*2.-1.;
 float d=dot(q,q);
 pixel=vec4(vec3(1.,.36,.057)*(exp(-d*13.)+.14*exp(-d*3.))*intensity,0.);
}`
export function createAshfall(gl,field){
 return createSpace(gl,field,[
  {fragment:sky},
  {vertex:suit,fragment:material,draw(gl,small,pass,u){
   gl.enable(gl.DEPTH_TEST)
   gl.depthFunc(gl.LESS)
   const m=small?64:96
   surfaces(gl,u,[[0,35,m],[1,38,m],[2,12,m,3],[3,7,9,28],[4,12,52,16],[5,7,9,24],[6,38,12],[7,56,48],[8,48,66],[9,132,14,2],[10,26,32],[11,12,24,2],[12,7,8,4]])
  }},
  {vertex:embers,fragment:spark,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE)
   gl.drawArrays(gl.POINTS,0,small?1540:2150)
  }}
 ])
}
