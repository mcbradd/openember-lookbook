import {createSpace} from './space.js?v=8'

// Trace a curved path through a hot, differentially rotating disc. This
// stylized central force is a visual approximation, not a GR integrator.
const fragment=`
out vec4 pixel;
vec3 stars(vec3 d,float frequency,float threshold){
 vec3 p=d*frequency;
 vec3 cell=floor(p);
 float h=n(cell+.5);
 vec3 delta=fract(p)-.5;
 float size=max(.064,frequency/min(resolution.x,resolution.y)*.43);
 float star=exp(-dot(delta,delta)/(size*size));
 return mix(vec3(.34,.59,1.),vec3(1.,.73,.41),n(cell.yzx+.5))*star*smoothstep(threshold,1.,h)*.84;
}
vec3 sky(vec3 dir){
 vec3 v=dir;
 v.xy=turn(.48)*v.xy;
 float stripe=exp(-sq((v.y+.2+.21*n(v*3.))/.31));
 float fog=cloud(v*7.7+cloud(v*4.)*2.8);
 float grain=cloud(v*31.+fog*4.);
 float dust=pow(sat(.55*fog+.45*grain),3.)*stripe;
 vec3 c=mix(vec3(.033,.085,.19),vec3(.23,.061,.14),smoothstep(.34,.72,grain))*dust;
 c+=vec3(.009,.025,.057)*sq(fog);
 c+=stars(v,83.,.927)+stars(v,183.,.83)*.63+stars(v,394.,.74)*.26;
 return c;
}
vec3 disk(vec3 p,vec3 ray,float r,float order,out float opacity){
 float a=atan(p.z,p.x)-time*2.8/pow(r,.92);
 float kepler=a+2.*log(r);
 vec2 rotor=vec2(cos(kepler),sin(kepler));
 float twist=cloud(vec3(rotor*3.,r*2.8-.18*time));
 float height=cloud(vec3(rotor*6.2,r*14.+twist*3.));
 float filament=n(vec3(rotor*12.,r*79.+twist*11.+height*3.));
 float gas=mix(.09,1.6,smoothstep(.22,.83,.31*twist+.46*height+.23*filament));
 float inner=1.85;
 float density=smoothstep(inner,inner+.29,r)*(1.-smoothstep(3.,7.8,r));
 opacity=sat(density*(.62+.46*gas));
 float approach=dot(normalize(p.xz),vec2(ray.z,-ray.x));
 float blue=sat(.49+.55*approach);
 float temperature=sat(1.-(r-inner)*.3);
 vec3 c=mix(vec3(1.,.069,.009),vec3(1.,.49,.17),temperature);
 c=mix(c,vec3(.21,.62,1.5),pow(blue,4.)*(.22+.78*temperature));
 float heat=gas*pow(2.62/max(r,inner),3.7)*(.31+energy*2.65)*(.56+blue*1.16);
 float infall=exp(-sq((r-3.35+strike.z*1.09)*3.7));
 return (c+vec3(.26,.62,1.23)*infall*4.8)*heat*(1.+order*.27);
}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 v=(uv-anchor())*frame();
 v=turn(-.205+.066*sin(time*.112))*v;
 float theta=orbit.x+time*.044+pointer.x*.093;
 float latitude=clamp(.16+orbit.y+(steering-.5)*1.42+.038*sin(time*.3)-pointer.y*.055,-1.4,1.4);
 vec3 cam=vec3(cos(theta)*cos(latitude),sin(latitude),sin(theta)*cos(latitude));
 vec3 right=vec3(-sin(theta),0.,cos(theta));
 vec3 up=cross(right,cam);
 vec3 origin=cam*10.;
 vec3 ray=normalize(-cam+v.x*right*.821+v.y*up*.821);
 bool raw=before();
 float mass=raw?0.:.29+.57*amount;
 vec3 c=vec3(0),p=origin;
 float light=1.,passes=0.,nearest=100.,haze=0.;
 bool trapped=false;
 // Shorter steps at periapsis. Test each segment against the equatorial
 // plane so the far side can appear above and below the shadow.
 for(int i=0;i<48;i++){
   float r=length(p);
   nearest=min(nearest,r);
   if(r<.91){trapped=true;break;}
   if(r>14.)break;
   float stepSize=r*.177;
   vec3 old=p;
   vec3 radial=p/r;
   vec3 curvature=(radial-dot(ray,radial)*ray)*mass/(r*r);
   ray=normalize(ray-curvature*stepSize);
   p+=ray*stepSize;
   float band=exp(-abs(p.y)*4.8)*exp(-abs(r-2.56)*.79)*smoothstep(1.86,2.25,r);
   haze+=light*band*stepSize;
   if(old.y*p.y<0.){
     vec3 contact=mix(old,p,old.y/(old.y-p.y));
     float radius=length(contact);
     if(radius>1.85&&radius<7.8){
       float alpha;
       vec3 color=disk(contact,ray,radius,passes,alpha);
       c+=light*alpha*color;
       light*=1.-alpha;
       passes+=1.;
     }
   }
 }
 if(!trapped&&pass!=2)c+=light*sky(ray);
 vec3 rim=vec3(1.,.31,.07);
 float impact=length(cross(origin,normalize(-cam+v.x*right*.821+v.y*up*.821)));
 float glow=trapped?0.:exp(-abs(nearest-.92)*7.);
 c+=rim*(haze*.107+light*glow*.094)*energy;
 if(!raw){
   float ring=abs(impact-(.91+mass*1.15));
   c+=rim*light*(.43*exp(-ring*45.)+.051*exp(-ring*6.))*energy;
 }
 if(pass==4)c=vec3(.14,.47,.83)*exp(-nearest*.5)+vec3(.9,.33,.061)*passes*.52+
   vec3(.21,.67,.76)*exp(-abs(fract(nearest*4.)-.5)*25.)*(trapped?0.:1.);
 float vignette=1.-.54*smoothstep(.48,1.42,length(v));
 pixel=vec4(film(c*vignette),1.);
}`
export function createEclipse(gl,field){return createSpace(gl,field,[{fragment}])}
