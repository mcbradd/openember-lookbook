/*
 * The local axes are +Z forward and +Y up. All sections are in metres.
 * Keep the glass, wheels, light guides and air passages as real surfaces
 * so their silhouettes, shadows and occlusion survive the moving camera.
 */
const PI=Math.PI, TAU=2*PI, {cos,sin,pow,sqrt,min,max,abs}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>min(1,max(0,t))
const fade=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const arc=v=>sqrt(max(0,1-v*v))
const vec=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const unit=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d)}

// Cubic sections share tangents at each station. The shell gets separate
// crease vertices where it folds back underneath the wheel openings.
function cubic(a,b,c,d,t){
  const slope=(x,y)=>.5*(x+y)
  return mix(b,c,t*t*(3-2*t))+t*(1-t)*((1-t)*slope(b-a,c-b)-t*slope(c-b,d-c))
}
function sample(values,t){
  const e=values.length-1,i=min(e-1,max(0,Math.floor(t))),b=values[i],c=values[i+1]
  return cubic(i?values[i-1]:2*b-c,b,c,i+1<e?values[i+2]:2*c-b,clamp(t-i))
}
function curve(rows){
  const cols=rows[0].map((_,k)=>rows.map(row=>row[k]))
  return t=>cols.map(col=>sample(col,t*(rows.length-1)))
}

// A cross section spans the center crease, deep cooling groove,
// shoulder, fender crest and sharp outer edge. Z rows run tail to nose.
const beam=[0,.109,.196,.253,.310,.398,.485,.542,.624,.709,.795,.888,.985,1.057,1.107,1.14]
const sections=[
  [-2.34,.785,.783,.781,.778,.775,.761,.755,.759,.764,.767,.775,.774,.766,.751,.743,.736],
  [-2.19,.771,.772,.773,.773,.771,.766,.750,.742,.728,.711,.717,.733,.752,.765,.769,.758],
  [-2.04,.777,.778,.778,.776,.772,.764,.737,.728,.711,.696,.726,.764,.788,.797,.798,.777],
  [-1.84,.776,.776,.775,.773,.766,.753,.730,.716,.695,.692,.739,.793,.815,.817,.813,.793],
  [-1.64,.767,.768,.769,.766,.758,.741,.724,.707,.689,.697,.769,.812,.825,.824,.818,.803],
  [-1.46,.762,.762,.760,.756,.747,.736,.720,.707,.695,.702,.779,.807,.817,.814,.806,.781],
  [-1.27,.754,.754,.753,.750,.744,.735,.723,.716,.707,.708,.764,.787,.793,.789,.776,.741],
  [-1.10,.748,.748,.749,.748,.741,.735,.728,.722,.713,.713,.746,.761,.762,.755,.743,.716],
  [ -.84,.740,.741,.743,.741,.738,.733,.726,.722,.715,.713,.722,.731,.738,.732,.717,.693],
  [ -.52,.730,.731,.733,.731,.729,.724,.721,.717,.713,.710,.709,.712,.715,.711,.695,.672],
  [ -.13,.720,.721,.723,.722,.720,.716,.714,.711,.710,.708,.705,.704,.704,.696,.678,.654],
  [  .34,.713,.714,.716,.714,.711,.707,.705,.704,.702,.699,.691,.692,.691,.684,.664,.639],
  [  .78,.701,.702,.702,.701,.698,.695,.693,.688,.679,.669,.666,.672,.679,.675,.657,.631],
  [ 1.10,.686,.685,.682,.678,.673,.665,.657,.643,.622,.620,.653,.676,.693,.691,.667,.620],
  [ 1.23,.664,.663,.658,.649,.639,.629,.619,.609,.589,.609,.676,.719,.739,.730,.708,.667],
  [ 1.41,.631,.630,.624,.613,.599,.586,.565,.552,.543,.648,.751,.766,.783,.774,.757,.742],
  [ 1.55,.591,.590,.583,.569,.548,.535,.520,.511,.514,.634,.768,.781,.800,.799,.794,.787],
  [ 1.64,.562,.560,.549,.534,.510,.504,.498,.492,.505,.646,.776,.788,.801,.800,.797,.791],
  [ 1.76,.520,.518,.504,.487,.466,.465,.475,.471,.491,.624,.740,.757,.779,.776,.766,.761],
  [ 1.91,.469,.468,.454,.437,.414,.420,.446,.448,.477,.566,.681,.692,.727,.724,.699,.674],
  [ 2.04,.427,.426,.415,.395,.382,.392,.419,.421,.441,.480,.548,.610,.657,.644,.610,.573],
  [ 2.17,.390,.390,.378,.362,.354,.374,.396,.403,.419,.440,.479,.519,.560,.548,.520,.497],
  [ 2.28,.344,.344,.331,.322,.337,.353,.378,.388,.399,.410,.425,.445,.431,.421,.413,.395],
  [ 2.64,.272,.272,.273,.275,.317,.349,.366,.379,.388,.392,.392,.391,.391,.394,.395,.391]
]
const top=curve(sections)
const front=[2.640,2.642,2.639,2.631,2.628,2.604,2.617,2.615,2.59,2.552,2.478,2.407,2.33,2.298,2.288,2.282]
const noseSection=curve(beam.map((x,i)=>[x,sections.at(-1)[i+1],front[i]]))
const nose=u=>{
  const p=noseSection(u),x=p[0]
  // Sweep the forehead under the lamps, without a reverse bend
  // between the flat center of the leading edge and the lens seat.
  p[1]+=.008*fade(.176,.258,x)*fade(.365,.264,x)
  p[2]+=.016*fade(.28,.378,x)*fade(.49,.406,x)
  return p
}
// The fixed lens rises from the narrow inboard tip, sweeps under the
// leading edge of the fender, then curls into the side recess.
const optic=curve([
  [.437,.328,2.542],[.517,.338,2.561],[.587,.356,2.582],
  [.671,.364,2.567],[.745,.369,2.526],[.822,.372,2.458],
  [.914,.374,2.393],[.9689,.3776,2.345],[1.016,.372,2.3295],
  [1.0162,.3878,2.3214],[.9885,0.42,2.2728],[.9525,.3927,2.2225],
  [.9278,.379,2.1818],[.9297,.3756,2.146]
])
const led=t=>optic(t*8/13)
function lensSeat(u,depth,y){
  const [x,h,z]=optic(u)
  const t=minus(optic(min(1,u+.001)),optic(max(0,u-.001)))
  const [dx,,dz]=unit(cross(t,[0,1,0]))
  return [x+dx*depth,h+y,z+dz*depth]
}
const width=z=>1.14-.193*fade(1.16,.62,abs(z))
const frontFloor=x=>2.69-.185*pow(x/1.046,2.3)-.123*fade(1.028,1.136,x)
const intake=x=>.255-.135*fade(.346,.734,x)
// Rolled edge over the outer shoulder of the front tire.
function rolloff(x,z){
  return 0.016*fade(1.051,1.142,x)*fade(1.31,1.561,z)*fade(1.921,1.753,z)
}
function shell(u,v){
  const s=top(v),w=u*15
  const x=sample(beam,w),lip=clamp(v*23-22)
  const z=mix(s[0]-.055*fade(2.10,2.28,s[0])*fade(.78,1.,x),sample(front,w),lip)
  const trough=.052*fade(.74,1.06,z)*fade(2.11,1.32,z)*fade(.744,.512,x)
  // A small radius along each crown carries the long specular reflection.
  // Keep the return clear of the tire during bump and steering travel.
  const high=fade(1.18,1.52,z)*fade(2.11,1.81,z)
  const arch=(.03+.011*fade(1.11,.992,x)+.013*fade(.96,.782,x))*fade(.645,.783,x)*high
  const roll=.006*Math.exp(-pow((x-.99)/.112,2))*high
  const p=[x-(1.14-width(z))*fade(.48,1.14,x),sample(s.slice(1),w)-trough-arch+roll,z]
  if(x>.669){
    const d=abs(z)-1.64
    if(abs(d)<.401){
      const crown=.38+.39*arc(d/.401)
      p[1]=max(p[1],crown-.249*pow(clamp((.882-x)/.202),2))
    }
  }
  if(z>1.12){
    // Draw the curved wheel cover down over the outer edge of the
    // wheel. The shoulder follows the swept radius into the nose.
    const d=z-1.64
    const peak=.769-(d<0?.59:.754)*d*d-.194*pow(d,4)
    const radius=1.029*pow(x-.975,2)+1.306*pow(min(0,x-.924),2)
    const valley=.026*fade(.954,.797,x)*fade(1.724,1.943,z)*fade(2.21,2.032,z)
    const inset=.009*fade(.911,.841,x)*fade(.75,.798,x)*fade(1.854,1.765,z)
    // Maintain the thickness of the outer lip above the circular return.
    const flange=0.012*fade(1.042,1.14,x)*fade(1.343,1.565,z)*fade(1.914,1.739,z)
    const curved=peak-radius*(1.-.46*fade(1.78,2.264,z))-valley+inset+flange
    const fair=fade(1.12,1.504,z)*fade(.635,.8,x)*(1.-lip)
    p[1]=mix(p[1],curved,fair)
  }
  // Carry the upper side intake into the fairing. The rear crest
  // swells through the removable wheel cover into the intake lip.
  const belt=fade(-1.216,-.385,z)*fade(1.1,.623,z)
  const fillet=fade(.478,.82,x)*mix(1.,.58,fade(.871,1.14,x))
  p[1]+=belt*fillet*(.059+.008*z)
  p[1]+=.004*fade(-1.78,-1.38,z)*fade(-.659,-1.218,z)*fade(.655,.924,x)
  // Two rounded haunches rise over the rear tires. Their inner
  // shoulders fall away into the channels either side of the airbox.
  const haunch=fade(-2.334,-2.003,z)*fade(-.93,-1.93,z)
  const crown=.047*fade(.524,.815,x)*fade(1.141,.848,x)
  p[1]+=haunch*(crown+.006*fade(.742,1.14,x))
  p[1]+=.031*fade(-2.33,-2.08,z)*fade(-1.558,-2.013,z)*fade(.56,.838,x)*fade(1.12,.872,x)
  // Roll the outer panel into its wing saddle aft of the tire.
  p[0]-=.028*fade(1.,1.14,x)*fade(-1.926,-2.095,z)
  // The rear deck turns into the endplate, leaving a recess for the
  // outer lamp return. The tail skin follows this same boundary.
  p[2]+=.11*fade(.91,1.005,x)*fade(-2.173,-2.34,z)
  return p
}

// Locate a fractional station on the cubic cross section. The center
// fairing and each removable fender terminate at different lateral edges.
function across(x){
  let a=0,b=15
  for(let i=0;i<17;i++){
    const k=(a+b)*.5
    if(sample(beam,k)<x)a=k
    else b=k
  }
  return (a+b)/30
}
const hoodSection=curve([
  // Half width, crown, chine height, outer lip X and Y, duct depth.
  [.521,.640,.607,.560,.612,.002],
  [.531,.599,.606,.556,.598,.011],
  [.536,.587,.568,.577,.569,.032],
  [.525,.563,.534,.577,.557,.046],
  [.497,.548,.509,.566,.54,.054],
  [.453,.523,.481,.532,.512,.061],
  [.397,.488,.445,.474,.479,.054],
  [.349,.459,.42,.412,.448,.038],
  [.303,.431,.408,.358,.417,.022],
  [.263,.414,.396,.303,.381,.002]
])
const station=t=>(13+9*t)/23
function bonnet(u,t){
  const [span,crown,chine]=hoodSection(t)
  const q=u*u*(.82+.18*u*u)
  // The raised center rolls into a pair of small shoulders ahead
  // of the windscreen. Their tips turn up over the transverse lip.
  const lead=fade(.842,1,t)
  const z=top(station(t))[0]-.085*pow(u,2.25)*fade(.45,1,t)-.041*fade(.77,1,t)+.016*u*u*lead
  const rise=.005*fade(.08,.36,t)*fade(.97,.79,t)*Math.exp(-pow((u-.81)/.111,2))
  const turn=0.013*pow(u,2.6)*lead
  const v=[u*span,mix(crown,chine,q)+rise+turn,z]
  if(t<.1)v[1]=mix(shell(across(v[0]),station(t))[1],v[1],fade(0,.1,t))
  return v
}
function shoulder(u,t){
  const [,,,edge,y]=hoodSection(t),x=mix(edge,1.14,u)
  const p=shell(u===1?1:across(x),station(t))
  // Carry the curvature of the fender into the valley. The lower
  // radius picks up the edge of the center service panel.
  const fair=fade(.822,.633,x)*fade(0,.11,t)
  const step=fade(.856,1,t)
  const roll=0.021*step*fade(.537,.324,x)
  const glint=.032*fade(0,.085,x-edge)
  const fillet=0.004*fade(.521,.642,x)*fade(.77,.663,x)*fade(.491,.71,t)*fade(1,.906,t)
  p[1]=mix(p[1],y+glint,fair*fade(.785,.68,x))+fillet+roll
  p[2]-=.044*step*fade(.541,.346,x)
  return p
}

