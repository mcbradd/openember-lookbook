import {rainSurface} from './redline-rain.js?v=1'
import {createSpace} from './space.js?v=8'
import {redlineMotion, motionGLSL, installMotion} from './redline-motion.js?v=5'
import {carLayer, roofContacts} from './redline-car.js?v=7'
import {fxLayers} from './redline-fx.js?v=6'
import {createExposure} from './redline-post.js?v=2'

// World coordinates are metres. The garage and the motorway are deliberately
// oblique to each other. All cameras, including the one below the road, use
// these same surfaces. The station of a fixture is its world x-coordinate.
const fixtures=`
// Fit all visible fixture centres together. The shallow longitudinal grade
// matters at the top of the frame when the camera lifts for the drift.
const vec3 apronNormal=vec3(-.4834386,0.,1.);
const float apronOffset=-14.56444;
const float railHeight=3.84;
float toFacade(vec3 eye,vec3 dir){
 float den=dot(dir,apronNormal);
 return den<-.00001?(apronOffset-dot(eye,apronNormal))/den:-1.;
}
float bayLight(float station){
 if(directed!=0)return .98;
 float circuit=floor((station+17.8)/12.);
 float fault=hash(circuit*13.+floor(1.9*time));
 return (.95+.05*hash(circuit*41.+floor(20.*time)))*(fault<.096?.31:1.);
}
// Distance to the centre line of the nearest finite light tube. The columns
// break the rail at the service bay and the expansion joint.
vec2 tube(vec3 p){
 float s=p.x;
 float center=s< -21.8?-24.03:s< -7.55?-20.11+2.774*clamp(floor((s+20.11)/2.774+.5),0.,4.):
   -5.854+2.16*max(0.,floor((s+5.854)/2.16+.5));
 if(center< -16.&&center> -22.)center-=.19;
 float halfWidth=s< -21.8?.752:s< -7.55?.93:.79;
 return vec2(max(0.,abs(s-center)-halfWidth),abs(p.y-railHeight+.00497*s));
}
vec3 panels(vec3 pos,vec3 ray){
 // Keep these radiances linear. Paint, glass and metal each apply their own
 // surface response. A reflected emitter remains on the original rail.
 vec3 sky=vec3(.036,.039,.047)*smoothstep(-.15,.91,ray.y);
 vec3 c=vec3(.0025,.0022,.003)+sky;
 float t=toFacade(pos,ray);
 vec3 hit=pos+t*ray;
 if(t>0.&&hit.x> -32.85&&hit.x<26.&&hit.y>0.&&hit.y<9.){
   float d=length(tube(hit));
   c*=.32;
   c+=vec3(1.,.004,.015)*bayLight(hit.x)*(.23*exp(-d*1.65)+1.76*exp(-sq(d*6.6)))*(.35+energy);
 }
 float ceiling=exp(-sq((ray.y-.56)*147.))+.27*exp(-sq((ray.y-.64)*176.));
 c+=vec3(.22,.24,.27)*ceiling*(.23+.77*smoothstep(-.6,.42,ray.x));
 c+=vec3(.61,.014,.03)*exp(-sq((ray.y-.105)*26.));
 if(directed==0){
   vec3 keyDir=normalize(vec3(.35+pointer.x*1.7,.53-.66*pointer.y,.88));
   c+=vec3(.79,.9,1.)*pow(sat(dot(ray,keyDir)),79.);
 }
 return c;
}
`

