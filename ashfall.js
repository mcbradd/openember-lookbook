import {createSpace} from './space.js?v=9'
import {hardware,metalInputs,loadMesh} from './models/loader.js?v=2'

const scene=`
uniform vec4 framing;
const vec2 peak=vec2(12.,-54.);
const vec2 vent=vec2(-41.,-1.);
const float floorY=-10.;
vec2 center(){return mix(framing.zw,vec2(.5,.64),tall());}
float lens(){return mix(2.1,1.68,tall());}
vec3 camera(){
 float a=framing.x+orbit.x-.048*pointer.x,b=clamp(-.052-orbit.y,-.29,1.22);
 return framing.y*vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
}
mat3 basis(){
 vec3 z=normalize(camera()),x=normalize(cross(vec3(0,1,0),z));
 return mat3(x,cross(z,x),z);
}
vec4 project(vec3 p){
 vec3 q=(p-camera())*basis();
 float d=-q.z;
 return vec4((center()*2.-1.)*d+2.*lens()*q.xy/frame(),d*1.001-.23,d);
}
vec3 lightDir(){return normalize(vec3(.74,.327,.84));}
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
 float cone=max(0.,1.-max(1.38,r)*.029);
 float ridge=n(vec3(p*.118,7.));
 float rock=abs(n(vec3(p*.59,23.))-.52);
 float rim=smoothstep(36.,75.,length(p));
 float apron=smoothstep(4.,17.,length(p));
 return floorY+22.02*cone*cone+4.57*exp(-.182*length(p-vent))+(.94*ridge+.61*rock-.45)*(1.+apron*2.2)
   +rim*(1.-cone)*(2.7+ridge*6.)+.74*n(vec3(p*.037,8.))*apron;
}
float ignition(){return exp(-sq((time-1.05)*2.83))+burst();}
float eruption(){return smoothstep(6.35,7.43,time)*(1.-.51*smoothstep(8.04,9.82,time))+burst();}
vec3 plume(vec3 ro,vec3 rd,float maxT,vec3 sky,vec3 core,float blast){
 vec3 q=core-ro;
 float closest=dot(q,rd);
 if(closest<0.||closest>maxT+17.)return sky;
 vec3 p=ro+rd*closest-core;
 float glow=heat()*(.18+energy)*(.135+blast*1.85);
 sky+=fire( .135*glow)*exp(-.246*length(p))*smoothstep(-10.,.1,maxT-closest);
 if(p.y< -5.||length(p.xz)>17.+abs(p.y)*.71)return sky;
 vec4 sum=vec4(0.);
 for(int i=0;i<22;i++){
   float t=closest-16.5+float(i)*1.53;
   if(t>maxT||sum.w>.991)break;
   vec3 v=ro+t*rd-core;
   float h=max(v.y,0.);
   v.x-=shift()*h*.61;
   float dist=length(v.xz);
   vec3 flow=v*.331-vec3(0.,.58*time,0.);
   float billow=cloud(flow+1.61*n(flow*.73));
   float density=smoothstep(.207,.615,billow-.085*dist+.027*h+.11)*smoothstep(-3.5,.7,v.y);
   float scatter=sat(.33+1.62*(billow-cloud(flow+vec3(.34,.32,.31))));
   vec3 c=mix(vec3(.003,.002,.004),vec3(.063,.033,.024),scatter);
   c+=fire(glow*2.35*exp(-.339*h-.344*dist))*(.46+1.21*billow);
   float alpha=(1.-sum.a)*density*.85;
   sum+=alpha*vec4(c,1.);
 }
 return sky*(1.-sum.a)+sum.rgb;
}
float channels(vec2 q){
 float r=length(q);
 float a=atan(q.y,q.x);
 return abs(sin(9.*a+.78*sin(.377*r+3.*a)+.724*sin(.134*r+2.*a)+.193*sin(1.42*r+a)));
}
vec3 terrain(vec3 p,float t){
 vec2 q=p.xz-peak;
 float r=length(q);
 vec3 local=p*.236;
 float block=cloud(local*4.5),chips=cloud(local*19.),micro=n(local*134.);
 float seam=channels(q)+.98*(block-.5)+.48*(chips-.5);
 float veins=abs(n(local*3.8+block*1.6)-.48);
 vec2 flow=normalize(q+vec2(.01));
 float clock=time*(.035+.49*amount);
 vec3 uv=local*vec3(4.,5.,4.);
 uv.y+=clock;
 vec3 delta=vec3(flow.x,0.,flow.y)*1.87;
 float a=fract(clock),b=fract(clock+.5);
 float crust=mix(cloud(uv-a*delta),cloud(uv-b*delta),abs(a*2.-1.));
 float pool=1.-smoothstep(.004,.153,seam+.69*(crust-.5));
 float streak=exp(-veins*97.)*smoothstep(.42,.72,block)*.31;
 float glow=exp(-sq(seam*2.76));
 float streams=smoothstep(9.,21.,length(p.xz))*(1.-smoothstep(46.,68.,length(p.xz)))
    *(.015+.985*smoothstep(.315,.684,cloud(local*.83))) * (.17+.83*smoothstep(-31.,8.,p.x));
 float river=abs(q.y-31.-.348*q.x+2.83*sin(q.x*.185)+4.1*(block-.5));
 streams*=.49+.62*smoothstep(1.,6.,p.y);
 float molten=(1.-smoothstep(.01,1.68,river+1.54*(chips-.51)))*smoothstep(-34.,-12.,p.x);
 float m=molten*(.12+2.02*smoothstep(.39,.68,crust))*energy+((pool*(.29+1.41*smoothstep(.27,.78,crust))+streak)*streams
    +exp(-r*.414)*3.4+exp(-length(p.xz-vent)*.38)*(1.+ignition()*3.))*(.17+1.32*energy);
 vec2 d=vec2(.125,0.);
 vec3 N=normalize(vec3(heightAt(p.xz-d)-heightAt(p.xz+d),.25,heightAt(p.xz-d.yx)-heightAt(p.xz+d.yx)));
 float key=sat(dot(N,lightDir())+.51*(chips-.5));
 float rim=abs(p.z-.57*p.x-16.+4.29*(block-.5));
 float fissure=(1.-smoothstep(.0,.92,rim+1.11*(chips-.5)))*smoothstep(-24.,-13.,p.x);
 m+=fissure*crust*1.32;
 float brook=abs(p.x+32.+.37*p.z+1.89*sin(p.z*.31)+2.35*(block-.52));
 m+=(1.-smoothstep(.01,2.1,brook+.81*(chips-.51)))*crust*.78;
 vec3 rock=mix(vec3(.002,.0016,.003),vec3(.126,.081,.071),sq(block)*chips*1.78);
 rock*=(.13+key)*(.28+micro);
 vec3 c=rock+vec3( .245,.041,.005)*exp(-river*.62)*smoothstep(-35.,-18.,p.x)+fire(m*heat())+vec3(.31,.031,.002)*glow*chips*energy*streams;
 c+=vec3(.61,.17,.049)*exp(-.078*r)*heat()*chips;
 float steam=cloud(vec3(p.xz*.077+time*.019,p.y*.113));
 float fog=smoothstep(21.,84.,t);
 c*=.48+.52*smoothstep(-3.,4.,p.y);
 return mix(c,vec3(.029,.016,.014)*(.6+steam),fog*.68)+vec3(.062,.033,.026)*smoothstep(.54,.83,steam)*fog;
}
float hitDistance;
vec3 landscape(vec3 ro,vec3 rd){
 float d=.2,previous=0.;
 bool hit=false;
 for(int i=0;i<69;i++){
   vec3 p=ro+rd*d;
   float h=p.y-heightAt(p.xz);
   if(h<.025){
     for(int j=0;j<6;j++){
       float m=(previous+d)*.5;
       vec3 v=ro+rd*m;
       if(v.y>heightAt(v.xz))previous=m;else d=m;
     }
     hit=true;break;
   }
   previous=d;
   d+=max(.039+d*.008,h*.53);
   if(d>98.||p.y>18.)break;
 }
 vec3 p=ro+rd*d;
 vec3 c;
 float mountains=cloud(vec3(rd.xz*9.,17.))+.27*cloud(vec3(rd.xz*53.,7.));
 if(!hit&&rd.y<.201*mountains-.108){d=108.;hit=true;}
 if(hit)c=d>97.?vec3(.076,.037,.026)*(.23+.68*mountains):terrain(p,d);
 else{
   vec3 v=rd*4.8-vec3(.059*shift()*time,.039*time,0.);
   float sky=cloud(v*1.47+cloud(v*3.1));
   float detail=cloud(v*6.21+sky*2.4);
   float horizon=exp(-sq((rd.y-.044)*4.7));
   float sun=pow(sat(dot(rd,normalize(vec3(.58,.105,.85)))),4.);
   float breakUp=smoothstep(.22,.83,sky+.22*(detail-.48)+.15*sun);
   c=mix(vec3(.009,.007,.01),vec3(.077,.043,.037),breakUp);
   c+=vec3(1.2,.295,.052)*(.062+.947*sun)*breakUp*breakUp;
   c+=vec3(.653,.132,.026)*horizon*(.079+.47*breakUp+.41*sun);
   c+=vec3(3.,1.3,.36)*pow(sat(dot(rd,normalize(vec3(.58,.105,.85)))),1200.);
   d=120.;
 }
 hitDistance=d;
 c*=mix(.58,1.,smoothstep(-.88,.18,rd.x));
 c=plume(ro,rd,d,c,vec3(vent.x,-5.51,vent.y),ignition());
 c=plume(ro,rd,d,c,vec3(peak.x,12.1,peak.y),eruption());
 c=plume(ro,rd,d,c,vec3(22.,-6.,-29.),-.045);
 // A second pulse follows the first projectiles into the gully.
 vec3 impact=vec3(-10.,-8.64,-23.);
 float dt=time-9.57;
 if(dt>0.&&dt<1.6){
   vec3 cloudFront=plume(ro,rd,d,c,impact,1.24*exp(-sq((dt-.19)*4.8)));
   c=mix(c,cloudFront,smoothstep(0.,.11,dt)*(1.-smoothstep(.83,1.6,dt)));
 }
 c+=vec3(.026,.008,.001)*exp(-.38*length(cross(rd,vec3(-36.,-6.,-8.)-ro)))*sat(-rd.x);
 return c;
}`
const sky=land+`
out vec4 pixel;
void main(){
 vec2 p=(gl_FragCoord.xy/resolution-center())*frame();
 vec3 ray=basis()*normalize(vec3(p,-lens()));
 vec3 c=landscape(camera(),ray);
 gl_FragDepth=min(1.,1.0005-.115/(hitDistance*dot(ray,-basis()[2])));
 if(before()||pass==4)c=vec3(.027,.023,.023);
 if(pass==2)c=max(c-vec3(.23,.11,.07),vec3(0));
 pixel=vec4(film(c),1.);
}`

