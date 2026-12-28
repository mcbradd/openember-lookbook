import {createSpace} from './space.js?v=8'
import {grid,inputs,surfaces} from './geometry.js'

const water=`
float swim(){return time*.78;}
float approach(){return sin(time*.31-.7);}
vec3 eye(){
 float d=10.65-amount*3.65-approach()*(.35+amount*.82);
 d+=6.8*smoothstep(.12,.94,abs(sin(orbit.x*.5)))+2.*abs(sin(orbit.y));
 float tilt=clamp(-.042-orbit.y+.045*pointer.y,-1.3,1.3);
 return vec3(0.,sin(tilt),cos(tilt))*d;
}
float bearing(){return -.935+orbit.x+.12*pointer.x-.105*sin(time*.31);}
vec3 rotateWorld(vec3 p){p.xz=turn(bearing())*p.xz;return p;}
vec3 undo(vec3 p){p.xz=turn(-bearing())*p.xz;return p;}
vec3 camera(){return undo(eye());}
vec3 view(vec3 p){
 vec3 z=normalize(eye());
 return mat3(vec3(1,0,0),vec3(0,z.z,z.y),vec3(0,-z.y,z.z))*rotateWorld(p);
}
float focal(){return mix(1.58,1.22,tall());}
vec4 project(vec3 p){
 vec3 v=view(p);
 float d=length(eye())-v.z;
 return vec4((anchor()*2.-1.)*d+2.*focal()*v.xy/frame(),d*1.002-.24,d);
}
vec3 sun(){return normalize(vec3((steering-.52)*2.4+.27*pointer.x,1.,-.34));}
vec3 diver(){return vec3(-2.31+.37*sin(time*.3),-1.65+.112*sin(time*.87),-1.16+.22*cos(time*.6));}
vec3 lamp(){return diver()+vec3(.205,.143,.033);}
vec3 beam(){return normalize(vec3(.88,.57+.26*cos(.74*time)-pointer.y*.36,.34+pointer.x*.4));}
float caustic(vec3 p){
 vec2 a=p.xz-sun().xz*p.y/sun().y;
 vec3 q=vec3(a*2.45,time*.235);
 q.xy+=.89*vec2(n(q*2.8),n(q*2.8+22.));
 vec2 ridges=vec2(n(q),n(q*1.85+11.8))-.5;
 return exp(-sq(ridges.x*27.))+.48*exp(-sq(ridges.y*28.));
}
vec3 sea(vec3 ro,vec3 ray){
 float k=max(ray.y,.014);
 vec3 hit=ro+ray*max(.01,3.9-ro.y)/k;
 float waves=cloud(vec3(hit.xz*1.58,time*.41));
 float glow=pow(sat(dot(ray,sun())),7.);
 float fleck=smoothstep(.51,.81,waves);
 vec3 c=vec3(.0007,.0047,.011)+vec3(.005,.067,.088)*k;
 c+=smoothstep(.22,.59,k)*(.2+3.*glow)*mix(vec3(.013,.12,.18),vec3(.48,.88,.99),fleck);
 return c+vec3(.34,.66,.82)*glow*.44;
}
float cone(vec3 p){
 vec3 q=p-lamp();
 float d=dot(q,beam());
 float w=.039+.129*max(0.,d);
 return smoothstep(-.02,.04,d)*exp(-dot(q-beam()*d,q-beam()*d)/(w*w)-abs(d)*.89);
}
`
const ocean=water+`
out vec4 pixel;
void main(){
 vec3 ro=camera(),z=normalize(eye());
 vec2 q=(gl_FragCoord.xy/resolution-anchor())*frame()/focal();
 vec3 ray=undo(normalize(vec3(q.x,q.y*z.z-z.y,-q.y*z.y-z.z)));
 vec3 c=sea(ro,ray);
 // Integrate surface transmission in a slanted column of water.
 vec3 l=sun();
 float shaft=0.;
 vec3 aim=normalize(vec3(.2,1.,-.46));
 vec3 plane=ray-aim*ray.y;
 float bands=n(vec3(normalize(plane).xz*61.,time*.13));
 bands+=.44*n(vec3(normalize(plane).xz*213.,time*.31));
 float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 for(int i=0;i<13;i++){
   float d=2.+(float(i)+dither)*.91;
   vec3 p=ro+ray*d;
   vec2 hit=p.xz+l.xz*(3.9-p.y)/l.y;
   vec3 sampleAt=vec3(hit*.72,time*.16);
   float mask=n(sampleAt)+.22*n(sampleAt*4.);
   shaft+=smoothstep(.55,.95,mask)*exp(-.12*dot(hit-vec2(.1,-2.),hit-vec2(.1,-2.)))*exp(min(0.,p.y-2.)*.32);
 }
 c+=vec3(.022,.19,.29)*shaft*.27*mix(.75,sq(bands+.28),.58)*(.33+.8*smoothstep(-.16,.24,ray.y));
 c+=vec3(.003,.016,.024)*exp(-sq(length(q)*2.8));
 if(ray.y<-.08){
   vec3 bed=ro-ray*(ro.y+7.)/ray.y;
   c+=vec3(.016,.069,.084)*exp(-.022*dot(bed.xz,bed.xz))*cloud(bed*1.9)*(.28+caustic(bed));
 }
 if(before()||pass==4)c=vec3(.018,.03,.045);
 if(pass==2)c=vec3(.0004);
 pixel=vec4(film(c),1.);
}`
const animal=water+grid+`
vec3 place(vec3 p){
 if(kind>=5)return p;
 float w=swim()-.45*p.x;
 p.z+=.063*sq(max(0.,p.x*.45))*sin(w);
 p.y+=.23+.122*sin(swim())+.09*sin(w)+.09*p.x*sin(time*.47);
 p.x+=-.69*approach();
 p.x-=.39;
 return p;
}
float section(float a){return sqrt(max(0.,1.-a*a))*(1.-.61*a);}
vec3 surface(vec2 st){
 float u=st.x,v=st.y,a=v*TAU;
 float signZ=id==0.?1.:-1.;
 if(kind==0){
   float f=-cos(u*TAU*.5);
   float x=1.61+3.76*f-.41*sq(min(0.,f));
   float r=section(f);
   float pleat=pow(.5+.5*cos(39.*a-2.*cos(a)*x),3.)*smoothstep(.0,.5,-sin(a));
   float y=r*(.97-.038*pleat)*sin(a)+.074*x;
   float z=r*1.49*cos(a);
   // Recess at the junction of the pleated throat and upper jaw.
   float lip=y+.21-.14*x;
   float notch=exp(-sq(24.*lip))*(1.-smoothstep(-.8,1.4,x));
   return vec3(x+.06*notch,y,z*(1.-.042*notch));
 }
 if(kind==1){
   float b=v*TAU;
   float flex=sin(swim()*1.23-u*2.9+.52*cos(b));
   float chord=pow(1.-u,.76);
   float arc=sin(u*3.14159);
   float x=.95+1.63*cos(b)*chord+-.24*u+.38*u*u;
   float z=.71+u*6.12;
   float y=.26+.25*arc-.22*chord*sq(cos(b))+.21*chord*sin(b)+u*(1.04+1.91*flex);
   return vec3(x,y,z*signZ);
 }
 if(kind==2){
   float b=id*2.39996;
   float span=hash(id+112.);
   float root=2.25+span;
   float w=u*9.-swim()*1.59+b;
   float r=(.149-.0068*id)*pow(1.-u,.81);
   float z=cos(b)*(.58+u*(3.+span))+(sin(w)+.45*sin(w*2.))*u;
   float y=.23+sin(b)*(.36+2.71*u)+u*(.67*cos(w*.85)-.56);
   return vec3(root+u*(5.4+span*4.6),y+r*sin(a),z+r*cos(a));
 }
 if(kind==3||kind==4){
   vec3 center=vec3(-1.165,.191,signZ*1.394);
   float blink=max(smoothstep(.935,.999,sin(.88*time-1.61)),exp(-sq((strike.z-.4)*9.)));
   vec3 local;
   if(kind==3)local=sphere(st)*vec3(.334,.234,.244);
   else{
     float radius=.83+u*1.24;
     float inner=1.-smoothstep(0.,.48,u);
     local=vec3(.379*cos(a)*radius,.155*sin(a)*radius*(1.-blink*inner),0.);
     float depth=.244*sqrt(max(0.,1.-sq(local.x/.334)-sq(local.y/.234)));
     local.z=max(depth+.014-.26*smoothstep(.0,.2,sq(local.x/.334)+sq(local.y/.234)-1.),.149-.44*u*u+.036*sin(u*6.)+.08*blink*inner);
     local.z-=.39*smoothstep(.66,1.,u);
   }
   local.xy=turn(.23)*local.xy;
   local.xz=turn(.58)*local.xz;
   local.z*=signZ;
   return center+local;
 }
 if(kind==5){
   // Suit, tank, two articulated legs, fins, arms and regulator mask.
   vec3 ell=sphere(st);
   vec3 p=diver();
   if(id==0.)return p+segment(vec3(-.087,-.052,0),vec3(.098,.089,0),ell*vec3(.056,.057,1.));
   if(id==1.)return p+vec3(.104,.100,0)+.049*ell;
   if(id==2.)return p+segment(vec3(-.089,.011,0),vec3(.024,.119,0),ell*vec3(.034,.039,1.1));
   if(id==3.)return p+vec3(.136,.115,0)+ell*vec3(.025,.022,.046);
   float s=mod(id,2.)*2.-1.;
   float kick=s*.062*sin(time*2.8);
   vec3 hip=vec3(-.046,-.033,s*.023);
   vec3 knee=vec3(-.151,-.082+kick,s*.046);
   vec3 toe=vec3(-.231,-.136+kick*1.5,s*.074);
   if(id<6.)return p+segment(hip,knee,ell*vec3(.032,.028,1.38));
   if(id<8.)return p+segment(knee,toe,ell*vec3(.022,.021,1.32));
   if(id<10.)return p+segment(toe,toe+vec3(-.099,-.041-kick*.6,0),ell*vec3(.013,.04,1.19));
   vec3 elbow=vec3(.108,.005,s*.088);
   if(id<12.)return p+segment(vec3(.04,.051,.044*s),elbow,ell*vec3(.021,.021,1.3));
   return segment(p+elbow,lamp(),ell*vec3(.016,.018,1.1));
 }
 if(kind==6){
   float t=fract(hash(id)+.52*time);
   vec3 b=vec3(.08+.052*sin(17.*t+id),.124+t*.53,.077*sin(4.*t+id));
   return diver()+b+sphere(st)*(.002+.009*hash(id+52.))*(1.-t);
 }
 // Jellyfish, with the propulsion stroke integrated into their ascent.
 float j=kind==7?id:floor(id/6.);
 float h=hash(j+104.);
 float t=time*(.38+.19*h)+h*41.;
 float stroke=fract(t);
 float jet=smoothstep(.02,.29,stroke);
 float close=jet*(1.-smoothstep(.29,.92,stroke));
 float y=mod(hash(j+309.)*9.+.38*(floor(t)+jet)+.097*t,9.)-5.;
 float z=-7.+hash(j+219.)*12.;
 vec3 p=vec3((hash(j+960.)-.5)*17.+.39*sin(t*.8),y,z);
 float sc=.048+.113*sq(hash(j+293.));
 float radius=1.-.39*close;
 vec3 offset;
 if(kind==7){
   float b=u*1.74;
   offset=vec3(cos(a)*sin(b)*radius,cos(b)*(.72+.38*close)+.06*u*sin(a*12.),sin(a)*sin(b)*radius);
 }else{
   float b=mod(id,6.)*TAU/6.;
   float d=.65*radius+.18*sin(7.*u-t*4.+b);
   offset=vec3(cos(b)*d+.04*cos(a),-u*(1.3+hash(id))-.02,sin(b)*d+.04*sin(a)+.17*sin(t*3.+u*6.));
 }
 offset.xy=turn(.32*sin(t))*offset.xy;
 return p+sc*offset;
}`
const skin=water+inputs+`
out vec4 pixel;
void main(){
 vec3 V=normalize(camera()-pos),N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 vec3 L=sun();
 float fresnel=pow(1.-sat(dot(V,N)),2.2);
 float light=sat(dot(N,L));
 float depth=length(camera()-pos);
 float trans=exp(-max(0.,depth-5.)*.117);
 float caust=caustic(pos);
 vec3 c;
 if(part==3){
   vec3 lens=vec3(raw.xy,abs(raw.z))-vec3(-1.165,.191,1.394);
   lens.xz=turn(-.58)*lens.xz;
   vec2 q=turn(-.23)*lens.xy*vec2(3.08,4.38)+vec2(.145,.067);
   float r=length(q);
   float a=atan(q.y,q.x);
   float iris=smoothstep(.32,.48,r)*(1.-smoothstep(.72,.96,r));
   float ribs=n(vec3(cos(a)*39.,sin(a)*39.,r*4.));
   vec3 reflected=reflect(-V,N);
   c=vec3(.001,.006,.019)+vec3(.01,.19,.33)*iris*sq(ribs+.16);
   c+=sea(pos,reflected)*(1.69+.65*fresnel);
   c+=vec3(.8,.96,1.)*pow(sat(dot(reflected,L)),122.)*2.;
   c+=vec3(.15,.7,.96)*exp(-sq(30.*(r-.36)))*.092+vec3(.86,.94,1.)*.82*exp(-dot((q+vec2(.26,-.18))*vec2(5.,29.),(q+vec2(.26,-.18))*vec2(5.,29.)));
 }else if(part<5){
   float grain=n(raw*296.);
   float mottling=cloud(raw*4.6);
   vec3 ridges=raw*vec3(4.,14.,12.);
   float pattern=cloud(ridges+.8*mottling);
   float fine=cloud(ridges*3.1+pattern);
   float vein=exp(-sq((pattern-.5)*43.))*smoothstep(.37,.8,fine);
   float ventral=part==0?1.-smoothstep(-.37,.16,raw.y-.12*raw.x):.04;
   vec3 base=mix(vec3(.006,.036,.071),vec3(.069,.295,.338),smoothstep(.27,.77,mottling));
   base=mix(base,vec3(.17,.36,.37),ventral*.83);
   float throat=part==0?raw.y+.21-.14*raw.x:3.;
   float lip=exp(-sq(32.*throat))*(1.-smoothstep(-.8,1.4,raw.x));
   if(part==4)base*=.49+.24*cos(uv.x*45.)+.33*uv.x;
   if(part==1)base*=.74+.23*cos(61.*uv.y+5.*uv.x);
   float speckle=smoothstep(.76,.95,n(raw*43.))*smoothstep(.37,.73,mottling);
   float lateral=exp(-sq((raw.y-.04*raw.x-.09)*7.));
   if(part==2)lateral=.54+.46*sin(uv.y*18.);
   float pulse=.56+.44*cos(raw.x*3.4-2.7*time);
   vec3 glow=vec3(.021,.85,1.17)*(.05*vein+.82*speckle+.37*lateral*(vein+speckle*7.+.087))*pulse;
   float spec=pow(sat(dot(N,normalize(L+V))),23.);
   float backlight=.43*pow(sat(dot(V,-L)),3.);
   float bounce=cone(pos)*1.64;
   c=base*(.06+1.15*light+.072*grain+.33*vein+.19*pattern+backlight);
   c+=vec3(.47,.91,.99)*fresnel*(.12+.78*light+.18*mottling)+vec3(.71,.85,1.)*.46*spec;
   vec3 fx=glow+vec3(.71,1.,1.)*caust*(.044+light*1.34)+vec3(.46,.86,1.)*bounce;
   c=(c+fx*(.29+energy*1.37))*(.43+fine)*(.58+.67*mottling)*(1.-.96*lip);
   if(pass==2)c=fx;
 }else if(part==5){
   c=vec3(.003,.006,.009)+vec3(.13,.46,.55)*(fresnel*.39+light*.21+caust*.32);
   if(id==3.)c+=vec3(.41,.76,.94)*light;
   if(id==2.)c+=vec3(.29,.192,.027)*(.21+light);
 }else if(part==6)c=vec3(.48,.87,.92)*fresnel;
 else{
   float rim=pow(uv.x,6.);
   float stripe=pow(.5+.5*cos(uv.y*TAU*12.),8.);
   vec3 hue=mix(vec3(.01,.66,1.),vec3(.47,.18,.96),hash(floor(id/(part==7?1.:6.))+23.));
   float k=part==7?.025+.316*fresnel+.12*stripe+.41*rim:.079*(1.-uv.x);
   c=hue*k*(.45+energy);
 }
 c=mix(vec3(.001,.023,.045),c,trans);
 vec2 shift=(gl_FragCoord.xy/resolution-strike.xy)*frame();
 float wake=exp(-sq((length(shift)-strike.z*.57)*12.))*exp(-strike.z*1.38);
 c+=vec3(.012,.69,.97)*wake*(.37+fresnel+.43*caust);
 if(before())c=vec3(.58,.63,.66)*(.09+light*.71+.31*fresnel);
 if(pass==4)c=wire(light);
 if(part>=7&&pass!=4&&!before()){
   pixel=vec4(c*trans*1.54,0.);
   return;
 }
 pixel=vec4(film(c),1.);
}`
// Integrate a short cone up to the depth of the visible surface.
const lampVertex=water+`
out vec2 profile;
flat out float alpha;
void main(){
 vec3 q=normalize(camera()-lamp());
 vec3 b=normalize(cross(q,vec3(0,1,0))),a=cross(q,b);
 int i=gl_VertexID%6;
 float z=(float(gl_VertexID/6)+.5)/48.*2.68;
 vec2 xy=vec2(i==1||i>3,i==2||i==3||i==5)*2.-1.;
 profile=xy;
 alpha=.014*exp(-1.78*z)/(.013+.076*z);
 gl_Position=project(lamp()+beam()*z+(a*xy.x+b*xy.y)*(.072+.32*z));
}`
const lampVolume=water+`
in vec2 profile;
flat in float alpha;
out vec4 pixel;
void main(){
 if(before())discard;
 pixel=vec4(vec3(.79,.93,1.)*min(.5,alpha)*exp(-dot(profile,profile)*5.),0.);
}`
export function createUndertow(gl,field){
 return createSpace(gl,field,[
  {fragment:ocean},
  {vertex:animal,fragment:skin,draw(gl,small,pass,u){
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    surfaces(gl,u,[[0,small?84:124,small?104:154],[1,52,42,2],[2,68,9,13],[3,27,42,2],[4,18,52,2],[5,9,12,14],[6,5,6,24]])
    if(pass!==4){
      gl.depthMask(false)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    }
    const count=small?52:82
    surfaces(gl,u,[[7,8,20,count],[8,8,4,count*6]])
  }},
  {vertex:lampVertex,fragment:lampVolume,draw(gl,small,pass){
    if(pass!==1&&pass!==4)gl.drawArrays(gl.TRIANGLES,0,6*48)
  }}
 ])
}
