import {rainSurface} from './redline-rain.js?v=1'
import {createSpace,createProgramBatch} from './space.js?v=12'
import {redlineMotion, motionGLSL, installMotion} from './redline-motion.js?v=13'
import {carLayer, roofContacts} from './redline-car.js?v=16'
import {fxLayers} from './redline-fx.js?v=16'
import {createExposure} from './redline-post.js?v=6'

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
 float center=s< -21.8?-24.09:s< -7.55?-20.11+2.774*clamp(floor((s+20.11)/2.774+.5),0.,4.):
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
 vec3 c=sunless*(.28+.71*mist);
 c+=vec3(.069,.071,.083)*sq(mist)*exp(-sq((elevation-.081)*12.));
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
     c+=vec3(.32,.34,.39)*glow*line*pane*mix(.3,1.,hash(floorID+id));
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
 float r=max(0.,.062+.012*crown+.00375*sq(max(0.,crown-5.)));
 if(crown>0.&&crown<28.){
   float distance=abs(v.x)-r;
   float steps=exp(-sq((fract(crown*.231-.2)-.5)*7.));
   float rib=exp(-sq(distance*5.8));
   float brace=step(.69,sin(crown*3.8+abs(v.x)*4.));
   if(distance<0.)c=vec3(.023,.004,.005)+vec3(.13,.005,.004)*brace;
   c+=vec3(.26,.028,.022)*exp(-sq(distance*12.))*step(.34,sin(crown*10.));
   c+=vec3(.21,.013,.011)*slit(v.x,r,.32)*slit(band(crown,2.16),.08,.14);
   c+=vec3(.183,.002,.005)*rib+vec3(.47,.077,.061)*steps*slit(v.x,r,.3);
   c+=vec3(.034,.001,.002)*exp(-abs(v.x)*.58)*smoothstep(3.,8.,crown);
 }else if(crown>=28.&&abs(v.x)<6.2){
   c=vec3(.004,.0035,.005)+vec3(.021,.003,.004)*exp(-(crown-28.)*.94);
 }
 c+=vec3(.03,.002,.004)*exp(-abs(v.x)*.38-sq((crown-22.)*.13));
 c+=vec3(.097,.098,.115)*exp(-sq((elevation-.084)*23.))*sq(cloud(ray*vec3(54.,41.,47.)+time*.067));
 return c;
}
vec3 streetView(vec3 eye,vec3 dir,vec3 back){
 vec2 o=lane(eye.xz),r=lane(dir.xz);
 if(r.y>=-.45)return back;
 float height=dir.y/-r.y;
 vec3 c=back;
 // Overhead signs and a receding row of practical lights.
 float t;
 vec2 p;
 t=(-177.-o.y)/r.y;
 p=vec2(o.x+t*r.x,eye.y+t*dir.y);
 if(abs(p.x)<5.&&abs(p.y-4.3)<.53)
   c=vec3(.008,.044,.031)+vec3(.11,.18,.15)*slit(band(p.x,.97),.07,.14)*slit(p.y-4.28,.27,.03);
 // Crossing expressway, piers, parapet windows and lights on its soffit.
 float crossPlane=r.x+r.y;
 if(crossPlane<-.04){
   t=(-49.-o.x-o.y)/crossPlane;
   p=vec2(o.x+t*r.x,eye.y+t*dir.y);
   if(t>0.&&p.x<17.){
     float top=5.71-.012*p.x;
     float gap=top-p.y;
     if(gap>0.&&gap<1.75){
       c=vec3(.0035,.0033,.0041)*(.62+.49*hash(floor(p.x*5.)));
       c+=vec3(.014,.014,.016)*exp(-sq((gap-.05)*28.));
       c+=vec3(.0025,.0024,.0027)*slit(band(p.x,1.48),.015,.033);
       c*=.64+.58*cloud(vec3(p.x*.86,gap*7.,.2));
       if(gap<.57)c+=vec3(.0027)*slit(band(gap,.19),.024,.01);
       float seam=slit(band(p.x,1.55),.035,.017);
       c*=1.-.47*seam;
       c+=vec3(.003)*slit(gap-1.37,.012,.019);
       c*=1.-.46*slit(gap-1.59,.08,.027);
     }
     // A train crosses above the concrete parapet. The dark sill and
     // carriage roof bracket the warm band of illuminated windows.
     float train=p.x-shotTime*5.23;
     if(gap<0.&&gap> -1.36&&train< -6.8&&train> -57.){
       c=vec3(.004,.004,.005);
       c+=vec3(.014)*exp(-sq((gap+1.27)*20.));
       c+=vec3(.56,.55,.53)*slit(gap+.75,.099,.037)*slit(band(train,.295),.086,.042)*
         smoothstep(.14,.28,band(train,2.22))*(.16+1.17*hash(floor(train*3.4)));
     }
     // The underside extends along the crossing rather than ending
     // on the parapet face. Intersect the lower deck and its joists.
     if(gap>1.74&&dir.y>.001){
       float soffit=(3.97-eye.y-.012*o.x)/(dir.y+.012*r.x);
       vec2 under=o+soffit*r;
       float depth=-49.-under.x-under.y;
       if(soffit>t&&depth<6.5&&depth>0.){
         float beam=slit(band(under.x-3.5,2.22),.09,.03);
         c=vec3(.0021,.0019,.0024)*(1.-.58*beam);
         c+=vec3(.004)*slit(band(depth,1.31),.032,.02);
         c+=vec3(.013,.013,.015)*exp(-sq(band(under.x+.94,4.9)*1.21)-sq(depth*.66));
       }
     }
     if(gap>1.74&&band(p.x-3.5,11.1)<.39+.31*exp(-sq((gap-1.74)*2.3)))c=vec3(.0017,.0016,.0023);
     vec2 bulb=vec2(band(p.x+.94,4.9),gap-1.72);
     c+=vec3(.73,.74,.79)*(exp(-sq(bulb.x*2.8)-sq(bulb.y*42.))+.054*exp(-dot(bulb,bulb)*2.1));
     c+=vec3(.019,.019,.021)*exp(-sq(bulb.x*1.36)-sq((bulb.y-.37)*2.47))*smoothstep(.015,.18,bulb.y);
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
 // Two suspended panels hang above the traffic on a steel truss.
 t=(-83.-o.y)/r.y;
 p=vec2(o.x+t*r.x,eye.y+t*dir.y);
 float truss=slit(p.y-5.58,.055,.025)+slit(p.y-4.15,.054,.024);
 float posts=slit(abs(p.x)-6.5,.067,.035);
 float panel=slit(abs(p.x)-3.09,2.32,.049)*slit(p.y-4.86,.68,.039);
 float rail=slit(band(p.x,.74),.026,.03);
 float wire=slit(band(p.y,.58),.016,.018);
 float cap=slit(p.y-5.92,.023,.032)*slit(p.x,6.54,.04);
 if(abs(p.x)<6.6&&p.y>4.1&&p.y<6.1){
   c=mix(c,vec3(.001,.001,.0013)+vec3(.0025)*wire+vec3(.002)*rail,panel);
   c=mix(c,vec3(.003),sat(truss+cap+rail*slit(p.y-5.77,.18,.034)));
 }
 if(p.y<5.9&&p.y>0.)c=mix(c,vec3(.0012),posts);
 float haze=exp(-sq(height*21.));
 c+=vec3(.012,.011,.013)*haze*(.31+cloud(dir*18.+time*.034))*(1.-.68*panel);
 // Light bounces under the median barrier and into the airborne water
 // along the approaching carriageway.
 c+=vec3(.011,.011,.013)*exp(-sq(height*12.))*smoothstep(.56,.92,-r.y);
 c+=vec3(.009,.009,.012)*sq(cloud(dir*vec3(33.,25.,36.)+.071*time))*smoothstep(0.,.08,height)*(1.-.85*panel);
 return c;
}
vec3 roadside(vec3 ro,vec3 ray,float end,vec3 background){
 vec2 o=lane(ro.xz),v=lane(ray.xz);
 if(v.x>=-.0001)return background;
 float t=(-12.25-o.x)/v.x,z=o.y+t*v.y,y=ro.y+t*ray.y;
 if(t>0.&&t<end&&z< -4.3&&y<.91&&y>=0.){
   if(y<.16||abs(y-.43)<.068||abs(y-.81)<.09||band(z,1.32)<.069){
   float sweep=exp(-sq((z+94.-shotTime*5.5)*.051));
     float rail=slit(y-.87,.022,.019)+.56*slit(y-.48,.019,.014);
     vec3 metal=vec3(.0036,.003,.0038)+vec3(.089+.91*sweep)*exp(-sq(band(y-.88,.38)*22.));
     metal+=vec3(.58,.57,.54)*rail*(.08+.92*sweep);
     metal*=1.-.58*slit(band(z,1.32),.045,.021);
     return mix(metal+(.119*sweep+.004*smoothstep(8.,63.,t)),background,smoothstep(46.,122.,t));
   }
 }
 t=(-14.6-o.x)/v.x;
 z=o.y+t*v.y;
 y=ro.y+t*ray.y;
 if(t>0.&&t<end&&z< -9.&&y>0.){
   float post=band(z,13.);
   if(post<.068&&y<4.85)return mix(vec3(.002),background,smoothstep(36.,92.,t));
   vec2 q=vec2(post,y-4.8);
   background+=vec3(.062,.057,.048)*slit(post,.29,.08)*slit(y-4.86,.028,.016);
   background+=vec3(.54,.49,.39)*(exp(-sq(q.x*5.)-sq(q.y*22.))+.035*exp(-dot(q,q)*2.));
 }
 return background;
}
// Use the same pair of headlamps for the car and its reflection, with an
// elongated response on the rough road. These distant sources subtend less
// than one pixel in the mirrored texture at most camera distances.
vec3 traffic(vec3 eye,vec3 dir,bool wet,float ripple,inout float cover){
 vec2 o=lane(eye.xz),r=lane(dir.xz);
 if(r.y>=-.5)return vec3(0.);
 vec3 c=vec3(0.);
 for(int i=0;i<3;i++){
   // Three vehicles share the motorway. The nearer driver follows a
   // gradual lane change around the end of the central barrier.
   float z=i==0?-94.+shotTime*5.5:i==1?-168.+shotTime*6.85:-218.+shotTime*7.4;
   float t=(z-o.y)/r.y;
   if(t<=0.)continue;
   float laneOffset=i==0?3.51+3.41*smoothstep(4.45,7.62,shotTime)+3.46*smoothstep(8.67,9.86,shotTime):i==1?-.45+2.1*smoothstep(9.5,11.,shotTime):3.05;
   vec2 q=vec2(o.x+t*r.x+laneOffset,eye.y+t*dir.y);
   float width=abs(q.x);
   float lampY=i==0?.346:.62;
   if(!wet){
      // The bumper, wheel arches and raked glass sit ahead of the
      // background. Attenuate distant light before adding lamp scatter.
      float shoulder=1.-smoothstep(.72,1.08,width);
      float roof=1.43-.45*smoothstep(.52,.94,width);
      float bumper=.13-.16*smoothstep(.63,.79,width);
      float panel=slit(width,.96,.14)*smoothstep(bumper-.04,bumper+.03,q.y)*
                  (1.-smoothstep(roof-.04,roof+.06,q.y));
      float grille=slit(q.y-.41,.16,.04)*slit(width,.49,.035);
      float glass=smoothstep(.92,1.12,q.y);
      float gloss=slit(q.y-.91,.022,.044)+slit(q.y-roof+.03,.013,.032);
      float arch=slit(width-.96,.05,.023);
      float post=slit(width-.65,.028,.036)*glass;
      float wheel=slit(width-.84,.145,.06)*slit(q.y-.14,.14,.05);
      float shadow=exp(-sq(width*.79)-sq(q.y*8.));
      cover=max(cover,max(panel*.86,max(wheel,.7*shadow)));
      vec3 body=vec3(.005,.006,.009)*(.7+.48*glass-.46*grille);
      body+=vec3(.046,.057,.068)*gloss*(.48+.52*shoulder);
      body+=vec3(.024,.028,.034)*slit(q.y-.74,.016,.032)*slit(width,.69,.06);
      body+=vec3(.037,.045,.051)*(arch+post);
      body+=vec3(.018,.019,.024)*slit(q.y-.2,.026,.022);
      c+=body*panel;
   }
   float above=q.y;
   q.x=width-.817;
   q.y-=lampY;
   if(wet){
     q.y=(above+lampY)*.094;
     q.x+=.35*ripple-.009;
     float horizon=smoothstep(.75,1.19,-above+.02);
     float dry=smoothstep(.41,1.44,eye.y);
     horizon*=mix(.16,1.,dry);
     // On the wet shoulder the lamp also lights the raised edge of the
     // divider. A wider sheen trails the core as the drop angle increases.
     float shoulder=exp(-sq((o.x+t*r.x+laneOffset+1.56)*1.59)-sq((above+1.61)*1.49));
     c+=vec3(.39,.38,.35)*shoulder*dry*(i==0?1.:.15);
     c+=vec3(.12,.117,.114)*exp(-sq(width*1.38)-sq((above+1.51)*1.6))*dry;
     c+=vec3(.03,.029,.026)*exp(-sq((width-.21)*1.28)-sq((above+3.22)*.79))*dry;
     float hi=exp(-sq(q.x*5.31)-sq(q.y*1.74));
     float halo=exp(-sq(q.x*3.52)-sq(q.y*1.73));
     c+=vec3(1.,.988,.969)*(2.87*hi+1.47*halo)*horizon*(i==0?1.:.22);
   }else{
     float hi=exp(-sq(q.x*5.1)-sq(q.y*7.2));
     float halo=exp(-sq(q.x*2.41)-sq(q.y*3.67));
     float haze=exp(-sq(q.x*.94)-sq(q.y*1.21));
     c+=vec3(.94,.97,1.)*(5.1*hi+.82*halo+.138*haze);
     c+=vec3(.116,.112,.109)*exp(-sq((width-1.69)*1.37)-sq((above-.12)*4.4));
     c+=vec3(.106,.118,.137)*exp(-sq(q.x*.72)-sq(q.y*10.4));
   }
 }
 return c;
}
vec3 garageColor(vec3 p,vec3 dir){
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
 vec3 red=vec3(1.,.00018,.00057);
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
 // The recessed channel stays dark under the lamp. Its lower lip
 // exposes the white filament 8 mm below the axis of the diffuser.
 float dirt=.71+.41*wear+.21*grime;
 c*=smoothstep(.108,.38,d);
 // The glass at the front of each channel sits slightly proud of
 // the dark outer recess. Account for parallax at glancing angles.
 float wing=1.-smoothstep(-23.,-21.,p.x);
 float bend=clamp((p.x+10.)*.07,-1.,1.);
 vec3 emitter=p+dir*(-.038*(bend+wing))/min(-.01,dot(dir,apronNormal));
 // At the long end of the channel a visor obscures the leading edge
 // of the tube below the lip. The upper wall occludes it from above.
 float lower=smoothstep(.048,.083,dir.y);
 float upper=smoothstep(.077,.104,dir.y);
 float yawEnd=1.-smoothstep(-17.,-14.,p.x);
 emitter.x+=.035*bend-.0029+(.077+.095*lower+.034*upper)*wing+.126*upper;
 emitter.x+=yawEnd*(.028-.222*lower+.153*upper);
 emitter.y+=.00141-.00118*bend+(.00046-.00069*upper)*yawEnd-.0027*wing;
 float edge=tube(emitter).x;
 float radius=length(vec2(max(0.,edge-.0144-.00555*yawEnd-.0281*wing-.0441*lower),emitter.y-railHeight+.00497*emitter.x+.0079));
 float glowRadius=length(vec2(edge,emitter.y-railHeight+.00497*emitter.x));
 float shoulder=exp(-sq(glowRadius*2.976));
 float centerGlow=exp(-sq(glowRadius*8.245));
 c+=gain*red*dirt*(.024*exp(-d*.7)+.165*shoulder+.988*centerGlow);
 c+=gain*vec3(3.16,.882,.873)*(1.-smoothstep(.00723,.0404,radius));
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
vec3 wetLamps(vec3 eyePos,vec3 dir,float grain,vec2 facets){
 vec3 r=vec3(0.);
 vec3 inCar=worldToCar(eyePos);
 float carRange=max(length(inCar.xz),.001);
 float lateralRatio=inCar.x/carRange;
 float sideView=smoothstep(.18,.59,abs(lateralRatio));
 float low=1.-smoothstep(.41,.85,eyePos.y);
 float pool=smoothstep(.17,.31,eyePos.y)*(1.-smoothstep(.48,.61,eyePos.y));
 float distant=smoothstep(8.,11.,carRange);
 // The dipped beam and running strip share a housing. At a grazing
 // view the lower louver clips the corner closest to the centerline.
 float profile=smoothstep(.54,.8,abs(lateralRatio));
 float approach=pool*(1.-profile)*(1.-smoothstep(6.5,7.15,carRange));
 float running=approach*(1.-sat(lamp));
 float headOn=1.-smoothstep(.09,.4,abs(lateralRatio));
 float elevated=smoothstep(.76,.98,eyePos.y);
 float high=elevated*(1.-distant);
 float lowFar=distant*(1.-elevated);
 float highFar=distant*elevated;
 vec2 along=normalize(dir.xz+vec2(1e-6)),crossDir=vec2(along.y,-along.x);
 float slope=dir.y/max(.001,length(dir.xz));
 for(int i=0;i<4;i++){
   float side=i%2==0?-1.:1.;
   bool front=i<2;
   float nz=front?1.:-1.;
   float facing=smoothstep(1.66,3.25,nz*inCar.z);
   float corner=smoothstep(.73,.93,side*lateralRatio)*(1.-smoothstep(.21,.52,nz*inCar.z/carRange));
   if(front)facing=max(facing,corner*smoothstep(-.07,.18,inCar.z/carRange));
   // The outer prism wraps around the front shoulder. It can reflect in
   // the water while the recessed line still faces away from the eye.
   float axial=nz*inCar.z/carRange;
   float flankGuide=front?smoothstep(.74,.96,side*lateralRatio):0.;
   // A low ray sees more of the diffuser below the lip. At a steep
   // angle the slotted housing limits the outgoing vertical spread.
   float underLip=1.-smoothstep(.53,.69,eyePos.y);
   float roll=flankGuide*(1.-smoothstep(.015,.286,axial));
   if(roll>.001){
     vec3 shoulder=carToWorld(vec3(1.003*side,.31,2.407))-eyePos;
     float d=max(.1,dot(shoulder.xz,along));
     float height=2.*eyePos.y+shoulder.y;
     float depth=max(.1,length(shoulder.xz));
     float exitSlope=height/depth;
     float incidence=dot(-shoulder.xz,axleBasis()[2].xz)/depth;
     float aperture=smoothstep(-.80-.13*underLip,-.39,incidence);
     float angle=smoothstep(-.52,.03,incidence);
     float width=mix(.003,.0048,angle)+underLip*mix(.0002,.0031,angle);
     float breadth=.019-.0095*smoothstep(.115,.185,exitSlope)+underLip*.003;
     float x=dot(crossDir,shoulder.xz)/d;
     float y=slope+height/d;
     float scatter=exp(-sq(x/width)-sq((y-.002)/breadth));
     // Both lobes share the corner. Remove the portion already covered
     // by the front aperture as the guide turns toward the viewer.
     float overlap=mix(facing*(1.+.52*(1.-facing)),.18*facing,underLip);
     float prism=aperture*mix(1.65,2.3,underLip)*(1.-overlap);
     r+=vec3(.83,.84,.975)*roll*scatter*prism*(.68+.45*grain);
   }
   if(facing<.01)continue;
   // The louver hides the return at each end from the road surface.
   float nearSide=smoothstep(-.7,1.4,side*inCar.x);
   vec3 p=carToWorld(front?vec3((.482-(.034+.073*distant)*nearSide)*side,.311,2.534):vec3(.313*side,.7225,-2.513));
   vec3 b=carToWorld(front?vec3((.988+.079*sideView*(1.-nearSide))*side,.365,2.305):vec3(0.972*side,0.706,-2.368));
   float rake=sideView*(1.-nearSide);
   float skim=pool*smoothstep(.44,.75,abs(lateralRatio))*nearSide;
   float grazing=pool*nearSide*sideView*(1.-approach);
   // The curved inboard lip is exposed below the projector bank.
   // It narrows toward the return and partly closes at grazing angles.
   float lipView=low*nearSide*(1.-profile);
   float upperView=high*(1.-headOn);
   // Lateral slope and reflector cutoff change how the guide is
   // exposed on the far and near sides of the brushed pavement.
   float face=pool*headOn;
   float obliqueFar=(1.-nearSide)*approach;
   float crossFall=highFar*profile;
   float upperCenter=high*headOn;
   // Angular visibility of the two surfaces behind the diffuser.
   // A foreshortened lens exposes its curled rim at a shallower angle.
   float nearLip=lowFar*sideView*nearSide;
   float direct=highFar*headOn;
   float overhang=sideView*(1.-pool)*(1.-distant)*(1.-high)*smoothstep(.50,.75,-lateralRatio);
   float curl=grazing*nearSide;
   float sideWet=smoothstep(.48,.66,lateralRatio)*(1.-distant)*nearSide;
   float returnView=pool*profile*nearSide;
   float edge=nearSide*smoothstep(.66,.80,abs(lateralRatio))*(1.-distant)*(1.-high);
   float bent=edge*smoothstep(.10,.39,axial);
   float dipped=obliqueFar*sat(lamp);
   if(front){
     // The black housing clips the luminous aperture differently at
     // the two ends. Offsets here are metres along the vehicle axle.
     float inner=.04-.041*approach-.01*running+.008*headOn+.032*skim+.007*pool+.059*distant-.015*rake;
     float outer=-.048+.011*running+.056*pool-.038*sideView+.006*distant-.012*approach;
     inner+=grazing*mix(.103,.032,profile)-.034*high-.019*lowFar+(.032-.038*profile)*highFar;
     outer+=grazing*mix(.077,.21,profile)+high*mix(-.04,.04,headOn)+highFar*mix(.045,-.109,profile);
     inner-=.074*lipView+.022*pool*headOn+.070*upperView+.037*crossFall;
     outer+=.005*lipView-.002*upperView;
     inner+=.029*sideWet+.036*returnView-.008*approach;
     outer+=.044*sideWet-.024*crossFall;
     inner-=.00158*obliqueFar+.0901*crossFall+.0024*upperCenter;
     inner+=.0033*direct-.0553*nearLip+.019*overhang-.010*curl;
     outer-=.0011*obliqueFar+.0924*crossFall-.0015*upperCenter;
     outer+=.00465*direct+.00288*nearLip+.025*overhang+.037*curl;
     p.xz+=axleBasis()[0].xz*side*inner;
     b.xz+=axleBasis()[0].xz*side*outer;
     // At a glancing angle the lit end curls back toward the tire.
     b.xz-=axleBasis()[2].xz*.062*bent;
     p.xz+=axleBasis()[2].xz*.01*bent;
   }
   // Grazing light sees a short, glossy painted lip just outboard
   // of the white guide. Its wider red return tracks the front corner.
   if(front){
     vec3 lip=carToWorld(vec3(1.076*side,.165,2.34))-eyePos;
     vec3 edge=carToWorld(vec3(.397*side,.246,2.586))-eyePos;
     vec2 angular=vec2(dot(crossDir,lip.xz),dot(lip.xz,along)*slope+eyePos.y+.165);
     vec2 inner=vec2(dot(crossDir,edge.xz),dot(edge.xz,along)*slope+eyePos.y+.246);
     float lobe=exp(-sq(angular.x/.122)-sq(angular.y/.149));
     float bevel=exp(-sq(inner.x/.065)-sq(inner.y/.142));
     float red=.20*nearSide*(.06+.94*pool)*lobe+.11*(1.-nearSide)*approach*bevel;
     float recess=exp(-sq(inner.x/.028)-sq(inner.y/.099));
     red+=obliqueFar*.36*recess;
     red+=.026*nearSide*sideView*low*exp(-sq(inner.x/.316)-sq(inner.y/.264));
     // At shallow views the sill and its curled trailing edge pick
     // up a red return just below the reflected white aperture.
     float oblique=nearSide*sideView;
     float heel=exp(-sq((inner.x+.103*side+.15*inner.y)/.119)-sq((inner.y+.203)/.162));
     float spill=.075*oblique*(.12+.88*profile)*low;
     red+=heel*spill;
     float sill=exp(-sq((inner.x-.043*side-.25*inner.y)/.184)-sq((inner.y+.206)/.173));
     red+=.44*sill*oblique*profile*pool;
     r+=vec3(1.,.015,.036)*grain*facing*red;
   }
   float u=dot(crossDir,p.xz-eyePos.xz),v=dot(crossDir,b.xz-eyePos.xz);
   float h=sat(u/(u-v+.00001));
   if(front)h=max(h,.65*corner);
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
     // Beam tilt, shift and angular width in radians. Fit the response
     // over camera elevation, range and angle to the car.
     float tilt=-.003+.0064*pool+.0082*rake+.004*approach+.0082*grazing;
     tilt+=.0064*lowFar+high*(.0006+.004*sideView);
     float centerShift=-.00955+pool*(.0081*approach-.0155*rake-.0077*headOn);
     centerShift+=nearSide*(.007*lateralRatio-.0033*profile-.0038*sideView);
     dy+=centerShift-.0098*running+.0122*distant+.0053*high-.003*elevated+.005*lipView;
     blur=.01774+.01248*pool-.00485*running-.0023*headOn;
     blur+=.00569*highFar*sideView+high*(.00367*sideView-.00843);
     blur+=approach*(.00371*nearSide+.00417*lateralRatio)-.00507*distant*lateralRatio-.00084*lowFar;
     dy+=.0047*returnView-.0015*sideWet-.00022*approach;
     // A low eye catches the underside of the lamp nearest the viewer.
     // The lowered exit moves that lobe closer to the tire shadow.
     float underside=nearSide*running*sideView;
     dy-=.030*underside;
     blur*=1.+.051*crossFall-.014*returnView-.016*pool*headOn-.020*sideWet-.004*approach;
     float lightStrip=obliqueFar*running;
     dy+=-.00014*lightStrip-.0013*obliqueFar+.0002*face;
     blur*=1.+.0052*lightStrip-.006*face;
     blur*=1.+.106*direct+.016*overhang+.082*crossFall-.090*obliqueFar+.100*nearLip;
     dy+=.0038*crossFall-.00536*direct-.00359*nearLip+.0152*overhang+.0008*obliqueFar+.0025*curl;
     dy-=.001*upperCenter;
     dy+=mix(.003,-.002,smoothstep(.37,.6,axial))*bent-.002*dipped+.004*flankGuide*corner*underLip;
     blur*=1.+.085*bent-.01*dipped;
     tilt+=.00244*face-.00125*crossFall+.0012*upperCenter+.00031*obliqueFar;
     tilt+=.0012*direct-.000685*nearLip+.00405*curl;
     tilt-=(.00191*running+.00015)*obliqueFar+.00178*face;
     dy-=(2.*h-1.)*tilt;
     sideError-=(.00045+.00065*approach)*side*clamp(dy/blur,-2.,2.);
   }else{
     // The rear guide is wider and higher than the running lights.
     dy+=.003285-.00546*lateralRatio;
     sideError+=.00059+.00238*lateralRatio;
     blur*=.973;
   }
   // The beam sees slightly different normals across the shallow film.
   // Roll off from the flat aperture to the rounded end of the guide.
   float ends=smoothstep(0.,.16,min(h,1.-h));
   float integrated=0.;
   if(front){
     // The bright center samples many small slopes. Fold their remaining
     // variance into its angular width and keep the broken outer return.
     float fill=exp(-sq(sideError*305.)-sq(dy/blur));
     integrated=smoothstep(.16,.73,fill)*sat(.814-.414*pool-.26*approach-.594*highFar+.55*dipped);
     blur*=sqrt(1.+.0392*integrated)*(1.+.014*high);
     // The rounded end directs a wider skirt toward the foreground.
     float tip=lowFar*nearSide*smoothstep(.62,.94,h)*smoothstep(.65,1.5,-dy/blur);
     dy+=blur*(.72*tip-.077*running-.016*high);
     float scatter=.54+.22*pool+.46*approach+.045*sideWet-.152*distant;
     dy+=blur*(1.-integrated)*(facets.x*(.454-.0592*crossFall+.0475*obliqueFar)*scatter-(.475*face+.336*nearLip)*facets.y);
     // Lateral deflection slides along a nearby finite guide. Its ends
     // still fall away to the full cross-slope of the pavement.
     sideError+=(1.-integrated)*.0043*facets.y*scatter*(1.-.706*ends*approach);
     blur*=.76+.24*ends;
   }
   float spot=exp(-sq(sideError*(front?340.:358.))-sq(dy/blur));
   float wing=front?1.-.73*obliqueFar:1.;
   spot+=.021*wing*exp(-sq(sideError*61.)-sq(dy*.39/blur));
   float relief=grain;
   float power=front?.76+.18*lamp:1.42+1.34*brake;
   if(front){
     power*=mix(1.,.346+.53*lamp,low);
     // The light housing masks the opposite beam at oblique angles.
     // The brushed wet lanes return the two directions differently.
     float across=smoothstep(.53,.64,lateralRatio)*(1.-pool);
     float downLane=1.-smoothstep(-.72,-.11,lateralRatio);
     float gain=.97+.17*grazing*(1.-profile)+pool*(.456*rake+.976*downLane-.184)-.484*skim;
     gain-=.736*high+1.009*distant+1.256*across+.264*smoothstep(.45,.68,-lateralRatio);
     gain+=profile*(.613*distant-.811*highFar)-approach*(1.135*lateralRatio+.31*rake);
     gain+=(2.*h-1.)*(.434*sideView+.509*approach+.185*lowFar+.42*high+.061*returnView);
     gain+=.096*lipView-.230*pool*headOn-.282*upperView;
     gain+=.063*upperCenter-.017*face-.36*nearSide*running*sideView;
     gain+=(2.*h-1.)*(.18*obliqueFar+.314*face-.076*crossFall+.365*direct+.70*nearLip);
     gain+=.17*bent+.15*dipped+.24*flankGuide*corner*underLip;
     power*=exp(clamp(gain,-2.,1.97))*(1.+1.42*corner)*(1.-.96*rake*profile);
     // Smooth water returns a broken image of the aperture. Between
     // the specular grains the same footprint receives diffuse light.
     float diffuse=.368+.241*pool-.429*running+.26*grazing*profile;
     diffuse+=high*mix(-.43,-.10,headOn)+.38*lowFar+highFar*mix(.135,-.33,profile);
     float glint=.023+2.51*smoothstep(-.27,.21,facets.y+.35*facets.x);
     float spread=clamp(.59+.45*approach-.04*profile+.14*lowFar-.10*high+.11*pool*headOn,.28,1.);
     diffuse+=.363*pool*headOn-.13*distant;
     diffuse+=.04*face-.167*obliqueFar-.012*crossFall;
     glint*=max(.2,1.+facets.x*(.868*obliqueFar-.368*face-.783*crossFall+.364*upperCenter));
     glint=pow(glint,1.+.097*obliqueFar-.064*face-.124*crossFall-.043*upperCenter);
     float textured=mix(grain,.76,sat(diffuse))*mix(1.,glint,spread);
     relief=mix(textured,.64-.02*high,integrated)*(.68+.32*ends);
     spot*=mix(1.,smoothstep(.03,.5,spot),running+.36*profile*highFar);
     // The projector is recessed behind the running strip. At a grazing
     // viewing angle the lip clips its broad skirt and reveals the core.
     float focus=1.71*crossFall+.341*curl+.173*direct+.12*upperCenter+.268*nearLip;
     float width=1.95+.72*crossFall+.25*curl;
     float aim=.39-.327*crossFall-.096*curl-.022*direct;
     float beam=exp(-sq(sideError*325.)-sq((dy-aim*blur)*width/blur));
     spot=spot*(1.-.43*focus)+beam*focus*2.27;
     spot*=1.+(.41*crossFall+.101*obliqueFar+.21*curl)*(2.*h-1.);
     power*=1.+.112*curl+.019*face-.046*nearLip;
     spot*=1.+(2.*h-1.)*((.059*running+.024)*obliqueFar+.234*face);
     spot*=max(.06,1.+facets.x*((.051-.441*running)*obliqueFar-.483*face-.39*nearLip));
     // The projecting lip shades the light reflected just under
     // the outer tip. Keep it on the guide as the camera swings past.
     spot*=1.-.44*nearLip*smoothstep(.70,1.,h);
   }else{
     // The broad pink return on the pavement comes from light scattered
     // by the water mist. The narrower core stays coupled to the brake.
     power*=exp(.058-.085*lateralRatio);
     relief=mix(relief,.79,.984);
     float spill=exp(-sq(sideError*18.)-sq(dy*16.)-.296+1.315*lateralRatio);
     r+=vec3(.086,.045,.059)*facing*spill;
   }
   r+=facing*spot*power*relief*(front?vec3(.83,.84,.975):vec3(1.,.00365,.0163));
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
 float middle=1.-max(narrow,floorLight);
 p.x+=-.073*narrow-.476*middle+.038*floorLight;
 p.y+=.108*narrow-.038*middle-.666*floorLight;
 vec2 tubeDistance=tube(p);
 // The wet asphalt is brushed along the lane. A high eye sees the wider
 // longitudinal lobe, while a low eye catches the nearer narrow strips.
 float centerHeight=3.56+.394*floorLight-.228*narrow;
 float width=(.86+.28*floorLight)*exp(.315-.042*narrow+.312*floorLight);
 float lum=exp(-sq((p.y-centerHeight)/width));
 float depth=1.-smoothstep(3.468,5.088,p.y+fleck*.854-.24*floorLight);
 float edge=exp(-sq((.047+tubeDistance.x)*(10.72-.28*narrow+2.35*middle)));
 // Two breaks in the lower housing become visible at shallow angles
 // when the water catches the light below the primary tube.
 float crack=slit(p.x+3.387,.365,.16)+slit(p.x+4.81,.23,.32);
 float shift=1.-smoothstep(-5.26,-4.41,p.x);
 edge*=1.-narrow*clamp(crack+shift,0.,1.)*.99;
 edge+=narrow*(.255*slit(p.x+2.74,.084,.138)+1.946*slit(p.x+2.14,.188,.204));
 edge*=1.-.63*narrow*slit(p.x+1.66,.105,.11);
 float front=smoothstep(-23.,-4.,p.x);
 float gain=bayLight(p.x)*(.35+energy);
 float near=.251+.039*front+.836*smoothstep(-7.8,-6.93,p.x);
 gain*=exp(.33-.342*narrow-1.031*floorLight);
 near*=mix(1.,1.49,narrow);
 float far=1.17+.61*front;
 float spill=.151*exp(-tubeDistance.y*.93-.291+.375*narrow+1.325*floorLight);
 vec3 tint=mix(vec3(1.,.064,.105),vec3(1.,.019,.024),narrow);
 tint.gb*=.91*narrow+1.072*middle+.372*floorLight;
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
 return c*grain*(1.-.88*smoothstep(.82,1.21,pos.y));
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
 // The half-resolution planar pass carries opacity in alpha. Intersect
 // each specular sample against the actual reflected car and its wake.
 vec4 centerTap=texture(wet,ref);
 vec4 positiveTap=texture(wet,ref+delta);
 vec4 negativeTap=texture(wet,ref-delta);
 vec3 reflected=unfilm(centerTap.rgb)*.46;
 reflected+=.27*(unfilm(positiveTap.rgb)+unfilm(negativeTap.rgb));
 float shadowRay=.46*centerTap.a+.27*(positiveTap.a+negativeTap.a);
 // At grazing incidence the apron also sees the red strip light reflected
 // by the curved flank, especially along the open leading face. Recede
 // into the shadow of the sill as more of the length faces the viewer.
 vec2 view=normalize(worldToAxle(eyePos).xz+vec2(1e-5));
 float flank=smoothstep(.39,.54,abs(view.x));
 float forward=smoothstep(.06,.82,view.y);
 float broadside=smoothstep(.77,.96,abs(view.x));
 float leading=forward*(1.-flank)*(1.-smoothstep(.48,.73,eyePos.y));
 float extent=texture(wet,ref+vec2(0.,2.55*delta.y)).a;
 float blocked=mix(shadowRay,max(shadowRay,extent),broadside);
 float transmission=mix(1.-blocked,1.,leading);
 float axial=1.-smoothstep(.18,.42,abs(view.x));
 // The fine, wet film has a broad secondary bounce from the paint.
 transmission+=blocked*(1.-leading)*(.013+.025*roughness);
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
 // Rainwater breaks up each lamp reflection into bright glints and
 // darker patches of exposed aggregate. Sample both scales in metres.
 float pebble=n(vec3(p.xz*vec2(59.,41.),28.))-.5;
 float rivulet=n(vec3(roadUV*vec2(21.,33.),3.))-.5;
 vec2 facets=vec2(1.16*pebble+.81*grit+.52*wetSpot,1.05*rivulet+.76*grain-.41*pebble);
 // Capillary waves following the cross slope disturb the image
 // of a low source even after the car has come to a stop.
 float shortWave=n(vec3(roadUV*vec2(8.,45.5),1.524*time+2.322))-.5;
 // Brushed aggregate runs diagonally across the apron. Its narrow
 // channels add small, fixed highlights underneath the moving water.
 vec2 brush=vec2(dot(p.xz,vec2(.707,-.707)),dot(p.xz,vec2(.707,.707)));
 float channel=n(vec3(brush*vec2(245.,19.),21.))-.5;
 vec2 lampFacets=facets+(vec2(1.94,.673)*shortWave-vec2(.058,.29)*spreadBand+vec2(-.825,1.303)*channel)*raised*(1.-flank);
 // Broad rail lights average the channels and respond to the second wave.
 float capillary=n(vec3(roadUV*vec2(8.,45.5),1.63*time-.67))-.5;
 facets+=(vec2(.401,.339)*capillary-vec2(.058,.29)*spreadBand)*raised*(1.-flank);
 c+=wetLamps(eyePos,dir,mix(micro,fleck,.68*raised),lampFacets)*(.37+.72*pool);
 // A row of tubes illuminates many facets at once, so it has a
 // steadier return than a single vehicle lamp. Keep live rain breakup.
 float liquid=.64+.32*grain+.67*wetSpot;
 // Water between aggregate grains forms distinct streaks along the
 // direction of the lane. Keep the breakup fixed to the wet surface.
 float bands=clamp(.82+2.51*spreadBand+3.29*grain+1.43*grit+.83*ripple,0.,2.16);
 liquid*=mix(1.,bands,.472+.318*leading+.20*rough)*1.21;
 // Grazing streaks split around individual drops and the shallow
 // depressions between the worn tracks. A head-on view sees fewer
 // outboard facets lit beyond the bumper.
 float grains=clamp(1.13+1.46*facets.x+.92*facets.y,.02,2.3);
 liquid*=mix(1.,grains,leading)*(1.-.69*axial*leading);
 liquid*=1.-.60*flank*forward*(1.-smoothstep(.56,.71,eyePos.y));
 if(directed==0)liquid*=max(.14,1.+3.2*dot(wave.xy,dir.xz));
 float filmGrain=sat(.47+1.23*rivulet+.79*grit+.51*pebble);
 liquid*=exp((.728*leading+.226*rough)*(filmGrain-.5));
 // Ripple crests collect the transmitted red light in slivers that
 // follow the brush direction even where the polished aggregate is dark.
 float streaked=smoothstep(.22,.48,view.x)*raised*forward*leading;
 float rippling=clamp(.81+4.15*spreadBand+.42*pebble+1.48*wetSpot,.001,2.53);
 liquid*=mix(1.,rippling,streaked*.09);
 liquid*=mix(1.,.43+2.67*filmGrain,rough*forward*.24);
 c+=wetNeon(eyePos,dir,roughness,wetSpot)*liquid*transmission;
 // Rough facets collect the broad reflection of the painted sill.
 // Intersect a ray with its plane, then fade at the wheel openings.
 vec3 viewRay=transpose(axleBasis())*dir;
 vec3 eye=worldToAxle(eyePos);
 float sideHit=(abs(eye.x)-1.1)/max(.001,abs(viewRay.x));
 float sillZ=eye.z+sideHit*viewRay.z;
 float sillY=-eye.y-sideHit*dir.y;
 float sill=exp(-sq(sillZ/1.22)-sq((sillY-.48)/.43));
 c+=vec3(.024,.0012,.0018)*sill*blocked*broadside*mix(.72,1.11,sat(micro));
 // Two rounded returns on the lower edge of the intake. Their
 // reflected red light is visible only between the tire openings.
 float leadLobe=exp(-sq((sillZ-1.09)/.194)-sq((sillY-.114)/.18));
 float trailingLobe=exp(-sq((sillZ+.68)/.219)-sq((sillY-.196)/.199));
 float redLip=streaked*(.301*leadLobe+.051*trailingLobe);
 c+=vec3(1.,.009,.023)*redLip*micro*rippling;
 // The lower edge of the nose appears as narrow glints alongside
 // the longer white running lights.
 float frontHit=(eye.z-2.64)/max(.001,-viewRay.z);
 float frontX=eye.x+frontHit*viewRay.x;
 float frontY=-eye.y-frontHit*dir.y;
 float noseLip=exp(-sq((frontY-.236)/.125)-sq(frontX/.352));
 float flutes=slit(band(frontX,.147),.013,.041);
 float rippled=smoothstep(-.17,.17,spreadBand*.57+wetSpot*.51+grit*.15);
 float leadingEdge=exp(-sq((abs(frontX)-.27)/.066)-sq((frontY-.277)/.112));
 float lipScatter=noseLip*(.038+.134*flutes)+.062*leadingEdge;
 c+=vec3(1.,.007,.012)*lipScatter*raised*forward*rippled*micro;
 // The damp film below the low-lying wake scatters a softer return
 // around the reflected tail streak. Mirror opacity excludes the body.
 vec3 scatterRGB=centerTap.rgb*.46+.27*(positiveTap.rgb+negativeTap.rgb);
 float red=max(0.,scatterRGB.r-max(scatterRGB.g,scatterRGB.b));
 float wake=smoothstep(.016,.129,shadowRay)*(1.-smoothstep(.37,.87,shadowRay));
 float lowLight=1.-smoothstep(.57,1.,eyePos.y);
 c+=vec3(.43,.004,.009)*sq(red)*wake*lowLight*(.78+.33*pool+.3*rivulet);
 // Shallow rain ripples return the brightest parts of the reflected
 // trail over a wider range of angles than the smooth water between
 // them. The opaque car in the mirror remains a light blocker.
 float lateral=smoothstep(.033,.069,a)*(1.-smoothstep(.132,.208,a));
 float skim=lowLight*forward*axial*lateral;
 if(skim>.001){
   vec2 haloStep=vec2(.006*roughness,.049+.021*rivulet);
   vec4 close=texture(wet,ref-haloStep);
   vec4 mid=texture(wet,ref-haloStep*2.);
   vec4 far=texture(wet,ref-haloStep*3.);
   vec3 mixLight=.43*close.rgb+.34*mid.rgb+.23*far.rgb;
   float glow=max(0.,mixLight.r-max(mixLight.g,mixLight.b));
   float coverage=1.-smoothstep(.72,.98,.43*close.a+.34*mid.a+.23*far.a);
   float softness=clamp(.9+1.55*spreadBand+.86*ripple+.95*grain,.03,2.);
   c+=vec3(.69,.008,.014)*skim*coverage*softness*glow*glow;
 }
 // Brake light scattered down either side of the wet body reaches
 // the floor at a low angle. The rear tire and tray bound its footprint.
 float sideWash=exp(-sq((abs(local.x)-1.94)/1.14)-sq((local.z+.16)/3.1));
 float brakeWash=sideWash*axial*lowLight*brake;
 float sparkle=clamp(.77+1.87*spreadBand+1.36*grain+1.77*ripple,.013,2.9);
 c+=vec3(.425,.043,.069)*brakeWash*mix(sparkle,1.,.13)*(1.-smoothstep(.016,.24,c.r));
 c+=wetBridge(eyePos,dir,micro);
 // The elevated service light is above the view. The reflected ray
 // intersects its station at a different height on each road facet.
 vec2 station=vec2(4.8,-25.);
 vec2 toLight=station-roadUV;
 vec2 incoming=normalize(lane(dir.xz));
 float along=dot(toLight,incoming);
 float across=dot(toLight,vec2(-incoming.y,incoming.x));
 float heightError=along*(-dir.y/max(.001,length(dir.xz)))-7.5;
 float scatter=exp(-sq(across*1.74)-sq(heightError*.52));
 float specular=exp(-sq(across*2.98)-sq(heightError*.99));
 float visible=1.-shadowRay;
 float response=clamp(.77+1.41*spreadBand+1.64*grain+1.21*ripple+1.7*pebble,.003,2.8);
 c+=vec3(.97,.98,1.)*(.122*scatter+.234*specular)*response*
    smoothstep(10.,22.,along)*(.28+.72*visible);
 float cover=0.;
 // The wet lane breaks into isolated glints at steeper incidence.
 float falloff=1.-smoothstep(.105,.177,-dir.y);
 float laneWet=smoothstep(10.,19.,range);
 c+=traffic(eyePos,dir,true,roughness,cover)*mix(.16,.68,micro)*falloff*laneWet;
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
 // The innermost groove catches the direct beam and cuts a thinner
 // dark line through its reflection at intermediate angles.
 float crease=slit(length(p.xz-vec2(-2.522,.735))-3.687,.0402,.035);
 float cut=smoothstep(.085,.136,a)*smoothstep(.53,.813,eyePos.y)*(1.-smoothstep(.85,1.19,eyePos.y));
 grooves=max(grooves,crease*cut*1.03);
 float shadowCut=smoothstep(.068,.32,c.r);
 float rutStrength=1.-.716*smoothstep(.02,.32,c.r-c.g)*smoothstep(1.55,2.15,eyePos.y);
 c*=1.-grooves*rutStrength*clamp((.32+.21*ripple+.87*shadowCut)*(.67+.63*damp),.085,.89);
 // Scattered light in the low layer is in front of both the older ruts
 // and the contact shadows. Only the road receives the reflected lobe.
 // The wetter the aggregate, the more the surrounding red and
 // white sources fill the cracks when viewed above the grazing band.
 float overhead=smoothstep(.091,.197,a)*smoothstep(1.62,2.22,eyePos.y);
 c+=vec3(.008,.0061,.0073)*overhead*(.90+.2*surface)*ambient;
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
 if(faced){
   color=garageColor(p,dir);
 }else{
   bool onRoad=ground<1e5;
   if(onRoad)color=roadColor(reflection,ro+dir*ground,ro,dir,uv);
   if(!onRoad||ground>31.){
     vec3 street=streetView(ro,dir,city(ro,dir));
     color=onRoad?mix(color,street,smoothstep(64.,215.,ground)):street;
   }
 }
 color=roadside(ro,dir,faced?wall:ground,color);
 // High service light over the far shoulder. Use the same station
 // for the direct source and the broken specular return on the apron.
 if(!faced&&dir.y>.001){
   float t=(7.5-ro.y)/dir.y;
   vec2 lamp=lane(ro.xz+dir.xz*t)-vec2(4.8,-25.);
   if(t>0.){
     color+=vec3(.92,.94,1.)*(1.9*exp(-dot(lamp,lamp)*62.)+.078*exp(-dot(lamp,lamp)*4.));
   }
 }
 if(!faced&&ground>31.){
   float cover=0.;
   vec3 cars=traffic(ro,dir,false,0.,cover);
   float visibility=smoothstep(31.,48.,ground);
   color=color*(1.-cover*visibility)+cars*visibility;
 }
 float mist=cloud(dir*vec3(17.,16.,23.)+vec3(.034*time,0.,0.));
 // Diffusion through the thin, suspended mist at long distances obscures
 // the angular boundary between the road and the bottom of the skyline.
 float distant=exp(-sq((dir.y+.003)*56.))*(faced?.067:1.);
 color=mix(color,vec3(.014,.012,.016)*(.57+mist),.59*distant);
 float falloff=exp(-sq((dir.y+.003)*16.))*(faced?.4:smoothstep(4.,28.,ground));
 color+=vec3(.057,.056,.061)*falloff*sq(mist);
 if(pass==2)color*=.106;
 pixel=vec4(film(color),mirrored==1?0.:1.);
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

export async function createRedline(gl,field){
 const car=carLayer(gl,motionGLSL,fixtures)
 const effects=fxLayers(gl,motionGLSL,fixtures,()=>roofContacts(512),car)
 let motion
 const layers=[{fragment:backdrop,reflect:true},rubber,car,...effects].map(layer=>({
   ...layer,draw(gl,small,pass,u){
     installMotion(gl,u,motion)
     if(layer.draw)layer.draw(gl,small,pass,u,motion)
     else gl.drawArrays(gl.TRIANGLES,0,3)
   }
 }))
 const batch=createProgramBatch(gl)
 const render=createSpace(gl,field,layers,batch)
 const expose=createExposure(gl,batch,redlineMotion)
 // Submit every link before tessellating the car and tracing roof contacts.
 // With KHR_parallel_shader_compile the driver can work during preparation.
 const linked=batch.finish()
 try{
   for(const layer of layers)layer.prepare?.()
 }finally{
   await linked
 }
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
   expose(shot,(at,sx,sy)=>{
     sample(at,0,sx,sy)
     return motion
   },controls)
   // Resolve the entire lit exposure before clipping the clay layer. The
   // right side therefore has exactly the same neighbours as pass zero.
   if(pass===3){
     gl.enable(gl.SCISSOR_TEST)
     gl.scissor(0,0,Math.round((controls.split??.5)*gl.drawingBufferWidth),gl.drawingBufferHeight)
     try{sample(shot,1)}finally{gl.disable(gl.SCISSOR_TEST)}
   }
 }
}
