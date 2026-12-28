// A single pinhole camera and a rigid chassis. The observations below were
// fitted to the axle faces, front guides, scoop and wing, then registered
// against the distant beacon, neon bars and the lane vanishing direction.
// Frame, chassis X/Z and yaw, eye relative to chassis origin (world axes),
// pan, downward pitch, focal length in 800 x 352 reference pixels,
// and bank about the optical axis. Angles are in radians.
const shot = [
  [0, 0.0, 0.0, -0.012445, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4, 0.0],
  [24, 0.0, 0.0, -0.012445, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4, 0.0],
  [36, 0.0005, 0.0183, -0.0017, 2.6235, 0.41551, 6.0051, 0.561401, -0.018455, 975.5, 0.0],
  [48, -0.0730455, 0.0552665, -0.0002679, 2.6658382, 0.4042, 5.9594232, 0.5604651, -0.02168, 976.82, 8.8e-05],
  [60, -0.3576115, 0.1823045, -0.0122711, 2.8698391, 0.41997, 5.9697491, 0.5611239, -0.019722, 973.8, 0.0],
  [72, -0.7364642, 0.4727983, -0.0314851, 3.2450501, 0.43056, 6.0271963, 0.5717449, -0.016357, 968.5, 0.0],
  [84, -1.1034604, 0.9847922, -0.0416721, 3.8419867, 0.5231, 6.0538478, 0.6003909, -0.000767, 960.9, 0.0],
  [96, -1.4722403, 1.5533958, -0.0187027, 4.6616782, 0.68355, 5.9356909, 0.6687383, 0.022713, 938.69, 0.007267],
  [108, -1.9334058, 2.0746687, 0.1383314, 5.726056, 0.78433, 5.5554845, 0.7769934, 0.036925, 921.0, 0.0],
  [120, -2.5706499, 2.5547416, 0.5550289, 6.9386775, 1.00113, 4.656812, 0.9060049, 0.064311, 894.5, 0.0],
  [126, -2.8337638, 2.8289169, 0.8640872, 7.4058389, 1.17498, 4.0035084, 0.9605982, 0.085317, 890.88, -0.002626],
  [132, -2.9124, 3.0569, 1.227371, 7.55195, 1.35612, 3.42817, 1.007736, 0.107274, 893.55, -0.005562],
  [138, -2.819, 3.0485, 1.670924, 7.37409, 1.56291, 3.28958, 1.01888, 0.124497, 899.59, -0.006067],
  [144, -2.6271, 2.6373, 2.192988, 7.04452, 1.87554, 3.66616, 1.002516, 0.148145, 910.23, -0.006261],
  [148, -2.4381, 2.1715, 2.536603, 6.78754, 2.03324, 4.15526, 0.986179, 0.156733, 934.45, -0.004638],
  [150, -2.3597, 1.9088, 2.69555, 6.68469, 2.1008, 4.44765, 0.974964, 0.161644, 942.42, -0.00313],
  [156, -2.1942, 1.0205, 3.19628, 6.4293, 2.26289, 5.4598, 0.937848, 0.168604, 961.4, 0.0],
  [162, -2.0452, 0.1572, 3.641379, 6.1694, 2.27298, 6.4348, 0.901008, 0.170744, 992.4, 0.0],
  [168, -2.2196, -0.7621, 4.001066, 6.3191, 2.33097, 7.4976, 0.862441, 0.176525, 992.0, 0.0],
  [174, -2.7172, -1.8221, 4.305268, 6.8653, 2.43373, 8.7615, 0.837163, 0.17696, 971.2, 0.0],
  [180, -3.4413, -2.8049, 4.644597, 7.724, 2.56396, 9.932, 0.817952, 0.179972, 940.2, 0.0],
  [186, -4.1426, -3.4453, 4.860611, 8.6107, 2.62257, 10.668, 0.807531, 0.179713, 932.4, 0.0],
  [190, -4.5714, -3.7071, 4.944689, 9.161, 2.64129, 10.9353, 0.806315, 0.179434, 929.3, 0.0],
  [192, -4.7534, -3.7821, 4.991219, 9.3984, 2.64651, 10.9941, 0.80519, 0.17887, 918.0, 0.0],
  [194, -4.9073, -3.8136, 4.934207, 9.6054, 2.642, 10.9962, 0.806669, 0.177153, 923.3, 0.0],
  [198, -5.1363, -3.7349, 4.769272, 9.9355, 2.59799, 10.8185, 0.807792, 0.174464, 919.8, 0.0],
  [204, -5.3272, -3.293, 4.312341, 10.2443, 2.44422, 10.1482, 0.819087, 0.166265, 939.6, 0.0],
  [210, -5.6709, -2.9415, 3.956215, 10.6861, 2.39013, 9.5734, 0.82641, 0.156981, 934.0, 0.0],
  [216, -6.0175, -2.8658, 3.526787, 11.1146, 2.2619, 9.3569, 0.842888, 0.144455, 941.3, 0.0],
  [222, -6.43, -2.995, 3.050848, 11.5088, 2.29388, 9.49166, 0.842049, 0.143488, 909.04, 0.002087],
  [228, -6.4445, -2.9813, 2.500383, 11.38529, 2.24855, 9.51614, 0.840247, 0.137685, 899.68, 0.004174],
  [234, -6.0817137, -2.772827, 2.0697893, 10.897897, 1.8797, 9.3928393, 0.8343583, 0.113761, 899.14, 0.00242],
  [240, -5.4929366, -2.4484078, 1.6643054, 10.0392112, 1.51601, 9.341103, 0.8168124, 0.089126, 898.6, 0.0],
  [246, -4.8442237, -2.1855833, 1.3096456, 8.9785896, 1.36729, 9.4218615, 0.7853966, 0.078679, 874.17, -0.001309],
  [252, -4.0626509, -2.0222717, 0.8646748, 7.8148701, 1.22115, 9.4338821, 0.7540718, 0.066118, 864.34, -0.001952],
  [258, -3.2279605, -1.9678664, 0.4376046, 6.6854564, 0.96565, 9.2980146, 0.7220746, 0.039939, 863.73, 0.007172],
  [264, -2.407424, -1.8233243, 0.0247104, 5.6413687, 0.71514, 8.8057295, 0.6946364, 0.01508, 881.32, 0.016296],
  [270, -1.8339718, -1.6399192, -0.3280987, 4.9039851, 0.66953, 8.0266115, 0.6713233, 0.008635, 884.08, 0.008362],
  [276, -1.5741, -1.3275, -0.742384, 4.45814, 0.65813, 7.24915, 0.648927, 0.005356, 875.43, -0.001384],
  [282, -1.4772, -0.7819, -1.423592, 4.13506, 0.56382, 6.4886, 0.630883, -0.004841, 869.2, -0.00457],
  [286, -1.5263, -0.3603, -1.802911, 4.0616, 0.54382, 5.92679, 0.616491, -0.005598, 864.61, -0.005773],
  [288, -1.5645, -0.1838, -1.990828, 4.04451, 0.54085, 5.68389, 0.609672, -0.006647, 863.94, -0.005943],
  [290, -1.6048, -0.0507, -2.17881, 4.02209, 0.53223, 5.46867, 0.602257, -0.01049, 863.92, -0.005527],
  [294, -1.6767, 0.0284, -2.588587, 3.93962, 0.48284, 5.18001, 0.602855, -0.023172, 860.02, -0.003103],
  [298, -1.9697, -0.0235, -3.019615, 4.14069, 0.41431, 5.05613, 0.587377, -0.032005, 857.26, -0.000562],
  [300, -2.0869, -0.0947, -3.318119, 4.2333, 0.3942, 5.096, 0.589952, -0.031126, 808.4, 0.0],
  [302, -2.1786, -0.138, -3.616456, 4.32065, 0.38575, 5.14915, 0.580859, -0.0319, 823.22, 0.000165],
  [306, -2.229, -0.133, -4.113373, 4.37065, 0.3908, 5.24159, 0.570435, -0.02975, 854.37, 0.000421],
  [308, -2.1868, -0.1622, -4.377988, 4.32698, 0.3997, 5.34216, 0.57115, -0.026897, 872.73, 0.000507],
  [312, -2.0471, -0.2891, -4.781464, 4.18807, 0.41601, 5.58515, 0.566516, -0.022726, 883.44, 0.000579],
  [318, -1.6509, -0.601, -5.317644, 3.83989, 0.41218, 6.06759, 0.564674, -0.020534, 912.81, 0.000564],
  [324, -1.1186, -0.7257, -5.790017, 3.37377, 0.44853, 6.37731, 0.560269, -0.015451, 933.28, 0.000526],
  [330, -0.6496, -0.5645, -6.121707, 2.9296, 0.44187, 6.34583, 0.559962, -0.012524, 957.39, 0.000251],
  [336, -0.282, -0.2823, -6.297576, 2.6276, 0.43546, 6.1745, 0.555603, -0.012571, 974.0, 0.0],
  [348, 0.0, 0.0, -6.29563, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4, 0.0],
  [360, 0.0, 0.0, -6.29563, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4, 0.0]
]
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const mix=(a,b,t)=>a+(b-a)*t
const {cos,sin}=Math
const step=0.1
const duration=15

