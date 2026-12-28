// Pinhole camera. Frame at 24 Hz, X/Y/Z offset from chassis in metres,
// pan, downward tilt, focal length at 800 x 352 and optical roll in radians.
const shot = [
  [0, 2.59654499, 0.43114674, 6.00469822, 0.56182602, -0.0172096, 976.7097259, -0.00313221],
  [24, 2.59654499, 0.43114674, 6.00469822, 0.56182602, -0.0172096, 976.7097259, -0.00313221],
  [36, 2.623574, 0.415862, 6.033869, 0.561623, -0.018371, 973.919977, 6.5e-05],
  [48, 2.667768, 0.392967, 5.964453, 0.559947, -0.024475, 977.120815, -0.001814],
  [60, 2.897909, 0.421049, 6.011342, 0.563639, -0.019748, 970.652007, 0.000109],
  [72, 3.251117, 0.426831, 6.045323, 0.572902, -0.017216, 968.493269, 0.000477],
  [84, 3.868659, 0.527681, 6.101479, 0.601612, -0.000855, 956.816837, 9.6e-05],
  [96, 4.60252536, 0.7167398, 5.89108297, 0.66742682, 0.02949961, 928.89053831, 0.01292504],
  [108, 5.810118, 0.784844, 5.485772, 0.788618, 0.036946, 919.887431, 8.2e-05],
  [120, 7.001962, 0.988841, 4.53267, 0.921983, 0.063113, 896.851149, 0.000215],
  [126, 7.428876, 1.175297, 3.891179, 0.972587, 0.08623, 892.586446, -0.005252],
  [132, 7.540531, 1.369118, 3.347638, 1.014161, 0.110299, 894.129767, -0.011028],
  [138, 7.40052381, 1.57250193, 3.19690546, 1.02960462, 0.12632387, 900.83160078, -0.01143975],
  [144, 7.11247048, 1.88164987, 3.59138283, 1.01427623, 0.14807875, 912.03676357, -0.01051649],
  [148, 6.76827462, 2.04033286, 4.12943925, 0.98834258, 0.15902342, 925.41746957, -0.0005625],
  [150, 6.58240625, 2.10880535, 4.44390384, 0.97045778, 0.1665694, 923.69439964, 0.00802128],
  [156, 6.08679653, 2.27279084, 5.54385037, 0.91081081, 0.17921606, 922.72068372, 0.02553305],
  [162, 5.74486826, 2.28395724, 6.6951845, 0.85272027, 0.17581569, 969.30535362, 0.00735374],
  [168, 5.82444435, 2.34052861, 7.90851835, 0.80008326, 0.17610732, 986.35390358, -0.01082457],
  [174, 6.28556271, 2.4372628, 9.20348383, 0.77240663, 0.17677716, 968.82422982, -0.00546628],
  [180, 7.042686, 2.56396, 10.426187, 0.751044, 0.179972, 940.2, 0.0],
  [186, 7.790972, 2.623286, 11.255106, 0.734952, 0.1793, 936.704419, 0.000177],
  [190, 8.285464, 2.642615, 11.57139, 0.732145, 0.178669, 936.463376, 0.000237],
  [192, 8.516079, 2.647941, 11.646508, 0.731108, 0.178044, 925.639514, 0.000245],
  [194, 8.74358622, 2.64321926, 11.63145784, 0.73363963, 0.17652395, 932.22144789, 0.0005749],
  [198, 9.1945094, 2.59763996, 11.29834569, 0.73968823, 0.17496867, 936.09256823, 0.00274069],
  [204, 9.69986244, 2.4392755, 10.40782978, 0.75925747, 0.16810034, 964.54562246, 0.00739226],
  [210, 10.19169845, 2.35044156, 10.0039742, 0.77035079, 0.15608131, 955.04690449, 0.01383619],
  [216, 10.62134665, 2.19028003, 9.98252387, 0.78797804, 0.14086627, 958.44818651, 0.01811623],
  [222, 10.99752277, 2.32878902, 10.08397564, 0.78793849, 0.14694264, 913.95320626, 0.01500261],
  [228, 10.9032704, 2.389987, 10.01174345, 0.790737, 0.148139, 892.303418, 0.011896],
  [234, 10.495323, 1.947827, 9.800995, 0.791464, 0.119143, 897.109846, 0.00694],
  [240, 9.784685, 1.510827, 9.575021, 0.78861, 0.089436, 903.171084, 0.00015],
  [246, 8.87439166, 1.394643, 9.45456071, 0.776672, 0.081448, 871.993784, -0.003419],
  [252, 7.80417242, 1.28104, 9.34602461, 0.758199, 0.071346, 855.416484, -0.005155],
  [258, 6.84371559, 1.028186, 9.20003677, 0.736477, 0.04625, 867.902019, 0.008132],
  [264, 5.902101, 0.780321, 8.755711, 0.71305, 0.022474, 898.961121, 0.021418],
  [270, 4.935356, 0.746698, 8.055637, 0.6716, 0.017322, 884.113897, 0.00941],
  [276, 4.237993, 0.747283, 7.333622, 0.62721, 0.015337, 858.484863, -0.007321],
  [282, 3.844093, 0.619617, 6.574678, 0.597185, 0.003807, 855.501274, -0.019504],
  [286, 3.727481, 0.567529, 6.030814, 0.572162, 0.001238, 853.315896, -0.025945],
  [288, 3.68496, 0.555355, 5.805139, 0.559103, -0.000791, 853.509676, -0.026963],
  [290, 3.641771, 0.541522, 5.610679, 0.545823, -0.005885, 854.919292, -0.024778],
  [294, 3.551258, 0.482987, 5.360526, 0.53977, -0.021942, 856.552247, -0.012182],
  [298, 3.797956, 0.408839, 5.269325, 0.527785, -0.033501, 858.870204, 0.000532],
  [300, 3.926585, 0.387925, 5.313117, 0.535569, -0.033064, 810.871072, 0.002863],
  [302, 4.078824, 0.383147, 5.354259, 0.535608, -0.033286, 824.965626, 0.002975],
  [306, 4.344342, 0.409311, 5.373734, 0.553875, -0.02796, 851.944313, 0.002871],
  [308, 4.40778, 0.430146, 5.430402, 0.568864, -0.023312, 867.946615, 0.002697],
  [312, 4.391779, 0.459308, 5.615384, 0.581368, -0.017207, 876.117555, 0.002197],
  [318, 3.92605193, 0.43778562, 6.04881685, 0.57242762, -0.01688254, 901.64410258, -0.00136609],
  [324, 3.3606658, 0.45644424, 6.30880168, 0.56266225, -0.01367507, 920.46533516, -0.00533117],
  [330, 3.02677031, 0.45061318, 6.3669078, 0.56983362, -0.01137954, 961.86689062, -0.00564809],
  [336, 2.782193, 0.445142, 6.314049, 0.564591, -0.012059, 993.724387, -0.005144],
  [348, 2.59654499, 0.43114674, 6.00469822, 0.56182602, -0.0172096, 976.7097259, -0.00313221],
  [360, 2.59654499, 0.43114674, 6.00469822, 0.56182602, -0.0172096, 976.7097259, -0.00313221]
]

