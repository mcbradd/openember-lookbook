// All clocks are absolute. Instance IDs address regular birth times in the
// chassis history, so scrubbing neither moves deposits nor advances an RNG.
import {rainField} from './redline-rain.js?v=1'
import {redlineDynamics,redlineMotion} from './redline-motion.js?v=13'

// The motion spline already supplies total rear heat. Split that source
// by instantaneous wheel losses (newtons times metres per second). A
// 2 kW floor damps the ratio as both wheels approach free rolling.
const workHz=10,workSamples=48,workNow=workSamples-2
const workTicks=15*workHz
const tireWork=new Float32Array(workSamples+workTicks)
// The two rounded side outlets each have a 0.050 m^2 throat. Sample
// discharge speed in m/s and the sprung pose on the same 10 Hz clock
// as the tire work. These droplets stay airborne for under 0.4 s.
const ductSamples=6,ductNow=ductSamples-2
const ductState=new Float32Array((ductSamples+workTicks)*4)
const patchWatts=tire=>tire.fz*tire.slip-tire.fx*tire.scrub
for(let tick=0;tick<=workTicks;tick++){
 const {tires,watts,fan}=redlineDynamics(tick/workHz)
 if(fan.flow>0){
   const {suspension}=redlineMotion(tick/workHz)
   ductState.set([fan.flow/(2*.050),...suspension],(ductNow+tick)*4)
 }
 tireWork[workNow+tick]=(patchWatts(tires[2])-patchWatts(tires[3]))/(watts+2000)
}
tireWork[workNow+workTicks+1]=tireWork[workNow+workTicks]

const emission=`
const float chassisDrop=.032;
vec3 place(vec4 pose,vec3 p){
 p.xz=pose.xy+turn(-pose.z)*p.xz;
 return p;
}
vec3 speedAt(float age,vec3 p){
 float lo=max(0.,age-.0125);
 return (place(history(lo),p)-place(history(age+.0125),p))/(age+.0125-lo);
}
vec2 corner(){
 return vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1))*2.-1.;
}
`

