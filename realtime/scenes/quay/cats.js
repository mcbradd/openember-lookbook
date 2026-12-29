/** Faceted, jointed hand-painted cats. The face remains on the head through every turn. */
export function makeCat(A, parent, orange, sitting, close) {
  const {T,group,mesh,skin,egg,rope,tint,batch}=A
  const root=group(parent,orange?'ginger kitten':'blue kitten')
  root.userData.animated=true
  const body=group(root,'body')
  A.contact(root,[.014,.004,-.010],sitting?.164:.161,sitting?.201:.255,.67)
  const base=orange?'#efa12f':close?'#398fe7':'#139cea'
  const accent=orange?'#ffbe66':close?'#86b7e4':'#64c5ed'
  const dark=orange?'#995320':'#226798'
  const cream=orange?'#f0bb70':'#eaf0d9'
  const kind=orange?'ginger':'blue'
  function hull(parent,rings,colors=base,n=10){
    const pts=[],ids=[]
    for(const ring of rings){
      const [y,rx,rz,oz]=ring
      for(let i=0;i<n;i++){
        const a=(i+.5)*Math.PI*2/n
        pts.push([rx*Math.sin(a),y,oz+rz*Math.cos(a)])
      }
    }
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
      const a=j*n+i,b=j*n+(i+1)%n
      ids.push(a,b,b+n,a,b+n,a+n)
    }
    for(let i=1;i<n-1;i++){
      ids.push(0,i+1,i)
      const k=(rings.length-1)*n;ids.push(k,k+i,k+i+1)
    }
    const o=skin(parent,pts,ids,colors,kind)
    o.material.side=T.DoubleSide
    return o
  }
  const movingLegs=[]
  let trunk
  if(sitting){
    hull(body,[[.035,.098,.108,-.018],[.105,.115,.133,-.016],[.228,.098,.099,.015],[.291,.065,.066,.011]])
    for(const s of [-1,1]){
      const foot=hull(body,[[.002,.036,.051,.078],[.018,.043,.056,.076],[.132,.035,.044,.063],[.219,.042,.048,.047]],tint(base,1-.07*s))
      foot.position.x=s*.064
      egg(body,[s*.093,.062,-.056],[.053,.064,.094],tint(base,.9),kind,8,'facet')
    }
  } else {
    trunk=egg(body,[0,.161,-.015],[.095,.103,.166],base,kind,9,'facet')
    trunk.userData.animated=true
    for(const s of [-1,1])for(const z of [-.106,.095]){
      const foot=hull(body,[[.002,.032,.040,z],[.026,.034,.043,z],[.133,.033,.044,z-.013],[.17,.040,.042,z-.008]],base)
      foot.position.x=s*.054
      foot.userData.animated=true;movingLegs.push({foot,z})
    }
  }
  const head=group(root,'head')
  head.position.set(0,sitting?.291:.245,sitting?.021:.120)
  const skull=hull(head,[[-.07,.064,.057,.013],[-.038,.112,.089,.010],[.028,.147,.116,0],[.112,.129,.106,-.006],[.148,.081,.078,-.014]],base,8)
  const faceted=skull.geometry.toNonIndexed(),smooth=faceted.attributes.normal.clone()
  faceted.computeVertexNormals()
  for(let i=0;i<smooth.count;i++){
    const n=A.vec(0,0,0).fromBufferAttribute(faceted.attributes.normal,i).lerp(A.vec(0,0,0).fromBufferAttribute(smooth,i),.48).normalize()
    faceted.attributes.normal.setXYZ(i,n.x,n.y,n.z)
  }
  A.resources.add(faceted);skull.geometry=faceted
  function ear(sign) {
    const pts=[[sign*.042,.107,.061],[sign*.123,.204,-.011],[sign*.134,.106,.035],[sign*.094,.108,-.084],
      [sign*.068,.131,.052],[sign*.12,.183,.001],[sign*.12,.119,.041]]
    const o=skin(head,pts,[0,1,2,2,1,3,3,1,0,0,2,3],base,kind,true);o.material.side=T.DoubleSide
    const inside=skin(head,pts,[4,5,6],orange?'#b77946':'#6497bb',kind,true);inside.material.side=T.DoubleSide
  }
  ear(-1);ear(1)
  const eyes=[],lids=[]
  for(const sign of [-1,1]){
    const eye=group(head,'eye')
    eye.position.set(sign*.060,.052,.102)
    eye.rotation.y=sign*.31
    egg(eye,[0,0,0],[.030,.037,.007],close?'#f0d9b7':cream,kind,16)
    egg(eye,[sign*-.002,.004,.006],[.0217,.028,.006],'#15121a',kind,14)
    egg(eye,[-.006,.014,.012],[.006,.006,.002],'#f9e9d2',kind,10)
    if(close) {
      const b=skin(eye,[[-.031,.014,.015],[.031,.023,.015],[.026,.045,.010],[-.023,.049,.009]],[0,1,2,0,2,3],base,kind)
      b.material.side=T.DoubleSide
    }
    eyes.push(eye)
    const lid=rope(head,[[sign*.032,.053,.113],[sign*.055,.043,.112],[sign*.080,.047,.101]],
      .0041,'#232031',kind,8)
    lid.userData.animated=true;lids.push(lid)
    if(!close){const patch=egg(head,[sign*.029,-.012,.100],[close?.032:.043,close?.023:.035,.020],orange?'#efc077':close?'#9cc9e4':cream,kind,12)
    patch.rotation.z=sign*.13}
  }
  const nose=skin(head,[[-.021,.001,.125],[.021,.001,.125],[0,-.018,.126],[0,-.006,.140]],[0,1,3,1,2,3,2,0,3,0,2,1],orange?'#533627':'#193653',kind,true)
  nose.material.side=T.DoubleSide
  for(const s of [-1,1])rope(head,[[0,-.016,.119],[s*.012,-.026,.12],[s*.024,-.018,.119]],.0036,'#36242a',kind,6)
  const tail=group(root,'tail')
  tail.position.set(0,sitting?.061:.179,sitting?-.087:-.128)
  const sign=orange?1:-1
  const tailPts=sitting?[[0,0,0],[sign*.051,.029,-.077],[sign*.113,.035,-.147],[sign*.192,.04,-.206]]:
    [[0,0,0],[.011,.014,-.075],[.010,.083,-.134],[.006,.172,-.149],[.014,.223,-.165]]
  rope(tail,tailPts,sitting?.028:.031,base,kind,16)
  egg(tail,tailPts.at(-1),[.03,.03,.03],accent,kind,8)
  for(const g of [body,tail,...eyes])batch(g)
  for(const eye of eyes)eye.userData.animated=true
  batch(head)
  return {root,head,eyes,lids,tail,body,movingLegs,trunk}
}