// Inverse dynamics fit to the measured chassis bearings and the fixed
// world. Each cubic control (X, Z, unwrapped yaw) is 0.2 s apart.
// Front axle scrub, yaw acceleration, tire force and forward travel
// constrain the path through the two arcs and the final braking zone.
const route = [
  [0, 0, -0.012445],
  [0, 0, -0.012445],
  [0, 0, -0.012445],
  [0, 0, -0.012445],
  [0, 0, -0.012445],
  [0, 0, -0.012445],
  [0, 0, -0.012445],
  [0, 0, -0.012445],
  [-0.010581, 0.016229, -0.006981],
  [-0.030194, 0.06891, 0.003318],
  [-0.023127, 0.1183, -0.001839],
  [-0.023698, 0.231997, -0.003301],
  [-0.017363, 0.405225, -0.009716],
  [-0.015407, 0.669037, -0.016855],
  [-0.015169, 1.010007, -0.02727],
  [-0.03036, 1.416387, -0.036485],
  [-0.052959, 1.8516, -0.044355],
  [-0.079175, 2.278204, -0.046866],
  [-0.103207, 2.668737, -0.046896],
  [-0.132335, 3.007059, -0.042515],
  [-0.168518, 3.291917, -0.022975],
  [-0.210901, 3.523304, 0.021517],
  [-0.305693, 3.639214, 0.098416],
  [-0.45061, 3.769623, 0.214103],
  [-0.613666, 3.983793, 0.369993],
  [-0.767669, 4.279107, 0.566373],
  [-0.879843, 4.673238, 0.802107],
  [-0.893313, 5.152288, 1.075773],
  [-0.742154, 5.679875, 1.393784],
  [-0.354628, 6.190875, 1.777042],
  [0.270543, 6.567808, 2.196391],
  [1.033663, 6.684588, 2.60281],
  [1.788118, 6.487407, 2.983453],
  [2.403887, 6.010328, 3.340742],
  [2.788537, 5.330074, 3.659965],
  [2.888185, 4.543646, 3.938057],
  [2.689428, 3.714477, 4.193087],
  [2.215103, 2.941361, 4.4455],
  [1.574569, 2.376316, 4.674702],
  [0.932795, 2.095782, 4.833501],
  [0.34277, 2.068109, 4.900644],
  [-0.201867, 2.289059, 4.815731],
  [-0.816131, 2.708475, 4.552944],
  [-1.589675, 3.067449, 4.198483],
  [-2.467875, 3.143906, 3.844156],
  [-3.339209, 2.957867, 3.477282],
  [-4.138297, 2.504945, 3.087087],
  [-4.728984, 1.847713, 2.654744],
  [-5.019642, 1.088986, 2.264336],
  [-5.034104, 0.378745, 1.936152],
  [-4.826251, -0.207802, 1.637782],
  [-4.399599, -0.702509, 1.367584],
  [-3.762587, -1.082259, 1.047573],
  [-2.966278, -1.244107, 0.70193],
  [-2.139748, -1.121906, 0.356886],
  [-1.413846, -0.728331, 0.026928],
  [-0.906025, -0.126545, -0.251199],
  [-0.684648, 0.590607, -0.53804],
  [-0.698686, 1.316334, -1.035736],
  [-1.020809, 1.920743, -1.565048],
  [-1.574091, 2.272406, -2.057031],
  [-2.210555, 2.291721, -2.57141],
  [-2.774197, 1.965409, -3.111958],
  [-3.092166, 1.382513, -3.654474],
  [-3.071099, 0.71168, -4.19636],
  [-2.709683, 0.03007, -4.724572],
  [-2.014818, -0.521765, -5.205257],
  [-1.218818, -0.712706, -5.625853],
  [-0.66648, -0.609182, -5.957011],
  [-0.292049, -0.431036, -6.187996],
  [-0.001502, -0.111753, -6.310876],
  [0, 0, -6.29563],
  [0, 0, -6.29563],
  [0, 0, -6.29563],
  [0, 0, -6.29563],
  [0, 0, -6.29563]
]
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const mix=(a,b,t)=>a+(b-a)*t
const {cos,sin}=Math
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

