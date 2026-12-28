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
const led=t=>[mix(.447,1.014,t),mix(.322,.39,t)+.002*sin(PI*t),mix(2.521,2.305,t)-.008*sin(PI*t)-.017*pow(1-t,4)]
const rearLED=t=>[mix(.288,.999,t),mix(.75,.719,t)+.014*sin(PI*t)-.039*pow(t,20),mix(-2.458,-2.353,t)-.024*sin(PI*t)]
const width=z=>1.14-.193*fade(1.16,.62,abs(z))
const frontFloor=x=>2.69-.185*pow(x/1.046,2.3)-.123*fade(1.028,1.136,x)
const intake=x=>.261-.141*fade(.346,.734,x)
function shell(u,v){
  const s=top(v),w=u*15
  const z=mix(s[0],sample(front,w),clamp(v*23-22))
  const x=sample(beam,w)
  const trough=.052*fade(.74,1.06,z)*fade(2.11,1.32,z)*fade(.744,.512,x)
  const channel=x-.385+.119*(z-1.79)
  const crease=.056*fade(1.17,1.53,z)*fade(2.40,2.13,z)*Math.exp(-pow(channel/.077,2))
  const shoulder=.021*fade(1.365,1.71,z)*fade(2.44,2.13,z)*Math.exp(-pow((channel-.145)/.042,2))
  const arch=(.035+.006*fade(1.10,.999,x)+.017*fade(.99,.782,x))*fade(.645,.783,x)*fade(1.18,1.52,z)*fade(2.11,1.81,z)
  return [x-(1.14-width(z))*fade(.48,1.14,x),sample(s.slice(1),w)-trough-crease+shoulder-arch,z]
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
    const planes=[[0,sign,.914],[2,1,2.232],[2,-1,-2.393],
      [1,1,.374-rideDrop,.063],[1,-1,rideDrop-.405,-.04],
      [1,1,.396-rideDrop,.41],[1,-1,rideDrop-.398,.42]]
    const at=(i,j)=>data[i*stride+j]
    let poly=[a,b,c]
    for(const [axis,scale,bound,slope=0] of planes){
      const distance=i=>at(i,axis)*scale-bound+slope*(at(i,2)-(abs(slope)>.3?2.221:2.31))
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
  function patch(material,part,nu,nv,surface,shade=1){
    const start=tri.length
    const base=data.length/stride,pts=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const p=surface(i/nu,j/nv)
      // Round the outer shoulders of the headlamp recess into the arch.
      if((part===4||part===5)&&p[2]>2.09)
        p[0]-=.074*fade(.94,1.14,p[0])*fade(2.09,2.28,p[2])*fade(.156,.39,p[1])
      p[0]*=sign
      pts.push(p)
    }
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const a=j*(nu+1)+i,p=pts[a]
      const radius=nu===45&&material===1&&part!==8?3:1
      const dx=minus(pts[a+min(nu-i,radius)],pts[a-min(i,radius)])
      const dy=minus(pts[a+min(nv-j,radius)*(nu+1)],pts[a-min(j,radius)*(nu+1)])
      const n=unit(cross(dx,dy))
      if(!n.some(Boolean))n[1]=1
      data.push(p[0],p[1]-rideDrop,p[2],...n,material,part,p[3]??shade,p[4]??0)
      if(i<nu&&j<nv){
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
  function tray(id,radius,bottom,thick,outline,end){
    const p=(u,v,h)=>[u*radius,bottom+thick*h,mix(outline(u*radius),end,v)]
    for(let h=0;h<2;h++)patch(5,id,28,1,(u,v)=>p(u,v,h),.72)
    for(let i=0;i<2;i++)patch(5,id,28,1,(u,v)=>p(u,i,v),.9)
    patch(5,id,1,1,(u,v)=>p(1,u,v),.75)
  }
  function hull(){
    // The three bands share identical samples at section boundaries.
    for(const [i,j,id] of [[0,7,7],[7,13,6],[13,23,4]]){
      patch(1,id,45,(j-i)*4,(u,v)=>{
        const p=shell(u,mix(i,j,v)/23)
        p[3]=1-.43*fade(.72,.50,p[0])*fade(1.43,1.09,p[2])-.18*fade(.76,.55,p[0])*fade(-.9,-1.26,p[2])
        return p
      })
    }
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
        if(abs(d)<.364)return .38+.364*arc(d/.364)
        return mix(.38,.103,fade(.364,.425,abs(d)))
      }
      const arch=(u,v)=>{
        const [x,y,z]=outer(u),h=cut(z)
        const offset=.036*fade(.43,.102,h)*v
        return [x-.007*v-offset+.011*sin(PI*v),mix(y,h,v),z,.98-.38*v]
      }
      patch(1,id,end>0?120:84,5,arch)
      patch(6,id,end>0?120:84,2,(u,v)=>{
        const [x,y,z]=arch(u,1)
        return [mix(x,.836,v),y-.095*v*v*fade(.23,.66,y),z]
      },.17)
      patch(6,id,8,1,(u,v)=>[.816,mix(.097,.511+.123*sin(PI*u),v),end*mix(1.14,2.13,u)],.14)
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
      return [x,y+.016*v+.032*v*v,z+.003*sin(PI*v)-.223*pow(v,1.35),.91*(1-v)+.041]
    })
    patch(6,5,60,5,(u,v)=>{
      const [x,y,z]=lower(u),[,h,w]=edge(u)
      return [x,mix(y+.045,h-.014,v),mix(z-.221,w-.003,v)-.177*sin(v*PI),.11+.76*v]
    })
    patch(6,5,40,2,(u,v)=>{
      const [x,y,z]=lower(u)
      return [x,mix(.094,y,v),z-.045-.126*(1-v),.16+.08*v]
    })
    patch(5,5,28,3,(u,v)=>{
      const [x,y,z]=lower(u)
      return [x,y-.004*v,z-.264*v,.68-.49*v]
    })
    patch(6,5,24,1,(u,v)=>{
      const [x,y,z]=lower(u)
      return [x,y-.004*v,z-.002]
    },.3)
    for(const x of [.107,.117]){
      patch(5,5,3,2,(u,v)=>[x+.008*v,.101+.154*v,2.64-.073*v-.051*u],.22)
    }
    patch(9,5,1,1,(u,v)=>[.107+.01*u+.008*v,.101+.154*v,2.64-.073*v],.32)
    // Outer cheek steps back behind the dark diagonal knife.
    const cheek=(t,k)=>{
      const [x,y,z]=nose(.91+.09*k)
      return [mix(.913+.091*k,x,t),mix(.098,y,t),mix(2.489-.015*k,z,t)+.008*sin(PI*t)]
    }
    patch(5,5,4,10,(u,v)=>cheek(v,u),.94)
    patch(1,5,4,10,(u,v)=>{
      const p=cheek(v,1)
      const q=vec(p,[1.094+.044*v,mix(.102,.391,v),2.282],u)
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
    rail(7,12,36,u=>{const [x,y,z]=led(u);return [x,y,z+.024]},.0085)
    // The return sits under the upper lip, with a black inner casing.
    const wrap=u=>[1.014-.042*u,.39+.006*u,2.329-.087*u]
    rail(7,12,12,wrap,.0089,[0,1,0])
    patch(6,12,6,1,(u,v)=>[.901,.368+.042*v,2.23+.128*u],.31)
    patch(1,12,6,1,(u,v)=>[.912+.149*u,.367+.045*v,2.230+.006*sin(v*PI)],.83)
    for(const y of [.373,.406])patch(1,12,7,1,(u,v)=>[.913+(.143-.041*u)*v,y+.006*(.5-u),2.230+.126*u],.59)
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
        const [x,y,z]=led(.338+.137*i+.106*u)
        return [x,y-.031+.012*v,z+.013,1,1]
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
      [-.47,1.056,.691,.575],[-.23,1.069,.677,.568],[-.016,1.068,.674,.562],
      [.21,1.054,.666,.562],[.47,1.026,.663,.559],[.71,.963,.657,.546],
      [.923,.869,.650,.533],[1.127,.782,.643,.515],[1.43,.621,.623,.493]
    ])
    function skin(u,z){
      let a=0,b=1
      for(let k=0;k<13;k++){
        const m=(a+b)/2
        if(center(m)[0]<z)a=m
        else b=m
      }
      const [,roof,base,r]=center((a+b)*.5)
      return [r*u,mix(base,roof,pow(max(0,1-pow(u,2.29)),.605)),z]
    }
    // Rounded trailing window cut and a rolled black seal. The painted
    // continuation and glass share the curve even at the shoulder.
    const trailing=u=>-.245+.747*pow(u,7.2)-.075*sin(PI*u)
    const glass=(u,v)=>{
      const s=u*.973
      const a=trailing(u),b=1.425-.264*pow(u,2.71)
      const p=skin(s,mix(a,b,v))
      p[1]+=.008*(1.-pow(u,4))*sin(PI*v)-.067*pow(v,5.7)
      return p
    }
    patch(2,2,38,38,glass)
    patch(1,1,38,28,(u,v)=>skin(u*.973,mix(-2.335,trailing(u),v)))
    patch(1,1,2,30,(u,v)=>skin(.973+.027*u,mix(-2.335,1.23,v)))
    rail(3,2,38,u=>glass(u,0),.0065,[0,1,0],.69)
    // A flush painted service hatch, following the arch of the fairing.
    const cap=(u,v)=>{
      const t=.865+.059*v*sin(u*TAU)
      const p=skin(t,-.582+.085*v*cos(u*TAU))
      return [p[0]+.0037,p[1]+.0016,p[2],.9]
    }
    patch(1,1,34,4,cap)
    rail(6,1,36,u=>cap(u,1),.0022,[1,0,0],.12)
    // Intake, throat and two rolled side lips. Behind the scoop the
    // black dorsal vent runs between the red shoulder fillets.
    const duct=curve([[-2.303,.773,.724,.145],[-1.923,.869,.784,.165],[-1.449,.968,.859,.17],
      [-1.087,1.065,.902,.168],[-.854,1.112,.964,.16],[-.56,1.154,.999,.158],
      [-.296,1.163,1.033,.148],[-.11,1.165,1.042,.151],[-.015,1.16,1.067,.144]])
    const ring=(a,b,s=1)=>{
      const [z,h,l,w]=duct(b),t=(a-.5)*PI
      const sqr=x=>Math.sign(x)*pow(abs(x),.55)
      return [w*s*sqr(cos(t)),(l+h)*.5+(h-l)*.5*s*sqr(sin(t)),z]
    }
    patch(1,3,14,12,(u,v)=>ring(u,(v*5+3)/8))
    patch(6,3,14,8,(u,v)=>ring(.5+u*.5,3*v/8),.23)
    patch(1,3,6,8,(u,v)=>ring(.4+u*.25,3*v/8))
    patch(1,3,16,2,(u,v)=>ring(u,1,.78+.22*v))
    patch(6,3,16,5,(u,v)=>ring(u,.901+.099*v,.78),.21)
    patch(6,3,16,2,(u,v)=>ring(u,.901,.78*v),.023)
    rail(1,3,18,u=>ring(u,1,.925),.004)
    for(let i=0;i<6;i++)rail(5,3,12,u=>ring(.61+.39*u,.064+.045*i,1.017),.0045,[0,0,1],.52)
  }
  function tail(){
    const point=(u,v)=>{
      const p=shell(u,0),x=p[0]
      const flank=fade(.98,1.14,x)
      return [x*(1-.026*v),mix(p[1],.462-.102*pow(x/1.14,3),v),mix(p[2],-2.407+.135*pow(x/1.14,2),v)-.047*sin(PI*v)+.044*flank,.98-.54*v]
    }
    patch(1,8,45,8,point)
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
      return [x,y+.016+.019*v,z+.004+.161*v]
    })
    for(let i=0;i<2;i++){
      rail(8,13,36,u=>{
        const [x,y,z]=bank(u)
        return [x-.019*i,y-.032*i-.037*pow(u,22),z-.006]
      },.0087)
    }
    rail(8,13,6,u=>{const [x,y,z]=bank(0);return [x-.019*u,y-.032*u,z-.006]},.0087)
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
    const edge=curve([[-1.766,.792,.762],[-1.912,.841,.768],[-2.056,1.029,.535],[-2.168,1.158,.235],[-2.362,1.18,.361],[-2.477,1.183,.512]])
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
    for(let i=0;i<2;i++)patch(1,9,8,8,(u,v)=>{
      const x=.515+.023*i,z=mix(-2.281,-2.122,u)
      const seat=wing(x/1.104,(z+2.414)/.324,.61)[1]
      return [x,mix(.756,seat,v),z+.22*pow(1-v,2)]
    },.78)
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
    lathe(4,[[1.117,.282,.79],[1.099,.259,.95],[1.083,.184,1],[1.082,.094,.82],[1.086,.056,.63],[1.099,.045,.71],[1.104,.032,.3]])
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
     mat2 pivotYaw=turn(steer);
     p.zx=pivotYaw*p.zx;
     nm.zx=pivotYaw*nm.zx;
   }
   p+=pivot;
 }
 int i=gl_VertexID%3;
 autoEdge=vec3(i==0,i==1,i==2);
 autoWorld=carToWorld(p);
 autoNormal=carBasis()*nm;
 gl_Position=project(autoWorld);
}`

const carFragment=`
in vec3 autoWorld,autoNormal,autoRaw,autoEdge;
in vec2 autoMask;
flat in int autoFinish,autoPart;
out vec4 pixel;

