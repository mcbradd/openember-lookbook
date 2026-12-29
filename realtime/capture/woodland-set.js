/** Build the miniature forest around the calibrated clearing. */
export async function extendWoodland(T, root, spec, path) {
  const night = spec.key === 90, amber = spec.key === 180
  let seed = 5137
  const random = () => (seed = (1664525*seed + 1013904223) >>> 0)/4294967296
  const resources = []
  const keep = object => { resources.push(object); return object }
  const loader = new T.TextureLoader()
  const woods = keep(await loader.loadAsync(path('woods.webp')))
  woods.colorSpace = T.SRGBColorSpace
  woods.wrapS = T.RepeatWrapping

  // Tileable moss and bark microdetail for surfaces absent from the directed view.
  function surface(bark) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = bark ? '#473226' : '#3b3218'
    ctx.fillRect(0,0,512,512)
    const tones = bark
      ? ['#291c1a','#533f2b','#68523f','#836757','#987152']
      : ['#211910','#3f361e','#3b4315','#67671f','#958a38']
    for (let i=0; i<14500; i++) {
      const x=random()*512, y=random()*512
      const radius=1+random()*(bark ? 3 : 9)
      const length=bark ? 8+random()*65 : radius*(.4+random())
      const angle=bark ? .07*(random()-.5) : Math.PI*random()
      ctx.fillStyle=tones[Math.floor(random()*tones.length)]
      ctx.globalAlpha=.28+random()*.58
      for (const dx of [0,x<256?512:-512]) {
        for (const dy of [0,y<256?512:-512]) {
          if (Math.abs(dx) && Math.min(x,512-x)>radius+length) continue
          if (Math.abs(dy) && Math.min(y,512-y)>radius+length) continue
          ctx.beginPath()
          ctx.ellipse(x+dx,y+dy,radius,length,angle,0,Math.PI*2)
          ctx.fill()
        }
      }
    }
    const map=keep(new T.CanvasTexture(canvas))
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    return map
  }
  const mossMap=surface(false), barkMap=surface(true)
  const tint = new T.Color(night ? 0x376bb6 : amber ? 0xffd07c : 0xe7e8cc)
  const height = (x,z) => {
    const distance=Math.hypot(x,(z+4.8)*1.6)
    const shoulder=Math.min(1,Math.max(0,(distance-1.75)/4))
    return (night ? -1.65 : -1.47)+shoulder*(.18+.21*Math.sin(x*1.4+z*.6)+.18*Math.cos(z*1.35-x*.8))
      +.05*Math.sin(x*4.7+z*3.1)*Math.cos(z*2.3-x*1.2)
  }
  const ground=keep(new T.PlaneGeometry(44,44,200,200))
  ground.rotateX(-Math.PI/2)
  ground.translate(0,0,-4.5)
  const vertices=ground.attributes.position
  for (let i=0; i<vertices.count; i++) {
    vertices.setY(i,height(vertices.getX(i),vertices.getZ(i)))
  }
  ground.computeVertexNormals()
  const floorPaint=keep(new T.MeshPhysicalMaterial({map:mossMap,color:tint,roughness:1,specularIntensity:.04}))
  const floor = new T.Mesh(ground,floorPaint)
  floor.name='Woodland banks'
  floor.receiveShadow=true
  root.add(floor)

  const landscape=root.getObjectByName('woodland-terrain')
  const log=root.getObjectByName('moss-covered-log')
  const detail = (material, blend) => {
    material.onBeforeCompile = shader => {
      shader.uniforms.mossMap={value:mossMap}
      shader.uniforms.barkMap={value:barkMap}
      shader.uniforms.forestTint={value:tint}
      shader.vertexShader='varying vec3 grovePoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\ngrovePoint=position;')
      shader.fragmentShader='varying vec3 grovePoint; uniform sampler2D mossMap,barkMap; uniform vec3 forestTint;\n'+
        shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec3 p=grovePoint;
          vec3 axis=normalize(cameraPosition-vec3(0.,0.,-4.3));
          float grazing=smoothstep(.24,.42,1.-axis.z);
          vec3 moss=texture2D(mossMap,p.xz*.57).rgb;
          vec3 flecks=texture2D(mossMap,p.xz*1.34+vec2(.17,.55)).rgb;
          moss=mix(moss,flecks,.34)*forestTint;
          ${blend}
        `)
    }
    material.customProgramCacheKey=()=>blend
  }
  detail(floorPaint,`
    float shade=.81+.28*sin(p.x*1.4+p.z*.7)*sin(p.z*1.9);
    float shadow=1.-.67*exp(-pow(abs(p.z+5.1),2.)*2.);
    diffuseColor.rgb=moss*shade*shadow;
  `)
  const terrain=landscape.material
  terrain.alphaTest=.5
  terrain.depthWrite=true
  detail(terrain,`
    if(forestTint.r>.99 && forestTint.b<.3) {
      float sun=smoothstep(.62,.83,p.x/(-p.z))*smoothstep(.12,.42,p.y/(-p.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.54,.18),sun*.55);
    }
    float rim=max(smoothstep(.24,.47,abs(vMapUv.x-.5)),smoothstep(.486,.50,abs(vMapUv.y-.5)));
    float ground=1.-smoothstep(-1.14,-.74,p.y);
    float turn=smoothstep(.08,.34,1.-axis.z);
    float border=smoothstep(.28,.5,abs(vMapUv.x-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,moss,max(rim,turn)*ground);
    diffuseColor.a *= (1.-rim)*(1.-turn*max(ground,border));
  `)
  // Let the sunlit backdrop show through the incomplete crown of the eastern trunk.
  if (amber) {
    const trunk=root.getObjectByName('east-trunk').material
    trunk.alphaTest=.5
    detail(trunk,`
      float crown=smoothstep(-.1,.25,p.y);
      diffuseColor.a *= 1.-crown*(1.-grazing);
    `)
    const fern=root.getObjectByName('east-fern').material
    detail(fern,`
      float light=smoothstep(.45,1.2,p.y);
      diffuseColor.rgb+=vec3(.16,.105,.025)*light;
    `)
  }
  detail(log.material,`
    vec2 grainUV=vec2(p.y+.34*p.z,p.x)*vec2(.82,.42);
    vec3 grain=texture2D(barkMap,grainUV).rgb*forestTint;
    float ridge=smoothstep(-1.10,-.72,p.y+.08*sin(p.x*8.));
    float local=smoothstep(1.7,3.2,abs(p.x));
    float back=1.-smoothstep(-5.6,-5.1,p.z);
    float weathered=max(max(local,back),max(grazing,smoothstep(.30,.62,abs(axis.y))));
    vec3 coating=mix(grain,moss*1.45,ridge);
    vec3 normalWeight=abs(normalize(cross(dFdx(p),dFdy(p))));
    vec3 facing=texture2D(mossMap,vec2(p.x,p.y)*vec2(.6,1.5)).rgb*forestTint;
    coating=mix(coating,facing*1.3,ridge*normalWeight.z);
    coating=mix(coating,moss*1.5,ridge*normalWeight.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,coating,weathered);
  `)

  const pose=new T.Object3D()
  const up=new T.Vector3(0,1,0), direction=new T.Vector3()
  const color=new T.Color()
  function instance(geometry,material,count,name) {
    const mesh=keep(new T.InstancedMesh(keep(geometry),keep(material),count))
    mesh.name=name
    root.add(mesh)
    return mesh
  }
  const leafGeo=new T.SphereGeometry(1,6,4)
  const leaves=instance(leafGeo,new T.MeshStandardMaterial({roughness:.92}),6400,'Forest floor leaves')
  const sprigs=instance(new T.SphereGeometry(1,5,4),new T.MeshStandardMaterial({roughness:.9}),
    spec.dressing.moss.length*4+4400,'Moss shoots rooted in bark')
  let leaf=0, sprig=0
  function stem(mesh,index,x,y,z,dx,dy,dz,width,length,tint) {
    direction.set(dx,dy,dz).normalize()
    pose.position.set(x,y,z).addScaledVector(direction,length*.68)
    pose.quaternion.setFromUnitVectors(up,direction)
    pose.scale.set(width,length,width*.6)
    pose.updateMatrix()
    mesh.setMatrixAt(index,pose.matrix)
    mesh.setColorAt(index,tint)
  }
  for (let i=0; i<1500; i++) {
    const a=random()*Math.PI*2, r=1.8+random()*8
    const x=Math.cos(a)*r,z=-4.7+Math.sin(a)*r
    if (Math.abs(z+4.7)<1.0 || (Math.abs(x)<2.7 && z>-7.7 && z<.8)) continue
    for (let j=0; j<4; j++) {
      const theta=j*1.7+random()
      const scale=.06+random()*.12
      color.setHSL(.14+random()*.12,.45+random()*.32,.09+random()*.17).multiply(tint)
      stem(leaves,leaf++,x,height(x,z),z,Math.cos(theta),.5+random(),Math.sin(theta),
        scale*.32,scale,color)
    }
  }
  leaves.count=leaf
  const litter=instance(new T.SphereGeometry(1,5,3),new T.MeshStandardMaterial({roughness:1}),
    6400,'Fallen leaves and low undergrowth')
  let pieces=0
  for(let i=0;i<1650;i++){
    const x=(random()-.5)*12,z=-4.6+(random()-.5)*10
    const h=height(x,z)
    const a=random()*Math.PI*2
    const size=.018+random()*.055
    const growing=Math.abs(z+4.9)>.82
    const hue=random()
    color.setHSL(hue>.78?.08:.16+random()*.09,.44+random()*.34,.09+random()*.14).multiply(tint)
    for(let j=0;j<3;j++){
      const theta=a+j*2.1
      stem(litter,pieces++,x,h-.008,z,Math.cos(theta),growing?.5+random()*.55:.2,Math.sin(theta),
        size*.33,size,color)
    }
  }
  litter.count=pieces
  for (const [x,y,z,r,g,b,size] of spec.dressing.moss) {
    color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace)
    for(let j=0;j<4;j++){
      const a=Math.PI*2*(j/4+random()*.18)
      stem(sprigs,sprig++,x,y,z,Math.cos(a)*.6,.7+random()*.44,Math.sin(a)*.6,
        size*.17,size*.66,color)
    }
  }
  // Seed extra moss from the actual upper log surface, including its hidden side.
  const top=log.geometry.attributes.position
  for(let i=0;i<4400;i++) {
    const n=Math.floor(random()*top.count)
    const x=top.getX(n),y=top.getY(n),z=top.getZ(n)
    if(y<-.93 || (Math.abs(x)<2.2 && z>-5.3)) continue
    color.setHSL(.13+random()*.12,.6,.14+random()*.14).multiply(tint)
    stem(sprigs,sprig++,x,y,z,random()-.5,1,random()-.5,.008+random()*.012,.025+random()*.036,color)
  }
  sprigs.count=sprig

  // Root the mushrooms in small mossy mounds beneath the measured stems.
  const mounds=instance(new T.SphereGeometry(1,16,10),new T.MeshStandardMaterial({
    map:mossMap,color:tint,roughness:1
  }),2,'Moss beds')
  for(const [i,name] of ['west-cap','east-cap'].entries()) {
    const cap=root.getObjectByName(name)
    cap.geometry.computeBoundingBox()
    const {min,max}=cap.geometry.boundingBox
    const x=(min.x+max.x)/2,z=(min.z+max.z)/2
    const base=height(x,z)
    pose.position.set(x,base-.08,z)
    pose.rotation.set(0,0,0)
    pose.scale.set(.87,Math.max(.24,min.y-base+.21),.68)
    pose.updateMatrix()
    mounds.setMatrixAt(i,pose.matrix)
  }

  const distant=new T.Scene()
  const enclosure=new T.Mesh(keep(new T.SphereGeometry(43,48,24)),keep(new T.MeshBasicMaterial({
    map:woods,side:T.BackSide,fog:false
  })))
  enclosure.position.z=-4
  distant.add(enclosure,new T.AmbientLight(0xffffff,Math.PI*.62))
  const light=new T.DirectionalLight(0xffffff,Math.PI*.45)
  light.position.set(-.33,.59,.74)
  distant.add(light)
  distant.fog=new T.FogExp2(night?0x10253b:amber?0x89805a:0x65745b,.057)
  const branch=instance(new T.CylinderGeometry(.68,1,1,9),new T.MeshStandardMaterial({
    map:barkMap,color:tint,roughness:1
  }),240,'Forest trunks and branches')
  const crown=instance(new T.SphereGeometry(1,5,3),new T.MeshStandardMaterial({
    roughness:.87
  }),9000,'Leaf clusters')
  distant.add(branch,crown)
  let limb=0, cluster=0
  for (let i=0; i<40; i++) {
    const angle=(i+random()*.68)*Math.PI*2/40, r=8+random()*12
    const x=Math.cos(angle)*r,z=-4+Math.sin(angle)*r, h=5+random()*5
    stem(branch,limb++,x,-2.1,z,.1*random(),1,.1*random(),.28+random()*.48,h,color.set(0xffffff))
    for (let j=0; j<5; j++) {
      const a=j*2.1+random(),dx=Math.cos(a),dz=Math.sin(a), y=1.4+random()*h*.7
      stem(branch,limb++,x,y,z,dx,.72,dz,.16,2.5,color.set(0xffffff))
      for (let k=0; k<45; k++) {
        color.setHSL(.14+random()*.15,.4+random()*.32,.19+random()*.35).multiply(tint)
        const distance=1.4+random()*2.4
        stem(crown,cluster++,x+dx*distance+random()*2-1,y+distance*.66+random()*1.8,
          z+dz*distance+random()*2-1,random()-.5,random()-.5,random()-.5,.28+random()*.34,.52,color)
      }
    }
  }
  const defocus=keep(new T.WebGLRenderTarget(256,170,{minFilter:T.LinearFilter,magFilter:T.LinearFilter}))
  const soft=keep(new T.WebGLRenderTarget(256,170))
  const blur=new T.Scene()
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const softPaint=keep(new T.ShaderMaterial({
    uniforms:{lightField:{value:defocus.texture}},
    vertexShader:`varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D lightField;
      void main(){
        vec3 c=vec3(0.);
        for(int i=0;i<19;i++){
          float a=float(i)*2.4;
          vec2 d=vec2(cos(a),sin(a))*sqrt(float(i)/19.)*vec2(.014,.021);
          c+=texture2D(lightField,st+d).rgb;
        }
        gl_FragColor=vec4(c/19.,1.);
      }`
  }))
  blur.add(new T.Mesh(keep(new T.PlaneGeometry(2,2)),softPaint))
  const diagnostics=new Map([floor,leaves,litter,sprigs,mounds,enclosure,branch,crown].map(mesh=>[mesh,mesh.material]))
  const clay=keep(new T.MeshStandardMaterial({color:0x999999,roughness:.9,side:T.DoubleSide}))
  const mesh=keep(new T.MeshBasicMaterial({color:0x718f80,wireframe:true,side:T.DoubleSide}))
  const black=keep(new T.MeshBasicMaterial({color:0,side:T.DoubleSide}))
  return {
    background(renderer,camera) {
      const width=Math.round(170*camera.aspect)
      if(defocus.width!==width) { defocus.setSize(width,170); soft.setSize(width,170) }
      const target=renderer.getRenderTarget()
      renderer.setRenderTarget(defocus)
      renderer.render(distant,camera)
      renderer.setRenderTarget(soft)
      renderer.render(blur,screen)
      renderer.setRenderTarget(target)
      return soft.texture
    },
    pass(value) {
      for (const [obj,original] of diagnostics) {
        obj.material=value==='clay'?clay:value==='mesh'?mesh:value==='effects'||value==='ids'?black:original
      }
    },
    dispose() { resources.forEach(resource=>resource.dispose()) }
  }
}
