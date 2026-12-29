import {createStudy} from './space.js?v=12'
import {grid,inputs,createSurfaces} from './geometry.js?v=2'

const world=`
vec2 center(){return mix(vec2(.709,.463),vec2(.544,.626),tall());}
float lens(){return mix(1.398,1.56,tall());}
vec3 target(){return vec3(0.,1.62,0.);}
vec3 camera(){
 float a=orbit.x+.085*pointer.x+.061*sin(.23*time);
 float b=clamp(-.052-orbit.y+.028*pointer.y,-.162,1.38);
 vec3 p=target()+8.84*vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
 if(mirrored==1)p.y*=-1.;
 return p;
}
mat3 basis(){
 vec3 p=camera();
 if(mirrored==1)p.y*=-1.;
 vec3 z=normalize(p-target()),x=normalize(cross(vec3(0,1,0),z));
 return mat3(x,cross(z,x),z);
}
vec4 project(vec3 p){
 vec3 v=p-camera();
 if(mirrored==1)v.y*=-1.;
 v=v*basis();
 float d=-v.z;
 return vec4((center()*2.-1.)*d+2.*lens()*v.xy/frame(),d*1.001-.11,d);
}
float wind(){return (.32+steering*1.1)*(.83+.24*sin(time*1.16)+.13*cos(time*2.64));}
float pulse(){return exp(-strike.z*2.6);}
float flash(){
 float k=mod(time+2.,11.8);
 return .64*exp(-sq((k-.39)*12.))+.36*exp(-sq((k-.74)*25.))+.56*pulse();
}
vec3 pivot(){return vec3(0.,2.367+.069*sin(.91*time),0.);}
vec3 tilt(vec3 p){
 p.yz=turn(.095*cos(.75*time)-.07*pointer.y)*p.yz;
 p.xz=turn(.121*sin(.61*time)+.053+.13*pointer.x)*p.xz;
 return p;
}
vec3 local(vec3 p){
 p.xz=turn(-.121*sin(.61*time)-.053-.13*pointer.x)*p.xz;
 p.yz=turn(-.095*cos(.75*time)+.07*pointer.y)*p.yz;
 return p;
}
vec3 traveler(){return vec3(-1.04,0.,1.63);}
vec3 sunlight(){return normalize(vec3(.56,.83,-.76));}
// One clock and impact point for each falling drop and its expanding ring.
vec3 rainHit(vec2 cell){
 vec3 tile=vec3(cell,3.)+.5;
 vec2 center=.5+.39*(vec2(n(tile+13.),n(tile+24.))-.5);
 return vec3(center,fract(n(tile)+.72*time));
}
// The charged edge travels around the same aperture in the direct view,
// on the stone faces and in the second camera below the water.
float charge(float angle){
 float theta=angle-time*(.46+.72*amount);
 return .48+energy*(.44+1.31*pow(.5+.5*cos(3.*theta+.64*sin(theta*5.)),5.))+pulse();
}
// Store radiance in the existing eight-bit mirror. Decode before lighting
// the lake so reflected highlights pass through the film curve only once.
vec4 finish(vec3 c){
 if(mirrored==1){
   c=max(c,vec3(0.));
   return vec4(sqrt(c/(1.+c)),1.);
 }
 return vec4(film(c),1.);
}
`
const vista=world+`
uniform sampler2D reflection;
out vec4 pixel;
// Intersect concentric ridges. Their coverage, separation and fog
// depend on the point of view, including in the reflected camera.
float ridge(vec3 ro,vec3 rd,float r){
 float a=dot(rd.xz,rd.xz),b=dot(ro.xz,rd.xz);
 return (-b+sqrt(max(0.,b*b+a*(r*r-dot(ro.xz,ro.xz)))))/max(.0001,a);
}
// Discharge on a cylinder beyond the cliffs. The fork is anchored to
// a point on the leader, so both cameras see the same split.
float leader(float y,float seed){
 vec3 p=vec3(y*17.,seed,6.);
 return .36*y+.202*(cloud(p)-.5)+.021*(cloud(p*7.)-.5);
}
float lightning(vec3 p){
 if(flash()<.001)return 0.;
 float seed=floor((time+2.)/11.8)+4.;
 float y=p.y/52.;
 float a=atan(-p.x,-p.z);
 float x=abs(a)-.27;
 if(a<0.){x-=.036;seed+=7.;}
 float d=abs(x-leader(y,seed));
 float intensity=exp(-d*62.)+.15*exp(-d*11.)+16.*exp(-d*618.);
 for(int i=0;i<3;i++){
   float point=.23+.074*float(i),dy=point-y;
   float branch=leader(point,seed)+dy*(i==1?-.97:.78);
   branch+=min(.086,dy*2.)*(cloud(vec3(68.*y,seed,float(i)))-.5);
   float gap=abs(x-branch);
   intensity+=(.43*exp(-gap*112.)+5.*exp(-gap*1107.))*(1.-smoothstep(.004,.125,dy))*step(0.,dy);
 }
 return intensity*(1.-smoothstep(.38,.56,y));
}
vec3 ruins(vec3 ro,vec3 rd){
 vec3 q=rd*4.8-vec3(.047*time,.029*time,0.);
 float billow=cloud(q+cloud(q*2.2));
 float storm=cloud(q*2.56+billow);
 vec3 c=mix(vec3(.002,.005,.016),vec3(.078,.172,.246),smoothstep(.4,.854,billow+.27*storm));
 float opening=exp(-sq((rd.y-.121)*6.)-sq((rd.x+.28)*2.7));
 c+=vec3(.54,.34,.2)*opening*sq(storm+.23);
 c+=vec3(.14,.191,.213)*exp(-sq((rd.y-.044)*7.41));
 c+=vec3(.46,.74,1.)*flash()*(.38*storm+lightning(ro+rd*ridge(ro,rd,52.)));
 for(int i=0;i<5;i++){
   float f=float(i),r=49.-f*9.;
   float d=ridge(ro,rd,r);
   vec3 p=ro+d*rd;
   vec3 base=vec3(p.xz,77.)*.13;
   float rough=cloud(base*6.);
   float towers=pow(sat(1.34*n(base)+.62*rough-.37),3.);
   float h=(.037+.336*towers)*r+.47*rough;
   h*=.27+.79*smoothstep(.08,.82,abs(sin(atan(p.x,p.z)+.18)));
   if(p.y<h){
     float grain=n(p*vec3(8.,1.5,8.));
     float strata=cloud(p*vec3(1.6,.3,1.6));
     float mist=cloud(.31*p-vec3(time*.13,0.,0.));
     float face=pow(sat(grain*.29+strata+.25*rough),5.);
     vec3 rock=vec3(.033,.053,.075)*face*(.48+.82*flash());
     float fog=1.-exp(-.018*d-1.78*mist*exp(-max(.0,p.y)*.56));
     c=mix(rock,vec3(.071,.151,.222)+vec3(.084,.048,.014)*opening+vec3(.081,.134,.251)*flash(),fog*fog);
   }
 }
 return mix(c,vec3(.039,.082,.119),1.-smoothstep(-.018,.061,rd.y));
}
float hills(vec2 p){
 float a=cloud(vec3(p*.36,15.));
 float bank=smoothstep(1.31,3.83,abs(p.x+.21*sin(p.y*.57)));
 float wall=smoothstep(4.11,4.84,-p.y+.12*sin(p.x*3.5));
 return .384+(.54+4.26*a)*bank+wall*(1.29+.52*a)+.17*n(vec3(p*4.,8.))+smoothstep(10.,18.,-p.y)*a*5.4;
}
float forest(vec3 p){
   vec2 cell=floor(p.xz*1.78);
   vec2 center=(cell+.5)/1.78;
   float seed=n(vec3(cell,23.)+.5);
   if(seed<.25||abs(center.x)<1.71)return 1.;
   float ground=hills(center);
   if(ground<1.08)return 1.;
   float y=p.y-ground;
   float size=.36+.51*seed;
   vec2 offset=p.xz-center;
   float r=length(offset);
   float needle=(.46*n(p*14.)+.58)*(.86+.14*cos(y*39.));
   float canopy=r-(.225-.2*y/size)*needle;
   return min(max(r-.024,abs(y-.14)-.25),max(canopy,abs(y-.63*size)-.41*size));
}
vec3 haven(vec3 ro,vec3 rd){
 // The far side of the portal overlooks a second river valley.
 ro.z=-abs(ro.z);
 rd.z=-abs(rd.z);
 rd.y-=.071*abs(rd.z);
 rd=normalize(rd);
 vec3 c=mix(vec3(.028,.258,.677),vec3(1.02,.926,.65),cloud(rd*10.+time*.042));
 float d=.012;
 bool hit=false;
 bool tree=false;
 for(int i=0;i<76;i++){
   vec3 p=ro+d*rd;
   float h=p.y-max(1.04,hills(p.xz));
   if(h<.012){hit=true;break;}
   if(h<1.56&&abs(p.x)>1.31&&p.z> -11.){
     float grove=forest(p);
     if(grove<.009){tree=true;hit=true;break;}
     h=min(h,.062+1.13*grove);
   }
   d+=max(.041,min(.48,h*.36));
   if(d>24.)break;
 }
 // Nearly horizontal rays can run out of fine steps just above the
 // crest. Continue with coarse samples into the foothills beyond.
 if(!hit){
   for(int i=0;i<24;i++){
     if(d>24.)break;
     vec3 samplePos=ro+rd*d;
     if(samplePos.y<max(1.04,hills(samplePos.xz))){hit=true;break;}
     d+=.64;
   }
 }
 vec3 p=ro+rd*d;
 float river=exp(-sq((p.y-1.04)*18.));
 float mist=exp(-sq((p.z+4.6)*.92));
 if(!hit)c=mix(vec3(.165,.326,.28),c,smoothstep(.018,.143,rd.y));
 if(hit){
   vec2 e=vec2(.054,0.);
   vec3 N=normalize(vec3(hills(p.xz-e)-hills(p.xz+e),.108,hills(p.xz-e.yx)-hills(p.xz+e.yx)));
   float sun=sat(dot(N,normalize(vec3(-.51,.73,.29))));
   float grass=cloud(p*17.1);
   float leaves=cloud(p*55.);
   float grove=cloud(p*3.3);
   vec3 green=mix(vec3(.006,.036,.016),vec3(.192,.383,.038),smoothstep(.33,.81,grass+.25*leaves));
   vec3 stone=vec3(.081,.103,.095)*(.17+grass);
   c=mix(stone,green,smoothstep(.26,.86,N.y+.42*grove));
   float shade=smoothstep(-.22,.17,p.y+.53-hills(p.xz+vec2(-.41,.25)));
   c*=.21+1.64*sun*shade;
   if(p.y<1.091){
     float ripple=cloud(vec3(p.x*4.,p.z*13.+time*1.32,time*.36));
     c=mix(vec3(.006,.096,.094),vec3(.116,.469,.472),ripple);
     c+=vec3(.81,.87,.76)*smoothstep(.73,.91,ripple);
   }
   // Water follows steep faces. Streaks advect vertically into mist.
   float curtain=exp(-sq((p.z+4.51)*1.87))*smoothstep(.18,.43,N.z)*(1.-smoothstep(.8,1.53,abs(p.x)));
   float streak=cloud(vec3(23.*p.x,1.7*p.y+2.49*time,8.));
   c=mix(c,vec3(.58,1.,1.13)*(.15+streak*streak*1.48),curtain*smoothstep(.28,.59,streak));
   if(tree)c=mix(vec3(.004,.022,.018),vec3(.13,.273,.036),sat(.67*leaves+.92*grass-.31))*(.24+.91*shade);
   c+=mist*river*.24;
   float depth=1.-exp(-.061*max(0.,d-2.2));
   c=mix(c,vec3(.289,.492,.526),depth);
   float shaft=cloud(vec3(2.*(p.x+.58*p.y),.17*p.z,.08*time));
   c+=vec3(.31,.26,.098)*smoothstep(.47,.77,shaft)*(.12+depth);
 }
 return c;
}
vec3 lake(vec3 p,vec3 ray,vec2 st){
 vec2 d=p.xz-traveler().xz;
 float r=length(d),dist=length(p-camera());
 vec2 cell=p.xz*1.92;
 vec3 hit=rainHit(floor(cell));
 float age=hit.z;
 vec2 q=fract(cell)-hit.xy;
 float splash=sin((length(q)-age*.38)*124.)*exp(-sq((length(q)-age*.344)*24.))*(1.-age);
 float wave=sin(44.*r-3.3*time)*exp(-1.47*r);
 float front=length(p.xz)-strike.z*3.8;
 float pulseWave=sin(26.*front)*exp(-sq(2.*front)-strike.z*1.12);
 vec3 w=p*vec3(2.7,1.,9.)-vec3(.29*time,.13*time,.52*time);
 vec2 slope=vec2(cloud(w.zxy*1.3+11.)-.5,cloud(w)-.5)*vec2(.072,.142);
 slope+=.036*splash*q/(length(q)+.01)+.047*wave*d/(r+.01)+.073*pulseWave*p.xz/(length(p.xz)+.01);
 vec3 normal=normalize(vec3(slope.x,1.,slope.y));
 vec2 tilt=vec2(dot(basis()[0].xz,slope),dot(basis()[2].xz,slope));
 vec2 uv=st+tilt*vec2(.118,-.326)*min(1.,10./dist);
 vec3 sampleValue=texture(reflection,uv).rgb;
 vec3 reflected=sampleValue*sampleValue;
 reflected/=max(vec3(.012),1.-reflected);
 float fresnel=.084+.916*pow(1.-sat(dot(-ray,normal)),5.);
 vec3 surface=mix(vec3(.006,.023,.032),reflected,fresnel);
 vec3 toward=pivot()-p;
 float pool=exp(-.49*length(p.xz))*(.57+energy+.82*pulse());
 float glint=sat(dot(normal,normalize(normalize(toward)-ray)));
 surface+=vec3(1.,.499,.083)*pool*(.14+.86*pow(glint,64.));
 surface+=vec3(.34,.61,1.)*(flash()*.043+abs(splash)*.044);
 surface*=.35+.65*smoothstep(.11,.48,r);
 return mix(surface,vec3(.039,.082,.119),1.-smoothstep(.0,.041,-ray.y));
}
void main(){
 gl_FragDepth=1.;
 vec2 st=gl_FragCoord.xy/resolution;
 vec3 ray=basis()*normalize(vec3((st-center())*frame(),-lens()));
 if(mirrored==1)ray.y*=-1.;
 vec3 ro=camera();
 vec3 c;
 // A downward ray may cross the tilted aperture before it reaches
 // the water. Compare distances in the same world-space units.
 vec3 p=local(ro-pivot()),v=local(ray);
 float t=abs(v.z)>.0001?-p.z/v.z:-1.;
 float water=ray.y<0.&&mirrored==0?-ro.y/ray.y:1.e5;
 vec3 hit=p+t*v;
 float radius=length(hit.xy);
 bool aperture=t>0.&&t<water&&radius<1.519;
 if(aperture){
   vec4 clip=project(ro+t*ray);
   gl_FragDepth=.5+.5*clip.z/clip.w;
 }
 if(before()||pass==4){pixel=finish(vec3(.026,.032,.042));return;}
 if(aperture){
   c=haven(hit+vec3(0.,2.48,0.),v);
   float glow=charge(atan(hit.y,hit.x+.00001));
   c+=vec3(1.62,.864,.132)*exp(-sq((radius-1.342)*12.))*glow;
 }else{
   if(water<1.e5)c=lake(ro+ray*water,ray,st);
   else c=ruins(ro,ray);
   if(t>0.&&t<water&&radius<3.7){
     float a=atan(hit.y,hit.x);
     float shaft=cloud(vec3(22.*hit.xy/radius,time*.3));
     c+=vec3(.71,.311,.038)*charge(a)*exp(-sq((radius-1.39)*2.2))*(.13+shaft*shaft);
   }
 }
 if(pass==2)c*=.16;
 pixel=finish(c);
}`
const relic=world+grid+`
vec3 place(vec3 p){
 if(kind<=2)return pivot()+tilt(p);
 if(kind>=3&&kind<=8)return traveler()+p;
 return p;
}
vec3 surface(vec2 st){
 float u=st.x,v=st.y,a=v*TAU;
 float seed=hash(id+39.);
 vec3 spherePoint=sphere(st);
 vec3 stone=sign(spherePoint)*pow(abs(spherePoint),vec3(.41));
 if(kind==0){
   // Individual keystones interlock around the same moving aperture.
   float phase=id*TAU/33.+time*.022;
   vec3 p=stone*vec3(.161,.243+.116*seed,.232+.121*hash(id));
   p*=.78+.49*n(stone*3.+id*8.);
   p.xz=turn(.67*seed-.37)*p.xz;
   p.x+=p.y*(seed-.5)*.34;
   p.xy=turn(-phase)*(p.xy+vec2(0.,1.583));
   return p;
 }
 if(kind==1){
   float r=1.502+.167*cos(u*TAU);
   return vec3(r*cos(a),r*sin(a),.191*sin(u*TAU));
 }
 if(kind==2){
   float t=id*2.39996+time*(.094+.19*amount)*(.54+.66*seed);
   float r=1.87+.83*sq(hash(id+54.))+.14*sin(time+id)+.21*pulse();
   vec3 p=stone*(.011+pow(seed,4.)*.128)*vec3(1.,.71,.89);
   p.xy=turn(t+time*seed)*p.xy;
   p.yz=turn(time*.43+id)*p.yz;
   return p+vec3(r*cos(t),r*sin(t)*.864,.49*cos(id+t*2.));
 }
 if(kind==3){
   float billow=wind()*.21*u*u;
   float fold=sin(11.*a+2.*u+billow*3.+.81*sin(3.*a+u));
   float r=.112-.071*exp(-sq(7.*u))+.071*u*u+.017*fold;
   float wave=sin(3.*a+5.*u-time*3.);
   float y=.793-.689*u+billow*wave*.31;
   return vec3(r*cos(a)+billow*(.55+.32*wave),y,r*sin(a)+billow*.27);
 }
 if(kind==4)return vec3(.158*u*cos(a),.984-.087*u,.158*u*sin(a));
 if(kind==5)return vec3(0.,.849,0.)+spherePoint*vec3(.074,.101,.071);
 if(kind==6){
   float dy=.121*sin(u*8.-time*3.7)+.042*sin(u*19.-time*5.);
   float trailing=u*(.46+.38*wind())+.04*u*sin(7.*u-3.*time);
   return vec3(trailing,.791-u*.245+u*dy+(v-.5)*(.078+.074*u),.09+.118*u*sin(9.*u-time*3.)+.084*sin(v*3.14159)*u);
 }
 if(kind==7){
   float side=id==0.?1.:-1.;
   return segment(vec3(side*.057,0.,.04),vec3(side*.041,.29,0.),spherePoint*vec3(.041,.044,1.1));
 }
 if(kind==8){
   float side=id==0.?1.:-1.;
   return segment(vec3(side*.081,.751,.0),vec3(side*.144,.423,-.028),spherePoint*vec3(.066,.068,1.14));
 }
 if(kind==9){
   float age=fract(hash(id+87.)+time*(.034+.085*amount)*(.58+seed));
   float t=TAU*(hash(id+418.)+age*1.52)+.12*wind();
   float r=(1.-age)*5.84+.31;
   float scale=(.009+.051*sq(seed))*sin(3.14159*age);
   vec3 p=vec3(2.*u-1.,sin(3.14159*u)*(v-.5)*1.43,.29*sin(u*3.19)+.17*abs(v-.5));
   p.xy=turn(6.4*time+id)*p.xy;
   p.yz=turn(3.7*time+t)*p.yz;
   return pivot()+tilt(vec3(cos(t)*r,sin(t)*r*.64,(hash(id+341.)-.38)*(1.-age)*6.)+p*scale);
 }
 if(kind==11){
   // Short decaying arcs follow the rotating aperture. The two sides
   // sit in front of and behind the stones, with real depth rejection.
   float angle=id*2.39996+time*(.46+.72*amount)-(.18+.81*seed)*u;
   float spread=sin(3.14159*u)*(.0038+.008*seed);
   float r=1.34+.88*sq(seed)+.029*sin(id+4.*angle)+.11*pulse()+(2.*v-1.)*spread;
   float z=(mod(id,2.)-.5)*.68+.17*cos(3.*angle+id);
   return pivot()+tilt(vec3(r*cos(angle),r*sin(angle),z));
 }
 // Shoreline basalt and broken columns left behind by the flood.
 float a0=hash(id+713.)*TAU;
 float r=10.4+8.*hash(id+501.);
 float height=.11+2.91*pow(seed,4.)*smoothstep(11.,13.,r);
 float w=.24+seed*.37;
 stone*=.59+.56*n(stone*1.84+id);
 stone.x+=.33*stone.y;
 stone.xz*=1.-.24*stone.y;
 stone.xz=turn(a0)*stone.xz;
 return vec3(cos(a0)*r,0.,sin(a0)*r)+stone*vec3(w,height,w);
}`
const rock=world+inputs+`
out vec4 pixel;
void main(){
 vec3 V=normalize(camera()-pos),N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 float light=sat(dot(N,sunlight()));
 float edgeLight=pow(1.-sat(dot(N,V)),2.);
 float grain=mix(n(raw*118.),.5,smoothstep(.004,.019,max(length(dFdx(raw)),length(dFdy(raw)))));
 float strata=cloud(raw*32.);
 vec3 c;
 if(part<3||part==10){
   float oxide=cloud(raw*7.8);
   float fissure=exp(-sq((strata-.46)*74.));
   vec3 base=mix(vec3(.005,.011,.024),vec3(.119,.169,.184),oxide*oxide);
   base*=.2+.91*strata+.24*grain-.2*fissure;
   float r=length(raw.xy);
   float rim=exp(-sq((r-1.295)*10.));
   float inner=sat(dot(normalize(pivot()-pos),N));
   float glaze=pow(sat(dot(reflect(-V,N),sunlight())),21.);
   c=base*(.54+light*1.03+flash()*.95)+vec3(.081,.163,.226)*(edgeLight*light+glaze*(.47+flash()));
   if(part==10){
     if(pos.y<0.)discard;
     float dist=length(pos-camera());
     c*=.42+.58*smoothstep(.0,.18,pos.y-.067*oxide);
     c=mix(c,vec3(.031,.076,.116),smoothstep(7.,29.,dist)*.77);
   }else{
     float angle=atan(raw.y,raw.x);
     float key=charge(angle)*(inner*.21+rim)*(.13+.21*grain+strata*.81);
     if(part==0){
       // An inset double band and lozenge set into each face. Track
       // stone rotation so the inlay stays fixed as the light travels.
       float x=abs(fract((angle+time*.022-1.570796)*33./TAU+.5)-.5);
       float y=abs(r-1.604);
       float cut=min(abs(y-.111),abs(y+.21*x-.067));
       float inlay=1.-smoothstep(.001,.014,cut);
       c*=1.-.79*(1.-smoothstep(.006,.022,cut));
       key+=inlay*charge(angle)*(.114+.69*oxide)*smoothstep(.117,.226,abs(raw.z));
     }
     if(part==1)key+=rim*.29;
     if(part==2){
       if(pos.y<0.)discard;
       c*=.41+.7*light;
       key*=.42;
     }
     c+=vec3(1.42,.696,.118)*key;
     if(pass==2)c=vec3(1.,.67,.12)*key;
   }
 }else if(part==11){
   float fade=1.-uv.x;
   c=vec3(1.64,.748,.099)*(.23+energy+pulse())*(.11+fade*fade);
 }else if(part==9){
   if(pos.y<.023)discard;
   vec3 tint=mix(vec3(.067,.036,.012),vec3(.81,.287,.039),hash(id+39.));
   c=tint*(.37+light+.18*grain);
 }else{
   vec3 robe=part==6?vec3(.94,.209,.018):vec3(.47,.063,.004);
   if(part==4||part==5||part==7)robe=vec3(.047,.016,.006);
   float back=sat(dot(N,normalize(pivot()-pos)));
   if(part==6&&abs(uv.y-.5)>.406)robe=vec3(1.27,.59,.024);
   c=robe*(.103+.86*back+light*.43+.11*grain)+vec3(.78,.313,.059)*edgeLight*(.42+light+flash());
   if(part==3&&abs(uv.x-.949)<.009)c+=vec3(.417,.142,.012);
   if(part==4)c*=.64+.41*cos(247.*uv.y);
 }
 if(before())c=vec3(.47,.53,.61)*(.15+.78*light+.18*edgeLight);
 if(pass==4)c=wire(light);
 pixel=finish(c);
}`