// Sections were dimensioned around a .38 m axle datum. Set the road
// height once, including all contact samples and both camera passes.
const rollingRadius=.348,rideDrop=.38-rollingRadius
const stride=10
let mesh
function assemble(){
  if(mesh)return mesh
  const data=[],tri=[]
  let sign=1
  // Cut the pocket behind each lamp return into the indexed panels.
  // Split triangles on the pocket planes and keep the outside polygons.
  function rebate(a,b,c){
    const planes=[[0,sign,.914],[2,1,2.139],[2,-1,-2.383],
      [1,1,.358-rideDrop,.118],[1,-1,rideDrop-0.409,-.196],
      [1,1,.365-rideDrop,.37],[1,-1,rideDrop-.412,.41]]
    const at=(i,j)=>data[i*stride+j]
    let poly=[a,b,c]
    for(const [axis,scale,bound,slope=0] of planes){
      const distance=i=>at(i,axis)*scale-bound+slope*(at(i,2)-(abs(slope)>.3?2.14:2.31))
      const inside=[],outside=[]
      let last=poly.at(-1),d=distance(last)
      for(const i of poly){
        const e=distance(i)
        if((d>0)!==(e>0)){
          const index=data.length/stride
          for(let j=0;j<stride;j++)data.push(mix(at(last,j),at(i,j),d/(d-e)))
          inside.push(index)
          outside.push(index)
        }
        if(e>0)inside.push(i)
        else outside.push(i)
        last=i
        d=e
      }
      for(let j=2;j<outside.length;j++)tri.push(outside[0],outside[j-1],outside[j])
      if(inside.length<3)break
      poly=inside
    }
  }
  // The upper wing and duct transition have to share a retracted seat,
  // independent of the straight splitter blade below the headlamp.
  const frontCheek=curve([
    // Lower corner, vertical wall, upper crease. Height every 60 mm.
    [1.072,1.072],[1.079,1.068],[1.052,1.049],[1.008,1.031],
    [1.003,1.022],[1.005,1.014],[1.01,.992],[1.012,.982],
    [1.023,.985],[1.025,.978],[1.046,.954],[1.079,.942]
  ])
  function retract(p){
    if(p[2]>1.45){
      const leading=fade(1.60,2.102,p[2])
      const relief=.142+.032*fade(.437,.277,p[1])-.149*fade(.318,.166,p[1])
      // The cover projects ahead of the wheel. Fade its extension
      // to zero at the circular cut so the tire keeps the same opening.
      const [x,y,z]=p,d=z-1.64
      const arcHeight=d<.397?.38+.384*arc(d/.397):mix(.38,.103,fade(.397,.454,d))
      const ahead=fade(.004,.126,y-arcHeight)
      const brow=fade(.359,.415,y)*fade(.751,.567,y)
      const fillet=.077*fade(1.741,2.011,z)*brow*ahead
      const trim=.012*fade(1.836,1.986,z)*fade(.386,.422,y)*fade(.715,.646,y)
      const taper=.031*fade(2.028,2.171,z)*fade(.411,.494,y)*fade(.682,.553,y)
      // A tangential fillet ahead of the arch joins the vertical
      // wheel return to the radiused top of the removable fender.
      const shoulder=.028*fade(1.68,1.852,z)*fade(2.046,1.867,z)*fade(.585,.684,y)
      const groove=.029*fade(1.963,2.074,z)*fade(.484,.579,y)*fade(.671,.634,y)
      const returnLip=.025*fade(1.961,2.01,z)*fade(2.113,2.036,z)*fade(.339,.418,y)*fade(.553,.494,y)
      // Carry the shoulder forward into a rounded leading panel.
      const land=fade(0.552,0.598,y)*fade(.708,.616,y)
      const bridge=0.023*fade(1.753,1.989,z)*fade(2.202,2.105,z)*land
      const crown=0.014*fade(.598,.72,y)*fade(1.425,1.601,z)*fade(1.975,1.818,z)+0.011*fade(.677,.709,y)*fade(1.696,1.821,z)*fade(1.952,1.83,z)
      const mouth=.029*fade(2.225,2.299,z)*fade(.492,.388,y)*fade(.351,.394,y)
      const reach=fade(.879,1.116,x)
      p[1]+=.003*fade(1.044,1.128,x)*fade(1.43,1.556,z)*fade(1.929,1.795,z)*fade(.607,.697,y)
      p[0]-=(relief*leading+trim+taper+groove-mouth-shoulder-returnLip+crown)*fade(.753,1.14,x)
      p[0]+=bridge*fade(1.076,1.14,x)
      p[2]+=fillet*reach
      // Skin the front of the tire with a double-curvature return.
      // The shallow lip meets the lower sill, the upper one folds
      // into the shoulder above the recessed light carrier.
      const front=fade(1.897,2.103,z)
      if(x>1.032&&front>0){
        const t=fade(2.026,2.281,z)
        const wall=frontCheek(clamp((y-.103)/.660))
        const radius=mix(wall[0],wall[1],t)
        const elbow=fade(.394,.428,y)*fade(.53,.448,y)
        const foot=fade(.361,.245,y)
        const span=fade(1.032,1.135,x)*front
        const outer=radius+.49*(x-1.14+.044*foot)
        const cut=0.029*elbow*fade(2.118,2.251,z)
        const pinch=0.006*fade(.16,.272,y)*fade(.413,.347,y)
        const upper=0.009*fade(.495,.585,y)*fade(.641,.563,y)
        // The standing panel blends back onto the rolled wheel cover.
        const ease=mix(0.11,1.,fade(.47,.38,y))
        p[0]=mix(p[0],outer-cut-pinch+upper,ease*span)
        const corner=fade(2.054,2.171,z)*fade(1.052,1.108,x)
        const bead=fade(.095,.13,y)*fade(.176,.145,y)
        const root=fade(.231,.165,y)
        p[0]+=corner*(0.018*bead+.009*root)
      }
    }
    return p
  }
  // Normals follow a patch, with separate vertices on deliberate creases.
  function patch(material,part,nu,nv,surface,shade=1,opening=null){
    const start=tri.length
    const base=data.length/stride,pts=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const p=surface(i/nu,j/nv)
      if(part===4)retract(p)
      p[0]*=sign
      pts.push(p)
    }
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const a=j*(nu+1)+i,p=pts[a]
      const radius=nu===45&&material===1&&part!==8?2:1
      const dx=minus(pts[a+min(nu-i,radius)],pts[a-min(i,radius)])
      const dy=minus(pts[a+min(nv-j,radius)*(nu+1)],pts[a-min(j,radius)*(nu+1)])
      const n=unit(cross(dx,dy))
      if(!n.some(Boolean))n[1]=1
      data.push(p[0],p[1]-rideDrop,p[2],...n,material,part,p[3]??shade,p[4]??0)
      if(i<nu&&j<nv&&!(opening&&opening(i,j))){
        const k=base+a,l=k+nu+1
        tri.push(k,k+1,l+1,k,l+1,l)
      }
    }
    if(part===4||part===5){
      const panel=tri.splice(start)
      for(let i=0;i<panel.length;i+=3){
        const a=panel[i],b=panel[i+1],c=panel[i+2]
        if([a,b,c].some(v=>abs(data[v*stride])>.89&&data[v*stride+2]>2.1))rebate(a,b,c)
        else tri.push(a,b,c)
      }
    }
  }
  function bridge(m,id,n,start,end,ao=1){
    patch(m,id,n,1,(u,v)=>v?end(u):start(u),ao)
  }
  // Sweep a small tube around a 3D rail. A fixed reference axis keeps
  // the frame continuous along the arc of a lamp or a weather seal.
  function rail(m,id,segments,path,r,axis=[0,0,1],ao=1){
    patch(m,id,segments,8,(u,v)=>{
      const p=path(u),t=unit(minus(path(min(1,u+.001)),path(max(0,u-.001))))
      const a=unit(cross(t,axis)),b=cross(t,a)
      return p.slice(0,3).map((x,i)=>x+r*(a[i]*cos(v*TAU)+b[i]*sin(v*TAU)))
    },ao)
  }
  // Surface-mounted quarter-turn locks have a recessed drive, raised
  // metal shoulder, and a rubber isolator seated in the body panel.
  function lock(id,anchor,normal,r,slot=false){
    const n=unit(normal)
    const h=unit(cross(n,abs(n[2])<.84?[0,0,1]:[0,1,0])),w=cross(n,h)
    const at=(u,v,z,ao=1)=>{
      const p=anchor.slice(0,3).map((x,k)=>x+r*(u*h[k]+v*w[k]+z*n[k]))
      return [...p,ao]
    }
    const ring=(mat,n,rows)=>{
      patch(mat,id,n,rows.length-1,(u,v)=>{
        const [q,z,ao]=rows[Math.round(v*(rows.length-1))]
        return at(q*cos(u*TAU),q*sin(u*TAU),z,ao)
      })
    }
    ring(10,16,[[1.04,-.14,.4],[1,.11,.8],[.72,.14,.3]])
    ring(11,16,[[.82,.1,.25],[.74,.21,.86],[.61,.225,.76],[.57,.162,.35]])
    if(slot){
      ring(11,16,[[.57,.165,.45],[.5,.22,.65],[0,.238,.8]])
      patch(13,id,1,1,(u,v)=>at(.85*(u-.5),.187*(v-.5),.245))
    }else{
      patch(11,id,12,1,(u,v)=>{
        const a=u*TAU,b=.256+.057*cos(a*6),q=mix(.574,b,v)
        return at(q*cos(a),q*sin(a),.18,.74)
      })
      patch(13,id,12,1,(u,v)=>{
        const a=u*TAU,q=(.256+.057*cos(a*6))*v
        return at(q*cos(a),q*sin(a),.181)
      })
    }
  }
  function panelLock(id,f,u,v,r,slot=false){
    const e=.001
    const a=minus(f(u+e,v),f(u-e,v)),b=minus(f(u,v+e),f(u,v-e))
    const n=unit(cross(b,a))
    lock(id,f(u,v),n[1]<0?n.map(x=>-x):n,r,slot)
  }
  // A sheet joint follows the surface. Its rounded lip remains visible
  // in the clay pass and casts an occluded line between painted panels.
  function joint(id,n,path,r=.0039,axis=[0,1,0]){
    rail(10,id,n,path,r,axis,.82)
  }
  function tray(id,radius,bottom,thick,outline,end){
    const p=(u,v,h)=>[u*radius,bottom+thick*h,mix(outline(u*radius),end,v)]
    for(let h=0;h<2;h++)patch(5,id,28,1,(u,v)=>p(u,v,h),.72)
    for(let i=0;i<2;i++)patch(5,id,28,1,(u,v)=>p(u,i,v),.9)
    patch(5,id,1,1,(u,v)=>p(1,u,v),.75)
  }
  // Closed-course underfloor package. Dimensions in this section use
  // road height at static ride. Keep the foot, sleeve and blade separate
  // so neither sliding member passes through the carrier at full stroke.
  function suctionFloor(){
    const pos=(x,y,z,ao=.76,stroke=0)=>[x,y+rideDrop,z,ao,stroke]
    const slot=(i,j)=>i===1&&j===1
    const at=(q,t)=>q[Math.round(t*(q.length-1))]
    const xs=[0,.515,.635,.769],zs=[-2.225,.025,.445,2.15]
    const sheet=(u,v,h)=>pos(at(xs,u),.045+.029*h,at(zs,v))
    for(const h of [0,1]){
      patch(5,10,3,3,(u,v)=>sheet(u,v,h),.72,slot)
      patch(5,10,3,1,(u,v)=>sheet(u,h,v))
    }
    patch(5,10,3,1,(u,v)=>sheet(1,u,v))
    const sill=(u,v,h)=>pos(mix(.769,1.134,u),.048+.025*h,mix(-1.198,1.191,v))
    for(const h of [0,1]){
      patch(5,10,1,1,(u,v)=>sill(u,v,h))
      patch(5,10,1,1,(u,v)=>sill(u,h,v))
    }
    patch(5,10,1,1,(u,v)=>sill(1,u,v))

    // The six-sided perimeter is 2.15 m long, 1.38 m wide. A short
    // chamfer on each forward corner keeps it away from the wheel tub.
    // Offset parallel faces meet on the same mitre lines at each step.
    const seal=(d,i,y,k)=>{
      const bevel=.018+d*(2-Math.SQRT2)
      const half=.69+d,a=-.717-d,b=1.433+d
      const xy=[[0,a],[half,a],[half,b-bevel],[half-bevel,b],[0,b]][i]
      return pos(xy[0],y,xy[1],.52,k)
    }
    const strip=(d1,d2,h1,h2,k,material)=>{
      const c=[[d1,h1],[d1,h2],[d2,h2],[d2,h1],[d1,h1]]
      for(let i=0;i<4;i++){
        const edge=(u,j)=>seal(c[j][0],Math.round(u*4),c[j][1],k)
        bridge(material,10,4,u=>edge(u,i),u=>edge(u,i+1))
      }
    }
    for(const side of [-1,1]){
      strip(side*.006,side*.011,.028,.045,0,12)
      strip(side*.0032,side*.0055,.018,.038,-.5,5)
    }
    strip(-.0028,.0028,.008,.031,-1,10)

    // One path from the undertray into each lateral outlet. A 420 by
    // 120 mm mouth with 21.5 mm internal corner radii gives 0.050 m^2.
    const section=(u,offset=0,r=.0215)=>{
      const f=4*u,i=Math.floor(f)%4,t=f-Math.floor(f)
      const corner=(j,c)=>{
        const angle=(j+c)*PI*.5
        return [(j===0||j===3?1:-1)*(.06-r)+(r+offset)*cos(angle),
                (j<2?1:-1)*(.21-r)+(r+offset)*sin(angle)]
      }
      return t<.5?corner(i,t*2):vec(corner(i,1),corner((i+1)%4,0),2*t-1)
    }
    // The vertical barrel admits a 210 mm axial impeller inside
    // a 216 mm bore. Both transitions finish tangent to the barrel.
    // The rotor/motor are concealed behind the rising elbow.
    const riser=(u,v,r=0)=>{
      const [d,z]=section(u,r),h=mix(.045,.246,v)
      const round=fade(.045,.12,h)*fade(.246,.171,h)
      const angle=u*TAU+.211*PI
      return pos(.575+mix(d,(.108+r)*cos(angle),round),h,
                 .235+mix(z,(.108+r)*sin(angle),round),.19+.21*v)
    }
    const elbow=(u,v,r=0)=>{
      const [d,z]=section(u,r),a=v*PI*.5
      return pos(.705-(.13-d)*cos(a),.246+(.13-d)*sin(a),.235+z,.34)
    }
    const outlet=(u,v,r=0)=>{
      const [d,z]=section(u,r),x=.705+.386*v
      return pos(x,.376+.024*fade(.731,1.091,x)-d,.235+z,.19+.31*v)
    }
    for(const r of [0,.0045]){
      patch(12,6,32,16,(u,v)=>riser(u,v,r))
      patch(12,6,32,12,(u,v)=>elbow(u,v,r))
      patch(12,6,32,6,(u,v)=>outlet(u,v,r))
    }
    // Rounded mouth gasket and countersunk flange. Cut the two flat
    // panels to meet the curved duct instead of capping the opening.
    patch(12,6,32,3,(u,v)=>{
      const [d,z]=section(u,.004*v)
      return pos(1.091+.002*sin(v*PI),.400-d,.235+z,.61)
    })
    patch(10,10,32,1,(u,v)=>{
      const [d,z]=section(u,.008*v,.0215*(1-v))
      return pos(.575+d,.0448-.001*v,.235+z,.42)
    })
    patch(6,6,32,1,(u,v)=>{
      const [d,z]=section(u,.011*v,.0215*(1-v))
      return pos(.732,.376-d,.235+z,.43)
    })
    patch(12,6,32,2,(u,v)=>{
      const [d,z]=section(u,.0045+.009*v)
      return pos(1.083+.002*v,.400-d,.235+z,.57)
    })
    for(const dz of [-.219,.219])lock(6,pos(1.086,.4,.235+dz),[1,0,0],.0044)
    // Internal curved turning vane on the elbow centerline.
    patch(12,6,12,2,(u,v)=>{
      const a=u*PI*.5
      return pos(.705-.13*cos(a),.246+.13*sin(a),.025+.420*v,.25)
    })
  }
  function forebody(){
    // The chine rolls downward to a low red pressure ramp. Its far side
    // turns back under the overhanging fender, into an actual air passage.
    const lanes=(t,i)=>{
      const [x,y,z]=bonnet(1,t),[b,h,w]=shoulder(0,t)
      const depth=hoodSection(t)[5],open=fade(.002,.053,depth)
      const floor=y-depth*.61,low=h-depth
      const section=[
        [x,y,z,1],
        [x+.007,y-.007,z,.81],
        [x+.014,floor+.005*open,mix(z,w,.14),.71],
        [mix(x,b,.47),floor-.004,mix(z,w,.28),.57],
        [b+.039*open,min(low,floor)-.004-.012*open,mix(z,w,.92),.48],
        [b+.073*open,h-depth*.32-.003-.005*open,w,.38],
        [b+.032*open,h-.003-.010*open,w,.47],
        [b+.006*open,h-.002-.010*open,w,.59],
        [b-.0017,h-.001-.004*open,w,.9],
        [b,h,w,1]
      ]
      // The recessed channel closes on a drawn flange. All the
      // intermediate stations meet the same edge as the corner roll.
      if(t<.877)return section[i]
      const u=i/9,land=vec(section[0],section[9],u)
      land[1]-=.006*sin(PI*u)
      land[3]=1-.18*sin(PI*u)
      return vec(section[i],land,fade(.877,1,t))
    }
    patch(1,4,32,54,bonnet)
    // A rectangular relieving cut in each removable front fender.
    // Rolled metal lips leave the recessed turning vanes exposed.
    patch(1,4,44,54,shoulder,1,(i,j)=>i>=22&&i<30&&j>=3&&j<13)
    const slot=(u,v,h)=>{
      const p=shoulder((22+u*8)/44,(3+v*10)/54)
      return [p[0],p[1]+h,p[2]]
    }
    patch(13,4,8,10,(u,v)=>slot(u,v,-.035))
    for(const side of [0,1]){
      patch(12,4,10,2,(u,v)=>slot(side,u,-.035*v),.47)
      patch(12,4,8,2,(u,v)=>slot(u,side,-.035*v),.46)
      joint(4,10,u=>slot(side,u,0),.0027)
    }
    for(let j=0;j<3;j++){
      const vane=(u,v)=>slot(u,(j+.24+.74*v)/3,-.023+.022*v)
      patch(12,4,9,2,vane,.96)
      rail(1,4,10,u=>vane(u,1),.003)
    }
    // Turn the painted floor up into the carbon duct. Close both
    // tapered ends with a generous fillet to carry the panel line
    // through the return instead of exposing a blunt carbon step.
    const turn=(t,v)=>{
      const depth=hoodSection(t)[5]
      const rise=mix(.962,0.269,fade(.012,.047,depth))
      const p=vec(lanes(t,4),lanes(t,5),v*rise)
      const r=.004*fade(.002,.025,depth)*fade(1,.891,t)
      p[0]-=r*sin(PI*v)
      p[1]+=r*v*(1.-v)
      p[3]=mix(.48,.6,v)
      return p
    }
    patch(1,4,54,4,turn)
    bridge(12,4,54,t=>turn(t,1),t=>lanes(t,5))
    for(const [j,m] of [1,1,1,1,0,12,12,1,1].entries()){
      if(m)bridge(m,4,54,t=>lanes(t,j),t=>lanes(t,j+1))
    }
    // The cowl closes the back. At the front, the entire rolled
    // corner shares the last section of the cooling passage.
    patch(12,4,9,1,(u,v)=>{
      const a=lanes(0,Math.round(9*u))
      return vec(a,vec(lanes(0,0),lanes(0,9),u),v).slice(0,3)
    },.28)
    // A rolled transverse flange separates the raised service cover
    // from the low, fixed center of the nose.
    const chine=u=>bonnet(u,1)
    const fold=(u,v)=>{
      const [x,y,z]=chine(u),a=v*PI*.54
      return [x+.009*(1.-cos(a))*u,y-.019*(1.-cos(a)),z+.037*sin(a),1.-.21*v]
    }
    patch(1,4,32,6,fold)
    const seam=u=>fold(u,1)
    const apron=(u,v)=>{
      const [x,y,z]=seam(u)
      const p=nose(across(x))
      return [x,mix(y-.003,p[1],v)-.003*sin(v*PI),mix(z,p[2],v),.67+.33*fade(.04,.38,v)]
    }
    patch(1,4,32,14,apron)
    bridge(10,4,32,seam,u=>apron(u,0),.52)
    // Roll the last section of the cooling channel into the panel
    // edge. The corner and the lower skin share actual stations.
    const corner=(u,v)=>{
      const p=lanes(1,Math.round(9*u)),base=chine(1)
      const a=v<6/7?fold(1,v*7/6):apron(1,0)
      const fall=1.-u
      const k=fall*(1.+.24*u)
      return [p[0]+(a[0]-base[0])*fall,p[1]+(a[1]-base[1])*k,p[2]+(a[2]-base[2])*k,1.-.21*v*fall]
    }
    patch(1,4,9,7,corner)
    const leading=(u,v)=>{
      const a=shoulder(u,1),b=nose(across(a[0]))
      const p=vec(a,b,v)
      const inner=fade(.523,.365,a[0])
      p[1]+=(.007-.014*(1-u)+.006*inner)*sin(PI*v)
      return p
    }
    patch(1,4,44,14,leading)
    patch(1,4,9,14,(u,v)=>{
      const a=apron(1,v),b=leading(0,v)
      const p=vec(a,b,u)
      const edge=corner(u,1),lead=vec(apron(1,0),shoulder(0,1),u)
      const toe=nose(across(mix(a[0],b[0],u)))
      const base=vec(apron(1,1),leading(0,1),u)
      for(let i=0;i<3;i++)p[i]+=(edge[i]-lead[i])*(1-v)+(toe[i]-base[i])*v
      p[1]+=.003*sin(PI*u)*sin(PI*v)
      return p.slice(0,3)
    })
    joint(4,32,u=>apron(u,0),.0033)
    joint(4,48,u=>lanes(u,1),.0021)
    joint(4,54,u=>lanes(u,8),.0021)
    joint(4,48,u=>shoulder(.158,.785*u),0.0021)
    joint(4,38,u=>shoulder(.158+.842*u,.785+.033*sin(PI*u)),0.0021)
    joint(4,38,u=>shoulder(.158+.842*u,0),.0025)
    panelLock(4,bonnet,.796,.323,.019,true)
    panelLock(4,bonnet,.754,.895,.018,true)
    panelLock(4,shoulder,.406,.765,.015,true)
    panelLock(4,shoulder,.866,.752,.016,true)
    panelLock(4,shoulder,.808,.116,.015,true)
    panelLock(4,apron,.714,.185,.0105)
    // Steel-edged transverse vanes stand in the shadow of the duct.
    for(const t of [.337,.402,.467,.532]){
      const vane=(u,v)=>{
        const a=lanes(t+.017*v,3),b=lanes(t+.017*v,6)
        const p=vec(a,b,u)
        return [p[0],p[1]-.021+.023*v,p[2],.56+.23*v]
      }
      patch(12,4,8,2,vane)
      rail(11,4,8,u=>vane(u,1),0.0017,[0,0,1],.31)
    }
  }
  function hull(){
    // The three bands share identical samples at section boundaries.
    for(const [i,j,id] of [[0,7,7],[7,13,6]]){
      patch(1,id,45,(j-i)*4,(u,v)=>{
        const p=shell(u,mix(i,j,v)/23)
        p[3]=1-.43*fade(.72,.50,p[0])*fade(1.43,1.09,p[2])-.18*fade(.76,.55,p[0])*fade(-.9,-1.26,p[2])
        return p
      })
    }
    forebody()
    tray(10,1.137,.083,.020,frontFloor,2.052)
    suctionFloor()
    // Air around the wheels. The rolled edge, return, inner wall and
    // skirt share the same circular cut, including the lower opening.
    for(const end of [-1,1]){
      const id=end>0?4:7
      const outer=u=>{
        if(end<0)return shell(1,mix(7,0,u)/23)
        if(u<=.9)return shell(1,mix(13,23,u)/23)
        const v=(u-.9)*10
        const p=vec(shoulder(1,1),nose(1),v)
        p[1]+=.007*sin(PI*v)
        return p
      }
      const cut=z=>{
        const d=abs(z)-1.64
        if(abs(d)<.397)return .38+.384*arc(d/.397)
        return mix(.38,.103,fade(.397,.454,abs(d)))
      }
      const arch=(u,v)=>{
        const [x,y,z]=outer(u),h=cut(z)
        const offset=.036*fade(.43,.102,h)*v
        return [x-.008*v-offset+(end>0?mix(.014,0.006,fade(.587,.717,h)):.014)*sin(PI*v),mix(y,h-rolloff(1.132,z),v),z,.98-.38*v]
      }
      patch(1,id,end>0?120:84,end>0?24:12,arch)
      const rim=u=>{
        const [x,y,z]=arch(u,1)
        return [x-.001,y+.0007,z]
      }
      rail(12,id,96,rim,end>0?.0034:.0057,[1,0,0],.59)
      const crease=end>0?.7065:.341
      joint(id,8,u=>arch(crease,u),.0033,[1,0,0])
      for(const t of [.089,.84]){
        const [x,y,z]=arch(t,.62)
        lock(id,[x+.001,y,z],[1,0,0],.0094)
      }
      // The front wheel sweeps inboard at lock. Return the lip into
      // a rolled tub behind the shoulder instead of a flat backing.
      const inboard=end>0?.683:.778
      const tub=(x,y,z)=>{
        const inner=end<0?0:(.013+.005*fade(.81,.856,x))*fade(.901,.833,x)*fade(.38,.659,y)
        return [x,y-rolloff(x,z)-inner,z]
      }
      patch(6,id,end>0?120:84,8,(u,v)=>{
        const [x,,z]=arch(u,1)
        return tub(mix(x,.864,v),cut(z)-.00105*fade(1.47,1.60,z)*fade(1.8,1.688,z),z)
      },.17)
      patch(6,id,end>0?120:84,8,(u,v)=>{
        const z=outer(u)[2]
        return tub(mix(.864,inboard,v),cut(z)-max(0,cut(z)-.462)*v*v,z)
      },.14)
      patch(6,id,end>0?120:84,1,(u,v)=>{
        const [,y,z]=arch(u,1)
        return [inboard,mix(.097,min(y,.462),v),z]
      },.14)
      patch(1,id,1,2,(u,v)=>{
        const [x,y,z]=arch(0,v)
        return [mix(x,.773,u),y,z,1-.8*u]
      })
    }
  }
  function fascia(){
    // Deep, unlit throat behind the W-shaped lip, with a separate
    // lower mouth and vertical center strakes above the front tray.
    const lower=u=>{
      // The pressure ramp ends on the inclined inside cheek. Round
      // the leading edge of this shelf back into the cooling tunnel.
      const x=.935*u,y=intake(x)-0.006*fade(.267,.342,x)*fade(.67,.409,x)
      const z=mix(2.628,2.464,pow(x/1.14,1.62))-.012*fade(.3,.64,x)
      return [x,y,z-.021*fade(.79,.935,x)]
    }
    const mouth=(m,nu,nv,make,ao)=>patch(m,5,nu,nv,(u,v)=>retract(make(u,v)),ao)
    const lipDepth=x=>.003+.011*fade(.37,.535,x)*fade(.795,.621,x)
    const upper=(u,v)=>{
      const [x,y,z]=nose(u)
      const a=.5*PI*v
      return [x,y-.015*(.62*v+.38*(1-cos(a))),z+.004*sin(PI*v)-lipDepth(x)*v,.93-.48*v]
    }
    mouth(1,60,5,upper)
    const inlet=(u,v)=>{
      const [x,y,z]=lower(u)
      const side=fade(.385,.746,x),toe=fade(.749,.932,x)
      const flare=.002*sin(PI*v)*side
      const ramp=mix(.014,.048,side)
      return [x-.026*toe*v,y+ramp*(.46*v+.54*v*v)+flare,z-.223*pow(v,1.3),.95-.91*v]
    }
    mouth(1,64,9,inlet)
    // The folded return remains tangent to the inlet. Its underside
    // is dark composite with just the painted edge catching the light.
    const rolled=(u,v)=>{
      const [x,y,z]=lower(u)
      const turn=fade(.343,.713,x)
      const a=PI*v,r=.003+0.005*turn
      return [x,y-r*(1.-cos(a)),z+r*sin(a),.93-.74*v]
    }
    mouth(1,64,8,rolled)
    mouth(6,64,8,(u,v)=>{
      const a=inlet(u,1),b=upper(u,1)
      const q=vec(a,b,v)
      q[2]-=.177*sin(PI*v)
      q[3]=.11+.76*v
      return q
    })
    mouth(5,64,3,(u,v)=>{
      const p=rolled(u,1)
      return [p[0]-.026*fade(.749,.932,p[0])*v,p[1]-.004*v,p[2]-.264*v,.68-.49*v]
    })
    mouth(6,64,4,(u,v)=>{
      const a=rolled(u,1)
      return [a[0]-.026*fade(.743,.932,a[0]),mix(.094,a[1],v),a[2]-.049-.119*(1-v),.16+.08*v]
    })
    for(const x of [.107,.117]){
      patch(5,5,3,2,(u,v)=>[x+.008*v,.101+.154*v,2.64-.073*v-.051*u],.22)
    }
    const rib=(u,v)=>[.109+.01*u+.008*v,.101+.154*v,2.64-.073*v]
    for(const x of [.11,.79,1.04]){
      const z=frontFloor(x)
      lock(10,[x,.103,z-.025],[0,1,0],.0085)
    }
    for(const u of [.15,.76]){
      const [x,y,z]=rib(.5,u)
      lock(5,[x,y,z+.001],[0,.363,1],.0062)
    }
    patch(9,5,1,1,(u,v)=>[.107+.01*u+.008*v,.101+.154*v,2.64-.073*v],.32)
    // The edge runs straight between the composite floor and the lens
    // carrier. Its return rounds into the leading edge of the wheel arch.
    const cheek=(t,k)=>[
      mix(.918+.091*k,.971+.085*k,t),mix(.098,.366,t),
      mix(2.486-.014*k,2.363-.047*k,t)
    ]
    patch(5,5,6,18,(u,v)=>cheek(v,u),.92)
    for(const u of [.124,.782]){
      const [x,y,z]=cheek(u,.58)
      lock(5,[x,y,z+.002],[.446,.329,.84],.0081)
    }
    // Swept lower cheek, with a radiused return along the splitter.
    // Both the arch and the corner share the last station.
    const wrap=(u,v)=>{
      const back=retract([1.096+.044*v+.014*sin(PI*v),mix(.103,.391,v),2.282])
      const p=vec(cheek(v,1),back,u)
      const bead=sin(PI*u),base=fade(.442,.045,v)
      const roll=1.-fade(.03,.241,v)
      const arc=fade(.077,.182,v)*fade(.38,.196,v)
      const turn=fade(.00,.078,v)*fade(.223,.132,v)
      p[0]+=bead*(.004+0.013*base+0.016*roll-.006*arc+.016*turn)
      p[1]+=bead*.007*roll
      p[2]+=bead*(.01+.014*base+.019*roll+.028*turn)
      return p
    }
    patch(1,5,22,24,wrap)
    patch(6,5,3,6,(u,v)=>{
      const p=cheek(v,0)
      return [p[0]-.036*u,p[1],p[2]-.25*u]
    },.39)
    // The extrusion, gasket and backing share the same section normal.
    patch(6,12,60,3,(u,v)=>lensSeat(u*7.68/13,-.024-.008*v,
      mix(.009+.016*fade(.52,.87,u),-.048,v)),.59)
    rail(10,12,52,u=>lensSeat(u*7.85/13,-.017-.005*fade(.72,.92,u),.001),.013)
    // Molded guide. The exit face flares from the inboard tip and
    // thins again at the side rebate. Only the optical surface gets
    // finish 7. The gasket and unlit carrier remain separate parts.
    patch(7,12,78,10,(u,v)=>{
      const r=(.0079+.0006*fade(.329,.20,u))*(.7+.30*fade(0,.244,u))*(1.-.61*fade(.913,1,u))
      const spread=fade(0,.042,u)*fade(.65,.607,u)
      const h=(r+(.011+.010*fade(.166,.44,u)+.006*fade(.079,.145,u)*fade(.236,.185,u))*spread)*sin(TAU*v)
      // Recess the lower lip into the nose at the tight inboard bend.
      const lip=fade(.062,.134,u)*fade(.245,.18,u)*fade(.003,.022,-h)
      const q=lensSeat(u,r*.76*cos(TAU*v),h-.013*lip)
      q[2]-=.014*lip
      // Turn the clear lens around the inboard edge of its carrier.
      const tip=fade(0.147,.173,u)*fade(.235,.19,u)
      q[2]+=0.011*tip+0.005*fade(.093,.019,u)
      q[1]-=0.004*tip
      q[0]-=(.002+.003*fade(.001,.025,-h))*fade(.54,.596,u)*fade(.72,.63,u)
      q[1]+=.010*spread*fade(.22,.19,u)*fade(.135,.175,u)+.008*fade(.44,.58,u)*fade(.675,.61,u)
      q[1]-=.010*fade(.170,.23,u)*fade(.485,.334,u)
      q[2]+=.008*spread*fade(.345,.49,u)*fade(.636,.58,u)+.005*fade(.095,.167,u)*fade(.239,.18,u)
      const rise=fade(.683,.763,u)*fade(.86,.773,u)
      q[2]-=0.003*rise
      q[1]-=0.002*rise
      q[2]-=2.437*r*sin(TAU*v)*fade(.497,.61,u)*fade(.72,.647,u)
      // A continuous radius at the apex of the lamp guides the blade
      // under the brow before it turns into the outer pocket.
      const crown=fade(.117,.168,u)*fade(.25,.207,u)
      q[1]-=0.008*crown
      const corner=fade(.678,.759,u)*fade(.861,.758,u)
      q[0]+=0.003*corner
      q[1]-=0.007*corner
      q[2]-=0.012*corner
      // Store section center height for the incidence limit in the shader.
      return [...q,q[1]-h+.013*lip,u]
    })
    // A rolled brow follows the fender and closes the lens housing.
    patch(1,12,18,5,(u,v)=>{
      const x=.788+.236*u-.027*v*pow(u,3)
      const z=2.39-.078*u-.058*v
      return [x,.391+.003*u+.034*v*(1.-.53*pow(u,4)),z,.8+.19*v]
    })
    patch(6,12,10,3,(u,v)=>[.902+.1293*u,.382+.036*v,2.328-.021*v],.4)
    patch(6,12,12,1,(u,v)=>[.902,.353+(.059-.026*fade(.72,1,u))*v,2.14+.205*u],.27)
    patch(1,12,6,1,(u,v)=>[.912+.094*u,.366+.059*v,2.14+.006*sin(v*PI)],.83)
    for(const y of [.371,.413])patch(1,12,16,3,(u,v)=>{
      const x=.912+(.098-.008*u)*v,h=y<.4?.0143*pow(v,1.46)*fade(.621,.493,u):0
      return [x,y+h+(y>.4?.014:0)*fade(.18,.45,u)*fade(.78,.625,u),2.14+.216*u]
    },.59)
    // Recess the composite blade behind the turned light guide.
    // The lower half flares out to meet the sill.
    patch(6,12,1,9,(u,v)=>{
      const h=.36+0.072*v,j=0.86*min(h-.409,0)
      return [mix(1.023,0.969,u),h,mix(2.243,2.224,u)-j]
    },.47)
    // A transverse baffle and a rising painted sill frame the return.
    patch(6,12,4,2,(u,v)=>[.91+.0566*u,.367+.044*v,2.1967+.0183*v])
    patch(1,12,16,2,(u,v)=>{
      const z=2.141+.1071*u,x=1.003+.008*sin(u*PI)
      return [x,.355+(.032+.0081*fade(.1,.55,u)-.0384*fade(.8422,1,u))*v,z]
    },.5)
    rail(5,10,40,u=>[1.11*u,.099,frontFloor(1.11*u)+.002],.004)
    // Rolled bottom lip follows the break between arch and floor.
    patch(1,5,22,8,(u,v)=>{
      const p=wrap(u,0),r=.008*sin(PI*u),a=v*PI
      return [p[0]+.7*r*sin(a),p[1]-r*(1.-cos(a)),p[2]+.7*r*sin(a)]
    })
    // Three dipped-beam apertures and a small outboard fill light
    // share a curved carrier under the strip. Its silver fold catches
    // light underneath the lenses, between the two black end seals.
    const flange=(u,v)=>{
      const t=mix(.398,.783,u)
      const [x,,z]=led(t)
      return [x,.284+.055*t+.005*v,z+.014-.017*v,.78]
    }
    patch(9,12,32,2,flange)
    patch(6,12,32,1,(u,v)=>{
      const [x,y,z]=flange(u,1)
      return [x,y+.032*v,z-.008*v]
    },.56)
    for(const [a,b] of [[.415,.494],[.527,.615],[.627,.725],[.737,.772]]){
      // Black sockets return to the carrier behind each lens.
      const module=(u,v,d=0)=>{
        const t=mix(a,b,u)
        const h=2*v-1
        const [x,,z]=led(t)
        return [x,.304+.052*t+.015*h,z+.015-.005*h*h-d,.001+u,1+t]
      }
      patch(7,12,8,4,module)
      for(const edge of [0,1]){
        patch(6,12,8,1,(u,v)=>module(u,edge,v*.043),.4)
        patch(6,12,4,1,(u,v)=>module(edge,u,v*.043),.4)
      }
    }
  }
  function sidepods(){
    // The top bar rolls back on itself into a deep carbon channel.
    // At the rear its lower surface fans into the removable haunch.
    const lip=u=>shell(1,mix(7,13,u)/23)
    const ledge=z=>.518+.024*fade(.29,-.679,z)+.024*fade(1.1,.571,z)
    const section=(u,v)=>{
      const [x,y,z]=lip(u)
      const a=fade(-.87,-.376,z)*fade(1.076,.779,z)
      const width=mix(1.131,1.12,fade(-.713,.658,z)),h=ledge(z)
      const depth=x-.172*a
      const lat=x+.001-.043*a
      const q=[
        [x,y,z,1],
        [x+.009,y-.011,z,1],
        [x+.008,y-.022,z,.95],
        [x+.004-.016*a,y-.026-.009*a,z,.65],
        [depth+.024*a,y-.026-.028*a,z,.27],
        [depth,y-.026-.079*a,z,.14],
        [depth+.018*a,y-.029-.081*a,z,.45],
        [lat,y-.038-.072*a,z,.73],
        [mix(lat,width,.53),mix(y-.049-.057*a,h,.32),z,.89],
        [width-.009,h+.009+.036*(1-a),z,.97],
        [width,h,z,1],
        [width+.001,h-.011,z,.73],
        [width-.012,h-.018,z,.39],
        [.739,h-.061,z,.12]
      ]
      return q[v]
    }
    for(let j=0;j<13;j++){
      const lining=j===4
      bridge(j===12?6:lining?12:1,6,48,u=>section(u,j),u=>section(u,j+1))
    }
    // The lower cooling inlet tapers into a rising rear heel. A red
    // passage curves over the undertray on the inside of the arch.
    const limits=(i,v)=>i===0?-1.002+.176*v+.168*pow(v,2.3):1.095-.056*v-.057*pow(v,7)
    for(let i=0;i<2;i++){
      const cheek=(u,v)=>{
        const z=mix(i?1.10:-1.10,limits(i,v),u)
        const width=mix(1.131,1.12,fade(-.713,.658,z))
        return [mix(1.099,width,v)+.024*sin(u*PI)*sin(v*PI),mix(.098,ledge(z)-.011,v),z,.68+.26*v]
      }
      patch(1,6,5,18,cheek)
      patch(6,6,4,18,(u,v)=>{
        const p=cheek(1,v)
        return [mix(p[0],.717,u),p[1]-.041*u*v,p[2]+(i?1:-1)*.086*u,.48-.35*u]
      })
    }
    patch(6,6,3,3,(u,v)=>{
      const y=[.097,.348,.468,.521][Math.round(v*3)]
      const z=[-1.13,.025,.445,1.122][Math.round(u*3)]
      return [.731,y,z]
    },.095,(i,j)=>i===1&&j===1)
    const duct=(u,v)=>{
      const z=mix(-.765,.71,u)
      return [.755+.193*sin(u*PI)*(1-v)+.024*sin(v*PI),.144+.34*arc(u)*pow(1-u,.286)*v
        -.052*fade(-.105,.012,z)*fade(.277,.042,z)*v*v,z,
        .042+.62*pow(1-v,1.09)*sin(u*PI)]
    }
    patch(1,6,30,12,duct)
    rail(5,6,20,u=>[1.128,.105,mix(-1.153,1.154,u)],.006,[0,1,0])
    joint(6,48,u=>section(u,4),.0045)
    joint(6,48,u=>section(u,12),.0038)
    for(const z of [-.834,.04,.918])lock(10,[1.129,.098,z],[1,.45,0],.0076)
    for(const u of [.204,.851]){
      const [x,y,z]=section(u,10)
      lock(6,[x,y-.001,z],[1,.26,0],.0095)
    }
    rail(1,6,48,u=>section(u,10),.005,[0,1,0])
    patch(5,6,30,2,(u,v)=>{
      const [x,y,z]=duct(u,0)
      return [x+.025*v,y-.021*v,z,.7]
    })
    rail(12,6,30,u=>duct(u,.005),.005,[0,1,0])
    rail(1,6,48,u=>section(u,1),.007,[0,1,0])
  }
  function canopy(){
    const center=curve([
      [-2.33,.785,.712,.476],[-1.96,.873,.712,.545],[-1.61,.934,.708,.558],
      [-1.27,.987,.708,.572],[-.99,1.027,.703,.572],[-.74,1.061,.693,.574],
      [-.47,1.047,.691,.575],[-.23,1.0285,.677,.5743],[-.016,1.0162,.674,.5663],
      [.21,1.0328,.666,.5458],[.47,1.0282,.663,.5179],[.71,.9896,.657,.4961],
      [.923,.9436,.65,.4921],[1.127,.8255,.643,.4906],[1.43,.621,.623,.493]
    ])
    function skin(u,z){
      let a=0,b=1
      for(let k=0;k<13;k++){
        const m=(a+b)/2
        if(center(m)[0]<z)a=m
        else b=m
      }
      const [,roof,base,r]=center((a+b)*.5)
      const flare=fade(.94,.365,z)*fade(-1.12,-.35,z)
      const bow=pow(u,1.3)*(1.-u)*4*(-.0407*fade(.1,.58,z)*fade(1.04,.58,z)+.0139*fade(.6,.961,z)*fade(1.32,.961,z))
      const shoulder=-.0076*fade(.6,.83,u)*fade(1,.83,u)*fade(.78,.45,z)*fade(-.88,-.3,z)
      // The induction throat seats on a radiused pad in the crown.
      const pad=.044*fade(-.62,-.028,z)*fade(.433,.016,z)*fade(.62,.047,u)
      // The cam cover rolls off the intake into the two rear haunches.
      const deck=fade(-2.302,-1.543,z)*fade(-.428,-.973,z)
      const camber=deck*(.008+.027*fade(.18,.742,u))*fade(1.,.832,u)
      return [r*u+.046*pow(u,4)*flare+.018*deck*u,camber+pad+bow+shoulder+mix(base,roof,pow(max(0,1-pow(u,2.6321)),.539)),z]
    }
    // Rounded trailing window cut and a rolled black seal. The painted
    // continuation and glass share the curve even at the shoulder.
    // Blend the shorter rear cut into the existing crown by the
    // midpoint of the pane, preserving the front seal and its seat.
    const bowStart=u=>-.2811+.6743*pow(u,3.16)-.1638*sin(PI*u)
      -.082*fade(.5,.775,u)*fade(.899,.775,u)+.158*fade(.792,.921,u)*fade(1,.921,u)-.113*fade(.897,1,u)
    const trailing=u=>mix(-.153-.043*fade(.06,.46,u)-.035*fade(.46,.694,u),bowStart(u),fade(.688,.765,u))
    const glass=(u,v)=>{
      const s=u*.973
      const a=mix(trailing(u),bowStart(u),fade(0,.445,v)),b=1.425-.251*pow(u,2.763)
      const p=skin(s,mix(a,b,v))
      p[1]-=.0298*(1.-pow(u,4))*sin(PI*v)+.077*pow(v,5.7)+.005*fade(.625,.828,u)*fade(.985,.842,u)*fade(.61,.828,v)
      return p
    }
    patch(2,2,38,38,glass)
    // A flared carbon B-pillar carries the lower latch and the seal.
    // Both flanges share their boundaries with the adjacent panels.
    const frame=u=>mix(trailing(u)-.018,
      -.265+.217*fade(.746,.962,u)+.132*fade(.926,1,u),fade(.642,.742,u))
    const post=(u,v)=>{
      const z=mix(frame(u),trailing(u),v)
      const p=skin(.973*u,z)
      p[0]+=.004*u*sin(PI*v)
      return p
    }
    patch(1,1,38,28,(u,v)=>skin(u*.973,mix(-2.335,frame(u),v)))
    patch(12,1,38,6,post,.49)
    rail(10,1,48,u=>post(u,0),.004,[0,0,1],.67)
    lock(1,post(.943,.16),[.82,.561,.06],.0085)

    patch(1,1,2,30,(u,v)=>skin(.973+.027*u,mix(-2.335,1.23,v)))
    // Trace the windscreen seat against the curved rear of the bonnet.
    // The hidden continuation of the glass goes under this seal, clear
    // of both the visible coaming and the central panel when orbiting.
    const seat=curve(Array.from({length:41},(_,j)=>{
      const u=j/40
      let a=.55,b=1
      for(let k=0;k<13;k++){
        const v=(a+b)*.5,[x,y,z]=glass(u,v)
        let lo=0,hi=.39
        for(let i=0;i<10;i++){
          const t=(lo+hi)*.5
          if(top(station(t))[0]<z)lo=t
          else hi=t
        }
        const t=(lo+hi)*.5
        if(y>bonnet(min(1,x/hoodSection(t)[0]),t)[1])a=v
        else b=v
      }
      const [x,y,z]=glass(u,a)
      return [x+.002*u,y+.002,z]
    }))
    rail(10,2,48,u=>glass(u,0),.0095,[0,0,1],.93)
    rail(10,2,48,seat,.0089,[0,1,0],.88)
    rail(10,2,32,u=>glass(1,u),.007,[1,0,0])
    const pillar=u=>{
      const [x,y,z]=glass(.652+.348*pow(u,2.8),.502*fade(0,.644,u)-.155*fade(.655,1,u))
      return [x+.0018,y+.002,z]
    }
    rail(10,2,22,pillar,.006,[0,0,1])
    // A removable rear clamshell seats against the cockpit surround.
    const jointLine=u=>skin(.928,mix(-2.237,frame(.928/.973),u))
    joint(1,40,jointLine,.0043,[1,0,0])
    joint(1,26,u=>skin(.221+.707*u,-1.843+.089*sin(PI*u)),.0039,[0,0,1])
    joint(1,26,u=>skin(.311+.617*u,-.983-.028*sin(PI*u)),.004,[0,0,1])
    for(const z of [-1.786,-1.071]){
      const anchor=skin(.862,z)
      lock(1,anchor,[.46,.89,.042],.0144,true)
    }
    // A flush painted service hatch, following the arch of the fairing.
    const cap=(u,v)=>{
      const t=.865+.059*v*sin(u*TAU)
      const p=skin(t,-.582+.085*v*cos(u*TAU))
      return [p[0]+.0037,p[1]+.0016,p[2],.9]
    }
    patch(1,1,34,4,cap)
    rail(10,1,36,u=>cap(u,1),.0043,[1,0,0],.45)
    rail(12,1,32,u=>cap(u,.829),.0018,[1,0,0],.58)
    for(const q of [.24,.76])lock(1,cap(q,.708),[.73,.681,.07],.008)
    lock(1,cap(.5,0),[.68,.73,.067],.012,true)
    // Intake, throat and two rolled side lips. Behind the scoop the
    // black dorsal vent runs between the red shoulder fillets.
    const duct=curve([[-2.325,.862,.718,.168],[-1.923,1.037,.789,.188],[-1.449,1.118,.87,.181],
      [-1.087,1.154,.962,.177],[-.854,1.157,1.013,.167],[-.56,1.154,1.014,.158],
      [-.296,1.152,.992,.148],[-.11,1.155,1.009,.151],[-.015,1.149,1.011,.144]])
    // The last duct station flares into a swept, rolled bellmouth.
    // The lower edge sits behind the upper lip, over the roof pad.
    const bell=(a,inner=0)=>{
      const t=(a-.5)*PI
      const radius=mix(.161,.142,inner)
      const power=mix(.674,.649,inner)
      const x=pow(max(0,cos(t)),power)
      const y=Math.sign(t)*pow(abs(sin(t)),power)
      const lip=.116+.02*y-.009*x*x-.024*fade(.48,.129,a)
      const floor=(.002+.004*(1-inner))*fade(.52,.105,a)
      return [radius*x,1.0905+mix(.0445,.031,inner)*y+floor,lip]
    }
    const ring=(a,b,s=1)=>{
      const [z,h,l,w]=duct(b),t=(a-.5)*PI
      const sqr=x=>Math.sign(x)*pow(abs(x),.55)
      const sink=.013*fade(.601,.925,a)*fade(.02,.113,b)*fade(.377,.308,b)
      const p=[w*s*sqr(cos(t)),(l+h)*.5+(h-l)*.5*s*sqr(sin(t))-sink,z]
      if(b<=.603)return p
      const q=vec(p,bell(a),fade(.603,1,b))
      // Keep the top skin continuous across the raised intake shoulder.
      q[1]+=0.012*fade(.59,.81,a)*fade(0.628,0.753,b)*fade(0.863,0.753,b)
      return q
    }
    patch(1,3,28,24,(u,v)=>ring(u,(v*5+3)/8))
    patch(13,3,14,8,(u,v)=>ring(.5+u*.5,3*v/8),.23)
    patch(1,3,6,8,(u,v)=>ring(.4+u*.25,3*v/8))
    // An elliptic edge connects the painted return to the recessed
    // carbon throat. Both skins terminate at the same sampled lip.
    const roll=(a,u)=>{
      const t=.5-.5*cos(PI*u)
      const p=vec(bell(a),bell(a,1),t)
      p[2]+=.006*sin(PI*u)
      // Section station on the rolled lip, including the bottom return.
      return [...p,.68+.32*fade(.16,.61,a),a]
    }
    patch(1,3,28,8,roll)
    // Turn the carbon tunnel gently uphill over the windscreen pad.
    // Its floor clears the glass at every station through the bend.
    const inlet=(a,u)=>{
      const [x,y,z]=bell(a,1)
      return [x*(1.-.156*u),y+.006*u*u,z-.164*u,.41-.36*fade(0,.48,u),a]
    }
    patch(6,3,28,8,inlet)
    patch(6,3,28,2,(u,v)=>vec([0,1.091,-.104],inlet(u,1),v).slice(0,3),.038)
    rail(10,3,32,u=>inlet(u,.003),.0024,[0,0,1],.35)
    // The carrier projects out from the roof behind the lower hem.
    // Close both cheeks and both ends across the centerline.
    const saddle=(a,b,v)=>{
      const p=ring(.25*a,.6875+.234375*b)
      const land=fade(0,0.332,v)
      const fillet=fade(.04,.58,b)
      const front=fade(.49,1,b)
      const x=p[0]+(0.034*fillet*land+0.004*v)*a
      const z=p[2]+front*(0.016*land-0.041*v*v-0.006*a*a*land)
      return [x,mix(p[1],.967,v),z,.86-.49*v]
    }
    patch(1,3,9,8,(u,v)=>saddle(1,u,v))
    for(const edge of [0,1])patch(1,3,7,8,(u,v)=>saddle(u,edge,v))
    joint(3,24,u=>ring(.789,.412+.555*u),.0037)
    // Reverse rake louvers vent the engine bay into the low-pressure
    // area behind the intake. The louvers end in a pressed center rib.
    for(let i=0;i<6;i++){
      const vane=(u,v)=>{
        const p=ring(.683+.313*u,.055+.047*i+.028*v,1.011)
        return [p[0],p[1]+.002+.011*v,p[2],.33+.45*v]
      }
      patch(12,3,10,3,vane)
      rail(12,3,12,u=>vane(u,1),.0048,[0,0,1])
    }
    rail(12,3,28,u=>ring(.986,.055+.263*u,1.118),.006,[1,0,0])
    // Carry the red lip all the way to the trailing flange.
    patch(1,3,7,28,(u,v)=>ring(.504+.195*u,.38*v,1.012),.88)
    rail(1,3,24,u=>ring(.694,.371*u,1.013),.005)
    patch(13,3,16,2,(u,v)=>ring(u,0,v),.16)
    joint(3,24,u=>ring(.677,.035+.319*u),.0031)
  }
  function tail(){
    // The trailing flange runs round both expansion tunnels and dips
    // into a saddle between them. The lamp panel shares the same edge.
    const exit=x=>.397+.185*fade(.099,.345,x)-.089*fade(.666,1.032,x)-.093*fade(.931,1.134,x)
    const setback=x=>-2.469+.106*pow(x,2)+.112*fade(.862,1.119,x)-.073*fade(.391,.15,x)
    const point=(u,v)=>{
      const p=shell(u,0),x=p[0]
      const flank=fade(.98,1.14,x)
      const corner=mix(p[2],-2.407+.135*pow(x/1.14,2),v)-.047*sin(PI*v)+.044*flank+.11*fade(.91,1.005,x)*(fade(.475,.19,v)-1+v)
      const back=mix(p[2],setback(x),v)-.027*sin(PI*v)-.021*fade(.26,.045,x)*sin(PI*v)
      const h=mix(p[1],exit(x),v)
      const relief=.066*fade(.877,.975,x)*fade(1.119,1.047,x)*fade(.525,.635,h)
      return [x*(1-.026*v*flank),h,mix(back,corner,fade(.85,.923,x))+relief,.93-.39*v]
    }
    patch(1,8,45,12,point)
    const fender=(u,v)=>shell(u,7*v/23)
    joint(7,42,u=>fender(.617+.027*sin(PI*u),u),.0039)
    joint(7,25,u=>fender(mix(.617+.027*sin(.659*PI),1,u),.659+.052*sin(PI*u)),.0038)
    joint(7,25,u=>fender(.617+.383*u,1),.0038)
    for(const u of [.689,.922])panelLock(7,fender,u,.771,.0143,true)
    joint(8,36,u=>point(u,.94),.0042,[0,0,1])
    for(const u of [.229,.667,.813]){
      const [x,y,z]=point(u,.845)
      lock(8,[x,y,z-.001],[.067,.05,-1],.0094)
    }
    // An inner skin behind the diffuser prevents daylight through
    // the vanes without closing off the visible carbon tunnels.
    patch(6,8,45,4,(u,v)=>{
      const [x,y,z]=point(u,1)
      return [x,mix(y,.148,v),z+(.264-.119*fade(.902,1.079,x))*v,.2-.11*v]
    })
    patch(1,8,3,12,(u,v)=>{
      const [x,y,z]=point(1,v)
      return [mix(x,1.112,u),y,mix(z,-2.279,u)]
    })
    patch(1,8,3,8,(u,v)=>{
      const q=point(1,1)
      return [mix(q[0],1.102,u),mix(q[1],.162,v),mix(q[2],-2.056,u)]
    })
    // Twin rear light pipes, sharing a curved carbon bed. They turn
    // together around the quarter panel, with the lower guide recessed
    // into the downward sweep of the tail.
    const line=curve([
      [.322,.774,-2.513],[.446,.777,-2.486],[.588,.778,-2.466],
      [.71,.777,-2.437],[.822,.775,-2.403],[.903,.774,-2.381]
    ])
    const pipe=(t,i)=>{
      const [x,y,z]=line(t)
      return [x-.018*i,y-(.039+.002*fade(.08,.51,t))*i,z]
    }
    const corner=[
      curve([pipe(1,0),[.952,.771,-2.371],[.982,.751,-2.366],[1.01,.696,-2.346],
        [.993,.708,-2.322],[.985,.746,-2.299],[.975,.773,-2.282]]),
      curve([pipe(1,1),[.943,.73,-2.378],[.972,.687,-2.377],[.992,.624,-2.375],
        [.999,.652,-2.304],[.982,.68,-2.303],[.966,.735,-2.295]])
    ]
    const seat=(u,v)=>{
      const [x,y,z]=line(u)
      return [x-.02*v,y+.017-.074*v,z+.011]
    }
    patch(6,13,30,3,seat,.37)
    patch(1,8,30,3,(u,v)=>{
      const [x,y,z]=seat(u,0)
      const [,h,b]=shell(across(x),0)
      return [x,mix(y,h-.004,v)+.008*sin(PI*v),mix(z,b+.009,v)]
    })
    // The rolled heel closes each recess against the lower tail panel.
    patch(12,13,30,3,(u,v)=>{
      const [x,y,z]=seat(u,1)
      return [x,y-.005*sin(v*PI),z+(.155+.049*u)*v]
    },.37)
    for(const i of [0,1]){
      rail(8,13,40,u=>pipe(u,i),i?.0085:.0104)
      rail(8,13,28,corner[i],.0085,[1,0,0])
    }
    rail(8,13,8,u=>vec(pipe(0,0),pipe(0,1),u),.0084)
    rail(8,13,7,u=>vec(corner[0](1),corner[1](1),u),.0084)
    patch(6,13,26,4,(u,v)=>{
      const [x,y,z]=vec(corner[0](u),corner[1](u),v)
      return [x-.012*fade(.17,.61,u),y,z+.012*fade(.743,.368,u)]
    },.38)
    const diffuser=(x,v)=>{
      const w=pow(v,1.46)
      return [x,mix(.088,exit(x),w),mix(-2.023,setback(x)-.003,v)]
    }
    patch(5,11,42,9,(u,v)=>diffuser(1.077*u,v),.32)
    for(const x of [.10,.29,.48,.71,.96])patch(5,11,9,3,(u,v)=>{
      const a=diffuser(x,u)
      const base=.081+(.026+.127*fade(.739,1.,x))*u*u
      return [x,mix(base,a[1],v),a[2]]
    },.41)
    // Wrap the upper skin over a small return on the rising
    // tunnel. The splitter throws a narrow shadow just below it.
    const sill=(u,v)=>{
      const [x,y,z]=diffuser(1.051*u,1)
      return [x,y+.008*cos(PI*v)-.006*v,z-.011*sin(PI*v)+.024*v*v]
    }
    patch(1,8,58,6,sill)
    joint(8,58,u=>sill(u,1),.003)
    // A cambered rear plane seated into swept endplates. The outside
    // plate rolls into the rear fender, with a dark return underneath.
    // The upper and pressure faces share chord stations. The curved
    // underside reaches its low point ahead of the rear kick-up.
    const span=1.109
    const chord=.389
    const rear=u=>-2.493+.015*u*u
    const section=curve([
      [1.143,1.131],[1.121,1.103],[1.105,1.075],[1.091,1.049],
      [1.084,1.025],[1.084,1.023],[1.091,1.041],[1.087,1.075]
    ])
    const wing=(u,v,i)=>{
      const [a,b]=section(v)
      return [span*u,mix(a,b,i)+.005*u*u,rear(u)+chord*v]
    }
    // A lacquered return wraps the trailing edge. The underside
    // forward of the bond line is exposed carbon.
    patch(1,9,18,21,(u,v)=>wing(u,v,0))
    patch(1,9,18,7,(u,v)=>wing(u,v/3,1))
    patch(5,9,18,14,(u,v)=>wing(u,(1+2*v)/3,1))
    joint(9,27,u=>wing(u,1/3,1),.0015)
    for(let j=0;j<2;j++){
      patch(1,9,18,3,(u,v)=>wing(u,j,v))
      rail(1,9,27,u=>wing(u,j,.53),j?.0054:.0045,[0,1,0])
    }
    // Height, leading edge and trailing edge of the sail. The lower
    // return follows the wheel arch. Leave a swept rebate by the lamp.
    const sail=curve([
      [.199,-2.097,-2.12],[.248,-2.062,-2.238],[.335,-2.025,-2.321],
      [.432,-2.011,-2.356],[.528,-1.999,-2.36],[.623,-1.977,-2.36],
      [.696,-1.954,-2.357],[.75,-1.892,-2.352],[.816,-1.828,-2.398],[.885,-1.873,-2.453],
      [.963,-1.958,-2.487],[1.098,-2.043,-2.548],[1.163,-2.081,-2.578],
      [1.178,-2.179,-2.594]
    ])
    const fin=(u,v,t)=>{
      const [h,front,back]=sail(v),s=sin(PI*u)
      const roll=.001*s+.002*sin(PI*v)-.007*fade(.587,.285,h)
      const flare=fade(.225,.564,h)*fade(1.076,.783,h)
      const rim=fade(.685,1.,v)
      return [1.115-.008*rim+.009*flare+roll-(.032+.012*rim)*t,
        h+rim*(.007*u+.007*s)-.04*(1.-u)*fade(.743,.815,h)*fade(.914,.815,h),
        mix(front,back,u)+.009*t*(2*u-1)]
    }
    for(let i=0;i<2;i++){
      patch(1,9,12,52,(u,v)=>fin(u,v,i),i?.63:1)
      patch(1,9,12,2,(u,v)=>fin(u,i,v))
      patch(1,9,52,2,(u,v)=>fin(i,u,v))
    }
    rail(1,9,24,u=>fin(u,1,.22),.005,[1,0,0])
    for(const u of [.194,.526,.862]){
      const [x,y,z]=fin(u,.853+.027*u,0)
      lock(9,[x+.001,y,z],[1,.09,0],.0105)
    }
    // The rolled side of the saddle meets the arch before the fin
    // turns upward. Its panel gap is on the inner, shadowed face.
    joint(9,22,u=>fin(u,.611+.011*sin(PI*u),1),.0034,[1,0,0])
    const pylon=(u,v,i)=>{
      const foot=.061*pow(1-v,5)
      const x=.248+.042*i+(.5-i)*(-.018*pow(1-v,4))-.036*v
      const z=mix(-2.336,-2.143,u)
      const seat=wing(x/span,(z-rear(x/span))/chord,.59)[1]
      return [x,mix(.696,seat,v),z+.22*pow(1-v,2)+foot*(2*u-1)]
    }
    for(const i of [0,1]){
      patch(1,9,8,12,(u,v)=>pylon(u,v,i),.82)
      patch(12,9,2,12,(u,v)=>pylon(i,v,u),.67)
    }
    // Paired bolted clamps bridge each upright and the underside of
    // the wing. A carbon heel spreads the load into the rear fairing.
    for(const upper of [false,true]){
      const v=upper?.89:.208
      patch(12,9,12,2,(u,j)=>{
        const a=pylon(u,v+(j-.5)*.128,1)
        return [a[0]+.006,a[1],a[2]]
      })
      for(const u of [.19,.81]){
        const [x,y,z]=pylon(u,v,1)
        lock(9,[x+.006,y,z],[1,0,0],.0115)
      }
    }
    for(const t of [.462,.793])panelLock(9,(u,v)=>wing(u,v,0),.21,t,.011)
  }
  function wheel(end){
    const id=(end>0?14:16)+(sign<0?1:0)
    // Axle cross-sections from the inside bead around the contact band
    // to the dished outer face. The center lock alone carries ID 9.
    function lathe(m,rows,n=64){
      const r=curve(rows)
      patch(m,id,n,(rows.length-1)*2,(u,v)=>{
        const [x,radius,ao]=r(v),d=min(.38,radius)*rollingRadius/.38
        return [x,.38+d*cos(TAU*u),end*1.64+d*sin(TAU*u),ao]
      })
    }
    lathe(3,[[.855,.32,.44],[.859,.345,.63],[.875,.363,.71],[.910,.378,.82],[.943,.380,.89],[1.017,.380,.93],[1.058,.377,.95],[end>0?1.100:1.095,.362,1.03],[end>0?1.125:1.115,.344,1.07],[end>0?1.134:1.122,.323,.9],[end>0?1.131:1.125,.311,.91],[1.119,.302,.76],[1.119,.294,.51]])
    lathe(4,[[.843,.001,.13],[.843,.294,.18],[.86,.322,.26],[1.109,.299,.59],[1.12,.298,.85],[1.127,.292,1],[1.126,.286,.91],[1.121,.281,.76],[1.116,.28,.63]])
    // The aero fairing has a set of shallow, swept cooling ports.
    // Both lips fold back onto a dark annular brake shield. The vents
    // accelerate with the wheel and really reveal the recessed disc.
    const radial=(a,r,x,ao=1,k=0)=>{
      const d=rollingRadius*r/.38
      return [x,.38+d*cos(a),end*1.64+d*sin(a),ao,k]
    }
    lathe(4,[[1.117,.282,.79],[1.111,.274,.98],[1.106,.267,.91]])
    lathe(4,[[1.091,.209,.97],[1.085,.172,1],[1.081,.094,.84],[1.086,.056,.74],[1.099,.045,.75],[1.104,.032,.3]])
    lathe(11,[[1.066,.274,.061],[1.068,.231,.12],[1.066,.199,.08]])
    const seat=r=>1.091+.015*(r-.209)/.058
    for(let j=0;j<7;j++){
      const az=(u,r)=>(j+u)*TAU/7+.095*(r-.238)/.058
      const port=(u,k)=>{
        const b=clamp((u-.1875)*1.6)
        const gap=.0123*pow(max(0,sin(PI*b)),.58)
        return .236+.01*b+.011*(.5-u)+gap*k
      }
      for(const k of [-1,1]){
        patch(4,id,16,2,(u,v)=>{
          const r=mix(k<0?.209:.267,port(u,k),v)
          return radial(az(u,r),r,seat(r),.99-.18*v)
        })
        patch(12,id,10,2,(q,v)=>{
          const u=.1875+.625*q,r=port(u,k)
          return radial(az(u,r),r,seat(r)-.031*v,.88-.6*v)
        })
      }
      // Three countersunk retainers support each wheel cover.
      const angle=az(.031,.258)
      if(j===0||j===2||j===5){
        lock(id,radial(angle,.258,seat(.258)),[1,0,0],.0077)
      }
    }
    // Narrow radial witness lines and the offset valve let the viewer
    // track the wheel even when the broad disc is almost edge-on.
    const tick=(a,r,x)=>radial(a,r,x,.93,1.)
    patch(10,id,3,2,(u,v)=>tick(.493+.057*u,mix(.267,.28,v),1.108+.011*v))
    patch(10,id,3,2,(u,v)=>tick(.493+.057*u,mix(.283,.298,v),1.129))
    patch(10,id,3,2,(u,v)=>tick(.493+.057*u,mix(.302,.336,v),(end>0?1.135:1.129)-.005*v))
    patch(10,id,2,2,(u,v)=>tick(.572+.016*u,mix(.305,.324,v),end>0?1.136:1.127))
    const valve=radial(.953,.251,seat(.251))
    rail(10,id,3,u=>[valve[0]+.021*u,valve[1],valve[2]],.006,[0,1,0])
    lock(id,[valve[0]+.022,valve[1],valve[2]],[1,0,0],.0063)
    // A faceted center-lock nut, with a low brushed collar outside it.
    lathe(11,[[1.101,.046,.29],[1.108,.044,.48],[1.113,.038,.28],[1.112,.034,.25]],24)
    lathe(9,[[1.114,.034,.8],[1.126,.033,.97],[1.13,.025,.82]],6)
    lathe(9,[[1.098,.036,.75],[1.116,.034,.94],[1.125,.024,1],[1.129,.001,.67]],24)
  }
  for(sign of [1,-1]){
    hull()
    fascia()
    sidepods()
    canopy()
    tail()
    wheel(1)
    wheel(-1)
  }
  const vertices=new Float32Array(data)
  // The poles of a recessed socket and the ends of folded panels
  // collapse to a single point. Keep only the nonzero area triangles
  // when converting those regular grids into a shared render mesh.
  let keep=0
  for(let j=0;j<tri.length;j+=3){
    const a=tri[j]*stride,b=tri[j+1]*stride,c=tri[j+2]*stride
    const x=vertices[b]-vertices[a],y=vertices[b+1]-vertices[a+1],z=vertices[b+2]-vertices[a+2]
    const u=vertices[c]-vertices[a],v=vertices[c+1]-vertices[a+1],w=vertices[c+2]-vertices[a+2]
    if((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2<1e-18)continue
    tri[keep++]=tri[j]
    tri[keep++]=tri[j+1]
    tri[keep++]=tri[j+2]
  }
  tri.length=keep
  const indices=data.length/stride>65535?new Uint32Array(tri):new Uint16Array(tri)
  mesh={vertices,indices}
  return mesh
}