// Uneven pose keys use derivatives in source frames. The vehicle and all
// its emission histories subsequently share a fixed, absolute time grid.
function sample(frame){
  if(frame<=24)return shot[0]
  if(frame>=348)return shot[shot.length-1]
  let j=1
  while(j<shot.length-1 && shot[j][0]<frame)j++
  const a=shot[j-1],b=shot[j],p=shot[Math.max(0,j-2)],q=shot[Math.min(shot.length-1,j+1)]
  const span=b[0]-a[0],t=(frame-a[0])/span
  return a.map((value,i)=>{
    if(!i)return frame
    const l=a[0]<=24?0:(b[i]-p[i])*span/(b[0]-p[0])
    const r=b[0]>=348?0:(q[i]-a[i])*span/(q[0]-a[0])
    return mix(value,b[i],t*t*(3-2*t)) + t*(1-t)*((1-t)*l-t*r)
  })
}

function envelope(keys,f){
  for(let i=2;i<keys.length;i+=2){
    if(f>keys[i])continue
    const a=clamp((f-keys[i-2])/(keys[i]-keys[i-2]),0,1)
    return mix(keys[i-1],keys[i+1],a*a*(3-2*a))
  }
  return keys[keys.length-1]
}

const skid=[0,0,14,0,22,.82,32,1,75,.96,112,.9,140,.86,160,1,177,.85,198,.56,217,.57,242,.72,260,.52,280,.37,296,.48,313,.28,334,0]
const steering=[0,0.0,78,0.0,84,0.02992,96,0.23215,108,0.3223,109,0.325,120,0.249,132,0.405,145,-0.105,163,-0.29,187,-0.095,198,0.16,216,0.30169,228,-0.23102,240,-0.1386,247,-0.37,260,-0.42,264,-0.36296,276,-0.07035,288,0.09838,301,0.23,316,0.075,328,0.0]
const beam=[0,0,4,.07,5,.26,8,.32,11,.86,18,1,74,.97,112,.77,135,.49,162,.28,216,.26,243,.38,274,.23,310,.34,337,.29,345,.023,349,0,360,0]
const tail=[0,0,13,.08,30,.33,115,.46,140,.54,159,1,172,.98,198,.65,209,.89,225,.48,252,.34,274,.35,285,.82,294,1,302,1,316,.77,328,.42,341,0]
const knots=Array.from({length:151},(_,k)=>{
  const f=k*24*step
  const [,x,z,yaw]=sample(f<=26.401?0:f>=345.599?360:f)
  return [x,z,yaw,envelope(skid,f)]
})
const knot=i=>knots[clamp(i,0,knots.length-1)]
function pose(t){
  const s=clamp(t,0,duration)/step,i=Math.floor(s),h=s-i
  const a=knot(i-1),b=knot(i),c=knot(i+1),d=knot(i+2)
  return b.map((v,k)=>v+.5*h*(c[k]-a[k]+h*(2*a[k]-5*v+4*c[k]-d[k]+h*(3*(v-c[k])+d[k]-a[k]))))
}