const location=`
const vec2 freeway=vec2(.8631,.505);
vec2 lane(vec2 p){return vec2(dot(p,vec2(freeway.y,-freeway.x)),dot(p,freeway));}
float slit(float x,float halfWidth,float aa){return 1.-smoothstep(halfWidth,halfWidth+aa,abs(x));}
float band(float x,float stepSize){return abs(fract(x/stepSize+.5)-.5)*stepSize;}
vec3 city(vec3 eye,vec3 ray){
 vec3 sunless=vec3(.006,.006,.009);
 float elevation=ray.y/max(.003,length(ray.xz));
 float mist=cloud(ray*vec3(10.,5.,10.)+vec3(time*.008,21.,5.));
 vec3 c=sunless*(.47+.88*mist);
 c+=vec3(.069,.071,.083)*sq(mist)*exp(-sq((elevation-.081)*9.));
 // Buildings on three cylindrical streets. Each street has its own radius
 // and footprint width so a dolly reveals previously hidden windows.
 for(int j=0;j<3;j++){
   float level=float(j);
   float dist=278.-level*89.;
   vec2 at=eye.xz+ray.xz*dist;
   float width=26.+level*11.;
   float block=atan(at.x,at.y)*width+13.*level;
   float id=floor(block)+level*71.;
   float top=.048+.143*pow(hash(id+411.),1.7)-.031*level;
   vec2 cell=vec2((fract(block)-.5)*12.,(eye.y+ray.y*dist)/dist*382.);
   float floorID=floor(cell.y);
   if(cell.y>.0&&cell.y<top*382.&&abs(cell.x)<4.9){
     float windows=hash(dot(floor(cell),vec2(41.,71.))+id*193.);
     float glow=smoothstep(.93,.999,windows)*smoothstep(12.,33.,cell.y);
     float line=1.-smoothstep(.13,.45,abs(fract(cell.y)-.46));
     float pane=1.-smoothstep(.12,.47,abs(fract(cell.x)-.5));
     c=vec3(.0054,.0054,.0063)*(1.18-level*.34+.28*hash(id+33.));
     c+=vec3(.14,.146,.17)*glow*line*pane*mix(.3,1.,hash(floorID+id));
     c+=vec3(.074,.005,.006)*exp(-sq((cell.y-top*382.+.92)*3.3)-sq((abs(cell.x)-3.3)*3.7));
     c+=vec3(.017,.017,.021)*sq(mist)*smoothstep(.03,.19,elevation);
   }
 }
 // Red lattice beacon above the nearest roof. Use the signed distance to
 // its vertical centre line instead of attaching the beacon to the image.
 vec2 axis=normalize(vec2(.76823,.64018));
 float d=(420.+dot(axis,eye.xz))/max(.001,-dot(axis,ray.xz));
 vec3 a=eye+ray*d;
 vec2 v=vec2(dot(a.xz,vec2(axis.y,-axis.x)),a.y);
 float crown=75.2-v.y;
 float r=max(0.,.076+.013*crown+.0035*sq(max(0.,crown-6.)));
 if(crown>0.&&crown<31.){
   float distance=abs(v.x)-r;
   float steps=exp(-sq((fract(crown*.231)-.5)*6.));
   float rib=exp(-sq(distance*4.2));
   float brace=step(.69,sin(crown*3.8+abs(v.x)*4.));
   if(distance<0.)c=vec3(.04,.014,.014)+vec3(.073,.003,.004)*brace;
   c+=vec3(.35,.002,.005)*rib+vec3(.31,.102,.09)*steps*slit(v.x,r,.3);
   c+=vec3(.021,.002,.003)*exp(-abs(v.x)*.58);
 }else if(crown>=31.&&abs(v.x)<6.2){
   c=vec3(.004,.0035,.005)+vec3(.085,.003,.004)*exp(-(crown-31.)*.94);
 }
 c+=vec3(.019,.003,.005)*exp(-abs(v.x)*.38-sq((crown-26.)*.083));
 c+=vec3(.067,.069,.078)*exp(-sq((elevation-.076)*19.))*sq(cloud(ray*vec3(42.,33.,43.)+time*.067));
 return c;
}
vec3 streetView(vec3 eye,vec3 dir,vec3 back){
 vec2 o=lane(eye.xz),r=lane(dir.xz);
 if(r.y>=-.45)return back;
 float height=dir.y/-r.y;
 vec3 c=back;
 // Overhead signs and a receding row of practical lights.
 float t=(-100.-o.y)/r.y;
 vec2 p=vec2(o.x+t*r.x,eye.y+t*dir.y);
 if(p.y>5.&&p.y<6.73&&abs(p.x)<8.2){
   c=vec3(.005,.005,.006);
   if(abs(p.x)<5.&&band(p.x,5.3)>.4)c+=vec3(.004,.006,.008);
 }
 if(p.y<6.8&&abs(abs(p.x)-7.9)<.115)c=vec3(.004);
 t=(-177.-o.y)/r.y;
 p=vec2(o.x+t*r.x,eye.y+t*dir.y);
 if(abs(p.x)<5.&&abs(p.y-5.2)<.56)
   c=vec3(.012,.072,.046)+vec3(.067,.131,.096)*slit(band(p.x,.97),.04,.11);
 // Crossing expressway, piers, parapet windows and lights on its soffit.
 float crossPlane=r.x+r.y;
 if(crossPlane<-.04){
   t=(-49.-o.x-o.y)/crossPlane;
   p=vec2(o.x+t*r.x,eye.y+t*dir.y);
   if(t>0.&&p.x<17.){
     float top=5.67+.026*p.x;
     float gap=top-p.y;
     if(gap>0.&&gap<1.75){
       c=vec3(.0035,.0033,.0041)*(.62+.49*hash(floor(p.x*5.)));
       c+=vec3(.014,.014,.016)*exp(-sq((gap-.05)*28.));
       if(gap<.57)c+=vec3(.0027)*slit(band(gap,.19),.024,.01);
     }
     // A train crosses above the concrete parapet. The dark sill and
     // carriage roof bracket the warm band of illuminated windows.
     float train=p.x-shotTime*8.65;
     if(gap<0.&&gap> -1.36&&train< -18.1&&train> -45.){
       c=vec3(.004,.004,.005);
       c+=vec3(.014)*exp(-sq((gap+1.27)*20.));
       c+=vec3(.59,.57,.549)*slit(gap+.82,.154,.058)*slit(band(train,.261),.077,.028)*
         smoothstep(.14,.28,band(train,2.22))*(.26+hash(floor(train*3.81)));
     }
     if(gap>1.74&&band(p.x-3.5,11.1)<.39+.31*exp(-sq((gap-1.74)*2.3)))c=vec3(.0017,.0016,.0023);
     vec2 bulb=vec2(band(p.x+.94,4.9),gap-1.72);
     c+=vec3(.63,.65,.71)*(exp(-sq(bulb.x*2.8)-sq(bulb.y*42.))+.055*exp(-dot(bulb,bulb)*2.1));
   }
 }
 // Low concrete wall behind the elevated road prevents the distant
 // buildings from reaching the asphalt.
 if(height<.058){
   float h=height*114.;
   c=mix(vec3(.003,.003,.004),c,smoothstep(.71,3.4,h));
 }
 // The slip road rises behind the shoulder of the motorway and meets
 // the crossing deck near the far end of the garage.
 t=(-63.-o.y)/r.y;
 p=vec2(o.x+t*r.x,eye.y+t*dir.y);
 float rise=1.17+.235*p.x;
 if(p.x> -3.7&&p.x<21.&&p.y<rise){
   float panel=band(p.x,1.29);
   float cap=rise-p.y;
   c=vec3(.0029,.0026,.0036)*(.76+.47*hash(floor(p.x*.775)));
   c+=vec3(.0058)*slit(cap-.51,.04,.021)+.005*slit(panel,.018,.028);
   c*=1.-.54*slit(cap-.39,.18,.035);
   vec2 bulb=vec2(max(0.,band(p.x-12.,8.74)-.13),cap-1.88);
   c+=vec3(.68,.69,.82)*(.94*exp(-dot(bulb,bulb)*186.)+.049*exp(-dot(bulb,bulb)*3.));
 }
 float haze=exp(-sq(height*21.));
 c+=vec3(.012,.011,.013)*haze*(.31+cloud(dir*18.+time*.034));
 // Light bounces under the median barrier and into the airborne water
 // along the approaching carriageway.
 c+=vec3(.011,.011,.013)*exp(-sq(height*12.))*smoothstep(.56,.92,-r.y);
 c+=vec3(.014,.014,.017)*sq(cloud(dir*vec3(33.,25.,36.)+.071*time))*smoothstep(0.,.08,height);
 return c;
}
vec3 roadside(vec3 ro,vec3 ray,float end,vec3 background){
 vec2 o=lane(ro.xz),v=lane(ray.xz);
 if(v.x>=-.0001)return background;
 float t=(-12.25-o.x)/v.x,z=o.y+t*v.y,y=ro.y+t*ray.y;
 if(t>0.&&t<end&&z< -4.3&&y<.91&&y>=0.){
   if(y<.16||abs(y-.43)<.068||abs(y-.81)<.09||band(z,1.32)<.069){
   float sweep=exp(-sq((z+101.-shotTime*4.8)*.039));
     vec3 metal=vec3(.0036,.003,.0038)+vec3(.089+.91*sweep)*exp(-sq(band(y-.88,.38)*22.));
     return mix(metal+(.119*sweep+.004*smoothstep(8.,63.,t)),background,smoothstep(46.,122.,t));
   }
 }
 t=(-14.6-o.x)/v.x;
 z=o.y+t*v.y;
 y=ro.y+t*ray.y;
 if(t>0.&&t<end&&z< -9.&&y>0.){
   float post=band(z,13.);
   if(post<.044&&y<4.85)return mix(vec3(.005),background,smoothstep(36.,78.,t));
   vec2 q=vec2(post,y-4.8);
   background+=vec3(.54,.49,.39)*(exp(-sq(q.x*5.)-sq(q.y*22.))+.035*exp(-dot(q,q)*2.));
 }
 return background;
}
// Use the same pair of headlamps for the car and its reflection, with an
// elongated response on the rough road. These distant sources subtend less
// than one pixel in the mirrored texture at most camera distances.
vec3 traffic(vec3 eye,vec3 dir,bool wet,float ripple){
 vec2 o=lane(eye.xz),r=lane(dir.xz);
 if(r.y>=-.5)return vec3(0.);
 vec3 c=vec3(0.);
 for(int i=0;i<3;i++){
   float f=float(i);
   // A nearer car draws level with the end of the central barrier.
   float z=i==0?-104.+shotTime*6.2:-72.-79.*f+shotTime*2.86;
   float t=(z-o.y)/r.y;
   float laneOffset=i==0?mix(7.13,9.13,smoothstep(7.92,9.56,shotTime)):i==1?3.06:.18;
   vec2 q=vec2(o.x+t*r.x+laneOffset,eye.y+t*dir.y);
   if(!wet&&abs(q.x)<1.14&&q.y<1.49-.31*smoothstep(.45,1.1,abs(q.x))&&q.y>0.){
      c+=vec3(.0045)+vec3(.018)*slit(q.y-1.25,.031,.064);
   }
   float above=q.y;
   q.x=abs(q.x)-.896;
   q.y+=wet?.81:(i==0?-.398:-.618);
   if(wet){
     q.y*=.093;
     q.x+=.253*ripple;
   }
   float horizon=wet?smoothstep(.69,1.21,-above):1.;
   float halo=exp(-dot(q,q)*3.85)+.154*exp(-dot(q,q)*.417);
   float hi=exp(-dot(q,q)*21.);
   c+=vec3(.98,.97,1.)*(4.42*hi+(wet?.37:.57)*halo)*horizon;
 }
 return c;
}
vec3 garageColor(vec3 p){
 float grime=cloud(p*vec3(6.,.7,3.));
 float wear=n(p*vec3(31.,2.,16.));
 if(p.y>5.03-.006*p.x){
   float shade=.005+.031*sq(grime)+.007*wear;
   shade+=.016*sq(cloud(p*vec3(.91,.24,.2)));
   shade*=.73+.27*smoothstep(.01,.068,band(p.x,1.58));
   if(p.y>7.01)shade*=.22;
   shade*=.5+.58*sq(sin(p.x*.715));
   shade*=.44+.61*n(vec3(p.x*17.,p.y*10.,4.));
   shade*=.74+.26*smoothstep(.007,.042,band(p.y,.815));
   shade+=.061*exp(-sq(band(p.x+6.2,8.91)*1.35))*(.39+grime)*(.32+.74*wear);
   return vec3(.93,.94,1.)*shade*1.56;
 }
 float col=band(p.x+7.57,14.4);
 vec2 rel=tube(p);
 float d=length(rel);
 float gain=bayLight(p.x)*(.35+energy);
 vec3 red=vec3(1.,.0018,.009);
 vec3 c=vec3(.0057,.0045,.0053)*(.6+grime);
 if(col<.536||p.x< -31.99){
   c+=vec3(.013,.011,.014)*sq(grime);
   c+=vec3(.043,.002,.004)*step(.046,mod(p.x+7.57,14.4));
   c*=.63+.55*grime;
   c*=.55+.48*smoothstep(.01,.051,band(p.y,.779));
 }else{
   c+=vec3(.002,.001,.002)*slit(band(p.x,.22),.006,.015);
   c+=vec3(.063,.002,.004)*exp(-sq((p.y-4.46)*22.))*slit(rel.x,.031,.011);
   vec2 tubePos=vec2(max(0.,band(p.x+3.68,7.2)-.10),p.y-2.89);
   c+=vec3(.51,.45,.43)*exp(-dot(tubePos,tubePos)*3400.);
 }
 float dirt=.66+.53*wear+.21*grime;
 c+=gain*red*dirt*(.03*exp(-d*.7)+.186*exp(-d*4.1)+.92*exp(-d*17.));
 c+=gain*vec3(1.,.26,.28)*1.52*(1.-smoothstep(.01,.049,d));
 c+=vec3(.025,.004,.006)*gain*exp(-sq((p.y-.77)*.79))*sq(grime);
 return c;
}
`