// Uniform overhead samples of the upper, visible triangles. Interpolate
// each height and normal at the exact hit so rain never lands over a gap.
// Returned entries use plain arrays in car-local coordinates.
export function roofContacts(count=512){
  const {vertices:v,indices:idx}=assemble()
  const grid=32,cells=Array.from({length:grid*grid},()=>[])
  const gx=x=>min(grid-1,max(0,Math.floor((x+1.2)/2.4*grid)))
  const gz=z=>min(grid-1,max(0,Math.floor((z+2.5)/5.2*grid)))
  for(let j=0;j<idx.length;j+=3){
    const a=idx[j]*stride,b=idx[j+1]*stride,c=idx[j+2]*stride
    if(v[a+7]>=14)continue
    const x1=gx(min(v[a],v[b],v[c])),x2=gx(max(v[a],v[b],v[c]))
    const z1=gz(min(v[a+2],v[b+2],v[c+2])),z2=gz(max(v[a+2],v[b+2],v[c+2]))
    for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)cells[x+z*grid].push(j)
  }
  const hits=[]
  for(let n=1;hits.length<count&&n<=count*8;n++){
    const x=2.4*((n*.754877666)%1)-1.2,z=5.2*((n*.569840291)%1)-2.5
    let best=-1,normal
    for(const k of cells[gx(x)+gz(z)*grid]){
      const a=idx[k]*stride,b=idx[k+1]*stride,c=idx[k+2]*stride
      const dx=x-v[a],dz=z-v[a+2],bx=v[b]-v[a],bz=v[b+2]-v[a+2],cx=v[c]-v[a],cz=v[c+2]-v[a+2]
      const det=bx*cz-bz*cx
      if(abs(det)<1e-10)continue
      const u=(dx*cz-dz*cx)/det,w=(dz*bx-dx*bz)/det,t=1-u-w
      if(min(u,w,t)<0)continue
      const blend=i=>v[a+i]*t+v[b+i]*u+v[c+i]*w
      const y=blend(1)
      if(y<=best)continue
      best=y
      normal=unit([blend(3),blend(4),blend(5)])
      if(normal[1]<0)normal=normal.map(a=>-a)
    }
    if(best>.25&&normal[1]>.31)hits.push({position:[x,best,z],normal})
  }
  return hits
}

