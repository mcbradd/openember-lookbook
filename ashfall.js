import {suitPasses,lightProjection,finishes} from './models/finishes.js?v=4'
import {createStudy} from './space.js?v=12'
import {hardware,metalInputs,loadMesh} from './models/loader.js?v=8'

const scene=`
uniform vec4 framing;
const vec2 peak=vec2(19.,-47.);
const vec2 vent=vec2(-33.,-1.);
const float floorY=-10.;
vec2 center(){return mix(framing.zw,vec2(.5,.638),tall());}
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
 float cone=max(0.,1.-max(1.38,r)*.038);
 float ridge=n(vec3(p*.118,7.));
 float rock=abs(n(vec3(p*.59,23.))-.52);
 float rim=smoothstep(33.,62.,length(p));
 // Broad, broken banks; keep the main flow in a depression between them.
 float bank=exp(-sq((length(p)-13.-2.*ridge)*.36));
 float range=length(p);
 float divide=smoothstep(23.,43.,range)*(1.-smoothstep(45.,57.,range));
 float farSide=smoothstep(-.25,.47,p.y/max(range,1.));
 float headland=divide*(1.45+3.1*ridge+1.8*rock)*farSide;
 float apron=smoothstep(4.,17.,length(p));
 // Broken basalt shelves across the near bank of the molten channel.
 float shelf=exp(-sq((length(p)-15.2+3.4*ridge)*.39));
 float ledge=shelf*(.31+.78*smoothstep(.043,.386,rock)+1.01*ridge);
 return floorY+headland+bank*(1.1+1.8*rock)+ledge+20.2*cone*cone+6.17*exp(-.18*length(p-vent))+(.94*ridge+.61*rock-.45)*(1.+apron*2.2)
   +rim*(1.-cone)*(3.95+ridge*7.1)+.74*n(vec3(p*.037,8.))*apron;
}
// Repeat the distant vent for longer free orbits. The directed ten
// seconds still contain exactly the original ignition and impact.
float ignition(){return exp(-sq((mod(time,13.)-1.05)*2.83))+burst();}
float eruption(){return smoothstep(6.35,7.43,time)*(1.-.51*smoothstep(8.04,9.82,time))+burst();}
vec3 plume(vec3 ro,vec3 rd,float maxT,vec3 sky,vec3 core,float blast){
 vec3 q=core-ro;
 float closest=dot(q,rd);
 if(closest<0.||closest>maxT+17.)return sky;
 vec3 p=ro+rd*closest-core;
 float glow=heat()*(.18+energy)*(.16+blast*1.62);
 sky+=fire( .135*glow)*exp(-.246*length(p))*smoothstep(-10.,.1,maxT-closest);
 if(p.y< -5.||length(p.xz)>17.+abs(p.y)*.71)return sky;
 vec4 sum=vec4(0.);
 for(int i=0;i<22;i++){
   float t=closest-16.5+float(i)*1.53;
   if(t>maxT||sum.w>.991)break;
   vec3 v=ro+t*rd-core;
   float h=max(v.y,0.);
   v.x-=shift()*h*.61;
   vec3 flow=v*.38-vec3(0.,.83*time,0.);
   vec3 warp=flow+1.59*n(flow*.73);
   float billow=cloud(warp);
   float dist=length(v.xz)+1.84*(billow-.5);
   float density=smoothstep(.223,.651,billow-.083*dist+.027*h+.11)*smoothstep(-3.5,.7,v.y);
   if(density==0.)continue;
   // Probe the same field toward the light. The opaque center absorbs
   // the glow and thinner, rolling edges pick up a scattering rim.
   float scatter=sat(.44+2.93*(billow-cloud(warp+vec3(.34,.32,.31))));
   vec3 c=mix(vec3(.003,.002,.004),vec3(.097,.041,.023),scatter*scatter);
   c+=fire(glow*2.27*exp(-.314*h-.399*dist))*(.41+1.26*scatter);
   float alpha=(1.-sum.a)*density*.85;
   sum+=alpha*vec4(c,1.);
 }
 float coverage=smoothstep(-5.,-1.,p.y)*(1.-smoothstep(11.,17.,length(p.xz)-abs(p.y)*.71));
 return mix(sky,sky*(1.-sum.a)+sum.rgb,coverage);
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
 float reach=length(p.xz);
 float river=abs(reach-23.6-2.8*sin(p.x*.17+p.z*.086)-3.7*(block-.5));
 float braid=abs(reach-30.1+4.7*sin(p.z*.14-p.x*.21)+4.8*(block-.5));
 river=min(river,1.12*braid);
 float backFlow=abs(p.z+27.-.24*p.x+1.7*sin(p.x*.22)+2.2*(block-.5));
 river=min(river,backFlow*.84);
 // Keep the basalt ledge in front of the flow and open a narrow gap behind it.
 river+=smoothstep(1.3,4.1,p.y+8.)*3.8;
 streams*=.49+.62*smoothstep(1.,6.,p.y);
 float molten=(1.-smoothstep(.01,3.15,river+1.54*(chips-.51)))*smoothstep(-7.,8.,p.x-p.z);
 float m=molten*(.21+1.61*smoothstep(.39,.68,crust))*energy+((pool*(.29+1.41*smoothstep(.27,.78,crust))+streak)*streams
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
 vec3 c=rock+vec3(.14,.018,.002)*exp(-river*.8)*smoothstep(-7.,8.,p.x-p.z)+fire(m*heat())+vec3(.31,.031,.002)*glow*chips*energy*streams;
 c+=vec3(.61,.17,.049)*exp(-.078*r)*heat()*chips;
 // The rising vent grazes the broken faces of the near ridge and the
 // molten seams reflect in the same landscape traced from the visor.
 vec3 toVent=vec3(vent.x,-1.6,vent.y)-p;
 c+=fire((.26+ignition())*exp(-.15*length(toVent)))*sat(dot(N,normalize(toVent)))*(.33+chips);
 float steam=cloud(vec3(p.xz*.077+time*.019,p.y*.113));
 float fog=smoothstep(27.,85.,t);
 c*=mix(.29,.71,smoothstep(.09,.75,m))*mix(.68,1.13,micro);
 c*=.48+.52*smoothstep(-3.,4.,p.y);
 return mix(c,vec3(.022,.014,.013)*(.6+steam),fog*.68)+vec3(.028,.013,.009)*smoothstep(.54,.83,steam)*fog;
}
// Integrate wind-blown layers in world space, bounded by the first
// surface. The visor uses this same density field from the glass.
vec3 drift(vec3 ro,vec3 rd,float limit,vec3 behind){
 float reach=min(limit,77.);
 if(rd.y>.46||reach<3.)return behind;
 vec3 wind=vec3(shift()*2.4+.43,.19,.31);
 vec3 light=normalize(vec3(.62,.142,.74));
 float forward=pow(sat(dot(rd,light)),6.);
 float pulse=eruption();
 float stepT=reach/15.;
 float through=1.;
 vec3 scatter=vec3(0.);
 for(int i=0;i<15;i++){
   float t=(float(i)+.51)*stepT;
   vec3 q=ro+rd*t;
   if(q.y>9.)break;
   vec3 f=(q-wind*time)*vec3(.108,.36,.127);
   float curl=n(f*.64+vec3(.0,time*.14,.0));
   f+=1.37*curl;
   float vapor=.62*n(f)+.27*n(f*2.13)+.11*n(f*4.71);
   float bed=q.y+5.65+2.73*(curl-.5);
   float low=exp(-.26*bed*bed);
   float density=(.0016+.027*low)*smoothstep(.401,.762,vapor)*smoothstep(1.,10.,t);
   float a=1.-exp(-density*stepT);
   float lit=sat(.42+1.77*(vapor-n(f+vec3(.29,.48,.28))));
   float crater=exp(-.057*length(q-vec3(peak.x,7.,peak.y)));
   float lava=exp(-.144*abs(q.z+23.-.348*(q.x-12.)))*low;
   float flash=exp(-.104*length(q-vec3(-10.,-6.,-23.)))*exp(-sq((time-9.83)*4.1));
   vec3 radiance=mix(vec3(.012,.009,.012),vec3(.119,.089,.082),lit)
      +vec3(.94,.363,.132)*(forward*lit*.28+.16*pulse*crater+.12*lava*energy+.065*flash);
   scatter+=through*a*radiance;
   through*=1.-a;
 }
 return mix(behind,behind*through+scatter,smoothstep(0.,.15,.46-rd.y));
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
 if(!hit&&rd.y<.13*mountains-.050){d=108.;hit=true;}
 if(hit)c=d>97.?vec3(.034,.017,.014)*(.23+.68*mountains):terrain(p,d);
 else{
   vec3 v=rd*4.8-vec3(.059*shift()*time,.039*time,0.);
   float sky=cloud(v*.91+cloud(v*2.1));
   float detail=cloud(v*6.21+sky*2.4);
   float horizon=exp(-sq((rd.y-.044)*4.7));
   float sun=pow(sat(dot(rd,normalize(vec3(.58,.105,.85)))),4.);
   float breakUp=smoothstep(.22,.83,sky+.22*(detail-.48)+.15*sun);
   c=mix(vec3(.009,.007,.01),vec3(.077,.043,.037),breakUp);
   c+=vec3(1.2,.295,.052)*(.062+.947*sun)*breakUp*breakUp;
   c+=vec3(.653,.132,.026)*horizon*(.079+.47*breakUp+.41*sun);
   // Breaks in the storm backlight the distant ridge.
   float opening=exp(-sq((rd.y-.137)*6.))*smoothstep(.238,.81,detail+.17*sky);
   c+=vec3(.48,.151,.03)*opening*(.22+.57*sun+.45*eruption());
   c+=vec3(3.,1.3,.36)*pow(sat(dot(rd,normalize(vec3(.58,.105,.85)))),1200.);
   // A heavy ceiling breaks above the eastern horizon, away from the vents.
   float aperture=exp(-sq((rd.y-.08)*4.5));
   float gap=smoothstep(.24,.87,detail+.27*sky);
   float east=smoothstep(-.29,.60,rd.x);
   float canopy=smoothstep(.29,.69,sky+.2*(detail-.5));
   float openingLight=aperture*(.14+.86*gap)*(.12+.88*east);
   c*=.05+.31*canopy;
   c+=vec3(.67,.157,.031)*openingLight;
   c=mix(vec3(.004,.003,.004),c,.27+.73*smoothstep(-.49,.08,rd.x));
   float column=smoothstep(.31,.70,sky-.12*detail);
   float gapWidth=exp(-sq((rd.x-.61)*2.94));
   c*=.11+.89*mix(column,gapWidth,.46);
   c+=vec3(.018,.015,.015)*sky;
   // Broken horizon and directional smoke leave the ridges in silhouette.
   float keyGap=exp(-sq((rd.y-.115)*5.))*(.17+.83*gap);
   float clearEast=smoothstep(-.2,.73,rd.x);
   float sunset=smoothstep(.51,.97,-rd.z);
   c+=vec3(.46,.12,.025)*keyGap*(.09+clearEast*.59+sunset*.47);
   d=120.;
 }
 hitDistance=d;
 c*=mix(.58,1.,smoothstep(-.88,.18,rd.x));
 c=plume(ro,rd,d,c,vec3(vent.x,-3.4,vent.y),ignition());
 c=plume(ro,rd,d,c,vec3(peak.x,9.2,peak.y),eruption());
 c=plume(ro,rd,d,c,vec3(7.,-5.,-39.),-.045);
 // A second pulse follows the first projectiles into the gully.
 vec3 impact=vec3(-10.,-8.64,-23.);
 float dt=time-9.57;
 if(dt>0.&&dt<1.6){
   vec3 cloudFront=plume(ro,rd,d,c,impact,.20*exp(-sq((dt-.19)*4.8)));
   c=mix(c,cloudFront,smoothstep(0.,.32,dt)*.32*(1.-smoothstep(.83,1.6,dt)));
 }
 c+=vec3(.026,.008,.001)*exp(-.38*length(cross(rd,vec3(-36.,-6.,-8.)-ro)))*sat(-rd.x);
 vec3 air=drift(ro,rd,d,c);
 float dust=cloud(rd*5.3+vec3(time*.033,0.,0.));
 float haze=smoothstep(22.,67.,d)*exp(-sq((rd.y+.01)*6.))*smoothstep(.21,.83,dust);
 return air+vec3(.071,.021,.011)*haze;
}`
const sky=land+`
out vec4 pixel;
void main(){
 if(pass==1||pass==4){
   gl_FragDepth=1.;
   pixel=vec4(film(vec3(.027,.023,.023)),1.);
   return;
 }
 vec2 p=(gl_FragCoord.xy/resolution-center())*frame();
 vec3 ray=basis()*normalize(vec3(p,-lens()));
 // The distant view shimmers where radiant heat rises off the field.
 vec3 hot=ray*58.-vec3(shift()*time,time*3.,0.);
 float distortion=.0035*energy*exp(-sq((ray.y+.183)*6.7));
 ray=normalize(ray+distortion*(vec3(n(hot),n(hot*1.4),n(hot.zxy))-.5));
 vec3 c=landscape(camera(),ray);
 gl_FragDepth=min(1.,1.0005-.115/(hitDistance*dot(ray,-basis()[2])));
 if(before()||pass==4)c=vec3(.027,.023,.023);
 if(pass==2)c=max(c-vec3(.23,.11,.07),vec3(0));
 pixel=vec4(film(c),1.);
}`