const shower=world+`
out vec2 uv;
out vec3 tint;
void main(){
 int i=gl_VertexID/6,k=gl_VertexID%6;
 vec2 cell=vec2(i%41,i/41)-20.;
 vec3 hit=rainHit(cell);
 vec2 landing=(cell+hit.xy)/1.92;
 float h=(1.-hit.z)*7.2;
 float seed=hash(float(i));
 uv=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:0.);
 float y=h+uv.y*(.076+.158*seed);
 vec3 p=vec3(landing.x-y*wind()*.23,y,landing.y);
 float dist=length(camera()-p);
 float opacity=smoothstep(.89,3.2,dist)*(1.-smoothstep(9.,18.,dist));
 float width=max(.003,dist*.83/(resolution.y*lens()));
 gl_Position=project(p+basis()[0]*uv.x*width);
 float gold=exp(-.94*length(p-pivot()))*(.38+energy+pulse());
 tint=opacity*(.46+.54*seed)*(vec3(.112,.167,.208)*(.74+flash()*3.8)+vec3(1.13,.57,.14)*gold);
}`
const droplet=`
in vec2 uv;
in vec3 tint;
out vec4 pixel;
void main(){
 if(before())discard;
 pixel=vec4(tint*(1.-uv.x*uv.x)*(1.-uv.y),0.);
}`

export function createMonolith(gl,field){
 const surfaces=createSurfaces(gl)
 return createStudy(gl,field,[
  {fragment:vista,reflect:true,draw(gl){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.ALWAYS);gl.drawArrays(gl.TRIANGLES,0,3)}},
  {vertex:relic,fragment:rock,reflect:true,draw(gl,small,pass,u){
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    surfaces(u,pass,[[0,15,23,33],[1,16,94],[2,6,9,82],[3,24,67],[4,6,34],[5,9,14],[6,33,6],[7,6,12,2],[8,7,12,2],[9,5,2,small?192:361],[10,7,9,172],[11,26,1,25]])
  }},
  {vertex:shower,fragment:droplet,draw(gl,small,pass){
    if(pass===1||pass===4)return
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.drawArrays(gl.TRIANGLES,0,6*41*41)
  }}
 ])
}
