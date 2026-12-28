import {createSpace} from './space.js?v=8'
import {redlineMotion, motionGLSL, installMotion} from './redline-motion.js?v=1'
import {carLayer, roofContacts} from './redline-car.js?v=1'
import {fxLayers} from './redline-fx.js?v=1'
import {createExposure} from './redline-post.js?v=1'

// World coordinates are metres. The garage and the motorway are deliberately
// oblique to each other. All cameras, including the one below the road, use
// these same surfaces. The station of a fixture is its world x-coordinate.
const fixtures=`
// Fit all visible fixture centres together. The shallow longitudinal grade
// matters at the top of the frame when the camera lifts for the drift.
const vec3 apronNormal=vec3(-.4834386,0.,1.);
const float apronOffset=-14.56444;
const float railHeight=3.911;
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
 float center=s< -21.8?-23.645:s< -7.55?-19.98+2.711*clamp(floor((s+19.98)/2.711+.5),0.,4.):
   -5.91+2.174*max(0.,floor((s+5.91)/2.174+.5));
 float halfWidth=s< -21.8?.752:s< -7.55?.93:.79;
 return vec2(max(0.,abs(s-center)-halfWidth),abs(p.y-railHeight+.00972*s));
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
 float crown=76.4-v.y;
 float r=max(0.,.076+.013*crown+.0045*sq(max(0.,crown-6.)));
 if(crown>0.&&crown<31.){
   float distance=abs(v.x)-r;
   float steps=exp(-sq((fract(crown*.231)-.5)*6.));
   float rib=exp(-sq(distance*4.2));
   float brace=step(.69,sin(crown*3.8+abs(v.x)*4.));
   if(distance<0.)c=vec3(.04,.014,.014)+vec3(.073,.003,.004)*brace;
   c+=vec3(.21,.002,.005)*rib+vec3(.21,.076,.064)*steps*slit(v.x,r,.3);
   c+=vec3(.021,.002,.003)*exp(-abs(v.x)*.58);
 }else if(crown>=31.&&abs(v.x)<6.2){
   c=vec3(.004,.0035,.005)+vec3(.085,.003,.004)*exp(-(crown-31.)*.94);
 }
 c+=vec3(.019,.003,.005)*exp(-abs(v.x)*.38-sq((crown-26.)*.083));
 c+=vec3(.053,.056,.06)*exp(-sq((elevation-.076)*23.))*sq(cloud(ray*vec3(42.,33.,43.)+time*.067));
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
     float top=6.18;
     float gap=top-p.y;
     if(gap>0.&&gap<1.75){
       c=vec3(.0035,.0033,.0041)*(.62+.49*hash(floor(p.x*5.)));
       c+=vec3(.014,.014,.016)*exp(-sq((gap-.05)*28.));
       if(gap<.57)c+=vec3(.0027)*slit(band(gap,.19),.024,.01);
       if(gap>.072&&gap<.413&&p.x<9.5&&p.x<shotTime*5.6-8.&&p.x>shotTime*5.6-37.){
         float train=p.x-time*1.68;
         c+=vec3(.27,.266,.248)*slit(band(train,.211),.051,.038)*smoothstep(.19,.31,band(train,2.22))*(.21+hash(floor(train*4.7)));
       }
     }
     if(p.y<4.61&&band(p.x-3.5,11.1)<.35+.21*smoothstep(3.88,4.62,p.y))c=vec3(.0017,.0016,.0023);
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
 float haze=exp(-sq(height*21.));
 c+=vec3(.012,.011,.013)*haze*(.31+cloud(dir*18.+time*.034));
 // Light bounces under the median barrier and into the airborne water
 // along the approaching carriageway.
 c+=vec3(.011,.011,.013)*exp(-sq(height*12.))*smoothstep(.56,.92,-r.y);
 return c;
}
vec3 roadside(vec3 ro,vec3 ray,float end,vec3 background){
 vec2 o=lane(ro.xz),v=lane(ray.xz);
 if(v.x>=-.0001)return background;
 float t=(-12.25-o.x)/v.x,z=o.y+t*v.y,y=ro.y+t*ray.y;
 if(t>0.&&t<end&&z< -4.3&&y<.91&&y>=0.){
   if(y<.16||abs(y-.43)<.068||abs(y-.81)<.09||band(z,1.32)<.069){
     float sweep=exp(-sq((z+108.-shotTime*5.1)*.039));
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
   float z=i==0?-108.+shotTime*5.1:-72.-86.*f+shotTime*3.2;
   float t=(z-o.y)/r.y;
   vec2 q=vec2(o.x+t*r.x+(i==0?8.72:i==1?3.06:.18),eye.y+t*dir.y);
   if(!wet&&abs(q.x)<1.1&&q.y<1.43&&q.y>0.)c+=vec3(.0035);
   q.x=abs(q.x)-.79;
   q.y+=wet?.78:-.78;
   if(wet){
     q.y*=.225;
     q.x+=.174*ripple;
   }
   float halo=exp(-dot(q,q)*1.45)+.19*exp(-dot(q,q)*.115);
   float hi=exp(-dot(q,q)*15.2);
   c+=vec3(.98,.97,1.)*(2.93*hi+(wet?.089:.39)*halo);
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
 vec3 c=vec3(.0047,.0025,.0038)*(.55+grime);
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
 c+=gain*red*(.021*exp(-d*.7)+.184*exp(-d*4.6)+1.14*exp(-d*17.));
 c+=gain*vec3(1.,.201,.236)*1.74*(1.-smoothstep(.011,.051,d));
 c+=vec3(.025,.004,.006)*gain*exp(-sq((p.y-.77)*.79))*sq(grime);
 return c;
}
`

