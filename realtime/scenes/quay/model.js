/** Closed modeling primitives. All dimensions are in the water tile's world units. */
export function atelier(T) {
  const resources = new Set()
  const mats = new Map()
  const vec = (x,y,z) => new T.Vector3(x,y,z)
  let seed = 0x8d21e9
  const rand = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296)
  const tint = (hex, factor) => '#' + new T.Color(hex).multiplyScalar(factor).getHexString()
  function material(color, mode='matte') {
    const key = color + mode
    if (mats.has(key)) return mats.get(key)
    const m = mode === 'flat' ? new T.MeshBasicMaterial({color}) :
      new T.MeshStandardMaterial({color, roughness:mode==='gloss'?.29:.77, metalness:0,
        flatShading:mode==='facet', emissive:mode==='lit'?color:0, emissiveIntensity:mode==='lit'?.83:0})
    mats.set(key,m)
    resources.add(m)
    return m
  }
  function group(parent, name) {
    const g = new T.Group()
    g.name = name
    parent.add(g)
    return g
  }
  function mesh(parent, geometry, color, kind, p=[0,0,0], mode='matte') {
    const m = new T.Mesh(geometry, typeof color==='string'?material(color,mode):color)
    m.position.set(...p)
    m.userData.kind=kind
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    resources.add(geometry)
    return m
  }
  function box(parent, p, size, color, kind, bevel=0) {
    if (!bevel) return mesh(parent,new T.BoxGeometry(...size),color,kind,p)
    const [w,h,d]=size
    const b=Math.min(bevel,w*.17,h*.17,d*.17)
    const s=new T.Shape()
    s.moveTo(-w/2+b,-h/2+b)
    s.lineTo(w/2-b,-h/2+b)
    s.lineTo(w/2-b,h/2-b)
    s.lineTo(-w/2+b,h/2-b)
    s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:2,steps:1,curveSegments:1})
    g.translate(0,0,-d/2+b)
    return mesh(parent,g,color,kind,p)
  }
  function egg(parent,p,size,color,kind,facets=16,mode='matte') {
    const g = new T.SphereGeometry(1,facets,Math.max(5,Math.round(facets*.65)))
    const m=mesh(parent,g,color,kind,p,mode)
    m.scale.set(...size)
    return m
  }
  function cyl(parent,p,top,bottom,height,color,kind,n=24,mode='matte') {
    return mesh(parent,new T.CylinderGeometry(top,bottom,height,n),color,kind,p,mode)
  }
  function beam(parent,a,b,r,color,kind,r2=r,n=12) {
    const aa=vec(...a), bb=vec(...b)
    const m=cyl(parent,aa.clone().add(bb).multiplyScalar(.5).toArray(),r2,r,aa.distanceTo(bb),color,kind,n)
    m.quaternion.setFromUnitVectors(vec(0,1,0),bb.sub(aa).normalize())
    return m
  }
  function rope(parent,pts,r,color,kind,steps=12) {
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>vec(...p))),steps,r,6,false),color,kind)
  }
  function skin(parent,vertices,indices,color,kind,unweld=false) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3))
    g.setIndex(indices)
    let geo=g
    if(unweld){geo=g.toNonIndexed();g.dispose()}
    geo.computeVertexNormals()
    return mesh(parent,geo,color,kind)
  }
  const occlusions=new Map()
  let occlusionTex
  function contact(parent,p,rx,rz,opacity=.42,kind='contact'){
    if(!occlusionTex){
      const size=96, alpha=new Uint8Array(size*size*4)
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const r2=((i+.5)/size*2-1)**2+((j+.5)/size*2-1)**2
        const k=(j*size+i)*4
        alpha[k]=alpha[k+1]=alpha[k+2]=255
        alpha[k+3]=Math.round(255*Math.max(0,Math.exp(-r2*3.6)-.026))
      }
      occlusionTex=new T.DataTexture(alpha,size,size)
      occlusionTex.minFilter=occlusionTex.magFilter=T.LinearFilter
      occlusionTex.needsUpdate=true;resources.add(occlusionTex)
    }
    if(!occlusions.has(opacity)){
      const m=new T.MeshBasicMaterial({map:occlusionTex,color:0x28172a,transparent:true,
        opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
      resources.add(m);occlusions.set(opacity,m)
    }
    const o=mesh(parent,new T.PlaneGeometry(rx*2,rz*2),occlusions.get(opacity),kind,p)
    o.rotation.x=-Math.PI/2;o.castShadow=false;o.receiveShadow=false
    o.userData.contact=true
    return o
  }
  function finishSurface(material, kind){
    const wood=['ridge','hull','deck','counter','dock','crate','door','stool','roof'].includes(kind)
    if(!wood)return
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 grainP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n grainP=position;')
      const q=kind==='deck'?'grainP.xz':kind==='roof'?'grainP.xz':kind==='hull'?'grainP.yz':
        kind==='door'?'grainP.zy':kind==='ridge'?'grainP.yx':'grainP.zx'
      const strength=kind==='roof'?.11:kind==='deck'?.16:.078
      shader.fragmentShader='varying vec3 grainP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 grainQ=${q};
        float bend=.006*sin(grainQ.y*7.+grainQ.x*13.)+.003*sin(grainQ.y*18.-grainQ.x*6.);
        float fiber=(grainQ.x+bend)*${kind==='roof'?'158.0':'203.0'};
        float wide=sin(grainQ.x*19.+grainQ.y*1.7+.69*sin(grainQ.y*6.));
        float line=smoothstep(.55,.98,sin(fiber+.9*sin(fiber*.721)))*(1.-smoothstep(.5,2.4,fwidth(fiber)));
        diffuseColor.rgb*=1.+${strength}*(.56*wide-line);
      `)
    }
    material.customProgramCacheKey=()=>`quay-grain-${kind}`
  }
  // Combine fixed, identically shaded parts in group space; keep part classes
  // and physical material response for mesh, isolation and ID inspections.
  function batch(root) {
    root.updateWorldMatrix(true,true)
    const inverse=root.matrixWorld.clone().invert(), groups=new Map()
    root.traverse(o=>{
      if(!o.isMesh||o.userData.animated)return
      let parent=o.parent
      while(parent && parent!==root){
        if(parent.userData.animated)return
        parent=parent.parent
      }
      const m=o.material
      if(!m.isMeshStandardMaterial && !m.isMeshBasicMaterial || m.transparent || m.map || m.isShaderMaterial)return
      const key=[o.userData.kind,m.type,m.roughness,m.flatShading,m.emissiveIntensity,
        m.emissive?.getHex()||0,o.castShadow,o.receiveShadow].join('/')
      if(!groups.has(key))groups.set(key,{objects:[],material:m})
      groups.get(key).objects.push(o)
    })
    for(const {objects,material:source} of groups.values()){
      if(objects.length<2)continue
      const pos=[],norm=[],col=[],idx=[]
      for(const o of objects){
        const M=inverse.clone().multiply(o.matrixWorld)
        const N=new T.Matrix3().getNormalMatrix(M)
        const geom=o.geometry, P=geom.attributes.position, normal=geom.attributes.normal, start=pos.length/3
        const v=vec(0,0,0), c=o.material.color
        for(let j=0;j<P.count;j++){
          v.fromBufferAttribute(P,j).applyMatrix4(M);pos.push(v.x,v.y,v.z)
          v.fromBufferAttribute(normal,j).applyMatrix3(N).normalize();norm.push(v.x,v.y,v.z)
          col.push(c.r,c.g,c.b)
        }
        if(geom.index){for(const n of geom.index.array)idx.push(n+start)}
        else for(let j=0;j<P.count;j++)idx.push(start+j)
        o.removeFromParent()
        if(resources.delete(geom))geom.dispose()
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
      g.setAttribute('color',new T.Float32BufferAttribute(col,3))
      g.setIndex(idx)
      const m=source.clone()
      m.color.set(0xffffff);m.vertexColors=true;resources.add(m)
      finishSurface(m,objects[0].userData.kind)
      const merged=mesh(root,g,m,objects[0].userData.kind)
      merged.castShadow=objects[0].castShadow;merged.receiveShadow=objects[0].receiveShadow
    }
  }
  return {T,resources,vec,rand,tint,material,group,mesh,box,egg,cyl,beam,rope,skin,batch,contact}
}