// Integrate each axle end's travel along its own wheel plane. The rear
// tires can spin under power while the front wheels are still stationary.
const hz=120
const phases=[[0,0,0,0]]
let prev=pose(0)
for(let i=1;i<=duration*hz;i++){
  const next=pose(i/hz),mid=(prev[2]+next[2])*.5,turn=next[2]-prev[2]
  const dx=next[0]-prev[0],dz=next[1]-prev[1]
  const side=cos(mid)*dx-sin(mid)*dz,forward=sin(mid)*dx+cos(mid)*dz
  const steer=envelope(steering,24*(i-.5)/hz)
  const burn=13.5*clamp((prev[3]+next[3])*.5,0,1)/hz
  phases.push(phases[i-1].map((angle,wheel)=>{
    const along=forward-turn*(wheel%2?-.982:.982)
    const travel=wheel<2 ? along*cos(steer)+(side+1.64*turn)*sin(steer) : along+burn
    return angle+travel/.348
  }))
  prev=next
}

export function redlineMotion(time){
  const t=clamp(time,0,duration),frame=t*24
  const [x,z,yaw,slip]=pose(t)
  const [,,,,ex,ey,ez,pan,tilt,f,bank]=sample(frame)
  const camera=[x+ex,ey,z+ez]
  const target=[camera[0]-sin(pan)*cos(tilt),ey-sin(tilt),camera[2]-cos(pan)*cos(tilt)]
  const h=t*hz,k=Math.min(phases.length-2,Math.floor(h))
  const wheelSpin=phases[k].map((a,i)=>mix(a,phases[k+1][i],h-k))
  const track=new Float32Array(96*4),tick=Math.floor(t*10)
  for(let i=0;i<96;i++)track.set(knot(tick+2-i),4*i)
  return {camera,target,lens:f/352,center:[.5,.5],car:[x,0,z],yaw,pan,tilt,bank,
    steer:envelope(steering,frame),wheelSpin,spin:(wheelSpin[2]+wheelSpin[3])*.5,
    slip:clamp(slip,0,1),lamp:envelope(beam,frame),brake:envelope(tail,frame),
    shotTime:t,directed:true,track}
}