const road=`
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
 vec2 along=normalize(dir.xz+vec2(1e-6)),crossDir=vec2(along.y,-along.x);
 float slope=dir.y/length(dir.xz);
 for(int i=0;i<4;i++){
   float side=i%2==0?-1.:1.;
   bool front=i<2;
   float nz=front?1.:-1.;
   float facing=smoothstep(1.66,3.25,nz*inCar.z);
   if(facing<.01)continue;
   vec3 p=carToWorld(front?vec3(.437*side,.311,2.534):vec3(.293*side,.699,-2.458));
   vec3 b=carToWorld(front?vec3(1.026*side,.365,2.305):vec3(.99*side,.667,-2.353));
   float u=dot(crossDir,p.xz-eyePos.xz),v=dot(crossDir,b.xz-eyePos.xz);
   float h=sat(u/(u-v+.00001));
   p=mix(p,b,h);
   float lengthToLight=dot(p.xz-eyePos.xz,along);
   if(lengthToLight<.15)continue;
   float sideError=mix(u,v,h)/lengthToLight;
   float dy=slope+(eyePos.y+p.y)/lengthToLight;
   float blur=.0055+.029/(.96+eyePos.y);
   // Water collects in the inner ruts. Their broader response lifts the
   // strip reflected below the outer front corner at the low camera.
   if(front&&side>0.)blur+=.014*smoothstep(.24,.49,eyePos.y)*(1.-smoothstep(.5,.85,eyePos.y));
   float spot=exp(-sq(sideError*186.)-sq(dy/blur));
   spot+=.023*exp(-sq(sideError*39.)-sq(dy*.39/blur));
   float power=front?.83+.28*lamp:.65+.71*brake;
   r+=facing*spot*power*grain*(front?vec3(.78,.84,1.):vec3(1.,.001,.017));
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
 p.y=-p.y+variation*.15;
 p.x+=fleck*.17;
 vec2 tubeDistance=tube(p);
 float floorLight=smoothstep(.72,1.84,pos.y);
 // The wet asphalt is brushed along the lane. A high eye sees the wider
 // longitudinal lobe, while a low eye catches the nearer narrow strips.
 float lum=exp(-sq(tubeDistance.y/(1.924+.45*floorLight)));
 float edge=exp(-sq(tubeDistance.x*6.74));
 float front=smoothstep(-23.,-4.,p.x);
 float gain=bayLight(p.x)*(.35+energy);
 float near=.031+.112*front+.72*smoothstep(-9.,-3.,p.x);
 float far=.47+.18*front;
 float spill=.121*exp(-tubeDistance.y*.71);
 return vec3(1.,.011,.031)*(edge*lum+spill)*gain*mix(near,far,floorLight);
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
 float micro=clamp(.77+(2.25-rough*1.24)*roughness+(1.64-rough*.86)*wetSpot,.013,2.6);
 vec2 bump=vec2(.0045*(grit+ripple*.43),.0186*roughness+.024*(damp-.5));
 float a=max(.01,-dir.y);
 float gloss=smoothstep(0.,.6,rim);
 float spread=.006+min(.032,.28*a);
 vec2 ref=uv+bump*(.55+gloss*.61);
 vec2 delta=vec2(.00073,spread*(.71+.58*grit));
 vec3 reflected=unfilm(texture(wet,ref).rgb)*.46;
 reflected+=.27*unfilm(texture(wet,ref+delta).rgb);
 reflected+=.27*unfilm(texture(wet,ref-delta).rgb);
 vec3 local=worldToCar(p);
 vec2 edge=abs(local.xz)-vec2(1.115,2.54);
 float contact=smoothstep(-.02,.38,max(edge.x,edge.y));
 float shadow=smoothstep(-.14,1.3,length(max(edge,vec2(0.))));
 float tire=length(abs(local.xz)-vec2(.982,1.64));
 float mask=mix(.008,1.,contact)*(.11+.89*shadow)*smoothstep(.085,.326,tire);
 float coat=(.035+.241*rim*rim)*(.24+.93*damp);
 vec3 c=vec3(.0022,.00192,.00262)*(.23+damp+.46*grit);
 c+=reflected*coat*micro;
 c+=wetLamps(eyePos,dir,micro)*(.26+.77*damp);
 c+=wetNeon(eyePos,dir,roughness,wetSpot)*micro;
 c+=wetBridge(eyePos,dir,micro);
 c+=traffic(eyePos,dir,true,roughness)*mix(.16,.67,micro);
 c+=vec3(.086,.081,.079)*paintLines(roadUV)*(.94+.72*grit)*smoothstep(.019,.042,-dir.y);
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
 float air=smoothstep(3.7,8.,range)*smoothstep(.98,2.06,eyePos.y);
 c+=vec3(.027,.021,.024)*air*(.78+.41*damp);
 // Older, water-filled circular ruts in the drift apron. These are a
 // permanent road detail beneath the fresh four moving contact ribbons.
 float ring=length(p.xz-vec2(-3.86,-1.61));
 float grooves=slit(band(ring-3.35,.47),.06,.059)*smoothstep(3.03,3.21,ring)*(1.-smoothstep(4.85,5.,ring));
 c*=1.-grooves*(.38+.23*ripple);
 // Scattered light in the low layer is in front of both the older ruts
 // and the contact shadows. Only the road receives the reflected lobe.
 c+=vec3(.007,.0065,.0073)*air;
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
     color=mix(color,streetView(ro,dir,city(ro,dir))+traffic(ro,dir,false,0.),smoothstep(108.,610.,ground));
   }
 }else if(faced){
   color=garageColor(p);
 }else{
   color=streetView(ro,dir,city(ro,dir))+traffic(ro,dir,false,0.);
 }
 color=roadside(ro,dir,faced?wall:ground,color);
 float mist=cloud(dir*vec3(17.,16.,23.)+vec3(.034*time,0.,0.));
 float falloff=exp(-sq((dir.y+.003)*16.))*(faced?.4:smoothstep(4.,28.,ground));
 color+=vec3(.037,.033,.037)*falloff*sq(mist);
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
   function sample(at,view){
     motion=redlineMotion(directed?at:0)
     motion.directed=directed
     const clock=directed?motion.shotTime:time
     if(tap&&clock>=tap.time)motion.lamp=Math.max(motion.lamp,3*Math.exp(-5*(clock-tap.time)))
     render(clock,x,y,view,energy,controls)
   }
   if(pass!==0&&pass!==3)return sample(shot,pass)
   expose(shot,at=>sample(at,0))
   // Resolve the entire lit exposure before clipping the clay layer. The
   // right side therefore has exactly the same neighbours as pass zero.
   if(pass===3){
     gl.enable(gl.SCISSOR_TEST)
     gl.scissor(0,0,Math.round((controls.split??.5)*gl.drawingBufferWidth),gl.drawingBufferHeight)
     try{sample(shot,1)}finally{gl.disable(gl.SCISSOR_TEST)}
   }
 }
}