const beam=[0,0,4,.07,5,.26,8,.32,11,.86,18,1,74,.97,112,.77,135,.49,162,.28,216,.26,243,.38,274,.23,310,.34,337,.29,345,.023,349,0,360,0]
const tail=[0,0,13,.08,30,.33,115,.46,140,.54,159,1,172,.98,198,.65,209,.89,225,.48,252,.34,274,.35,285,.82,294,1,302,1,316,.77,328,.42,341,0]
// Uniform cubic B-spline. Its first two derivatives are continuous across
// knots. The GPU reconstructs this same curve for skids and spray.
function curve(points,q){
  const i=Math.floor(q),u=q-i
  const at=j=>points[clamp(j,0,points.length-1)]
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2)
  return b.map((v,j)=>(a[j]+4*v+c[j]+u*(3*(c[j]-a[j])+u*(3*(a[j]-2*v+c[j])+u*(3*(v-c[j])+d[j]-a[j]))))/6)
}

const radius=.348,halfTrack=.982,axle=1.64
const hz=240,dt=1/hz
const knots=Array.from({length:151},(_,i)=>curve(route,i/2))
const sampleAt=t=>curve(knots,10*t)
function motionAt(t){
  const [x,z,a]=sampleAt(t)
  const [bx,bz,ba]=sampleAt(t-.01),[cx,cz,ca]=sampleAt(t+.01)
  const vx=(cx-bx)*50,vz=(cz-bz)*50
  const ax=(cx-2*x+bx)*10000,az=(cz-2*z+bz)*10000
  const rate=(ca-ba)*50,alpha=(ca-2*a+ba)*10000
  const forward=vx*sin(a)+vz*cos(a),side=vx*cos(a)-vz*sin(a)
  return {forward,side,rate,alpha,longitudinal:ax*sin(a)+az*cos(a),lateral:ax*cos(a)-az*sin(a)}
}