const orientation=`
uniform vec2 neck;
vec3 orient(vec3 p,float weight){

 p.yz=turn((neck.x+.111+.147*exp(-sq(time*.53))-.083*exp(-sq((time-4.71)*1.54))-.153*exp(-sq((time-2.24)*.92))-.088*pointer.y+.023*sin(1.65*time))*weight)*p.yz;
 p.xz=turn((neck.y+.009+.118*pointer.x+.053*sin(.92*time)-.136*exp(-sq((time-6.79)*2.61))+.054*exp(-sq((time-7.91)*3.))+.08*exp(-sq((time-3.22)*1.86)))*weight)*p.xz;
 return p;
}
`
const suit=scene+lightProjection+`\n#define PRESSURE\n`+hardware+orientation+`
// Local rotations run from the extremities back to the parent. Flexible
// sleeves share these pivots with solid parts in both lighting passes.
void pose(vec3 p,vec3 n,int j,out vec3 v,out vec3 normal){
 float s=sign(p.x);
 float startle=exp(-sq((time-7.36)*3.6))+.72*exp(-sq((time-9.82)*6.))+burst();
 float breath=sin(1.72*time+.28*s);
 v=p;normal=n;
 if(j==6||j==7||j==9||j==10){
   // Inside bevels can cross x=0. Resolve side from the attachment.
   s=j>=9?-1.:1.;
   // Loaded leg and trailing leg. Hold the shin almost vertical.
   float hip=.097+.083*s+.012*breath+.024*startle;
   float k=(j==7||j==10)?1.:1.-smoothstep(-7.61,-7.21,p.y);
   vec3 knee=vec3(.692*s,-7.42,.05);
   mat2 m=turn(k*(hip+.068));
   v.yz=knee.yz+m*(v.yz-knee.yz);normal.yz=m*normal.yz;
   vec3 socket=vec3(.612*s,-5.32,0.);
   m=turn(-hip);
   v.yz=socket.yz+m*(v.yz-socket.yz);normal.yz=m*normal.yz;
   m=turn(s*(.136+.016*s));
   v.xy=socket.xy+m*(v.xy-socket.xy);normal.xy=m*normal.xy;
   return;
 }
 vec3 wrist=vec3(2.153*s,-5.22,.339);
 vec3 elbow=vec3(1.874*s,-3.415,.031);
 vec3 pivot=vec3(1.55*s,-1.55,0.);
 float hand=j==8?1.:0.;
 float lower=j==5||j==8?1.:j==3?1.-smoothstep(-3.62,-3.23,p.y):0.;
 mat2 m=turn(hand*s*(.31+.094*breath));
 v.xz=wrist.xz+m*(v.xz-wrist.xz);normal.xz=m*normal.xz;
 m=turn(hand*(.103+.081*sin(2.1*time+s)));
 v.yz=wrist.yz+m*(v.yz-wrist.yz);normal.yz=m*normal.yz;
 m=turn(-lower*(.285+.154*s+.087*breath+.235*startle));
 v.yz=elbow.yz+m*(v.yz-elbow.yz);normal.yz=m*normal.yz;
 m=turn(-lower*s*(.116+.047*breath));
 v.xy=elbow.xy+m*(v.xy-elbow.xy);normal.xy=m*normal.xy;
 float travel=j==4?.47:1.;
 m=turn(travel*(.115+.031*breath+.052*s-.057*startle));
 v.yz=pivot.yz+m*(v.yz-pivot.yz);normal.yz=m*normal.yz;
 m=turn(travel*s*(.062+.021*breath+.057*startle+.019*s));
 v.xy=pivot.xy+m*(v.xy-pivot.xy);normal.xy=m*normal.xy;
}
`
const material=land+metalInputs+finishes+orientation+`
out vec4 pixel;
void main(){
 vec3 V=normalize(camera()-pos);
 vec3 N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 vec3 R=reflect(-V,N);
 vec3 L=lightDir();
 float key=sat(dot(N,L));
 if(pass==1||pass==4){
   float edgeLight=pow(1.-sat(dot(N,V)),3.);
   vec3 clay=vec3(.61,.59,.53)*(.21+.68*key+.23*edgeLight)*pow(ao,1.55);
   pixel=vec4(film(pass==4?wire(key):clay),1.);
   return;
 }
 // Fine scratches die away below a pixel. All dirt and fabric coordinates
 // are bound to the undeformed mesh, including the deforming hose section.
 vec3 dpdx=dFdx(pos),dpdy=dFdy(pos);
 float footprint=max(.0001,max(length(dpdx),length(dpdy)));
 float detail=1.-smoothstep(.002,.014,footprint);
 // The upper and lower glass sections inflect near eye level. Trace with
 // one smooth optical normal to avoid doubling the reflected horizon.
 // Keep the original normals for the calibrated clay and mesh views.
 float clayEdge=pow(1.-sat(dot(N,V)),3.);
 if(part==1){
   N=orient(normalize((raw-vec3(0.,.053,.258))*vec3(1.086,.94,1.)),1.);
   R=reflect(-V,N);
 }
 float nv=sat(dot(N,V));
 float aoTerm=pow(ao,1.55);
 float grit=cloud(raw*18.4);
 float dirt=cloud(raw*4.2+.54*grit);
 float grain=n(raw*366.);
 float flakes=cloud(raw*89.);
 float gash=abs(n(raw*vec3(15.,162.,63.)+n(raw*11.)*.56)-.5);
 float cuts=exp(-sq(gash*27.))*smoothstep(.48,.77,grit)*detail;
 float abrasion=smoothstep(.745,.845,.39*flakes+.346*grit+.089*grain+.185*dirt+.145*wearMask+cuts*.29);
 float f=pow(1.-nv,3.);
 float occlusion=aoTerm;
 vec3 keyDir=lamp();
 float shade=visibility(pos,N);
 vec3 c;
 if(part==1){
   vec3 terrain=landscape(pos,normalize(R+vec3(0.,.028,0.)));
   float polish=pow(sat(dot(R,normalize(vec3(.11,.56,.71)))),68.);
   float wear=cuts*.41+abrasion*.11;
   c=terrain*vec3(1.36,.812,.221)*(.689+.75*f);
   c+=vec3(1.,.442,.059)*smoothstep(-.013,.32,R.y)*exp(-sq((R.y-.193)*3.1))*(.143+.121*grit);
   c+=vec3(.71,.246,.067)*(.004+.122*f+wear*(.24+polish*2.)+.003*grain);
   c+=vec3(1.,.52,.106)*(pow(sat(dot(R,L)),91.)*.105+.72*pow(sat(dot(R,normalize(vec3(.057,.065,1.)))),1430.));
   c+=vec3(1.,.671,.317)*(.145*polish+pow(sat(dot(R,keyDir)),566.)*.73);
   // Grazing reflections of the blue skylight on the coated outer glass.
   vec3 skyKey=normalize(vec3(.64,.74,-.31));
   float skyArc=pow(sat(dot(R,skyKey)),13.);
   c+=vec3(.255,.443,.648)*skyArc*(.073+f*1.82+wear);
   c*=.32+.68*ao;
   c*=mix(vec3(.96,.75,.55),vec3(.59,.39,.27),smoothstep(.04,.62,R.y));
   c+=vec3(.24,.069,.006)*exp(-sq((R.y-.23+R.x*.14)*4.8))*(.32+.77*grit)*(.27+1.2*cloud(R*4.7));
   c+=vec3(.19,.062,.012)*pow(1.-nv,4.);
 }else{
   bool enamel=part==0||part==4||part==15;
   bool cloth=part==5||part==9||part==13;
   bool hose=part==10;
   bool elastomer=part==2||hose;
   float metal=0.;
   vec3 base=vec3(.041,.043,.048);
   float rough=.51;
   if(enamel){
     base=part==4?vec3(.238,.039,.013):vec3(.442,.423,.387);
     if(part==4&&raw.z>.28&&abs(raw.x)<1.45&&raw.y< -1.8)
       base=vec3(.206,.062,.027);
     rough=.365;
   }else if(part==3||part==11||part==14||part==8){
     base=part==8?vec3(.585,.315,.105):part==11?vec3(.75,.758,.742):
          part==14?vec3(.236,.256,.273):vec3(.416,.409,.386);
     metal=.962;
     rough=part==11?.209:part==14?.349:.276;
   }else if(elastomer){
     base=hose?vec3(.02,.024,.029):vec3(.008,.009,.009);
     rough=hose?.469:.685;
   }else if(cloth){
     base=part==9?vec3(.332,.258,.169):part==13?vec3(.036,.03,.021):vec3(.052,.058,.062);
     rough=.899;
   }else if(part==7){
     vec2 uv=(raw.z>.85?raw.xy:raw.zy)*67.;
     uv.x+=.5*mod(floor(uv.y),2.);
     float screen=1.-smoothstep(.311,.419,length(fract(uv)-.5));
     base=mix(vec3(.143,.131,.109),vec3(.003),mix(.79,screen,detail));
     metal=.599;
   }else if(part==6){
     metal=.58;
     rough=.455;
   }
   vec3 ink=transfers(footprint);
   float paint=sat(ink.r+ink.g+ink.b);
   base=mix(base,(vec3(.008,.009,.009)*ink.r+vec3(.74,.705,.602)*ink.g+
        vec3(.99,.456,.017)*ink.b)/max(.001,paint),paint*(.98-.52*abrasion));
   metal*=1.-paint;
   float scuff=enamel?abrasion:0.;
   float exposed=smoothstep(.21,.94,wearMask);
   float soil=sat(.163+.616*(1.-ao)+.89*(dirt-.5)+.27*(grit-.5));
   // Dry ash deposits across panel seams; filter fine grit in motion.
   float patina=cloud(raw*6.4+grit*.53);
   float stripe=n(raw*vec3(37.,8.,37.)+2.7*patina);
   soil=sat(soil+.36*(patina-.41)+.29*(stripe-.52)+.14*(1.-nv));
   base*=mix(vec3(1.07,1.05,1.01),vec3(.223,.168,.116),soil);
   // Dark primer breaks through first, then silver substrate along rims.
   base=mix(base,vec3(.056,.04,.029),smoothstep(.04,.56,scuff));
   float bare=smoothstep(.64,.99,scuff);
   base=mix(base,vec3(.415,.399,.368),bare);
   metal=mix(metal,.89,bare);
   rough=mix(rough,.294,bare);
   rough=clamp(rough+.224*(grit-.5)+.074*(grain-.5)*detail+.141*soil-.061*exposed,.17,.97);
   float bump=.00062*grit+.00025*flakes+.00012*grain*detail-.00064*scuff;
   if(cloth){
     vec2 loom=vec2(abs(raw.x)+raw.z*.57,raw.y+.21*raw.z);
     float threads=sin(loom.x*524.)*cos(loom.y*364.)+.5*sin(dot(loom,vec2(638.,231.)));
     float weave=(1.-smoothstep(.003,.011,footprint))*threads;
     base*=.933+.107*weave+.097*(grain-.5)+.073*sin(loom.x*189.)*detail;
     bump+=.00049*weave;
   }
   if(metal>.65){
     float brush=n(raw*vec3(42.,551.,38.))-.5;
     rough+=brush*.184*detail;
     bump+=.000261*brush*detail;
   }
   // Surface gradient on the actual plane of the fragment.
   vec3 r1=cross(dpdy,N),r2=cross(N,dpdx);
   float det=dot(dpdx,r1);
   vec3 gradient=dFdx(bump)*r1+dFdy(bump)*r2;
   N=normalize(N-sign(det)*gradient/max(abs(det),.00000054));
   R=reflect(-V,N);
   vec3 F0=mix(vec3(cloth?.021:elastomer?.031:.044),base,metal);
   vec3 bounce=normalize(vec3(-.38,-.618,.497));
   vec3 rimDir=normalize(vec3(.471,.29,-.859));
   vec3 lava=normalize(vec3(-.92,-.17,-.46));
   float blast=ignition()+.24*exp(-sq((time-9.778)*6.9));
   float slope=sat(.5+.5*N.y);
   float hemi=sat(.5+.5*R.y);
   vec3 keyLight=vec3(.98,.93,.88)*(.124+.876*shade);
   vec3 sun=vec3(1.39,.493,.126)*heat();
   vec3 rim=vec3(1.734,.646,.196)*(.64+.97*eruption());
   vec3 embers=vec3(1.83,.487,.091)*blast;
   vec3 env=mix(vec3(.051,.019,.012),vec3(.182,.179,.185),slope);
   env+=vec3(.288,.057,.011)*sat(dot(N,bounce))*energy;
   vec3 irradiance=env+keyLight*sat(dot(N,keyDir))+.47*sun*sat(dot(N,L))
      +rim*sat(dot(N,rimDir))*.53+embers*sat(dot(N,lava));
   vec3 diffuse=base*irradiance*(1.-metal);
   float a=rough*rough;
   vec3 spec=highlight(N,V,keyDir,F0,a+.084)*keyLight;
   spec+=highlight(N,V,L,F0,a+.039)*sun;
   spec+=highlight(N,V,rimDir,F0,a+.069)*rim;
   spec+=highlight(N,V,lava,F0,a+.117)*embers;
   // Broad reflected sky, dark horizon and hot fissures in the lower half.
   float skyMask=smoothstep(.492-.27*rough,.548+.23*rough,hemi);
   vec3 reflection=mix(vec3(.047,.022,.013),vec3(.092,.088,.086),skyMask);
   reflection+=vec3(.522,.132,.024)*exp(-sq((R.y+.19)*5.))*heat();
   vec3 fresnel=mix(F0,max(vec3(1.-rough),F0),pow(1.-nv,5.));
   c=diffuse*aoTerm*.56+(spec*.591+reflection*fresnel*(1.-.46*rough))*pow(ao,1.14);
   vec3 skyKey=normalize(vec3(.64,.74,-.31));
   c+=vec3(.103,.081,.063)*pow(sat(dot(R,skyKey)),mix(43.,6.,rough))*fresnel*aoTerm;
   c+=vec3(.053,.039,.028)*sq(1.-nv)*sat(dot(N,skyKey))*ao;
   if(hose)c+=vec3(.069,.058,.041)*sq(1.-nv)*ao*(.45+sat(N.y));
   if(cloth)c+=mix(vec3(.15,.107,.067),base,.43)*pow(1.-nv,2.7)*irradiance*ao;
   if(part==12)c=vec3(.045,.673,.811)*(.973+.09*sin(3.2*time));
   if(pass==2)c=base*ao*(sun*key+.65*embers*sat(dot(N,lava))+.46*rim*sat(dot(N,rimDir)));
 }
 // Block most of the sky fill on the inward face of the suit.
 if(pass!=2&&part!=1){
   float facing=smoothstep(.10,.93,dot(N,normalize(vec3(.37,.27,.83))));
   float occluded=smoothstep(-.5,.8,N.z);
   // Cool diffuse fill from the upper hemisphere reveals shadowed fabric.
   float fill=(.012+.061*sat(N.y+.55)+.029*sat(-N.z))*(.24+.76*sat(c.r*22.));
   c+=vec3(.92,.96,1.)*fill*aoTerm*vec3(.21,.19,.169);
   float daylight=smoothstep(-.41,.22,camera().z/framing.y);
   c*=mix(vec3(.89,.91,.95),vec3(.99,.78,.59),daylight);
   float graze=pow(1.-nv,2.6)*sat(dot(N,normalize(vec3(-.73,.23,-.47))));
   c+=vec3(.54,.21,.052)*graze*aoTerm;
   c*=mix(vec3(.76,.88,1.04),vec3(1.01,.97,.94),occluded);
   c+=vec3(.069,.015,.001)*facing*aoTerm*smoothstep(-.4,.55,-camera().x/framing.y)*sat(.5+N.z);
 }
 if(before())c=vec3(.61,.59,.53)*(.21+.68*key+.23*clayEdge)*occlusion;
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
 vec3 origin=vec3(peak.x,9.3,peak.y);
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
 pixel=vec4(vec3(.057,.024,.013)*alpha+vec3(1.,.46,.063)*(stone*2.58+trail*.65)*heatScale,alpha);
}`