// Two entrainment regimes. Water entrained in the tread hugs the road.
// The hot fraction rolls up, slowing down in the surrounding air. Each
// instance bounds an ellipsoid in metres. Its surface is never rendered.
const vaporVertex=`
flat out vec3 driftPath;
flat out float hemisphere;
// Four 10 Hz samples per uniform. Store 4.6 s of history and one
// sample past the current knot to interpolate fractional birth times.
uniform vec4 axleLoss[${workSamples/4}];
float driveBalance(float age){
 float tick=shotTime*${workHz}.;
 float t=max(0.,${workNow}.+fract(tick)-age*${workHz}.);
 int a=min(int(t),${workNow}),b=a+1;
 return mix(axleLoss[a/4][a%4],axleLoss[b/4][b%4],fract(t));
}
flat out vec3 origin,radii,dye,transport;
flat out float absorb;
out vec3 ray;
uniform vec4 duct[${ductSamples}];
vec4 ductAt(float age){
 float t=max(0.,${ductNow}.+fract(shotTime*${workHz}.)-age*${workHz}.);
 int j=min(int(t),${ductNow});
 return mix(duct[j],duct[j+1],fract(t));
}
void outletMist(){
 // Air carries some of the water drawn from the floor seal. The
 // visible fraction and the entrainment length are estimates.
 int i=gl_InstanceID-12*48-22;
 float side=i%2==0?-1.:1.;
 float tick=floor(shotTime*60.)-float(23-i/2);
 float age=shotTime-tick/60.;
 vec4 state=ductAt(age);
 if(state.x<.02)return;
 float pitch=state.y,roll=state.z;
 // Transform the 420 by 120 mm aperture in its historical sprung pose.
 float up=.052*cos(pitch)+.235*sin(pitch);
 vec3 port=vec3(1.091*side*cos(roll)-up*sin(roll),
                .348+state.w+1.091*side*sin(roll)+up*cos(roll),
                .235*cos(pitch)-.052*sin(pitch));
 vec4 pose=history(age);
 // Quadratic drag in still air: integrate dv/dt = -v^2/L.
 float travel=.58*log(1.+age*state.x/.58);
 float carry=(1.-exp(-6.5*age))/6.5;
 float seed=hash(917.+tick*3.+side);
 vec2 outward=turn(-pose.z)*vec2(side*travel,(seed-.5)*.15*travel);
 origin=place(pose,port);
 transport=speedAt(age,port)*carry;
 transport.xz+=outward;
 transport.y+=side*travel*sin(roll)-age*age*.91;
 origin+=transport;
 float span=.12+travel*.147;
 radii=vec3(span,.058+.128*travel,span);
 // The slit runs along the car's longitudinal axis.
 radii.xz+=abs(turn(-pose.z)*vec2(0.,.105));
 float wet=smoothstep(.012,.049,age)*(1.-smoothstep(.106,.386,age));
 absorb=.0005*state.x*wet*(.61+.39*pose.w)*(.68+.54*seed);
 dye=vec3(.553,.566,.60)+vec3(.069,.019,.024)*bayLight(origin.x);
}
void lampMist(){
   // A cone of illuminated rain mist along each guide, clipped against
   // the car by the same depth texture as the moving tire smoke.
   int row=gl_InstanceID/2;
   float side=gl_InstanceID%2==0?-1.:1.;
   float d=.17+.33*float(row);
   float spread=.31+.22*d;
   origin=carToWorld(vec3(side*(.74+.06*d),.34-.055*d,2.28+d));
   radii=vec3(spread,.087+.09*d,.45);
   dye=vec3(.68,.81,1.);
   absorb=(.025+.168*lamp)*amount*exp(-.68*d);
}
void tailMist(){
 // Direct backlighting through the shallow wake below the wing. The
 // casing shades the sides, with maximum transmission down the lamp axis.
 if(pass==6)return;
 float side=gl_InstanceID%2==0?1.:-1.;
 origin=carToWorld(vec3(.706*side,.549-chassisDrop,-2.70));
 vec3 v=normalize(worldToCar(camera())-vec3(.706*side,.549-chassisDrop,-2.70));
 float along=smoothstep(.80,.966,-v.z);
 radii=vec3(.48,.188,.48);
 // A strong crossflow strips coarse spray from the exposed lens.
 float crossflow=smoothstep(7.1,9.,(turn(yaw)*speedAt(.045,vec3(0.,.42,-2.38)).xz).x);
 absorb=.81046*history(.106).w*brake*along*(1.-.893*crossflow*smoothstep(.788,.898,-v.z));
 dye=vec3(1.84,.175,.232);
}
// Wind strips a film off the lamp return and into the lip of the wet
// endplate. The opaque depth clips this lamp mist just like tire spray.
void returnMist(){
 float work=history(.024).w;
 if(work<.04||pass==6)return;
 float side=gl_InstanceID%2==0?1.:-1.;
 origin=carToWorld(vec3(1.095*side,.863-chassisDrop,-2.41));
 radii=vec3(.157,.118,.157);
 absorb=.398*work*brake;
 dye=vec3(1.68,.122,.189);
}
// A film from the diffuser recirculates under the guides on the
// trailing side. Crossflow feeds a thinner sheet under the wing.
void guideMist(){
 if(pass==6)return;
 int slot=gl_InstanceID-(12*48+22+48);
 float side=slot%2==0?-1.:1.;
 vec2 velocity=turn(yaw)*speedAt(.024,vec3(0.,.4,-2.41)).xz;
 float work=history(.08).w;
 float peel=smoothstep(3.1,6.,-velocity.x);
 float crosswind=smoothstep(3.1,7.,velocity.x);
 float dry=smoothstep(2.8,4.,velocity.y);
 float flow=clamp(ductAt(.05).x*.04,0.,1.);
 vec3 view=normalize(worldToCar(camera())-vec3(0.,.49,-2.45));
 float rear=smoothstep(.16,.55,-view.z);
 float oblique=smoothstep(.28,.83,abs(view.x));
 if(slot<2){
   // The faster the yaw, the further the droplets settle below
   // the aperture. The observer affects scattering only.
   float roll=smoothstep(1.45,1.82,(history(0.).z-history(.05).z)/.05);
   origin=carToWorld(vec3(mix(.36987,.391,roll)*side,mix(.61419,.492,roll),-2.644));
   radii=vec3(.6225,.18558,.427);
   absorb=work*brake*rear*peel*mix(.752,1.61,oblique);
   dye=vec3(1.71429,.25289,.35289);
 }else{
   // Flow along the underside of the wing spreads the illuminated
   // water laterally. Only the scattering response depends on view.
   float wake=flow*crosswind;
   float lip=wake*smoothstep(.76,.946,-view.z);
   origin=carToWorld(vec3((.432-.055*wake)*side,.818+.01*wake,-2.53-.034*wake));
   radii=vec3(.605+.134*wake,.248-.108*wake,.22);
   absorb=work*brake*rear*crosswind*mix(.671,.12665+.503*lip,flow)*(1.-dry);
   dye=mix(vec3(1.071,.517,.561),vec3(.928,.034,.06)+vec3(.992,.222,.276)*lip,flow);
 }
}
void lingeringMist(){
 // Lingering mist behind the car before ignition and as the shot settles.
 // Tie it to the pavement. The tire-density pass isolates new emissions.
 if(pass==6)return;
 float residual=1.-smoothstep(1.37,3.3,shotTime)+smoothstep(13.4,14.6,shotTime);
 if(residual<.01)return;
 float key=float(gl_InstanceID);
 float a=hash(key),b=hash(key+33.),c=hash(key+13.);
 float phase=6.283185*shotTime/15.+key;
 origin=vec3(-3.89+1.57*a+.15*sin(phase),.38+.33*c+.11*cos(phase),-1.84+.61*b);
 radii=vec3(.38+.22*b,.29+.19*c,.45+.14*b);
 absorb=.185*residual;
 dye=vec3(.58,.31,.344);
}
void tireVapor(){
 int lane=gl_InstanceID%12;
 bool low=lane==2||lane==3;
 bool bank=lane==4||lane==5;
 bool tread=lane==6||lane==7;
 bool fan=lane==8||lane==9;
 bool curl=lane>=10;
 float side=lane%2==0?1.:-1.;
 float hz=fan?36.:tread?42.:bank?7.:curl?18.:low?21.:12.;
 float tick=floor(shotTime*hz)-float(47-gl_InstanceID/12);
 float birth=tick/hz;
 float age=shotTime-birth;
 float seed=1287.+tick*37.+float(lane)*19.;
 if(birth<.55||age>(tread?.46:fan?.45:low?1.4:bank?4.7:curl?1.44:3.9))return;
 vec4 pose=history(age);
 float start=birth*24.;
 float burnout=1.-smoothstep(58.,106.,start);
 float circle=smoothstep(126.,146.,start)*(1.-smoothstep(175.,195.,start));
 float drift=smoothstep(188.,204.,start)*(1.-smoothstep(214.,222.,start));
 float approach=smoothstep(212.,230.,start)*(1.-smoothstep(249.,266.,start));
 float finale=smoothstep(232.,268.,start);
 // Wet tread sends a compact sheet into the diffuser. Evaporation
 // follows the filtered traction work after the first rotation.
 float wet=burnout*(1.-smoothstep(.68,1.,history(age+.22).w));
 float life=2.27+burnout+1.56*approach-.49*circle;
 float fade=low?(1.-smoothstep(.31,1.27,age)):(1.-smoothstep(.46,life,age));
 float strength=pose.w*fade*smoothstep(.0,.074,age)*(1.-(low?.87:.993)*finale);
 if(!bank&&strength<.002)return;
 vec3 axis=vec3(1.064*side,.008,fan?1.64:-1.64);
 vec3 base=place(pose,axis);
 vec3 velocity=speedAt(age,axis);
 float r=hash(seed),s=hash(seed+1.),t=hash(seed+2.);
 // The moving tread entrains a second, lower stream as lateral slip builds.
 float wash=smoothstep(.24,1.33,-(turn(pose.z)*velocity.xz).x)*(1.-circle);
 float drag=(1.-exp(-age*3.9))/3.9;
 vec2 exhaust=turn(-pose.z)*vec2((.11+.51*s)*side,-2.4-1.64*r-4.2*circle);
 if(!low)exhaust.x-=burnout*1.68;
 vec2 wind=vec2(.16,-.58)+vec2(t-.5,r-.5)*.42;
 wind+=vec2(.45,1.13)*circle+vec2(-.96,1.17)*approach;
 float surge=1.-exp(-age*3.3);
 origin=base;
 origin.xz+=drag*(exhaust+.39*velocity.xz)+wind*age*(low?.41:1.);
 if(curl){
   float turnIn=smoothstep(132.,149.,start)*(1.-smoothstep(196.,207.,start));
   float turnOut=smoothstep(211.,224.,start)*(1.-smoothstep(238.,251.,start));
   float fresh=1.-smoothstep(22.,39.,start);
   float arc=1.-exp(-age*15.);
   if(fresh+turnIn+turnOut<.002)return;
   // Air trapped behind the diffuser rises faster than the thin wake
   // under it. Spin peels that recirculating pocket off in a tight arc.
   origin=base;
   vec2 outflow=turn(-pose.z)*vec2(-.21*side,-1.12-.27*s);
   origin.xz+=arc*outflow+drag*(velocity.xz*.41+outflow*.76);
   origin.xz+=arc*turnOut*mix(vec2(.53,-.49),vec2(-.67,.45),smoothstep(227.,239.,start));
   origin.y+=arc*(.442+.24*r+.185*fresh-.245*turnOut+.216*turnIn*smoothstep(.13,.47,age));
   origin.x+=.019*fresh*arc;
   origin.xy+=wet*surge*vec2(.19,-.165);
   float sweepOut=smoothstep(161.,177.,start)*(1.-smoothstep(198.,205.,start));
   // The back of the wheel cuts into the wake as the steering unwinds.
   // The youngest mist rides with the diffuser lip. Drag quickly removes
   // that momentum and leaves a low, hot pocket behind the axle.
   vec2 jet=turn(-pose.z)*vec2(-.37*side,-1.06-.27*s);
   float roll=smoothstep(166.,176.,start);
   vec2 brakeWash=origin.xz+arc*sweepOut*vec2(1.02,.65);
   origin.xz=mix(brakeWash,base.xz+arc*(jet+vec2(.579,.463))+drag*velocity.xz*.24,sweepOut*roll);
   float span=.105+arc*(.39+.12*s)+age*.24;
   origin.y=mix(origin.y-.232*sweepOut*arc,arc*(.376+.16*t)+age*.018,sweepOut*roll);
   origin+=vec3(-.03,-.048,-.162)*turnIn*arc;
   span+=(.309+.016*roll)*sweepOut*arc;
   radii=vec3(span,span*(.64+.24*turnIn+.44*turnOut-.095*sweepOut*roll),span);
   radii.y*=1.-.278*wet+.17*turnIn;
   absorb=strength*(1.+1.84*wet)*((.296+.16*sweepOut*roll)*turnIn+.55*fresh+.46*turnOut)*(1.-smoothstep(.46,1.33,age));
 }else if(fan){
   // Fine suspended droplets remain visible between individual ballistic
   // drops. The front jet narrows as the steering straightens on approach.
   float stream=smoothstep(15.,22.,start)*(1.-smoothstep(73.,124.,start));
   float burst=1.-smoothstep(20.,26.,start);
   float jet=age/(1.+1.53*age)*(1.+.083*burst);
   origin=base;
   origin.xz+=jet*(turn(-pose.z-frontSteer(age)[side>0.?0:1])*vec2((1.84-.74*burst)*side,-3.8+2.13*burst)+.37*velocity.xz);
   origin.y+=jet*(.31+.37*stream+.664*burst);
   float diameter=.068+jet*(1.14-.37*burst);
   radii=vec3(diameter,.036+jet*(.36+.7*stream),diameter);
   absorb=pose.w*(.056+.156*stream-.028*exp(-sq((start-57.)*.09)))*smoothstep(.0,.032,age)*(1.-smoothstep(.0,.42,age));
   origin.y+=wet*surge*.047;
   radii.y*=1.+.105*wet;
   absorb*=1.+1.285*wet;
   absorb*=.711+.289*smoothstep(18.,28.,start);
   absorb*=.87+.13*smoothstep(.0,1.,length(velocity.xz));
 }else if(tread){
   // Water picked up by the rear tread travels around the outer shoulder
   // and sheds at the lip of the wheel well.
   float angle=min(2.96,age*17.4);
   vec2 radial=vec2(-cos(angle),-sin(angle))*.386;
   origin=place(pose,vec3((1.115+.31*age)*side,.39+radial.x,-1.64+radial.y));
   origin+=velocity*age*.66;
   origin.y+=max(0.,age-.205)*.73;
   float size=.132+age*.57;
   radii=vec3(size,size*.9,size);
   absorb=strength*(.074+.124*burnout)*(1.-smoothstep(.167,.38,age))*(1.-.88*circle);
 }else if(bank){
   // Accumulate a larger coasting bank during the two changes of heading.
   // The first peels off toward the camera, the second is carried down
   // the apron. The final sweep entrains a much thinner layer of water.
   float peel=smoothstep(129.,141.,start)*(1.-smoothstep(150.,162.,start));
   float wall=smoothstep(160.,178.,start)*(1.-smoothstep(196.,205.,start));
   float sweep=smoothstep(249.,269.,start)*(1.-smoothstep(283.,296.,start));
   if(peel+wall+sweep<.003)return;
   float move=1.-exp(-1.88*age);
   origin=base;
   origin.xz+=drag*(velocity.xz*.24+turn(-pose.z)*vec2(side*.51,-3.2));
   origin.xz+=age*(peel*vec2(.81,.48)+wall*vec2(-2.99+(t-.5)*1.42,-3.08+(r-.5)*.84)+sweep*vec2(.88,-2.16));
   origin.z-=wall*age*smoothstep(-.96,1.51,velocity.z)*.76;
   origin.y+=move*(.52+.59*r+.02*peel-.049*wall);
   float span=(.13+(.92+.04*peel+.13*wall)*move+.151*age)*(.82+.34*t);
   radii=vec3(span,.83*span,span);
   float opacity=peel*.337*(1.-smoothstep(1.22,3.31,age));
   opacity+=wall*.52*(1.-smoothstep(1.37,4.25,age));
   opacity+=sweep*.129*(1.-smoothstep(.84,1.84,age));
   absorb=opacity*smoothstep(.23,.68,age)*(.52+.47*s);
 }else if(low){
   origin.xz-=vec2(.067,.554)*surge*circle;
   origin.y+=(.112+.23*circle)*surge*(.42+.95*t);
   origin.xz+=approach*surge*mix(vec2(.58,-1.97),vec2(1.222,1.17),smoothstep(226.,237.,start));
   // A low return flow feeds the bank from the inside of the turn.
   origin.xz+=smoothstep(.2,.69,age)*drift*vec2(-.396,-.798);
   origin.y+=smoothstep(.07,.39,age)*drift*.088;
   float span=.12+.38*surge+.24*age;
   radii=vec3(span,.063+(.17+.301*circle+.19*approach)*surge+.13*age,span)*(.97+.28*r);
   vec2 lateral=turn(-pose.z)*vec2(1.69*side+.95,-.63);
   origin.xz+=wash*drag*(lateral-.32*velocity.xz)+wash*age*vec2(.05,.34);
   origin.y+=wash*surge*.097;
   radii+=wash*surge*vec3(.52,.21,.89);
   radii.xz*=1.-.296*circle+.145*approach;
   absorb=strength*(1.+.53*wash)*(.41+.21*t)*(1.-.35*circle+.63*approach-.24*drift);
   if(finale>0.){
     origin.xz+=drag*finale*turn(-pose.z)*vec2(.6*side,-4.41);
     radii+=vec3(.69,.32,.69)*surge*finale;
     float damp=1.-smoothstep(.57,.88,age);
     absorb+=.052*fade*finale*damp*smoothstep(.04,.23,age)*(1.-smoothstep(292.,307.,start));
   }
 }else{
   float rise=.54+.52*s+burnout*(.15+.16*side)-.37*circle-.19*approach;
   rise-=.412*(1.-smoothstep(21.,35.,start))*(1.-smoothstep(.75,1.17,age));
   rise-=.021*(1.-smoothstep(28.,37.,start));
   origin.x+=.055*surge*(1.-smoothstep(25.,41.,start));
   float lift=1.-exp(-age*(2.42+5.96*burnout));
   origin.y+=rise*lift+.052*age;
   float span=.128+.434*surge+.21*min(age,2.8);
   radii=vec3(span,.81*span,span)*(.87+.32*r+.28*approach+.19*smoothstep(21.,35.,start)*burnout+.11*exp(-sq((start-105.)*.054)));
   origin.y+=wet*surge*.042;
   radii.y*=1.-.145*wet;
   origin.xz+=wash*drag*turn(-pose.z)*vec2(-.31,-2.48);
   radii.xz*=1.+.388*wash;
   absorb=strength*(1.+.331*wet-.04*wash)*(.58+.24*t)*smoothstep(.025,.155,age);
   absorb*=mix(1.,.38,burnout)*mix(1.,.6,circle)*(1.-.82*drift);
   absorb*=1.-.88*approach*(1.-smoothstep(.63,1.29,age));
   absorb*=1.+.39*burnout+.28*approach+.5*exp(-sq((start-112.)*.041));
   absorb*=1.+1.06*(1.-smoothstep(23.,35.,start));
   radii.xz*=1.+.115*approach*(1.-smoothstep(1.4,2.45,age));
   origin.xz+=approach*vec2(-.5,.32)*surge;
   origin.x-=.29*burnout*surge*smoothstep(27.,52.,start);
   // The oldest mist lofts and diffuses as the low sheet decelerates.
   float liftMix=approach*smoothstep(.8,1.84,age);
   origin.y+=.082*liftMix;
   radii.y*=1.+.058*liftMix;
   absorb*=1.-.187*liftMix;
 }
 // Backtrace the visible billows into the same chassis history as the
 // volume. The surface swirls follow the tread jet, then coast in air.
 if(!fan&&!tread&&!curl&&!bank){
   vec2 along=turn(pose.z)*velocity.xz;
   float rolling=smoothstep(.27,1.83,abs(along.y));
   float draft=1.-smoothstep(.25,2.7,abs(along.x));
   vec2 flow=mix(vec2(.81,-1.28),vec2(-.55,.17),burnout);
   flow=mix(flow,vec2(-.59,.58),approach)+draft*rolling*vec2(1.91,-.87);
   flow=turn(-pose.z)*flow+velocity.xz*(.91*wash-.18*approach);
   if(low)flow=turn(-pose.z)*(vec2(1.5,.13)*wash+vec2(2.29,.48)*approach)+velocity.xz*.40*approach;
   transport.xz=flow*age*(1.-wet);
 }
 // The returning wake follows the same characteristic path in both
 // turbulence bands. The envelope moves more slowly as the air mixes.
 // All displacements are in world metres and ages in seconds.
 float outer=smoothstep(2.6,5.1,velocity.x)*circle;
 float lee=approach*smoothstep(1.25,3.41,-velocity.z);
 if(bank||curl||low){
   float carry=1.-exp(-3.3*age);
   float layer=bank?1.:curl?.91:.56;
   float travel=age-carry/3.3;
   // Integrate the decaying inlet velocity and its slower counterflow.
   float cool=max(0.,age-.82);
   float coast=cool-(1.-exp(-3.*cool))/3.;
   vec3 roll=vec3(-.4458,.1919,1.8007)*travel
            +vec3(.1839,.207,-.6439)*(1.-exp(-2.4*age))
            -vec3(-.4255,.3253,1.3631)*coast;
   // As the chassis unwinds, the return flow steers the recirculating
   // layer. Couple the bank smoothly after it has left the wheel.
   float yawRate=(history(0.).z-history(.052).z)/.052;
   float spin=yawRate*2.1266;
   float steering=atan(spin-.2577);
   float slipstream=1.-cos(steering);
   float mature=smoothstep(.81,1.44,age);
   vec3 swept=vec3(.1124,.0433,-.1777)*sin(steering)+vec3(-.0814,.0027,-.0554)*slipstream;
   roll+=mature*(swept+vec3(.01,.05,.3617));
   roll+=vec3(.047,.127,-.103)*coast;
   vec3 advect=roll*outer*layer;
   // At ground level the initial spray is entrained by the turn.
   vec3 plume=vec3(.4911,.0691,-1.9208)*travel+vec3(.9218,.4135,-.4557)*age;
   advect+=lee*plume*(curl?1.:.75);
   driftPath=advect;
   transport+=advect;
   origin+=roll*outer*layer*.0996;
   origin+=lee*plume*.2230;
   radii*=1.+carry*(lee*.0419-outer*.0307);
   if(bank)radii.xz*=1.+.2073*outer*smoothstep(.61,1.46,age);
   if(curl){
      origin.y-=.052*lee*carry;
      radii.y*=1.+.2363*lee*carry;
   }
 }
 // As a fast return flow crosses the older bank, the diffuser carries
 // a low suspended fraction into the pocket vacated by the rear axle.
 float returnFlow=circle*smoothstep(2.9,4.8,-velocity.z)*(1.-smoothstep(2.1,4.4,velocity.x));
 float returnMix=returnFlow*smoothstep(.18,.74,age);
 float fogRatio=returnMix*(.34+.66*smoothstep(.4,.98,age));
 bool hotStream=!bank&&!tread&&!fan&&!low&&!curl;
 if(hotStream){
   vec3 turnWake=vec3(1.53,.367,-2.01)*returnMix;
   // Mixing carries the cooling aerosol with the apron crosswind.
   // Integrate a smooth acceleration from the coasting speed.
   float timeMix=max(age-1.485,0.);
   float mixed=timeMix-.125*(1.-exp(-timeMix/.125));
   float taper=max(age-2.03,0.);
   mixed-=taper-.3*(1.-exp(-taper/.3));
   vec3 breeze=vec3(-1.86,-.422,2.44)*approach*mixed;
   transport+=breeze;
   origin+=.133*breeze;
   origin+=turnWake;
   transport+=turnWake*.61;
   radii*=vec3(1.)+vec3(.76,.23,.81)*returnMix;
   absorb*=1.+fogRatio*4.35;
 }
 if(bank){
   // Wet aerosol settles as it leaves the diffuser and rolls into
   // the larger recirculating bank. Mixing then erases the difference.
   float sink=returnMix*(1.-smoothstep(1.03,2.06,age));
   origin+=vec3(.406,-.348,-.115)*sink;
   radii.y*=1.-.18*sink;
   absorb*=1.+1.16*sink;
 }
 // The denser water from the lee wheel settles under the hot layer.
 float crossed=approach*smoothstep(3.3,5.17,-velocity.z)*(1.-smoothstep(-2.26,.61,velocity.x));
 float slow=crossed*smoothstep(.084,.381,age);
 if(curl){
   origin.y-=.041*slow;
   origin.xz+=turn(-pose.z)*vec2(.09,.39)*slow;
   radii*=vec3(1.)+vec3(.15,.019,.22)*slow;
   absorb*=1.+.24*slow;
   absorb*=1.-.44*returnMix*(1.-smoothstep(.67,.99,age));
 }
 if(low){
   float ground=crossed*smoothstep(.11,.38,age);
   origin.xz+=ground*vec2(.193,-.226);
   origin.y-=.031*ground;
   radii.y*=1.+ground*.22;
   absorb*=1.+ground*.245;
 }
 // Carry a fraction of the air in the direction of travel. The
 // droplets coast until drag catches up and the film settles.
 if(low||curl){
   vec2 inlet=turn(-pose.z)*(low?vec2(1.0684,2.0529):vec2(.4533,.4286));
   vec2 along=inlet*crossed;
   transport.xz+=along*age;
   origin.xz+=along*surge*(low?.0532:.3852);
   origin.y+=slow*(low?.028:.0756);
 }
 // The first turn of the tread throws a fine film from the wet shoulder.
 // The load climbs rapidly, then the exposed tread dries out.
 float film=wet*smoothstep(.6,.99,burnout);
 if(film>.001&&!fan){
   float first=film*(1.-smoothstep(.20,.43,age));
   float foam=first*clamp((.525-pose.w)/(pose.w+.155),-.61,3.);
   if(tread){
     float lift=first*smoothstep(.026,.19,age);
     origin.xz+=turn(-pose.z)*vec2(.0737*side,.0464)*lift;
     origin.y-=.118*lift;
     radii.xz*=1.+first*.1338;
     absorb*=1.+first*.5880+foam;
   }else if(!low&&!bank){
     float up=first*smoothstep(.01,.23,age);
     if(curl)origin.y+=.0378*up;
     else origin.y-=.0056*up;
     origin.y+=.0030*film*smoothstep(.23,.66,age);
     absorb*=1.+.19*film*smoothstep(.32,.53,age);
     radii.y*=1.-first*.064;
     absorb*=1.+.8579*foam-.54*film*smoothstep(.232,.36,age)*(1.-smoothstep(.40,.55,age));
     radii.xz*=1.+first*.044;
   }
 }
 // Empirical plume transport for each emission regime. XYZ gives the
 // limiting displacement in world metres, W the fractional change in
 // radius. The release curve preserves the original contact at age zero.
 vec4 plume=vec4(0.);
 float drifting=smoothstep(.22,.68,age);
 float cooling=smoothstep(.62,1.45,age);
 if(fan){
   plume=mix(vec4(-.0158,.0071,.0128,-.0297),vec4(.0067,-.0066,.0095,-.0328),wet);
 }else if(curl){
   plume=mix(mix(vec4(-.0805,.0581,.0805,-.1002),vec4(.0070,.0691,.0438,.0755),approach),vec4(-.0022,.0010,-.0011,.0032),film);
 }else if(bank){
   plume=mix(vec4(-.0417,-.0023,.0417,-.0212),mix(vec4(.1127,.0647,-.1127,.0654),vec4(.0340,-.0276,.0446,.0045),cooling),smoothstep(160.,180.,start));
   plume=mix(plume,vec4(-.0028,-.0259,-.0172,-.0034),finale);
 }else if(low){
   vec4 outflow=mix(vec4(.0157,.0076,-.0157,-.003),vec4(.027,-.0004,.0116,.0088),wash);
   vec4 recirculation=mix(vec4(-.0274,.005,-.0408,.0543),vec4(.0553,.0297,.0049,.0637),drifting);
   plume=mix(outflow,recirculation,approach);
 }else if(!tread){
   plume=mix(vec4(-.0473,-.0204,.0473,.0207),vec4(-.0001,.0002,-.0018,-.0017),burnout);
 }
 float coupling=1.-exp(-age*(fan?13.:5.));
 origin+=plume.xyz*coupling;
 radii*=1.+plume.w*coupling;
 // Side imbalance survives in the suspended hot fraction. Low spray
 // strikes both sills and mixes more rapidly before entering the wake.
 float localWork=side*driveBalance(age);
 if(!fan)absorb*=1.+localWork*(bank?.19:low?.22:.49);
 if(!fan)absorb*=mix(1.,pow(max(.001,pose.w),.081),wet);
 if(absorb<.002)return;
 // Tie backlighting to the same rail and actual illuminated tail apertures
 // that drive the coachwork and puddle reflections.
 vec3 body=worldToCar(origin);
 // Rapid forward motion draws air into the lower-pressure wake.
 // Advection sweeps the old diffuse pocket past the side of the car.
 vec2 draft=turn(yaw)*speedAt(.02,vec3(0.,.3,-1.64)).xz;
 float drawdown=smoothstep(2.79,3.46,draft.y)*smoothstep(1.,4.04,draft.x);
 float clearing=exp(-sq((body.x-.592)*.674)-sq((body.z+4.58)*.461));
 if(bank||curl||low)absorb*=1.-.955*drawdown*clearing;
 // The bow wave clears a path through the coasting bank.
 if(bank){
   float bow=exp(-sq(body.x*.39)-sq((body.z-1.81)*.58));
   absorb*=1.-.996*bow*drift;
 }
 // A passing curtain of air entrains the edge of a nearby tire plume.
 // Weight overlap in the cross section of the expanding jet.
 float lateral=abs(body.x)-1.091;
 if(lateral>0.&&lateral<2.7){
   vec4 air=ductAt(min(.38,.064*lateral*(1.+lateral)));
   float spread=.13+.17*lateral+.28*radii.y;
   float overlap=exp(-sq((body.y-.4)/spread)-sq((body.z-.235)/(spread+.21)));
   float dose=.012*air.x*overlap*smoothstep(.0,.18,age)
             *smoothstep(.0,.23,lateral)*(1.-smoothstep(.36,2.7,lateral));
   vec3 washout=carBasis()*vec3(sign(body.x)*dose,.085*dose,0.);
   origin+=washout;
   transport+=washout;
   absorb*=1.-.52*dose;
   radii.y*=1.+.51*dose;
   body=worldToCar(origin);
 }
 float overhang=abs(dot(origin,apronNormal)-apronOffset);
 float bay=bayLight(origin.x)*exp(-.011*sq(overhang-3.))*smoothstep(-9.,1.,origin.x);
 float red=bay*(.224+.243*burnout)*(low?.25:1.);
 if(bank)red=red*1.887+.09*smoothstep(161.,177.,start)*(1.-smoothstep(209.,224.,start));
 if(tread||fan)red=0.;
 float tail=exp(-.58*sq(max(abs(body.x)-.89,0.))-.8*sq(body.z+2.63)-1.84*sq(body.y+chassisDrop-.61));
 float head=exp(-sq(abs(body.x)-.74)-sq((body.z-2.78)*.68));
 float level=(low||tread||fan?.61:.554)+.045*r+.092*min(origin.y,1.4)+.021*approach;
 dye=vec3(.964,.966,1.031)*level+vec3(.79+.73*smoothstep(19.,30.,start)*(1.-smoothstep(30.,40.,start)),-.146,-.017)*red+vec3(.32)*head*lamp;
 float spill=low?.25+.33*circle:tread?.05:curl?exp(-5.21*age):1.;
 dye+=vec3(.91,-.27,-.15)*tail*(1.-.62*circle*smoothstep(.18,.54,age))*(.041+.82*brake)*spill;
 if(low)dye-=vec3(.028,.041,.047)*wash;
 if(low)dye+=vec3(.089,-.139,-.094)*finale;
 if(curl)dye+=vec3(.69,-.26,-.15)*circle*exp(-age*4.3);
 if(curl){
   float settled=smoothstep(.16,.53,age);
   float pocket=smoothstep(167.,177.,start)*(1.-smoothstep(198.,205.,start));
   dye=mix(dye,vec3(.6,.613,.645)+vec3(.19,.106,.13)*smoothstep(160.,176.,start),circle*settled);
   dye=mix(dye,mix(vec3(1.171,.415,.504),vec3(.948,.724,.759),smoothstep(.009,.237,age)),pocket);
 }
 if(bank)dye-=vec3(.114,.172,.181)*finale;
 if(bank)dye+=vec3(-.117,-.123,-.135)*(1.-smoothstep(160.,180.,start));
 if(bank)dye+=mix(vec3(.106,.139,.112),vec3(.003,-.068,-.068),smoothstep(.47,1.33,age))*smoothstep(160.,180.,start);
 if(!low&&!bank&&!fan)dye-=vec3(.011,.047,.074)*burnout*smoothstep(21.,42.,start);
 if(!low&&!bank&&!fan&&!tread)dye+=wet*vec3(.305,.173,.158);
 if(fan)dye*=vec3(1.18,1.01,1.012);
 if(!fan&&!tread)dye+=vec3(.43,.095,.109)*film*smoothstep(.29,.52,age);
 if(tread||fan)dye+=vec3(.18,.03,.039)*exp(-sq((start-22.)*.25));
 if(low)dye+=vec3(.061)*approach;
 if(low)dye+=vec3(.011)*drift;
 if(!low&&!fan&&!tread&&!curl&&!bank)dye-=vec3(.014,.061,.071)*smoothstep(93.,108.,start)*(1.-smoothstep(120.,138.,start))*smoothstep(.7,1.26,age);
 if(!low&&!bank)dye-=vec3(.041,.109,.109)*approach*smoothstep(1.27,2.09,age);
 if(curl)dye*=1.-.276*smoothstep(211.,229.,start)*(1.-smoothstep(237.,243.,start));
 if(low)dye+=vec3(.268,.031,.041)*circle*tail;
 if(curl)dye+=vec3(.267,.095,.095)*circle*tail;
 // Extinction and the source spectrum change together. Early spray
 // carries the neon colour. The older fog returns to street lighting.
 if(bank){
   float chilled=smoothstep(.45,1.5,age);
   float peeled=1.-smoothstep(160.,180.,start);
   dye+=mix(mix(vec3(.001,.003,-.033),vec3(-.039,-.027,-.054),chilled),
            vec3(.049,.015,.024),peeled)+vec3(.08,.016,.015)*finale;
   absorb*=mix(.94+.23*chilled,1.217,peeled);
 }else if(low){
   dye+=vec3(.046,-.006,-.019)*wash+vec3(-.041,.006,-.047)*approach;
   absorb*=1.+.215*wash+.02*approach;
 }else if(!fan&&!tread&&!curl){
   float hot=burnout*(1.-wet);
   dye+=vec3(-.061,-.029,-.047)*hot+vec3(.014,-.008,-.026)*(wash-.5*circle);
   absorb*=1.+.217*hot;
 }
 // Joint photometric fit for the thin wet film and cooler banks.
 // RGB adjusts the scattered radiance. W scales optical depth, with
 // a lower bound to keep the mixture non-negative under overlap.
 float cloudAge=smoothstep(.36,1.11,age);
 float load=clamp(pose.w*(1.+localWork*.49),0.,1.);
 float tireHeat=smoothstep(.37,.87,load);
 float exposed=smoothstep(.1,1.13,origin.y);
 float nearby=exp(-.144*dot(body.xz,body.xz));
 vec4 response=vec4(0.);
 if(fan){
   response=mix(vec4(-.0774,-.0451,-.0600,.2392),vec4(-.0506,.0658,.0436,.0111),wet);
 }else if(tread){
   response=vec4(.0207,.0112,.0109,.1289)*wet;
 }else if(curl){
   response=mix(mix(vec4(-.0374,.0250,.0137,.2011),vec4(-.0226,-.0112,.0039,.2042),approach),vec4(-.1052,-.1148,-.1176,.0886),wet);
 }else if(bank){
   float rising=smoothstep(160.,180.,start);
   response=mix(vec4(-.0012,.0250,.0162,.0714),mix(vec4(-.0059,-.0633,-.0545,.2340),vec4(.0345,.0102,.0085,-.2040),cloudAge),rising);
   response=mix(response,vec4(-.0701,.0079,.0089,-.1193),finale);
 }else if(low){
   response=mix(mix(vec4(-.0033,-.0394,-.0442,.3669),vec4(-.0022,-.0021,.0089,.2570),wash),vec4(-.1893,-.0736,-.0626,-.5027),circle);
   response=mix(response,mix(vec4(.0201,.0193,.0163,.1803),vec4(-.1360,-.0379,-.0413,.4859),cloudAge),approach);
 }else{
   response=mix(mix(vec4(-.0536,.0049,-.0028,.1830),vec4(-.0303,-.0402,-.0449,.1585),cloudAge),vec4(.0382,.0038,.0037,.2021),burnout);
   response=mix(response,vec4(-.0432,-.0258,-.0287,.0409),wet);
   response+=vec4(.0995,.0332,.0314,-.3322)*(1.-tireHeat)+vec4(.0639,.0062,.0188,-.3314)*wash;
 }
 response+=vec4(-.0913,.0020,.0032,.2540)*(exposed-.5)+vec4(.0216,.0260,.0228,.0514)*tail+vec4(-.2148,-.1214,-.1177,-.0678)*nearby*(1.-wet);
 dye+=response.rgb;
 if(bank){
   dye+=vec3(.039,.061,.067)*returnMix*(1.-smoothstep(1.,1.61,age));
   float mixed=outer*smoothstep(.56,1.45,age);
   dye-=vec3(.76,1.,1.05)*mixed*.019;
   absorb*=1.+mixed*.1862;
   radii.y*=1.+mixed*.0763;
 }
 if(curl){
   dye-=vec3(.93,1.,1.04)*.0386*lee;
   dye-=vec3(.101,.177,.161)*returnMix;
   dye+=vec3(.106,.122,.139)*circle*smoothstep(2.62,3.57,-velocity.x)*smoothstep(.075,.32,age);
 }
 if(hotStream)
   dye+=vec3(.049,-.009,.001)*returnMix-vec3(.88,1.,1.06)*(.032*fogRatio+.027*circle*smoothstep(.38,.83,age));
 if(curl){
   dye+=vec3(.13678,.0569,.07937)*slow;
   float backlit=tail*circle*(1.-smoothstep(.21,.47,age));
   dye+=vec3(.02366,.05185,.04485)*backlit;
   absorb*=(1.-.12878*backlit)*(1.-.0011*slow);
 }
 if(low){
   dye+=vec3(.07618,.0078,.04226)*slow;
   absorb*=1.+slow*.5282;
   // A thin tire film separates into droplets under lateral shear.
   // Coarse water falls out quickly, leaving fine mist in suspension.
   float spin=abs(pose.z-history(age+.05).z)/.05;
   float shear=finale*smoothstep(2.11,2.41,spin);
   float fallout=shear*smoothstep(.304,.466,age);
   absorb*=1.-.725*fallout;
   float sheet=shear*smoothstep(.095,.29,age);
   // As the sheet mixes, it thickens and drifts back to the road.
   float loft=sheet*(1.-smoothstep(.41,.9,age));
   radii.y*=1.-.515*loft;
   origin.y+=.165*loft;
   absorb*=1.+.18*sheet-.266*fallout;
   dye+=vec3(.022,.11,.078)*sheet;
 }
 absorb*=max(.16,1.+response.a);
 // Cool water catches reflected light from below. Turbulent air in the
 // near wake retains the much more directional overcast skylight.
 float coast=smoothstep(.42,1.11,age);
 float straight=(1.-burnout)*(1.-circle)*(1.-drift)*(1.-approach)*(1.-finale);
 float wetborne=burnout*(1.-wet);
 float rise=0.,span=0.,push=0.;
 if(hotStream){
   float speed=length(velocity.xz);
   wetborne*=smoothstep(.16,.38,speed)*(1.-smoothstep(.63,1.33,speed));
   float lift=approach*smoothstep(.68,1.39,age)*(1.-smoothstep(2.05,2.61,age));
   float wake=burnout*smoothstep(.65,1.8,(turn(pose.z)*velocity.xz).y)*smoothstep(.56,.89,age);
   float released=straight*wash*(1.-smoothstep(.48,.95,age));
   float chill=lift*smoothstep(1.16,1.97,age);
   rise=.019*wetborne+.049*straight*coast+.016*lift-.075*wake;
   span=.054*wetborne+.043*straight*coast+.037*lift;
   push=.036*wetborne+.021*straight*coast+.12*wake;
   absorb*=1.+.063*wetborne+.065*straight+lift*(.188+.21*chill)+.19*wake-.034*released;
   dye+=vec3(.037,.018,.018)*wetborne+vec3(.022,.023,.024)*chill-vec3(.038,.001,.001)*released;
   hemisphere=-.061*wetborne-.274*straight*coast-.098*lift-.197*chill+.18*wake;
 }else if(bank){
   float peel=1.-smoothstep(160.,180.,start);
   float spread=1.-smoothstep(1.51,2.19,age);
   float chilled=peel*spread;
   float cold=peel*outer*smoothstep(.68,1.64,age);
   float turnover=(1.-peel)*(1.-finale);
   float wall=turnover*smoothstep(1.08,1.57,age)*(1.-smoothstep(2.36,2.76,age));
   float mixout=peel*smoothstep(1.7,2.29,age);
   rise=.042*cold+.014*wall;
   span=.077*chilled-.025*wall;
   push=.083*chilled-.018*wall;
   absorb*=1.+.217*chilled+.43*wall-.31*mixout;
   // Exhaust clears a narrow opening in the old bank behind the guide.
   float tunnel=exp(-sq(body.x*.59)-sq((body.z+4.48)*.56));
   absorb*=1.-.84*tunnel*smoothstep(.69,1.13,age);
   dye+=vec3(-.078,-.063,-.063)*cold+vec3(.013,.017,.02)*wall-vec3(.029,.018,.019)*turnover*(1.-smoothstep(.74,1.38,age));
   hemisphere=.554*cold-.328*wall;
 }else if(low){
   float contact=straight*wash;
   float water=drift*(1.-approach)+.615*approach*(1.-finale);
   rise=-.046*contact+.041*water;
   span=.027*contact+.081*water;
   push=-.079*contact;
   dye+=vec3(.036,-.008,-.009)*contact+vec3(-.024,-.019,-.013)*drift;
   hemisphere=.314*contact+.203*water;
 }else if(fan){
   float pickup=wetborne*smoothstep(.17,.94,length(velocity.xz));
   rise=.05*pickup;
   span=.045*pickup;
   push=-.056*pickup;
   dye-=vec3(.015,.024,.023)*pickup;
   hemisphere=-.21*pickup;
 }
 // Couple the displacement to the expanding radius in metres. Keep
 // the initial contact on the wheel, even for a fresh low sheet.
 float shift=push*sqrt(radii.x);
 origin+=vec3(shift,rise*sqrt(radii.y),-1.15*shift)*smoothstep(0.,.085,age);
 radii.y*=1.+span;
}
void main(){
 gl_Position=vec4(2.,2.,2.,1.);
 absorb=0.;
 transport=vec3(0.);
 driftPath=vec3(0.);
 hemisphere=0.;
 if(directed==0)lampMist();
 else if(gl_InstanceID>=12*48+22+48)guideMist();
 else if(gl_InstanceID>=12*48+22)outletMist();
 else if(gl_InstanceID>=12*48+20)tailMist();
 else if(gl_InstanceID>=12*48+18)returnMist();
 else if(gl_InstanceID>=12*48)lingeringMist();
 else tireVapor();
 if(absorb<.002)return;
 vec3 dist=origin-camera();
 if(mirrored!=0)dist.y=-dist.y;
 vec3 q=dist*basis();
 float z=-q.z;
 float radius=max(radii.x,radii.z);
 if(z<=-radius)return;
 // Conservative projected bounds including the nearer rim of the volume.
 vec2 bounds=vec2(radius,length(basis()[1]*radii));
 vec2 ex=(bounds+abs(q.xy)*radius/max(.03,z))/max(.03,z-radius);
 vec2 slope=q.xy/max(.03,z)+corner()*ex;
 ray=basis()*vec3(slope,-1.);
 if(mirrored!=0)ray.y=-ray.y;
 gl_Position=vec4(center()*2.-1.+2.*lens()*slope/frame(),0.,1.);
}
`

