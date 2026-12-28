import {createSpace} from './space.js?v=8'
import {grid,inputs,surfaces} from './geometry.js'

const street=`
vec2 center(){return mix(vec2(.636-.103*smoothstep(.2,1.5,abs(orbit.x)),.44),vec2(.54,.664),tall());}
float lens(){return mix(min(2.25,aspect()*1.29),1.286,tall());}
vec3 target(){return vec3(0.,.61,0.);}
vec3 camera(){
 float a=.672+orbit.x+.037*sin(time*.33)-.051*pointer.x;
 float b=clamp(.053-orbit.y+.017*pointer.y,-.067,1.37);
 vec3 p=target()+(7.16+.92*smoothstep(.21,.94,abs(orbit.x)))*vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
 if(mirrored==1)p.y*=-1.;
 return p;
}
mat3 basis(){
 vec3 p=camera();
 if(mirrored==1)p.y*=-1.;
 vec3 z=normalize(p-target());
 vec3 x=normalize(cross(vec3(0,1,0),z));
 return mat3(x,cross(z,x),z);
}
vec4 project(vec3 p){
 vec3 q=p-camera();
 if(mirrored==1)q.y*=-1.;
 q=q*basis();
 float d=-q.z;
 return vec4((center()*2.-1.)*d+2.*lens()*q.xy/frame(),d*1.001-.13,d);
}
float power(float bay){
 float key=floor(time*19.)+floor(bay)*51.;
 float flicker=hash(key+73.);
 float dip=hash(floor(time*2.3)+floor(bay)*73.);
 return (.96+.04*flicker)*(dip<.17&&flicker<.63?.063:1.);
}
vec3 neon(float bay){return vec3(1.,.004,.009)*power(bay)*(.5+energy);}
float gust(){return (steering-.5)*1.92+.19;}
float headlight(){return 1.+exp(-strike.z*3.)*7.;}
`
const chassis=street+`
const float nose=2.42,tail=-2.29;
float width(float z){
 return .948+.13*exp(-sq((abs(z)-1.52)*1.71))+.077*smoothstep(.13,1.83,-z)-.052*smoothstep(2.11,nose,z);
}
float arch(float z){
 float a=abs(abs(z)-1.48);
 return sqrt(max(0.,.451*.451-a*a))+.429;
}
float cabin(float x,float z){
 float hood=(z+.201)/1.39;
 return .515+.644*pow(max(0.,1.-hood*hood),1.72)*sqrt(max(0.,1.-sq(x/.666)));
}
float skin(float x,float z){
 float ax=abs(x)/width(z);
 float h=.54+.103*smoothstep(-1.46,1.62,-z)-.215*smoothstep(1.11,nose,z);
 float hump=exp(-sq(1.92*(abs(z)-1.49)));
 h+=.042*cos(4.8*ax)*smoothstep(.36,1.91,z);
 h+=smoothstep(.37,.83,ax)*(.145+.28*hump+.053*exp(-sq(4.*(z+.4))));
 h-=.091*smoothstep(.9,1.,ax);
 h=max(h,(arch(z)+.052)*smoothstep(.425,.657,ax)*(1.-smoothstep(.4,.62,abs(abs(z)-1.48))));
 return h;
}
float top(float x,float z){
 return max(skin(x,z),cabin(x,z)*smoothstep(-2.,-1.4,z)*(1.-smoothstep(.94,1.47,z)));
}
float support(float x,float z){
 if(z<tail||z>nose||abs(x)>width(z))return .0;
 return top(x,z);
}
`