// Estimate the road-wheel heading at the front contact patch. During a
// slide the front axle travels across the chassis heading. Catch that
// motion at the rack while the powered rear sweeps in the opposite arc.
const rackKnots=[]
let rackAngle=0
for(let i=0;i<knots.length;i++){
  const {forward,side,rate,alpha,lateral}=motionAt(i/10+.064)
  const front=side+axle*rate,rear=side-axle*rate
  const catchAngle=.095*Math.tanh(rear*.6)*Math.exp(-front*front)
  const angle=Math.atan2(front,Math.max(.55,forward))+.045*alpha+.01*lateral+catchAngle
  const lock=.425-.138*clamp((Math.abs(rate)-1.9)/.58,0,1)
  const request=lock*Math.tanh(angle/lock)*clamp(Math.hypot(forward,side)/.42,0,1)
  rackAngle+=clamp(.69*(request-rackAngle),-.158,.158)
  if(Math.abs(rackAngle)<.0001)rackAngle=0
  // The two steering arms meet on the rear axle line (Ackermann).
  rackKnots.push([1,-1].map(sign=>Math.atan2(sin(rackAngle),cos(rackAngle)-sign*halfTrack*sin(rackAngle)/(2*axle))))
}

// Pedal and clutch input. Rear rotation follows the balance of drive,
// brake and the longitudinal component of the combined tire friction.
const power=[0,0,13,0,17,1,40,1,87,.96,108,.92,129,.89,156,.99,176,.9,190,.74,204,.87,226,.91,245,.84,269,.7,288,.73,308,.65,319,.4,331,0]
const mass=1120,gravity=9.81,mu=.84,cgHeight=.4,inertia=1.65
const spin=[0,0,0,0],tread=[0,0],ride=[0,0,0],springRate=[0,0,0]
const states=[[...spin,...ride]]
const damping=.75
let heat=0
knots[0].push(0)
for(let i=1;i<=duration*hz;i++){
  const time=(i-.5)*dt,frame=24*time
  const {forward,side,rate,longitudinal,lateral}=motionAt(time)
  const steer=curve(rackKnots,10*time)
  const throttle=envelope(power,frame)
  const front=side+axle*rate,rear=side-axle*rate
  const mean=(tread[0]+tread[1])*.5
  const braking=clamp(-longitudinal/7,0,1)*(1-throttle)
  let watts=0
  for(let j=0;j<2;j++){
    const sign=j===0?1:-1
    const along=forward-sign*halfTrack*rate
    spin[j]+=(along*cos(steer[j])+front*sin(steer[j]))*dt/radius
    // Weight transfer changes traction at each driven contact. Resolve
    // the force along the slip vector, softening near rolling contact.
    const load=mass*.25*(gravity+cgHeight*(longitudinal/axle-sign*lateral/halfTrack))
    const slip=tread[j]-along
    const force=mu*load/Math.hypot(slip,rear,.78)
    const drive=throttle*1130*(1-(tread[j]/32)**2)
    const drag=braking*115*Math.tanh(tread[j]/.5)
    const diff=(mean-tread[j])*56*throttle
    const torque=drive+diff-drag-radius*slip*force
    const next=Math.max(0,tread[j]+dt*torque*radius/inertia)
    spin[j+2]+=.5*(next+tread[j])*dt/radius
    tread[j]=next
    watts+=force*(slip*slip+rear*rear)
  }
  heat+=(1-Math.exp(-dt/.044))*(clamp(watts/65500,0,1)-heat)
  if(i%(hz/10)===0)knots[i/(hz/10)].push(heat<.0001?0:heat)

  // Sprung shell about hub height. Pitch is nose-up, roll lifts the
  // positive X sill. The bump stops limit combined travel at each arch.
  const squat=throttle*heat*clamp(1-Math.abs(forward)/2.3,0,1)
  const pitch=.00127*longitudinal+.0031*squat
  const roll=.00255*lateral
  const heave=-.002*squat-.00014*(side*side+forward*forward)
  const travel=1.64*Math.abs(pitch)+halfTrack*Math.abs(roll)+Math.abs(heave)
  const bound=Math.min(1,.018/Math.max(.00001,travel))
  const target=[pitch*bound,roll*bound,heave*bound]
  for(let j=0;j<3;j++){
    const freq=j===1?13:j===0?15:19
    springRate[j]+=dt*freq*(freq*(target[j]-ride[j])-2*damping*springRate[j])
    ride[j]+=dt*springRate[j]
  }
  states.push([...spin,...ride])
}