const vaporFragment=`
flat in vec3 driftPath;
flat in float hemisphere;
uniform highp sampler2D opaqueDepth;
uniform bool clipBody;
flat in vec3 origin,radii,dye,transport;
flat in float absorb;
in vec3 ray;
out vec4 pixel;
void main(){
 if(before())discard;
 vec3 ro=camera();
 vec3 p=(origin-ro)/radii,d=ray/radii;
 float inv=1./dot(d,d);
 float t=dot(d,p)*inv;
 vec3 mid=d*t-p;
 float r2=dot(mid,mid);
 if(r2>=1.)discard;
 float dz=sqrt((1.-r2)*inv);
 float entry=max(.061,t-dz),exitDepth=t+dz;
 if(ray.y<0.)exitDepth=min(exitDepth,-ro.y/ray.y);
 else if(ro.y<0.)entry=max(entry,-ro.y/ray.y);
 if(clipBody&&mirrored==0){
   float z=texelFetch(opaqueDepth,ivec2(gl_FragCoord.xy),0).r;
   exitDepth=min(exitDepth,.06/(1.000125-z));
 }
 if(entry>=exitDepth)discard;
 vec3 world=ro+ray*mix(entry,exitDepth,.44);
 vec3 w=(world-transport)*4.2-vec3(.61,1.6,-.93)*shotTime;
 if(directed==0)w-=vec3(1.5*steering-.36,-.6,.5)*time;
 float wave=n(w*.61);
 float billow=cloud(w+2.*wave);
 float density=smoothstep(-.105,.49,1.-r2+1.1*(billow-.58));
 float depth=(exitDepth-entry)*length(d);
 float alpha=1.-exp(-absorb*depth*density*(.26+.8*billow));
 if(alpha<.002)discard;
 // Integrate extinction along the obstructed ray. Bias the representative
 // depth toward the viewer for denser chords and reject submerged portions.
 float sampleDepth=mix(entry,exitDepth,.39-.19*alpha);
 gl_FragDepth=1.000125-.06/sampleDepth;
 float shade=.63+.21*billow+.18*wave+.19*mid.y;
 float turn=smoothstep(5.7,6.5,shotTime)*(1.-smoothstep(7.65,8.36,shotTime));
 float airborne=smoothstep(-.21,1.02,world.y);
 shade*=mix(1.,.493+.612*airborne+.129*(wave-.5),turn);
 float floc=smoothstep(6.96,7.47,shotTime)*(1.-smoothstep(7.8,8.44,shotTime));
 float rumple=n((world-driftPath)*.92+vec3(.65*wave,1.3*wave-shotTime*.8,.35*wave));
 shade*=1.+floc*(.017+1.13*(rumple-.5)-.55*(1.-smoothstep(.04,.54,world.y)));
 // The cooling bank opens into eddies as denser pockets sink.
 float grey=1.-smoothstep(.045,.16,abs(dye.r-dye.g));
 shade*=1.+grey*floc*(.05+.602*(2.*wave-1.));
 alpha*=1.-floc*.915*(1.-smoothstep(.33,.73,rumple))*(1.-airborne);
 alpha*=1.-floc*grey*.506*(1.-smoothstep(.24,.998,world.y));
 // Multiple scattering inside the hot suspended mist softens local
 // shadow variations, including near the bottom of each plume.
 float hot=smoothstep(.089,.28,dye.r-dye.g)*smoothstep(6.91,7.45,shotTime)*(1.-smoothstep(8.57,8.98,shotTime));
 shade=mix(shade,.842,hot*.74);
 shade*=1.+hemisphere*mid.y;
 pixel=vec4(pass==6?vec3(1.):dye*shade,alpha);
}
`

