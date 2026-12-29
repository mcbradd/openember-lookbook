import {at,Carving,clamp,ink,lakeDepth,lerp,paper,spline} from './carving.js'

function plume(b,a,m,c,width,color,kind=1,thickness=2) {
  b.tube([[...a,.15,.1],[...m,width,thickness],[...c,.06,.05]],color,kind,8,4)
}
// Pull the fine grooves onto the changing surface of a loft. Each mark
// follows meridians of its own section, including the far flank at inspection.
function gouge(b,controls,marks) {
  const path=spline(controls,5)
  for(const side of [-1,1])for(const [t,end,angle,turn,width] of marks) {
    const curve=[]
    for(let j=0;j<=7;j++) {
      const u=j/7,f=clamp(lerp(t,end,u))*(path.length-1),i=Math.min(path.length-2,Math.floor(f))
      const a=path[i],q=path[i+1],k=f-i
      const x=lerp(a[0],q[0],k), y=lerp(a[1],q[1],k),z=lerp(a[2],q[2],k)
      const dx=q[0]-a[0],dy=q[1]-a[1],l=Math.hypot(dx,dy)||1,phi=angle+turn*u
      const r=lerp(a[3],q[3],k)+.65,d=lerp(a[4],q[4],k)+.68
      curve.push([x-dy/l*r*Math.cos(phi),y+dx/l*r*Math.cos(phi),z+side*d*Math.sin(phi),.1+width*Math.sin(u*Math.PI),.6])
    }
    b.tube(curve,ink,0,6)
  }
}
function head(b,x,y,d,angle,size,bill,eyeColor) {
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const pt=(a,h,k)=>[x+size*(cs*a-sn*h),y+size*(sn*a+cs*h),d+k*size]
  b.tube([[-31,1,7,9],[-24,-1,12.5,12],[-12,-.5,12,12],[0,0,8.3,9],[11,1,4.8,6],[17,1,3.4,4]].map(([a,h,r,t])=>[...pt(a,h,0),r*size,t*size]),paper,1,20,3)
  b.tube([[-30,-6,.5],[-21,-10,3.1],[-7,-9.1,4.0],[2,-5,2.0],[10,-2,.25]].map(([a,h,r])=>[...pt(a,h,4),r*size,5*size]),ink,0,9,3)
  for(const flank of [-1,1]) {
    plume(b,pt(-32,-1,flank*8),pt(-20,-8,flank*10),pt(-2,-5,flank*8),2.3*size,ink,0,1.4)
    plume(b,pt(3,3,flank*8.8),pt(10,3,flank*7.5),pt(22,1,flank*3.5),1.1*size,ink,0,.5)
  }
  for(const side of [-1,1]) {
    b.lens(...pt(0,0,side*8.5),4.8*size,4.6*size,1.7*size,ink)
    b.lens(...pt(.1,.15,side*10.1),3.3*size,3.2*size,1.1*size,eyeColor)
    b.lens(...pt(.24,.1,side*11.1),2.15*size,2.0*size,.4*size,ink)
    b.lens(...pt(-.5,-.65,side*11.46),.84*size,.84*size,.25*size,paper)
    plume(b,pt(9,-1.2,side*4.4),pt(bill*.44,-.7,side*3.1),pt(bill*.89,.3,side*.8),1.22*size,paper,0,.52)
  }
  b.tube([[5,0,4.6,4.4],[16,1.1,4.9,4.0],[bill*.65,.8,2.7,2.3],[bill,.3,.14,.13]].map(([a,h,r,t])=>[...pt(a,h,0),r*size,t*size]),ink,0,14)
  for(let i=0;i<3;i++) plume(b,pt(-18,-10,4-i*2),pt(-40,1+i*2,3),pt(-63-i*2,31+i*3,0),1.15*size,ink,0,.55)
}
function feet(b,top,knee,ankle,d,flight=false) {
  const rr=flight?3.3:3.8
  b.tube([[...top,d,4.1,4.4],[...knee,d,rr,3.4],[...ankle,d,flight?2.6:2.8,2.4]],ink,8,16)
  b.lens(...knee,d,rr+1.0,rr+2.2,4.1,ink)
  b.tube([[top[0],top[1]+1,d+3.8,.38],[knee[0],knee[1],d+3.1,.67],[ankle[0],ankle[1]-1,d+2.5,.6]],flight?paper:[189,179,160],0,6)
  b.lens(knee[0]+.4,knee[1],d+4,.9,1.2,.5,paper)
  for(const [i,side] of [-1,0,1].entries()) {
    const [x,y]=ankle
    const end=flight?[x-14+side*4,y+16+i*2]:[x+(i===0?-17:23+i*3),y+(i-1)*2.3]
    b.tube([[x,y,d,3.1],[lerp(x,end[0],.56),lerp(y,end[1],.56),d+side*6,2],[...end,d+side*11,.44]],ink,8,12,2)
    if(flight) b.tube([[x,y,d+2.4,.8],[lerp(x,end[0],.56),lerp(y,end[1],.56),d+side*6+1.5,.7],[...end,d+side*11+1,.32]],paper,0,5)
  }
}
function folded(b,d,nod) {
  const up=nod*8
  b.tube([[339,351,d,.2,.2],[351,335-up*.3,d,14,14],[383,300-up*.6,d,29,29],[420,268-up,d,41,41],[453,242-up,d,40,40],[475,228-up,d,28,32],[484,235-up,d,18,25]],paper,1,28,4)
  // The carpal and primary group are present on both flanks of the folded bird.
  for(const side of [-1,1]) {
    const z=d+side*30
    for(let j=0;j<10;j++) {
      const u=j/9, a=[469-u*31,230+u*23-up,z], m=[426-u*38,273+u*9-up,z+side*(7+2*u)], p=[351-u*16+u*u*21,353-30*u-up*.3,z+side*4]
      plume(b,a,m,p,8.7-1.8*u,paper,1,3.5)
    }
    const wingZ=z+side*8
    const coverts=[[349,343-up*.35,wingZ,.1,.2],[382,301-up*.65,wingZ,17.4,6],[413,272-up,wingZ,22.5,7],[449,249-up,wingZ,20,7],[469,234-up,wingZ,11,4],[478,227-up,wingZ,.1,.2]]
    b.tube(coverts,paper,1,22,4)
    gouge(b,coverts,[[.12,.53,.53,.10,.93],[.21,.66,.84,.10,.65],[.38,.69,1.14,.08,.75],
      [.18,.63,1.42,.12,.8],[.24,.55,1.98,-.12,.64],[.44,.75,2.46,-.24,.94]])
    const etches=[
      [396,259,373,288,359,319],[387,268,368,301,357,325],
      [374,278,354,308,346,336],[364,292,348,317,341,340],
      [408,281,398,303,381,320],
      [398,290,386,313,371,328],[384,302,373,325,360,339],
      [371,309,356,332,348,347],[460,224,473,220,480,234]]
    for(const [ax,ay,mx,my,tx,ty] of etches){
      const z=wingZ+side*10
      plume(b,[ax,ay-up,z],[mx,my-up,z+side],[tx,ty-up,z],1.28,ink,0,.7)
    }
  }
}
function lakeHeron(b,eye) {
  const [x,y]=eye, nod=clamp((y-100)/180), d=lakeDepth(469.1)
  for(const [i,[hip,knee,foot]] of [[[429,313],[404+nod*4,389],[416,468]],[[447,305],[431+nod*2,389],[453,468]]].entries()){
    const z=d+(i?4:-4)
    feet(b,hip,knee,foot,z)
    b.tube([[hip[0]+4,hip[1]-14,z,8,8],[hip[0]-2,hip[1]+10,z,8,7],[hip[0]-7,hip[1]+32,z,2,2]],paper,1,12)
  }
  const shape=[
    [100,476,229,512,222,535,191,529,167,507,144,506,119],
    [140,476,233,519,230,540,207,538,178,529,146,540,124],
    [192,476,242,521,238,546,218,547,190,545,169,555,154],
    [250,476,248,522,248,550,230,560,208,561,185,577,178],
    [280,476,249,522,247,550,231,562,216,576,209,590,215]]
  const coords=at(shape,y), angle=at([[96,.07],[102,.24],[113,.55],[139,.93],[170,1.29],[193,1.46],[224,1.60],[251,1.85],[280,2.28]],y)[0]
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const neck=[]
  for(let j=0;j<coords.length;j+=2) neck.push([coords[j],coords[j+1],d,[33,20,13,11,10.7,10][j/2],[30,18,13,11,11,10][j/2]])
  neck.push([x-26*cs,y-26*sn,d,10.5,10.5],[x-12*cs,y-12*sn,d,9.5,10])
  b.tube(neck,paper,1,24,4)
  gouge(b,neck,[[.03,.28,.40,.22,1.0],[.05,.23,.65,.14,1.14],[.08,.28,.85,-.02,.6],[.12,.25,1,.06,.55],[.16,.31,1.15,-.11,.56],[.27,.45,2.67,-.15,.4],[.48,.64,2.37,.31,.55],[.49,.61,2.14,.12,.45],[.73,.84,.49,.21,.51]])
  for(const side of [-1,1]) {
    for(let j=0;j<8;j++) {
      const u=j/7, yy=246+nod*8, xx=472+u*48
      plume(b,[xx+11, yy-7-7*u,d+side*(15-3*u)],[xx+4,yy+3-8*u,d+side*(17-6*u)],
        [xx-5,yy+17-9*u,d+side*(19-8*u)],1.15,ink,0,.5)
    }
  }
  folded(b,d,nod)
  head(b,x,y,d,angle,1,lerp(83,59,nod**1.6),[211,146,48])
}

