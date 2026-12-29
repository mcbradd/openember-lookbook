import {createStudy} from './space.js?v=12'

// Trace a curved path through a hot, differentially rotating disc. This
// stylized central force is a visual approximation, not a GR integrator.
const fragment=`
out vec4 pixel;
vec3 stars(vec3 d,float frequency,float threshold){
 vec3 p=d*frequency;
 vec3 cell=floor(p);
 float h=n(cell+.5);
 vec3 delta=fract(p)-.5;
 // Keep the energy of distant stars bounded as they shrink below a pixel.
 float footprint=frequency*frame().y/resolution.y;
 float size=min(.21,sqrt(.0055+.23*sq(footprint)));
 float d2=dot(delta,delta)/sq(size);
 float star=exp(-d2)+.064*exp(-d2*.18);
 float energyScale=.0055/sq(size);
 return mix(vec3(.34,.59,1.),vec3(1.,.73,.41),n(cell.yzx+.5))*star*smoothstep(threshold,1.,h)*energyScale;
}
vec3 sky(vec3 dir){
 vec3 v=dir;
 v.xy=turn(.48)*v.xy;
 float stripe=exp(-sq((v.y+.2+.21*n(v*3.))/.31));
 float fog=cloud(v*7.7+cloud(v*4.)*2.8);
 float grain=cloud(v*31.+fog*4.);
 float lanes=n(v*66.+vec3(grain,fog,grain)*7.);
 float dust=pow(sat(.6*fog+.4*grain),3.)*stripe*smoothstep(.2,.74,grain+.3*lanes);
 vec3 c=mix(vec3(.031,.095,.26),vec3(.35,.074,.12),smoothstep(.38,.77,grain))*dust;
 c+=vec3(.009,.02,.056)*sq(fog);
 c+=stars(v,47.,.964)*1.54+stars(v,83.,.927)+stars(v,183.,.83)*.7+stars(v,394.,.74)*.3;
 return c;
}
// Differential rotation would wind a single noise field into unresolved
// threads after a long orbit. Exchange two flows while their weights are zero.
vec3 plasma(float theta,float r,float clock){
 float shear=fract(clock)-.5;
 float angle=theta+shear*17./pow(r,1.5)+1.93*log(r);
 vec2 rotor=vec2(cos(angle),sin(angle));
 float eddy=cloud(vec3(rotor*3.7,r*2.27-.31*time));
 float arc=n(vec3(rotor*6.7,r*5.8+eddy*1.82));
 float wave=r+.092*eddy+.054*arc;
 float fold=cloud(vec3(rotor*7.,wave*13.2));
 float thread=n(vec3(rotor*16.,wave*38.+fold*2.2));
 return vec3(.34*arc+.66*eddy,fold,thread);
}
vec3 disk(vec3 p,vec3 ray,float r,float order,out float opacity){
 float a=atan(p.z,p.x);
 float clock=time*.18;
 float blend=smoothstep(0.,1.,abs(2.*fract(clock)-1.));
 vec3 fieldData=mix(plasma(a,r,clock),plasma(a,r,clock+.5),blend);
 // Small, highly foreshortened images of the disc cannot resolve the
 // narrowest filaments. Fade their contrast before applying the heat curve.
 float farSide=smoothstep(-.12,.86,dot(p,ray)/r);
 float footprint=8.21*frame().y*(1.+order+farSide*2.8)/resolution.y/max(.09,abs(ray.y));
 fieldData.yz=mix(fieldData.yz,vec2(.5),smoothstep(vec2(.045,.013),vec2(.18,.072),vec2(footprint)));
 float turbulence=dot(fieldData,vec3(.47,.3,.23));
 float gas=mix(.12,1.53,smoothstep(.29,.77,turbulence));
 float hot=smoothstep(.56,.74,turbulence);
 float inner=1.85;
 float density=smoothstep(inner,inner+.18,r)*(1.-smoothstep(2.93,7.8,r));
 opacity=sat(density*(.54+.46*gas));
 // The approaching limb brightens and shifts toward blue. The asymmetry
 // weakens toward a face-on view as orbital motion becomes transverse.
 float approach=dot(normalize(p.xz),vec2(ray.z,-ray.x));
 float blue=sat(.47+.56*approach*sqrt(2.25/r));
 float temperature=sat(.86-(r-inner)*.29+.28*hot+.18*(fieldData.y-.5));
 vec3 c=mix(vec3(1.,.052,.011),vec3(1.,.47,.13),temperature);
 c=mix(c,vec3(.21,.53,1.36),pow(blue,3.)*(.29+.71*temperature));
 float heat=gas*pow(2.51/r,3.55)*(.29+energy*2.44)*(.43+blue*1.38);
 // Orbiting hot regions and the wakes left by their motion.
 // The leading knots rotate faster on the inside than the cooler tails.
 float innerAngle=a+time*.72+2.9*(r-2.64)-1.25;
 float outerAngle=a+time*.39+2.1*(r-3.96)+2.6;
 float plume=exp(-sq((r-2.64+.26*(fieldData.x-.5))*6.8)-7.*(1.-cos(innerAngle)));
 plume+=exp(-sq((r-3.96+.37*(fieldData.x-.5))*4.9)-5.*(1.-cos(outerAngle)));
 c+=mix(vec3(1.,.36,.061),vec3(.37,.56,1.),blue)*plume*(2.75+hot*3.);
 // A tapped flare shears into arcs on its way inward. Both images of the
 // disc sample the same pulse because it lives in the equatorial plane.
 float infall=exp(-sq((r-3.57+strike.z*1.22+.17*(fieldData.x-.5))*5.8));
 float flare=infall*(.47+hot+.28*sin(4.*a+strike.z*5.+r*2.5));
 return (c+vec3(.26,.62,1.23)*flare*7.3)*heat*(1.+hot*.59)/(1.+order*.14);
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
 float light=1.,passes=0.,nearest=100.;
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
   // A finite layer of glowing gas around the optically dense midplane
   // keeps the foreground visible even when the eye is exactly edge-on.
   vec3 mid=(old+p)*.5;
   float rad=length(mid.xz);
   if(pass!=4&&rad>1.85&&rad<7.8&&abs(mid.y)<1.35){
     float z=abs(mid.y);
     // Integrate the step footprint into the profile. Without this, sampling
     // a thin layer at discrete midpoints produces bands on steep rays.
     float span=abs(p.y-old.y);
     float veil=exp(-z*5.4)*exp(-abs(rad-2.56)*.92);
     float depth=.025+.005*rad;
     float width=sqrt(sq(depth)+.34*sq(span));
     float body=exp(-sq(z/width))*depth/width*exp(-abs(rad-2.61)*.62);
     body*=1.-smoothstep(.015,.105,abs(cam.y));
     vec2 flow=turn(time*.74)*mid.xz;
     float billow=n(vec3(flow*3.,mid.y*13.+time*.32));
     float path=light*stepSize*smoothstep(1.85,2.28,rad)*(.35+1.3*billow);
     path*=(1.-smoothstep(5.5,7.8,rad))*(1.-smoothstep(.73,1.35,z));
     vec3 tint=mix(vec3(1.,.21,.054),vec3(.41,.45,1.),smoothstep(.25,1.,dot(mid.xz/rad,vec2(ray.z,-ray.x))));
     c+=tint*path*(.17+energy)*(.15*veil+1.48*body);
   }
   if(old.y*p.y<0.){
     vec3 contact=mix(old,p,old.y/(old.y-p.y));
     float radius=length(contact);
     if(radius>1.85&&radius<7.8){
       if(pass!=4){
         float alpha;
         vec3 color=disk(contact,ray,radius,passes,alpha);
         c+=light*alpha*color;
         light*=1.-alpha;
       }
       passes+=1.;
     }
   }
 }
 float vignette=1.-.54*smoothstep(.48,1.42,length(v));
 if(pass==4){
   c=vec3(.14,.47,.83)*exp(-nearest*.5)+vec3(.9,.33,.061)*passes*.52+
     vec3(.21,.67,.76)*exp(-abs(fract(nearest*4.)-.5)*25.)*(trapped?0.:1.);
   pixel=vec4(film(c*vignette),1.);
   return;
 }
 if(!trapped&&pass!=2){
   // Approximate the remaining weak deflection beyond the last step rather
   // than snapping the background stars when a ray takes one more step.
   float d=length(p);
   vec3 normal=p/d;
   float cosine=dot(ray,normal);
   vec3 tail=(normal-ray*cosine)*mass/(d*max(.5,1.+cosine));
   c+=light*sky(normalize(ray-tail));
 }
 float side=smoothstep(-.18,.19,v.x)*cos(latitude);
 vec3 rim=mix(vec3(1.,.25,.052),vec3(.74,.56,1.),side);
 float impact=length(cross(origin,normalize(-cam+v.x*right*.821+v.y*up*.821)));
 float glow=trapped?0.:exp(-abs(nearest-.92)*7.);
 c+=rim*light*glow*.094*energy;
 if(!raw){
   float ring=abs(impact-(.91+mass*1.15));
   float falloff=.36*exp(-ring*46.)+.051*exp(-ring*6.);
   c+=rim*light*(.67+side*.86)*falloff*energy;
 }
 pixel=vec4(film(c*vignette),1.);
}`
export function createEclipse(gl,field){return createStudy(gl,field,[{fragment}])}
