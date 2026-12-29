import {workshop} from './workshop.js'
import {wheel} from './wheel.js'

function samplePlane(p,u,v,x){
  const [theta,D,side,H,tilt,f]=p
  const c=Math.cos(theta),s=Math.sin(theta),ct=Math.cos(tilt),st=Math.sin(tilt)
  const origin=[-s*D+c*side,H,c*D+s*side]
  const a=(u-640)/f,b=(360-v)/f
  const dir=[a*c+b*st*s+ct*s,b*ct-st,a*s-b*st*c-ct*c]
  const t=(x-origin[0])/dir[0]
  return [x,origin[1]+t*dir[1],origin[2]+t*dir[2]]
}

function desertBody(T,m,group,p) {
  const w=workshop(T,group)
  const point=([u,v,x])=>samplePlane(p,u,v,-x)
  const mirror=q=>[-q[0],q[1],q[2]]
  function panels(contour,mat,thick=.025) {
    const a=contour.map(point)
    w.slab(a,[thick,0,0],mat)
    w.slab(a.map(mirror),[-thick,0,0],mat)
  }
  function bridge(contour,mat) {
    const a=contour.map(point)
    for(let i=1;i<a.length;i++)w.face([a[i-1],a[i],mirror(a[i]),mirror(a[i-1])],mat)
  }
  function surround(outer,inner,mat){
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length
      panels([outer[i],outer[j],inner[j],inner[i]],mat,.009)
    }
  }
  function crossBand(q,len,mat){
    const a=point(q),b=mirror(a)
    w.face([a,b,[b[0],b[1]-len,b[2]],[a[0],a[1]-len,a[2]]],mat)
  }
  // Separate protective skin sections follow the same die breaks on either side.
  const rear=[[387,317,.74],[390,308,.75],[476,305,.78],[492,300,.77],[523,264,.66],[557,243,.64],[588,233,.56],[580,249,.71],[554,324,.84],[571,403,.82],[563,418,.80],[512,408,.81],[478,334,.80],[464,322,.79]]
  panels(rear,m.enamel)
  panels([[510,408,.81],[563,418,.80],[574,454,.70],[547,454,.68],[524,433,.77]],m.fold)
  bridge(rear.slice(0,8),m.enamel)
  bridge([[389,317,.74],[465,322,.77],[481,343,.78],[456,350,.59],[399,334,.59]],m.underside)
  const upperDoor=[[578,307,.79],[705,313,.82],[700,336,.85],[568,328,.86],[558,325,.845]]
  panels(upperDoor,m.edge)
  panels([[558,325,.845],[568,329,.86],[700,337,.85],[695,395,.84],[678,433,.81],[571,408,.82],[558,346,.85]],m.enamel)
  panels([[571,411,.82],[679,434,.81],[670,456,.70],[579,452,.70],[563,420,.79]],m.fold)
  panels([[575,416,.825],[613,425,.81],[648,449,.744],[585,443,.75]],m.enamel)
  bridge([[547,455,.68],[579,453,.70],[667,461,.69],[695,434,.70]],m.underside)
  const outer=[[576,305,.795],[583,252,.705],[589,245,.65],[652,244,.64],[665,249,.659],[707,308,.79],[692,314,.817],[605,311,.81]]
  const seal=[[580,301,.803],[588,253,.711],[594,249,.686],[655,250,.675],[662,255,.69],[700,306,.785],[687,311,.802],[606,308,.814]]
  const glass=[[585,300,.800],[592,256,.714],[598,254,.704],[653,255,.696],[658,258,.699],[693,303,.785],[685,307,.8],[610,306,.811]]
  surround(outer,seal,m.edge);surround(seal,glass,m.frame)
  panels(glass,m.glass,.002)
  panels([[592,302,.808],[598,254,.711],[604,254,.709],[599,305,.815]],m.frame,.002)
  panels([[555,264,.809],[535,267,.810],[523,291,.847],[548,292,.846]],m.frame)
  for(let i=0;i<6;i++)panels([[534-i*1.5,269+i*3,.878],[553-i*1.2,269+i*3,.880],[552-i*1.2,270+i*3,.885],[534-i*1.5,270+i*3,.885]],m.steel,.002)
  const roof=[[558,242,.63],[578,231,.58],[601,227,.56],[671,228,.55],[689,231,.55],[706,245,.58],[738,302,.65],[723,310,.69],[677,251,.62],[665,244,.62],[591,244,.67]]
  panels(roof,m.enamel);bridge(roof.slice(0,5),m.enamel)
  panels([[651,240,.665],[674,234,.61],[689,240,.552],[733,305,.656],[721,314,.750],[707,308,.80],[665,251,.693]],m.enamel)
  panels([[666,251,.704],[672,252,.686],[716,306,.78],[712,309,.802]],m.edge,.008)
  const windshield=[[689,239,.546],[727,307,.649]]
  const screen=[point(windshield[0]),point(windshield[1])]
  const topInner=point([697,246,.501]),bottomInner=point([732,301,.587])
  w.face([screen[0],mirror(screen[0]),mirror(topInner),topInner],m.frame)
  w.face([screen[1],mirror(screen[1]),mirror(bottomInner),bottomInner],m.frame)
  for(const side of [q=>q,mirror])w.face([screen[0],screen[1],bottomInner,topInner].map(side),m.frame)
  bridge([[697,246,.501],[732,301,.587]],m.windshield)
  // A dark headliner, dashboard, shaped seat cushions and a six-point cabin cage
  // sit behind both sets of physical windows and remain visible through the rear glass.
  w.box([0,2.123,-.02],[1.11,.054,.99],m.cabin)
  w.box([0,1.633,.69],[1.28,.16,.43],m.cabin,[-.08,0,0])
  w.box([0,1.16,-.39],[1.24,.13,1.37],m.frame)
  w.slab([[-.57,1.50,-.76],[.57,1.5,-.76],[.50,2.03,-.64],[-.5,2.03,-.64]],[0,0,-.027],m.cabin)
  for(const side of [-1,1]){
    const x=.31*side
    w.box([x,1.27,-.19],[.46,.13,.55],m.seat)
    w.box([x,1.58,-.48],[.40,.58,.17],m.seat,[.15,0,0])
    w.box([x,1.90,-.50],[.26,.23,.13],m.cabin,[.10,0,0])
    for(const off of [-.092,.092])w.rod([x+off,1.82,-.419],[x+off,1.40,-.348],.018,m.frame,6)
    w.rod([side*.55,1.59,-.57],[side*.48,2.085,-.35],.023,m.hub)
    w.rod([side*.48,2.08,-.35],[side*.44,2.08,.39],.024,m.steel)
    w.rod([side*.44,2.08,.39],[side*.56,1.60,.91],.023,m.frame)
    w.rod([side*.51,2.07,-.50],[-side*.42,1.45,-.50],.023,m.hub)
    const screenRod=(a,b,r,mat)=>{
      const near=point(a),far=point(b);near[0]*=side;far[0]*=side
      w.rod(near,far,r,mat,12)
    }
    screenRod([640,254,.52],[674,301,.53],.011,m.chrome)
    screenRod([625,256,.55],[614,298,.58],.009,m.steel)
    screenRod([637,254,.53],[658,277,.53],.008,m.chrome)
    w.rod([side*.36,1.738,.90],[side*.53,1.742,.89],.009,m.frame,8)
  }
  const steering=new T.TorusGeometry(.136,.014,9,36)
  steering.rotateX(-.41);steering.translate(-.31,1.72,.48);w.append(steering,m.frame)
  w.rod([-.31,1.72,.5],[-.31,1.58,.73],.023,m.hub)
  for(const s of [-1,1]){
    const a=point([704,249,.48]),b=point([736,299,.54]); a[0]*=s;b[0]*=s
    w.rod(a,b,.015,m.frame)
  }
  const cowl=[[696,396,.85],[699,328,.85],[718,309,.78],[784,305,.79],[813,315,.78],[860,325,.76],[882,341,.65],[947,352,.33],[947,398,.33],[888,379,.64],[862,345,.73],[815,336,.75],[754,334,.75],[712,394,.79]]
  panels(cowl,m.enamel)
  bridge([[719,309,.78],[786,304,.78],[813,312,.77],[862,322,.74],[883,337,.65],[947,350,.33]],m.enamel)
  bridge([[753,334,.75],[808,337,.74],[852,348,.71],[883,385,.62],[905,400,.49]],m.arch)
  panels([[881,344,.656],[945,355,.34],[946,395,.34],[893,379,.625]],m.frame)
  panels([[889,349,.64],[937,358,.38],[937,386,.378],[900,376,.60]],m.hub)
  for(const s of [-1,1]){
    const center=point([910,366,.523]);center[0]*=s
    w.rod(center,[center[0]+.005*s,center[1],center[2]+.012],.048,m.hub,24)
  }
  bridge([[948,352,.328],[949,394,.326]],m.vent)
  for(let i=0;i<14;i++)bridge([[949,354+i*2.75,.327],[949,354.8+i*2.75,.327]],m.frame)
  panels([[889,378,.64],[947,397,.33],[945,428,.32],[914,487,.326],[880,495,.42],[901,460,.47],[911,434,.54],[899,422,.63]],m.fold)
  bridge([[947,397,.33],[944,429,.32],[925,465,.32],[913,488,.326],[881,495,.42]],m.fold)
  bridge([[964,411,.18],[964,418,.18]],m.vent)
  for(const side of [-1,1]){
    const port=point([956,417,.247]); port[0]*=side
    w.box(port,[.046,.091,.015],m.vent,[-.21,0,0])
    const bolt=point([971,450,.13]);bolt[0]*=side
    w.rod(bolt,[bolt[0],bolt[1],bolt[2]+.01],.012,m.steel,8)
  }
  // The two hood crease lines fall into a continuous rolled-over fascia.
  const cath=[[725,309,.695],[778,307,.72],[814,315,.711],[878,329,.667],[935,344,.40]]
  panels([cath[0],cath[1],cath[2],cath[3],cath[4],[937,347,.397],[879,331,.665],[815,317,.70],[779,310,.72]],m.edge,.005)
  for(const side of [-1,1]){
    const q=point([914,365,.514]);q[0]*=side
    const lamp=new T.SphereGeometry(.044,24,14);lamp.scale(.86,.94,.19);lamp.translate(q[0],q[1],q[2]+.015);w.append(lamp,m.chrome)
    const dot=new T.SphereGeometry(.026,18,12);dot.scale(.72,.85,.20);dot.translate(q[0],q[1],q[2]+.022);w.append(dot,m.lamp)
  }
  // Roof intake, a proper duct with an inset black throat and intake slots.
  const intake=[[580,229,.41],[599,215,.39],[631,207,.37],[668,204,.35],[663,227,.40]]
  panels(intake,m.frame);bridge(intake,m.frame)
  bridge([[668,205,.35],[663,226,.39]],m.vent)
  panels([[583,227,.44],[597,216,.421],[632,208,.403],[666,205,.386],[661,225,.435]],m.hub,.012)
  panels([[582,228,.444],[663,225,.438],[665,228,.432],[581,231,.437]],m.vent,.011)
  const intakeFront=point([669,218,.35])
  for(let i=-3;i<=3;i++){
    const xx=i*.084
    w.box([xx,intakeFront[1],intakeFront[2]+.012],[.022,.044,.018],m.hub)
  }
  for(const side of [-1,1]){
    const refl=a=>[a[0]*side,a[1],a[2]]
    for(const [u,v,x,radius] of [[568,338,.916,.029],[545,405,.913,.027],[719,326,.90,.031],[710,343,.896,.027]]){
      const pt=point([u,v,x]);w.rod(refl(pt),refl([pt[0]-.008,pt[1],pt[2]]),radius,m.hub,18)
      const pt2=refl([pt[0]-.010,pt[1],pt[2]])
      w.box(pt2,[.009,.009,radius*.91],m.chrome,[0,0,.04])
    }
    for(const [u,v,x,rad] of [[568,338,.87,.024],[544,405,.858,.022],[546,433,.77,.015],[720,325,.83,.020],[980,331,.09,.019]]){
      const a=point([u,v,x]);w.rod(refl(a),refl([a[0]-.009,a[1],a[2]]),rad,m.frame,16)
    }
    w.rod(refl(point([687,316,.80])),refl(point([676,303,.94])),.020,m.frame)
    const mir=refl(point([663,300,.98]));w.box(mir,[.099,.088,.17],m.frame,[0,side*.1,0])
    const cap=new T.SphereGeometry(1,26,16);cap.scale(.055,.053,.105);cap.translate(...mir);w.append(cap,m.frame)
    w.rod(refl(point([679,317,.86])),refl(point([669,307,.97])),.026,m.frame,12)
    for(const tube of [
      [[-.65,1.59,-1.11],[-.50,1.98,-1.75]],[[-.50,1.98,-1.75],[-.51,1.67,-2.14]],
      [[-.6,1.61,-2.0],[-.55,1.92,-1.76]],[[-.69,.73,-1.08],[-.69,.73,1.11]],
      [[-.61,.74,-1.15],[-.65,1.18,-.78]],[[-.70,.71,.93],[-.64,1.13,.71]]
    ])w.rod(refl(tube[0]),refl(tube[1]),.042,m.frame)
  }
  const wing=[[419,264,.70],[450,260,.71],[483,260,.64],[474,278,.64],[418,282,.70]]
  panels(wing,m.hub);bridge(wing,m.frame)
  for(const side of [-1,1]){
    w.rod([side*.54,1.60,-2.10],[side*.55,1.92,-2.01],.034,m.frame)
    w.rod([side*.58,1.62,-2.22],[side*.58,1.93,-2.18],.028,m.hub)
    w.rod([side*.58,1.69,-1.55],[side*.49,2.034,-1.35],.031,m.frame)
  }
  w.box([0,1.085,-.14],[1.09,.47,1.63],m.arch)
  w.box([0,.72,-.04],[1.03,.19,2.85],m.underside)
  w.finish()
}