const road=rainSurface+`
// Invert the display curve used by the shared RGBA8 mirror before modulating
// by the water layer. Solve the positive branch of the quadratic in film().
vec3 unfilm(vec3 rgb){
 vec3 q=pow(rgb,vec3(1./.476));
 vec3 a=2.51-2.43*q,b=.03-.59*q;
 return (sqrt(b*b+.56*a*q)-b)/max(vec3(.0001),2.*a);
}
// Broaden the thin reflected emitters along the grazing axis. This lobe
// supplements a sub-pixel emitter even when a half-size mirror misses it.
vec3 wetLamps(vec3 eyePos,vec3 dir,float grain){
 vec3 r=vec3(0.);
 vec3 inCar=worldToCar(eyePos);
 float carRange=max(length(inCar.xz),.001);
 float lateralRatio=inCar.x/carRange;
 float sideView=smoothstep(.18,.59,abs(lateralRatio));
 float low=1.-smoothstep(.41,.85,eyePos.y);
 float pool=smoothstep(.17,.31,eyePos.y)*(1.-smoothstep(.48,.61,eyePos.y));
 float distant=smoothstep(8.,11.,carRange);
 // Resolve the white running strip and the stronger, downward-aimed
 // dipped beam together. Fit their apparent slopes in the car frame.
 float approach=pool*(1.-smoothstep(6.5,7.15,carRange));
 float running=approach*(1.-sat(lamp));
 float headOn=1.-smoothstep(.09,.4,abs(lateralRatio));
 vec2 along=normalize(dir.xz+vec2(1e-6)),crossDir=vec2(along.y,-along.x);
 float slope=dir.y/max(.001,length(dir.xz));
 for(int i=0;i<4;i++){
   float side=i%2==0?-1.:1.;
   bool front=i<2;
   float nz=front?1.:-1.;
   float facing=smoothstep(1.66,3.25,nz*inCar.z);
   if(facing<.01)continue;
   // The louver hides the return at each end from the road surface.
   float nearSide=smoothstep(-.7,1.4,side*inCar.x);
   vec3 p=carToWorld(front?vec3((.482-(.034+.073*distant)*nearSide)*side,.311,2.534):vec3(.293*side,.699,-2.458));
   vec3 b=carToWorld(front?vec3((.988+.079*sideView*(1.-nearSide))*side,.365,2.305):vec3(.99*side,.667,-2.353));
   float rake=sideView*(1.-nearSide);
   float skim=pool*smoothstep(.44,.75,abs(lateralRatio))*nearSide;
   if(front){
     // The black housing clips the luminous aperture differently at
     // the two ends. Offsets here are metres along the vehicle axle.
     float inner=.039566-.04709*approach-.01014*running+.00754*headOn+.032408*skim+.007085*pool+.041*distant-.01468*rake;
     float outer=-.048+.01128*running+.055982*pool-.037739*sideView+.00095*distant;
     p.xz+=axleBasis()[0].xz*side*inner;
     b.xz+=axleBasis()[0].xz*side*outer;
   }
   float u=dot(crossDir,p.xz-eyePos.xz),v=dot(crossDir,b.xz-eyePos.xz);
   float h=sat(u/(u-v+.00001));
   p=mix(p,b,h);
   float lengthToLight=dot(p.xz-eyePos.xz,along);
   if(lengthToLight<.15)continue;
   // Fine facets scatter the edges of the light pool. Keep the broad
   // lobe centered on the projected guide and vary the narrower return.
   float sideError=mix(u,v,h)/lengthToLight;
   sideError+=.0014*(grain-.7)*(.2+low);
   float dy=slope+(eyePos.y+p.y)/lengthToLight;
   float blur=.0044+.0168/(.76+eyePos.y);
   if(front){
     float bank=mix(.023,.004,nearSide);
     float glancing=sideView*nearSide;
     dy-=.005+pool*(bank-.005)+.003*sideView*(1.-pool);
     dy-=.014*glancing*smoothstep(.45,.68,-lateralRatio);
     blur+=pool*(.0077+.002*glancing);
     blur+=.003*exp(-sq((eyePos.y-.75)*6.1));
     blur+=.009*sideView*smoothstep(1.17,1.46,eyePos.y);
     // The linear footprint grows with distance. A steep viewing ray
     // sees the bottom of the louver reflected by a smaller wet patch.
     blur*=1.-.31*smoothstep(.81,1.14,eyePos.y)*(1.-distant);
     blur+=.004*distant;
     // The effective vertical roughness is different along the rut
     // and across it. Keep the lobe aligned with the sloped light guide.
     blur+=.002*pool*nearSide;
     blur*=exp(-.03+.1771*pool-.15804*running-.24555*skim);
     dy-=.001285-.000219*pool-.00211*distant*sideView+.00044*headOn*pool;
     dy+=.006944*running+.002025*skim+.016699*approach*sat(lamp);
     dy-=(2.*h-1.)*(-.003+.006377*pool+.008246*rake);
     sideError-=(.00045+.000651*approach)*side*clamp(dy/blur,-2.,2.);
   }else{
     // The rear guide is wider and higher than the running lights.
     dy+=.001745+.005078*lateralRatio;
     sideError+=.00254+.003877*lateralRatio;
     blur*=1.102;
   }
   float spot=exp(-sq(sideError*(front?407.7:358.))-sq(dy/blur));
   spot+=.021*exp(-sq(sideError*61.)-sq(dy*.39/blur));
   float relief=grain;
   float power=front?.76+.18*lamp:1.42+1.34*brake;
   if(front){
     power*=mix(1.,.346+.53*lamp,low);
     power*=1.-.17*sideView*nearSide*pool;
     power*=1.-.32*smoothstep(1.,1.35,eyePos.y);
     power*=1.+.37*exp(-sq((eyePos.y-.81)*6.9));
     float scatter=low*sideView*smoothstep(6.56,6.97,carRange);
     power*=1.+mix(1.21,1.81,nearSide)*scatter*(1.-smoothstep(.58,.72,eyePos.y));
     power*=1.-.62*distant*(1.-smoothstep(.84,1.2,eyePos.y));
     power*=1.-.24*distant*sideView*smoothstep(1.14,1.53,eyePos.y);
     power*=1.+1.87*pool*(1.-smoothstep(-.72,-.11,lateralRatio))+.58*(1.-sideView);
     power*=1.+.22*sideView*distant;
     power*=1.-.60*smoothstep(.53,.64,lateralRatio)*(1.-pool);
     power*=1.+.22*sideView*smoothstep(1.17,1.46,eyePos.y);
     power*=exp(-.073+.099*pool+.244*sideView-.079*distant+.17632*running-.8183*skim+.2738*headOn*distant);
     relief=mix(grain,.76,.4661+.24124*pool-.42875*running);
     spot*=mix(1.,smoothstep(.03,.5,spot),running);
   }else{
     // The broad pink return on the pavement comes from light scattered
     // by the water mist. The narrower core stays coupled to the brake.
     power*=exp(.694+1.111*lateralRatio);
     relief=mix(relief,.79,.94);
     float spill=exp(-sq(sideError*18.)-sq(dy*16.)-.296+1.315*lateralRatio);
     r+=vec3(.086,.045,.059)*facing*spill;
   }
   r+=facing*spot*power*relief*(front?vec3(.78,.84,1.):vec3(1.,.00365,.0163));
 }
 return r;
}
vec3 wetNeon(vec3 pos,vec3 dir,float fleck,float variation){
 float t=toFacade(pos,dir);
 if(t<0.)return vec3(0.);
 vec3 p=pos+t*dir;
 if(p.x< -32.8||p.x>25.)return vec3(0.);
 // Broken pools extend toward the eye along the axis of the specular
 // lobe. Keep the gaps between adjacent fixtures visible in the water.
 p.y=-p.y+variation*.16;
 p.x+=fleck*.18;
 // A small cross-slope in the water sends the reflection toward the
 // inside of the apron, most visibly in the far row of lamps.
 p.x+=.44*(1.-smoothstep(-6.76,-3.85,p.x));
 float floorLight=smoothstep(.72,1.84,pos.y);
 float narrow=1.-smoothstep(.46,.65,pos.y);
 p.x+=mix(.2273,-.061,narrow)-.946*floorLight;
 vec2 tubeDistance=tube(p);
 // The wet asphalt is brushed along the lane. A high eye sees the wider
 // longitudinal lobe, while a low eye catches the nearer narrow strips.
 float centerHeight=3.873+.4093*floorLight-.58*narrow;
 float width=(.86+.28*floorLight)*exp(.037+.26*narrow+.109*floorLight);
 float lum=exp(-sq((p.y-centerHeight)/width));
 float depth=1.-smoothstep(3.468,5.088,p.y+fleck*.51);
 float edge=exp(-sq(tubeDistance.x*9.1));
 // Two breaks in the lower housing become visible at shallow angles
 // when the water catches the light below the primary tube.
 float crack=slit(p.x+3.32,.36,.16)+slit(p.x+4.81,.23,.32);
 float shift=1.-smoothstep(-5.26,-4.41,p.x);
 edge*=1.-narrow*clamp(crack+shift,0.,1.)*.99;
 edge+=narrow*(.58*slit(p.x+2.74,.132,.156)+.74*slit(p.x+2.13,.26,.16));
 float front=smoothstep(-23.,-4.,p.x);
 float gain=bayLight(p.x)*(.35+energy);
 float near=.251+.039*front+.836*smoothstep(-7.8,-6.93,p.x);
 gain*=exp(.038-.34*narrow-.324*floorLight);
 near*=mix(1.,1.49,narrow);
 float far=1.17+.61*front;
 float spill=.1086*exp(-tubeDistance.y*.93);
 vec3 tint=mix(vec3(1.,.05,.0805),vec3(1.,.0119,.01867),narrow);
 return tint*(edge*lum+spill)*gain*mix(near,far,floorLight)*depth;
}
vec3 wetBridge(vec3 pos,vec3 dir,float grain){
 // Distant service lights have little parallax. The lamp under the flyover
 // is visible in the water even when the bridge passes above the view.
 vec2 view=normalize(-dir.xz+vec2(.0001));
 float azimuth=atan(view.x,view.y);
 float d=azimuth-.783;
 float streak=exp(-sq(d*92.))+.098*exp(-sq(d*34.));
 float height=dir.y/max(.0001,length(dir.xz));
 float first=exp(-sq((height+.147)*11.));
 float second=exp(-sq((height+.304)*11.));
 float back=exp(-sq((height+.063)*24.));
 float signal=exp(-sq((azimuth-.821)*147.))+.31*exp(-sq((azimuth-.869)*191.));
 float marker=exp(-sq((azimuth-.782)*115.))+exp(-sq((azimuth-.819)*248.));
 float high=smoothstep(.6,1.28,pos.y);
 vec3 c=vec3(.91,.922,1.)*streak*mix(.017*first,.19*(first+.37*second),high);
 c+=vec3(.22,.006,.019)*(signal*back+.33*marker*first);
 return c*grain;
}
float paintLines(vec2 local){
 float s=local.x,z=local.y;
 float aa=clamp(fwidth(s),.01,.125);
 float mainLine=slit(s-5.55,.048,aa)+slit(s+9.34,.033,aa);
 float dashed=slit(s-8.14,.051,aa)*slit(band(z,5.2),1.2,.018);
 float divider=max(s+9.34,0.);
 float laneMark=slit(s-.06,.047,.018)*slit(band(z,4.8),1.42,.015);
 float taper=z+6.8+divider*1.8;
 float hatch=slit(band(z+s*.56,1.61),.036,clamp(fwidth(z+s*.56),.02,.262));
 if(z< -6.8&&s> -9.34&&s<.06&&taper<0.&&z> -23.7)mainLine+=hatch;
 mainLine+=slit(taper,.106,.02)*step(-9.34,s)*step(s,.06);
 if(z< -23.57)mainLine+=laneMark;
 return sat(mainLine+dashed)*(1.-smoothstep(-5.7,-3.8,z))*smoothstep(-50.,-24.,z);
}
vec3 roadColor(sampler2D wet,vec3 p,vec3 eyePos,vec3 dir,vec2 uv){
 float range=length(p-eyePos);
 float rim=1.-sat(-dir.y);
 float damp=cloud(p*vec3(2.65,1.,2.15));
 // Very fine relief breaks the reflection into irregular horizontal facets.
 // Both the illumination and the perturbed mirror use this same field.
 vec3 detail=p*vec3(89.,1.,121.);
 float grit=n(detail)-.5;
 float grain=n(p*vec3(147.,2.,153.))-.5;
 float ripple=n(p*vec3(14.,1.,33.))-.5;
 vec2 roadUV=lane(p.xz);
 float spreadBand=n(vec3(roadUV*vec2(6.5,74.),13.))-.5;
 float wetSpot=n(vec3(roadUV*vec2(3.2,19.),5.))-.5;
 float roughness=(.4*grit+.37*grain+.32*ripple+.87*spreadBand);
 float rough=smoothstep(.53,1.15,eyePos.y);
 float micro=clamp(.74+(2.78-rough*1.49)*roughness+(2.34-rough*1.11)*wetSpot,.003,2.6);
 float gritLight=clamp(1.+1.72*grain+1.44*grit+.47*ripple,.029,2.45);
 gritLight=mix(1.08,gritLight,.26+.67*rough);
 micro*=gritLight;
 vec2 bump=vec2(.0045*(grit+ripple*.43),.0186*roughness+.024*(damp-.5));
 float a=max(.01,-dir.y);
 float gloss=smoothstep(0.,.6,rim);
 float spread=.006+min(.032,.28*a);
 vec3 wave=vec3(0.);
 float beam=0.;
 if(directed==0&&amount>0.){
   wave=rainWave(p,range)*smoothstep(.21,.59,damp);
   beam=inBeam(p)*lamp;
   vec2 side=normalize(vec2(dir.z,-dir.x)+vec2(.00001));
   bump+=vec2(.035*dot(wave.xy,side),.12*dot(wave.xy,dir.xz));
   micro*=max(.14,1.+3.2*dot(wave.xy,dir.xz));
 }
 vec2 ref=uv+bump*(.55+gloss*.61);
 vec2 delta=vec2(.00073,spread*(.71+.58*grit));
 vec3 reflected=unfilm(texture(wet,ref).rgb)*.46;
 reflected+=.27*unfilm(texture(wet,ref+delta).rgb);
 reflected+=.27*unfilm(texture(wet,ref-delta).rgb);
 vec3 local=worldToAxle(p);
 // The long undertray blocks most of the sky. Soften its shadow around
 // the ends, then resolve the four narrower contact patches separately.
 vec2 end=abs(local.xz)-vec2(.84,2.17);
 float tray=length(max(end,vec2(0.)) * vec2(1.,.75))+min(max(end.x,end.y),0.)-.283;
 float contact=smoothstep(-.02,.38,tray);
 float shadow=smoothstep(-.14,1.3,max(0.,tray));
 vec2 offset=local.xz-(2.*step(vec2(0.),local.xz)-1.)*vec2(.982,1.64);
 if(local.z>0.)offset=turn(local.x>0.?wheelSteer.x:wheelSteer.y)*offset;
 float tire=length(offset*vec2(1.,.61));
 float mask=mix(.008,1.,contact)*(.11+.89*shadow)*smoothstep(.085,.326,tire);
 float coat=(.035+.241*rim*rim)*(.24+.93*damp);
 vec3 c=vec3(.0022,.00192,.00262)*(.23+damp+.46*grit);
 float surface=cloud(p*vec3(1.99,1.,3.54));
 float pool=clamp(.44+2.21*(damp-.37)+1.96*(surface-.51)+.62*wetSpot,.025,1.);
 if(directed==0){
   vec3 scatter=vec3(.64,.8,1.)*(.14*beam+.135*wave.z*(.52+2.8*beam));
   c+=scatter*pool*(.24+.76*micro);
 }
 c+=reflected*coat*micro*mix(.21,.72,pool);
 float fleck=clamp(micro+.59*grain-.018,0.,2.8);
 float raised=1.-smoothstep(.53,1.07,eyePos.y);
 c+=wetLamps(eyePos,dir,mix(micro,fleck,.68*raised))*(.37+.72*pool);
 // A row of tubes illuminates many facets at once, so it has a
 // steadier return than a single vehicle lamp. Keep live rain breakup.
 float liquid=.64+.32*grain+.67*wetSpot;
 if(directed==0)liquid*=max(.14,1.+3.2*dot(wave.xy,dir.xz));
 c+=wetNeon(eyePos,dir,roughness,wetSpot)*liquid;
 c+=wetBridge(eyePos,dir,micro);
 c+=traffic(eyePos,dir,true,roughness)*mix(.16,.67,micro);
 c+=vec3(.055,.053,.053)*paintLines(roadUV)*(.94+.72*grit)*smoothstep(.019,.042,-dir.y);
 // Low fog and its reflection are strongest against the lights in the
 // distance. Projected rails retain their thickness where they meet it.
 float barrier=slit(roadUV.x+12.21,.14,.053)*smoothstep(3.9,6.,-roadUV.y);
 c+=barrier*vec3(.068,.063,.068);
 c*=mix(.012,1.,mask);
 // Low-lying vapor softens the horizon, leaving the near asphalt dark.
 float haze=smoothstep(19.,105.,range);
 c+=vec3(.006,.006,.007)*haze;
 // Diffuse light in vapor just above the pavement. Let the rubber tracks
 // break its reflection in the water during the overhead view.
 float air=smoothstep(2.16,7.,range)*smoothstep(.73,2.06,eyePos.y);
 // The broad lobe is reflected from damp pavement. Attenuate it under
 // the chassis too, or it paints a milky edge right across the tires.
 float bodyLight=smoothstep(-.096,.824,tray);
 float wheelLight=smoothstep(.122,.518,tire);
 float ambient=mix(.004,1.,bodyLight*wheelLight);
 c+=vec3(.028,.019,.021)*air*(.78+.41*damp)*ambient;
 // Older, water-filled circular ruts in the drift apron. These are a
 // permanent road detail beneath the fresh four moving contact ribbons.
 vec2 rut=p.xz-vec2(-2.36,2.95);
 float ring=length(vec2(dot(rut,vec2(.736,-.736)),dot(rut,vec2(.674,.674))));
 ring+=.013*grit+.026*wetSpot;
 float grooves=slit(band(ring-3.35,.47),.061,.063)*smoothstep(2.92,3.36,ring)*(1.-smoothstep(4.85,5.,ring));
 float wheelPath=slit(band(ring-4.72,.47),.087,.083)*smoothstep(4.84,5.06,ring)*(1.-smoothstep(5.69,5.99,ring));
 grooves=max(grooves,wheelPath*.51);
 // Grazing reflections straddle the shallow grooves. Higher viewing
 // angles resolve the gaps in the water along the old tire paths.
 grooves*=.018+.94*smoothstep(.78,1.26,eyePos.y)*smoothstep(.061,.168,-dir.y);
 float shadowCut=smoothstep(.068,.32,c.r);
 float rutStrength=1.-.716*smoothstep(.02,.32,c.r-c.g)*smoothstep(1.55,2.15,eyePos.y);
 c*=1.-grooves*rutStrength*clamp((.32+.21*ripple+.87*shadowCut)*(.67+.63*damp),.085,.89);
 // Scattered light in the low layer is in front of both the older ruts
 // and the contact shadows. Only the road receives the reflected lobe.
 c+=vec3(.010,.0064,.0078)*air*(.079+.921*sqrt(ambient));
 return c;
}
`

