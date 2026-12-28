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
  [ 2.64,.272,.272,.273,.275,.304,.336,.349,.354,.362,.368,.375,.383,.391,.394,.395,.391]
]
const top=curve(sections)
const front=[2.640,2.642,2.639,2.631,2.595,2.551,2.513,2.491,2.459,2.424,2.389,2.353,2.319,2.298,2.288,2.282]
const nose=curve(beam.map((x,i)=>[x,sections.at(-1)[i+1],front[i]]))
const led=t=>{
  const bend=fade(.03,.65,t)*(1.-fade(.78,1.,t))
  return [mix(.445,1.015,t),mix(.326,.383,t)+.007*bend+.007*sin(PI*t),
    mix(2.521,2.303,t)-.001*sin(PI*t)+.004*pow(1-t,4)+.018*bend]
}
const rearLED=t=>[mix(.318,.998,t),mix(.773,.722,t)+.014*sin(PI*t)-.041*pow(t,18),mix(-2.494,-2.348,t)-.024*sin(PI*t)]
const width=z=>1.14-.193*fade(1.16,.62,abs(z))
const frontFloor=x=>2.69-.185*pow(x/1.046,2.3)-.123*fade(1.028,1.136,x)
const intake=x=>.255-.135*fade(.346,.734,x)
// Rolled edge over the outer shoulder of the front tire.
function rolloff(x,z){
  return .004*fade(1.056,1.147,x)*fade(1.31,1.56,z)*fade(1.84,1.676,z)
}
function shell(u,v){
  const s=top(v),w=u*15
  const z=mix(s[0],sample(front,w),clamp(v*23-22))
  const x=sample(beam,w)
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
  p[1]-=rolloff(x,z)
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
  [.537,.627,.594,.579,.591,.017],
  [.535,.609,.552,.599,.561,.049],
  [.513,.584,.522,.603,.551,.073],
  [.490,.562,.501,.590,.537,.087],
  [.445,.532,.476,.561,.515,.092],
  [.386,.488,.441,.514,.486,.087],
  [.334,.453,.412,.449,.454,.066],
  [.279,.427,.402,.375,.420,.036],
  [.245,.407,.397,.303,.381,.002]
])
const station=t=>(13+9*t)/23
function bonnet(u,t){
  const [span,crown,chine]=hoodSection(t)
  const q=u*u*(.82+.18*u*u)
  const z=top(station(t))[0]-.068*pow(u,3.4)*fade(.61,1,t)-.049*fade(.77,1,t)
  const rise=.005*fade(.08,.36,t)*fade(.97,.79,t)*Math.exp(-pow((u-.81)/.111,2))
  const v=[u*span,mix(crown,chine,q)+rise,z]
  if(t<.1)v[1]=mix(shell(across(v[0]),station(t))[1],v[1],fade(0,.1,t))
  return v
}
function shoulder(u,t){
  const [,,,edge,y]=hoodSection(t),x=mix(edge,1.14,u)
  const p=shell(u===1?1:across(x),station(t))
  const fair=fade(.822,.633,x)*fade(0,.11,t)
  p[1]=mix(p[1],y+.032*fade(0,.085,x-edge),fair*fade(.785,.68,x))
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
      [1,1,.358-rideDrop,.118],[1,-1,rideDrop-.402,-.185],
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
  // Normals follow a patch, with separate vertices on deliberate creases.
  function patch(material,part,nu,nv,surface,shade=1,opening=null){
    const start=tri.length
    const base=data.length/stride,pts=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const p=surface(i/nu,j/nv)
      // Draw the leading shoulder inboard ahead of the wheel. The
      // splitter stays full width and the tire remains exposed at lock.
      if((part===4||part===5)&&p[2]>1.45){
        const leading=fade(1.60,2.102,p[2])
        const relief=.142+.032*fade(.437,.277,p[1])-.149*fade(.289,.131,p[1])
        const radius=.036*fade(1.45,1.659,p[2])*fade(1.992,1.74,p[2])*fade(.617,.766,p[1])
        p[0]-=(relief*leading+radius)*fade(.753,1.14,p[0])
      }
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
  function forebody(){
    // The chine rolls downward to a low red pressure ramp. Its far side
    // turns back under the overhanging fender, into an actual air passage.
    const lanes=(t,i)=>{
      const [x,y,z]=bonnet(1,t),[b,h,w]=shoulder(0,t)
      const depth=hoodSection(t)[5],open=fade(.002,.053,depth)
      const floor=y-depth*.66,low=h-depth
      const section=[
        [x,y,z,1],
        [x+.007,y-.007,z,.81],
        [x+.011,floor+.005,mix(z,w,.14),.46],
        [mix(x,b,.34),floor-.004,mix(z,w,.28),.52],
        [b+.039*open,min(low,floor)-.016,mix(z,w,.92),.39],
        [b+.073*open,h-depth*.32-.008,w,.38],
        [b+.032*open,h-.013,w,.47],
        [b+.006,h-.012,w,.59],
        [b-.0017,h-.005,w,.9],
        [b,h,w,1]
      ]
      return section[i]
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
    for(const [j,m] of [1,1,1,1,12,12,12,1,1].entries()){
      bridge(m,4,54,t=>lanes(t,j),t=>lanes(t,j+1))
    }
    // Close only the ends of the throat. The sloped return, ceiling and
    // sawn carbon edge remain visible when orbiting around the body.
    for(const t of [0,1])patch(12,4,9,1,(u,v)=>{
      const a=lanes(t,Math.round(9*u))
      return vec(a,vec(lanes(t,0),lanes(t,9),u),v).slice(0,3)
    },.28)
    // A rolled transverse flange separates the raised service cover
    // from the low, fixed center of the nose.
    const chine=u=>bonnet(u,1)
    const fold=(u,v)=>{
      const [x,y,z]=chine(u),a=v*PI*.54
      return [x+.007*(1.-cos(a))*u,y-.016*(1.-cos(a)),z+.022*sin(a),1.-.32*v]
    }
    patch(1,4,32,6,fold)
    const seam=u=>fold(u,1)
    const apron=(u,v)=>{
      const [x,y,z]=seam(u)
      const p=nose(across(x))
      return [x,mix(y-.004,p[1],v)-.009*sin(v*PI),mix(z,p[2],v),.67+.33*fade(.04,.38,v)]
    }
    patch(1,4,32,14,apron)
    bridge(10,4,32,seam,u=>apron(u,0),.52)
    const transition=(u,v)=>{
      const a=apron(1,v),b=shoulder(0,1),p=nose(across(b[0]))
      const q=vec(b,p,v)
      q[1]-=.007*sin(PI*v)
      const r=vec(a,q,u)
      r[1]-=.009*sin(PI*u)*sin(PI*v)
      return r.slice(0,3)
    }
    patch(1,4,7,14,transition)
    patch(1,4,44,14,(u,v)=>{
      const a=shoulder(u,1),b=nose(across(a[0]))
      const p=vec(a,b,v)
      p[1]+=(.007-.014*(1-u))*sin(PI*v)
      return p
    })
    bridge(1,4,7,u=>transition(u,0),u=>vec(chine(1),shoulder(0,1),u))
    // Match the edge loops at the corners. Joining these with a single
    // straight edge leaves a sliver open above the rolled flange.
    const corner=u=>u<6/7?fold(1,u*7/6):apron(1,0)
    bridge(1,4,7,corner,u=>vec(chine(1),apron(1,0),u))
    joint(4,32,u=>apron(u,0),.0033)
    joint(4,48,u=>lanes(u,1),.0035)
    joint(4,54,u=>lanes(u,8),.0033)
    joint(4,48,u=>shoulder(.158,.785*u),.0034)
    joint(4,38,u=>shoulder(.158+.842*u,.785+.033*sin(PI*u)),.0032)
    joint(4,38,u=>shoulder(.158+.842*u,0),.0038)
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
        return [p[0],p[1]-.018+.024*v,p[2],.56+.23*v]
      }
      patch(12,4,8,2,vane)
      rail(11,4,8,u=>vane(u,1),.0025,[0,0,1],.31)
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
    tray(10,.769,.077,.029,()=>2.15,-2.225)
    tray(10,1.134,.080,.025,()=>1.191,-1.198)
    // Air around the wheels. The rolled edge, return, inner wall and
    // skirt share the same circular cut, including the lower opening.
    for(const end of [-1,1]){
      const id=end>0?4:7
      const outer=u=>shell(1,(end>0?mix(13,23,u):mix(7,0,u))/23)
      const cut=z=>{
        const d=abs(z)-1.64
        if(abs(d)<.397)return .38+.384*arc(d/.397)
        return mix(.38,.103,fade(.397,.454,abs(d)))
      }
      const arch=(u,v)=>{
        const [x,y,z]=outer(u),h=cut(z)
        const offset=.036*fade(.43,.102,h)*v
        return [x-.008*v-offset+.014*sin(PI*v),mix(y,h-rolloff(1.132,z),v),z,.98-.38*v]
      }
      patch(1,id,end>0?120:84,12,arch)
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
      const tub=(x,y,z)=>[x,y-rolloff(x,z)-(end>0?.013:0)*fade(.901,.802,x)*fade(.38,.659,y),z]
      patch(6,id,end>0?120:84,8,(u,v)=>{
        const [x,,z]=arch(u,1)
        return tub(mix(x,.864,v),cut(z),z)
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
      const [x,,z]=nose(u)
      return [x,intake(x),mix(2.628,2.464,pow(x/1.14,1.62))-.012*fade(.3,.64,x)]
    }
    const edge=u=>nose(u)
    patch(1,5,60,3,(u,v)=>{
      const [x,y,z]=edge(u)
      return [x,y-.015*v,z+.004*sin(PI*v)-.003*v,.93-.48*v]
    })
    patch(1,5,60,6,(u,v)=>{
      const [x,y,z]=lower(u)
      return [x-.155*fade(.799,1.14,x)*v,y+.016*v+.032*v*v,z+.003*sin(PI*v)-.223*pow(v,1.35),.91*(1-v)+.041]
    })
    patch(6,5,60,5,(u,v)=>{
      const [x,y,z]=lower(u),[,h,w]=edge(u)
      return [x-.155*fade(.799,1.14,x)*(1-v*v*v),mix(y+.045,h-.014,v),mix(z-.221,w-.003,v)-.177*sin(v*PI),.11+.76*v]
    })
    patch(6,5,40,2,(u,v)=>{
      const [x,y,z]=lower(u)
      return [x-.155*fade(.799,1.14,x),mix(.094,y,v),z-.045-.126*(1-v),.16+.08*v]
    })
    patch(5,5,28,3,(u,v)=>{
      const [x,y,z]=lower(u)
      return [x-.155*fade(.799,1.14,x)*v,y-.004*v,z-.264*v,.68-.49*v]
    })
    patch(6,5,24,1,(u,v)=>{
      const [x,y,z]=lower(u)
      return [x,y-.004*v,z-.002]
    },.3)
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
    // Outer cheek steps back behind the dark diagonal knife.
    const cheek=(t,k)=>{
      const [x,y,z]=nose(.91+.09*k)
      return [mix(.913+.091*k,x,t),mix(.098,y,t),mix(2.489-.015*k,z,t)+.008*sin(PI*t)]
    }
    patch(5,5,4,10,(u,v)=>cheek(v,u),.94)
    for(const u of [.118,.758]){
      const [x,y,z]=cheek(u,.58)
      lock(5,[x,y,z+.002],[.26,.11,1],.0081)
    }
    patch(1,5,6,12,(u,v)=>{
      const p=cheek(v,1)
      const q=vec(p,[1.096+.044*v+.014*sin(PI*v),mix(.103,.391,v),2.282],u)
      q[0]+=.014*sin(PI*u)*sin(PI*v)
      return q
    })
    patch(6,5,3,6,(u,v)=>{
      const p=cheek(v,0)
      return [p[0]-.036*u,p[1],p[2]-.25*u]
    },.39)
    patch(6,12,28,1,(u,v)=>{
      const [x,y,z]=led(u)
      return [x,y-.047*v+.005,z+.009-.014*v]
    },.68)
    // The main projector seats in an extruded black gasket. The flange
    // rolls just above the light pipe, not through its luminous face.
    rail(10,12,36,u=>{const [x,y,z]=led(u);return [x,y+.001,z+.011]},.0145)
    rail(7,12,36,u=>{const [x,y,z]=led(u);return [x,y,z+.024]},.0085)
    // The return sits under the upper lip, with a black inner casing.
    const wrap=u=>[1.015-.09*u,.383+.013*sin(PI*u)-.004*u,2.327-.17*u]
    rail(7,12,24,wrap,.009,[0,1,0])
    patch(7,12,16,10,(u,v)=>{
      const x=sin(v*PI)*cos(u*TAU),z=sin(v*PI)*sin(u*TAU)
      return [1.012+.009*x-.004*z,.385+.009*cos(v*PI)-.016*z-.013*z*z,2.327+.022*z]
    })
    patch(6,12,12,1,(u,v)=>[.902,.353+(.059-.026*fade(.72,1,u))*v,2.14+.205*u],.27)
    patch(1,12,6,1,(u,v)=>[.912+.094*u,.366+.059*v,2.14+.006*sin(v*PI)],.83)
    for(const y of [.371,.413])patch(1,12,16,3,(u,v)=>{
      const x=.912+(.098-.008*u)*v,h=y<.4?.037*pow(v,1.30)*fade(.592,.396,u):0
      return [x,y+h,2.14+.216*u]
    },.59)
    rail(1,5,45,u=>{
      const p=lower(.911*u)
      return [p[0],p[1]+.002,p[2]+.001]
    },.004)
    rail(5,10,40,u=>[1.11*u,.099,frontFloor(1.11*u)+.002],.004)
    patch(1,5,15,6,(u,v)=>{
      const z=mix(2.074,2.461,u)
      return [mix(1.108,1.044,u)-.059*v,.105+.035*v+.019*sin(v*PI),z-.015*v]
    },.88)
    for(let i=0;i<4;i++){
      patch(7,12,6,2,(u,v)=>{
        const [x,y,z]=led(.417+.121*i+(.091+.006*i)*u)
        return [x,y-.039+(.019+.002*i)*v,z+.013-.001*pow(2*v-1,2),1,1]
      })
    }
  }
  function sidepods(){
    // Roll the shoulder in under the upper bar, then project the lower
    // blade out again. The dark passage has a curved red inner wall.
    const lip=u=>shell(1,mix(7,13,u)/23)
    const section=(u,v)=>{
      const [x,y,z]=lip(u),f=fade(1.136,.66,abs(z))
      const q=[
        [x,y,z,1],
        [x+.006,y-.019,z,.88],
        [x-.137*f,mix(y-.043,.571,f),z,.25],
        [x-.151*f,mix(y-.066,.554,f),z,.12],
        [mix(x,1.084,f),.533+.019*(1-f),z,.68],
        [1.126,.526+.025*(1-f),z,.94],
        [1.126,.513+.026*(1-f),z,.62],
        [.738,.456,z,.14]
      ]
      return q[v]
    }
    for(let j=0;j<7;j++){
      bridge(j===6?6:1,6,36,u=>section(u,j),u=>section(u,j+1))
    }
    // Side returns have a genuinely cut profile. The opening widens
    // toward the top of the duct and tucks into the rear wheel housing.
    const limits=(i,v)=>i===0?-.951+.209*v+.217*pow(v,2.8):1.126-.061*v-.095*pow(v,7)
    for(let i=0;i<2;i++){
      const cheek=(u,v)=>{
        const z=mix(i?1.10:-1.10,limits(i,v),u)
        return [1.126-.027*(1-v)+.017*sin(u*PI)*sin(v*PI),mix(.098,.539,v),z,.59+.31*v]
      }
      patch(1,6,5,15,cheek)
      patch(6,6,4,15,(u,v)=>{
        const p=cheek(1,v)
        return [mix(p[0],.717,u),p[1]-.039*u*v,p[2]+(i?1:-1)*.086*u,.46-.35*u]
      })
    }
    patch(6,6,28,6,(u,v)=>[.731,mix(.097,.494,v),mix(-1.13,1.122,u)],.105)
    patch(1,6,26,8,(u,v)=>{
      const z=mix(-.907,.642,u)
      return [.769+.169*sin(u*PI)*(1-v),.105+(.401*arc(u)*pow(1-u,.4))*v,z,.058+.55*pow(1-v,1.6)*sin(u*PI)]
    })
    rail(5,6,20,u=>[1.128,.105,mix(-1.153,1.154,u)],.006,[0,1,0])
    joint(6,36,u=>section(u,0),.0044)
    joint(6,36,u=>section(u,4),.0041)
    for(const z of [-.834,.04,.918])lock(10,[1.129,.098,z],[1,.45,0],.0076)
    for(const u of [.204,.851]){
      const [x,y,z]=section(u,5)
      lock(6,[x,y-.001,z],[1,.26,0],.0095)
    }
    rail(1,6,36,u=>section(u,5),.007,[0,1,0])
    rail(5,6,24,u=>[.77+.168*sin(u*PI),.118,mix(-.907,.642,u)],.011,[0,1,0])
    rail(1,6,28,u=>{
      const [x,y,z]=lip(u)
      return [x-.012,y+.002,z]
    },.005,[0,1,0])
  }
  function canopy(){
    const center=curve([
      [-2.33,.77,.712,.47],[-1.96,.831,.712,.498],[-1.61,.878,.708,.527],
      [-1.27,.929,.708,.545],[-.99,.983,.703,.561],[-.74,1.035,.693,.569],
      [-.47,1.047,.691,.575],[-.23,1.059,.677,.57],[-.016,1.058,.674,.565],
      [.21,1.046,.666,.562],[.47,1.018,.663,.553],[.71,.969,.657,.537],
      [.923,.899,.650,.527],[1.127,.797,.643,.512],[1.43,.621,.623,.493]
    ])
    function skin(u,z){
      let a=0,b=1
      for(let k=0;k<13;k++){
        const m=(a+b)/2
        if(center(m)[0]<z)a=m
        else b=m
      }
      const [,roof,base,r]=center((a+b)*.5)
      return [r*u,mix(base,roof,pow(max(0,1-pow(u,2.375)),.595)),z]
    }
    // Rounded trailing window cut and a rolled black seal. The painted
    // continuation and glass share the curve even at the shoulder.
    const trailing=u=>-.256+.777*pow(u,6.15)-.096*sin(PI*u)
    const glass=(u,v)=>{
      const s=u*.973
      const a=trailing(u),b=1.425-.253*pow(u,2.97)
      const p=skin(s,mix(a,b,v))
      p[1]+=.008*(1.-pow(u,4))*sin(PI*v)-.067*pow(v,5.7)
      return p
    }
    patch(2,2,38,38,glass)
    patch(1,1,38,28,(u,v)=>skin(u*.973,mix(-2.335,trailing(u),v)))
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
    const jointLine=u=>skin(.928,mix(-2.237,trailing(.928/.973),u))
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
    const duct=curve([[-2.303,.773,.724,.145],[-1.923,.869,.784,.165],[-1.449,.968,.859,.17],
      [-1.087,1.065,.902,.168],[-.854,1.112,.964,.16],[-.56,1.154,.999,.158],
      [-.296,1.152,.992,.148],[-.11,1.155,1.009,.151],[-.015,1.149,1.031,.144]])
    const ring=(a,b,s=1)=>{
      const [z,h,l,w]=duct(b),t=(a-.5)*PI
      const sqr=x=>Math.sign(x)*pow(abs(x),.55)
      return [w*s*sqr(cos(t)),(l+h)*.5+(h-l)*.5*s*sqr(sin(t)),z]
    }
    patch(1,3,14,12,(u,v)=>ring(u,(v*5+3)/8))
    patch(13,3,14,8,(u,v)=>ring(.5+u*.5,3*v/8),.23)
    patch(1,3,6,8,(u,v)=>ring(.4+u*.25,3*v/8))
    patch(1,3,16,2,(u,v)=>ring(u,1,.78+.22*v))
    patch(6,3,16,5,(u,v)=>ring(u,.901+.099*v,.78),.21)
    patch(6,3,16,2,(u,v)=>ring(u,.901,.78*v),.023)
    rail(1,3,18,u=>ring(u,1,.925),.004)
    rail(10,3,18,u=>ring(u,1,.779),.0045)
    joint(3,24,u=>ring(.789,.412+.555*u),.0037)
    // Reverse rake louvers vent the engine bay into the low-pressure
    // area behind the intake. The louvers end in a pressed center rib.
    for(let i=0;i<6;i++){
      const vane=(u,v)=>{
        const p=ring(.643+.352*u,.055+.047*i+.026*v,1.014)
        return [p[0],p[1]+.003+.018*v,p[2],.5+.45*v]
      }
      patch(12,3,10,3,vane)
      rail(12,3,12,u=>vane(u,1),.0048,[0,0,1])
    }
    rail(12,3,28,u=>ring(.986,.055+.263*u,1.26),.006,[1,0,0])
    joint(3,24,u=>ring(.616,.035+.319*u),.0042)
  }
  function tail(){
    const point=(u,v)=>{
      const p=shell(u,0),x=p[0]
      const flank=fade(.98,1.14,x)
      return [x*(1-.026*v),mix(p[1],.462-.102*pow(x/1.14,3),v),mix(p[2],-2.407+.135*pow(x/1.14,2),v)-.047*sin(PI*v)+.044*flank+.11*fade(.91,1.005,x)*(fade(.475,.19,v)-1+v),.98-.54*v]
    }
    patch(1,8,45,8,point)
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
    patch(6,8,36,4,(u,v)=>{
      const [x,y,z]=point(u,1)
      return [x,mix(y,.144,v),z+.156*v,.24-.13*v]
    })
    patch(1,8,3,6,(u,v)=>{
      const [x,y,z]=point(1,v)
      return [mix(x,1.114,u),y,mix(z,-2.279,u)]
    })
    patch(1,8,3,8,(u,v)=>{
      const p=point(1,1)
      return [mix(p[0],1.102,u),mix(p[1],.162,v),mix(p[2],-2.056,u)]
    })
    const bank=u=>{
      const [x,y,z]=rearLED(u)
      return [x,y+.032*pow(u,10),z-.003]
    }
    // The lower strip is recessed into the outer upturn.
    patch(6,13,30,2,(u,v)=>{
      const [x,y,z]=bank(u)
      return [x,y+.018-.069*v,z+.004]
    },.48)
    patch(1,8,30,2,(u,v)=>{
      const [x,y,z]=bank(u)
      return [x,y+.016+.019*v,z+.004+(.161-.132*fade(.888,.974,x))*v]
    })
    for(let i=0;i<2;i++){
      rail(8,13,36,u=>{
        const [x,y,z]=bank(u)
        return [x-(.018-.015*pow(u,6))*i,y-.032*i-.066*pow(u,22),z-.006-.018*i*pow(u,14)]
      },.0087)
    }
    rail(8,13,6,u=>{const [x,y,z]=bank(0);return [x-.018*u,y-.032*u,z-.006]},.0087)
    // The outboard light pipe returns into the endplate recess. A
    // dark housing joins it to the back of the trailing fairing.
    patch(6,13,4,4,(u,v)=>[.946+.014*u,.628+.154*v,-2.326+.112*u],.43)
    const turnback=curve([
      [.995,.615,-2.372],[1.004,.712,-2.355],[1.001,.699,-2.325],
      [.993,.655,-2.298],[.975,.712,-2.293],[.963,.769,-2.258]
    ])
    rail(8,13,30,turnback,.0095,[1,0,0])
    const diffuser=(x,v)=>[x,mix(.088,.212+.18*fade(.128,.434,x),v),mix(-1.991,-2.407+.052*pow(x,4),v)]
    patch(5,11,24,3,(u,v)=>diffuser(1.062*u,v),.41)
    for(const x of [.10,.29,.48,.71,.96])patch(5,11,3,2,(u,v)=>{
      const p=diffuser(x,u)
      return [x,mix(.081,p[1],v),p[2]]
    },.53)
    rail(1,8,28,u=>diffuser(.885*u,1),.014)
    // A cambered rear plane seated into swept endplates. The outside
    // plate rolls into the rear fender, with a dark return underneath.
    const wing=(u,v,i)=>[1.104*u,1.127+.025*sin(v*PI)-.042*v-.017*i+.016*u*u,mix(-2.414,-2.09,v)]
    for(let i=0;i<2;i++)patch(i?5:1,9,12,8,(u,v)=>wing(u,v,i))
    for(let j=0;j<2;j++){
      patch(1,9,12,1,(u,v)=>wing(u,j,v))
      rail(1,9,24,u=>wing(u,j,.38),.0068,[0,1,0])
    }
    const edge=curve([[-1.766,.792,.762],[-1.912,.841,.768],[-2.056,1.029,.535],[-2.168,1.158,.235],[-2.265,1.178,.637],[-2.314,1.18,.81],[-2.477,1.183,.803]])
    const fin=(u,v,t)=>{
      const [z,hi,lo]=edge(u)
      return [1.114-.036*t-.021*pow(v,3)+.017*sin(v*PI),mix(lo,hi,v),z+.017*(1-v)]
    }
    for(let i=0;i<2;i++){
      patch(1,9,24,6,(u,v)=>fin(u,v,i),i?.61:1)
      patch(1,9,24,2,(u,v)=>fin(u,i,v))
      patch(1,9,6,2,(u,v)=>fin(i,u,v))
    }
    rail(1,9,26,u=>fin(u,1,.22),.006,[1,0,0])
    for(const u of [.623,.796,.919]){
      const [x,y,z]=fin(u,u<.79?.935:.819,0)
      lock(9,[x,y,z],[1,.09,0],.0105)
    }
    joint(9,14,u=>fin(.196+.296*u,.41-.055*sin(PI*u),0),.0036,[1,0,0])
    const pylon=(u,v,i)=>{
      const foot=.061*pow(1-v,5)
      const x=.515+.023*i+(.5-i)*(-.018*pow(1-v,4))
      const z=mix(-2.281,-2.122,u)
      const seat=wing(x/1.104,(z+2.414)/.324,.61)[1]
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
    for(const t of [.462,.793])panelLock(9,(u,v)=>wing(u,v,0),.477,t,.011)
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
    lathe(3,[[.855,.32,.44],[.859,.345,.63],[.875,.363,.71],[.910,.378,.82],[.943,.380,.89],[1.017,.380,.93],[1.058,.377,.95],[1.095,.362,1.03],[1.115,.344,1.07],[1.122,.323,.9],[1.125,.311,.91],[1.119,.302,.76],[1.119,.294,.51]])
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
    patch(10,id,3,2,(u,v)=>tick(.493+.057*u,mix(.302,.336,v),1.129-.005*v))
    patch(10,id,2,2,(u,v)=>tick(.572+.016*u,mix(.305,.324,v),1.127))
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
   // Molded rubber sidewall witness marks carry a little more chalk.
   if(autoPart>=14)c+=vec3(.17,.166,.144)*fill*autoMask.y;
 }else if(kind==11){
   float brushing=.82+.36*n(p*480.);
   float shine=.052+.133*fill+.52*spec+.18*edge+.48*source;
   c=brushing*(vec3(.93,.94,.98)*shine+env*(.25+.64*edge));
 }else if(kind==12){
   vec2 uv=vec2(p.x-p.z,p.y+.36*(p.x+p.z))*191.;
   vec2 band=vec2(uv.x+uv.y,uv.x-uv.y);
   float cut=1.-smoothstep(.2,1.,length(fwidth(band)));
   float twill=.85+.15*cut*sin(6.283*band.x)*sin(3.1416*band.y);
   c=vec3(.009,.0095,.012)*twill*(fill+.72*edge)+env*(.018+.034*edge);
   c+=vec3(.056,.052,.049)*twill*(spec+.34*source);
   if(autoPart==4){
     float vane=(1.-smoothstep(.57,.74,abs(p.x)))*smoothstep(.23,.69,ao);
     c+=vec3(.117,.055,.053)*vane*(.16+.53*edge+fill*.23);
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
 float overheadLight=smoothstep(.099,.153,eyeDir.y)*smoothstep(.771,.902,eyeDir.x);
 float outer=H.x+3.771;
 float diagonal=H.x+2.04-.381*H.y;
 float forward=smoothstep(.625,.902,dot(eyeDir,carBasis()[2]));
 if(!glass){
   outer-=1.04*smoothstep(1.35,1.652,p.z);
   diagonal-=.285*smoothstep(1.323,1.606,p.z);
 }
 float d=mix(H.x+3.46-.049*H.y,mix(diagonal,outer,edge),forward);
 vec2 corner=abs(vec2(H.x+.133*(H.y-4.85)+.134*smoothstep(4.45,6.23,H.y),H.y)-vec2(1.951,4.857))-vec2(2.69,2.36);
 float frame=length(max(vec2(0.),corner))-.727;
 float w=glass?.049:.064;
 float rail=stripe(d,w)+.026*stripe(d,w*2.49);
 float beam=mix(rail,stripe(frame,.063)+.024*stripe(frame,.15),overheadLight*forward);
 float end=smoothstep(-8.61,-3.71,H.y)*(1.-smoothstep(8.26,9.61,H.y));
 return beam*end*smoothstep(.09,.23,R.y)*mix(.26,1.,forward);
}
vec3 canopyLight(vec3 p,vec3 V){
 float q=p.x/.563;
 float slant=.555*(p.z+.15);
 vec3 enamel=normalize(carBasis()*vec3(.69*q/(sqrt(max(.06,1.-q*q))),1.,slant));
 vec3 R=reflect(-V,enamel);
 float edge=pow(1.-sat(dot(enamel,V)),6.);
 float crown=smoothstep(.32,.72,abs(q));
 float secondary=stripe(R.x+.738+.131*R.z,.0029);
 float arc=stripe(abs(q)-.752+.012*(p.z+.14)*(p.z+.14)+.013*R.y,.006);
 float shimmer=.76+.48*n(p*56.)+.29*n(p*35.);
 float strip=gantry(p,V,true)*(5.1-4.48*crown)+.091*secondary;
 return vec3(.92,.95,1.)*(shimmer*strip*smoothstep(.045,.22,R.y)+.041*edge+
       1.63*arc*smoothstep(.16,.67,abs(q))*smoothstep(.63,.89,p.y)*(1.-smoothstep(.76,1.09,p.z))*smoothstep(.69,.945,R.y));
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
 float line=sin(flow.x*223.+1.7*n(vec3(flow*vec2(31.,7.),run)));
 float trail=exp(-sq(line*8.))*n(vec3(flow.x*112.,flow.y*10.+run*9.,4.));
 float seal=glass?1.-smoothstep(.017,.082,abs(p.y-.708)):.0;
 water=amount*(bead+.38*trail*(glass?1.:.28)+.085*seal);
 vec3 perturb=carBasis()*vec3(q.x,q.y,-q.y*.57);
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
 float pixelSpan=max(length(dFdx(p)),length(dFdy(p)));
 float detail=1.-smoothstep(.002,.018,pixelSpan);
 vec3 local=carBasis()*vec3(n(p*103.+.67)-.5,n(p*127.+8.)-.5,n(p*99.-4.)-.5);
 vec3 finish=normalize(N+local*(.004+.022*detail));
 vec3 q=reflect(-V,finish);
 float dotV=sat(dot(finish,V));
 float wet=sat(water*3.);
 float fresnel=.043+.53*pow(1.-dotV,5.);
 float gloss=mix(.0025,.0011,wet)+.002*n(p*53.);
 vec3 reflection=softbox(q,gloss)+.4*panels(autoWorld,q);
 // Pigment remains in the shadows. Oriented metallic flakes scatter
 // more broadly and transmit red through two passes of tinted binder.
 vec3 flakeN=normalize(N+local*(.08+.11*detail));
 vec3 flakeR=reflect(-V,flakeN);
 float grain=n(p*301.+2.);
 vec3 flake=softbox(flakeR,.155)+panels(autoWorld,flakeR);
 float illumination=sat(dot(N,normalize(vec3(.33,.84,.47))));
 float top=sat(N.y);
 float shaping=.18+.82*smoothstep(-.31,.82,top);
 float floorOcclusion=smoothstep(.053,.45,p.y);
 float pigment=.005+.033*illumination+.013*top;
 vec3 base=vec3(1.,.002,.005)*pigment*shaping;
 float face=pow(sat(dot(flakeR,normalize(vec3(-.48,.59,-.68)))),6.);
 vec3 metallic=vec3(.413,.0023,.0056)*(.009+.214*face+.231*flake)*(.65+.73*grain);
 vec3 undercoat=(base+metallic)*(.49+.51*floorOcclusion)*(1.-fresnel);
 float spark=smoothstep(.723,.95,grain)*detail;
 undercoat+=vec3(.41,.118,.112)*spark*(.07+.5*face+.81*flake.r);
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
 // The sharply rolled shoulders catch narrow linear sources. Smooth
 // their longitudinal normal separately to keep the reflected gantry
 // continuous between tessellated sections of the compound curve.
 float x=abs(p.x),z=abs(p.z);
 float raised=smoothstep(.23,.64,N.y);
 float bend=x-1.016+.112*(z-1.58);
 float coverage=smoothstep(.79,.923,x)*raised*smoothstep(1.06,1.32,z)*(1.-smoothstep(2.18,2.36,z));
 vec3 rollN=normalize(carBasis()*vec3(4.7*bend*sign(p.x),1.,.61*(z-1.53)*sign(p.z))+.024*local);
 vec3 rollR=reflect(-V,rollN);
 float lit=abs(rollR.x+.092*rollR.z);
 float strip=lightRibbon(lit-.431,.012,.004)+.05*lightRibbon(lit-.41,.044,.021);
 strip*=.31+.69*smoothstep(-.32,.71,rollR.y);
 vec3 rolled=vec3(.28,.012,.023)*strip*coverage*(.49+grain);
 float edge=lightRibbon(bend+.025*sign(p.x)*rollR.x,.0044,.001);
 rolled+=vec3(2.45,1.23,1.27)*edge*coverage*(.22+.78*smoothstep(-.54,.79,q.y));

 float shoulder=lightRibbon(q.y-.39-.086*q.x,.019,.011);
 float grazing=1.-pow(dotV,.62);
 vec3 line=vec3(.76,.15,.14)*shoulder*smoothstep(.74,1.,x)*grazing;
 vec3 fine=vec3(.139,.049,.048)*smoothstep(.72,.96,grain)*(1.39*detail+.17)*raised;
 float glint=lightRibbon(q.x+.27*q.z+.473,.0031,.0013)*flag(q.z,-.79,.115,.087);
 vec3 header=vec3(.29,.18,.19)*glint*raised*(.54+grain)*flag(p.x,0.,.25,.11);
 // The lower half of the car reflects dark paving. A separate strip
 // on the pit wall rolls across the high belt and the trailing edge.
 float ledge=smoothstep(.47,.71,x)*smoothstep(.31,.54,p.y);
 float wallStripe=lightRibbon(q.y+.066*q.x-.613,.008,.003)*flag(p.z,.0,.94,.48);
 float soffit=smoothstep(-.21,.24,q.y)*smoothstep(.26,.64,q.z);
 vec3 rail=vec3(.41,.135,.142)*wallStripe*ledge+vec3(.109,.003,.005)*soffit;
 float cove=1.-.47*flag(q.x,-.621,.071,.16)*flag(q.y,.284,.153,.19);
 float fender=smoothstep(.49,.76,x)*smoothstep(.87,1.45,z);
 vec3 color=undercoat*cove+reflector*fresnel*(1.-.61*fender)+belt+collar+rolled+line+fine+header+rail;
 // Reflections on the rolled return of the central service cover.
 // Use the actual panel break as the center of the bevel. The brightest
 // part of that arc moves between its two edges with the reflected ray.
 float bonnet=smoothstep(1.21,1.52,p.z)*(1.-smoothstep(2.2,2.28,p.z));
 float crown=x-.48+.301*(p.z-1.43)-.019*q.x*sign(p.x);
 float angleCoat=smoothstep(.08,.87,-q.z);
 float glossEdge=lightRibbon(crown,.0046,.0012)+.044*lightRibbon(crown,.038,.009);
 float sheen=angleCoat*(.21+.68*raised);
 float sparkle=.39+1.12*grain;
 vec3 edgeLight=vec3(1.,.82,.83);
 color+=edgeLight*glossEdge*bonnet*sheen*sparkle;
 float front=p.z-2.23+.07*smoothstep(.0,.36,x)-.018*q.z;
 float returnGlint=lightRibbon(front,.005,.0011)*flag(x,0.,.186,.076);
 color+=vec3(1.,.67,.66)*returnGlint*(.31+.73*smoothstep(.13,.87,q.y))*sparkle;
 // The dark face of the airbox resolves between two lit flanges.
 float roof=flag(p.z,-.24,.66,.53)*smoothstep(.73,.94,p.y);
 float railLine=p.y-.924-.074*p.z+.053*sq(p.z)-.024*q.y;
 color+=vec3(1.,.57,.49)*roof*lightRibbon(railLine,.006,.0021)*smoothstep(.19,.46,x);
 if(autoPart==3||autoPart==9){
    float lip=p.y-1.119+.14*(p.z+2.41)-.016*x*x;
    color+=vec3(1.53,.65,.58)*lightRibbon(lip-.007*q.z,.006,.001)*(.14+.68*grazing);
    color+=vec3(.8,.43,.42)*lightRibbon(q.y-.18-.24*q.z,.018,.012);
 }
 // A long diffuser just over the pit guardrail. It picks up the
 // shoulder and leaves a fine bright break above the side air intake.
 float flap=p.y-.535-.015*q.y+.052*sq(p.z+.17);
 float flank=smoothstep(.76,.982,x)*flag(p.z,.016,.81,.62);
 float band=lightRibbon(flap,.006,.002)+.174*lightRibbon(flap,.045,.017);
 color+=vec3(.85,.21,.18)*flank*band*(.62+.74*grain);
 float returnArc=p.y-.744-.106*p.z+.045*sq(p.z)+.071*q.x;
 float spine=flag(p.z,-.849,.45,.45)*flag(x,.531,.12,.27);
 color+=vec3(.95,.49,.48)*spine*(lightRibbon(returnArc,.009,.003)+.18*lightRibbon(returnArc,.071,.025));
 float fill=flag(q.x,-.29,.131,.1)*flag(q.y,.57,.036,.067)*flag(q.z,-.697,.081,.192);
 color+=vec3(.039,.029,.035)*fill*bonnet*raised;
 // A second white strip crosses the lower shoulder of the clamshell.
 // The panel narrows into the nose. Its rolled edge faces outward and
 // catches the light only between the duct and the lamp recess.
 float channel=flag(x,.488,.094,.062)*flag(p.z,2.166,.104,.094)*raised;
 float arc=p.y-.328*x-.314+.018*(q.y-.58)-.038*(q.x*sign(p.x)+.49);
 color.r*=1.-.196*bonnet*raised*flag(x,0.,.48,.16);
 float returnLine=1.39*lightRibbon(arc,.0054,.0015)+.071*lightRibbon(arc,.022,.003);
 // The shallow fold on the top of the hatch catches the same
 // softbox as the narrow return under the rolled panel joint.
 float fold=p.y-.191*x-.409+.013*(q.x*sign(p.x)+.39)-.006*(q.y-.6);
 float faceGlint=flag(p.z,1.93,.068,.088)*flag(x,.283,.051,.077);
 color+=vec3(1.,.79,.78)*lightRibbon(fold,.0046,.0016)*faceGlint
     *smoothstep(.35,.68,-q.z)*(.49+.78*grain);
 color+=vec3(.98,1.,1.)*returnLine*channel*smoothstep(.03,.71,-q.z)*(.42+grain);
 float lampLip=smoothstep(.049,.243,x)*flag(p.z,2.412,.129,.178);
 float intake=lightRibbon(p.y-.281+.033*q.y-.053*sq(x),.008,.003);
 float cheek=flag(p.y,.153,.065,.093)*smoothstep(.702,.913,x);
 color+=vec3(.19,.006,.008)*lampLip*(2.1*intake+cheek*(.58+.43*grain));
 float nose=smoothstep(2.12,2.51,p.z)*smoothstep(.15,.44,p.y);
 color+=vec3(.215,.002,.003)*nose*(.57+.52*grain);
 float crease=p.z-2.671+.412*x+.059*q.x;
 color+=vec3(.47,.21,.19)*lightRibbon(crease,.008,.002)*nose*raised;
 // Shade the lower face of the sill against the carbon undertray.
 color*=.36+.64*smoothstep(.083,.339,p.y);
 color.gb*=mix(.66,.245,fender)+mix(.34,.755,fender)*smoothstep(.006,.153,color.g);
 color.r*=1.+.28*smoothstep(.66,.86,x)*smoothstep(.36,.69,p.y);
 float frontGlass=smoothstep(.62,.861,dot(V,carBasis()[2]));
 float cowl=smoothstep(1.21,1.43,p.z)*(1.-smoothstep(1.91,2.063,p.z))*flag(p.x,0.,.275,.123);
 float pilot=gantry(p,V,false);
 float high=smoothstep(.071,.129,V.y)*smoothstep(.771,.912,V.x);
 pilot*=1.-high*smoothstep(1.457,1.719,p.z);
 pilot*=1.-.85*high*smoothstep(-.13,.245,p.x);
 color+=vec3(1.785,1.728,1.801)*pilot*cowl*frontGlass*(.59+.98*grain);
 return color*ao;
}


void main(){
 if(pass==5){pixel=vec4(1.,float(autoFinish),float(autoPart),255.)/255.;return;}
 if(pass==6){pixel=vec4(0.,0.,0.,1.);return;}
 vec3 V=normalize(camera()-autoWorld);
 vec3 N=normalize(autoNormal);
 if(dot(N,V)<0.)N=-N;
 float ao=autoMask.x;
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
     if(directed==0){
       float high=pow(sat(dot(normal,normalize(V+vec3(-.35,.86,.18)))),6.);
       c+=vec3(.58,.76,.97)*(.009+.025*high)*(.45+.55*sat(normal.y));
       c+=vec3(.59,.77,1.)*(.092+.27*high)*water*water;
     }
   }else{
     c=automotive(p,normal,V,ao,water);
   }
   c+=vec3(.91,.93,1.)*((glass?.064:.149)*water*water+.002*water)*(.28+.72*grain)*ao;
 }else if(autoFinish>=10){
   c=hardware(autoFinish,p,N,V,R,env,ao);
 }else if(autoFinish==7){
   c=vec3(.81,.912,1.)*(autoMask.y>.5?.0004+lamp*1.46:3.78+lamp*1.36);
 }else if(autoFinish==8){
   c=vec3(5.9,.23,.21)*(1.+2.*brake);
 }else{
   float ambient=.23+.65*key+.12*sat(N.y);
   bool wheel=autoPart>=14;
   if(autoFinish==3){
     float ridges=.81+.19*cos((x-.817)*661.);
     float tread=1.-.46*pow(abs(cos((x-.778)*52.)),21.);
     c=vec3(.007,.004,.0045)*(.33+.71*ambient)*ridges*tread+env*(.004+.008*rim);
     c+=vec3(.033,.022,.023)*pow(sat(dot(R,normalize(vec3(.05,.91,.21)))),5.);
     c+=vec3(.019,.013,.014)*smoothstep(.36,.75,y)*pow(sat(N.y),1.8);
   }else if(autoFinish==4){
     vec2 a=vec2(y-.38,z-(autoPart<16?1.64:-1.64));
     float radius=length(a)*(.38/${rollingRadius});
     float angle=atan(a.y,a.x);
     // The radial brushing rotates with the disc. Its sector of reflected
     // light stays aligned with the overhead strip as the spokes turn.
     vec2 radial=turn(wheelSpin[autoPart-14])*normalize(a);
     vec2 keyDirection=normalize(vec2(.94,.12+.47*R.z));
     float band=pow(sat(dot(radial,keyDirection)),16.);
     float lathe=.71+.29*n(vec3(radius*397.,.08*angle,1.7));
     float fan=pow(abs(dot(radial,keyDirection)),24.);
     float carbon=.88+.12*cos(13.*angle+7.*radius);
     c=vec3(.011,.007,.01)*(.47+ambient)*carbon+env*(.027+.034*rim);
     c+=vec3(.061,.061,.067)*band*(1.-smoothstep(.249,.292,radius))*carbon;
     c+=vec3(.108,.105,.109)*fan*lathe*smoothstep(.192,.237,radius);
     c+=vec3(.41,.39,.38)*stripe(radius-.279,.0028)*lathe*(.024+fan);
     float edge=stripe(radius-.287,.0026);
     c+=vec3(.206,.031,.037)*edge*(.26+.74*rim);
     c+=vec3(.089,.073,.078)*stripe(radius-.296,.0032)*smoothstep(-.44,.87,radial.x);
   }else if(autoFinish==6){
     c=vec3(.006,.0031,.0034)*(.71+.43*ambient)+env*.0029;
     if(autoPart==5){
       c+=vec3(.021,.0005,.0008)*exp(-sq((y-.142)*16.));
       c+=vec3(.013,.013,.017)*smoothstep(.17,.39,y)*(.44+.56*sq(cos(342.*x)));
     }
     if(autoPart==12){
       float lens=exp(-sq((y-.332-.115*(x-.44))*97.));
       c+=vec3(.13,.14,.15)*lens*smoothstep(2.30,2.41,z);
     }
   }else if(autoFinish==9){
     c=(wheel?vec3(.037,.001,.002):vec3(.043,.045,.047))*ambient+env*.137;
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
   if(wheel)c*=.33+.67*smoothstep(.035,.37,y);
   c*=ao;
 }
 if(pass==2&&autoFinish!=7&&autoFinish!=8)c=.12*c+vec3(.26,.52,1.)*water*2.3;
 pixel=vec4(film(c),1.);
}`

export function carLayer(gl,scene,lighting){
  const {vertices,indices}=assemble()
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
  const main=upload(vertices)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER,null)
  let wire
  return {
    vertex:scene+carVertex,fragment:scene+lighting+carFragment,reflect:true,
    draw(gl,small,pass){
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