const carVertex=`
layout(location=0) in vec3 carPoint;
layout(location=1) in vec3 carNormal;
layout(location=2) in vec4 carDetail;
out vec3 autoWorld,autoNormal,autoRaw,autoEdge;
out vec2 autoMask;
flat out int autoFinish,autoPart;
void main(){
 autoFinish=int(carDetail.x);
 autoPart=int(carDetail.y);
 autoMask=carDetail.zw;
 autoRaw=carPoint;
 autoRaw.y+=${rideDrop};
 vec3 p=carPoint,nm=carNormal;
 // The sprung tray moves independently of the skirt's grade followers.
 // Each vertex uses its own height above the flat road. The lower lip
 // follows the whole correction and the telescoping sleeve follows half.
 if(autoPart==10&&autoMask.y<0.){
   float height=carToWorld(vec3(p.x,.008,p.z)).y;
   float stroke=clamp((.008-height)/carBasis()[1].y,-.013,.013);
   p.y-=autoMask.y*stroke;
 }
 if(autoPart>=14){
   int axle=autoPart-14;
   vec3 pivot=vec3(axle%2==0?.982:-.982,${rollingRadius},axle<2?1.64:-1.64);
   p-=pivot;
   mat2 roll=turn(wheelSpin[axle]);
   p.yz=roll*p.yz;
   nm.yz=roll*nm.yz;
   if(axle<2){
     mat2 pivotYaw=turn(wheelSteer[axle]);
     p.zx=pivotYaw*p.zx;
     nm.zx=pivotYaw*nm.zx;
   }
   p+=pivot;
 }
 int i=gl_VertexID%3;
 autoEdge=vec3(i==0,i==1,i==2);
 autoWorld=autoPart>=14?axleToWorld(p):carToWorld(p);
 autoNormal=(autoPart>=14?axleBasis():carBasis())*nm;
 gl_Position=project(autoWorld);
}`