const backdrop=motionGLSL+fixtures+location+road+`
uniform sampler2D reflection;
out vec4 pixel;
void main(){
 if(pass==5||pass==6){pixel=vec4(0.,0.,0.,1.);return;}
 vec2 uv=gl_FragCoord.xy/resolution;
 vec3 dir=basis()*normalize(vec3((uv-center())*frame(),-lens()));
 if(mirrored==1)dir.y=-dir.y;
 vec3 ro=camera();
 float ground=dir.y<-.00001&&mirrored==0?-ro.y/dir.y:1e6;
 float wall=toFacade(ro,dir);
 vec3 p=ro+dir*wall;
 bool faced=wall>0.&&wall<ground&&p.x> -32.85&&p.x<26.&&p.y<12.6;
 if(before()||pass==4){
   pixel=vec4(film(vec3(ground<1e5&&!faced?.015:.027)),1.);return;
 }
 vec3 color;
 if(!faced&&ground<1e5){
   color=roadColor(reflection,ro+dir*ground,ro,dir,uv);
   if(ground>31.){
     color+=traffic(ro,dir,false,0.)*smoothstep(31.,74.,ground);
     color=mix(color,streetView(ro,dir,city(ro,dir))+traffic(ro,dir,false,0.),smoothstep(64.,215.,ground));
   }
 }else if(faced){
   color=garageColor(p);
 }else{
   color=streetView(ro,dir,city(ro,dir))+traffic(ro,dir,false,0.);
 }
 color=roadside(ro,dir,faced?wall:ground,color);
 float mist=cloud(dir*vec3(17.,16.,23.)+vec3(.034*time,0.,0.));
 // Diffusion through the thin, suspended mist at long distances obscures
 // the angular boundary between the road and the bottom of the skyline.
 float distant=exp(-sq((dir.y+.003)*56.))*(faced?.067:1.);
 color=mix(color,vec3(.014,.012,.016)*(.57+mist),.59*distant);
 float falloff=exp(-sq((dir.y+.003)*16.))*(faced?.4:smoothstep(4.,28.,ground));
 color+=vec3(.057,.056,.061)*falloff*sq(mist);
 if(pass==2)color*=.106;
 pixel=vec4(film(color),1.);
}
`