export function redlineMotion(time){
  const t=clamp(time,0,duration),frame=t*24
  const [x,z,yaw,slip]=sampleAt(t)
  const [,ex,ey,ez,pan,tilt,f,bank]=sample(frame)
  const camera=[x+ex,ey,z+ez]
  const target=[camera[0]-sin(pan)*cos(tilt),ey-sin(tilt),camera[2]-cos(pan)*cos(tilt)]
  const h=t*hz,k=Math.min(states.length-2,Math.floor(h))
  const state=states[k].map((a,i)=>mix(a,states[k+1][i],h-k))
  const wheelSpin=state.slice(0,4),suspension=state.slice(4)
  const wheelSteer=curve(rackKnots,t*10)
  const track=new Float32Array(96*4),rack=new Float32Array(96*2),tick=Math.floor(t*10)
  for(let i=0;i<96;i++){
    const j=clamp(tick+2-i,0,knots.length-1)
    track.set(knots[j],4*i)
    rack.set(rackKnots[j],2*i)
  }
  return {camera,target,lens:f/352,center:[.5,.5],car:[x,0,z],yaw,pan,tilt,bank,
    steer:(wheelSteer[0]+wheelSteer[1])*.5,wheelSteer,rack,suspension,wheelSpin,spin:(wheelSpin[2]+wheelSpin[3])*.5,
    slip:clamp(slip,0,1),lamp:envelope(beam,frame),brake:envelope(tail,frame),
    shotTime:t,directed:true,track,trackSpline:'uniform-cubic'}
}

export function axleToWorld(m,[x,y,z]){
  const c=cos(m.yaw),s=sin(m.yaw)
  return [m.car[0]+c*x+s*z,m.car[1]+y,m.car[2]-s*x+c*z]
}