const suit=scene+`\n#define PRESSURE\n`+hardware+`
vec3 orient(vec3 p,float weight){
 if(weight<0.){p.yz=turn(.024*sin(time*1.77))*p.yz;return p;}
 p.yz=turn((.129+.125*exp(-sq(time*.39))-.088*pointer.y+.023*sin(1.65*time))*weight)*p.yz;
 p.xz=turn((.009+.118*pointer.x+.053*sin(.92*time))*weight)*p.xz;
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
 float chip=smoothstep(.685,.806,.61*flakes+.35*grit+.172*grain+.22*cuts);
 float occlusion=pow(ao,1.34);
 float spec=pow(sat(dot(R,L)),65.);
 vec3 c;
 if(part==1){
   vec3 terrain=landscape(pos,normalize(R+vec3(0.,.028,0.)));
   float wear=cuts*.36+chip*.47;
   float strip=exp(-sq((R.y-.37)*35.));
   c=terrain*vec3(1.24,.847,.223)*(.639+.67*f);
   c+=vec3(.64,.22,.051)*(.004+.098*f+wear*.139+.005*grain);
   c+=vec3(1.,.69,.36)*(spec*.13+strip*.017);
   c+=vec3(1.,.426,.029)*smoothstep(-.013,.32,R.y)*exp(-sq((R.y-.194)*3.1))*(.173+.137*grit);
   c+=vec3(1.,.471,.053)*(.015+.8*pow(sat(dot(R,normalize(vec3(.057,.065,1.)))),1750.));
   c*=.32+.68*ao;
 }else{
   vec3 bone=vec3(.322,.256,.211);
   vec3 black=vec3(.013,.013,.014);
   vec3 steel=vec3(.147,.12,.101);
   vec3 base=part==0?bone:part==2?black:part==3?steel:part==4?vec3(.263,.051,.017):
             part==9?vec3(.235,.171,.141):part==5?vec3(.058,.054,.049):part==6?vec3(.036,.031,.029):part==8?vec3(.41,.246,.114):black;
   float rough=part==3?.28:part==2?.72:.47;
   if(part==7){
     vec2 uv=raw.zy*69.;
     uv.x+=.5*mod(floor(uv.y),2.);
     base=mix(steel*.73,black*.13,1.-smoothstep(.31,.42,length(fract(uv)-.5)));
   }
   if(part==5||part==9){
     base*=.67+.29*grit+.097*cos(543.*raw.x)*sin(349.*raw.y)+.046*cos(74.*raw.y+6.*grit);
     rough=.96;
   }else if(part!=2){
     base=mix(base,steel*.39,sat(chip+.43*cuts));
     base*=.541+.33*grit+.128*grain+.31*cloud(raw*6.7);
   }
   float back=sat(dot(N,normalize(vec3(.31,.84,.44))));
   float hot=sat(dot(N,normalize(vec3(-.56,-.73,.31))));
   float fill=sat(dot(N,normalize(vec3(-.28,.65,-.78))));
   float pulse=.62*ignition()*sat(dot(N,normalize(vec3(-.92,-.17,-.46))))+eruption()*fill;
   vec3 diffuse=vec3(.079,.063,.061)+vec3(.332,.299,.274)*back+vec3(.489,.402,.352)*fill;
   diffuse+=vec3(.417,.27,.164)*key*heat()+vec3(1.12,.281,.038)*pulse;
   diffuse+=vec3(2.38,.72,.14)*sq(key)*sat(1.-dot(V,L))*heat();
   diffuse+=vec3(.289,.072,.021)*hot*energy*heat();
   float neckShadow=1.-.55*smoothstep(-1.79,-.91,raw.y)*(1.-smoothstep(.34,1.23,abs(raw.x)))*(1.-smoothstep(-.945,-.82,raw.y));
   float rim=sat(dot(N,normalize(vec3(-.48,.27,-.851))));
   c=base*diffuse*occlusion*neckShadow*(.58+.42*smoothstep(2.,5.2,time));
   c+=vec3(.954,.311,.064)*sq(rim)*f*(.33+.57*eruption())*ao;
   c+=vec3(.78,.26,.034)*sq(sat(-N.x))*(.09+ignition()*.28)*f*ao;
   float impactFlash=exp(-sq((time-9.778)*6.9));
   c+=vec3(1.23,.307,.068)*sat(dot(N,normalize(vec3(-.69,-.12,-1.))))*(.35+.82*f)*impactFlash*ao;
   float gloss=pow(sat(dot(R,normalize(vec3(.31,.74,.67)))),24./rough);
   c+=(vec3(.98,.59,.23)*spec+vec3(.56,.41,.32)*gloss)*(.7-.63*rough)*ao;
   c+=vec3(.76,.35,.127)*f*(.038+key+.106*grit)*occlusion;
   c+=vec3(.63,.16,.013)*chip*key*.26;
   if(pass==2)c=vec3(1.,.197,.013)*base*key*heat()*ao;
 }
 if(before())c=vec3(.61,.59,.53)*(.21+.68*key+.23*f)*occlusion;
 if(pass==4)c=wire(key);
 pixel=vec4(film(c),1.);
}`
// Each ribbon samples the same gravity arc at successive ages. At impact
// its head stays on the terrain and only the smoke tail is left to cool.
const debris=land+`
out vec2 coord;
out float heatScale;
flat out float seed;
void main(){
 const int segments=22;
 int i=gl_VertexID/6;
 int corner=gl_VertexID%6;
 float id=float(i/segments);
 seed=hash(id+110.);
 float t0=7.04+1.04*hash(id+19.);
 vec3 origin=vec3(peak.x,12.2,peak.y);
 vec2 target=vec2(-28.+63.*seed,-37.+27.*hash(id+5.));
 float flight=2.23+.86*hash(id+23.);
 if(id<1.){target=vec2(-10.,-23.);flight=2.53;t0=7.04;}
 // The velocity is solved from a landing point on the displaced ground.
 vec3 end=vec3(target.x,heightAt(target)+.19,target.y);
 vec3 g=vec3(0.,-10.7,0.);
 vec3 v=(end-origin)/flight-.5*g*flight;
 float u=(float(i%segments)+float(corner==2||corner==4||corner==5))/float(segments);
 float side=(corner==1||corner==2||corner==4)?1.:-1.;
 float age=time-t0;
 float t=clamp(age-u*(.31+.82*seed),0.,flight);
 vec3 p=origin+t*(v+.5*g*t);
 float width=id<1.?.344:.108+.188*hash(id+34.);
 vec3 normal=normalize(cross(p-camera(),v+t*g));
 float radius=.91+2.14*u;
 p+=normal*width*(side*radius+u*.7*(hash(floor(u*22.)+id)-.5));
 p.x+=shift()*u*u;
 coord=vec2(u,side);
 heatScale=(.34+energy)*smoothstep(0.,.24,t)*smoothstep(0.,.14,flight-t);
 gl_Position=project(p);
}`
const cinder=`
in vec2 coord;
in float heatScale;
flat in float seed;
out vec4 pixel;
void main(){
 if(before()||heatScale<.001)discard;
 float u=coord.x,w=abs(coord.y);
 float dust=cloud(vec3(u*11.,coord.y*1.71,seed*46.+time*.42));
 float tip=smoothstep(0.,.017,u);
 float edge=(1.-smoothstep(.15,1.,w))*(1.-u)*tip;
 float stone=exp(-sq((u-.023)*34.)-sq(w*1.53))*tip;
 float trail=exp(-u*5.-w*w*4.)*dust*tip;
 float alpha=sat((edge*dust*.99+stone+trail)*heatScale);
 pixel=vec4(vec3(.061,.023,.012)*alpha+vec3(1.,.46,.063)*(stone*1.68+trail*.74)*heatScale,alpha);
}`