// A narrow optical core and a much wider scattering lobe share the two
// projected ends of each lamp. Widths are physical and scale with range.
const glareVertex=`
out vec2 uv;
flat out vec2 span;
flat out float gain;
flat out int front;
flat out vec2 facingView;
flat out vec2 aperture[4];
// Project the four dipped-beam lenses from their recesses, retaining
// parallax where the lamp foreshortens at the far side of the nose.
vec3 projector(float side,float i){
 // Mounting centers of the curved faces on the carrier, in metres.
 const vec3 centers[4]=vec3[4](
   vec3(.72988,.32615,2.55059),vec3(.79459,.33187,2.49593),
   vec3(.87174,.33760,2.43665),vec3(.93836,.34332,2.38564));
 vec3 p=centers[int(i)];
 return vec3(side*p.x,p.y-chassisDrop,p.z);
}
void main(){
 front=gl_InstanceID<2?1:0;
 float side=gl_InstanceID%2==0?1.:-1.;
 vec3 a=front==1?vec3(.456*side,.327,2.549):vec3(.313*side,.7545,-2.513);
 vec3 b=front==1?vec3(1.015*side,.377,2.327):vec3(0.972*side,0.738,-2.368);
 vec3 sight=normalize(worldToCar(camera())-vec3(.75*side,.328,2.48));
 float incidence=sight.x*side;
 facingView=vec2(incidence,sight.y);
 float slant=smoothstep(.04,.61,incidence)*(1.-smoothstep(.796,.956,incidence));
 float lift=.024*slant+.023*smoothstep(.046,.195,sight.y);
 float farSide=1.-smoothstep(-.64,-.25,incidence);
 if(front==1){
   a.y+=lift+.008*farSide;
   b.y+=lift-.019*farSide;
 }
 a.y-=chassisDrop;
 b.y-=chassisDrop;
 vec3 eyeLocal=worldToCar(camera());
 if(front==0){
   vec3 look=normalize(eyeLocal-(a+b)*.5);
   facingView.y=look.y;
 }
 float dir=front==1?1.:-1.;
 float facing=dot(eyeLocal-(a+b)*.5,vec3(.26*side,0.,dir));
 gain=smoothstep(-.1,2.3,facing);
 vec4 p=project(carToWorld(a)),q=project(carToWorld(b));
 if(gain<=0.||min(p.w,q.w)<.1){gl_Position=vec4(2.,2.,2.,1.);return;}
 float z=.5*(p.w+q.w);
 vec2 ndc=.5*(p.xy/p.w+q.xy/q.w);
 for(int i=0;i<4;i++){
   vec4 o=project(carToWorld(projector(side,float(i))));
   aperture[i]=(o.xy/max(.1,o.w)-ndc)*frame()*(.5*z/lens());
 }
 span=(q.xy/q.w-p.xy/p.w)*frame()*(.25*z/lens());
 uv=corner()*(abs(span)+vec2(.97,.54));
 // The lobe belongs to the air just in front of the emitter, avoiding
 // coplanarity with the illuminated guide and its frame.
 float depth=min(p.w,q.w)-.39;
 gl_Position=vec4(ndc+2.*lens()*uv/(frame()*z),1.00025-.12/max(.08,depth),1.);
}
`
const glareFragment=`
in vec2 uv;
flat in vec2 span;
flat in float gain;
flat in int front;
flat in vec2 facingView;
flat in vec2 aperture[4];
out vec4 pixel;
void main(){
 if(before())discard;
 float k=clamp(dot(uv,span)/max(.00001,dot(span,span)),-1.,1.);
 vec2 v=uv-k*span;
 float r=length(v);
 vec3 light;
 if(front==1){
   float beam=.805*lamp*smoothstep(.0,.053,lamp)*(1.+.29*smoothstep(14.,14.26,shotTime)-.13*smoothstep(14.33,14.4,shotTime));
   beam+=.108*smoothstep(14.,14.245,shotTime)*(1.-smoothstep(14.28,14.37,shotTime));
   beam*=1.-.38*smoothstep(1.3,3.84,shotTime)*(1.-smoothstep(4.89,6.25,shotTime));
   float sideScatter=1.-smoothstep(-.64,-.33,facingView.x);
   float forward=1.-smoothstep(.19,.51,abs(facingView.x));
   float low=1.-smoothstep(.035,.108,facingView.y);
   float slant=smoothstep(-.06,.45,facingView.x);
   beam*=1.+.76*forward*low+.175*smoothstep(.53,.68,facingView.x);
   beam+=2.47*lamp*(1.-smoothstep(.04,.105,lamp));
   float wide=exp(-sq(uv.x*2.69)-sq((uv.y+.042-.014*sideScatter)*6.12));
   float mist=exp(-sq(uv.x*1.7)-sq(uv.y*4.45));
   float core=exp(-r*58.);
   float flare=exp(-sq(v.y*31.)-sq(v.x*5.8));
   float bright=(.576*(1.-.272*sideScatter)*wide+.075*(1.-.426*sideScatter)*mist+.084*flare)*beam+(.353-.134*beam+.118*forward+.086*slant)*core;
   // Dipped lenses sit just under the continuous running light. Integrate
   // a soft falloff around the four recessed modules, with the outer
   // elements carrying more of the beam at oblique angles.
   float group=0.;
   for(int i=0;i<4;i++){
     vec2 module=aperture[i];
     group+=(.124+.023*float(i))*exp(-sq(length((uv-module)*vec2(11.5,17.4))));
   }
   float dipped=group*.49*smoothstep(.08,.35,lamp);
   // At the far corner the dipped units overlap. Their shared
   // forward lobe scatters through a longer column of mist.
   float scatter=.471*exp(-sq((uv.x+.259)*4.9)-sq((uv.y+.029)*7.88));
   scatter+=.4*exp(-sq((uv.x+.034)*5.1)-sq((uv.y-.022)*12.7));
   // The outer lobe fills before the core reaches full output. The
   // same weather attenuation that limits the beam limits this spill.
   float transmission=clamp(beam/max(.805*lamp,.05),0.,1.);
   float scatterPower=smoothstep(.05,.878,beam)*(1.+1.5*sat(lamp)*(1.-sat(lamp)))*mix(1.,transmission,.95);
   bright=mix(bright,(scatter+.026*mist)*scatterPower+.29*core,sideScatter);
   dipped*=1.-.72*sideScatter;
   // A little residual scatter from the warmed glass remains as
   // the dipped bank powers down on the return.
   float residual=smoothstep(14.,14.26,shotTime)*(1.-smoothstep(.0,.035,lamp));
   bright+=.071*residual*exp(-r*9.);
   bright+=(.024-.012*sideScatter)*exp(-r*17.)+.052*slant*smoothstep(.42,.91,k)*exp(-r*18.);
   light=vec3(.962,1.,1.074)*bright+vec3(.92,1.,1.03)*dipped;
   // Extinction in the water column attenuates the underlying scarlet
   // paint. Otherwise additive white scattered light remains pink.
   pixel=vec4(light*gain,min(.96,((.963+.202*sideScatter-.37*sideScatter*core)*bright+.924*dipped)*gain));
   return;
 }else{
   float broad=exp(-sq(uv.x*2.33)-sq(uv.y*3.88));
   float shoulder=exp(-r*9.9);
   float fine=exp(-r*18.65);
   light=(.36+.49*brake)*vec3(1.163,.043,.057)*(.182*broad+.502*shoulder);
   light+=vec3(.64,.061,.071)*fine;
   light.r*=.907+.233*smoothstep(.845,.967,brake);
   // Keep the twin light guides visible inside the scattering lobe.
   // The outer falloff restores transmittance in clear air.
   float innerHalo=smoothstep(.02,.061,r)*(1.-smoothstep(.11,.31,r));
   float opacity=(.448*broad+.368*shoulder+.229*fine)*(.067+.99*innerHalo)*(1.-smoothstep(.084,.315,r));
   // Looking across the guide at road height, the rain entrained by
   // the lip forms a narrow backlit sheet just above the aperture.
   float skim=1.-smoothstep(.0,.13,facingView.y);
   float sheet=exp(-sq(uv.x*2.41)-sq((uv.y-.055)*23.));
   light.r*=1.-skim*.437;
   light.gb*=1.-.27*skim;
   light+=vec3(1.,.27,.31)*skim*.53407*sheet;
   // Glancing light reflected in the underside of the wing.
   float lip=exp(-sq(uv.x*3.31)-sq((uv.y-.159)*12.62));
   light+=vec3(1.,.128,.148)*skim*lip*.1647;
   float rim=smoothstep(.11,.177,facingView.y)*smoothstep(.87,.98,brake);
   opacity+=rim*.22919*shoulder;
   light.r-=rim*.04948*shoulder;
   light+=rim*vec3(.221,.45,.47)*.28768*fine;
   light.gb*=1.-.60063*rim;
   pixel=vec4(light*gain,min(.96,opacity*gain));
 }
}
`

