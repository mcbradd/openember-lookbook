import {createSpace} from './space.js?v=8'
import {grid,inputs,surfaces} from './geometry.js'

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
vec3 ruins(vec3 ro,vec3 rd){
 vec3 q=rd*4.8-vec3(.047*time,.029*time,0.);
 float billow=cloud(q+cloud(q*2.2));
 float storm=cloud(q*2.56+billow);
 vec3 c=mix(vec3(.002,.005,.016),vec3(.178,.219,.273),smoothstep(.43,.854,billow+.27*storm));
 c+=vec3(.294,.232,.194)*exp(-sq((rd.y-.034)*7.41));
 vec2 sky=vec2(atan(rd.x,rd.z),rd.y);
 float bolt=rd.y-.219-.112*cloud(vec3(34.*sky.x,3.,9.))-.018*n(vec3(sky.x*283.,1.,5.));
 c+=vec3(.41,.64,1.4)*flash()*(.53+exp(-sq(489.*bolt))*3.)*smoothstep(.21,.37,storm);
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
     vec3 rock=vec3(.063,.082,.11)*face*(.48+.67*flash());
     float fog=1.-exp(-.014*d-2.49*mist*exp(-max(.0,p.y)*.44));
     c=mix(rock,vec3(.172,.207,.249),fog*fog);
   }
 }
 return c;
}
float hills(vec2 p){
 float a=cloud(vec3(p*.36,15.));
 float bank=smoothstep(1.22,3.48,abs(p.x+.36*sin(p.y*.57)));
 float wall=smoothstep(4.,5.,-p.y);
 return .284+(.54+4.41*a)*bank+wall*(.92+a)+.21*n(vec3(p*4.,8.))+smoothstep(10.,18.,-p.y)*a*5.4;
}
float forest(vec3 p){
   vec2 cell=floor(p.xz*1.78);
   vec2 center=(cell+.5)/1.78;
   float seed=n(vec3(cell,23.)+.5);
   if(seed<.27||abs(center.x)<1.34)return 1.;
   float y=p.y-hills(center);
   float size=.36+.51*seed;
   vec2 offset=p.xz-center;
   float r=length(offset);
   float needle=.26*n(p*14.)+.74;
   float canopy=r-(.19-.16*y/size)*needle;
   return min(max(r-.024,abs(y-.14)-.25),max(canopy,abs(y-.63*size)-.41*size));
}
vec3 haven(vec3 ro,vec3 rd){
 // The far side of the portal overlooks a second river valley.
 ro.z=-abs(ro.z);
 rd.z=-abs(rd.z);
 rd.y-=.071*abs(rd.z);
 rd=normalize(rd);
 vec3 c=mix(vec3(.014,.17,.87),vec3(1.04,1.3,1.43),cloud(rd*10.+time*.042));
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
     h=min(h,.49+grove);
   }
   d+=max(.041,min(.48,h*.36));
   if(d>24.)break;
 }
 vec3 p=ro+rd*d;
 float river=exp(-sq((p.y-1.04)*18.));
 float mist=exp(-sq((p.z+4.6)*.92));
 if(hit){
   vec2 e=vec2(.054,0.);
   vec3 N=normalize(vec3(hills(p.xz-e)-hills(p.xz+e),.108,hills(p.xz-e.yx)-hills(p.xz+e.yx)));
   float sun=sat(dot(N,normalize(vec3(-.51,.73,.29))));
   float grass=cloud(p*17.1);
   float leaves=cloud(p*55.);
   float grove=cloud(p*3.3);
   vec3 green=mix(vec3(.012,.111,.018),vec3(.53,.82,.067),smoothstep(.33,.81,grass+.25*leaves));
   vec3 stone=vec3(.18,.198,.136)*(.17+grass);
   c=mix(stone,green,smoothstep(-.21,.64,N.y+.56*grove));
   c*=.31+1.42*sun;
   if(p.y<1.091){
     float ripple=cloud(vec3(p.x*4.,p.z*13.+time*1.32,time*.36));
     c=mix(vec3(.008,.248,.198),vec3(.253,.798,.88),ripple);
     c+=vec3(.81,.87,.76)*smoothstep(.66,.87,ripple);
   }
   // Water follows steep faces. Streaks advect vertically into mist.
   float curtain=exp(-sq((p.z+4.51)*2.4))*smoothstep(.18,.33,N.z);
   float streak=cloud(vec3(23.*p.x,1.7*p.y+2.49*time,8.));
   c=mix(c,vec3(.89,1.24,1.45)*(.12+streak*streak*1.21),curtain*smoothstep(.24,.54,streak));
   if(tree)c=mix(vec3(.009,.033,.013),vec3(.137,.298,.064),sat(.67*leaves+.92*grass-.31));
   c+=mist*river*.35;
   c=mix(c,vec3(.37,.66,.97),smoothstep(9.,34.,d));
 }
 return c;
}
vec3 landscape(vec3 ro,vec3 rd){
 vec3 p=local(ro-pivot()),v=local(rd);
 float t=-p.z/v.z;
 vec3 hit=p+t*v;
 float r=length(hit.xy);
 if(t>0.&&r<1.519){
   vec4 clip=project(ro+t*rd);
   gl_FragDepth=.5+.5*clip.z/clip.w;
   vec3 c=haven(hit+vec3(0.,2.48,0.),v);
   c+=vec3(1.17,1.,.45)*exp(-sq((r-1.342)*11.))*(.48+energy+pulse());
   return c;
 }
 vec3 c=ruins(ro,rd);
 if(t>0.)c+=vec3(.29,.236,.102)*exp(-sq((r-1.39)*3.17))*(.42+energy+pulse());
 return c;
}
void main(){
 gl_FragDepth=1.;
 vec2 st=gl_FragCoord.xy/resolution;
 vec3 ray=basis()*normalize(vec3((st-center())*frame(),-lens()));
 if(mirrored==1)ray.y*=-1.;
 vec3 ro=camera();
 vec3 c;
 if(ray.y<0.&&mirrored==0){
   vec3 p=ro-ray*ro.y/ray.y;
   vec2 d=p.xz-traveler().xz;
   float r=length(d);
   float wave=sin(44.*r-3.3*time)*exp(-1.47*r);
   vec2 cell=p.xz*1.92;
   float age=fract(n(vec3(floor(cell),3.)+.5)+.72*time);
   vec2 q=fract(cell)-.5;
   float splash=sin((length(q)-age*.5)*124.)*exp(-sq((length(q)-age*.47)*24.))*(1.-age);
   vec3 w=p*vec3(3.4,1.,12.)-vec3(.29*time,.13*time,.52*time);
   float signal=cloud(w)-.5+.32*wave+.16*splash;
   float pulseWave=sin(27.*length(p.xz)-strike.z*21.)*exp(-sq(length(p.xz)-strike.z*3.))*pulse();
   vec2 uv=st+vec2(signal*.009,(signal+.21*pulseWave)*.047)*sat(-ray.y*14.);
   vec3 wet=texture(reflection,uv).rgb;
   c=mix(vec3(.022,.035,.047),pow(wet,vec3(2.45)),.68);
   c+=vec3(.052,.069,.096)*(signal+.43)+.017*splash;
   c*=.49+.51*smoothstep(.11,.47,r);
   c=mix(c,vec3(.098,.118,.152),1.-smoothstep(.0,.036,-ray.y));
 }else c=landscape(ro,ray);
 if(before()||pass==4)c=vec3(.026,.032,.042);
 if(pass==2)c*=.16;
 pixel=vec4(film(c),1.);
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
   float r=.112-.071*exp(-sq(7.*u))+.061*u*u+.013*sin(17.*a+4.*u+billow*3.);
   float wave=sin(3.*a+5.*u-time*3.);
   float y=.793-.689*u+billow*wave*.31;
   return vec3(r*cos(a)+billow*(.55+.32*wave),y,r*sin(a)+billow*.27);
 }
 if(kind==4)return vec3(.158*u*cos(a),.984-.087*u,.158*u*sin(a));
 if(kind==5)return vec3(0.,.849,0.)+spherePoint*vec3(.074,.101,.071);
 if(kind==6){
   float dy=.129*sin(u*8.-time*3.7)+.044*sin(u*19.-time*5.);
   return vec3(u*(.44+.38*wind()),.791-u*.294+u*dy+(v-.5)*(.063+.071*u),.09+.072*u*sin(9.*u-time*3.)+.056*sin(v*3.14159)*u);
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
 // Shoreline basalt and broken columns left behind by the flood.
 float a0=hash(id+713.)*TAU;
 float r=10.4+8.*hash(id+501.);
 float height=.11+2.91*pow(seed,4.)*smoothstep(11.,13.,r);
 float w=.24+seed*.37;
 stone*=.76+.49*n(stone*1.84+id);
 stone.x+=.26*stone.y;
 return vec3(cos(a0)*r,0.,sin(a0)*r)+stone*vec3(w,height,w);
}`
const rock=world+inputs+`
out vec4 pixel;
void main(){
 vec3 V=normalize(camera()-pos),N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 float light=sat(dot(N,sunlight()));
 float edgeLight=pow(1.-sat(dot(N,V)),2.);
 float grain=n(raw*337.);
 float strata=cloud(raw*32.);
 vec3 c;
 if(part<3||part==10){
   float oxide=cloud(raw*7.8);
   float fissure=exp(-sq((strata-.46)*74.));
   vec3 base=mix(vec3(.019,.021,.031),vec3(.319,.313,.247),oxide*oxide);
   base*=.22+.89*strata+.31*grain-.14*fissure;
   float r=length(raw.xy);
   float rim=exp(-sq((r-1.295)*10.));
   float inner=sat(dot(normalize(pivot()-pos),N));
   c=base*(.77+light*.96+flash()*.95)+vec3(.07,.116,.179)*edgeLight*light;
   if(part==10){
     if(pos.y<0.)discard;
     float dist=length(pos-camera());
     c=mix(c,vec3(.084,.109,.141),smoothstep(7.,29.,dist)*.8);
   }else{
     float key=(.38+energy+pulse())*(inner*.14+rim)*(.024+.64*grain+strata*.43);
     c+=vec3(1.16,.796,.214)*key;
     if(part==1)c+=vec3(1.,.81,.32)*rim*.29;
     if(part==2)c*=.41+.7*light;
     if(pass==2)c=vec3(1.,.67,.12)*key;
   }
 }else if(part==9){
   if(pos.y<.023)discard;
   vec3 tint=mix(vec3(.067,.036,.012),vec3(.81,.287,.039),hash(id+39.));
   c=tint*(.37+light+.18*grain);
 }else{
   vec3 robe=part==6?vec3(.94,.209,.018):vec3(.47,.063,.004);
   if(part==4||part==5||part==7)robe=vec3(.047,.016,.006);
   float back=sat(dot(N,normalize(pivot()-pos)));
   c=robe*(.079+.84*back+light*.43+.26*grain)+vec3(.47,.187,.046)*edgeLight*(.31+light);
   if(part==4)c*=.64+.41*cos(247.*uv.y);
 }
 if(before())c=vec3(.47,.53,.61)*(.15+.78*light+.18*edgeLight);
 if(pass==4)c=wire(light);
 pixel=vec4(film(c),1.);
}`

export function createMonolith(gl,field){
 return createSpace(gl,field,[
  {fragment:vista,reflect:true,draw(gl){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.ALWAYS);gl.drawArrays(gl.TRIANGLES,0,3)}},
  {vertex:relic,fragment:rock,reflect:true,draw(gl,small,pass,u){
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    surfaces(gl,u,[[0,11,18,33],[1,16,94],[2,6,9,82],[3,24,61],[4,6,34],[5,9,14],[6,33,6],[7,6,12,2],[8,7,12,2],[9,5,2,small?192:361],[10,7,9,172]])
  }}
 ])
}