const embers=land+`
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
   float event=eruption();
   vec3 src=vec3(peak.x,12.4,peak.y);
   if(id<514.){src=vec3(vent.x,-6.31,vent.y);event=ignition();}
   if(id<365.&&time>9.57){
     src=vec3(-10.,heightAt(vec2(-10.,-23.))+.23,-23.);
     event=exp(-sq((time-9.86)*4.));
     age=sat((time-9.57)*(.91+1.26*hash(id+77.)));
   }
   float r=age*(.326+4.17*b*b);
   p=src+vec3(cos(a)*r+shift()*age,age*(5.2+16.*hash(id+881.)-21.8*age),sin(a)*r)*(.28+.78*event);
   b=(1.12+event*.47)*(.67+.47*hash(id+47.));
   if(id<365.&&time>9.57)p.y-=hash(id+464.)*1.63;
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
 gl_PointSize=clamp((.72+6.*pow(b,4.))*resolution.y/680.*3.8/gl_Position.w,1.,34.);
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
 const render=createSpace(gl,field,[
  {fragment:sky,draw(gl){
   gl.enable(gl.DEPTH_TEST)
   gl.depthFunc(gl.ALWAYS)
   gl.drawArrays(gl.TRIANGLES,0,3)
  }},
  {vertex:suit,fragment:material,draw},
  {vertex:debris,fragment:cinder,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.drawArrays(gl.TRIANGLES,0,22*6*18)
  }},
  {vertex:embers,fragment:spark,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE)
   gl.drawArrays(gl.POINTS,0,small?1540:2150)
  }}
 ])
 return (time,x,y,pass,energy,controls)=>{
   const {shot=-1,pitch=0}=controls
   const [a,d,u,v,b]=shot>=0?track(shot):[55,4.87,.712,.598,0]
   render(time,x,y,pass,energy,{...controls,pitch:pitch+b,framing:[a*Math.PI/180,d,u,v]})
 }
}

// Recorded composition at one-second intervals. Coordinates are the helmet
// pivot on screen, measured from the lower left. Smooth velocities at cuts.
const marks=[
 [54,4.89,.728,.642,.011],
 [67,5.02,.716,.648,.017],
 [103,5.43,.635,.696,.053],
 [148,6.45,.569,.762,.076],
 [201,7.27,.498,.712,.052],
 [239,7.74,.473,.718,.04],
 [285,9.11,.492,.705,.03],
 [324,10.89,.48,.713,.037],
 [342,12.57,.48,.726,.014],
 [354,14.48,.492,.753,.007],
 [362,16.34,.504,.77,.007]
]
function track(t){
 t=Math.min(10,Math.max(0,t))
 const k=Math.min(9,Math.floor(t)), u=t-k
 return marks[k].map((b,j)=>{
   const a=marks[Math.max(0,k-1)][j],c=marks[k+1][j],d=marks[Math.min(10,k+2)][j]
   return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
 })
}