const vehicle=chassis+grid+`
vec3 place(vec3 p){return p;}
vec3 block(vec2 st,vec3 size){
 vec3 p=sphere(st);
 return sign(p)*pow(abs(p),vec3(.24))*size;
}
vec3 surface(vec2 st){
 float u=st.x,v=st.y;
 float z=mix(tail,nose,u);
 float s=mod(id,2.)*2.-1.;
 if(kind==0){
   float x=(v*2.-1.)*width(z);
   return vec3(x,top(x,z),z);
 }
 if(kind==1){
   float r=abs(abs(z)-1.48);
   float h=mix(.118,arch(z),1.-smoothstep(.447,.465,r));
   float x=width(z);
   float waist=.18*exp(-sq(1.59*(z+.23)))*sin(v*3.14159)+.061*sq(v)*(1.-smoothstep(.85,1.31,abs(z)));
   return vec3(s*(x-waist),mix(top(x,z),h,v),z);
 }
 if(kind==2){
   z=id==0.?nose:tail;
   float x=(2.*u-1.)*width(z);
   return vec3(x,mix(top(x,z),.116,v),z-.067*s*sin(v*3.14159)*cos((u-.5)*3.14159));
 }
 if(kind==3){
   float x=(v*2.-1.)*(width(z)+.044);
   return vec3(x,.114-.023*sin(v*3.14159),z*1.035);
 }
 if(kind==4){
   float a=v*TAU;
   float r=.342+.075*cos(u*TAU);
   float x=.887+.154*sin(u*TAU);
   return vec3(s*x,.417+sin(a)*r,cos(a)*r+(id>=2.?1.48:-1.48));
 }
 if(kind==5){
   float a=v*TAU;
   float r=.304*u;
   float x=1.026-.042*sin(u*3.14159)+.016*exp(-sq((u-.9)*24.));
   return vec3(s*x,.417+sin(a)*r,cos(a)*r+(id>=2.?1.48:-1.48));
 }
 if(kind==6){
   float a=floor(id*.25)*TAU/14.;
   vec3 p=block(st,vec3(.021,.145,.011));
   p.y+=.146;
   p.yz=turn(a)*p.yz;
   return p+vec3(s*1.041,.417,mod(id,4.)>=2.?1.48:-1.48);
 }
 if(kind==7){
   vec3 p=block(st,vec3(1.106,.029,.196));
   p.y+=1.014+.042*sq(p.x)+.14*p.z;
   p.z-=2.119;
   return p;
 }
 if(kind==8){
   return block(st,vec3(.024,.206,.182))+vec3(s*.623,.858,-2.07);
 }
 if(kind==9){
   float x=s*mix(.318,.841,u);
   float zz=nose-.11*smoothstep(.73,.841,abs(x));
   return vec3(x,.337+.068*u+.014*cos(v*TAU),zz+.042+.019*sin(v*TAU));
 }
 if(kind==10){
   float a=mix(-.02,3.17,u);
   float r=.456+.014*cos(v*TAU);
   float zc=(id>=2.?1.48:-1.48)+r*cos(a);
   return vec3(s*(width(zc)+.009*sin(v*TAU)),.429+r*sin(a),zc);
 }
 if(kind==11){
   return block(st,vec3(.985,.021,.016))+vec3(0.,.593,tail-.021);
 }
 if(kind==12){
   return block(st,vec3(.129,.042,.081))+vec3(s*.827,.907,.503);
 }
 if(kind==13)return segment(vec3(s*.54,.797,.41),vec3(s*.84,.91,.51),sphere(st)*vec3(.019,.019,1.));
 if(kind==16){
   return block(st,vec3(.028,.117,.242))+vec3(s*1.076,1.02,-2.12);
 }
 if(kind==17){
   return block(st,vec3(.031,.039,1.22))+vec3(s*.94,.132,-.079);
 }
 if(kind==14){
   return block(st,vec3(.011,.108,.14))+vec3((id-4.)*.171,.166,tail);
 }
 return block(st,vec3(.665,.142,1.92))+vec3(0,.279,0);
}`
const lighting=street+`
vec3 panels(vec3 p,vec3 ray){
 vec3 c=vec3(.009,.009,.013);
 // The same strip locations appear on the concrete and in the clear coat.
 float d=(-4.1-p.z)/min(ray.z,-.0001);
 vec3 hit=p+d*ray;
 float gap=abs(fract(hit.x/2.)-.5);
 float glow=exp(-abs(hit.y-2.42)*3.6);
 if(ray.z<-.001)c+=neon(hit.x/2.)*glow*(.37+1.57*(1.-smoothstep(.38,.47,gap)));
 c+=vec3(.11,.119,.145)*smoothstep(.11,.93,ray.y);
 c+=vec3(.41,.45,.52)*exp(-sq((ray.y-.24)*78.));
 vec3 lamp=normalize(vec3(.42+pointer.x*2.4,.58-pointer.y*.43,.92));
 c+=vec3(.86,.93,1.)*pow(sat(dot(lamp,ray)),73.);
 c+=vec3(.31,.024,.037)*exp(-sq((ray.x+.71)*26.));
 float strip=exp(-sq((ray.y-.63)*17.))+.38*exp(-sq((ray.y-.716)*48.));
 c+=vec3(.94,.076,.053)*strip;
 float white=exp(-sq((ray.z+.21)*65.))+exp(-sq((ray.x-.28)*47.));
 c+=vec3(.71,.78,.91)*white*smoothstep(.1,.46,ray.y);
 return c;
}
`
const paint=lighting+inputs+`
out vec4 pixel;
void main(){
 vec3 V=normalize(camera()-pos),N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 float x=abs(pos.x),z=pos.z,y=pos.y;
 bool glass=part==0&&y>.711&&x<.594&&z> -1.52&&z<1.23&&(abs(z+.218)>.38||x>.439);
 bool wheel=part==4||part==5||part==6;
 bool trim=part==3||part==8||part==10||part==13||(part>=14&&part<16);
 bool duct=part==2&&y<.32&&x>.097&&x<.76;
 vec3 red=vec3(.258,.00061,.0012);
 vec3 base=glass?vec3(.006,.009,.013):wheel||trim||duct?vec3(.008,.008,.011):red;
 if(part==6||part==10)base=vec3(.046,.049,.056);
 if(part==1&&z<-.376&&z>-.956&&y<.59)base*=.05;
 if(part==4)base*=.78+.22*sin(uv.y*632.1);
 if(part==0){
   float line=min(abs(x-.64+.065*cos(3.6*z)),abs(z-1.031));
   if(line<.0055)base*=.039;
   if(abs(z+.23)<.37&&x<.389)base*=.079;
   if(z< -1.52&&x<.51&&fract(z*15.)<.52)base*=.045;
 }
 if(part==5){
   if(uv.x<.195)base=red;
   else if(uv.x>.92)base=vec3(.082);
   else base=vec3(.021)*(.56+.44*sin(uv.y*195.));
 }
 if(duct)base*=.42+.31*cos(pos.x*371.)*sin(pos.y*376.);
 vec2 flow=vec2(pos.x+z*.22,pos.y-z*.56);
 if(part==1)flow=pos.zy;
 if(glass)flow=vec2(pos.x*(1.+.46*y),pos.y);
 // Channel runoff by the slope of the windscreen and hood. A slow
 // rivulet accumulates small drops and runs out at the bottom seal.
 float t=time*(.036+.26*amount);
 vec2 cell=flow*vec2(97.,41.);
 cell.y+=t*7.*(.16+n(vec3(floor(cell.x)+.5,37.,2.)));
 vec2 q=fract(cell)-.5;
 float wet=smoothstep(.42,.83,n(vec3(floor(cell),18.)+.5));
 float bead=wet*exp(-dot(q,q)*23.);
 float path=sin(flow.x*142.+2.43*n(vec3(flow*vec2(32.,6.),t)));
 float line=exp(-sq(path*9.))*n(vec3(flow.x*86.,flow.y*4.+t*6.,2.));
 float water=(bead+line*(glass?.69:.27))*amount;
 if(glass)water+=.41*amount*exp(-sq((y-.746)*89.));
 if(wheel||trim)water*=.17;
 vec3 dropN=normalize(N+vec3(q,0.)*water*2.);
 vec3 R=reflect(-V,dropN);
 float f=pow(1.-sat(dot(V,dropN)),3.);
 float key=sat(dot(N,normalize(vec3(.29,.85,.41))));
 float rim=pow(1.-sat(dot(V,N)),4.);
 vec3 env=panels(pos,R);
 float spec=glass?.31:wheel?.041:trim?.147: .131;
 vec3 c=base*(.083+.81*key+.12*n(pos*311.))+env*(spec+f*.33+water*.31);
 c+=red*power(z)*sat(-N.z+.12)*(.26+energy)*.093;
 if(wheel||trim||duct)c*=.21+.63*sat(y);
 if(part==0||part==1){
   float streak=exp(-sq((R.y-.421)*54.))+.66*exp(-sq((R.y+.381)*48.));
   c+=vec3(.64,.68,.78)*streak*(.14+rim*1.76);
   c+=vec3(.62,.096,.064)*rim*(.31+key);
 }
 if(part==4)c*=.31;
 if(part==1)c*=.29+.88*smoothstep(.08,.68,y);
 if(glass)c*=.24;
 if(part==6)c+=env*.046;
 c+=vec3(.81,.92,1.)*pow(water,2.)*.34;
 if(part==2&&y<.138)c=vec3(.015,.009,.008);
 if(part==3)c+=vec3(.29,.014,.01)*smoothstep(2.34,2.51,z);
 if(part==9)c=vec3(1.72,2.41,4.)*headlight();
 if(part==11)c=vec3(4.,.018,.01);
 if(before())c=vec3(.43,.45,.46)*(.14+.89*key+.15*f);
 if(pass==2&&part!=9&&part!=11)c=vec3(.14,.31,.64)*water*8.;
 if(pass==4)c=wire(key);
 pixel=vec4(film(c),1.);
}`
const garage=lighting+`
uniform sampler2D reflection;
out vec4 pixel;
vec3 exterior(vec3 ro,vec3 ray){
 float a=atan(ray.z,ray.x);
 float h=ray.y/max(.001,length(ray.xz));
 float cloudCover=cloud(ray*6.1-vec3(.072*time,0.,0.));
 vec3 c=vec3(.027,.035,.054)*(.16+cloudCover);
 // Distant city, with three depth bands of irregular tower footprints.
 for(int i=0;i<3;i++){
   float k=float(i);
   vec2 g=vec2(a*(23.+4.*k)+k*38.,h*12.);
   float top=hash(floor(g.x)+k*73.+90.)*(4.9-k);
   if(g.y<top&&fract(g.x)>.09){
     float light=n(vec3(floor(g*vec2(16.,48.)),k)+.5);
     c=vec3(.013,.016,.024)*(.86-k*.36);
     c+=vec3(.067,.062,.052)*smoothstep(.88,1.,light);
     if(g.y>top-.018)c+=vec3(.29,.003,.009)*sq(sin(2.*time+g.x));
   }
 }
 c+=vec3(.037,.034,.041)*exp(-sq((h-.084)*5.))*cloud(ray*vec3(8.,14.,7.)-time*.043);
 float t=(-4.1-ro.z)/ray.z;
 vec3 p=ro+t*ray;
 if(t>0.&&abs(p.x)<8.&&p.y<5.5){
   float bay=p.x*.5;
   float column=abs(fract(bay)-.5);
   float slabs=abs(fract(p.y*1.67)-.5);
   float stains=cloud(p*vec3(14.,1.6,1.));
   float grain=n(p*77.);
   float upper=smoothstep(2.53,2.56,p.y);
   float shade=.021*upper+.004;
   if(column>.413)shade=.019;
   if(slabs>.488||column>.489)shade*=.19;
   c=vec3(.86,.91,1.)*shade*(.18+grain*.47+stains);
   float d=length(vec2(max(0.,column-.38)*2.,p.y-2.42));
   c+=neon(bay)*(3.8*exp(-sq(49.*d))+.63*exp(-18.*d)+.076*exp(-2.*d));
   c+=vec3(.83,.79,.68)*exp(-sq(d*88.));
   c+=neon(bay)*exp(-abs(p.y-1.41))*sq(stains)*.049;
   if(column>.417&&p.y<2.39)c*=.22;
   if(p.y<.18)c+=vec3(.087,.061,.051)*exp(-sq(48.*(p.y-.092)));
 }else{
   float d=(-8.-ro.x)/ray.x;
   vec3 p=ro+d*ray;
   if(d>0.&&(abs(p.y-1.86)<.26||(p.y<1.86&&fract(p.z*.24)<.125))){
      c=vec3(.005,.008,.011)*cloud(p*4.);
      c+=vec3(.15,.11,.08)*exp(-sq(58.*(p.y-2.08)));
   }
 }
 return c;
}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec3 ray=basis()*normalize(vec3((uv-center())*frame(),-lens()));
 if(mirrored==1)ray.y*=-1.;
 vec3 ro=camera();
 vec3 c=exterior(ro,ray);
 if(ray.y<0.&&mirrored==0&&!(ray.z<0.&&(-4.1-ro.z)/ray.z>0.&&(-4.1-ro.z)/ray.z< -ro.y/ray.y&&abs(ro.x+ray.x*(-4.1-ro.z)/ray.z)<8.)){
   float d=-ro.y/ray.y;
   vec3 ground=ro+d*ray;
   float grain=cloud(ground*vec3(24.,1.,37.));
   vec2 cell=ground.xz*3.8;
   float age=fract(n(vec3(floor(cell),11.)+.5)+time*1.87);
   vec2 drop=fract(cell)-.5;
   float ripple=sin(76.*(length(drop)-age*.6))*exp(-sq((length(drop)-age*.49)*17.))*(1.-age);
   float rough=grain-.5+.12*ripple;
   float dark=smoothstep(.84,1.39,max(abs(ground.x),abs(ground.z)*.41));
   vec2 ref=uv+vec2(rough*.024,(rough+.31*(cloud(ground*4.)-.5))*.119)*min(1.,d*.21);
   vec3 wet=texture(reflection,ref).rgb;
   c=vec3(.004,.003,.005)*grain+pow(wet,vec3(2.2))*(.056+.51*dark)*(.54+grain);
   c+=.027*dark*pow(grain,3.)+.014*ripple;
   if(before()||pass==4)c=vec3(.018);
 }else c=before()||pass==4?vec3(.026):c;
 pixel=vec4(film(c),1.);
}`
// The four children share the time and position of one impact. The first
// primitive is a narrow velocity-aligned quad, the rest follow parabolas.
const drops=chassis+`
out vec2 q;
out float gain;
void main(){
 float id=float(gl_InstanceID);
 int child=gl_VertexID/6,k=gl_VertexID%6;
 q=vec2(k==1||k>3,k==2||k==3||k==5)*2.-1.;
 float t=fract(hash(id)+time*(1.37+.29*hash(id+427.)))-.72;
 float span=hash(id+773.)<.39?5.1:10.;
 float x=(hash(id+31.)-.5)*span;
 float z=(hash(id+339.)-.5)*span;
 float h=support(x,z);
 vec3 p=vec3(x,h,z);
 if(z< -1.923&&z> -2.31&&abs(x)<1.102){p.y=1.043+.042*sq(x)+.14*(z+2.119);h=p.y;}
 float a=hash(id+float(child)*782.)*TAU;
 gain=.128+.36*hash(id+42.);
 vec3 delta;
 if(child==0){
   vec3 dir=vec3(gust(),-11.,.1);
   p+=dir*t;
   delta=dir*(.0028+.0037*hash(id+478.));
   if(t>0.||p.y<support(p.x,p.z))gain=0.;
 }else{
   vec2 d=vec2(.006,0.);
   vec3 N=normalize(vec3(support(x-.006,z)-support(x+.006,z),.012,support(x,z-.006)-support(x,z+.006)));
   vec3 vel=N*(.67+.77*hash(id+154.))+vec3(cos(a),.38,sin(a))*.81;
   p+=vel*t-vec3(0.,8.1*t*t,0.);
   gain*=(h>0.?2.69:1.32)*(1.-smoothstep(.036,.205,t));
   if(t<0.||p.y<support(p.x,p.z))gain=0.;
   delta=vec3(0.,.0052,0.);
 }
 vec4 clip=project(p+delta*q.y);
 clip.x+=q.x*clip.w*(child==0?.85:1.41)/resolution.x;
 gl_Position=gain>0.?clip:vec4(2.,2.,2.,1.);
 gain*=sat((12.-clip.w)*.21)*(.63+energy);
}`
const rain=`
in vec2 q;
in float gain;
out vec4 pixel;
void main(){
 if(before())discard;
 float a=gain*(1.-sq(q.x))*(1.-sq(q.y));
 pixel=vec4(vec3(.84,.91,1.)*a,0.);
}`
const mist=street+`
out float glow;
flat out int lamp;
void main(){
 int i=gl_VertexID;
 float id=float(i),t=fract(hash(id)+.57*time);
 lamp=i<2?1:0;
 vec3 p=vec3((hash(id+94.)-.16)*1.68+gust()*t*.71,.48+t*1.54,-2.37-t*.75);
 if(lamp==1)p=vec3(i==0?.52:-.52,.371,2.489);
 gl_Position=project(p);
 gl_PointSize=clamp(resolution.y*(lamp==1?.91:1.1+t*1.73)/gl_Position.w,1.,420.);
 glow=lamp==1?.99*headlight():sin(t*3.14159)*.114;
}`
const haze=`
in float glow;
flat in int lamp;
out vec4 pixel;
void main(){
 if(before())discard;
 vec2 q=gl_PointCoord*2.-1.;
 float r=dot(q,q);
 float steam=cloud(vec3(gl_FragCoord.xy/resolution.y*18.,time));
 vec3 c=lamp==1?vec3(.52,.74,1.)*(.31*exp(-r*4.)+exp(-sq(q.y*23.)-q.x*q.x*4.)):vec3(.55,.3,.3)*exp(-r*4.)*smoothstep(.31,.77,steam);
 pixel=vec4(c*glow,0.);
}`

export function createRedline(gl,field){
 return createSpace(gl,field,[
  {fragment:garage,reflect:true},
  {vertex:vehicle,fragment:paint,reflect:true,draw(gl,small,pass,u){
   gl.enable(gl.DEPTH_TEST)
   gl.depthFunc(gl.LESS)
   surfaces(gl,u,[[0,112,84],[1,152,13,2],[2,52,9,2],[3,44,8],[4,20,52,4],[5,18,48,4],[6,8,10,56],[7,14,22],[8,12,12,2],[9,27,8,2],[10,38,9,4],[11,12,34],[12,12,16,2],[13,8,12,2],[14,8,12,9],[15,12,18],[16,11,16,2],[17,10,32,2]])
  }},
  {vertex:mist,fragment:haze,reflect:true,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE)
   gl.depthMask(false)
   gl.drawArrays(gl.POINTS,0,54)
  }},
  {vertex:drops,fragment:rain,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.drawArraysInstanced(gl.TRIANGLES,0,30,small?3300:6300)
  }}
 ])
}