// One swept strip per guide endpoint. A fainter high reflection follows
// each end of the wing. All samples use the current view of prior poses.
const trailVertex=`
out vec2 ribbon;
out float intensity;
out float moisture;
out float lateral;
out vec2 guide;
void main(){
 float f=shotTime*24.;
 // Empirical shutter envelopes for the two turns and their short echo.
 float first=smoothstep(140.,156.,f)*(1.-smoothstep(168.,181.,f));
 float second=smoothstep(279.,291.,f)*(1.-smoothstep(322.,335.,f));
 float echo=smoothstep(191.,205.,f)*(1.-smoothstep(214.,223.,f))
           +smoothstep(230.,238.,f)*(1.-smoothstep(255.,271.,f));
 float side=gl_InstanceID%2==0?1.:-1.;
 bool fog=gl_InstanceID>=6;
 int tip=(gl_InstanceID%6)/2;
 float u=float(gl_VertexID/2)/64.;
 float signY=gl_VertexID%2==0?1.:-1.;
 float returning=smoothstep(308.,324.,f);
 float age=u*(.62+.2186*first+.547*echo*smoothstep(229.,249.,f)+.18*second+.312*returning+.136*second*exp(-sq((f-301.)*.17)));
 vec4 pose=history(age);
 vec3 mount=tip==0?vec3(.293*side,.731,-2.458):tip==1?vec3(.99*side,.699,-2.353):vec3(1.12*side,1.189,-2.477);
 mount.y-=chassisDrop;
 vec3 velocity=speedAt(age,mount);
 float speed=length(velocity);
 vec3 p=place(pose,mount);
 float crossing=exp(-sq((f-300.)*.147));
 float lift=(second*(tip==2?-.077:.144-.076*returning-.066*crossing)+.054*echo+.013*first)*sin(u*3.14159);
 // Rear light scatters through the first half metre of suspended water
 // outside the diffuser. This lobe sweeps with the historical lamp axis.
 float sweep=exp(-sq((f-288.)*.125));
 if(fog){
   float reach=.431*(1.-exp(-age*16.));
   p.xz+=turn(-pose.z)*vec2(.047*side,-reach);
   lift+=.228;
 }
 // The older, suspended lobe settles faster in the inside wake.
 float wide=smoothstep(222.,237.,f);
 moisture=echo*wide;
 lateral=moisture*smoothstep(.21,.7,abs(normalize(worldToCar(camera())).x));
 // The diffuse curtain behind the moving guides lags and rises.
 if(tip!=2)lift+=sweep*.019*sin(u*3.14159);
 p.y+=lift;
 float width=(tip==2?.09:.247+.044*second+.0136*sweep-.031*crossing+.046*echo+.014*returning-.0488*first)*(.53+.47*(1.-u*u));
 float fan=smoothstep(.23,.81,u);
 p.y+=moisture*(.042-fan*.278)*sin(u*3.14159);
 width-=moisture*.0226;
 width*=1.+.44*lateral;
 p.y-=.036*lateral*sin(u*3.14159);
 float settle=second*returning;
 p.y+=settle*(-.0600+u*.1536)*sin(u*3.14159);
 width-=settle*.0026;
 // A lamp facing the observer sends a narrow direct return through
 // the spray. The broader reflected component survives on the far side.
 vec2 axis=turn(-pose.z)*vec2(0.,-1.);
 vec2 observer=normalize(camera()-p).xz;
 float alignment=dot(observer,axis);
 vec3 viewFromTail=normalize(worldToCar(camera())-vec3(0.,.688,-2.46));
 float passing=1.-smoothstep(.08,.54,viewFromTail.x);
 float direct=second*passing*smoothstep(.451,.878,alignment);
 float flank=dot(observer,vec2(-axis.y,axis.x));
 float leading=smoothstep(-.64,.47,flank);
 width*=1.-direct*mix(.14,.42,leading);
 p.y+=.052*direct*(1.-exp(-10.*age))*(1.-smoothstep(.29,.606,age));
 p.y+=signY*width;
 ribbon=vec2(signY,u);
 float shutter=.41+.174*returning+.07*(1.-smoothstep(288.,296.,f));
 shutter*=1.-.2843*sweep+.282*crossing;
 shutter*=1.+.49*exp(-sq((f-312.)*.17));
 intensity=(first*.084+shutter*second+(.042+.2648*wide*smoothstep(234.,246.,f))*echo)*(.37+.69*brake)*smoothstep(.31,3.4,speed);
 if(fog)intensity*=.2321*sweep;
 vec3 view=(p-camera())*basis();
 vec3 drift=velocity*basis();
 float transverse=abs(drift.x-drift.z*view.x/min(-.01,view.z));
 intensity*=smoothstep(.03,1.07,transverse);
 intensity*=tip==2?.23+.56*returning:1.;
 // Scattered light dies as the film separates from the moving guide.
 intensity*=1.-direct*mix(.632,.97,leading)*smoothstep(.189,.629,age);
 guide=vec2(second*passing*smoothstep(.12,.56,alignment),age);
 intensity*=1.-.36*direct*leading*smoothstep(.114,.324,age);
 gl_Position=project(p);
}
`
const trailFragment=`
uniform float shotTime;
in vec2 ribbon;
in float intensity;
in float moisture;
in float lateral;
in vec2 guide;
out vec4 pixel;
void main(){
 if(before())discard;
 float y=ribbon.x,u=ribbon.y;
 float scatter=smoothstep(12.59,12.95,shotTime);
 float side=scatter*(1.-smoothstep(308.,324.,shotTime*24.));
 float line=exp(-sq(y*19.4))+1.06*exp(-sq((abs(y)-.34)*26.4));
 float broad=.574*exp(-sq(y*2.31))+.36*exp(-sq(y*1.61));
 float fade=smoothstep(.0,.087,u)*(1.-smoothstep(.37,1.,u));
 // The early sweep accumulates more white scatter in the mist.
 float veil=exp(-sq((shotTime-12.)*3.));
 vec3 tint=vec3(.82,.01,.032)+vec3(.0,.078,.079)*veil;
 float mist=1.-smoothstep(7.2,8.,shotTime);
 tint=mix(tint,vec3(1.6731,1.6516,1.6826),mist);
 tint.gb+=vec2(.063)*veil+vec2(.135,.152)*moisture;
 vec3 core=vec3(.967,.128,.136)+vec3(0.,.1539,.1539)*scatter;
 core+=vec3(.3799,.0346,.0346)*mist;
 // A denser under-wing filament desaturates the narrow core.
 core+=vec3(.0372,.2583,.2583)*side;
 line=mix(line,exp(-sq(y*9.5))+1.06*exp(-sq((abs(y)-.34)*13.)),-.2101*side+.2215*scatter);
 tint.r-=side*.1014;
 tint.gb+=vec2(1.)*(-.0328*side-.0108*scatter);
 // At grazing incidence the scattering lobe broadens into a soft
 // return through the wet air. The fine guide trails then lose contrast.
 line=mix(line,.67*exp(-sq(y*2.02)),lateral);
 fade*=1.-lateral*smoothstep(.13,.66,u);
 // At the source the red guides still dominate the young film.
 float fresh=mist*(1.-smoothstep(.14,.57,u));
 tint.gb*=1.-.13242*fresh;
 tint.r-=.141*fresh;
 core.r+=.45106*fresh;
 // The current red guide bleeds strongly into fresh droplets and
 // gradually loses saturation as suspended water scatters light.
 float film=mist*(1.-smoothstep(.028,.273,u));
 tint.r+=4.31*film-.395*mist;
 core.r*=1.-.248*mist;
 // Fresh, backlit droplets scatter more neutral light than the older streak.
 float young=guide.x*(1.-smoothstep(.052,.432,guide.y));
 tint.gb+=vec2(.092,.105)*young;
 core.gb+=vec2(.052)*young;
 vec3 rgb=(max(vec3(0.),tint)*broad+core*line)*intensity*fade;
 // The slow sweep has more blue scatter because the traversed bank
 // is denser. The delivery from each guide remains depth-tested.
 scatter*=1.-.35*smoothstep(13.,13.54,shotTime);
 float absorption=(.346+.1344*side)*rgb.r*scatter;
 // The near bank attenuates the lamp reflection while scattering neutral light.
 float haze=(2.4483-.02132*fresh)*mist*intensity*broad*fade;
 haze+=.225*young*rgb.r;
 pixel=vec4(rgb+vec3(.49,.0,.0)*absorption,absorption+haze);
}
`