// Each row runs from shoulder to carpal fan and pairs the quill root with
// the free end of its vane. The four joint configurations are observations
// of one wing cycle. Between them the fan opens in depth as it foreshortens.
const plumage=[
 [
  [[508,254,434,296],[479,222,407,258],[451,175,380,223],[436,152,357,193],[420,136,332,157],[410,130,310,121],[402,121,306,85],[394,111,309,59],[386,104,311,48]],
  [[535,241,476,230],[528,212,465,195],[535,172,468,154],[548,150,478,127],[559,137,491,96],[563,123,511,65],[563,109,531,46],[566,95,552,36],[572,85,581,35]]
 ],[
  [[520,248,449,312],[494,244,433,309],[475,246,414,313],[465,249,395,317],[457,252,373,318],[450,258,351,311],[446,261,341,300],[442,263,340,289],[439,265,347,280]],
  [[544,241,551,260],[570,232,582,262],[590,228,612,262],[610,230,641,260],[625,231,663,258],[642,234,683,251],[653,236,704,248],[662,238,719,243],[667,240,725,238]]
 ],[
  [[533,239,457,320],[510,231,447,337],[495,212,440,355],[493,204,436,371],[484,215,431,379],[476,227,427,365],[470,236,425,345],[464,245,428,325],[459,250,433,303]],
  [[549,227,518,293],[580,218,546,298],[605,214,580,298],[618,221,615,309],[637,243,649,326],[649,260,672,342],[657,272,691,341],[662,279,704,336],[673,289,713,329]]
 ],[
  [[528,246,456,300],[505,231,430,290],[480,213,412,272],[474,185,405,254],[467,167,382,266],[457,171,360,291],[445,181,341,304],[435,190,338,297],[423,199,343,280]],
  [[534,229,544,268],[553,206,573,274],[570,181,596,277],[588,164,618,277],[597,160,640,283],[600,170,643,275],[596,177,635,252],[592,187,621,239],[586,195,612,223]]
 ]
]
// At the cut the bird finally lifts both feet and turns the near fan towards
// the camera. Its shortening is independent of the wrist reversal.
const lastStroke=[
  [[556,215,565,337],[548,226,560,350],[549,239,547,354],[553,248,534,369],
   [549,253,517,380],[530,249,509,371],[515,253,489,343],[505,256,467,316],[492,264,450,297]],
  [[596,218,565,278],[610,211,597,280],[632,210,628,283],[647,215,654,284],
   [663,222,681,282],[674,226,712,281],[689,234,735,273],[703,237,767,264],[718,241,788,248]]
]
function wing(b,phase,index,d,moveX,moveY,shapeDx=0,shapeDy=0,last=0) {
  const stages=[[0,0],[10,1],[19,2],[25,3],[36,0]]
  let st=0
  while(st<3 && phase>stages[st+1][0])st++
  const [a,sa]=stages[st],[c,sc]=stages[st+1]
  const u=clamp((phase-a)/(c-a)), mix=u*u*(3-2*u)
  const stations=plumage[sa][index].map((row,j)=>row.map((v,k)=>
    lerp(lerp(v,plumage[sc][index][j][k],mix)+(k%2===0?moveX+shapeDx*(j/8)**1.8:moveY+shapeDy*(j/8)**1.8),lastStroke[index][j][k],last)))
  const side=index?-1:1, ribs=[]
  const feather=(root,tip,width,zt,role,color,depth)=>{
    const dx=tip[0]-root[0],dy=tip[1]-root[1],len=Math.hypot(dx,dy)||1
    const bow=side*(len>63?3.7:2)
    const section=(t,w)=>[root[0]+dx*t-bow*(dy/len)*Math.sin(t*Math.PI),
      root[1]+dy*t+bow*(dx/len)*Math.sin(t*Math.PI),zt+side*t*8,w,Math.max(.15,depth*Math.sin(t*Math.PI))]
    b.tube([section(0,.3),section(.24,width*.64),section(.58,width),section(.87,width*.83),section(.96,width*.46),section(1,.06)],color,role,10,2)
  }
  for(let j=0;j<25;j++){
    const f=j/24*8,i=Math.min(7,Math.floor(f)),t=f-i
    const [x,y,ex,ey]=stations[i].map((v,k)=>lerp(v,stations[i+1][k],t))
    const thick=clamp(Math.hypot(stations[i+1][2]-stations[i][2],stations[i+1][3]-stations[i][3])/5.3+2.1,3.3,11.7)
    const z=d+side*(18+j*4.35)
    feather([x,y],[ex,ey],thick,z,7,ink,2.8)
    const extent=.45-.13*j/24, mx=lerp(x,ex,extent),my=lerp(y,ey,extent)
    // Upper and lower coverts enclose the feather bases on both flanks.
    for(const flank of [-1,1]) feather([x+1,y-1],[mx,my],thick*.82,z+flank*3.5,1,paper,2)
    ribs.push([x,y,z,Math.max(1.5,8.5-j*.32),Math.max(1.2,6-j*.16)])
  }
  b.tube(ribs,paper,1,12)
}
const flightPose=[
  [80,617,184,351,454,378,459,0,0],[90,630,179,356,442,379,456,7,-6],
  [96,643,169,369,438,393,445,15,-16],[100,651,171,383,432,403,443,20,-20],
  [106,638,177,376,452,396,458,16,-8],[114,632,177,370,454,389,454,15,-3],
  [120,640,177,368,451,395,452,19,-5],[128,652,175,381,446,400,449,24,-10],
  [134,641,170,385,445,402,448,23,-14],[140,638,174,380,455,397,456,18,-5],
  [149,635,179,379,453,395,455,17,-3],[152,639,177,383,451,404,455,21,-6],
  [155,650,162,405,440,426,442,34,-20],[159,668,137,449,420,472,419,56,-49]
]
function flying(b,frame) {
  const [ex,ey,ax,ay,bx,by,dx,dy]=at(flightPose,frame)
  const d=lakeDepth(474), k=35*clamp(frame-158)
  const phase=frame<116?frame-80:frame<149?at([[116,0],[119,1.6],[120,2.5],[123,5.0],[126,10],[129,13],[132,16],[135,19],[138,22.7],[140,25],[145,32],[149,36]],frame)[0]:(frame-149)*1.25
  const last=clamp((frame-154)/5)**1.6
  wing(b,phase,1,d,frame>=149?dx-17:0,frame>=149?dy+4:0,frame>=116 && frame<=140?at([[116,10],[118,39],[120,61],[123,61],[126,22],[129,11],[135,0],[140,0]],frame)[0]:0,frame>=116&&frame<129?at([[116,0],[120,32],[124,19],[129,0]],frame)[0]:0,last)
  for(const [i,[x,y]] of [[ax,ay],[bx,by]].entries()){
    const hip=[451+dx+i*19,320+dy], knee=[417+dx+i*15+k*.06,372+dy*.9]
    feet(b,hip,knee,[x,y],d+i*6-3,true)
    b.tube([[hip[0]+10,hip[1]-22,d+i*5,13,14],[hip[0],hip[1],d+i*5,8,8],[hip[0]-13,hip[1]+20,d+i*5,1.3,1.8]],paper,1,12,2)
  }
  const keel=[[399+dx,330+dy,d,.3,.2],[431+dx,312+dy,d,11,12],[466+dx,288+dy,d,21,25],[500+dx,263+dy,d,28,35],[531+dx,252+dy,d,20.5,26],[553+dx,254+dy,d,16,19],[ex-34,ey+62,d,10,10],[ex-26,ey+47,d,8,9],[ex-31,ey+25,d,8.5,9],[ex-28,ey+8,d,8,9],[ex-15,ey,d,8.7,9]]
  b.tube(keel,paper,1,24,4)
  gouge(b,keel,[[.02,.24,.45,.32,1.4],[.03,.25,.70,.13,.77],[.09,.29,.81,.19,.9],
    [.16,.32,.32,.59,1.1],[.18,.35,.70,.47,1.0],[.29,.45,.62,-.27,1.25],
    [.31,.49,.79,-.33,.85],[.35,.55,.80,-.44,.91],[.38,.52,1.12,-.32,.73],[.56,.67,.65,.21,.67],
    [.63,.78,2.42,.18,.61],[.71,.82,2.25,-.23,.62]])
  for(let j=0;j<7;j++){
    const tail=[396+dx+j*2.9,326+dy+j*1.4,d+j*2]
    plume(b,[485+dx,283+dy,d+12],[446+dx,307+dy,d+16],tail,4.4,paper,1,2.3)
  }
  head(b,ex,ey,d,at([[80,.28],[90,.30],[100,.46],[116,.28],[120,.22],[129,.52],[136,.61],[140,.43],[149,.26],[159,.46]],frame)[0],.76,91,[188,171,140])
  wing(b,phase,0,d,frame>=149?dx-17:0,frame>=149?dy+4:0,0,0,last)
}