const interpolate=(keys,f)=>{
  if(f<=keys[0][0])return keys[0][1]
  for(let i=1;i<keys.length;i++)if(f<=keys[i][0]){
    const [a,x]=keys[i-1],[b,y]=keys[i]
    let t=(f-a)/(b-a);t=t*t*(3-2*t)
    return x+(y-x)*t
  }
  return keys.at(-1)[1]
}
export function poseCats(cats, shot, frame, azimuth) {
  const [blue,ginger]=cats,local=frame-shot*80,t=local/16
  const pose=(c,x,y,z,yaw,turn=0)=>{
    c.root.position.set(x,y,z)
    c.root.rotation.y=yaw
    c.head.rotation.set(.018*Math.sin(t*1.7),turn,.023*Math.sin(t*2.1))
    c.tail.rotation.set(.055*Math.sin(t*2.1),.13*Math.sin(t*2.5),.035*Math.sin(t*2))
    const blink=.94*Math.pow(Math.max(0,Math.cos(t*2.9+.8)),35)
    for(const eye of c.eyes){eye.scale.y=1-blink;eye.visible=blink<.84}
    for(const lid of c.lids)lid.visible=blink>=.84
  }
  if(shot===0){
    blue.root.scale.setScalar(1.02)
    pose(blue,.045,.584,1.29,-azimuth-1.41-.065*Math.sin(t*1.7),.57+.12*Math.sin(t*2))
  }else if(shot===1){
    const prog=interpolate([[0,0],[20,.02],[39,.48],[62,1],[79,1]],local)
    const turn=interpolate([[0,-1.34],[14,-1.43],[27,-2.6],[39,-3.17],[55,-2.33],[79,-2.28]],local)
    pose(blue,.05+.07*prog,.584,1.31-.40*prog,turn,.05*Math.sin(t*2))
    const sit=interpolate([[0,.04],[13,.28],[27,.90],[40,1],[79,1]],local)
    blue.trunk.position.y=.161-.028*sit
    blue.trunk.rotation.x=-.72*sit
    blue.trunk.scale.y=.103+.021*sit
    blue.head.position.set(0,.245+.068*sit,.120-.042*sit)
    blue.tail.position.set(0,.179-.119*sit,-.128+.034*sit)
    blue.tail.rotation.x-=sit*1.10
    for(const {foot,z} of blue.movingLegs){
      foot.scale.y=z<0?1-.44*sit:1+.27*sit
      foot.position.z=z<0?.044*sit:-.018*sit
    }
    pose(ginger,-1.91,.565,-1.65,.30,.13*Math.sin(t))
    ginger.root.scale.setScalar(1.08)
  }else {
    const tblue=interpolate([[0,-.51],[17,-.27],[34,.60],[49,.70],[58,.69],[68,.46],[79,.17]],local)
    const tginger=interpolate([[0,-.8],[18,-.81],[35,-1.46],[50,-1.52],[59,-1.45],[75,-1.35]],local)
    pose(blue,.004,.583,1.178,-.50,tblue+.50)
    pose(ginger,.221,.583,1.326,-.72,tginger+.72)
    blue.root.scale.setScalar(.993);ginger.root.scale.setScalar(1.007)
    const snuggle=interpolate([[0,0],[16,0],[36,1],[51,1],[65,.83],[79,.48]],local)
    blue.head.position.x=.036*snuggle
    blue.tail.rotation.x=.05+.35*(1-snuggle)
    blue.head.position.z=.021+.031*snuggle
    ginger.head.position.x=-.021*snuggle
    blue.head.position.y=.291+.008*Math.sin(t*3)-.005*snuggle
    ginger.head.position.y=.291+.005*Math.cos(t*3)
    for(const cat of cats){
      for(const eye of cat.eyes){eye.scale.y*=1-.94*snuggle;eye.visible=snuggle<.74}
      for(const lid of cat.lids)lid.visible=snuggle>=.74
    }
    for(const cat of cats)cat.head.rotation.x=.026*Math.sin(t*3.2)+(cat===blue?.035:-.021)*snuggle
    blue.head.rotation.z+=.13*Math.sin(t*.70)
    ginger.head.rotation.z-=.14*Math.sin(t*.72)
  }
}