// Batched, time-addressable filaments. The launch, incandescent head,
// cooling wake and wind drag are sampled from one ballistic history.
// Scrubbing never advances or respawns a pool of mutable particles.
const spray=land+`
out vec2 trailUV;
out float brightness;
void main(){
 const int pieces=10;
 int k=gl_VertexID%6;
 int index=gl_VertexID/6;
 float id=float(index/pieces);
 float u=(float(index%pieces)+float(k==2||k==4||k==5))/float(pieces);
 float side=(k==1||k==2||k==4)?1.:-1.;
 float seed=hash(id+160.);
 float spread=hash(id+811.);
 bool sideVent=mod(id,2.)<1.;
 vec2 source=sideVent?vent:peak;
 vec3 start=vec3(source.x,sideVent?-3.6:12.2,source.y);
 float clock=sideVent?mod(time,13.)-.73:time-6.93;
 bool triggered=mod(id,4.)>=2.;
 if(triggered)clock=strike.z;
 float age=clock-.45*seed;
 float power=triggered?1.:.96;
 if(id<56.){
   // A small, continuous sputter between the larger flashes.
   age=mod(time+2.3*seed,2.3);
   power=.47;
 }
 float angle=TAU*hash(id+40.);
 float speed=power*(5.4+8.46*hash(id+407.));
 float lateral=(.84+5.62*spread)*power;
 start.xz+=vec2(cos(angle),sin(angle))*(.11+.78*spread);
 vec3 velocity=vec3(cos(angle)*lateral,speed,sin(angle)*lateral);
 vec3 gravity=vec3(shift()*2.1,-12.4,.14);
 float t=max(0.,age-u*(.061+.224*hash(id+451.)));
 vec3 p=start+t*(velocity+.5*t*gravity);
 vec3 axis=normalize(cross(p-camera(),velocity+gravity*t));
 float width=(.068+.131*pow(seed,3.))*(1.-.54*u);
 p+=axis*width*(side+u*(n(vec3(t*14.,id,4.))-.5));
 brightness=(.29+energy)*smoothstep(0.,.16,t)*(1.-smoothstep(.56,1.24,age*6.2/speed));
 trailUV=vec2(u,side);
 gl_Position=project(p);
}`
const incandescent=`
in vec2 trailUV;
in float brightness;
out vec4 pixel;
void main(){
 if(before()||brightness<.001)discard;
 float u=trailUV.x,w=trailUV.y;
 float core=exp(-32.*w*w-u*4.);
 float halo=exp(-4.*w*w-u*3.);
 vec3 light=mix(vec3(1.,.133,.008),vec3(1.,.812,.342),exp(-7.*u));
 pixel=vec4(light*(core*1.44+halo*.32)*brightness*smoothstep(0.,.09,u),0.);
}`

