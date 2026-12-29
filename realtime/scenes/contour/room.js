/** Fit each diffuse material to a separate member of the solid sash window. */
export function makeRoom(ctx,root,textures){
  const {T,at,add}=ctx
  const enclosure=add(root,'room return',new T.CylinderGeometry(4300,4300,8600,72),
    new T.MeshBasicMaterial({color:0x0a0604,side:T.BackSide}))
  enclosure.position.z=400
  const slabs=[
    ['plaster wall',[-4500,-2900,5300,3100],-655,85,'plaster',0],
    ['frosted glass',[-140,-180,65,165],-497,16,'glass',0],
    ['upright oak jamb',[54,-180,169,217],-456,61,'vertical-jamb',0],
    ['cross sash',[-140,154,121,225],-433,40,'cross-jamb',.148],
    ['window sill',[-140,207,166,264],-383,76,'window-sill',.148]
  ]
  for(const [name,[left,t,r,b],depth,thick,key,slope] of slabs){
    let l=left
    if(key==='glass'||key==='cross-jamb'||key==='window-sill')l=-2600
    const geo=new T.BoxGeometry(1,1,1),p=geo.attributes.position,uv=geo.attributes.uv
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5,v=.5-p.getY(i),x=l+u*(r-l),y=t+v*(b-t)-x*slope
      // Expand the complete window assembly about the directed eye. This
      // preserves its registered image and puts even the sill behind the
      // entire inspection sphere, keeping every solid reveal in place.
      const z=1450+2*(depth+(p.getZ(i)-.5)*thick-1450),pt=at(x,y,z)
      p.setXYZ(i,pt.x,pt.y,pt.z);if(key==='plaster')uv.setXY(i,(x+250)/1480,(y+230)/1110)
      else uv.setXY(i,(x-left)/(r-left),v)
    }
    geo.computeVertexNormals()
    const mat=new T.MeshPhysicalMaterial({map:textures[key],roughness:.89,specularIntensity:.002,side:T.DoubleSide})
    add(root,name,geo,mat)
  }
}