export function carToWorld(m,[x,y,z]){
  const c=cos(m.yaw),s=sin(m.yaw)
  return [m.car[0]+c*x+s*z,m.car[1]+y,m.car[2]-s*x+c*z]
}

export function project(m,[x,y,z]){
  x-=m.camera[0]
  y-=m.camera[1]
  z-=m.camera[2]
  const c=cos(m.pan),s=sin(m.pan),cp=cos(m.tilt),sp=sin(m.tilt)
  const back=s*x+c*z
  const scale=352*m.lens/(-sp*y-cp*back)
  const right=c*x-s*z,up=cp*y-sp*back
  const cb=cos(m.bank),sb=sin(m.bank)
  return [800*m.center[0]+scale*(cb*right+sb*up),352*(1-m.center[1])-scale*(cb*up-sb*right)]
}

export function installMotion(gl,u,m){
  if(u.eye)gl.uniform3fv(u.eye,m.camera)
  if(u.viewAngles)gl.uniform3f(u.viewAngles,m.pan,m.tilt,m.bank)
  if(u.focal)gl.uniform1f(u.focal,m.lens)
  if(u.directed)gl.uniform1i(u.directed,m.directed?1:0)
  if(u.car)gl.uniform3fv(u.car,m.car)
  if(u.wheelSpin)gl.uniform4fv(u.wheelSpin,m.wheelSpin)
  if(u['track[0]'])gl.uniform4fv(u['track[0]'],m.track)
  for(const name of ['yaw','steer','spin','slip','lamp','brake','shotTime'])
    if(u[name])gl.uniform1f(u[name],m[name])
}