// Contact ribbons are anchored at fixed instants rather than at offsets
// from a moving clock. No per-pixel walk through the pose history is needed.
const rubberVertex=motionGLSL+`
out vec2 mark;
out float fade;
vec2 contactPoint(float t,vec2 axle){
 vec4 pose=history(t);
 return pose.xy+turn(-pose.z)*axle;
}
void main(){
 int wheel=gl_InstanceID;
 float side=wheel%2==0?1.:-1.;
 vec2 axle=vec2(side*.982,wheel<2?1.64:-1.64);
 int row=gl_VertexID/2;
 float edge=gl_VertexID%2==0?-1.:1.;
 float t=max(0.,shotTime-(floor(shotTime*24.)+1.-float(row))/24.);
 vec4 pose=history(t);
 vec2 p=contactPoint(t,axle);
 vec2 n=contactPoint(max(t-.011,0.),axle)-contactPoint(t+.011,axle);
 float speed=length(n);
 vec2 right=vec2(n.y,-n.x)/max(.00001,speed);
 p+=edge*right*(wheel<2?.117:.139);
 mark=vec2(edge,pose.x+pose.y);
 fade=pose.w*smoothstep(.001,.013,speed)*(1.-smoothstep(1.4,6.1,t))*(wheel<2?.128:.27);
 fade*=1.-smoothstep(12.3,14.84,shotTime);
 gl_Position=project(vec3(p.x,.001,p.y));
}
`
const rubberFragment=`
in vec2 mark;
in float fade;
out vec4 pixel;
void main(){
 if(before())discard;
 float track=(1.-smoothstep(.72,1.,abs(mark.x)))*(.82+.12*cos(mark.x*27.));
 pixel=vec4(.008,.007,.011,track*fade*mix(.47,1.,n(vec3(mark*vec2(9.,8.),1.))));
}
`
const rubber={vertex:rubberVertex,fragment:rubberFragment,draw(gl,small,pass,u,motion){
 if(!motion.directed||pass===1||pass===4||pass>=5)return
 gl.disable(gl.DEPTH_TEST)
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.depthMask(false)
 gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*(Math.min(207,Math.floor(24*motion.shotTime))+2),4)
 gl.disable(gl.BLEND)
 gl.depthMask(true)
}}

