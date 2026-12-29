/** The quay is one miniature boat. Bow, stern, bulwarks, deck and planks share a loft. */
const profiles = [
  [-2.39, .413,1.16],[-2.18,.48,1.01],[-1.91,.67,.85],[-1.54,.92,.73],
  [-1.06,1.07,.70],[-.48,1.13,.70],[.06,1.15,.70],[.55,1.15,.70],
  [1.03,1.055,.72],[1.45,.846,.77],[1.76,.637,.825],[2.00,.395,.885],[2.25,.035,.96]
]
export function hullProfile(z) {
  let i=0
  while(i<profiles.length-2 && profiles[i+1][0]<z)i++
  const [a,w,h]=profiles[i],[b,v,j]=profiles[i+1]
  const t=Math.max(0,Math.min(1,(z-a)/(b-a)))
  return [w+(v-w)*t,h+(j-h)*t]
}
export function buildBoat(A,root,shot) {
  const {T,box,egg,beam,cyl,rope,skin,mesh,group,rand,tint}=A
  const night=shot===1, close=shot===2
  const c=(day,wet,evening=day)=>close?evening:night?wet:day
  const hull=c('#184589','#102658','#132956'),rim=c('#4e77ac','#465381','#47557e')
  const wood=c('#df9f67','#bc7849','#eea25f'), umber=c('#805037','#663729','#92512a')
  const wall=c('#fff3db','#bba79a','#a4857a'), navy=c('#294978','#243251','#242640')
  const roof=c('#ed7871','#c35766','#c25b68'), roofDark=c('#a25050','#662f46','#702937')
  const counter=c('#eaa553','#efac64','#fbb55f')
  const bottom=.075, deckY=.582
  function shell(outerLow,outerHigh,innerLow,innerHigh,color,heightLow,heightHigh,kind='hull'){
    const pts=[],tri=[],count=68
    for(let i=0;i<count;i++){
      const u=i/(count/2-1),side=i<count/2?1:-1
      const t=side===1?u:(count-1-i)/(count/2-1)
      const z=profiles[0][0]+(profiles.at(-1)[0]-profiles[0][0])*t
      const [w,h]=hullProfile(z)
      for(const [scale,y] of [[outerLow,heightLow],[outerHigh,heightHigh],[innerHigh,heightHigh],[innerLow,heightLow]]){
        pts.push([w*scale*side,bottom+(h-bottom)*y,z*(.82+.18*y)])
      }
    }
    for(let i=0;i<count;i++)for(let k=0;k<4;k++){
      const j=(i+1)%count,n=(k+1)%4
      tri.push(i*4+k,i*4+n,j*4+n,i*4+k,j*4+n,j*4+k)
    }
    const m=skin(root,pts,tri,color,kind)
    m.material.side=T.DoubleSide
  }
  for(let i=0;i<4;i++){
    const lo=i*.222,hi=(i+1)*.222
    shell(.79+.21*lo, .81+.21*hi,.75+.19*lo,.76+.21*hi,tint(hull,1+i*.075),lo,hi)
  }
  shell(.99,1.015,.927,.927,rim,.878,1)
  const lipVerts=[],lipTris=[]
  for(let i=0;i<68;i++){
    const z=-2.39+4.64*(i<34?i:67-i)/33,sign=i<34?1:-1,[width,height]=hullProfile(z)
    for(const q of [.927,1.013])lipVerts.push([q*width*sign,height+.001,z])
  }
  for(let i=0;i<68;i++){
    const j=(i+1)%68
    lipTris.push(i*2,j*2,j*2+1,i*2,j*2+1,i*2+1)
  }
  const rimTop=skin(root,lipVerts,lipTris,c('#7b98bc','#79819f','#727a94'),'hull')
  rimTop.material.side=T.DoubleSide
  const keel=[],keelTriangles=[]
  for(let i=0;i<=64;i++){
    const paramZ=-2.39+4.64*i/64, [w,h]=hullProfile(paramZ)
    const frac=(deckY-bottom)/(h-bottom)
    keel.push([-w*.79,bottom,paramZ*.82],[w*.79,bottom,paramZ*.82],
      [-w*(.78+.20*frac),deckY-.010,paramZ*(.82+.18*frac)],[w*(.78+.20*frac),deckY-.010,paramZ*(.82+.18*frac)])
    if(i){
      const k=i*4
      for(const [a,b] of [[0,1],[3,2],[2,0],[1,3]])keelTriangles.push(k-4+a,k-4+b,k+b,k-4+a,k+b,k+a)
    }
  }
  const core=skin(root,keel,keelTriangles,hull,'hull');core.material.side=T.DoubleSide
  const nPlanks=18
  for(let i=0;i<nPlanks;i++){
    const x=(i-(nPlanks-1)/2)*.134
    const points=[],faces=[]
    const w=.065
    for(let k=0;k<=64;k++){
      const referenceZ=-2.39+4.64*k/64
      const [breadth,bulwark]=hullProfile(referenceZ)
      const fraction=Math.min(1,(deckY-bottom)/(bulwark-bottom))
      const z=referenceZ*(.82+.18*fraction)
      const width=breadth*(.766+.205*fraction)*.976
      points.push([Math.max(-width,Math.min(width,x-w)),deckY,z],
        [Math.max(-width,Math.min(width,x+w)),deckY,z])
      if(k){const j=k*2;faces.push(j-2,j,j-1,j,j+1,j-1)}
    }
    skin(root,points,faces,tint(wood,.85+rand()*.34),'deck')

  }
  // The bow cap projects above all four plank courses.
  cyl(root,[.012,.947,2.235],.165,.158,.235,umber,'hull')
  cyl(root,[.012,1.067,2.235],.148,.150,.026,wood,'hull')
  cyl(root,[.012,1.083,2.235],.119,.115,.014,tint(wood,1.23),'hull')
  const capRing=mesh(root,new T.TorusGeometry(.120,.006,6,32),umber,'hull',[.012,1.080,2.235])
  capRing.rotation.x=Math.PI/2
  // Cabin solid, gable walls and the open serving hatch.
  box(root,[0,1.24,-.95],[1.73,1.32,.84],wall,'hut',.015)
  box(root,[0,.80,-.08],[1.76,.45,.99],navy,'hut',.01)
  const gable = new T.Shape()
  gable.moveTo(-1.45,1.90);gable.lineTo(-.51,2.625);gable.lineTo(.43,1.90);gable.closePath()
  for(const side of [-1,1]){
    const gp=new T.ExtrudeGeometry(gable,{depth:.045,bevelEnabled:false})
    // Local shape coordinates are (z,y), thickness extends toward the center.
    gp.rotateY(-Math.PI/2)
    mesh(root,gp,wall,'hut',[side*.856,0,0])
    box(root,[side*.846,1.30,-.52],[.106,1.40,1.72],wall,'hut',.018)
    for(const z of [-1.35,.30])box(root,[side*.865,1.32,z],[.115,1.48,.119],navy,'timber',.012)
    box(root,[side*.896,1.97,-.51],[.08,.073,1.65],umber,'timber')
    box(root,[side*.899,2.20,-.51],[.075,.43,.087],navy,'timber')
    // Door with recessed lower panels and four glazed upper lights on each gable.
    box(root,[side*.909,1.25,-.55],[.08,1.24,.98],umber,'door',.018)
    box(root,[side*.955,1.51,-.55],[.025,.51,.79],A.material(c('#ffe18b','#ffc75d','#ffbb53'),'lit'),'window',.008)
    for(const z of [-.95,-.55,-.15])box(root,[side*.978,1.50,z],[.030,.51,.031],wood,'door')
    box(root,[side*.980,1.52,-.55],[.033,.032,.82],wood,'door')
    for(let i=0;i<5;i++)box(root,[side*.955,.98,-.90+i*.174],[.036,.51,.159],tint(wood,.66+.20*rand()),'door',.008)
    cyl(root,[side*.984,1.074,-.85],.030,.031,.045,umber,'door',10).rotation.z=Math.PI/2
    for(const z of [-1.32,.27])box(root,[side*.90,.613,z],[.085,.071,.13],rim,'timber')
  }
  for(const side of [-1,1]){
    box(root,[side*.786,1.517,-.097],[.026,.944,.785],A.material(c('#ffcf88','#ffd176','#ffc56a'),'lit'),'window',.005)
  }
  box(root,[0,1.49,-.50],[1.59,.91,.12],A.material(c('#fac477','#ffcb69','#ffc969'),'lit'),'window',.012)
  box(root,[0,1.001,-.175],[1.63,.084,.57],tint(counter,.88),'counter',.014)
  for(let i=0;i<9;i++)box(root,[-.775+i*.19,.80,.412],[.182,.44,.054],tint(navy,.84+rand()*.19),'hut',.004)
  const counterX=close?-.100:-.044,counterZ=close?.381:.305,counterWidth=close?1.265:1.38
  const top=box(root,[counterX,1.028,counterZ],[counterWidth,.096,.36],counter,'counter',.013)
  top.rotation.y=close?-.061:0
  const skirt=box(root,[counterX,.994,counterZ],[counterWidth+.003,.039,.364],c('#b86a37','#934d31','#9b4c32'),'counter',.008)
  skirt.rotation.y=top.rotation.y
  box(root,[-.14,close?1.069:1.138,-.300],[1.12,.085,.35],counter,'counter',.009)
  for (const x of [-.63,.56])box(root,[x,.938,.403],[.065,.16,.11],umber,'counter',.008)
  // Tile shapes lie against both pitched planes. Rounded scallops, radiused joins
  // and slight spacing separate the individual terracotta pieces in silhouette.
  const slope=.640, slopeAngle=Math.atan(slope), ridgeZ=-.508
  for(const side of [-1,1]){
    const base=box(root,[0,2.245,ridgeZ+side*.50],[2.055,.037,1.18],roofDark,'roof',.01)
    base.rotation.x=side*slopeAngle
    for(let row=0;row<3;row++){
      for(let col=0;col<6;col++){
        const outer=(row+1)/3, z=ridgeZ+side*outer
        const w=.342,h=row===0?.397:.453,r=.091
        const pts=[],faces=[],nx=12,nz=5
        const xx=(col-2.5)*.354
        for(let bottom=0;bottom<=1;bottom++)for(let iz=0;iz<=nz;iz++)for(let ix=0;ix<=nx;ix++){
          const u=ix/nx,v=iz/nz
          const sx=(u-.5)*w, edge=Math.max(0,Math.abs(sx)-(w/2-r))
          const rounded=r-Math.sqrt(Math.max(0,r*r-edge*edge))
          const dz=(v-1)*h-v*rounded
          const top=.042+.012*Math.sin(u*Math.PI)**.80+.008*Math.pow(1-v,2)+.022*v
          const y=top-.056*bottom
          pts.push([xx+sx,2.606-outer*slope+.014*(2-row)+Math.cos(slopeAngle)*y-Math.sin(slopeAngle)*dz,
            z+side*(Math.sin(slopeAngle)*y+Math.cos(slopeAngle)*dz)])
        }
        const sideSize=(nx+1)*(nz+1)
        function quad(a,b,c,d){faces.push(a,b,c,a,c,d)}
        for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
          const k=iz*(nx+1)+ix
          quad(k,k+nx+1,k+nx+2,k+1);quad(k+sideSize,k+sideSize+1,k+sideSize+nx+2,k+sideSize+nx+1)
        }
        const border=[]
        for(let ix=0;ix<=nx;ix++)border.push(ix)
        for(let iz=1;iz<=nz;iz++)border.push(iz*(nx+1)+nx)
        for(let ix=nx-1;ix>=0;ix--)border.push(nz*(nx+1)+ix)
        for(let iz=nz-1;iz>0;iz--)border.push(iz*(nx+1))
        const sideOffset=pts.length
        for(const k of border)pts.push(pts[k],pts[k+sideSize])
        for(let k=0;k<border.length;k++){
          const a=sideOffset+k*2,b=sideOffset+((k+1)%border.length)*2
          quad(a,b,b+1,a+1)
        }
        const lip=[],lipFaces=[]
        for(let ix=0;ix<=nx;ix++){
          const k=nz*(nx+1)+ix
          for(const layer of [k,k+sideSize]){
            const [lx,ly,lz]=pts[layer];lip.push([lx,ly,lz+side*.0008])
          }
          if(ix){const j=ix*2;lipFaces.push(j-2,j,j-1,j,j+1,j-1)}
        }
        const edge=skin(root,lip,lipFaces,tint(roof,.51),'roof');edge.material.side=T.DoubleSide
        if(side<0)for(let j=0;j<faces.length;j+=3)[faces[j],faces[j+2]]=[faces[j+2],faces[j]]
        const tile=skin(root,pts,faces,tint(roof,.91+rand()*.15),'roof')
        tile.material.side=T.DoubleSide

      }
    }
  }
  beam(root,[-1.078,2.65,ridgeZ],[1.08,2.65,ridgeZ],.089,tint(wood,1.1),'ridge',.087,24)
  for(const x of [-1.01,1.01])beam(root,[x-.013,2.65,ridgeZ],[x+.013,2.65,ridgeZ],.093,umber,'ridge',.093,24)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.367, width=.35,depth=.34,r=.082
    const outline=new T.Shape()
    outline.moveTo(-width/2,0);outline.lineTo(-width/2,depth-r)
    outline.quadraticCurveTo(-width/2,depth,-width/2+r,depth)
    outline.quadraticCurveTo(0,depth+.012,width/2-r,depth)
    outline.quadraticCurveTo(width/2,depth,width/2,depth-r)
    outline.lineTo(width/2,0);outline.closePath()
    const flap=new T.ExtrudeGeometry(outline,{depth:.034,bevelThickness:.008,bevelSize:.008,bevelSegments:2,curveSegments:6})
    flap.rotateX(Math.PI/2)
    const o=mesh(root,flap,c('#ee6c57','#a93c50','#ad3d3d'),'awning',[x,2.046,.281])
    o.rotation.x=.92
  }
  function lantern(x,y,z) {
    beam(root,[x,y+.19,z],[x,y+.38,z],.018,umber,'lantern')
    for(const s of [-1,1])cyl(root,[x,y+s*.181,z],.084,.083,.059,c('#884c26','#713c22','#813c0c'),'lantern',18)
    const pts=[]
    for(let k=0;k<=20;k++){
      const v=k/20,round=Math.pow(Math.max(0,Math.sin(v*Math.PI)),.32)
      pts.push([.073+.057*round+.0015*Math.cos(k*Math.PI),-.157+v*.314])
    }
    const shade=new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),28)
    mesh(root,shade,c('#ffe989','#ffe58b','#ffd665'),'lantern',[x,y,z],'lit')
    for(let k=-3;k<=3;k++){
      const dy=k*.035,rad=.131-Math.max(0,Math.abs(dy)-.068)*.31
      const g=new T.TorusGeometry(rad,.0011,5,28)
      const band=mesh(root,g,c('#f6d275','#eabd65','#e7ab40'),'lantern',[x,y+dy,z],'lit')
      band.rotation.x=Math.PI/2
    }
  }
  for(const [x,y,z] of [[close?-.977:-.958,close?1.672:1.655,close?.476:.493],[.97,1.65,.50],[-1.075,1.73,-1.433],[1.076,1.73,-1.433]])lantern(x,y,z)
  // Dishes include concave bowls with food inside and raised ceramic rims.
  function dish(x,y,z,r,bowl=false,food='noodles'){
    const h=bowl?r*.64:r*(close?.28:.19)
    const path=[[0,0],[r*.65,0],[r*.88,.20*h],[r,h*.85],[r*.98,h],[r*.88,h],[r*.82,.57*h],[r*.57,.24*h],[0,.24*h]]
    const g=new T.LatheGeometry(path.map(([a,b])=>new T.Vector2(a,b)),36)
    mesh(root,g,c('#fff8e4','#f9e5ca','#fff2df'),'food',[x,y,z])
    cyl(root,[x,y+h*.61,z],r*.84,r*.82,h*.15,food==='stew'?'#8a391c':close?'#cf8039':'#ffd68d','food',30)
    if(food==='stew'){
      for(let i=0;i<12;i++){
        const a=rand()*6.28,d=r*.7*Math.sqrt(rand())
        const veg=egg(root,[x+Math.cos(a)*d,y+h*.72+rand()*h*.14,z+Math.sin(a)*d],
          [r*.24,h*.225,r*.18],['#ae441b','#ed842a','#7f9e37','#bc3917'][i%4],'food',8,'facet')
        veg.rotation.y=rand()*5
      }
    } else {
      const pts=[]
      for(let i=0;i<65;i++){
        const t=i/64,a=t*Math.PI*6.5+.07*Math.sin(t*19)
        pts.push([x+Math.cos(a)*t*r*.78,y+h*.82+.004*t,z+Math.sin(a)*t*r*.74])
      }
      rope(root,pts,r*(close?.069:.060),'#fff2c0','food',72)
      if(food==='egg')egg(root,[x,y+h*(close?1.02:.9),z],[r*.28,r*.08,r*.22],'#e88422','food')
    }
  }
  dish(close?-.556:-.539,1.077,close?.357:.337,.151,true,'stew')
  dish(close?-.188:-.138,1.077,close?.330:.271,.194,false,'egg')
  dish(close?.188:.264,1.077,close?.355:.255,.190)
  for(let k=0;k<3;k++)dish(-.49+k*.35,close?1.114:1.182,-.312,.150,k===2,k===1?'stew':'noodles')
  cyl(root,[-.174,.731,.79],.057,.064,.30,umber,'stool',14)
  const seat=[[.039,-.042],[.149,-.042],[.164,-.032],[.166,.030],[.158,.042],[.049,.042],[.040,.033],[.036,-.026],[.039,-.042]]
  mesh(root,new T.LatheGeometry(seat.map(([r,y])=>new T.Vector2(r,y)),40),close?'#ffbd72':wood,'stool',[-.174,.870,.79])
  cyl(root,[-.174,.878,.79],.042,.04,.029,'#882918','stool',24)
  const cup=[[-.0,0],[.100,0],[.132,.213],[.13,.234],[.117,.237],[.110,.206],[.082,.026],[0,.026]]
  mesh(root,new T.LatheGeometry(cup.map(([r,y])=>new T.Vector2(r,y)),28),c('#5686d1','#4868a5','#4766a1'),'cup',[close?-.676:-.63,deckY,close?.628:.605])
  function plant(x,z,s,count){
    for(let i=0;i<count;i++){
      const phi=i*2.40+rand()*.43
      const height=(.21+.26*rand())*s
      const leaf=egg(root,[x+Math.sin(phi)*.085*s,deckY+height*.43,z+Math.cos(phi)*.085*s],
        [.087*s,height*.57,.049*s],c(['#56b84f','#83c75d','#329252','#82ca5c'][i%4],['#338640','#457a37','#315b37','#51984d'][i%4],['#3d9c60','#5c9c4b','#316e48','#4e984e'][i%4]),'plants',12)
      leaf.rotation.z=-Math.sin(phi)*.50;leaf.rotation.x=Math.cos(phi)*.51
    }
  }
  for(const [x,z,s] of [[close?-.985:-.985,close?.07:.29,close?1.20:1.07],[close?.87:.84,close?.445:.32,1.20],[-.84,-1.38,.78],[.81,-1.42,.8]])plant(x,z,s,9)
  // Landing is a slanted gangway with independent decking and timber footings.
  const dockSlope=.37
  for(let k=0;k<8;k++){
    const x=-2.10+.111*k, y=.402+(x+2.08)*dockSlope
    const board=box(root,[x,y,-.56],[.108,.075,.69],tint(wood,.77+.31*rand()),'dock',.014)
    board.rotation.z=Math.atan(dockSlope)

  }
  for(const z of [-.915,-.199]){
    const rail=box(root,[-1.69,.514,z],[.94,.112,.065],umber,'dock',.008)
    rail.rotation.z=Math.atan(dockSlope)
    for(const x of [-2.065,-1.289]){
      const y=.41+(x+2.065)*dockSlope
      cyl(root,[x,(y+.14)/2,z],.053,.055,y+.16,wood,'dock',12)
    }
  }
  if(night){
    const x=-1.90,z=-1.625
    box(root,[x,.28,z],[.59,.49,.58],umber,'crate',.024)
    for(let i=0;i<3;i++){
      for(const side of [-1,1]){
        box(root,[x,.12+i*.144,z+side*.294],[.55,.135,.026],tint(wood,.58+rand()*.17),'crate',.009)
        box(root,[x+side*.302,.12+i*.144,z],[.027,.135,.54],tint(wood,.57+rand()*.2),'crate',.01)
      }
      box(root,[x-.188+i*.188,.537,z],[.174,.049,.559],tint(wood,.79+.16*rand()),'crate',.008)
    }
    for(const dx of [-.28,.28])for(const dz of [-.275,.275])box(root,[x+dx,.287,z+dz],[.058,.52,.058],umber,'crate',.007)
  }
  A.contact(root,[-.17,deckY+.006,.79],.235,.215,.64)
  if(close)A.contact(root,[-.174,deckY+.007,.79],.144,.145,.89)
  A.contact(root,[-.63,deckY+.006,.61],.198,.198,.65)
  A.contact(root,[0,deckY+.004,.40],.97,.35,.59)
  for(const x of [-.98,.84])A.contact(root,[x,deckY+.005,.31],.21,.27,.58)
  const dishes=close?[[-.556,.357,.151],[-.188,.330,.194],[.188,.355,.190]]:
    [[-.539,.337,.17],[-.138,.271,.21],[.264,.255,.21]]
  for(const [x,z,r] of dishes)A.contact(root,[x+.020,1.078,z-.009],r*1.24,r*1.22,close?.84:.63)
  if(close){
    for(const obj of root.children){
      if(Math.abs(obj.position.x)>.88&&['door','window'].includes(obj.userData.kind))obj.position.z-=.135
    }
  }
  return {deckY}
}