// The rain impacting the car follows the triangle contacts supplied by the
// body mesh. Airborne rain has its own ground hit and secondary trajectory.
// Tire spray is emitted from the history of all four rolling contact patches.
const waterVertex=rainField+`
layout(location=0) in vec3 hit;
layout(location=1) in vec3 hitNormal;
uniform int source;
out vec2 uv;
flat out vec3 tint;
void main(){
 gl_Position=vec4(2.,2.,2.,1.);
 int id=gl_InstanceID;
 float seed=float(id)*17.+76.;
 float a=hash(seed),b=hash(seed+1.),c=hash(seed+2.),e=hash(seed+3.);
 vec3 p,v;
 float width,exposure,light;
 float rain=directed==1?.54:amount;
 float diffuser=0.;
 if(source==0){
   int wheel=id%4;
   float side=wheel%2==0?1.:-1.;
   bool front=wheel<2;
   float age=fract(shotTime*2.54+a)*.3937;
   float birth=shotTime-age;
   if(birth<.59)return;
   vec4 pose=history(age);
   vec3 contact=vec3((1.044+.08*hash(seed+5.))*side,.002,front?1.64:-1.64);
   vec3 velocity=speedAt(age,contact);
   float drive=smoothstep(.6,.929,birth)*pose.w;
   if(front)drive*=.87+.13*smoothstep(.0,1.,length(velocity.xz));
   float toss=smoothstep(272.,286.,24.*birth)*(1.-smoothstep(301.,315.,24.*birth));
   if(drive<.024)return;
   p=place(pose,contact);
   float jet=1.-smoothstep(.83,1.19,birth);
   vec2 throwDir=turn(-pose.z-(front?frontSteer(age)[wheel]:0.))*vec2(side*(.52+(3.5+3.225*jet)*b),-1.5-5.*c-8.*toss-1.9*jet);
   v=vec3(throwDir.x,.18+e*(2.4+.215*jet),throwDir.y)*(.49+.59*drive)+.22*velocity;
   if(!front&&(id/4)%2==0){
     // A portion of the rear tire film is drawn inboard through
     // the diffuser and sheds under the lip as fine droplets.
     vec2 inlet=turn(pose.z)*velocity.xz;
     // Select the outlet for this droplet at birth. Keep the other
     // stream at the tread instead of interpolating between emitters.
     float shear=smoothstep(6.41,7.81,inlet.x)*drive;
     diffuser=step(hash(seed+31.)+.002,shear);
     // Liquid piles up in the leeward channels of the undertray.
     float channel=mix(-.235,.998,hash(seed+6.));
     vec3 lip=vec3(channel,.048+.105*b,-2.39);
     p=mix(p,place(pose,lip),diffuser);
     vec2 vent=turn(-pose.z)*vec2(1.14+side*(-2.17+4.61*b),-.51-3.36*c);
     vec3 under=vec3(vent.x,.165+.911*e,vent.y)+speedAt(age,lip)*.96;
     v=mix(v,under,diffuser);
   }
   // Finer spray sheds horizontal momentum much faster than the
   // large droplets off the tires. It falls through the same gravity.
   float decay=2.3+diffuser*4.85;
   float drag=(1.-exp(-decay*age))/decay;
   p.xz+=v.xz*drag;
   p.y+=age*(v.y-4.905*age);
   if(p.y<.001)return;
   v.y-=9.81*age;
   v.xz*=exp(-decay*age);
   light=(.059+.091*hash(seed+4.))*drive*(1.-smoothstep(.003,.37,age))*(1.+toss*.64);
   light*=smoothstep(.0,.024,age)*(.82+.18*drive)*(1.+2.093*jet);
   float shed=smoothstep(.004,.027,age)*(1.-smoothstep(.057,.158,age));
   light+=diffuser*brake*(.404+.845*b)*shed;
   exposure=.009-.00758*diffuser;
   width=.0044-.00182*diffuser;
 }else{
   float phase=fract(time*(.83+.29*e)+a);
   float t=(phase-.79)/(.83+.29*e);
   vec3 fall=vec3(-.32+1.8*(steering-.5),-8.-b*2.,.49);
   bool carHit=source==1;
   vec3 normal=vec3(0.,1.,0.);
   if(carHit){
     p=carToWorld(hit);
     normal=carBasis()*hitNormal;
   }else{
     if(directed==0){
       vec3 drop=groundStrike(vec2(id%128,id/128)-64.);
       p=vec3(drop.x,0.,drop.y);
       t=drop.z;
     }else p=vec3(23.*b-13.,0.,21.*c-13.);
     vec3 local=worldToCar(p);
     if(abs(local.x)<1.14&&abs(local.z)<2.55)return;
   }
   if(t<=0.){
     if(directed==0&&gl_VertexID>=4)return;
     v=fall;
     p+=fall*t;
     exposure=.017;
     width=.0026;
     light=.11;
   }else{
     float phi=TAU*hash(seed+5.);
     vec3 h=vec3(sin(phi),0.,cos(phi));
     v=.56*(h-dot(h,normal)*normal)+normal*(.31+e*.65);
     vec3 offset=t*(v-vec3(0.,4.905*t,0.));
     if(directed==0){
       // Each child inherits the parent contact. Launch around its tangent
       // plane, then fall under gravity and die on returning to the surface.
       float incidence=max(0.,-dot(normal,normalize(fall)));
       float angle=phi+TAU*.25*float(gl_VertexID/4);
       vec3 tangent=normalize(cross(normal,vec3(1.,0.,0.)));
       vec3 radial=tangent*cos(angle)+cross(normal,tangent)*sin(angle);
       float impulse=(.4+.65*e)*incidence;
       v=radial*(.24+.47*b)+normal*impulse+.026*(fall-normal*dot(fall,normal));
       offset=t*(v-vec3(0.,4.905*t,0.));
     }
     if(dot(offset,normal)<0.)return;
     p+=offset;
     v.y-=9.81*t;
     exposure=.012;
     width=.0029;
     light=.13;
   }
   if(directed==0){
     exposure=t>0.?min(t,.009):.019;
     float beam=inBeam(p);
     light*=(carHit?1.62:1.48)+beam*(2.8+9.*lamp);
     if(t>0.)light*=1.95*(1.-smoothstep(.02,.195,t));
   }
   light*=rain*(.37+.94*e)*(carHit?.67:1.);
 }
 vec4 start=project(p),end=project(p-v*exposure);
 if(min(start.w,end.w)<.38)return;
 vec2 delta=(end.xy/end.w-start.xy/start.w)*resolution*.5;
 vec2 axis=delta/max(.0001,length(delta));
 vec2 sideDir=vec2(axis.y,-axis.x);
 float r=clamp(width*resolution.y*lens()/start.w,.49,1.77);
 uv=corner();
 vec4 xyzw=mix(start,end,.5+.5*uv.y);
 xyzw.xy+=(axis*uv.y+sideDir*uv.x)*2.*r*xyzw.w/resolution;
 gl_Position=xyzw;
 float tail=exp(-.63*sq(worldToCar(p).z+2.5))*brake;
 vec3 hue=mix(vec3(.81,.86,.99),vec3(1.,.32,.44),tail);
 tint=mix(hue,vec3(.929,.228,.27),diffuser)*light*smoothstep(.38,2.,start.w);
}
`
const waterFragment=`
in vec2 uv;
flat in vec3 tint;
out vec4 pixel;
void main(){
 if(before())discard;
 pixel=vec4(tint*exp(-sq(uv.x*1.63))*(1.-uv.y*uv.y),1.);
}
`

