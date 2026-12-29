import {createStudy} from './space.js?v=12'
import {grid,inputs,createSurfaces} from './geometry.js?v=2'

const water=`
float swim(){return time*.78;}
float approach(){return sin(time*.31-.7);}
// A pulse moves from the head into the wing membranes and streamers.
// The wave coordinate is attached to the animal even during a paused orbit.
float wave(vec3 p){
 float d=length((vec3(p.xy,abs(p.z))-vec3(-1.165,.191,1.394))*vec3(1.,.85,1.22));
 return exp(-sq((d-4.4*strike.z)*1.82)-.58*strike.z);
}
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
vec3 swimmer(float t){return vec3(-2.31+.37*sin(t*.3),-1.65+.112*sin(t*.87),-1.16+.22*cos(t*.6));}
vec3 diver(){return swimmer(time);}
vec3 lamp(){return diver()+vec3(.205,.143,.033);}
vec3 beam(){return normalize(vec3(.88,.57+.26*cos(.74*time)-pointer.y*.36,.34+pointer.x*.4));}
vec3 jelly(float j,float t){
 float jet=smoothstep(.02,.29,fract(t));
 float y=mod(hash(j+309.)*9.+.38*(floor(t)+jet)+.097*t,9.)-5.;
 float z=-7.+hash(j+219.)*12.;
 return vec3((hash(j+960.)-.5)*17.+.39*sin(t*.8),y,z);
}
float bellClock(float j){float h=hash(j+104.);return time*(.38+.19*h)+h*41.;}
float bellSize(float j){return .052+.138*sq(hash(j+293.));}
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
 vec3 c=vec3(.00025,.0029,.0105)+vec3(.002,.049,.11)*k;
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
 if(before()||pass==4){pixel=vec4(film(vec3(.018,.03,.045)),1.);return;}
 if(pass==2){pixel=vec4(film(vec3(.0004)),1.);return;}
 vec3 ro=camera(),z=normalize(eye());
 vec2 q=(gl_FragCoord.xy/resolution-anchor())*frame()/focal();
 vec3 ray=undo(normalize(vec3(q.x,q.y*z.z-z.y,-q.y*z.y-z.z)));
 vec3 c=sea(ro,ray);
 // Integrate surface transmission in a slanted column of water.
 vec3 l=sun();
 float shaft=0.;
 vec3 plane=ray-l*ray.y/l.y;
 vec2 bandDir=plane.xz/max(length(plane),.001);
 float bands=n(vec3(bandDir*61.,time*.13));
 bands+=.44*n(vec3(bandDir*213.,time*.31));
 float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
 for(int i=0;i<13;i++){
   float d=2.+(float(i)+dither)*.91;
   vec3 p=ro+ray*d;
   vec2 hit=p.xz+l.xz*(3.9-p.y)/l.y;
   vec3 sampleAt=vec3(hit*.72,time*.16);
   float mask=n(sampleAt)+.22*n(sampleAt*4.);
   shaft+=smoothstep(.55,.95,mask)*exp(-.12*dot(hit-vec2(.1,-2.),hit-vec2(.1,-2.)))*exp(min(0.,p.y-2.)*.32);
 }
 c+=vec3(.015,.24,.29)*shaft*.285*mix(.75,sq(bands+.28),.58)*(.33+.8*smoothstep(-.16,.24,ray.y));
 c+=vec3(.005,.029,.066)*exp(-sq(length(q)*2.8));
 c+=vec3(.007,.022,.061)*exp(-sq((ray.y+.24)*6.)-sq((q.x+.21)*2.9));
 if(ray.y<-.08){
   vec3 bed=ro-ray*(ro.y+7.)/ray.y;
   c+=vec3(.016,.069,.084)*exp(-.022*dot(bed.xz,bed.xz))*cloud(bed*1.9)*(.28+caustic(bed));
 }
 pixel=vec4(film(c),1.);
}`
const animal=water+grid+`
vec3 place(vec3 p){
 if(kind>=5)return p;
 float w=swim()-.45*p.x;
 p.z+=.012*sq(max(0.,p.x))/(1.+.008*sq(p.x))*sin(w);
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
   float y=r*(.97-.029*pleat)*sin(a)+.074*x;
   y+=.185*exp(-sq((x+.4)*.91))*sq(max(0.,sin(a)));
   float z=r*1.49*cos(a);
   // Recess at the junction of the pleated throat and upper jaw.
   float lip=y+.21-.14*x;
   float notch=exp(-sq(18.*lip))*(1.-smoothstep(-.8,1.4,x));
   return vec3(x+.054*notch,y,z*(1.-.033*notch));
 }
 if(kind==1){
   float b=v*TAU;
   // Delay the trailing edge independently. Fade chordwise displacement
   // to zero so the upper and lower faces close at a single wingtip.
   float chord=pow(1.-u,.76);
   float flex=sin(swim()*1.23-u*2.9-.69*chord*cos(b));
   float arc=sin(u*3.14159);
   float fringe=.065*arc*pow(.5+.5*cos(b),3.)*sin(u*56.+time*1.7);
   float x=.98+1.58*cos(b)*chord-.67*arc+1.17*u*u+fringe;
   float z=.71+u*5.65;
   float y=.26+.33*arc-.2*chord*sq(cos(b))+.215*chord*sin(b)+u*(.89+1.79*flex);
   y+=.33*wave(vec3(x,y,z))*u;
   return vec3(x,y,z*signZ);
 }
 if(kind==2){
   float b=id*2.39996;
   float span=hash(id+112.);
   float root=2.25+span;
   float w=u*7.8-swim()*1.59+b;
   float r=(.149-.0068*id)*pow(1.-u,.81);
   float z=cos(b)*(.58+u*(2.7+span))+(sin(w)+.23*sin(w*2.))*u;
   float y=.23+sin(b)*(.36+2.51*u)+u*(.63*cos(w*.85)-.56);
   float x=root+u*(5.4+span*4.6);
   y+=.29*wave(vec3(x,y,z))*sin(b);
   return vec3(x,y+r*sin(a),z+r*cos(a));
 }
 if(kind==3||kind==4){
   vec3 center=vec3(-1.165,.191,signZ*1.394);
   float blink=max(smoothstep(.935,.999,sin(.88*time-1.61)),exp(-sq((strike.z-.4)*9.)));
   vec3 local;
   if(kind==3)local=sphere(st)*vec3(.324,.243,.244);
   else{
     float radius=.81+u*1.24;
     float inner=1.-smoothstep(0.,.48,u);
     local=vec3(.355*cos(a)*radius,.188*sin(a)*radius*(1.-blink*inner),0.);
     float q=sq(local.x/.324)+sq(local.y/.243);
     float depth=.244*sqrt(max(0.,1.-q));
     local.z=max(depth+.013-.26*smoothstep(.0,.2,q-1.),.129-.41*u*u+.035*sin(u*6.)+.08*blink*inner);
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
   float kick=s*.052*sin(time*2.8);
   vec3 hip=vec3(-.046,-.033,s*.023);
   vec3 knee=hip+vec3(turn(kick*6.5)*vec2(-.099,-.062),s*.022);
   vec3 toe=knee+vec3(turn(.42*s*sin(time*2.8-.62))*vec2(-.094,-.043),s*.026);
   if(id<6.)return p+segment(hip,knee,ell*vec3(.032,.028,1.38));
   if(id<8.)return p+segment(knee,toe,ell*vec3(.022,.021,1.32));
   if(id<10.)return p+segment(toe,toe+vec3(turn(.52*s*sin(time*2.8-1.15))*vec2(-.108,-.041),0),ell*vec3(.013,.04,1.19));
   vec3 elbow=vec3(.108,.005,s*.088);
   if(id<12.)return p+segment(vec3(.04,.051,.044*s),elbow,ell*vec3(.021,.021,1.3));
   return segment(p+elbow,lamp(),ell*vec3(.016,.018,1.1));
 }
 if(kind==6){
   float t=fract(hash(id)+.47*time);
   vec3 b=vec3(.14+t*(.091*sin(12.*t+id)-.075),.098+t*.76,t*.125*sin(4.*t+id));
   float radius=(.004+.009*hash(id+52.))*(1.-t*t);
   return swimmer(time-t/.47)+b+sphere(st)*radius;
 }
 // Jellyfish, with the propulsion stroke integrated into their ascent.
 float j=kind==7?id:floor(id/6.);
 float t=bellClock(j);
 float stroke=fract(t);
 float jet=smoothstep(.02,.29,stroke);
 float close=jet*(1.-smoothstep(.29,.92,stroke));
 vec3 p=jelly(j,t);
 float sc=bellSize(j);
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
// Photophores are embedded in the skin. The spatial pulse travels at the
// same speed on both flanks, out along the membranes and down the tails.
vec3 photophores(float swell){
 float path=raw.x+1.15;
 float dist=raw.y-.048*raw.x+.085-.095*sin(path*1.85)-.088*cos(path*3.1);
 float width=.033;
 float count=5.4;
 float mask=1.;
 if(part==0){
   path+=.34*abs(raw.z);
   mask=smoothstep(-2.47,-1.28,raw.x)*(1.-smoothstep(3.8,5.2,raw.x));
 }else if(part==1){
   path=2.1+uv.x*5.65;
   dist=(cos(uv.y*TAU)+.81-.095*sin(uv.x*21.))*.76;
   width=.049;
   mask=smoothstep(.02,.32,uv.x)*(1.-smoothstep(.86,1.,uv.x));
 }else if(part==2){
   path+=id*.1;
   dist=.017*sin(uv.y*TAU*2.+uv.x*12.);
   count=2.81;
   width=.031;
   mask=.31*(1.-uv.x);
 }else return vec3(0.);
 float line=path*count;
 float mark=floor(line);
 float radius=width*(.62+.61*hash(mark+241.));
 float pulse=.5+.5*cos(2.9*path-2.5*time);
 float brightness=.24+.76*sq(pulse)+swell*2.2;
 float point=sq((fract(line)-.5)/(count*radius))+sq(dist/radius);
 float dots=(exp(-point)+.17*exp(-point*.126))*(1.-smoothstep(.29,.5,abs(fract(line)-.5)));
 float filament=exp(-sq(dist/(width*2.15)))*.068;
 float echoes=exp(-sq((dist-.101-.024*cos(line*3.))/width)-sq((fract(line*1.73)-.5)*6.));
 echoes*=.37+.63*sin(path*6.1)*sin(path*6.1);
 vec3 tint=mix(vec3(.018,.83,1.),vec3(.047,.21,1.),smoothstep(1.,8.,path));
 return mask*brightness*(tint*(1.31*dots+filament)+vec3(.57,.94,1.)*exp(-point*2.)+vec3(.021,.33,.56)*echoes);
}
void main(){
 vec3 V=normalize(camera()-pos),N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 vec3 L=sun();
 float fresnel=pow(1.-sat(dot(V,N)),2.2);
 float light=sat(dot(N,L));
 float depth=length(camera()-pos);
 float trans=exp(-max(0.,depth-5.)*.145);
 float caust=caustic(pos);
 float swell=part<5?wave(raw):0.;
 vec3 c;
 if(part==3){
   vec3 lens=vec3(raw.xy,abs(raw.z))-vec3(-1.165,.191,1.394);
   lens.xz=turn(-.58)*lens.xz;
   vec2 q=turn(-.23)*lens.xy*vec2(3.59,4.32)+vec2(.105,.038);
   q+=vec2(.036*sin(.54*time),.028*cos(.73*time));
   float r=length(q);
   float a=atan(q.y,q.x);
   float pupil=.375-.142*swell;
   float iris=smoothstep(pupil,pupil+.043,r)*(1.-smoothstep(.64,.84,r));
   float ribs=n(vec3(cos(a)*23.,sin(a)*23.,r*3.));
   vec3 reflected=reflect(-V,N);
   vec3 pigment=mix(vec3(1.,.46,.061),vec3(.004,.61,.72),smoothstep(.39,.59,r-.071*ribs));
   c=vec3(.0006,.0012,.005)+pigment*iris*sq(ribs+.078)*(.76-.39*q.y);
   c+=sea(pos,reflected)*(.74+1.8*fresnel);
   c+=vec3(.8,.96,1.)*pow(sat(dot(reflected,L)),82.)*2.;
   // Two bright openings in the overhead water move across the cornea
   // with the reflected view. Keep the pupil free of painted glints.
   vec3 opening=normalize(vec3(-.37,.47,.79)+.15*L);
   c+=vec3(.83,.97,1.)*2.71*pow(sat(dot(reflected,opening)),217.);
   c+=vec3(.51,.81,1.)*pow(sat(dot(reflected,normalize(opening+vec3(.29,.04,.08)))),438.);
   c+=vec3(1.,.65,.16)*exp(-sq(44.*(r-pupil-.021)))*.33;
 }else if(part<5){
   float grain=n(raw*296.);
   float mottling=cloud(raw*4.6);
   vec3 ridges=raw*vec3(4.,14.,12.);
   float pattern=cloud(ridges+.8*mottling);
   float fine=cloud(ridges*3.1+pattern);
   float vein=exp(-sq((pattern-.5)*43.))*smoothstep(.37,.8,fine);
   float ventral=part==0?1.-smoothstep(-.37,.16,raw.y-.12*raw.x):.04;
   vec3 base=mix(vec3(.003,.012,.044),vec3(.027,.126,.202),smoothstep(.27,.77,mottling));
   base=mix(base,vec3(.106,.247,.291),ventral*.78);
   float throat=part==0?raw.y+.21-.14*raw.x:3.;
   float lip=exp(-sq(32.*throat))*(1.-smoothstep(-.8,1.4,raw.x));
   if(part==4)base*=.32+.18*cos(uv.x*42.)+.64*uv.x;
   if(part==1){
     float fibers=pow(.5+.5*cos(uv.x*94.+cos(uv.y*TAU)*4.),4.);
     base=mix(base,vec3(.116,.048,.264),smoothstep(.33,.95,uv.x)*(.24+.57*fibers));
     base*=.78+.33*fibers;
   }
   float speckle=smoothstep(.76,.95,n(raw*48.))*smoothstep(.37,.73,mottling);
   float pulse=.49+.51*cos(raw.x*3.4-2.7*time);
   vec3 glow=vec3(.021,.85,1.17)*(.025*vein+.54*speckle)*(pulse+2.3*swell);
   vec3 organs=photophores(swell);
   float spec=pow(sat(dot(N,normalize(L+V))),23.);
   float backlight=.43*pow(sat(dot(V,-L)),3.);
   float bounce=cone(pos)*3.16;
   c=base*(.081+1.31*light+.072*grain+.29*vein+.22*pattern+backlight);
   c+=vec3(.27,.83,1.)*fresnel*(.081+.56*light+.16*mottling)+vec3(.4,.73,1.)*.32*spec;
   vec3 fx=glow+vec3(.39,.96,1.)*caust*(.016+light*.85)+vec3(1.,.79,.48)*bounce;
   c=(c+fx*(.29+energy*1.37))*(.48+fine)*(.56+.71*mottling)*(1.-.98*lip);
   c+=organs*(.19+energy*1.37);
   if(pass==2)c=fx+organs;
 }else if(part==5){
   c=vec3(.003,.006,.009)+vec3(.13,.46,.55)*(fresnel*.39+light*.21+caust*.32);
   if(id==3.)c+=vec3(.41,.76,.94)*light;
   if(id==2.)c+=vec3(.82,.326,.028)*(.29+light);
 }else if(part==6)c=vec3(.48,.87,.92)*fresnel;
 else{
   float rim=pow(uv.x,6.);
   float stripe=pow(.5+.5*cos(uv.y*TAU*12.),8.);
   vec3 hue=mix(vec3(.01,.76,1.),vec3(.51,.16,.96),hash(floor(id/(part==7?1.:6.))+23.));
   float k=part==7?.035+.398*fresnel+.13*stripe+.48*rim:.19*(1.-uv.x);
   c=hue*k*(.45+energy);
 }
 c=mix(vec3(.001,.023,.045),c,trans);
 c+=vec3(.012,.69,.97)*swell*(.26+fresnel+.43*caust)*trans;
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
 pixel=vec4(vec3(1.,.89,.67)*min(.5,alpha)*exp(-dot(profile,profile)*5.),0.);
}`
// Depth-tested, seeded plankton. The smaller pulse of motes below each
// bell originates at its previous contraction and trails its moving rim.
const plankton=water+`
uniform float jetParticles;
out vec3 color;
void main(){
 float i=float(gl_VertexID);
 vec3 seed=vec3(hash(i),hash(i+102.),hash(i+713.));
 vec3 p;
 float size,opacity;
 if(i<jetParticles){
   float j=floor(i/10.);
   float t=bellClock(j);
   float age=fract(t-.025-.19*seed.x);
   float a=seed.y*TAU;
   float spread=.4+age*1.28;
   p=jelly(j,t-age)+bellSize(j)*vec3(spread*cos(a),-.23-age*(1.07+seed.z),spread*sin(a));
   opacity=sin(age*3.14159)*(.24+.8*seed.z);
   size=1.+2.8*seed.y;
   color=vec3(.13,.72,.99);
 }else{
   float age=fract(seed.y+time*(.004+.009*seed.x));
   p=vec3((seed.x-.5)*19.,3.9-age*10.,(seed.z-.5)*17.);
   p.xz+=vec2(sin(i+.21*time+age*13.),cos(.27*time+.84*i))*vec2(.41,.23);
   float local=caustic(p)*.41;
   float hit=cone(p);
   size=1.4+4.2*sq(hash(i+72.));
   opacity=sin(age*3.14159)*(.33+local+hit*4.6)*(.32+.68*hash(i+57.));
   color=mix(vec3(.43,.82,1.),vec3(1.,.86,.52),sat(hit*6.));
 }
 float d=length(p-camera());
 float blur=1.-smoothstep(1.1,5.,d);
 gl_Position=project(p);
 gl_PointSize=clamp((size+blur*15.)*resolution.y/800.,1.3,31.);
 color*=opacity*(.44+energy)*smoothstep(.2,1.4,d)*exp(-max(0.,d-6.)*.135)*(1.-blur*.75);
}`
const shimmer=`
in vec3 color;
out vec4 pixel;
void main(){
 if(before())discard;
 vec2 p=gl_PointCoord*2.-1.;
 pixel=vec4(color*exp(-dot(p,p)*4.9),0.);
}`
export function createUndertow(gl,field){
 const surfaces=createSurfaces(gl)
 const jellyCount=small=>small?52:82
 return createStudy(gl,field,[
  {fragment:ocean},
  {vertex:animal,fragment:skin,draw(gl,small,pass,u){
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    surfaces(u,pass,[[0,small?92:124,small?156:234],[1,64,42,2],[2,68,9,13],[3,34,48,2],[4,24,56,2],[5,9,12,14],[6,5,6,24]])
    if(pass!==4){
      gl.depthMask(false)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    }
    const count=jellyCount(small)
    surfaces(u,pass,[[7,8,20,count],[8,8,4,count*6]])
  }},
  {vertex:lampVertex,fragment:lampVolume,draw(gl,small,pass){
    if(pass!==1&&pass!==4)gl.drawArrays(gl.TRIANGLES,0,6*48)
  }},
  {vertex:plankton,fragment:shimmer,draw(gl,small,pass,u){
    if(pass===1||pass===4)return
    gl.uniform1f(u.jetParticles,jellyCount(small)*10)
    gl.drawArrays(gl.POINTS,0,small?2200:4300)
  }}
 ])
}
