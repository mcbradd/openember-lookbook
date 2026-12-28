// A single pinhole camera and a rigid chassis. The observations below were
// fitted to the axle faces, front guides, scoop and wing, then registered
// against the distant beacon, neon bars and the lane vanishing direction.
// Frame, chassis X/Z and yaw, eye relative to chassis origin (world axes),
// pan, downward pitch, focal length in 800 x 352 reference pixels.
const shot = [
  [0, 0, 0, -0.012445, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4],
  [24, 0, 0, -0.012445, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4],
  [36, 0.0005, 0.0183, -0.0017, 2.6235, 0.41551, 6.0051, 0.561401, -0.018455, 975.5],
  [48, -0.0657, 0.0413, -0.00017, 2.6921, 0.41774, 6.027, 0.561406, -0.019085, 974.3],
  [60, -0.3021, 0.0774, -0.009059, 2.889, 0.41997, 5.9605, 0.564336, -0.019722, 973.8],
  [72, -0.612, 0.2397, -0.024262, 3.2885, 0.43056, 6.0036, 0.578968, -0.016357, 968.5],
  [84, -0.9171, 0.642, -0.030846, 3.9073, 0.5231, 6.0119, 0.611217, -0.000767, 960.9],
  [96, -1.2574, 1.1713, -0.016586, 4.7273, 0.63248, 5.967, 0.67565, 0.014369, 949.8],
  [108, -1.7708, 1.8013, 0.147509, 5.7768, 0.78433, 5.5027, 0.786171, 0.036925, 921.0],
  [120, -2.5109, 2.4629, 0.558241, 6.9536, 1.00113, 4.6345, 0.909217, 0.064311, 894.5],
  [126, -2.8161, 2.8031, 0.856203, 7.4027, 1.1612, 4.0344, 0.959107, 0.081045, 890.9],
  [132, -2.9124, 3.0569, 1.209768, 7.543, 1.32891, 3.5039, 1.002917, 0.098731, 893.6],
  [138, -2.819, 3.0485, 1.664531, 7.3832, 1.55851, 3.33, 1.016238, 0.120247, 898.1],
  [144, -2.6271, 2.6373, 2.197805, 7.0695, 1.89334, 3.6723, 1.002051, 0.148188, 907.2],
  [148, -2.4381, 2.1715, 2.540171, 6.8055, 2.04643, 4.1598, 0.985834, 0.156765, 932.2],
  [150, -2.3597, 1.9088, 2.697959, 6.6967, 2.1097, 4.4508, 0.974731, 0.161666, 940.9],
  [156, -2.1942, 1.0205, 3.19628, 6.4293, 2.26289, 5.4598, 0.937848, 0.168604, 961.4],
  [162, -2.0452, 0.1572, 3.641379, 6.1694, 2.27298, 6.4348, 0.901008, 0.170744, 992.4],
  [168, -2.2196, -0.7621, 4.001066, 6.3191, 2.33097, 7.4976, 0.862441, 0.176525, 992.0],
  [174, -2.7172, -1.8221, 4.305268, 6.8653, 2.43373, 8.7615, 0.837163, 0.17696, 971.2],
  [180, -3.4413, -2.8049, 4.644597, 7.724, 2.56396, 9.932, 0.817952, 0.179972, 940.2],
  [186, -4.1426, -3.4453, 4.860611, 8.6107, 2.62257, 10.668, 0.807531, 0.179713, 932.4],
  [190, -4.5714, -3.7071, 4.944689, 9.161, 2.64129, 10.9353, 0.806315, 0.179434, 929.3],
  [192, -4.7534, -3.7821, 4.991219, 9.3984, 2.64651, 10.9941, 0.80519, 0.17887, 918.0],
  [194, -4.9073, -3.8136, 4.934207, 9.6054, 2.642, 10.9962, 0.806669, 0.177153, 923.3],
  [198, -5.1363, -3.7349, 4.769272, 9.9355, 2.59799, 10.8185, 0.807792, 0.174464, 919.8],
  [204, -5.3272, -3.293, 4.312341, 10.2443, 2.44422, 10.1482, 0.819087, 0.166265, 939.6],
  [210, -5.6709, -2.9415, 3.956215, 10.6861, 2.39013, 9.5734, 0.82641, 0.156981, 934.0],
  [216, -6.0175, -2.8658, 3.526787, 11.1146, 2.2619, 9.3569, 0.842888, 0.144455, 941.3],
  [222, -6.43, -2.995, 3.084552, 11.6205, 2.21521, 9.4611, 0.845107, 0.136911, 913.6],
  [228, -6.4445, -2.9813, 2.567791, 11.6085, 2.09141, 9.4544, 0.846362, 0.12453, 908.8],
  [234, -6.0613, -2.8758, 2.109321, 11.0439, 1.8017, 9.3227, 0.840991, 0.107184, 903.7],
  [240, -5.4267, -2.7866, 1.674823, 10.1369, 1.51601, 9.235, 0.82733, 0.089126, 898.6],
  [246, -4.7334, -2.7745, 1.317957, 9.1307, 1.32754, 9.2859, 0.801241, 0.074041, 878.3],
  [252, -3.9315, -2.7444, 0.871917, 7.99, 1.14303, 9.3081, 0.771875, 0.056841, 872.6],
  [258, -3.1153, -2.5975, 0.448863, 6.8338, 0.95793, 9.1805, 0.737859, 0.036789, 869.4],
  [264, -2.3358, -2.2078, 0.039034, 5.7258, 0.77638, 8.7125, 0.704458, 0.018057, 884.4],
  [270, -1.8091, -1.7626, -0.315675, 4.9415, 0.68137, 8.0451, 0.671417, 0.00828, 893.5],
  [276, -1.5741, -1.3275, -0.730908, 4.4861, 0.61796, 7.3524, 0.643237, 0.000756, 891.2],
  [282, -1.4772, -0.7819, -1.42049, 4.1602, 0.51038, 6.5849, 0.625549, -0.012303, 882.8],
  [286, -1.5263, -0.3603, -1.806868, 4.0829, 0.48238, 6.0133, 0.611677, -0.014736, 875.5],
  [288, -1.5645, -0.1838, -1.99594, 4.0637, 0.47847, 5.7647, 0.605162, -0.016057, 873.5],
  [290, -1.6048, -0.0507, -2.183583, 4.038, 0.47488, 5.5397, 0.598298, -0.019203, 872.0],
  [294, -1.6767, 0.0284, -2.591674, 3.9462, 0.45221, 5.2171, 0.600834, -0.027877, 864.4],
  [298, -1.9697, -0.0235, -3.020545, 4.1402, 0.40977, 5.0624, 0.587086, -0.032702, 858.3],
  [300, -2.0869, -0.0947, -3.318119, 4.2333, 0.3942, 5.096, 0.589952, -0.031126, 808.4],
  [302, -2.1786, -0.138, -3.615294, 4.3253, 0.38556, 5.1507, 0.580804, -0.031945, 822.5],
  [306, -2.229, -0.133, -4.10874, 4.3927, 0.38928, 5.2583, 0.570061, -0.030114, 852.4],
  [308, -2.1868, -0.1622, -4.371668, 4.3581, 0.39714, 5.3679, 0.570596, -0.027509, 870.3],
  [312, -2.0471, -0.2891, -4.77342, 4.2285, 0.41094, 5.621, 0.565768, -0.023945, 880.6],
  [318, -1.6509, -0.601, -5.319098, 3.8339, 0.39226, 6.0657, 0.563872, -0.025052, 913.6],
  [324, -1.1186, -0.7257, -5.800969, 3.3209, 0.41575, 6.3363, 0.559412, -0.022776, 937.7],
  [330, -0.6496, -0.5645, -6.127183, 2.9032, 0.4256, 6.3248, 0.559533, -0.016187, 959.6],
  [336, -0.282, -0.2823, -6.297576, 2.6276, 0.43546, 6.1745, 0.555603, -0.012571, 974.0],
  [348, 0, 0, -6.29563, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4],
  [360, 0, 0, -6.29563, 2.5884, 0.41513, 6.004, 0.561404, -0.017215, 976.4]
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
const steering=[0,0,78,0,93,.085,109,.325,120,.249,132,.405,145,-.105,163,-.29,187,-.095,198,.16,219,.31,234,.045,247,-.37,260,-.42,272,-.2,285,.085,301,.23,316,.075,328,0]
const beam=[0,0,4,.07,5,.26,8,.32,11,.86,18,1,74,.97,112,.77,135,.49,162,.28,216,.26,243,.38,274,.23,310,.34,337,.29,345,.01,349,0,360,0]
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
  const [,,,,ex,ey,ez,pan,tilt,f]=sample(frame)
  const camera=[x+ex,ey,z+ez]
  const target=[camera[0]-sin(pan)*cos(tilt),ey-sin(tilt),camera[2]-cos(pan)*cos(tilt)]
  const h=t*hz,k=Math.min(phases.length-2,Math.floor(h))
  const wheelSpin=phases[k].map((a,i)=>mix(a,phases[k+1][i],h-k))
  const track=new Float32Array(96*4),tick=Math.floor(t*10)
  for(let i=0;i<96;i++)track.set(knot(tick+2-i),4*i)
  return {camera,target,lens:f/352,center:[.5,.5],car:[x,0,z],yaw,pan,tilt,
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
  return [800*m.center[0]+scale*(c*x-s*z),352*(1-m.center[1])-scale*(cp*y-sp*back)]
}

export function installMotion(gl,u,m){
  if(u.eye)gl.uniform3fv(u.eye,m.camera)
  if(u.viewAngles)gl.uniform2f(u.viewAngles,m.pan,m.tilt)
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
uniform vec2 viewAngles;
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
 vec2 a=viewAngles;
 if(dot(orbit,orbit)>0.){
  vec2 b=angles();
  a=b+(viewAngles-arm())*(1.-smoothstep(.01,.73,length(orbit)));
 }
 float s=sin(a.x),c=cos(a.x),sp=sin(a.y),cp=cos(a.y);
 return mat3(c,0.,-s, -sp*s,cp,-sp*c, cp*s,sp,cp*c);
}
vec4 project(vec3 p){
 vec3 q=p-camera();
 if(mirrored==1)q.y=-q.y;
 q=q*basis();
 float d=-q.z;
 return vec4((center()*2.-1.)*d+2.*lens()*q.xy/frame(),d*1.00025-.12,d);
}
`