function boat(b,shot,frame) {
  const x=shot===0?659:675, y=shot===0?452.5:462, d=lakeDepth(y+2)
  const motion=shot===0?Math.sin(frame*.11):Math.sin(frame*.08)
  const hull=[]
  for(let j=0;j<=24;j++) {
    const t=j/24, span=Math.sin(t*Math.PI)**.75, xx=x+(t-.5)*120
    const yy=y-(1-span)*10-10, z=d
    const row=[[xx,yy,z-15*span],[xx,yy+12*span,z-9*span],[xx,yy+13*span,z],[xx,yy+12*span,z+9*span],[xx,yy,z+15*span],[xx,yy+2.3,z+13*span],[xx,yy+7*span,z],[xx,yy+2.3,z-13*span]]
      .map(p=>b.point(p,ink,4))
    if(hull.length) for(let i=0;i<8;i++) b.quad(hull.at(-1)[i],row[i],row[(i+1)%8],hull.at(-1)[(i+1)%8])
    hull.push(row)
  }
  const cx=x+1+motion*1.3,cy=y-31.5+(shot===0?0:-1)
  b.tube([[cx-2,y+1,d,7,5],[cx-1,cy+8,d,8,5],[cx+1,cy+3,d,5,4],[cx+2,cy,d,.9,2]],ink,4,12,2)
  b.lens(cx+1.6,cy-4.4,d,4.8,5.9,4.5,ink,4)
  b.tube([[cx-9,cy-5,d,.5],[cx-2,cy-5.4,d,1.5],[cx+4,cy-5.7,d,.8]],ink,4)
  for(const i of [-1,1]) {
    const end=[cx-12+i*2+motion*4,cy+15-motion*3,d+i*4]
    b.tube([[cx,cy+4,d+i*3,3],[cx-4,cy+11,d+i*3,2.8],[...end,1.7]],ink,4,7)
    if(shot!==0) b.tube([[end[0]-13,end[1]-17,d+i*5,1],[...end,1.2],[end[0]+25,end[1]+27,d+i*12,1.5]],ink,4,6)
  }
}