export function carToWorld(m,[x,y,z]){
  const [pitch,roll,heave]=m.suspension
  const h=y-.348,up=h*cos(pitch)+z*sin(pitch)
  return axleToWorld(m,[x*cos(roll)-up*sin(roll),.348+heave+x*sin(roll)+up*cos(roll),z*cos(pitch)-h*sin(pitch)])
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
  if(u.sampleOffset)gl.uniform2f(u.sampleOffset,m.sampleX||0,m.sampleY||0)
  if(u.eye)gl.uniform3fv(u.eye,m.camera)
  if(u.viewAngles)gl.uniform3f(u.viewAngles,m.pan,m.tilt,m.bank)
  if(u.focal)gl.uniform1f(u.focal,m.lens)
  if(u.directed)gl.uniform1i(u.directed,m.directed?1:0)
  if(u.car)gl.uniform3fv(u.car,m.car)
  if(u.suspension)gl.uniform3fv(u.suspension,m.suspension)
  if(u.wheelSteer)gl.uniform2fv(u.wheelSteer,m.wheelSteer)
  if(u['rack[0]'])gl.uniform2fv(u['rack[0]'],m.rack)
  if(u.wheelSpin)gl.uniform4fv(u.wheelSpin,m.wheelSpin)
  if(u['track[0]'])gl.uniform4fv(u['track[0]'],m.track)
  for(const name of ['yaw','steer','spin','slip','lamp','brake','shotTime'])
    if(u[name])gl.uniform1f(u[name],m[name])
}

export const motionGLSL=`
uniform vec2 sampleOffset;
uniform vec3 car,eye;
uniform vec3 viewAngles;
uniform float yaw,steer,spin,slip,lamp,brake,shotTime,focal;
uniform vec4 wheelSpin,track[96];
uniform vec3 suspension;
uniform vec2 wheelSteer,rack[96];
uniform int directed;
mat3 axleBasis(){
 float c=cos(yaw),s=sin(yaw);
 return mat3(c,0.,-s, 0.,1.,0., s,0.,c);
}
vec3 axleToWorld(vec3 p){return car+axleBasis()*p;}
vec3 worldToAxle(vec3 p){return (p-car)*axleBasis();}
mat3 carBasis(){
 float c=cos(suspension.x),s=sin(suspension.x),r=cos(suspension.y),t=sin(suspension.y);
 return axleBasis()*mat3(r,t,0., -t*c,r*c,-s, -t*s,r*s,c);
}
vec3 rideCenter(){return car+vec3(0.,.348+suspension.z,0.);}
vec3 carToWorld(vec3 p){return rideCenter()+carBasis()*(p-vec3(0.,.348,0.));}
vec3 worldToCar(vec3 p){return (p-rideCenter())*carBasis()+vec3(0.,.348,0.);}
vec2 frontSteer(float ageSeconds){
 float q=10.*max(0.,shotTime-clamp(ageSeconds,0.,9.1));
 float h=fract(q);
 int i=clamp(2+int(floor(10.*shotTime))-int(floor(q)),2,93);
 vec2 a=rack[i+1],b=rack[i],c=rack[i-1],d=rack[i-2];
 return (a+4.*b+c+h*(3.*(c-a)+h*(3.*(a-2.*b+c)+h*(3.*(b-c)+d-a))))/6.;
}
vec4 history(float ageSeconds){
 float q=10.*max(0.,shotTime-clamp(ageSeconds,0.,9.1));
 float h=fract(q);
 int i=clamp(2+int(floor(10.*shotTime))-int(floor(q)),2,93);
 vec4 a=track[i+1],b=track[i],c=track[i-1],d=track[i-2];
 vec4 v=(a+4.*b+c+h*(3.*(c-a)+h*(3.*(a-2.*b+c)+h*(3.*(b-c)+d-a))))/6.;
 v.w=clamp(v.w,0.,1.);
 return v;
}
vec2 center(){
 return sampleOffset+vec2(.5,directed==1?.5:mix(.5,.66,tall()));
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