function pursuitBody(T,m,group){
  const w=workshop(T,group),cx=-1.17834,H=2.31881,D=21.9361
  // Native frontal landmarks constrain both halves of the separate chase chassis.
  // Body y is in its unsprung rest coordinates. Depth, tube gauge and the back of
  // the two-seat cage are metrics inferred from the suspension and contact plane.
  function point([u,v,z]){
    const a=(u-640)/1000,b=(360-v)/1000
    const dx=.039+a,dy=.002+b,dz=-1+a*.039
    const t=(z-D)/dz
    return [cx+dx*t,(H+dy*t)/.90,z]
  }
  const mirror=q=>[-q[0],q[1],q[2]]
  function panel(poly,mat){
    const a=poly.map(point)
    w.slab(a,[.012,-.018,-.012],mat)
    w.slab(a.map(mirror),[-.012,-.018,-.012],mat)
  }
  function bridge(rows,mat){
    const a=rows.map(point)
    for(let j=1;j<a.length;j++)w.face([a[j-1],a[j],mirror(a[j]),mirror(a[j-1])],mat)
  }
  function tube(a,b,r,mat){
    const p=point(a),q=point(b);w.rod(p,q,r,mat);w.rod(mirror(p),mirror(q),r,mat)
  }
  function bar(a,r,mat){
    const q=point(a);w.rod(q,mirror(q),r,mat)
  }
  w.box([0,.77,-.10],[1.20,.28,2.67],m.frame)
  // The chase landmarks locate the roof and shoulder rails. Carry the posts
  // from those exact joints down to outriggers welded to the floor.
  const posts=[[620,410,-1.10],[623,402,-.51],[618,406,.72]].map(point)
  for(const [x,,z] of posts)w.box([0,.843,z],[2*Math.abs(x)+.085,.124,.15],m.hub)
  w.box([0,1.085,-1.021],[1.17,.39,1.02],m.arch)
  w.box([0,1.288,-1.047],[1.18,.056,.94],m.fold)
  w.box([0,1.322,-1.075],[.82,.028,.71],m.vent)
  for(let i=0;i<6;i++)w.box([0,1.345,-1.355+i*.11],[.72,.023,.049],m.steel,[.20,0,0])
  w.box([0,1.245,.614],[1.49,.255,.28],m.cabin)
  w.box([0,1.03,.614],[1.09,.27,.17],m.frame)
  w.rod([-.54,2.055,-.50],[.54,2.055,-.50],.036,m.frame)
  bar([620,410,-1.10],.045,m.frame)
  bar([623,402,-.51],.042,m.frame)
  for(const side of [-1,1]){
    const [rear,middle,front]=posts.map(([x,y,z])=>[side*x,y,z])
    for(const joint of [rear,middle,front]){
      const [x,,z]=joint
      w.rod([x,.835,z],joint,.045,m.frame)
      w.box([x,.916,z],[.126,.135,.135],m.steel)
    }
    const foot=[middle[0],.88,middle[2]]
    w.rod(foot,rear,.038,m.hub)
    w.rod(foot,front,.043,m.frame)
    w.rod(rear,middle,.037,m.frame)
    w.rod(middle,front,.039,m.frame)
    w.rod([rear[0],.91,rear[2]],foot,.047,m.frame)
    w.rod(foot,[front[0],.91,front[2]],.047,m.frame)
    w.rod(rear,[side*-.39,.83,-1.77],.045,m.frame)
    w.rod(front,[side*-.603,1.07,1.39],.044,m.hub)
    w.rod([side*-.603,1.07,1.39],[side*-.40,.80,1.38],.055,m.frame)
    w.rod([side*-.46,1.928,-.52],[side*-.46,2.055,-.50],.035,m.frame)
    w.rod([side*-.44,1.98,-.45],[side*-.46,2.055,-.50],.032,m.frame)
    w.rod([side*-.126,1.531,-.45],[side*-.37,1.531,-.45],.034,m.frame)
    w.slab([rear,[side*-.61,1.30,-1.49],[side*-.60,.98,-1.43],
      [side*-.675,.91,-.50],[side*-.685,1.39,-.51]],[.035*side,0,0],m.enamel)
    for(const offset of [-.14,.14])w.box([side*.30+offset,.974,-.126],[.071,.176,.62],m.hub)
    w.box([side*.30,1.108,-.125],[.45,.153,.61],m.seat)
    w.box([side*.30,1.39,-.35],[.42,.65,.20],m.cabin,[.16,0,0])
    w.box([side*.30,1.83,-.41],[.25,.25,.17],m.frame)
    w.rod([side*.34,1.16,-.33],[side*.43,1.84,-.41],.029,m.vent)
  }
  for(const [a,b] of [
    [[618,406,.72],[625,386,.31]],[[625,386,.31],[629,383,-.16]],
    [[629,383,-.16],[630,383,-.73]],[[630,383,-.73],[620,410,-1.10]],
    [[623,402,-.51],[633,388,-.52]],[[634,386,-.45],[648,404,-.45]]
  ])tube(a,b,.035,m.frame)
  bar([629,383,-.16],.033,m.hub);bar([630,383,-.73],.033,m.frame)
  bar([627,388,.23],.028,m.frame)
  panel([[619,403,.76],[622,397,.62],[625,398,.61],[623,405,.84]],m.vent)
  w.box([0,2.14,-.16],[.62,.14,.38],m.enamel)
  w.box([0,2.12,.042],[.54,.100,.018],m.vent)
  panel([[620,405,.75],[629,403,.72],[637,407,.99],[646,419,1.72],[651,421,1.83],[647,426,1.86],[638,424,1.77],[627,416,1.31],[616,414,.98]],m.enamel)
  panel([[600,410,-.12],[619,405,.75],[616,414,.98],[630,420,1.51],[624,421,1.47],[612,417,1.02],[602,431,.54]],m.enamel)
  panel([[600,411,-.12],[602,431,.54],[605,434,.52],[604,418,.16]],m.fold)
  panel([[614,414,.97],[626,417,1.29],[633,422,1.63],[629,422,1.54],[620,419,1.23]],m.frame)
  panel([[619,415,1.11],[623,416,1.21],[625,418,1.29],[622,417.5,1.22]],m.chrome)
  bridge([[627,403,.68],[634,405,.82],[644,416,1.52],[649,420,1.78]],m.steel)
  bridge([[646,418,1.65],[650,419,1.82],[646,423,1.91]],m.enamel)
  bridge([[645,423,1.88],[645,428,1.88]],m.vent)
  bridge([[643,429,1.87],[642,432,1.85]],m.edge)
  tube([640,430,1.78],[641,456,1.86],.035,m.spring)
  tube([644,431,1.82],[646,456,1.88],.048,m.enamel)
  bar([640,430,1.80],.052,m.enamel)
  bar([645,456,1.88],.034,m.hub)
  w.box([0,.75,1.76],[.25,.36,.17],m.frame)
  w.box([0,.95,1.78],[.19,.04,.14],m.chrome)
  for(const [a,b] of [
   [[621,447,1.29],[643,440,1.45]],[[614,451,1.32],[643,444,1.52]],
   [[621,447,1.29],[639,453,.64]]
  ])tube(a,b,.038,m.steel)
  tube([629,428,1.39],[617,449,1.32],.049,m.chrome)
  for(const side of [-1,1]){
   const a=new T.Vector3(...point([629,428,1.39])),b=new T.Vector3(...point([617,449,1.32]))
   a.x*=side;b.x*=side
   const axis=b.clone().sub(a),i=new T.Vector3(0,0,1).cross(axis).normalize(),j=axis.clone().cross(i).normalize()
   const pts=[]
   for(let k=0;k<100;k++){
     const q=k/99,phi=2*Math.PI*8*q
     pts.push(a.clone().addScaledVector(axis,q).addScaledVector(i,.065*Math.cos(phi)).addScaledVector(j,.065*Math.sin(phi)))
   }
   w.append(new T.TubeGeometry(new T.CatmullRomCurve3(pts),100,.012,6,false),m.chrome)
  }
  tube([619,406,.70],[610,400,.75],.022,m.hub)
  const mirrorHousing=point([609.5,400,.75])
  for(const side of [-1,1]){
    const g=new T.SphereGeometry(1,18,12);g.scale(.095,.052,.075)
    g.translate(side*mirrorHousing[0],mirrorHousing[1],mirrorHousing[2]);w.append(g,m.frame)
  }
  bridge([[617,454,.96],[616,458,1.47],[631,461,1.85],[644,461,1.93]],m.underside)
  w.finish()
}