function flock(b,frame,tracks) {
  const frames=Object.keys(tracks).map(Number).filter(v=>v>=160)
  let i=0
  while(i+1<frames.length && frames[i+1]<frame) i++
  const a=frames[i],c=frames[Math.min(i+1,frames.length-1)],u=clamp((frame-a)/(c-a||1))
  for(let j=0;j<4;j++) {
    const A=tracks[a][j],C=tracks[c][j]
    const [x,y,w,h]=A.map((v,k)=>lerp(v,C[k],u))
    const span=w/49, depth=-20+j*36
    // Long neck, bill and two trailing feet give the distant cranes their
    // distinctive silhouette even when the wings are edge-on at reversal.
    const aWing=Math.cos((frame-160)*.27+j*.45), direction=aWing<0?1:-1
    const cy=y-direction*h*.24
    b.tube([[x-w*.57,cy-1,depth,.15],[x-w*.44,cy-2,depth,1.5*span],[x-w*.30,cy-1,depth,1.15*span],[x-w*.15,cy+1,depth,1.5*span],[x+.03*w,cy+2,depth,4.0*span],[x+w*.22,cy+3,depth,3*span],[x+w*.39,cy+5,depth,.45]],ink,4,10,2)
    for(const side of [-1,1]){
      const dz=side*(12+13*(1-Math.abs(aWing)))
      const ax=x+w*.10,ay=cy+1, ex=x+w*(.16+side*.10),ey=cy+direction*h*.49
      b.tube([[x-2,cy,depth,3.1],[ax,ay+direction*h*.29,depth+dz*.5,4.0],[ex,ey,depth+dz,1.8],[ex+w*.07,cy+direction*h*.72,depth+dz*1.21,.16]],ink,4,8,2)
      for(let k=0;k<4;k++) plume(b,[ax,ay,depth+dz*.5],[ex+k*.65,ey,depth+dz],[ex+2+k,cy+direction*(h*.68-k*1.7),depth+dz*1.3],1.3,ink,4,.7)
      b.tube([[x+w*.20,cy+3,depth+side,1.3],[x+w*.43,cy+7,depth+side*2,.7],[x+w*.50,cy+7+side,depth+side*2,.3]],ink,4,6)
    }
  }
}
export function animals(T,measured,frame,shot) {
  const b=new Carving()
  boat(b,shot,frame)
  if(shot===0) lakeHeron(b,at(measured.eye,frame))
  else if(shot===1) flying(b,frame)
  else flock(b,frame,measured.tracks)
  return b.geometry(T)
}

