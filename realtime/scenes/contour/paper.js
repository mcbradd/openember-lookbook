/** A print, cut stems and dry baby's-breath heads share the walnut support. */
export function makePaper(ctx,root,wood,print) {
  const {T,at,add}=ctx
  const material=(color,roughness=1)=>new T.MeshPhysicalMaterial({color,roughness,specularIntensity:.012,side:T.DoubleSide})
  function planePoint(u,v,raise=0) {
    const t=(1450+64)/(1450-(304-v)*1.04)
    return at(u,v,1450*(1-t)+raise)
  }
  function slab(name,corners,tex,thickness,radius,back){
    const cols=60,rows=45,p=[],uv=[],idx=[]
    const point=(s,t,z)=>{
      const yc=Math.min(t,1-t),edge=yc<radius?radius-Math.sqrt(Math.max(0,radius*radius-(radius-yc)**2)):0
      const u=edge+s*(1-edge*2)
      const xy=[0,1].map(k=>(1-t)*(corners[0][k]*(1-u)+corners[1][k]*u)+t*(corners[3][k]*(1-u)+corners[2][k]*u))
      if(name==='wedding portrait'){
        const w=1+.03107243*u-.17645044*t
        return planePoint((615.824211*u+107.062470*t+42)/w,(-108.322089*u+294.717105*t+164)/w,z)
      }
      return planePoint(xy[0],xy[1],z)
    }
    for(const z of [0,-thickness])for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const s=j/cols,t=i/rows,layer=z===0?0:1
      const o=point(s,t,z+(name==='wedding portrait'?4+2.3*Math.sin(Math.PI*s)*Math.sin(t*Math.PI):0))
      p.push(o.x,o.y,o.z);if(name==='walnut tabletop')uv.push((-864+2640*s)/912,(-320+1495*t)/608);else uv.push(s,t)
      if(i<rows&&j<cols){const a=layer*(cols+1)*(rows+1)+i*(cols+1)+j,b=a+cols+1
        if(layer===0)idx.push(a,b,a+1,b,b+1,a+1);else idx.push(a,a+1,b,b,a+1,b+1)}
    }
    const n=(cols+1)*(rows+1),frontCount=rows*cols*6
    const join=(a,b)=>idx.push(a,b,b+n,a,b+n,a+n)
    for(let j=0;j<cols;j++){join(j,j+1);join(n-1-j,n-2-j)}
    for(let i=0;i<rows;i++){join(i*(cols+1),(i+1)*(cols+1));join((i+1)*(cols+1)+cols,i*(cols+1)+cols)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
    const finish=material(0xffffff);finish.map=tex
    const obj=add(root,name,g,finish);obj.castShadow=true;obj.receiveShadow=true
    // Reverse and rim have their own unprinted paper or dark wood fiber.
    g.addGroup(0,frontCount,0);g.addGroup(frontCount,idx.length-frontCount,1)
    obj.userData.final=[finish,material(back)];obj.material=obj.userData.final
  }
  wood.wrapS=T.MirroredRepeatWrapping;wood.wrapT=T.MirroredRepeatWrapping
  slab('walnut tabletop',[[-864,-320],[1776,-320],[1776,1175],[-864,1175]],wood,36,0,0x352115)
  const woodEdge=add(root,'table leaf',new T.BoxGeometry(4200,1650,48),material(0x4a2815))
  woodEdge.position.set(0,-12,-175);woodEdge.rotation.x=-.80
  slab('wedding portrait',[[42,164],[638,54],[895,410],[181,557]],print,2,.025,0xd1b989)
  const stem=material(0x6b512a,.75),sepal=material(0x9d8553),petal=material(0xf0e1b9,.85)
  const heads=[[701,254,12],[734,249,12],[662,286,13],[704,282,14],[647,325,12],[689,319,12],[750,314,13],[661,350,13],[711,337,13],[721,361,11],[783,354,10],[684,386,14],[737,419,12],[793,444,14]]
  const unit=new T.Vector3(),up=new T.Vector3(0,1,0)
  const basePoints=heads.map(([u,v,s],i)=>planePoint(u,v,22+i%3*4))
  // The common stalk branches out beyond the paper edge and has round-solid tips.
  for(let i=0;i<heads.length;i++){
    const [u,v,s]=heads[i],h=basePoints[i],end=planePoint(948+(i%3)*13,376+(i%4)*8,1.5)
    const fork=planePoint(u+(948-u)*.44,v+(383-v)*.31,18+i%3)
    const path=new T.CatmullRomCurve3([h,fork,end])
    const blade=add(root,'dry stalk',new T.TubeGeometry(path,13,1.10,7,false),stem)
    blade.castShadow=true
    const axis=h.clone().sub(fork).normalize()
    const calyx=add(root,'ribbed calyx',new T.SphereGeometry(1,12,9),sepal)
    calyx.position.copy(h).addScaledVector(axis,-s*.53);calyx.scale.set(s*.44,s*.73,s*.44);calyx.quaternion.setFromUnitVectors(up,axis)
    const cross=new T.Vector3().crossVectors(axis,new T.Vector3(0,0,1)).normalize(),other=new T.Vector3().crossVectors(axis,cross)
    for(let j=0;j<11;j++){
      const theta=j*2.399963+i*.63
      unit.copy(cross).multiplyScalar(Math.cos(theta)).addScaledVector(other,Math.sin(theta))
      const leaf=add(root,'ivory papery petal',new T.SphereGeometry(1,10,8),petal)
      leaf.position.copy(h).addScaledVector(unit,s*(j<6?.64:.31)).addScaledVector(axis,s*(j<6?.10:.43))
      const normal=axis.clone().addScaledVector(unit,.57).normalize()
      leaf.quaternion.setFromUnitVectors(up,normal);leaf.rotateY(theta*.67)
      leaf.scale.set(s*.35,s*(j<6?.78:.67),s*.24);leaf.castShadow=true
    }
  }
  // Move and scale about the directed eye together. This seats the lowest
  // gold on the raised print while preserving every projected ring vertex.
  const normal=new T.Vector3(0,1.04,1),axis=new T.Vector3(),inverse=new T.Quaternion()
  const supports=[]
  function seat(body,eye){
    if(!supports.length)body.traverse(m=>{
      if(m.name==='chased gold shoulders'||m.name==='rolled shank edge')supports.push(m.geometry.attributes.position.array)
    })
    axis.copy(normal).applyQuaternion(inverse.copy(body.quaternion).invert()).multiply(body.scale)
    let low=Infinity
    for(const p of supports)for(let i=0;i<p.length;i+=3)low=Math.min(low,p[i]*axis.x+p[i+1]*axis.y+p[i+2]*axis.z)
    const fromEye=normal.dot(eye)
    // The curved stock peaks 6.3 units above the walnut at the centre.
    const scale=(fromEye+64-6.3)/(fromEye-normal.dot(body.position)-low)
    body.position.sub(eye).multiplyScalar(scale).add(eye)
    body.scale.multiplyScalar(scale)
  }
  return {planePoint,seat}
}