const embers=land+`
out float intensity;
out vec2 motion;
void main(){
 float id=float(gl_VertexID);
 float a=hash(id+78.)*TAU;
 float age=fract(hash(id+356.)+time*(.19+.23*hash(id)));
 float b=hash(id+155.);
 vec3 p;
 vec3 velocity=vec3(0.);
 if(id<258.&&strike.z<1.6){
   vec2 aim=(strike.xy-center())*frame();
   float t=strike.z+.032;
   p=basis()*vec3(aim*3.53/lens(),.62);
   p+=vec3(cos(a)*t*(.42+1.8*b),t*(1.71*sin(a)+.8)-1.1*t*t,t*hash(id+488.));
   velocity=vec3(cos(a)*(.42+1.8*b),1.71*sin(a)+.8-2.2*t,hash(id+488.));
   if(length(p)<1.116)p=normalize(p)*1.116;
   age=.47+.53*sat(t/1.37);
 }else if(id<820.){
   float event=eruption();
   vec3 src=vec3(peak.x,9.5,peak.y);
   if(id<514.){src=vec3(vent.x,-3.7,vent.y);event=ignition();}
   if(id<365.&&time>9.57){
     src=vec3(-10.,heightAt(vec2(-10.,-23.))+.23,-23.);
     event=.3*exp(-sq((time-9.86)*4.));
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
   velocity=vec3(1.19*cos(age*7.+a)+shift()*2.,4.8,-1.71*sin(age*9.+a))*(.19+.23*hash(id));
   // Slide along an expanded helmet ellipsoid and cool during contact.
   float d=length(p*vec3(1.,.94,.97));
   if(d<1.09){
     p=normalize(p+vec3(.1*cos(a),0.,.1*sin(a)))*1.109;
     b*=.57;
   }
 }
 intensity=sin(age*3.14159)*(.29+energy)*.68*(.39+1.31*b);
 gl_Position=project(p);
 vec4 previous=project(p-velocity*.014);
 motion=(gl_Position.xy/gl_Position.w-previous.xy/previous.w)*resolution*vec2(.5,-.5);
 float size=(.85+7.1*pow(b,4.))*resolution.y/680.*4.8/gl_Position.w;
 float stretch=length(motion)*smoothstep(.44,.98,b);
 gl_PointSize=clamp(size+2.*stretch,1.,44.);
 motion=motion/(length(motion)+.001)*min(.7,2.*stretch/gl_PointSize);
}`
const spark=`
in float intensity;
in vec2 motion;
out vec4 pixel;
void main(){
 if(before())discard;
 vec2 q=gl_PointCoord*2.-1.;
 float len=length(motion);
 q-=motion*clamp(dot(q,motion)/(len*len+.0001),-.76,.76);
 q/=1.-len;
 float d=dot(q,q);
 pixel=vec4(vec3(1.,.36,.057)*(exp(-d*13.)+.14*exp(-d*3.))*intensity,0.);
}`
// Irregular tumbling ash. Perspective-sized, depth-tested, lit at the
// underside by the pulse. Keep unlit fragments dark against bright sky.
const fallout=land+`
out vec2 local;
flat out vec4 tint;
void main(){
 float id=float(gl_VertexID/6);
 int k=gl_VertexID%6;
 local=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.);
 float a=hash(id+903.);
 float b=hash(id+799.);
 float phase=6.28*hash(id+22.);
 float age=fract(hash(id+817.)+time*(.067+.095*b));
 vec3 p=vec3((a-.5)*35.,7.-age*16.,(hash(id+391.)-.5)*38.);
 float gust=time*1.48+p.z*.57;
 p.x+=(age-.5)*12.*shift()+.84*sin(gust+phase)+age*4.;
 p.z+=.72*cos(phase+age*11.);
 p.y+=.38*sin(gust+p.x*.83);
 float d=length(p-camera());
 float alpha=smoothstep(.04,.22,age)*(1.-smoothstep(.81,1.,age))*smoothstep(.85,3.,d);
 if(length(p.xz)<2.59&&p.y<1.21)alpha=0.;
 float spin=phase+time*(1.4+2.*a);
 float radius=(.008+.043*pow(b,5.))*(.73+.26*sin(spin));
 vec2 corners=turn(spin)*vec2(local.x,local.y*(.24+.43*abs(sin(1.65*spin))));
 gl_Position=project(p+basis()*vec3(radius*corners,0.));
 float glow=pow(hash(id+17.),8.)*(.47+.64*eruption());
 vec3 col=mix(vec3(.085,.066,.057),vec3(.61,.485,.381),sq(sat(sin(spin+.6))));
 tint=vec4(col+vec3(.99,.28,.045)*glow,alpha*.8);
}`
const flake=`
in vec2 local;
flat in vec4 tint;
out vec4 pixel;
void main(){
 if(before())discard;
 float d=abs(local.x+.29*local.y)+.68*abs(local.y);
 float a=tint.a*(1.-smoothstep(.54,1.,d));
 pixel=vec4(tint.rgb*a,a);
}`
export async function createAshfall(gl,field){
 const draw=await loadMesh(gl,'pressure')
 // The lamp is fixed in world space. Only pose() and orient() move the
 // shadow caster. A paused camera orbit leaves their inputs unchanged.
 const pose=new Float64Array(6)
 const render=await createStudy(gl,field,[
  {fragment:sky,draw(gl){
   gl.enable(gl.DEPTH_TEST)
   gl.depthFunc(gl.ALWAYS)
   gl.drawArrays(gl.TRIANGLES,0,3)
  }},
  ...suitPasses(gl,draw,suit,material,pose),
  {vertex:debris,fragment:cinder,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.drawArrays(gl.TRIANGLES,0,22*6*18)
  }},
  {vertex:fallout,fragment:flake,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.drawArrays(gl.TRIANGLES,0,6*(small?1980:3780))
  }},
  {vertex:spray,fragment:incandescent,draw(gl,small,pass){
   if(pass===1||pass===4)return
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFunc(gl.ONE,gl.ONE)
   gl.drawArrays(gl.TRIANGLES,0,10*6*(small?216:340))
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
   const [a,d,u,v,b,nx,ny]=shot>=0?track(shot):[55,4.87,.712,.598,0,0,0]
   pose[0]=time
   pose[1]=x
   pose[2]=y
   pose[3]=nx
   pose[4]=ny
   pose[5]=controls.tap?time-controls.tap.time:10
   render(time,x,y,pass,energy,{...controls,pitch:pitch+b,neck:[nx,ny],framing:[a*Math.PI/180,d,u,v]})
 }
}

// Reference frame at 24 fps, orbit degrees, distance, screen pivot (from
// lower left), camera pitch and two neck offsets in radians.
const marks=[
 [0.0,61.7306861,5.0610624,0.7310035,0.6139165,-0.0544263,-0.0957274,0.0506652],
 [12.0,64.039526,4.9328576,0.7396863,0.6188288,-0.0313181,-0.0727491,0.0582845],
 [24.0,70.6032772,4.9419772,0.7315257,0.6136131,-0.0039637,-0.0200152,0.048721],
 [30.0,77.9788228,4.934247,0.7164889,0.6034942,0.0141549,0.016818,0.0209636],
 [36.0,87.9398422,4.9671142,0.6927782,0.5873981,0.0284224,0.0547737,-0.006941],
 [48.0,111.5146893,5.2605373,0.6384575,0.5543793,0.056677,0.0627479,-0.0331871],
 [60.0,131.6290315,5.7854999,0.6080476,0.5524055,0.1114776,0.0005521,-0.040096],
 [72.0,150.6739454,6.1788115,0.5663333,0.5893358,0.1240268,-0.0616965,-0.0251845],
 [80.0,166.4654577,6.2961786,0.5110701,0.6265584,0.1437776,-0.0380689,-0.0468682],
 [87.0,181.8771366,6.7186996,0.4917622,0.6606259,0.1404707,-0.0119627,-0.0748534],
 [93.0,195.1549558,7.1322362,0.4968039,0.6445387,0.1320603,-0.0149409,-0.0494265],
 [99.0,208.5706815,7.4565567,0.5093875,0.6362628,0.0875624,-0.0245916,-0.0669271],
 [112.0,229.8992221,7.8856228,0.4924983,0.6384667,-0.0043612,-0.0740479,-0.0570266],
 [125.0,250.7408316,8.1129322,0.4921311,0.6655344,0.011444,-0.0085595,0.0149731],
 [137.0,272.0124551,8.8470088,0.5032614,0.6851814,-0.0158567,0.017905,-0.0281287],
 [143.0,281.9053045,9.1295653,0.4995065,0.6915206,-0.0152283,0.0138828,-0.0545445],
 [151.0,294.1092217,9.5653026,0.4924203,0.6792155,0.0168103,-0.0241771,-0.0360838],
 [163.0,312.7058884,10.7967104,0.4877202,0.6902686,0.0404567,-0.0788594,-0.0045549],
 [174.0,320.4661041,11.5052505,0.4830465,0.6738688,0.0422989,-0.0623532,-0.1743517],
 [184.0,328.8357296,12.5925491,0.4812336,0.6728841,-0.0036174,-0.0665973,-0.1476221],
 [192.0,334.9688854,13.1468498,0.4893502,0.6792067,0.0032073,-0.0148592,-0.1284578],
 [201.0,343.3397478,13.7784531,0.4890781,0.7090833,0.0020199,0.007004,-0.063339],
 [211.0,350.3872859,14.3260693,0.4961922,0.7136659,0.0077876,0.0383119,-0.0242007],
 [220.0,354.9711839,14.9896264,0.5025265,0.7401228,-3.87e-05,0.077406,-0.019365],
 [226.0,356.8294264,15.4759538,0.5048543,0.7430328,0.010152,0.084071,-0.0296823],
 [231.0,358.1788348,15.8948744,0.5069285,0.746059,0.0171433,0.0641884,-0.0310131],
 [239.0,359.6823945,16.3922529,0.5096093,0.7508788,0.0375094,0.0178897,-0.0289764],
 [240.0,359.9323945,16.4742529,0.5096093,0.7508788,0.0375094,0.0178897,-0.0289764]
]
// Monotone cubic interpolation on the unevenly spaced camera marks.
// Zero velocity at direction changes prevents a reversal between keys.
const slopes=marks.map((p,i)=>p.slice(1).map((v,j)=>{
 const rate=k=>(marks[k+1][j+1]-marks[k][j+1])/(marks[k+1][0]-marks[k][0])
 if(!i)return rate(0)
 if(i===marks.length-1)return rate(i-1)
 const a=rate(i-1),b=rate(i)
 return a*b<=0?0:2*a*b/(a+b)
}))
function track(t){
 const f=Math.min(240,Math.max(0,t*24))
 let i=0
 while(marks[i+1][0]<f)i++
 const a=marks[i],b=marks[i+1],span=b[0]-a[0],u=(f-a[0])/span
 return a.slice(1).map((v,j)=>v+(b[j+1]-v)*u*u*(3-2*u)
   +span*u*(1-u)*((1-u)*slopes[i][j]-u*slopes[i+1][j]))
}