float stripe(float d,float width){
 float w=max(width,.59*fwidth(d));
 return min(1.,width/w)*exp(-sq(d/w));
}
// Stationary long sources in addition to the actual roadside luminaires.
// The reflected directions change over both the surface and the orbit.
vec3 studio(vec3 R,float rim){
 float white=stripe(R.x+.38-.13*R.z,.008)*smoothstep(.11,.46,R.y);
 float red=stripe(R.y-.52+.18*R.z,.021);
 float key=stripe(R.z+.213+.21*R.x,.063)*smoothstep(.14,.42,R.y);
 return vec3(.97,.94,.98)*(.085*white+.062*key)
     +vec3(.75,.078,.064)*red*(.26+rim)*smoothstep(.21,.87,abs(R.x));
}
// Intersect reflected directions with the underside of the gantry.
// The narrow tube and the larger diffuser have independent footprints.
vec2 overhead(vec3 r){
 return autoWorld.xz+r.xz*((5.6-autoWorld.y)/max(.075,r.y));
}
float tubeCoat(vec3 r){
 vec2 p=overhead(r);
 float d=p.y+2.56-.386*p.x;
 float end=smoothstep(-3.91,-2.46,p.x)*(1.-smoothstep(.16,1.47,p.x));
 return end*smoothstep(.14,.44,r.y)*(.109*stripe(d,.072)+.022*exp(-sq(d/.51)));
}
// Use a continuous, convex normal across the laminated windscreen and the
// crown. Finite fixtures share the paint's world-space ceiling datum.
vec3 canopyLight(vec3 p,vec3 V){
 float q=p.x/.563;
 float slant=.555*(p.z+.15);
 vec3 enamel=normalize(carBasis()*vec3(.69*q/(sqrt(max(.06,1.-q*q))),1.,slant));
 vec3 R=reflect(-V,enamel);
 vec2 H=overhead(R);
 float rail=H.x+3.46-.049*H.y;
 float coverage=smoothstep(-9.5,-5.,H.y)*(1.-smoothstep(4.8,7.6,H.y));
 float edge=pow(1.-sat(dot(enamel,V)),6.);
 float crown=smoothstep(.14,.692,abs(q));
 float primary=stripe(rail,.044)+.009*stripe(rail,.136);
 float secondary=stripe(R.x+.738+.131*R.z,.0029);
 float arc=stripe(abs(q)-.752+.012*(p.z+.14)*(p.z+.14)+.013*R.y,.006);
 float shimmer=.71+.49*n(p*56.)+.39*n(p*35.);
 float strip=primary*coverage*(3.16-3.076*crown)+.099*secondary;
 return vec3(.92,.95,1.)*(shimmer*strip*smoothstep(.045,.22,R.y)+.041*edge+
       3.7*arc*smoothstep(.16,.67,abs(q))*smoothstep(.63,.89,p.y)*(1.-smoothstep(.76,1.09,p.z))*smoothstep(.69,.945,R.y));
}
// The droplets use local coordinates. Wind and gravity move the streaks
// while the specular response follows the light and the viewing ray.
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
 return normalize(N+perturb*water*.064);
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
   float fresnel=.032+.33*rim;
   float keyCoat=sat(dot(N,normalize(vec3(.49,.71,.54))));
   vec3 glints=studio(R,rim);
   float grain=n(p*257.);
   if(glass){
     c=vec3(.0017,.0014,.0019)+env*(.011+.017*rim)+canopyLight(p,V);
   }else{
     float broad=.011+.066*keyCoat+.008*sat(N.y)+.016*rim;
     float sheen=pow(sat(dot(R,normalize(vec3(-.42,.56,-.52)))),8.);
     broad+=.055*sheen;
     float bonnet=smoothstep(.84,1.5,z)*(1.-smoothstep(.3,.61,x));
     float prow=bonnet*smoothstep(1.48,2.54,z);
     broad+=.096*prow+.012*bonnet+.036*smoothstep(1.36,2.06,z)*smoothstep(.71,.96,x);
     broad*=.77+.46*grain;
     // Slightly darken the bridge, undercuts and skirt where they face
     // the road. At grazing incidence the clear coat takes precedence.
     float occlusion=ao*(.56+.44*smoothstep(.068,.34,y));
     float edge=pow(1.-sat(dot(N,V)),2.);
     c=vec3(1.,.0011,.0033)*broad*(1.-fresnel);
     c+=vec3(.071,.001,.003)*edge*(.28+.72*sat(N.y));
     c+=env*(.24*fresnel)+.18*glints;
     // Elongated clearcoat response across the rolled edge of each
     // wheel pod. Its locus follows the reflected azimuth.
     float fender=smoothstep(1.05,1.39,abs(z))*(1.-smoothstep(2.24,2.34,abs(z)));
     float roll=x-1.034-.043*R.x*sign(p.x)+.115*(abs(z)-1.51);
     float contour=stripe(roll,.0049)+.022*exp(-sq(roll*44.));
     float hood=1.-smoothstep(.41,.617,x);
     float gleam=smoothstep(.09,.76,N.y);
     float flake=.42+1.12*grain;
     float forward=smoothstep(1.1,1.53,z)*(1.-smoothstep(2.06,2.33,z));
     c+=vec3(4.23,2.04,1.89)*fender*contour*gleam*flake;
     float channel=x-.385+.119*(z-1.79);
     float louver=exp(-sq(channel*14.));
     c*=1.-.966*sqrt(louver)*forward;
     float groove=stripe(channel+.107-.015*R.x,.0048);
     c+=vec3(.31,.092,.088)*groove*gleam*forward*smoothstep(.13,.51,abs(R.x));
     float crest=channel-.168-.013*R.x;
     float contour2=stripe(crest,.0064)+.085*exp(-sq(crest*23.));
     c+=vec3(3.18,2.16,2.03)*forward*contour2*gleam*flake*pow(sat(.64-.58*sign(p.x)*R.z),2.);
     float ridge=x-.242+.012*(z-1.85);
     vec3 surfNormal=normalize(normal+carBasis()*vec3(1.38*ridge*sign(p.x),0.,.006));
     vec3 glossRay=reflect(-V,surfNormal);
     float white=tubeCoat(glossRay)*gleam*forward*(1.-smoothstep(.06,.128,abs(ridge)));
     c+=vec3(.93,.95,1.)*white*(.18+1.12*bonnet)*flake;
     float edgeRay=stripe(ridge-.009*glossRay.x,.0042)+.029*exp(-sq(ridge*34.));
     c+=vec3(1.25,.83,.79)*edgeRay*forward*gleam*sat(.41-glossRay.z)*flake*smoothstep(.04,.64,.5-sign(p.x)*R.x);
     float flood=pow(sat(-R.z),4.);
     c+=vec3(.086,.016,.017)*smoothstep(1.25,1.84,z)*gleam*hood*flood;
     float shoulder=p.x+.131+.056*(z-1.83)-.015*R.x;
     c+=vec3(1.93,1.62,1.59)*stripe(shoulder,.0043)*forward*gleam*flood*flake;
     float returnLip=p.x-.13-.276*(2.61-z)-.021*R.x;
     float seam=stripe(returnLip,.0033)*smoothstep(1.92,2.29,z)*gleam;
     c+=vec3(1.04,.6,.53)*seam*flake*sat(-R.x*1.86);
     float side=smoothstep(.83,1.04,x)*(1.-smoothstep(.58,1.27,abs(z)));
     float leading=stripe(y-.527-.013*R.y,.004);
     c+=vec3(1.3,.19,.203)*leading*side+vec3(.092,.0006,.0016)*side*smoothstep(.44,.64,y);
     float spine=stripe(x-.51-.055*R.x,.005)*smoothstep(.67,.94,N.y);
     c+=vec3(.67,.14,.13)*spine*pow(sat(-R.z),2.);
     float rearArch=y-.775+.253*smoothstep(-1.56,-.73,z)-.017*R.x;
     float archLight=stripe(rearArch,.005)+.055*exp(-sq(rearArch*38.));
     c+=vec3(2.03,.37,.34)*smoothstep(.76,.94,x)*archLight*smoothstep(-2.12,-1.73,z)*(1.-smoothstep(-.91,-.56,z));
     float flank=smoothstep(.83,1.04,x)*(1.-smoothstep(1.24,1.54,abs(z)));
     c+=vec3(.35,.003,.007)*flank*exp(-sq((y-.702-.045*R.x)*10.));
     if(autoPart==1){
       float line=y-.922-.039*R.y-.054*z+.067*z*z;
       c+=vec3(.294,.014,.015)*smoothstep(.13,.51,x)*exp(-sq(line*9.));
       c+=vec3(1.69,.61,.58)*smoothstep(.35,.49,x)*stripe(line,.004);
     }
     if(autoPart==3||autoPart==9){
       float crease=stripe(R.y-.18-.22*R.z,.034);
       float blade=stripe(y-1.122+.046*(z+2.41)*3.-.016*x*x,.005);
       c+=vec3(.85,.11,.092)*(crease+.63*blade)+vec3(.104,.002,.003)*smoothstep(.27,.72,abs(N.y));
       if(autoPart==3)c+=vec3(.055,.007,.005)*smoothstep(-.044,-.018,z);
     }
     c+=vec3(.296,.001,.004)*smoothstep(.94,1.09,x)*smoothstep(2.02,2.16,z)*(1.-smoothstep(.13,.38,y));
     c+=vec3(1.14,.091,.066)*smoothstep(.92,1.06,x)*stripe(y-.129-.015*R.y,.008)*smoothstep(1.9,2.16,z);
     if(autoPart==5){
       float lip=.261-.141*smoothstep(.346,.734,x);
       c+=vec3(.97,.077,.056)*stripe(y-lip,.006)*smoothstep(.33,.56,x);
     }
     c*=1.-.33*smoothstep(.34,.86,-p.x)*smoothstep(1.13,1.49,z);
     c.gb*=1.-.68*smoothstep(.71,.94,x)*smoothstep(1.68,2.15,z)*(1.-smoothstep(.025,.165,c.g));
     c*=occlusion;
   }
   float sparkle=smoothstep(.74,1.,grain)*(.25+.75*sat(N.y));
   c+=vec3(.91,.93,1.)*((glass?.031:.273)*water*water+.002*water)*(.28+.72*grain)*ao;
   if(!glass)c+=vec3(.17,.044,.048)*sparkle*amount*ao;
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
     c=vec3(.012,.011,.015)*(.33+.71*ambient)*ridges*tread+env*(.006+.015*rim);
     c+=vec3(.098,.103,.123)*pow(sat(dot(R,normalize(vec3(.05,.91,.21)))),5.);
     c+=vec3(.085,.082,.086)*smoothstep(.36,.75,y)*pow(sat(N.y),1.8);
   }else if(autoFinish==4){
     vec2 a=vec2(y-.38,z-(autoPart<16?1.64:-1.64));
     float radius=length(a)*(.38/${rollingRadius});
     float angle=atan(a.y,a.x);
     float band=pow(sat(dot(normalize(a),normalize(vec2(-.97,.22)))),16.);
     float carbon=.88+.12*cos(13.*angle+7.*radius);
     c=vec3(.011,.007,.01)*(.47+ambient)*carbon+env*(.027+.034*rim);
     c+=vec3(.088,.086,.093)*band*(1.-smoothstep(.249,.292,radius))*carbon;
     float edge=stripe(radius-.287,.0026);
     c+=vec3(.206,.031,.037)*edge*(.26+.74*rim);
     c+=vec3(.089,.073,.078)*stripe(radius-.296,.0032)*smoothstep(.24,.76,y);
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