export function createRedline(gl,field){
 const car=carLayer(gl,motionGLSL,fixtures)
 const effects=fxLayers(gl,motionGLSL,fixtures,roofContacts(512),car)
 let motion
 const layers=[{fragment:backdrop,reflect:true},rubber,car,...effects].map(layer=>({
   ...layer,draw(gl,small,pass,u){
     installMotion(gl,u,motion)
     if(layer.draw)layer.draw(gl,small,pass,u,motion)
     else gl.drawArrays(gl.TRIANGLES,0,3)
   }
 }))
 const render=createSpace(gl,field,layers)
 const expose=createExposure(gl)
 return (time,x,y,pass,energy,controls={})=>{
   const {shot=-1,tap}=controls
   const directed=shot>=0
   function sample(at,view,sampleX=0,sampleY=0){
     motion=redlineMotion(directed?at:0)
     motion.directed=directed
     motion.sampleX=sampleX
     motion.sampleY=sampleY
     const clock=directed?motion.shotTime:time
     if(tap&&clock>=tap.time)motion.lamp=Math.max(motion.lamp,3*Math.exp(-5*(clock-tap.time)))
     render(clock,x,y,view,energy,controls)
   }
   if(pass!==0&&pass!==3)return sample(shot,pass)
   expose(shot,(at,sx,sy)=>sample(at,0,sx,sy))
   // Resolve the entire lit exposure before clipping the clay layer. The
   // right side therefore has exactly the same neighbours as pass zero.
   if(pass===3){
     gl.enable(gl.SCISSOR_TEST)
     gl.scissor(0,0,Math.round((controls.split??.5)*gl.drawingBufferWidth),gl.drawingBufferHeight)
     try{sample(shot,1)}finally{gl.disable(gl.SCISSOR_TEST)}
   }
 }
}