// Separate finishes for the seal, exposed fasteners, composite duct
// walls and deep returns. Occlusion is authored along each section.
const constructionGLSL=`
vec3 hardware(int kind,vec3 p,vec3 N,vec3 V,vec3 R,vec3 env,float ao){
 float incidence=sat(dot(N,V)),edge=pow(1.-incidence,3.);
 float fill=.24+.76*sat(dot(N,normalize(vec3(.18,.83,.43))));
 float spec=pow(sat(dot(R,normalize(vec3(-.21,.87,.61)))),9.);
 float source=stripe(R.y-.32+.11*R.x,.066);
 vec3 c;
 if(kind==10){
   c=vec3(.0022,.0017,.0022)*fill+env*(.002+.013*edge)+vec3(.014)*edge;

   // The exposed seals see red from the adjacent painted returns.
   if(autoPart==4||autoPart==3){
     float ledge=smoothstep(.69,.965,abs(p.x))*smoothstep(1.12,1.73,p.z);
     float throat=smoothstep(.87,1.023,p.y);
     float roll=smoothstep(2.142,2.20,p.z)*(1.-smoothstep(.245,.309,abs(p.x)));
     // A long paint return throws a broad red reflection into the seal.
     float returnSide=ledge*smoothstep(1.732,2.026,p.z)*smoothstep(.391,.467,p.y);
     float light=.044101+.094175*smoothstep(.472,.561,p.y);
     c+=vec3(1.,.005,.009)*(fill*.34+.68)*(.098*ledge+.03007*throat+.106*roll+light*returnSide);
   }
   if(autoPart==1){
     // The rounded weather seal catches a narrow return from the bay.
     float rimKey=smoothstep(.36,.71,dot(V,carBasis()[2]));
     float sky=(1.-smoothstep(.054,.177,abs(p.y-.928)))*(.23+.77*edge);
     c+=vec3(.84916,.89,1.)*sky*(.010322+.022033*rimKey)*(.38+.62*fill);
   }
   if(autoPart==2){
     // Narrow highlight from the adjacent tube on the rounded seal.
     // Keep the rubber darker than either polished surface.
     float q=p.x/.563;
     vec3 coat=normalize(carBasis()*vec3(.69*q/sqrt(max(.06,1.-q*q)),1.,.555*(p.z+.15)));
     vec3 ray=reflect(-V,coat);
     float turn=smoothstep(.62,.766,dot(V,carBasis()[2]))*smoothstep(.446,.54,dot(V,carBasis()[0]));
     c+=vec3(.16)*turn*stripe(tube(p,ray),.004)*smoothstep(.4,.531,ray.y);
     c+=vec3(.063,.065,.067)*outboardRail(p,V)*(.57+.43*edge);
   }
   // Molded rubber sidewall witness marks carry a little more chalk.
   if(autoPart>=14)c+=vec3(.17,.166,.144)*fill*autoMask.y;
 }else if(kind==11){
   float brushing=.82+.36*n(p*480.);
   float shine=.052+.133*fill+.52*spec+.18*edge+.48*source;
   c=brushing*(vec3(.93,.94,.98)*shine+env*(.25+.64*edge));
   if(autoPart>=14){
      float radius=length(vec2(p.y-.38,p.z-(autoPart<16?1.64:-1.64)));
      c*=.061+.26*smoothstep(.045,.098,radius);
   }
 }else if(kind==12){
   vec2 uv=vec2(p.x-p.z,p.y+.36*(p.x+p.z))*191.;
   vec2 band=vec2(uv.x+uv.y,uv.x-uv.y);
   float cut=1.-smoothstep(.2,1.,length(fwidth(band)));
   float twill=.85+.15*cut*sin(6.283*band.x)*sin(3.1416*band.y);
   c=vec3(.009,.0095,.012)*twill*(fill+.72*edge)+env*(.018+.034*edge);
   c+=vec3(.056,.052,.049)*twill*(spec+.34*source);
   if(autoPart==1){
     // Red side light in the lacquer of the woven post. Leave the
     // weave, fastener and black molded seal visible through it.
     float shoulder=smoothstep(.21,.47,abs(p.x));
     float az=dot(V,carBasis()[2]);
     float angle=smoothstep(-.034,.481,-az);
     float height=p.y-.795+.052*p.z-.008*R.y-.103*angle;
     float lip=stripe(height,.005);
     float sill=1.-smoothstep(-.052,.032,height);
     float body=.091+.842*angle+.203*smoothstep(.51,.8,abs(az));
     c+=twill*shoulder*(vec3(.683,.006,.012)*body*sill+vec3(.038,.006,.006)*lip);
     float q=p.x/.563;
     vec3 coat=normalize(carBasis()*vec3(.69*q/sqrt(max(.06,1.-q*q)),1.,.555*(p.z+.15)));
     vec3 ray=reflect(-V,coat);
     float turn=smoothstep(.6,.766,az)*smoothstep(.432,.536,dot(V,carBasis()[0]));
     c+=vec3(3.3)*turn*stripe(tube(p,ray),.0026)*smoothstep(.344,.549,ray.y);
     c+=vec3(.57,.61,.63)*outboardRail(p,V)*twill;
   }
   if(autoPart==6){
     // The lacquer on the upper carbon wall reflects the red shelf
     // below it. The opening narrows towards either end of the duct.
     float wall=smoothstep(.49,.56,p.y);
     float depth=sat((.27-ao)/.13);
     float turn=smoothstep(.19,.75,-R.y);
     float spill=(.162+.371*depth+.348*turn)*(.78+.22*abs(dot(V,carBasis()[0])));
     float line=stripe(depth-.851-.168*R.y-.18*p.z,.118)*turn;
     c+=wall*twill*(vec3(.98,.004,.011)*spill+vec3(.87,.074,.079)*line);
   }
   if(autoPart==4){
     float vane=(1.-smoothstep(.57,.74,abs(p.x)))*smoothstep(.23,.69,ao);
     float reflected=smoothstep(.936,1.01,abs(p.x))*smoothstep(.385,.502,p.y);
     c+=vec3(.17614,.0012,.003)*reflected*smoothstep(1.859,2.082,p.z);
     c+=vec3(.12,.017,.017)*vane*(.32+.53*edge+fill*.45);
     c+=vec3(.029,.0005,.001)*(1.-smoothstep(.56,.69,abs(p.x)));
   }
 }else{
   c=vec3(.0012,.0011,.0013)*(fill+.36*edge);
 }
 return c*ao;
}
`
const carFragment=`
in vec3 autoWorld,autoNormal,autoRaw,autoEdge;
in vec2 autoMask;
flat in int autoFinish,autoPart;
out vec4 pixel;

float stripe(float d,float width){
 float w=max(width,.59*fwidth(d));
 return min(1.,width/w)*exp(-sq(d/w));
}
// Normal form of the bent lower tube seen through a curved
// quarterlight. The adjacent varnished post reflects its far end.
float tube(vec3 p,vec3 R){
  float along=p.z-.64;
  return p.y-.864907+along*(.415125-.157925*along)+.023034*R.x+(.65369*along-0.08321)*R.z;
}
float outboardRail(vec3 p,vec3 V);
${constructionGLSL}
vec2 overhead(vec3 r){return autoWorld.xz+r.xz*((5.6-autoWorld.y)/max(.075,r.y));}
// Use a continuous, convex normal across the laminated windscreen and the
// crown. Finite fixtures share the paint's world-space ceiling datum.
// The pit gantry has a long outer rail, a diagonal return and a rounded
// end frame. Reflect these surfaces with the same normal field on either
// side of the seal. The glass and paint have different roughness.
float gantry(vec3 p,vec3 V,bool glass){
 float q=p.x/.563;
 float slant=.555*(p.z+.15);
 vec3 enamel=normalize(carBasis()*vec3(.69*q/(sqrt(max(.06,1.-q*q))),1.,slant));
 vec3 R=reflect(-V,enamel);
 vec2 H=overhead(R);
 vec3 eyeDir=normalize(camera()-car);
 float rake=dot(eyeDir,carBasis()[0]);
 float edge=smoothstep(.071,.397,rake);
 float overheadLight=smoothstep(.124,.156,eyeDir.y)*smoothstep(.771,.902,eyeDir.x);
 float outer=H.x+3.771;
 if(glass){
   // A finite bowed rail. Its near limb runs diagonally across the
   // forward glazing, then curves away above the apron.

   // Sag of the outside brace in angular coordinates. Its normal
   // and pitch vary continuously along the two axes of the gantry.
   float u=clamp(autoWorld.x,-1.52,1.17);
   float v=clamp(autoWorld.z-1.,-1.6,4.92);
   float bend=R.z+.411;
   float brace=R.x+.54109+bend*(.70419-.01468*bend);
   brace+=u*(.03311-.08155*bend-.11418*v-.01625*u);
   brace+=v*(-.02279+.03343*bend-.01757*v);
   // As the rail bends out over the straight, the shoulder of the
   // glass reflects the lower face and then the return of the tube.
   float along=p.z-.77;
   float reach=p.y-1.05234+along*(-.001665+along*(.430105+.237263*along));
   reach-=R.x*(.290974+.145952*along)-R.z*(.045772-.237929*along);
   reach-=.004485*autoWorld.z;
   float limb=smoothstep(.423,.501,rake);
   outer=mix(7.9*brace,-16.89*reach,limb);
 }
 float diagonal=H.x+2.59769-.28891*H.y-.0717*sq(H.y+1.)*(1.-smoothstep(1.3,2.1,abs(H.y+1.)));
 float forward=smoothstep(.625,.902,dot(eyeDir,carBasis()[2]));
 if(glass){
   diagonal+=.191895-.001033*clamp(H.y+1.,-2.,2.);
 }else{
   outer-=1.04*smoothstep(1.35,1.652,p.z);
   // The flange starts tangent to the windshield, then rolls
   // into the shallow concavity at the front of the clamshell.
   diagonal+=.182-.249*smoothstep(1.285,1.683,p.z);
 }
 float d=mix(H.x+3.46-.049*H.y,mix(diagonal,outer,edge),glass?smoothstep(.20,.45,forward):forward);
 // A bowed end panel with a rolled return at the ceiling.
 float vertical=clamp(H.y-5.,-4.,4.);
 float bow=vertical*(.17041+vertical*(.03311-.00473*vertical));
 vec2 corner=abs(vec2(H.x+bow,H.y)-vec2(1.99467,4.80934))-vec2(1.5658,1.62298);
 float frame=length(max(vec2(0.),corner))-1.23104;
 float w=glass?mix(.048048,.045079,edge):.060;
 float rail=stripe(d,w)+.026*stripe(d,w*2.49);
 float beam=mix(rail,stripe(frame,.037413)+.016094*stripe(frame,.121),overheadLight*forward);
 float end=smoothstep(-8.61,-3.71,H.y)*(1.-smoothstep(8.26,9.61,H.y));
 if(glass){
   float rakeMask=smoothstep(.422,.503,rake)*(1.-overheadLight);
   end=mix(end,smoothstep(.14,.39,R.y)*(1.-smoothstep(-.266,-.12,R.x)),rakeMask);
   float falloff=.833477*(1.-smoothstep(.46,.889,p.z))+.678956*(1.-smoothstep(.54,.647,rake));
   beam*=mix(1.,max(.081,1.-falloff),rakeMask);
   // A short clamp interrupts the diagonal. The turned-down flange
   // hides the far portion of the brace where it meets the ceiling.
   vec2 clampDelta=H-vec2(-3.87,-1.308);
   float joint=abs(clampDelta.y+.195*clampDelta.x);
   float clampShadow=(1.-smoothstep(.098,.168,joint))*(1.-smoothstep(.45,.65,abs(clampDelta.x)));
   float braceFace=edge*forward*(1.-rakeMask)*(1.-overheadLight);
   float flange=smoothstep(-5.67,-2.85,H.y);
   beam*=mix(1.,flange*(1.-.998*clampShadow),braceFace);
 }
 return beam*end*smoothstep(.09,.23,R.y)*mix(.26,1.,forward);
}
// The outboard face of the long diffuser lies beyond the baffle. It
// reflects across a compound-curved quarterlight. Use continuous optical
// slopes in the glass frame, so the reflection crosses the mesh rings
// smoothly and remains interrupted by the actual post and its gaskets.
float outboardRail(vec3 p,vec3 V){
 float h=.905-p.y;
 float z=p.z-.44;
 float u=p.x+.36;
 float roll=.74070+1.07270*h+.23538*p.x+z*(-.26363+.34485*u+z*(-.27676+.02744*z));
 float rake=.14782+.36462*h+.02324*p.x+z*(.06799-1.08507*u-z*(.001371+.28353*z));
 vec3 normal=normalize(carBasis()*vec3(-roll,1.,rake));
 vec3 ray=reflect(-V,normal);
 vec2 hit=overhead(ray);
 float d=dot(hit,vec2(.988943,.148299))+4.42858;
 float ends=smoothstep(-4.16,-3.21,hit.y)*(1.-smoothstep(.54,1.07,hit.y));
 // The outer lip restricts the beam to a low, oblique incidence.
 float spread=smoothstep(.088,.15,-ray.x)*(1.-smoothstep(.265,.296,-ray.x));
 float flank=smoothstep(.035,.186,-p.x)*smoothstep(.59,.769,-dot(V,carBasis()[0]));
 float aperture=smoothstep(.23,.45,ray.y)*(1.-smoothstep(-.004,.062,V.y));
 float reveal=1.-smoothstep(.302,.447,dot(V,carBasis()[2]));
 return 3.13*stripe(d,.038)*ends*spread*flank*aperture*reveal;
}
// The shorter inward return sits behind the long rail. Through
// the upright edge of the quarterlight the optical roll tightens
// towards the crown and changes to the windscreen rake.
float innerRail(vec3 p,vec3 V,float face,float turn,vec2 ceiling){
 float x=p.x+.27;
 float h=p.y-.9;
 float z=p.z-.63;
 float roll=-.5044+x*(.68551-.86037*x)+1.37976*h+z*(.52968+.92305*z+.5486*x+1.11604*h);
 float rake=.53331-.16501*x-.75186*h-z*(.34307+.22007*z+.36518*x);
 vec3 normal=normalize(carBasis()*vec3(roll,1.,rake));
 vec3 ray=reflect(-V,normal);
 vec2 hit=overhead(ray);
 float d=dot(hit,vec2(.963235,-.26866))+3.50377;
 // Small optical sag across the laminated section.
 d+=.035+p.z*(-.142+.109*p.z);
 float ends=smoothstep(-4.45,-3.48,hit.y)*(1.-smoothstep(.65,1.29,hit.y));
 float opening=smoothstep(.43,.70,ray.y)*smoothstep(-.65,-.435,ray.z);
 float lip=smoothstep(.208,.367,-roll)*smoothstep(.008,.11,-p.x);
 // Interpolate the two signed distances around the rounded elbow.
 // The highlight moves continuously instead of producing ghost rails.
 float delta=ceiling.y+1.;
 float longBar=ceiling.x+2.789585-.28891*ceiling.y-.001033*clamp(delta,-2.,2.);
 longBar-=.0717*sq(delta)*(1.-smoothstep(1.3,2.1,abs(delta)));
 float width=.012+.021*smoothstep(.176,.431,-ray.x);
 float bend=mix(longBar/.048048,d/width,turn);
 float visible=opening*ends*lip*smoothstep(.519,.622,face);
 float gain=mix(3.14,5.42,smoothstep(.16,.34,-ray.x));
 return gain*stripe(bend,1.)*mix(1.,visible,turn);
}
vec3 canopyLight(vec3 p,vec3 V){
 float q=p.x/.563;
 float slant=.555*(p.z+.15);
 vec3 enamel=normalize(carBasis()*vec3(.69*q/(sqrt(max(.06,1.-q*q))),1.,slant));
 vec3 R=reflect(-V,enamel);
 float edge=pow(1.-sat(dot(enamel,V)),6.);
 float crown=smoothstep(.32,.72,abs(q));
 float secondary=stripe(R.x+.738+.131*R.z,.0029);

 // The long side fixture bends back around the shoulder of the glass.
 float railTurn=smoothstep(.73,1.16,p.z);
 float sideRail=abs(q)-.74134+.15134*(R.z+.28)-.07199*(R.x-.18)-.29789*sq(p.z-.94)-.05765*(p.z-.94);
 sideRail+=railTurn*(.01777+.46872*(p.z-1.13));
 sideRail+=(1.-railTurn)*(.01272+.0565*(p.z-.78)+.03663*sq(p.z-.78));
 float angle=smoothstep(.421,.498,dot(normalize(camera()-car),carBasis()[0]));
 float curved=tube(p,R);
 float arc=stripe(mix(sideRail,-curved,angle),mix(mix(.00458,.01365,railTurn),.003569,angle));
 // The fender shades the near end of the lower diffuser. Near the
 // windscreen only its outer lip is visible over the painted shoulder.
 vec2 hit=overhead(R);
 float lip=smoothstep(-.022,-.009,R.x-.157*hit.x)*smoothstep(-1.66,-.91,hit.y);
 lip*=1.-smoothstep(-.12,.36,hit.y);
 arc*=mix(1.,.004+.996*lip,(1.-angle)*smoothstep(.14,.34,p.x));
 float shimmer=.76+.48*n(p*56.)+.29*n(p*35.);
 float side=smoothstep(.67,.855,abs(dot(V,carBasis()[0])));
 float face=dot(V,carBasis()[2]);
 float rimKey=smoothstep(.48,.76,face)*(1.-smoothstep(.79,.99,face));
 float skyMask=1.-.928184*smoothstep(.61,.90,side)*rimKey;
 float strip=gantry(p,V,true)*(5.1-4.48*crown)*(1.-.92*side)*skyMask+.091*secondary;
 vec2 H=overhead(R);
 // The end of the long rail bends around the light box. The nearer
 // transverse strip follows the return on the other side of the glass.
 vec2 bend=max(vec2(.92747-H.x,5.85993-H.y),vec2(0.));
 float wall=length(bend)-1.18535;
 // The long side is bowed outward at its far end. The short return
 // is raked back as it crosses the transverse member.
 wall-=.463531*smoothstep(6.526607,8.412489,H.y);
 wall-=.383611*smoothstep(1.75,2.7,H.x)*(1.-smoothstep(1.168,1.658,p.z));
 float end=H.x+1.166149+H.y*(-.120143-H.y*(.060805+.013009*H.y));
 end-=1.707267*sq(min(0.,p.z-.18));
 float bridge=R.x+.617+.401*(R.z+.749);
 // Account for the rake of the glass as the same curved rail
 // sweeps from the upright windscreen onto the quarterlight.
 float azimuth=R.z+.5;
 float rake=p.z-.75;
 float sweep=R.x+.65287-azimuth*(.24937+.40503*azimuth)+rake*(.55349-.0518*rake);
 float key=stripe(wall,.105994)*smoothstep(-1.34,-.35,H.x)*(1.-smoothstep(2.33,3.51,H.x))
     *(1.-smoothstep(9.376899,10.747423,H.y));

 // Opposing returns face into the bay. The rolled shoulders of the
 // canopy see a different side of the housing as the car turns.
 float nearFace=smoothstep(.023,.226,p.x);
 float remote=H.x+5.806954+.221601*H.y-.113273*sq(H.y);
 remote-=.745778*sq(min(0.,H.y+1.81));
 float farFace=1.-nearFace;
 key+=stripe(end,.10376)*smoothstep(-4.35,-2.83,H.y)*(1.-smoothstep(2.63,3.7,H.y))*nearFace;
 key+=stripe(remote,.076914)*smoothstep(-3.53,-2.67,H.y)*(1.-smoothstep(.393,1.074,H.y))*farFace*smoothstep(.759,.859,p.y);

 float wing=smoothstep(.106,.236,R.y)*(1.-smoothstep(.76,.84,R.y));
 float sideGlass=smoothstep(.75,.935,dot(V,carBasis()[0]))*smoothstep(-.24,.025,face);
 float narrow=.0024+.0036*(1.-smoothstep(.12,.446,R.y))+.0012*smoothstep(.63,.76,R.y);
 float returnBeam=stripe(bridge,.0056)*(.21+.79*nearFace)*smoothstep(.17,.26,R.y)*(1.-smoothstep(.35,.49,R.y));
 float sweepBeam=stripe(sweep,narrow)*wing*smoothstep(.45,.594,p.z);
 key+=mix(returnBeam,.64*sweepBeam,sideGlass);
 // A vertical baffle shades the ceiling return from below.
 float cutoff=smoothstep(-.016,.055,V.y);
 key*=mix(cutoff,1.,smoothstep(.03,.28,p.x));
 strip+=4.241307*key*side*side*(1.-.885959*rimKey);

 float trace=stripe(R.x+.81394-.60825*R.z,.00929)*smoothstep(-.032,.049,R.z)*(1.-smoothstep(.258,.344,R.z));
 strip+=1.4785*trace*(1.-side);
 // The luminous return also crosses the top of the glazed roof.
 float crownBar=H.y+9.3803-1.42487*(H.x+3.48);
 float endStrip=4.76866*stripe(crownBar,.3485)*exp(-sq((H.x+3.58193)/.36138));
 // The lower face of the return shades the ceiling fixture when
 // viewed from beneath the rim of the laminated side glass.
 float turn=-dot(normalize(camera()-car),carBasis()[0]);
 float under=smoothstep(.239,.335,turn)*(1.-smoothstep(-.009,.052,V.y));
 float upright=innerRail(p,V,face,smoothstep(.289,.429,turn),H);
 float core=mix((strip+endStrip)*smoothstep(.045,.22,R.y),upright,under);

 // The coated lower edge sees the red side panel. Up at the crown
 // the grazing lobe picks up the cold sky between the rails.
 float fringe=1.-smoothstep(.004,.125,abs(dot(normalize(autoNormal),V)));
 float shoulder=smoothstep(.293,.441,abs(p.x));
 float railHeight=p.y-.793+.055*p.z-.008*R.y;
 float jamb=1.-smoothstep(.06,.34,p.z);
 float glassBase=smoothstep(.675,.91,p.y);
 float sill=1.-smoothstep(.004,.063,railHeight);
 float light=smoothstep(-.27,.18,-face);
 vec3 trim=vec3(.094,.0008,.0011)*shoulder*side*(.086*jamb+.59*sill)*(.074+.926*light);
 trim+=vec3(.148,.017,.019)*stripe(railHeight,.005)*shoulder*side*(.17+.83*light);
 trim+=vec3(.052,.059,.067)*fringe*glassBase;
 // At shallow incidence the rolled lip catches the lit fascia.
 // The red from the fairing falls off towards the clear roof.
 float grazing=1.-smoothstep(.032,.126,abs(dot(normalize(autoNormal),V)));
 float corner=smoothstep(.17,.426,abs(p.x));
 float returnSide=smoothstep(.58,.93,face)*(.36+.64*corner);
 returnSide*=1.-.82*smoothstep(-.02,.106,V.y);
 // The red fascia skims the crown at grazing incidence. Use the
 // outer optical envelope so the shallow depression in the glass
 // cannot split the silhouette into two parallel highlights.
 vec3 crownNormal=normalize(carBasis()*vec3(1.17*p.x,1.,.187*(p.z+.21)));
 float tangent=abs(dot(crownNormal,V));
 float skyRim=1.-smoothstep(.034,.122,tangent);
 float redBay=smoothstep(-.19,.41,face)*smoothstep(.06,.38,turn);
 redBay*=smoothstep(.83,.965,p.y)*(1.-smoothstep(.006,.068,V.y));
 trim+=vec3(.119,.051,.053)*skyRim*redBay;
 float crescent=returnSide*grazing*shimmer;
 trim+=crescent*mix(vec3(.157,.124,.131),vec3(.312,.052,.065),corner);
 float ceiling=smoothstep(.12,.2,dot(V,vec3(.14,.86,0.)))*smoothstep(.55,.86,dot(V,carBasis()[2]));
 trim+=vec3(.002616,.003048,.003475)*ceiling*smoothstep(.41,.76,R.y);

 return trim+vec3(.91386,.94127,.96664)*(shimmer*(core+outboardRail(p,V))+.041*edge+
       mix(1.96157,2.83844,railTurn)*arc*(1.-under)*(1.-.992*side)*smoothstep(.16,.67,abs(q))*smoothstep(.48046,.871,p.y)*smoothstep(.33,.615,R.y)*smoothstep(-.105,.04,R.x)*(1.-smoothstep(1.15,1.3,p.z)));
}
// The droplets use local coordinates. Wind and gravity move the streaks
// while the specular response follows the light and the viewing ray.
// A bead slides down a curved lane on the canopy. Its wake narrows as
// the glass drains. The local coordinates stay attached during an orbit.
vec3 canopyRun(vec2 flow){
 float lane=flow.x*36.;
 float id=floor(lane);
 float s=hash(id*11.+49.);
 float t=time*(.124+.37*amount)*(.42+.88*s)+hash(id+23.)*4.;
 float y=fract(flow.y*3.7+t);
 float x=fract(lane)-.5+.28*(hash(id*13.+5.)-.5);
 x+=.094*sin(flow.y*43.+s*16.)+.11*sin(flow.y*17.-s*19.);
 float d=(y-.13)*7.4;
 float edge=exp(-sq(x*6.1)-sq(d*3.9));
 float trail=exp(-sq(x*16.))*smoothstep(.12,.16,y)*(1.-smoothstep(.18,.76,y));
 float gain=amount*smoothstep(.14,.52,s);
 return vec3(x,d,1.)*((edge+.52*trail)*gain);
}
vec3 rainCoat(vec3 p,vec3 N,bool glass,out float water){
 vec2 flow=glass?vec2(p.x,p.y-.14*p.z):vec2(p.x+.42*p.z,p.y-.73*p.z);
 float run=time*(.027+.16*amount);
 vec2 cell=flow*vec2(119.,93.);
 cell+=1.28*vec2(n(p*11.),n(p*16.+.5));
 vec2 seed=floor(cell);
 vec2 q=fract(cell)-.5;
 float grain=n(vec3(seed+.5,11.5));
 q+=.68*(vec2(grain,n(vec3(seed+.5,22.5)))-.5);
 float bead=exp(-dot(q,q)*14.)*smoothstep(.49,.9,grain)*(.21+1.35*n(p*19.));

 // A pinned bead grows while the surrounding film drains. Release it
 // downhill, then leave a short wake. Integrate both footprint axes so
 // subpixel beads lose contrast smoothly at the distant end of a shot.
 vec2 patchUV=flow*vec2(44.,36.);
 vec2 extent=min(vec2(1.5),abs(dFdx(patchUV))+abs(dFdy(patchUV)));
 vec2 lane=floor(patchUV);
 vec2 dt=fract(patchUV)-.5;
 float phase=hash(dot(lane,vec2(11.791,109.435)));
 float size=hash(dot(lane,vec2(97.703,17.353)));
 float age=fract(time*(.128+.174*size)*(.35+amount)+phase);
 float roll=smoothstep(.411,.963,age);
 dt+=vec2(.35*(phase-.5),.428*roll-.207);
 float radius=.058+.066*size+.019*roll;
 vec2 variance=sq(radius)+.121*extent*extent;
 float area=radius*radius*inversesqrt(variance.x*variance.y);
 float shape=exp(-dot(dt/variance,dt));
 float cycle=smoothstep(.012,.219,age)*(1.-smoothstep(.731,.976,age));
 float cap=cycle*area*shape*(.71+.54*size);
 vec2 streak=dt-vec2(0.,.127*roll);
 float wake=cap+.24*cycle*area*roll*exp(-dot(streak/variance,streak*vec2(1.73,.51)));
 float line=sin(flow.x*223.+1.7*n(vec3(flow*vec2(31.,7.),run)));
 float trail=exp(-sq(line*8.))*n(vec3(flow.x*112.,flow.y*10.+run*9.,4.));
 float seal=glass?1.-smoothstep(.017,.082,abs(p.y-.708)):.0;
 water=amount*(bead+.38*trail*(glass?1.:.28)+.085*seal);

 vec3 perturb=carBasis()*vec3(q.x,q.y,-q.y*.57);
 vec3 slope=carBasis()*vec3(dt.x,dt.y,-dt.y*.73);
 float flowMask=amount*(glass?.59:1.)*.91;
 N+=slope*cap*flowMask*1.07;
 water+=wake*flowMask*1.07;

 if(glass&&directed==0){
   vec3 drop=canopyRun(flow);
   water+=drop.z;
   N+=carBasis()*vec3(drop.x,drop.y,-drop.y*.14)*.75;
 }
 return normalize(N+perturb*water*.064);
}
// Integrate a reflected strip over the clearcoat footprint. Increase the
// support of an unresolved light while conserving its integrated energy.
float lightRibbon(float d,float radius,float spread){
 float w=max(radius+spread,.55*fwidth(d));
 return radius/w*exp(-sq(d/w));
}
float flag(float v,float center,float width,float softness){
 return 1.-smoothstep(width,width+softness,abs(v-center));
}
// A roof diffuser with a narrow white lip and two side panels. The broad
// response of the metallic layer sees the same shapes as the clearcoat.
vec3 softbox(vec3 q,float width){
 float high=smoothstep(.12,.76,q.y);
 float dist=q.z+.657-.138*q.x;
 float key=flag(q.x,-.32,.17,.077+width)*high;
 float white=.267*flag(dist,0.,.032,.025+width)+2.5*lightRibbon(dist,.005,width);
 float shoulder=abs(q.x+.18*q.z)-.592;
 float side=flag(q.z,.05,.46,.16)*smoothstep(.42,.73,q.y);
 float rim=lightRibbon(shoulder,.004,width)*.92+.028*flag(shoulder,0.,.022,.02+width);
 float end=lightRibbon(q.y-.27-.18*q.z,.006,width)*smoothstep(.45,.89,abs(q.x));
 float returnSide=smoothstep(.53,.74,q.z)*smoothstep(-.14,.003,q.y);
 float door=lightRibbon(q.y+.09*q.x-.25,.007,width)*returnSide;
 float whiteBounce=white*key+rim*side+.48*end+.46*door;
 vec3 red=vec3(.95,.019,.027)*(.42*lightRibbon(q.y+.27*q.z-.23,.086,width)+
             .34*lightRibbon(q.z+.32,.09,width));
 return vec3(.99,.992,1.)*whiteBounce+red;
}
vec3 automotive(vec3 p,vec3 N,vec3 V,float ao,float water){
 // A seeded object-space normal field breaks the mirror very slightly,
 // independent of the larger beads and runoff already present in N.
 vec3 dx=dFdx(p),dy=dFdy(p);
 float pixelSpan=sqrt(length(cross(dx,dy)));
 float major=max(length(dx),length(dy));
 float detail=1.-smoothstep(.0038,.018,pixelSpan);
 vec3 local=carBasis()*vec3(n(p*103.+.67)-.5,n(p*127.+8.)-.5,n(p*99.-4.)-.5);

 vec3 meshN=normalize(autoNormal);
 vec3 ripple=N-meshN*sign(dot(meshN,N));
 vec3 finish=normalize(N+local*(.004+.023*detail));
 vec3 q=reflect(-V,finish);
 float dotV=sat(dot(finish,V));
 float wet=sat(water*3.);
 float fresnel=.043+.53*pow(1.-dotV,5.);
 float gloss=mix(.0025,.0011,wet)+.002*n(p*53.);
 vec3 reflection=softbox(q,gloss)+.4*panels(autoWorld,q);
 // Pigment remains in the shadows. Oriented metallic flakes scatter
 // more broadly and transmit red through two passes of tinted binder.
 vec3 flakeN=normalize(N+local*(.071+.092*detail));
 vec3 flakeR=reflect(-V,flakeN);
 float grain=mix(.5,n(p*212.+2.),detail);
 float energyMask=smoothstep(.145,.56,p.y)*(.18+.82*sat(N.y));
 float fleck=mix(.5,n(p*288.-1.2),1.-smoothstep(.004,.012,pixelSpan));
 vec3 flake=softbox(flakeR,.155)+panels(autoWorld,flakeR);
 float illumination=sat(dot(N,normalize(vec3(.33,.84,.47))));
 float top=sat(N.y);
 float shaping=.18+.82*smoothstep(-.31,.82,top);
 float floorOcclusion=smoothstep(.053,.45,p.y);
 float pigment=.005+.033*illumination+.013*top;
 vec3 base=vec3(1.,.002,.005)*pigment*shaping;
 float face=pow(sat(dot(flakeR,normalize(vec3(-.48,.59,-.68)))),6.);
 vec3 metallic=vec3(.413,.0023,.0056)*(.009+.214*face+.231*flake)*(.754+.505*grain);
 vec3 undercoat=(base+metallic)*(.49+.51*floorOcclusion)*(1.-fresnel);
 float spark=smoothstep(.682,.938,fleck)*detail*energyMask;
 spark*=1.-.57*smoothstep(.008,.024,major);
 undercoat+=vec3(.454,.127,.142)*spark*(.059+.54*face+.75*flake.r);
 // Reflected red strip along the garage wall. The top and bottom
 // of the door go dark on either side of the broad, warm reflection.
 float y=q.y+.14*q.x;
 vec3 red=vec3(.79,.014,.018);
 float wall=lightRibbon(y-.52,.029,.021)+.29*lightRibbon(y-.58,.106,.038);
 float angle=smoothstep(.12,.72,abs(q.x));
 float hood=smoothstep(.34,.81,N.y);
 float stripeVis=.28+.72*hood;
 vec3 reflector=reflection*stripeVis+red*wall*angle;
 vec3 belt=vec3(.154,.001,.004)*smoothstep(.38,.87,abs(N.x))*
     (exp(-sq((q.y-.28)*4.4))+.43*exp(-sq((q.y-.02)*10.)));
 vec3 collar=vec3(.045,.001,.002)*pow(1.-dotV,2.);
 // The pit lights pick up the metallic layer strongly in profile.
 float x=abs(p.x),z=abs(p.z);
 float raised=smoothstep(.23,.64,N.y);
 float fender=smoothstep(.49,.76,x)*smoothstep(.87,1.45,z);
 vec3 view=V*carBasis();
 float oblique=sq(view.x);
 float sideKey=pow(sat(dot(q,normalize(vec3(-.82,.62,-.36)))),6.);
 float grazing=1.-pow(dotV,.62);
 float sparkle=.23+1.68*grain;
 vec3 color=undercoat+reflector*fresnel*mix(.46,.29,fender)+belt*.51+collar;
 // The cavity is a darker reflector than the top of the fenders.
 float tuck=smoothstep(.42,.59,p.y)*(1.-smoothstep(.63,.78,p.y))*smoothstep(.68,.83,x);
 color*=1.-.215*tuck;
 color+=vec3(.013,.0003,.0012)*(.19+.81*raised);
 color+=vec3(.077,.0004,.002)*(.13+.87*raised)*max(oblique,sideKey);
 color+=vec3(.142,.004,.008)*spark*(.11+.78*raised);
 color+=vec3(.036,.006,.012)*smoothstep(.44,.93,x)*raised*grazing;
 // Use a longitudinally faired panel normal on the arches so that
 // changes of curvature between wheel-well sections don't kink the
 // reflection. The inner and outer faces reflect the same long tube.
 float camber=p.y-.548;
 float arch=x-.92803-.39576*camber-.020507*sq(camber);
 float outside=smoothstep(-.59,.18,p.x);
 arch+=.006256*(1.-outside);
 // Correct the crown radius and turn the press line under the lamp.
 float riseOver=max(camber-.044,0.);
 float dropUnder=max(-camber-.011,0.);
 arch+=mix(-.002619,-3.404281,outside)*sq(riseOver);
 arch+=mix(1.129933,-3.561699,outside)*sq(dropUnder);
 vec3 rollN=normalize(carBasis()*vec3(3.73594*arch*sign(p.x),1.,(.48965-.92947*camber)*sign(p.z))+.008*local+.412*ripple);
 vec3 rollR=reflect(-V,rollN);
 float coverage=smoothstep(.62,.75,x)*smoothstep(.32,.49,p.y)*flag(z,1.73,.51,.16)*mix(.074,1.,smoothstep(-1.41,.22,p.z));
 float rocker=smoothstep(.66,.931,x)*flag(p.y,.14,.013,.051);
 color+=vec3(.346,.027,.039)*rocker*lightRibbon(p.y-.143-.018*q.y,.009,.006);

 float dist=rollR.x+.45864*rollR.z+.5419;
 float crownMask=smoothstep(.561,.728,p.y);
 float legMask=1.-smoothstep(.437,.537,p.y);
 float glossWidth=.007044*(1.-.337079*crownMask-.481*legMask);
 float bounce=lightRibbon(dist,glossWidth,.002);
 bounce*=1.-.115585*crownMask;
 float halo=lightRibbon(dist,.11,.036);
 float weight=coverage*smoothstep(.05,.63,rollR.y);
 float rake=dot(normalize(camera()-car),carBasis()[0]);
 float obliquity=smoothstep(.13,.39,abs(rake));
 float flankKey=weight*obliquity;
 color+=flankKey*(vec3(3.31,1.81,1.93)*bounce*sparkle+vec3(.27046,.003,.006)*halo);
 float arc=1.-obliquity;

 // Two canted rails cross the wheel crowns. Their inner ends
 // sweep down the concave shoulders into the sloping bonnet.
 float opposite=smoothstep(-.23,.22,p.x);
 float pitLight=smoothstep(.056,.131,V.y);
 float heel=x-mix(.87499,.94599,opposite)-.34768*rake*sign(p.x);
 float curve=smoothstep(.47,.81,rollR.y);
 float archTop=p.y-mix(.68839,.67983,opposite)+1.19808*sq(heel)+.17867*rake*sign(p.x)-.020272*(rollR.z+.68);
 archTop+=mix(1.86165,1.24103,opposite)*sq(min(0.,heel));
 // A second rail runs along the return. It is visible on the
 // opposite flank in the light from the service bay.
 float bowSide=p.y-.592;
 float tallRail=x+.22*(p.z-2.138)-.964-3.*sq(max(0.,bowSide))-1.95*sq(min(0.,bowSide))+.066*rake*sign(p.x);
 float shortRail=x+.211*(p.z-2.157)-.986-.985*sq(p.y-.57)+.063*rake*sign(p.x);
 float returnRail=mix(tallRail,shortRail,pitLight);
 float sideLight=mix(opposite,1.-opposite,pitLight);
 // Round the join where the rail folds down onto the vertical panel.
 float bend=archTop-returnRail;
 float corner=max(archTop,returnRail)+.017*sq(sat(1.-abs(bend)/.068));
 float glossKey=lightRibbon(mix(archTop,corner,sideLight),.0046,.0014);
 float topEdge=glossKey*(.48+.52*curve)*mix(.838,.861,opposite)*smoothstep(1.631,1.821,p.z);
 float tall=smoothstep(-.054,.054,-bend);
 topEdge*=1.-tall*sideLight;
 float leg=lightRibbon(corner,.0048,.002)*(.16+.84*sideLight)*tall*flag(p.z,2.105,.23,.16);
 float fade=flag(p.y,.541,.099,.085)*(.72+.28*smoothstep(.12,.67,rollR.y));
 float endFace=sideLight*(1.-pitLight);
 topEdge*=1.-.766*endFace;
 leg*=1.-.298*endFace;
 float cornerFall=mix(1.,flag(x,.986,.125,.115),endFace);
 topEdge*=cornerFall;
 color+=arc*coverage*(vec3(1.69,.986,1.018)*(topEdge+.77*leg*fade)*sparkle+
                      vec3(.109,.003,.006)*lightRibbon(archTop,.056,.02));
 // The inboard edge above the lamp curls back into the vent.
 float sweepLine=p.y-.44086-.15005*(x-.625)+.19753*sq(x-.619)+.005142*rollR.x;
 sweepLine-=mix(.00525,.018118,opposite)*arc*(1.-pitLight);
 float creaseRail=p.y-.53109-.2072*(x-.578)-.47202*sq(x-.578)+.002856*(rollR.x+.479);
 float innerKey=flag(p.z,1.743,.205,.143)*flag(x,.604,.039,.124)*smoothstep(.22,.68,N.y);
 color+=vec3(.67,.286,.31)*lightRibbon(creaseRail,.004,.0018)*innerKey*arc*(1.-pitLight)*sparkle;
 float sweepMask=smoothstep(.367,.526,x)*(1.-smoothstep(.681,.82,x))*flag(p.z,2.167,.113,.328);
 color+=vec3(.71,.218,.241)*lightRibbon(sweepLine,.0034,.0019)*sweepMask*(.27+.18*arc+.43*pitLight)*sparkle;
 color+=vec3(.26,.012,.014)*smoothstep(.68,.91,x)*lightRibbon(q.y-.43-.16*q.x,.025,.015)*grazing;
 // A thin diffuser ray grazes the upper rim of the clamshell.
 float crest=p.y-.526593+.229713*(x-.637)+3.050803*sq(x-.637)-.008481*(rollR.x-.4);
 float catchLip=flag(x,.658,.072,.132)*flag(p.z,1.931,.16,.238);
 catchLip*=smoothstep(.551,.675,x);
 float edgeLight=lightRibbon(crest,.005239,.002)*catchLip*obliquity;
 color+=vec3(1.46,.938,1.)*.443205*edgeLight*sparkle*smoothstep(.03,.47,-view.x*sign(p.x));
 float bonnet=smoothstep(1.21,1.52,p.z)*(1.-smoothstep(2.2,2.28,p.z));

 // Rolled upper flange of the service cover. Fit its local radius
 // separately from the much larger crown of the clamshell. Reflection
 // uses the view ray and a world-space overhead softbox with two lips.
 float run=p.z-1.926;
 float fold=x-.31+.31096*run+.006899*sq(run);
 // The top coat drains slowly towards the nose. A thin layer moving
 // over the press line carries a small, coherent slope in the meniscus.
 vec2 drainage=vec2(p.x+.08*p.z,p.z-time*.029);
 float filmWave=amount*(n(vec3(drainage*vec2(29.,16.),p.y*7.))-.5);
 float edgeWave=amount*(n(vec3(drainage*vec2(8.,3.),p.y*5.))-.5);
 vec3 tilt=vec3((.224-.815*fold)*sign(p.x)+.000194*filmWave,1.,.34+.002687*edgeWave);
 vec3 bevelN=normalize(carBasis()*tilt+.00127*local+.056595*ripple);
 vec3 bevel=reflect(-V,bevelN);
 float d=-2.6*(bevel.x+1.23*bevel.z+1.110405-.13184*run);
 float catchment=flag(fold,0.,.143,.036)*bonnet*smoothstep(.26,.64,bevel.y)*smoothstep(.07,.42,N.y)*smoothstep(.18,.55,-bevel.z);
 // A transverse support separates two luminous panes. Intersect the
 // reflected ray with the overhead diffuser to locate their join.
 vec2 box=overhead(bevel);
 float rail=box.y-.55675*(box.x+2.24)+2.593189;
 float joint=lightRibbon(rail,.066635,.006);
 float trim=1.-.954439*joint;
 float nearRim=smoothstep(-.036,.036,rail);
 float width=mix(.020904,.012013,nearRim);
 // The return has a step at the seam and is canted slightly inward.
 float stepLip=nearRim*(.005528+.155391*rail);
 float radius=width*(1.+.374586*filmWave);
 float rollEnd=clamp(rail,-.67,.58);
 float bent=d-stepLip-.00133*rollEnd-.000689*sq(rollEnd);
 // Gravity carries a narrower secondary ripple down the flank of
 // the film. Its normal is steepest in the capillary fringe.
 float channel=amount*(n(vec3(drainage*vec2(36.,22.),p.y*7.))-.5);
 float filmSlope=filmWave+.697271*edgeWave+.502931*channel;
 float runnel=exp(-sq((d-.027)/.041));
 float floodEdge=smoothstep(.23,.47,-rail);
 float carried=.008627*channel+.003165*edgeWave;
 bent+=.010738*runnel*filmSlope-.001904+carried*(1.-.62*floodEdge);
 bent+=nearRim*(.000013+.007347*sq(rollEnd));
 // The far face of the rolled flange catches the narrow edge of the
 // diffuser. As the grazing ray clears the lip the broad reflection
 // falls into shadow, leaving the polished edge.
 float skim=.050083*run-V.y;
 float occludedLip=smoothstep(.000481,.004582,skim);
 float backWall=smoothstep(.005947,.014214,.05*run-view.y);
 bent+=.071627*backWall-.038693*occludedLip-.072511*occludedLip*(1.-occludedLip);
 radius*=.960637-.288874*occludedLip;
 float strip=lightRibbon(bent,radius,.0012)*exp(-sq((p.z-1.887)/.237));
 // The far brace is on the dark side of the diffuser housing.
 float brace=1.-.96971*lightRibbon(rail+.352759,.017975,.003);
 float cap=exp(-sq((rail-.085573)/.028381));
 float neutral=strip*mix(2.179682*brace,1.156327*(1.+1.30399*cap),nearRim)*trim;
 float stand=lightRibbon(d+.24566-.097696*rail-.009389*filmSlope,.026135,.004);
 float side=1.-smoothstep(.044873-.08,.044873+.08,rail);
 float lipEdge=stand*mix(.096,1.,side);
 float rim=lightRibbon(d+.083983-.070987*rail,.033464,.003);
 float skirt=lightRibbon(d+.133338+.087288*rail,.039765,.0044)*exp(-sq((rail+.25047)/.21079));
 float backing=lightRibbon(d-.046602,.043,.011);
 float flood=lightRibbon(d+.1356,.168,.005)*exp(-sq((rail+.111)/.26));
 float binder=lipEdge*.139435+skirt*.133136+backing*.012271+flood*.010292;
 // The folded end of the housing turns back through the red glazing.
 // Its broad reflected fill overlaps the inner strip as it turns away.
 float crownEnd=smoothstep(.233,.708,-rail)*(1.-smoothstep(.865,1.153,-rail));
 float seatD=d+.212475+.036072*rail+.016*filmSlope;
 float spread=lightRibbon(seatD,.151408,.017);
 float returnBar=lightRibbon(seatD+.012*local.y,.018,.0041);
 binder+=crownEnd*(.091*spread+.072*returnBar)*(.53+.68*grain+.25*fleck);
 neutral*=1.-.870457*smoothstep(.754,1.012,-rail);
 binder+=rim*.05319*exp(-sq((rail-.119)/.116));

 // The narrow edge of the support faces the slot. Its specular
 // core falls away more rapidly across than along the seam.
 float tangent=lightRibbon(d+.149436+.138001*rail,.013347,.004);
 float heelKey=exp(-sq((rail+.076411)/.064689));
 float occlusion=smoothstep(.195,.39,-d);
 binder+=.063093*tangent*heelKey;
 // Internal reflection from the polished vertical edge of the rail.
 float insert=lightRibbon(d+.019206+.114299*rail,.006725,.0018);
 float latch=exp(-sq((rail+.043952)/.057538));
 binder+=.107168*insert*latch;
 float gapShade=smoothstep(.266-.031,.266+.031,-rail);
 binder*=1.-.073*gapShade;
 neutral*=1.-.28405*lightRibbon(rail+.18001,.025,.001);
 float rear=1.-smoothstep(-.29,-.04,rail);
 color.r+=.074983*catchment*(1.-rear)*smoothstep(.036,.067,-d);
 color.gb*=1.-catchment*.013327*rear;
 color*=1.-catchment*(.454616+.32424*occlusion);
 color.r+=catchment*.061044*lightRibbon(d+.21,.077,.019)*(1.-rear);
 neutral*=1.+.179429*filmSlope-.106748*channel;
 binder*=1.+.109156*filmSlope+.067359*channel;
 // The flakes below the clearcoat see the broad source. Only the
 // smallest scales are filtered out at distance.
 float mica=detail*(1.36*(grain-.5)+.96*(fleck-.5));
 float micaBand=(1.-smoothstep(.009,.021,pixelSpan))*(local.y-.52*local.x);
 float lineMask=smoothstep(.053,.288,-rail);
 float innerMask=occludedLip*(1.-.69*backWall);
 float varnish=max(.21,1.+.58*micaBand);
 binder+=.063324*lightRibbon(d+.086028-.048873*rail,.022998,.003)*lineMask*exp(-sq((rail+.207)/.225));
 binder*=max(.18,1.+.38*mica-.32*innerMask)*varnish;
 neutral*=mix(1.,varnish,.11);
 neutral*=max(.19,1.213091+.507922*mica-.777249*innerMask);
 color*=1.-catchment*.04*innerMask;
 color+=catchment*(vec3(3.410211,.986,1.)*neutral+vec3(mix(5.588112,3.423894,rear),.966,1.082)*binder)*(.839+.322*grain);

 // The narrow outer lip of the same housing is visible in the dark
 // side of the fold. The chine carries its reflection into the vent.
 float visor=lightRibbon(d+.39906-.002041*rail,.014645,.008);
 float veil=flag(fold,-.163,.053,.034)*bonnet*smoothstep(.29,.69,bevel.y)*smoothstep(.22,.73,N.y);
 color+=vec3(1.99497,.961,1.)*veil*visor*.061858;
 // The outer shoulder of the vent faces the far end of the strip.
 // Fade both limbs into the rounded end, where the painted lip rolls
 // out of the light. Its reflection is also visible down the return.
 float rise=x-.456;
 float valley=p.y-.45665-.446*rise+.99421*sq(rise)+.000343*(rollR.x+.68);
 float sourceLip=flag(p.z,2.083,.114,.147)*smoothstep(.077,.26,view.x*sign(p.x));
 sourceLip*=flag(x,.49,.082,.089)*smoothstep(.29,.68,view.z)*smoothstep(.22,.73,N.y);
 float edgeStrip=lightRibbon(valley,.004813,.0016);
 float lowerEdge=lightRibbon(valley+.010771,.012055,.003);
 float sweepGain=smoothstep(.38,.558,x);
 color+=vec3(1.284,.972,1.08)*sourceLip*(edgeStrip*.12479+lowerEdge*.033957)*mix(.21807,1.,sweepGain)*(.86+.28*grain);

 // The actual hem of the service panel turns through ninety degrees.
 // Follow the radiused top edge above the gap at the nose.
 float pit=smoothstep(.661,.887,V.x)*smoothstep(.069,.177,V.y);
 float lipFold=p.z-2.268+.07017*pow(sat(x/.245),3.4)-.022*q.z;
 float crossFold=p.z-2.29799+.038835*p.x+1.15689*sq(x)+.004266*q.z;
 lipFold=mix(lipFold,crossFold,pit);
 float lipCut=flag(x,0.,.238,.031)*smoothstep(.217,.364,p.y);
 float beam=lightRibbon(lipFold,.005972,.002);
 float soft=lightRibbon(lipFold,.045,.015);
 color+=vec3(1.,.392,.42)*lipCut*(.123+.124*obliquity+.93366*pit)*(1.4*beam+.062442*soft)*sparkle;

 // The two small downlights above the front apron are seen in a
 // fair curvature continuous across the rolled edges of the cover.
 vec3 crownN=normalize(carBasis()*vec3(.72*p.x,1.,.323+.53*(p.z-1.958))+.016*local);
 vec3 crownR=reflect(-V,crownN);
 vec2 a=(crownR.xz+vec2(.604,.141))/vec2(.033,.013);
 vec2 b=(crownR.xz+vec2(.646,.434))/vec2(.027,.015);
 float spot=(exp(-dot(a,a))+exp(-dot(b,b)))*smoothstep(.10,.171,V.y);
 float booth=pit*smoothstep(.53,.88,dot(V,carBasis()[2]));
 color+=vec3(2.92,1.97,2.1)*spot*bonnet*flag(x,0.,.32,.129)*smoothstep(.29,.59,crownR.y)*sparkle;
 // The inward return catches a second long strip over the vent.
 float inward=x-.298+.272*(p.z-1.90)+.057*(crownR.x+.61);
 float returnLip=lightRibbon(inward,.006,.003);
 float returnMask=bonnet*raised*smoothstep(.08,.43,-view.x*sign(p.x));
 color+=vec3(1.23,.76,.814)*returnLip*returnMask*flag(x,0.,.412,.135)*(.19+.91*grain);
 // The dark face of the airbox resolves between two lit flanges.
 float roof=flag(p.z,-.24,.66,.53)*smoothstep(.73,.94,p.y);
 float railLine=p.y-.924-.074*p.z+.053*sq(p.z)-.024*q.y;
 color+=vec3(1.,.57,.49)*roof*lightRibbon(railLine,.006,.0021)*smoothstep(.19,.46,x);
 if(autoPart==3||autoPart==9){
    float roofLip=autoPart==9?p.y-1.143+.39*(p.z+2.493)-.004*x*x:
                       p.y-1.119+.14*(p.z+2.41)-.016*x*x;
    color+=vec3(1.53,.65,.58)*lightRibbon(roofLip-.007*q.z,.006,.001)*(.14+.68*grazing);
    color+=vec3(.24,.062,.079)*lightRibbon(q.y-.18-.24*q.z,.015,.012);
    if(autoPart==9){
      // Follow the folded rim round the endplate. Its outer face
      // catches red spill from the rear lamps low on the tapered heel.
      float sail=smoothstep(1.03,1.09,x);
      float turn=smoothstep(.66,.91,abs(dot(N,carBasis()[0])));
      float hem=sail*smoothstep(.53,.89,p.y);
      float tip=p.y-1.176+.018*(p.z+2.19)+.004*q.z;
      float edge=p.z+2.493-.012*x*x+.007*q.y;
      float crest=lightRibbon(tip,.005,.002)*hem;
      float lip=lightRibbon(edge,.005,.002)*smoothstep(1.034,1.106,p.y);
      float sailRed=sail*(.45+.55*turn);
      float flip=1.-smoothstep(-.82,-.28,N.y);
      float wrap=flip*(1.-sail);
      float line=edge-.026-.326*view.y;
      float bridge=smoothstep(.41,.88,-view.z)*smoothstep(.014,.19,view.y);
      float redBounce=.029+.249*bridge;
      color=mix(color,vec3(1.,.004,.008)*redBounce,wrap);
      color+=vec3(.75,.158,.174)*wrap*lightRibbon(line,.020,.004);
      float kick=p.y-.991+.682*(p.z+2.017)-.92*sq(p.z+2.19)+.031*q.z;
      float edgeGlow=lightRibbon(kick,.015,.004)*hem;
      color*=mix(vec3(.526,.486,.484),vec3(.674,.486,.431),sail);
      color+=vec3(.026,.0002,.0006)*sailRed*(.15+.85*smoothstep(.18,1.13,p.y));
      color+=vec3(.043,.00039,.0013)*sailRed*sat(brake)*turn*flag(p.y,.701,.249,.28);
      // The vertical sail mirrors the shadow beneath the foil. The
      // rolled top and turned-out heel still catch the red key.
      float side=sail*turn*smoothstep(.06,.19,view.y);
      float topEdge=lightRibbon(p.y-1.18,.011,.001);
      float under=smoothstep(.71,.84,p.y)*(1.-smoothstep(1.133,1.171,p.y));
      float face=smoothstep(.34,.77,N.y)*(1.-sail);
      float leading=smoothstep(-2.306,-2.112,p.z);
      float stripeEdge=lightRibbon(p.z+2.307+.018*q.z,.036,.006);
      color+=vec3(.128,.024,.027)*face*(.44+.72*stripeEdge);
      color*=1.-.73*leading*face;
      color*=1.-.61*(1.-face)*(1.-sail)*lightRibbon(edge,.008,.002);
      color*=1.-side*(.36+.32*under);
      color+=vec3(.22,.038,.047)*sail*topEdge;
      // Light from the return falls on both cheeks of the wing foot.
      // The inner skin sees the clear lens, the outer skin the red cowl.
      float pool=flag(p.y,.664,.1,.275)*(1.-smoothstep(-2.383,-2.1,p.z));
      float inner=1.-smoothstep(1.094,1.114,x);
      // Project the clearcoat reflection ray onto the plane of
      // the lamp crown. Its vertical extent spans both guide bends.
      vec3 ray=q*carBasis();
      float toward=-ray.x*sign(p.x);
      float reach=(x-.982)/max(.1,toward);
      vec2 at=p.yz+ray.yz*reach;
      float crown=flag(at.x,.658,.078,.118)*flag(at.y,-2.355,.054,.085);
      // The grain diffuses the reflection away from normal incidence.
      float polish=smoothstep(.713,.946,abs(dot(V,N)));
      float glint=crown*inner*smoothstep(.61,.906,toward)*polish*polish;
      float lamp=smoothstep(.28,.73,brake)*pool*sail;
      float collar=mix(.127*smoothstep(-.08,.5,view.z),.093,inner);
      color+=(vec3(1.,.002,.004)*collar+vec3(1.88,.428,.485)*glint)*lamp;
      float forward=smoothstep(.39,.897,view.z)*(1.-sail);
      color*=1.-vec3(.677,.373,.355)*forward;
    }
    else{
      float lip=lightRibbon(p.y-1.1472+.006*q.x,.00314,.001);
      float cheek=lightRibbon(x-.159+.009*q.z,.004,.001);

      float arch=lightRibbon(p.y-1.13009+.40618*sq(x)-.003*q.y,.005,.002);
      color*=mix(.42363,1.,smoothstep(.12,.44,-p.z));
      color+=vec3(.91,.186,.215)*(.92*lip+.2042*cheek+.16568*arch)*flag(p.z,-.25,.41,.57);
      color.r+=.018*smoothstep(.87,1.024,p.y);
      // Clearcoat catches the overhead strip across the turned edge.
      // The lower flange sits in the shadow of the upper return.
      float turned=smoothstep(.503,.742,autoMask.y);
      float edge=lightRibbon(q.y-.36+.26*q.x,.052,.067);
      float side=smoothstep(.41,.86,abs(dot(N,carBasis()[0])));
      float flank=lightRibbon(q.y-.111,.116,.094);
      float bonnet=smoothstep(-.689,-.297,p.z);
      float cheekKey=side*bonnet*smoothstep(1.046,1.089,p.y);
      float copper=lightRibbon(q.y-.27-.18*q.z,.027,.046);
      float band=0.228*flank+0.152*copper;
      color+=vec3(1.,.061,.093)*(cheekKey*band+turned*(0.04+.324*edge))*(.54+.92*grain);
      float under=bonnet*(1.-smoothstep(1.065,1.087,p.y));
      color*=1.-.31*under;
      color+=vec3(1.,.024,.041)*under*(0.031+.26*flank*side);

    }
 }
 // A concave shoulder over the side intake catches red light on the
 // return and a sharp white edge over the dark carbon throat.
 float flank=smoothstep(.743,.905,x)*flag(p.z,.016,.84,.43);
 float sill=p.y-.539-.038*(1.-smoothstep(-.68,.35,p.z))+.014*q.y;
 float band=lightRibbon(sill,.004,.002)+.047*lightRibbon(sill,.047,.013);
 color+=vec3(1.09,.121,.157)*flank*band*(.48+.74*grain);
 if(autoPart==6){
    // Light from the painted shelf also reaches the rolled underside.
    float inner=flag(p.y,.65,.032,.059)*flag(p.z,.03,.68,.22)*smoothstep(.716,.817,x);
    float turn=1.-smoothstep(-.41,.46,N.y);
    color+=vec3(.089,.0008,.002)*turn*inner*(.74+.45*grain+.91*(1.-ao));
    float archLight=flag(p.z,.24,.238,.286)*flag(p.y,.206,.061,.101)*(1.-smoothstep(.887,.992,x));
    float upper=flag(p.y,.586,.035,.046)*smoothstep(.783,.942,x);
    color+=vec3(.086,.00017,.0011)*(archLight+.94*upper);
    color+=vec3(.61,.171,.196)*archLight*lightRibbon(p.y-.141+.007*q.z,.005,.002);
 }
 // A rail traverses the tapered spine underneath the intake. Let the
 // light roll back down the fairing towards the rear wheel.
 float spine=flag(p.z,-.89,.73,.33)*smoothstep(.63,.78,p.y);
 float ridge=p.y-.951+.073*sq(p.z+.257)-.008*q.y;
 float shoulder=p.y-.811+.046*sq(p.z+1.61)+.013*q.x;
 if(autoPart==1||autoPart==3){
    color+=vec3(.176,.001,.005)*spine*(.18+.84*oblique);
    color+=vec3(1.23,.191,.211)*spine*(lightRibbon(ridge,.006,.002)+.169*lightRibbon(ridge,.047,.018));
    color+=vec3(.443,.056,.07)*spine*lightRibbon(shoulder,.004,.002);
 }
 // A continuous reflected strip turns down the rear haunch and
 // widens where the return meets the shoulder of the wheel arch.
 float sideCrest=p.y-.821+.302*sq(p.z+1.45)+.021*smoothstep(1.026,1.143,x)-.01*q.y;
 float curveKey=p.y-.775+.207*sq(p.z+1.423)-.012*q.y+.065*(x-1.);
 float arcKey=flag(p.z,-1.117,.524,.229)*smoothstep(.762,.96,x)*smoothstep(.237,.72,abs(view.x));
 if(autoPart==6||autoPart==7){
    float haunch=arcKey*(lightRibbon(curveKey,.006,.003)+.133*lightRibbon(curveKey,.045,.018));
    color+=vec3(1.26,.156,.198)*(lightRibbon(sideCrest,.005,.002)+.076*lightRibbon(sideCrest,.053,.015))*arcKey;
    color+=vec3(1.207,.142,.153)*haunch*(.47+.83*grain);
    color+=vec3(.127,.0005,.002)*arcKey*flag(p.y,.64,.079,.104);
    // The curved diffuser over the wheel station rolls to a longer
    // reflection along the return, broken up by clearcoat droplets.
    float returnSide=smoothstep(.608,.857,x)*flag(p.z,-1.157,.361,.296)*smoothstep(.526,.69,p.y);
    float sweep=p.y-.809+.295*sq(p.z+1.473)+.012*q.x;
    float ramp=p.y-.553+.411*(p.z+.536)+.139*sq(p.z+.536)+.018*q.z;
    float tube=lightRibbon(sweep,.004,.002)+.131*lightRibbon(sweep,.024,.009);
    float turn=lightRibbon(ramp,.006,.002)+.101*lightRibbon(ramp,.038,.011);
    float tangency=.25+.75*abs(view.z);
    color+=vec3(.826,.066,.076)*(tube+.829*turn)*returnSide*(.48+.91*grain)*tangency;
    color+=vec3(.113,.00047,.001)*returnSide*(.49+.51*raised)*tangency;

 }
 if(autoPart==8){
    float sill=.397+.185*smoothstep(.099,.345,x)-.089*smoothstep(.666,1.032,x)-.093*smoothstep(.931,1.134,x);
    float lip=lightRibbon(p.y-sill+.004*q.y,.006,.002);
    float low=smoothstep(.16,.24,p.y)*(1.-smoothstep(.611,.768,p.y));
    color*=1.-.67*low;
    color+=vec3(.212,.022,.032)*lip*(.29+.71*abs(view.z));
 }
 // The inner arc tapers toward the nose and curls under the headlamp.

 float point=x-.073175-.79238*sq(p.z-2.461)+.093273*(q.x+.58);
 float start=smoothstep(2.12,2.33,p.z)*smoothstep(.16,.76,-q.z)*smoothstep(.038,.33,sign(p.x)*view.x);
 float tip=lightRibbon(point,.007872,.0013);
 float shine=.052+1.41695*exp(-sq((p.z-2.50871)/.049025))+.39913*exp(-sq((p.z-2.62825)/.012));
 color+=vec3(1.51,1.,1.07)*tip*start*raised*(.39+1.16*grain)*shine;
 color.r*=1.-.18*bonnet*raised*flag(x,0.,.48,.16);
 float lampLip=smoothstep(.049,.243,x)*flag(p.z,2.412,.129,.178);
 float intake=lightRibbon(p.y-.281+.033*q.y-.053*sq(x),.008,.003);
 float cheek=flag(p.y,.153,.065,.093)*smoothstep(.702,.913,x);
 color+=vec3(.19,.006,.008)*lampLip*(2.1*intake+cheek*(.58+.43*grain));
 float nose=smoothstep(2.12,2.51,p.z)*smoothstep(.15,.44,p.y);

 color+=vec3(.09044+.02473*booth,.0004,.0014)*nose*(.579+.58*grain);
 // The transverse radius rolls the nose under the illuminated apron.
 // The lower edge drops into the shadow of the large central opening.
 float bullnose=flag(x,0.,.177,.171)*smoothstep(2.234,2.423,p.z);
 float sweep=sat(.45+1.4*view.x*p.x);
 float topLight=mix(.50597,1.66367,sweep);
 // Grazing light breaks over the outside corner of the rolled lip.
 float crownLip=lightRibbon(p.y-.33588-.004582*p.x,.003,.002);
 color+=vec3(.17,.068,.074)*crownLip*flag(p.x,-.266,.043,.067)*smoothstep(2.303,2.457,p.z);
 color.r*=mix(1.,mix(topLight,.81591,booth),bullnose);

 if(autoPart==5){
   float flush=smoothstep(.26016-.008,.26016+.011,p.y);
   float floorKey=mix(.068,3.56042,flush);
   color*=mix(1.,floorKey,bullnose);
   color+=vec3(.60313,.006,.012)*bullnose*booth;
   float lower=.255-.135*smoothstep(.346,.734,x);
   float channel=lightRibbon(p.y-lower-.004+.004*q.y,.005,.002);
   float side=smoothstep(.29,.41,x)*(1.-smoothstep(.729,.846,x));
   color+=vec3(.97,.041,.057)*channel*(mix(.24,.031,bullnose)+.64*side);
 }

 float crease=p.z-2.671+.412*x+.059*q.x;
 color+=vec3(.39,.141,.15)*lightRibbon(crease,.005,.001)*nose*raised;
 // Shade the lower face of the sill against the carbon undertray.
 color*=.36+.64*smoothstep(.083,.339,p.y);
 color.gb*=mix(.27,.108,fender)+mix(.73,.892,fender)*smoothstep(.002,.074,color.g);
 color.r*=.871+(.39+.17*energyMask)*(grain-.5)+.139*(fleck-.5);
 // Only the flakes reached by the diffuser make distinct scintillations.
 float visibility=smoothstep(.46,.91,raised)*smoothstep(.068,.149,color.r);
 float sparkleLobe=.23+.77*max(face,sat(1.4*q.y));

 float flakes=smoothstep(.706,.954,grain)*visibility*sparkleLobe;
 float sheen=smoothstep(.011,.071,color.g)+.49*smoothstep(.16,.39,color.r);
 color+=vec3(.247,.127,.152)*flakes*(.71+1.13*sheen);

 float scatter=(grain-.5)*(.205+.795*sheen)*visibility;
 // Large flakes at grazing incidence stand out only where the wet
 // binder is close enough to a source for a distinct specular return.
 float grainKey=smoothstep(.68,.945,grain)*smoothstep(.031,.29,sheen);
 color+=vec3(.097,.054,.063)*grainKey*visibility*.73;
 color*=1.+scatter*vec3(.376,.767,.797);

 color+=vec3(.107,.004,.009)*smoothstep(.86,.98,grain)*raised;

 color.r*=1.+.106*smoothstep(.66,.86,x)*smoothstep(.36,.69,p.y);

 // Fallen light across the arch is broad at the crown, then narrows
 // to a red line at the outer return of the wheel opening.
 float shade=smoothstep(.62,.934,x)*flag(p.y,.501,.078,.139)*smoothstep(1.49,1.971,p.z);
 float cavity=smoothstep(.9493,1.01491,x-.06746*(p.y-.50));
 color.r+=mix(.029,.11182,smoothstep(-.31,1.1,p.z))*fender*flag(p.y,.515,.089,.109);
 color*=1.-shade*cavity*.42366;

 color.gb*=1.-.31*fender*(1.-smoothstep(.001,.019,color.g));
 // The return side of the engine cover sees the dim end of the garage.
 float back=smoothstep(.51,.89,-view.z)*smoothstep(.44,.72,p.y);
 color*=1.-.42*back*flag(p.z,-.89,1.09,.13);
 color.r+=.012*booth*raised*flag(x,0.,.362,.209)*smoothstep(1.3,1.9,p.z);

 float frontGlass=smoothstep(.62,.861,dot(V,carBasis()[2]));
 // Glancing light from the rear bank fills the crown between
 // the troughs. Its red falls away over the curved side panels.
 float crownBounce=arc*(1.-pitLight)*flag(x,0.,.476,.12);
 color.r+=.036*crownBounce*bonnet*raised*(.17+.87*grain);
 float cowl=smoothstep(1.21,1.43,p.z)*(1.-smoothstep(1.955,2.169,p.z))*flag(p.x,0.,.275,.123);
 float pilot=gantry(p,V,false);
 float high=smoothstep(.084,.142,V.y)*smoothstep(.73,.882,V.x);
 pilot*=1.-high*smoothstep(1.457,1.719,p.z);
 pilot*=1.-.85*high*smoothstep(-.13,.245,p.x);
 color+=vec3(1.785,1.728,1.801)*pilot*cowl*frontGlass*(.59+.98*grain);

 // The coloured layer absorbs the broad red bounce on the curved
 // shoulders. Light reflected at the clear surface travels above it.
 float roll=smoothstep(.428,.736,x)*smoothstep(1.03,1.43,p.z);
 // Below the rolled shoulder, the vertical face opens up to the
 // lateral strip again until the turn into the lower wheel recess.
 float rimReturn=smoothstep(.87,.969,x)*(1.-smoothstep(.538,.613,p.y));
 float flange=smoothstep(1.044,1.135,x)*flag(p.z,1.331,.089,.219);
 float outer=smoothstep(.419,.575,p.y)*roll*(1.-rimReturn)*(1.-flange);
 // Upper part of the return above the front wheel. The lip sees
 // reflected light from the painted sidepod directly behind it.
 color+=vec3(.036,.00046,.001)*flange*smoothstep(.25,.58,p.y)*(.75+.44*grain);
 float shadeLip=roll*smoothstep(.946,.992,x)*flag(p.y,.41501,.009,.028387);
 // The warm underside of the arch lights the inner roll, tapering
 // towards the lower turn. The sidewall catches far less sky.
 float under=roll*smoothstep(.951,1.017,x)*flag(p.z,2.078,.099,.195)*flag(p.y,.493,.058,.085);
 float bandHeight=smoothstep(.459,.553,p.y);
 float indirect=.009113+.002885*bandHeight;
 float closeEdge=lightRibbon(x-.99001+.22124*(p.y-.504),.024043,.006);
 color.r+=under*indirect;
 color.r+=.014003*closeEdge*flag(p.y,.521,.034,.089)*roll;
 color.r*=1.-.23919*flag(x,.966,.009,.053)*roll*flag(p.y,.454,.007,.073);
 color.gb*=1.-.60522*under*(1.-smoothstep(.004,.036,color.g));
 color.r+=rimReturn*roll*.006*flag(p.y,.49,.024,.052);
 color*=1.-.59629*shadeLip;
 float farSide=smoothstep(.013,.175,-view.x*p.x);
 float shoulderLoss=outer*(.341+.268*farSide-.074*arc);
 float frontLoss=flag(p.z,1.768,.361,.289)*raised*flag(x,0.,.56,.111);
 float through=smoothstep(.055,.439,view.x);
 float railLoss=through*flag(p.x,-.175,.151,.252);
 float panelLoss=frontLoss*(.007+.314*farSide+.298*railLoss);
 float apron=smoothstep(2.088,2.34,p.z)*flag(x,0.,.461,.314)*raised;
 float lipLoss=.276*(1.-booth)*apron*arc;
 // The edge of the inspection lamp rolls over both lips of the nose.
 float noseStep=flag(p.z,2.262,.013,.082)*raised;
 float lowEdge=flag(p.z,2.635,.021,.041)*flag(p.y,.2523,.007,.028);
 color+=vec3(.18217,.0009,.0021)*booth*flag(x,0.,.197,.127)*
        (noseStep*(1.-smoothstep(-.221,.203,p.x))+lowEdge);
 // Ambient light above the flank falls away into the undertray.
 float wallLoss=flag(p.z,.08,.861,.349)*smoothstep(.63,.932,x);
 wallLoss*=.385*(1.-smoothstep(.16,.56,p.y))+.177*smoothstep(.592,.694,p.y);
 float tint=1.-min(.697,shoulderLoss+panelLoss+lipLoss+wallLoss);
 float surface=min(color.r,1.21*color.g+.13*color.b);
 // In the rolled shoulder above the lamp, a second pass through
 // the red binder absorbs the reflection of the opposite bay.
 float apronTurn=smoothstep(.568,.711,x)*(1.-smoothstep(.848,.988,x));
 float lampShoulder=apronTurn*flag(p.y,.471,.044,.126)*flag(p.z,2.19,.129,.209);
 float redReturn=lampShoulder*smoothstep(.064,.266,view.x*p.x)*frontGlass*(1.-.95*catchment);
 color.r=mix(surface,color.r,tint*(1.-.47*redReturn));
 // Clear lacquer over the turned-down edge picks up the pale
 // reflection of the lens housing beneath it.
 float bezelBounce=redReturn*(1.-smoothstep(.4,.476,p.y));
 color+=vec3(.006,.0056,.0063)*bezelBounce;
 color.gb*=1.-lipLoss*.94;
 // Integrate the wet mica response over the pixel so the flake
 // corona melts into a smooth red sheen as the camera recedes.
 // Average the sparkle over the motion of the curved surface during
 // the exposure. Include both the chassis travel and the yaw about it.
 vec3 prior=history(.019).xyz;
 vec2 travel=car.xz-prior.xy+(yaw-prior.z)*vec2(autoWorld.z-car.z,car.x-autoWorld.x);
 float moving=smoothstep(.003,.107,length(travel));
 float sharpness=1.-smoothstep(.0038,.014,pixelSpan);
 float density=n(p*122.+5.1);
 float grains=mix(.5,density,sharpness);
 float glint=smoothstep(.697,.903,grains);
 float wetRim=smoothstep(.024,.27,water);
 float glaze=smoothstep(.024,.132,color.r)*smoothstep(.21,.72,p.y);
 float grazingKey=smoothstep(.09,.52,abs(rake));
 float cloudKey=.29+.71*grazingKey;
 float amountKey=glaze*(.12+.88*raised)*cloudKey*(1.-.44*moving)*(1.-.94*rimReturn*roll);
 amountKey*=.61+.39*flag(p.y,.599,.11,.18);
 float diffuseMask=1.-smoothstep(.04,.258,color.g);
 float flash=glint*(.165+.98*wetRim+.79*sheen)+.23*wetRim*wetRim;
 float returnKey=amountKey*diffuseMask;
 float micro=grain-.5;
 float peak=glint*sat(.22+2.3*sheen)*raised;
 float flowHint=mix(.25,.61,grazingKey)*wetRim;
 // The clearest part of the lacquer is over the rolled crown. Grazing
 // light separates the flakes that point at the rail from dark ones.
 float crownCoat=fender*smoothstep(.554,.643,p.y)*smoothstep(1.1,1.56,p.z);
 float facet=sat(.5+.87*(grains-.5)+1.32*micro);
 float orientation=smoothstep(.59,.91,facet);
 float sparkleKey=crownCoat*(1.-.54*moving)*(.5+.5*raised)*sharpness;
 // Resolve the finer grain of the binder as its footprint grows.
 float clear=smoothstep(.003,.0069,pixelSpan);
 sparkleKey*=.29+.49*clear;
 float lowLight=1.-smoothstep(.094,.314,color.g);
 color.r*=1.+sparkleKey*lowLight*(1.37*(facet-.5)-.027);
 color+=sparkleKey*orientation*lowLight*vec3(.142,.049,.052)*(.46+.71*sheen);
 color*=1.+sparkleKey*(.73*micro+.84*(facet-.5))*(1.-lowLight);
 color.r*=1.+.442*returnKey*micro;
 color+=vec3(.227,.022,.037)*returnKey*peak;
 color*=1.+.78*(flowHint-.046)*returnKey;
 color.r*=1.+returnKey*(grains-.5)*.817;
 color+=vec3(.296,.096,.122)*flash*returnKey;
 color*=1.+(.68*wetRim+.44*(grains-.5)-.093)*amountKey*(1.-diffuseMask);
 // Across the stamped deck the finite area of the wet flakes
 // varies the transmitted red, below the smooth clear reflection.
 float deckKey=bonnet*raised*frontGlass*(1.-.67*moving)*(1.-smoothstep(.83,.966,x));
 float depthKey=deckKey*(1.-smoothstep(.027,.154,color.g))*(1.-catchment);
 depthKey*=1.-flag(x,.344,.201,.128);
 float metallicGrain=grains-.5+.33*micro;
 color.r*=1.+depthKey*(1.15*metallicGrain);
 color.r+=.016*depthKey*(1.-smoothstep(.15,.43,x));
 color+=vec3(.174,.061,.068)*depthKey*smoothstep(.245,.503,metallicGrain);
 return color*ao;
}

void main(){
 if(pass==5){pixel=vec4(1.,float(autoFinish),float(autoPart),255.)/255.;return;}
 if(pass==6){pixel=vec4(0.,0.,0.,1.);return;}
 vec3 V=normalize(camera()-autoWorld);
 vec3 N=normalize(autoNormal);
 if(dot(N,V)<0.)N=-N;
 float ao=(autoFinish==7&&autoMask.y<=1.)?.84:autoMask.x;
 float key=sat(dot(N,normalize(vec3(.42,.87,.38))));
 if(pass==4){
   vec3 e=smoothstep(vec3(.0),max(vec3(.0001),fwidth(autoEdge))*.69,autoEdge);
   vec3 wire=mix(vec3(.094,.5,.61),vec3(.016,.028,.051)*(.42+key),min(e.x,min(e.y,e.z)));
   pixel=vec4(film(wire),1.);return;
 }
 if(before()){
   float filling=.12+.71*key+.16*sat(N.y)+.067*pow(1.-sat(dot(N,V)),3.);
   pixel=vec4(film(vec3(.39,.423,.443)*filling*(.23+.77*ao)),1.);return;
 }
 vec3 p=autoRaw;
 float x=abs(p.x),y=p.y,z=p.z;
 bool glass=autoFinish==2;
 bool coated=autoFinish==1||glass;
 float water=0.;
 vec3 normal=N;
 if(coated)normal=rainCoat(p,N,glass,water);
 vec3 R=reflect(-V,normal);
 float facing=sat(dot(V,normal)),rim=pow(1.-facing,4.);
 vec3 env=panels(autoWorld,R);
 vec3 c;
 if(coated){
   float grain=n(p*257.);
   if(glass){
     c=vec3(.0017,.0014,.0019)+env*(.011+.017*rim)+canopyLight(p,V);
     // Soft reflection of the open sky between the sharp fixture cores.
     c+=vec3(.0038,.0036,.0049)*smoothstep(.44,.99,R.y)*smoothstep(.056,.15,V.y+.13*R.y);
     if(directed==0){
       float high=pow(sat(dot(normal,normalize(V+vec3(-.35,.86,.18)))),6.);
       c+=vec3(.58,.76,.97)*(.009+.025*high)*(.45+.55*sat(normal.y));
       c+=vec3(.59,.77,1.)*(.092+.27*high)*water*water;
     }
   }else{
     c=automotive(p,normal,V,ao,water);
   }
   float beadResponse=glass?.064:mix(.043,.146,smoothstep(.29,.86,normal.y));
   c+=vec3(.91,.93,1.)*(beadResponse*water*water+.002*water)*(.28+.72*grain)*ao;
 }else if(autoFinish>=10){
   c=hardware(autoFinish,p,N,V,R,env,ao);
 }else if(autoFinish==7){
   // Approximate the footprint of the internal reflector on the
   // curved exit surface. The narrow caustic shifts across the
   // lens with incidence. Geometry and depth stay fixed.
   vec3 eye=worldToCar(camera());
   vec3 dir=normalize(vec3(sign(p.x)*eye.x-.75,eye.y-.328,eye.z-2.48));
   float side=smoothstep(.04,.61,dir.x)*(1.-smoothstep(.796,.956,dir.x));
   vec3 ceramic=vec3(.83,.94,1.);
   if(autoMask.y>1.){
     // The individual lenses sit below the blade. Each has a bright
     // central aperture and a cutoff above the horizontal beam.
     float u=autoMask.y-1.;
     float edge=1.-smoothstep(.32,.53,abs(autoMask.x-.501));
     float aperture=.304+.052*u+.003*side;
     float dipped=edge*(1.-smoothstep(.007,.014,abs(y-aperture)))*smoothstep(.17,.34,lamp);
     float focus=.59+.41*smoothstep(.48,.684,u)-.45*smoothstep(.725,.75,u);
     c=ceramic*(.0005+1.07*dipped*focus*(1.-smoothstep(.058,.102,dir.y)));
   }else{
     float u=autoMask.y,t=u*1.625;
     float back=1.-smoothstep(-.64,-.25,dir.x);
     float up=smoothstep(.046,.195,dir.y);
     float line=.323+.052*t+.024*side+.023*up;
     line+=.012*side*smoothstep(.52,.71,dir.x)*t;
     line+=.002*(1.-side)*sin(3.14*t);
     line-=.006*side*(1.-smoothstep(.5,.64,dir.x))*sat(lamp);
     line-=.0025*(1.-smoothstep(.22,.4,abs(dir.x)))*(1.-smoothstep(.05,.13,dir.y));
     line-=.018*side*smoothstep(.655,.73,dir.x)*(1.-smoothstep(.78,.94,lamp));
     line+=.002*smoothstep(.34,.9,t)*side;
     line+=.032*(1.-smoothstep(.02,.255,dir.z));
     line+=back*(.011-.020*smoothstep(.21,.81,t));
     float offset=mix(line,.389,smoothstep(.628,.78,u));
     // At grazing incidence keep the active lobe within the real
     // cross section. The return broadens as the blade foreshortens.
     float grazing=mix(smoothstep(.68,.909,dir.x)*(1.-smoothstep(.62,.735,dir.z)),
                        smoothstep(.27,.77,dir.x),up);
     float radius=.002+.004*smoothstep(.11,.42,u);
     offset=mix(offset,clamp(offset,autoMask.x-radius,autoMask.x+radius),grazing);
     // Viewed from above or across the hood the reflector tracks
     // the bevel towards the upper edge of the inboard tip.
     float bevel=max(up,back)*(1.-smoothstep(.043,.133,u));
     offset=mix(offset,autoMask.x+.004*up,bevel);
     float d=abs(y-offset)/(1.+(1.14+.25*up)*grazing);
     float core=1.-smoothstep(.004,.007+.004*smoothstep(.34,.92,t),d);
     float beam=mix(1.,smoothstep(.022,.05,u),side);
     float reflection=.17*smoothstep(.009,.026,y-offset)*(1.-smoothstep(.59,.92,t));
     // Smoke-tinted end cap over the side return.
     float cap=smoothstep(.62,.743,u);
     // The shoulder is a side exit optic inside the smoke-tinted cover.
     float shoulder=smoothstep(.72,.93,dir.x);
     cap*=1.-.94*shoulder*(1.-smoothstep(.767,.806,u));
     float lead=beam*(core*4.8+.092*exp(-sq(d*72.)));
     c=ceramic*(.0005+lead*(1.-.996*cap))+vec3(.93,.012,.019)*reflection;
   }
 }else if(autoFinish==8){
   // Prismatic risers aim aft and shade the light pipe near its
   // plug. At low angles, the corner sends a lobe toward the side.
   vec3 dir=V*carBasis();
   float end=smoothstep(.847,.931,x);
   float side=dir.x*sign(p.x);
   float face=smoothstep(.28,.69,-dir.z);
   float stem=1.-smoothstep(.703,.758,y);
   float back=smoothstep(-2.345,-2.305,z);
   float forward=smoothstep(.694,.898,-dir.z);
   float low=1.-smoothstep(.007,.17,dir.y)*(1.-forward);
   float core=mix(1.,.656+.277*low,smoothstep(.71,.866,-side));
   float stemMask=1.-(1.-low)*stem*.997;
   float shield=1.-(1.-low)*smoothstep(.863,.972,x)*.947;
   float upper=smoothstep(.75,.767,y);
   float intake=.73+.27*face;
   float corner=(.003+.997*face*mix(.59,1.,core))*(1.-.999*back);
   float bend=mix(1.,mix(.03,1.,low)*stem+(1.-stem),end);
   float factor=core*mix(1.,corner,end)*bend*stemMask*shield;
   float drive=.017+smoothstep(.47,.73,brake);
   float beam=mix(.6+.32*low,1.+2.6*smoothstep(.51,.87,x),upper)*intake;
   beam*=1.+2.6*low*end*stem;
   c=vec3(4.8,4.3,2.8)*drive*factor*beam+vec3(.45,.002,.001)*(.038+.962*factor);
 }else{
   float ambient=.23+.65*key+.12*sat(N.y);
   bool wheel=autoPart>=14;
   if(autoFinish==3){
     float across=(x-.817)*661.;
     float ridges=.81+.19*cos(across)*(1.-smoothstep(2.1,4.4,fwidth(across)));
     float tread=1.-.46*pow(abs(cos((x-.778)*52.)),21.);
     c=vec3(.0048,.002,.0028)*(.31+.74*ambient)*ridges*tread+env*(.004+.006*rim);
     // Broad overhead reflection on wet rubber peaks over the shoulder.
     float rounded=flag(x,1.08,.025,.039);
     float rubberSheen=pow(sat(dot(R,normalize(vec3(-.23,.72,-.67)))),4.);
     c+=vec3(.099,.103,.122)*rubberSheen*rounded*ridges;
     float tyreRim=sq(sat(N.y))*smoothstep(1.073,1.1,x);
     c+=vec3(.016,.018,.023)*tyreRim;

     c+=vec3(.023,.012,.013)*pow(sat(dot(R,normalize(vec3(.05,.91,.21)))),5.);
     c+=vec3(.012,.007,.008)*smoothstep(.36,.75,autoWorld.y)*pow(sat(N.y),1.8);
     // Water stays on the crown and drains along the molded channels.
     // Fade into the original shoulder and leave the sidewall alone.
     float crown=1.-smoothstep(1.078,1.109,x);
     vec3 prior=history(.019).xyz;
     vec2 travel=car.xz-prior.xy+(yaw-prior.z)*vec2(autoWorld.z-car.z,car.x-autoWorld.x);
     float wet=smoothstep(.004,.112,length(travel));
     vec2 radial=normalize(vec2(y-.38,z-(autoPart<16?1.64:-1.64)));
     vec2 rolled=turn(wheelSpin[autoPart-14])*radial;
     float groove=(x-.975)*134.;
     float detail=1.-smoothstep(1.1,2.7,fwidth(groove));
     float channel=.5+.5*cos(groove+.32*radial.y);
     float streak=cos(groove*2.1+.72*rolled.x+1.3*rolled.y);
     float runoff=1.+detail*(.32*(channel-.5)+.12*streak);
     float dark=1.-smoothstep(.23,.54,N.y);
     float sky=smoothstep(.36,.83,R.y)*smoothstep(.14,.49,N.y);
     vec3 waterLight=vec3(.017,.021,.026)*sky + vec3(.029,.036,.044)*smoothstep(.86,.99,R.y)*sky;
     c*=mix(1.,(.56-.53*dark)*runoff,crown);
     float exposed=1.-smoothstep(1.026,1.087,x);
     c+=waterLight*exposed*(.68+.32*wet)*runoff;
     // A wet shoulder reflects the overhead diffuser just outboard
     // of the bead. Channel detail remains on the running surface.
     float wall=smoothstep(1.095,1.123,x);
     float shoulderLight=sat(rolled.x+.117*rolled.y);
     float belt=exp(-sq((x-1.131)*88.));
     // Approximate replenishment on the exposed steering wheels
     // with a short displacement history. Keep the rear finish.
     wall*=autoPart<16?smoothstep(.007,.112,length(car.xz-history(.135).xy)):0.;
     c*=mix(1.,.42+.34*sat(rolled.x),wall);
     float reflection=pow(shoulderLight,5.)*(1.-.74*smoothstep(.08,.21,V.y));
     c+=vec3(.026,.031,.038)*wall*belt*reflection;
   }else if(autoFinish==4){
     vec2 a=vec2(y-.38,z-(autoPart<16?1.64:-1.64));
     float radius=length(a)*(.38/${rollingRadius});
     float angle=atan(a.y,a.x);
     // On a turned wheel the azimuth of the reflection depends on the
     // steer angle as well as the chassis. Intersect the brushed disc's
     // radial directions with the overhead source and its ground bounce.
     int axle=autoPart-14;
     vec2 wheelView=(V*axleBasis()).zx;
     if(axle<2)wheelView=turn(-wheelSteer[axle])*wheelView;
     float rake=wheelView.x;
     vec2 radial=turn(wheelSpin[axle])*normalize(a);
     // The water film replenished by rolling tyres diffuses the floor
     // highlight. The brushed detail stays on the disc while the
     // reflection of the wet floor stays aligned with the ground.
     vec2 hub=(axleBasis()*vec3(sign(p.x)*.982,0.,axle<2?1.64:-1.64)).xz;
     float travel=length(car.xz-history(.135).xy);
     float wet=axle<2?smoothstep(.007,.112,travel):0.;
     float aperture=1.-smoothstep(.817,.975,abs(rake));
     float dish=radius-.22;
     vec2 floorDir=normalize(vec2(-.91,.01649-mix(.83,.65,wet)*rake+.76892*dish+6.3*dish*dish));
     vec2 upperDir=normalize(vec2(1.,.32-.38*rake));
     float nadir=sat(dot(radial,floorDir));
     float zenith=sat(dot(radial,upperDir));
     float lathe=.69+.37*n(vec3(radius*397.,.08*angle,1.7));
     float carbon=.93+.07*cos(13.*angle+7.*radius);
     float oblique=smoothstep(.22,.92,abs(rake));
     float wheelKey=pow(zenith,19.);
     float ground=pow(nadir,9.)+.38*pow(nadir,50.);
     float fan=pow(nadir,mix(150.13,64.,wet))*oblique*mix(1.,aperture,wet);
     float peak=exp(-sq((radius-.24937)/.036667));
     float heel=exp(-sq((radius-.25614)/.022465));
     vec2 source=normalize(vec2(1.,.21344+.23*(1.-rake)+6.415*(.263-radius)));
     float top=sat(dot(source,radial));
     float lead=pow(top,189.88)*oblique*flag(radius,.242,.043,.056);
     float cover=smoothstep(.046,.109,radius)*(1.-smoothstep(.231,.282,radius));
     c=vec3(.006,.003,.0037)*(.45+ambient)*carbon+env*(.008+.008*rim);
     c*=1.-.69*wet;
     ground*=1.-.68*wet;
     fan*=1.-.48*wet;
     lead*=1.-.68*wet;
     c+=lathe*cover*(vec3(.026,.021,.022)*ground+vec3(.15,.14,.146)*fan*(.49457+1.82181*peak));
     c+=vec3(.97,.98,1.)*lathe*(heel*fan*.24521+lead*.079389);
     c+=vec3(.028,.026,.031)*(1.-.68*wet)*wheelKey*smoothstep(.218,.272,radius);
     // Diffuse bounce from the wet floor is strongest at low eye
     // heights. A smaller brushed lobe tracks the steered dish.
     float altitude=(camera().y-${rollingRadius})/max(.15,length(camera().xz-car.xz-hub));
     float low=1.-smoothstep(.019,.063,altitude);
     float foot=sat(dot(radial,normalize(vec2(-1.,-.195*rake))));
     float bounce=(.021+.068*low)*aperture*pow(foot,2.20+1.75*oblique);
     float bowl=smoothstep(.043,.091,radius)*(1.-smoothstep(.242,.278,radius));
     c+=vec3(.88,.94,1.)*bowl*lathe*bounce*wet;
     // A milled collar turns up toward the arch at the center lock.
     float collar=exp(-sq((radius-.067)*142.));
     c+=vec3(.216,.20,.213)*collar*wet*(.047+.91*pow(foot,3.));
     // A brushed bevel catches the red underside of the wheel arch.
     float bevel=flag(radius,.281,.004,.015);
     c+=vec3(.017,.0007,.001)*bevel*oblique*lathe*sat(radial.x-.27*radial.y);
     // Diffuser sliding along the outer chamfer, separated from the
     // tyre by a dark annular seal.
     wheelKey*=1.-.41*wet;
     float arch=pow(sat(dot(radial,normalize(vec2(1.,.32*rake)))),6.);
     c+=vec3(.028,.029,.032)*stripe(radius-.289,.0041)*wet*arch;
     // Narrow polished lip, anodized outer edge and shadow gap.
     float edge=stripe(radius-.287,.00185);
     float ring=stripe(radius-.296,.0025);
     c+=vec3(.069,.012,.022)*edge*(.17+.82*rim);
     c+=vec3(.6,.578,.59)*ring*lathe*(.014+.19*ground+.29*wheelKey);
     c+=vec3(.225,.194,.217)*stripe(radius-.279,.0021)*lathe*(.041+.31*ground+.19*wheelKey);
   }else if(autoFinish==6){
     c=vec3(.006,.0031,.0034)*(.71+.43*ambient)+env*.0029;
     if(autoPart==5){
       c+=vec3(.021,.0005,.0008)*exp(-sq((y-.142)*16.));
       c+=vec3(.013,.013,.017)*smoothstep(.17,.39,y)*(.44+.56*sq(cos(342.*x)));
     }
     if(autoPart==3){
       // Dark carbon reflects a small fraction of the red lip from
       // inside the intake. The bend cuts light to the rear wall.
       float floor=1.-smoothstep(.12,.59,autoMask.y);
       float cup=.18+.82*smoothstep(-.08,.092,z);
       c+=vec3(0.046,.00031,.00062)*(.28+.72*floor)*cup;
     }
     if(autoPart==12){
       float lens=exp(-sq((y-.332-.115*(x-.44))*97.));
       c+=vec3(.007,.008,.009)*lens*smoothstep(2.30,2.41,z);
     }
   }else if(autoFinish==9){
     c=wheel?vec3(.012,.0014,.0026)*ambient+env*.029:vec3(.043,.045,.047)*ambient+env*.137;
   }else{
     c=vec3(.007,.007,.01)*(.27+.56*ambient)+env*(.004+.006*rim);
     if(autoPart==10)c+=vec3(.027,.024,.026)*stripe(y-.102,.003)*smoothstep(.19,.89,abs(N.z));
     if(autoPart==5){
       float tip=stripe(x-.999-.107*(y-.12),.0037);
       c+=vec3(.29,.27,.31)*tip*pow(1.-facing,1.6);
       c+=vec3(.087,.083,.088)*smoothstep(.91,.99,x)*pow(1.-facing,3.);
     }
     if(autoPart==10)c+=vec3(.025,.024,.026)*stripe(y-.102,.0021)*smoothstep(2.38,2.51,z)*(1.-smoothstep(.18,.64,abs(N.y)));
     c+=vec3(.009,.011,.012)*stripe(R.y-.21,.065);
   }
   if(autoPart==9)c+=vec3(.016,.00011,.00033);
   if(wheel)c*=.43+.57*smoothstep(.035,.37,autoWorld.y);
   c*=ao;
 }
 if(pass==2&&autoFinish!=7&&autoFinish!=8)c=.12*c+vec3(.26,.52,1.)*water*2.3;
 pixel=vec4(film(c),1.);
}`

