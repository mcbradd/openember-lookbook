import {createSpace} from './space.js?v=8'
import {hardware,metalInputs,loadMesh} from './models/loader.js'

const scene=`
const vec2 peak=vec2(-5.42,-11.18);
const float floorY=-1.87;
vec2 center(){return mix(vec2(.709,.591),vec2(.62,.67),tall());}
float lens(){return mix(2.17,1.492,tall());}
vec3 camera(){
 float a=orbit.x-.048*pointer.x,b=clamp(-.048-orbit.y,-.29,1.22);
 return 5.36*vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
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
 b+=.38*abs(2.*n(vec3(p*6.2,9.)) -1.);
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
 return mix(c,vec3(.049,.019,.012),smoothstep(8.,29.,t));
}
vec3 landscape(vec3 ro,vec3 rd){
 float d=.025,previous=0.;
 bool hit=false;
 for(int i=0;i<61;i++){
   vec3 p=ro+rd*d;
   float h=p.y-heightAt(p.xz);
   if(h<.009){for(int j=0;j<5;j++){
      float m=(previous+d)*.5;
      vec3 v=ro+rd*m;
      if(v.y>heightAt(v.xz))previous=m;else d=m;
     }
     hit=true;break;}
   previous=d;
   d+=max(.013+d*.013,h*.66);
   if(d>42.||p.y>4.4)break;
 }
 vec3 p=ro+rd*d;
 vec3 c;
 float mountains=cloud(vec3(rd.xz*9.,17.))+.27*cloud(vec3(rd.xz*53.,7.));
 if(!hit&&rd.y<.24*mountains-.059){d=37.;p=ro+d*rd;hit=true;}
 if(hit)c=d>31.?vec3(.067,.026,.018)*(.38+.6*mountains):terrain(p,d);
 else{
   vec3 v=rd*3.6-vec3(.059*shift()*time,.019*time,0.);
   float sky=cloud(v*1.49+cloud(v*2.9));
   float sun=pow(sat(dot(rd,lightDir())),7.);
   c=mix(vec3(.018,.015,.019),vec3(.089,.045,.035),smoothstep(.29,.77,sky));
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

const suit=scene+hardware+`
vec3 orient(vec3 p,float weight){
 p.yz=turn((.136-.088*pointer.y+.039*sin(.81*time))*weight)*p.yz;
 p.xz=turn(1.034+(-.042+.118*pointer.x+.058*sin(.54*time))*weight)*p.xz;
 return p;
}`
const material=land+metalInputs+`
out vec4 pixel;
void main(){
 vec3 V=normalize(camera()-pos);
 vec3 N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 vec3 R=reflect(-V,N);
 vec3 L=lightDir();
 float key=sat(dot(N,L));
 float f=pow(1.-sat(dot(N,V)),3.);
 float grit=cloud(raw*24.);
 float grain=n(raw*489.);
 float flakes=cloud(raw*105.);
 float scar=abs(n(raw*vec3(13.,231.,63.)+n(raw*19.)*.46)-.5);
 float cuts=exp(-sq(scar*21.))*smoothstep(.47,.83,grit);
 float chip=smoothstep(.661,.785,.61*flakes+.34*grit+.196*grain+.1*cuts);
 float occlusion=pow(ao,1.66);
 float spec=pow(sat(dot(R,L)),65.);
 vec3 c;
 if(part==1){
   vec3 terrain=landscape(pos,R);
   float wear=cuts*.36+chip*.47;
   float strip=exp(-sq((R.y-.37)*35.));
   c=terrain*vec3(1.21,.84,.46)*(.64+f);
   c+=vec3(.64,.22,.051)*(.028+.13*f+wear*.43+.016*grain);
   c+=vec3(1.,.69,.36)*(spec*2.6+strip*.032);
   c*=.32+.68*ao;
 }else{
   vec3 bone=vec3(.322,.256,.211);
   vec3 black=vec3(.013,.013,.014);
   vec3 steel=vec3(.147,.12,.101);
   vec3 base=part==0?bone:part==2?black:part==3?steel:part==4?vec3(.34,.052,.009):
             part==5?vec3(.058,.054,.049):part==6?vec3(.036,.031,.029):part==8?vec3(.41,.246,.114):black;
   float rough=part==3?.28:part==2?.72:.47;
   if(part==7){
     vec2 uv=raw.zy*69.;
     uv.x+=.5*mod(floor(uv.y),2.);
     base=mix(steel*.73,black*.13,1.-smoothstep(.31,.42,length(fract(uv)-.5)));
   }
   if(part==5){
     base*=.86+.097*cos(543.*raw.x)*sin(349.*raw.y);
     rough=.96;
   }else if(part!=2){
     base=mix(base,steel*.39,sat(chip+.43*cuts));
     base*=.66+.49*grit+.18*grain;
   }
   float back=sat(dot(N,normalize(vec3(.31,.84,.44))));
   float hot=sat(dot(N,normalize(vec3(-.56,-.73,.31))));
   vec3 diffuse=vec3(.036,.031,.032)+vec3(.454,.399,.334)*back+vec3(2.46,.54,.073)*key*heat();
   diffuse+=vec3(.56,.087,.011)*hot*energy*heat();
   c=base*diffuse*occlusion;
   float gloss=pow(sat(dot(R,normalize(vec3(.31,.74,.67)))),24./rough);
   c+=(vec3(.98,.59,.23)*spec+vec3(.56,.41,.32)*gloss)*(.7-.63*rough)*ao;
   c+=vec3(.76,.35,.127)*f*(.076+key+.28*grit)*occlusion;
   c+=vec3(.63,.16,.013)*chip*key*.26;
   if(pass==2)c=vec3(1.,.197,.013)*base*key*heat()*ao;
 }
 if(before())c=vec3(.61,.59,.53)*(.21+.68*key+.23*f)*occlusion;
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
export async function createAshfall(gl,field){
 const draw=await loadMesh(gl,'pressure')
 return createSpace(gl,field,[
  {fragment:sky},
  {vertex:suit,fragment:material,draw},
  {vertex:embers,fragment:spark,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE)
   gl.drawArrays(gl.POINTS,0,small?1540:2150)
  }}
 ])
}