function begin(gl,additive){
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.LESS)
 gl.depthMask(false)
 gl.enable(gl.BLEND)
 gl.blendFunc(additive?gl.ONE:gl.SRC_ALPHA,additive?gl.ONE:gl.ONE_MINUS_SRC_ALPHA)
}
function finish(gl){
 gl.bindVertexArray(null)
 gl.depthMask(true)
 gl.disable(gl.BLEND)
 gl.disable(gl.DEPTH_TEST)
}

export function fxLayers(gl,scene,lighting,contact,car){
 let vao,contactCount
 function prepare(){
   if(vao)return
   const points=typeof contact==='function'?contact():contact
   contactCount=points.length
   const hits=new Float32Array(points.flatMap(({position,normal})=>[...position,...normal]))
   vao=gl.createVertexArray()
   gl.bindVertexArray(vao)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,hits,gl.STATIC_DRAW)
   for(let i=0;i<2;i++){
     gl.enableVertexAttribArray(i)
     gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)
     gl.vertexAttribDivisor(i,1)
   }
   gl.bindVertexArray(null)
   gl.bindBuffer(gl.ARRAY_BUFFER,null)
 }
 // A depth-only repeat of the car's production vertex path avoids relying
 // on driver-specific depth formats when copying the default framebuffer.
 const depth=gl.createTexture(),target=gl.createFramebuffer()
 let width=0,height=0
 gl.bindTexture(gl.TEXTURE_2D,depth)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1,1,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 gl.bindFramebuffer(gl.FRAMEBUFFER,target)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0)
 gl.drawBuffers([gl.NONE])
 gl.readBuffer(gl.NONE)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.bindTexture(gl.TEXTURE_2D,null)
 const occluder=car&&{
   vertex:car.vertex,fragment:'void main(){}',
   draw(gl,small,pass,u,m){
     if(pass===1||pass===4||pass===5||(!m.directed&&pass===6))return
     if(width!==gl.drawingBufferWidth||height!==gl.drawingBufferHeight){
       width=gl.drawingBufferWidth
       height=gl.drawingBufferHeight
       gl.bindTexture(gl.TEXTURE_2D,depth)
       gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,width,height,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
       gl.bindTexture(gl.TEXTURE_2D,null)
     }
     // Share this sample's occluder with the shutter resolve.
     m.opaqueDepth=depth
     gl.bindFramebuffer(gl.FRAMEBUFFER,target)
     gl.depthMask(true)
     gl.clear(gl.DEPTH_BUFFER_BIT)
     car.draw(gl,small,pass,u,m)
     gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   }
 }
 const smoke={
   vertex:scene+lighting+emission+vaporVertex,fragment:scene+vaporFragment,reflect:true,
   draw(gl,small,pass,u,m){
     if(pass===1||pass===4||pass===5||(!m.directed&&pass===6))return
     const tick=m.directed?Math.min(workTicks,Math.max(0,Math.floor(m.shotTime*workHz))):0
     gl.uniform4fv(u['axleLoss[0]'],tireWork.subarray(tick,tick+workSamples))
     gl.uniform4fv(u['duct[0]'],ductState.subarray(tick*4,(tick+ductSamples)*4))
     begin(gl,false)
     gl.activeTexture(gl.TEXTURE4)
     gl.bindTexture(gl.TEXTURE_2D,depth)
     gl.uniform1i(u.opaqueDepth,4)
     gl.uniform1i(u.clipBody,car?1:0)
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m.directed?12*48+22+48+4:16)
     gl.bindTexture(gl.TEXTURE_2D,null)
     gl.activeTexture(gl.TEXTURE1)
     finish(gl)
   }
 }
 const glare={
   vertex:scene+emission+glareVertex,fragment:scene+glareFragment,
   draw(gl,small,pass){
     if(pass===1||pass>=4)return
     begin(gl,true)
     gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,4)
     finish(gl)
   }
 }
 const trail={
   vertex:scene+emission+trailVertex,fragment:trailFragment,reflect:true,
   draw(gl,small,pass,u,m){
     if(!m.directed||pass===1||pass>=4||m.shotTime<5.8||m.shotTime>14.22)return
     begin(gl,true)
     gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,130,m.shotTime>11.25&&m.shotTime<12.75?10:6)
     finish(gl)
   }
 }
 const rain={
   vertex:scene+emission+waterVertex,fragment:waterFragment,prepare,
   draw(gl,small,pass,u,m){
     if(pass===1||pass>=4)return
     if(!vao)prepare()
     begin(gl,true)
     if(m.directed&&m.slip>0){
       gl.uniform1i(u.source,0)
       gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,5600)
     }
     gl.uniform1i(u.source,2)
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m.directed?(small?12500:17400):128*128)
     gl.bindVertexArray(vao)
     gl.uniform1i(u.source,1)
     // Opposite arms keep the crown balanced at the smaller budget.
     const step=m.directed?4:small?2:1
     for(let j=0;j<4;j+=step)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,j*4,4,contactCount)
     finish(gl)
   }
 }
 return [occluder,smoke,trail,glare,rain].filter(Boolean)
}