export function carLayer(gl,scene,lighting){
  let geometry,main,wire
  function upload(buffer){
    const vao=gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,buffer,gl.STATIC_DRAW)
    for(const [i,size,start] of [[0,3,0],[1,3,3],[2,4,6]]){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride*4,start*4)
    }
    return vao
  }
  function prepare(){
    if(main)return
    geometry=assemble()
    main=upload(geometry.vertices)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geometry.indices,gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ARRAY_BUFFER,null)
  }
  return {
    vertex:scene+carVertex,fragment:scene+lighting+carFragment,reflect:true,prepare,
    draw(gl,small,pass){
      if(!main)prepare()
      const {vertices,indices}=geometry
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LESS)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      if(pass===4){
        // Barycentric edges need three distinct vertices per triangle.
        if(!wire){
          const expanded=new Float32Array(indices.length*stride)
          for(let i=0;i<indices.length;i++)
            for(let k=0;k<stride;k++)expanded[i*stride+k]=vertices[indices[i]*stride+k]
          wire=upload(expanded)
          gl.bindBuffer(gl.ARRAY_BUFFER,null)
        }
        gl.bindVertexArray(wire)
        gl.drawArrays(gl.TRIANGLES,0,indices.length)
      }else{
        gl.bindVertexArray(main)
        gl.drawElements(gl.TRIANGLES,indices.length,indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0)
      }
      gl.bindVertexArray(null)
    }
  }
}