export const motionGLSL=`
uniform vec3 car,eye;
uniform vec3 viewAngles;
uniform float yaw,steer,spin,slip,lamp,brake,shotTime,focal;
uniform vec4 wheelSpin,track[96];
uniform int directed;
mat3 carBasis(){
 float c=cos(yaw),s=sin(yaw);
 return mat3(c,0.,-s, 0.,1.,0., s,0.,c);
}
vec3 carToWorld(vec3 p){return car+carBasis()*p;}
vec3 worldToCar(vec3 p){return (p-car)*carBasis();}
vec4 history(float ageSeconds){
 float q=10.*max(0.,shotTime-clamp(ageSeconds,0.,9.1));
 float h=fract(q);
 int i=clamp(2+int(floor(10.*shotTime))-int(floor(q)),2,93);
 vec4 a=track[i+1],b=track[i],c=track[i-1],d=track[i-2];
 vec4 v=b+.5*h*(c-a+h*(2.*a-5.*b+4.*c-d+h*(3.*(b-c)+d-a)));
 v.w=clamp(v.w,0.,1.);
 return v;
}
vec2 center(){
 return vec2(.5,directed==1?.5:mix(.5,.66,tall()));
}
// Rotate both the camera arm and incoming view direction about the car.
// Zero user input preserves the fitted eye and chief ray.
vec2 arm(){
 vec3 d=eye-car-vec3(0.,.55,0.);
 return vec2(atan(d.x,d.z),atan(d.y,length(d.xz)));
}
vec2 angles(){
 vec2 a=arm();
 vec2 b=a+vec2(orbit.x,-orbit.y);
 b.y=clamp(b.y,asin(-.43/length(eye-car-vec3(0.,.55,0.))),1.45);
 return b;
}
float lens(){
 float fit=focal*min(1.,frame().x*(352./800.));
 if(dot(orbit,orbit)==0.)return fit;
 float offset=length(orbit);
 fit*=1.-.18*smoothstep(.06,.79,offset);
 // At higher elevations the length of the car enters the vertical field.
 // Fit the nearest contact and the top of the far wing about the pivot.
 vec2 a=angles();
 float halfDepth=dot(abs(vec2(cos(a.x-yaw),sin(a.x-yaw))),vec2(2.7,1.16));
 float distance=length(eye-car-vec3(0.,.55,0.));
 float c=cos(a.y),s=max(0.,sin(a.y));
 float extent=s*halfDepth;
 float below=(extent+.55*c)/(distance-c*halfDepth+.55*s);
 float above=(extent+.63*c)/(distance+c*halfDepth-.63*s);
 float limit=.91*frame().y*min(center().y/below,(1.-center().y)/above);
 return mix(fit,min(fit,limit),smoothstep(.01,.26,offset));
}
vec3 camera(){
 vec3 p=eye;
 if(dot(orbit,orbit)>0.){
  vec3 pivot=car+vec3(0.,.55,0.);
  vec2 a=angles();
  p=pivot+length(eye-pivot)*vec3(sin(a.x)*cos(a.y),sin(a.y),cos(a.x)*cos(a.y));
 }
 if(mirrored==1)p.y=-p.y;
 return p;
}
mat3 basis(){
 vec2 a=viewAngles.xy;
 if(dot(orbit,orbit)>0.){
  vec2 b=angles();
  a=b+(viewAngles.xy-arm())*(1.-smoothstep(.01,.73,length(orbit)));
 }
 float s=sin(a.x),c=cos(a.x),sp=sin(a.y),cp=cos(a.y);
 vec3 right=vec3(c,0.,-s),up=vec3(-sp*s,cp,-sp*c);
 float roll=viewAngles.z*(1.-smoothstep(.01,.73,length(orbit)));
 float cb=cos(roll),sb=sin(roll);
 return mat3(cb*right+sb*up,cb*up-sb*right,vec3(cp*s,sp,cp*c));
}
vec4 project(vec3 p){
 vec3 q=p-camera();
 if(mirrored==1)q.y=-q.y;
 q=q*basis();
 float d=-q.z;
 return vec4((center()*2.-1.)*d+2.*lens()*q.xy/frame(),d*1.00025-.12,d);
}
`