export function vehicle(T,m,p,far) {
  const root=new T.Group(),body=new T.Group();root.add(body)
  if(far)pursuitBody(T,m,body)
  else desertBody(T,m,body,p)
  const wheels=[],links=[]
  const arms=workshop(T,body)
  const L=far?1.32:p[6],W=far?1.04:p[7]-.194
  // Crossmembers carry the two pivot rows. Boxed side rails overlap the
  // undertray, leaving the tire and spring envelopes outside the frame.
  const pivotY=far?.64:.85
  for(const zSide of [-1,1]){
    const axle=zSide*L
    for(const dz of [-.25,.23]){
      const z=zSide*(L+.22)+dz
      arms.box([0,pivotY+.105,z],[.80,.265,.125],m.frame)
    }
    arms.box([0,.62,axle],[.86,.129,.142],m.hub)
    for(const side of [-1,1]){
      const x=side*.4
      arms.box([x,pivotY+.094,zSide*(L-.07)],[.12,.19,1.19],m.frame)
      arms.box([x,(.62+pivotY)/2,axle],[.14,pivotY-.49,.18],m.hub)
      arms.rod([x,.63,axle],[x,pivotY+.11,axle+zSide*.46],.046,m.steel)
      if(!far){
        const tower=[side*(zSide>0?.47:.53),zSide>0?1.51:1.43,zSide*(zSide>0?1.89:1.58)]
        arms.rod([x,pivotY+.14,axle-.34],tower,.058,m.frame)
        arms.rod([x,pivotY+.14,axle+.34],tower,.058,m.frame)
      }
    }
  }
  for(const xSide of [-1,1])for(const zSide of [-1,1]){
    const steer=new T.Group(),tire=wheel(T,m,xSide,far)
    steer.position.set(xSide*W,.65,L*zSide);steer.add(tire);root.add(steer)
    wheels.push({steer,tire,xSide,zSide})
    for(const level of [0,1]){
      const y=.52+level*.21
      for(const dz of [-.25,.23]){
        const baseY=far?y+.12:y+.33
        arms.rod([xSide*.40,baseY,zSide*(L+.22)+dz],[xSide*(W-.07),y,zSide*L],.038,m.steel)
        arms.rod([xSide*.36,baseY,zSide*(L+.22)+dz],[xSide*.45,baseY,zSide*(L+.22)+dz],.058,m.hub)
      }
    }
    arms.rod([xSide*.40,.62,zSide*L],[xSide*(W-.12),.65,zSide*L],.052,m.frame)
    if(far)continue
    const top=new T.Vector3(xSide*(zSide>0?.47:.53),zSide>0?1.51:1.43,zSide*(zSide>0?1.89:1.58))
    const bottom=new T.Vector3(xSide*(W-.16),.51,zSide*(zSide>0?1.86:1.42))
    const shock=new T.Group();root.add(shock)
    const mount=workshop(T,shock),length=top.distanceTo(bottom)
    mount.rod([0,0,0],[0,length,0],.035,m.chrome)
    mount.rod([0,length*.36,0],[0,length,0],.053,m.hub)
    const path=[]
    for(let i=0;i<=126;i++){
      const a=i/126*Math.PI*2*9
      path.push(new T.Vector3(.079*Math.cos(a),length*(.32+.60*i/126),.079*Math.sin(a)))
    }
    mount.append(new T.TubeGeometry(new T.CatmullRomCurve3(path),144,.013,8,false),m.spring)
    mount.finish();links.push({bottom,top,shock,length})
  }
  arms.finish()
  return {root,body,wheels,links,W,L,update(t,travel,steering,bounce){
    body.position.y=bounce
    for(const {steer,tire,zSide} of wheels){steer.rotation.y=zSide>0?steering:0;tire.rotation.x=travel/.65}
    for(const {bottom,top,shock,length} of links){
      const delta=top.clone().sub(bottom);delta.y+=bounce
      shock.position.copy(bottom);shock.scale.y=delta.length()/length
      shock.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
    }
  }}
}
