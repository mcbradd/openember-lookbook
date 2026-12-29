/** Fit each diffuse material to a separate member of the solid sash window. */
export function makeRoom(ctx,root,textures){
  const {T,at,add}=ctx
  const slabs=[
    ['plaster wall',[-250,-230,1230,880],-655,85,'plaster',0],
    ['frosted glass',[-140,-180,65,165],-497,16,'glass',0],
    ['upright oak jamb',[54,-180,169,217],-456,61,'vertical-jamb',0],
    ['cross sash',[-140,154,121,225],-433,40,'cross-jamb',.148],
    ['window sill',[-140,207,166,264],-383,76,'window-sill',.148]
  ]
  for(const [name,[l,t,r,b],depth,thick,key,slope] of slabs){
    const geo=new T.BoxGeometry(1,1,1),p=geo.attributes.position,uv=geo.attributes.uv
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5,v=.5-p.getY(i),x=l+u*(r-l),y=t+v*(b-t)-x*slope
      const z=depth+(p.getZ(i)-.5)*thick,pt=at(x,y,z)
      p.setXYZ(i,pt.x,pt.y,pt.z);uv.setXY(i,u,v)
    }
    geo.computeVertexNormals()
    const mat=new T.MeshPhysicalMaterial({map:textures[key],roughness:.89,specularIntensity:.002,side:T.DoubleSide})
    add(root,name,geo,mat)
  }
}
