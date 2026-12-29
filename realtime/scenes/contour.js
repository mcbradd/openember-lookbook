import {makeSignet} from './contour/signet.js'
import {createPalm} from './contour/palm.js'
import {makePaper} from './contour/paper.js'
import {makeRoom} from './contour/room.js'

const focal=1450
function sample(keys,t){
  let b=keys.findIndex(row=>row[0]>=t)
  if(b<0)b=keys.length-1
  const a=Math.max(0,b-1),p=keys[a],q=keys[b]
  const mix=a===b?0:Math.max(0,Math.min(1,(t-p[0])/(q[0]-p[0])))
  return p.slice(1).map((v,i)=>v+(q[i+1]-v)*mix)
}
export async function createFilm({THREE:T,renderer,assetURL}){
  const base='data/contour/'
  const load=async(name,method='json')=>{
    const res=await fetch(assetURL(base+name))
    if(!res.ok)throw new Error('Failed to load Contour '+name)
    return res[method]()
  }
  const texLoader=new T.TextureLoader()
  const names=['basalt','hand-albedo','walnut','wedding-print','plaster','glass','vertical-jamb','cross-jamb','window-sill']
  const [rock,buffer,tracks,lampTracks,skinSpec,skinBuffer,optics,chasing,maps]=await Promise.all([
    load('basalt.json'),load('basalt.bin','arrayBuffer'),load('gem-track.json'),load('wall-lights.json'),load('articulated-hand.json'),load('articulated-hand.bin','arrayBuffer'),load('emerald.json'),texLoader.loadAsync(assetURL(base+'gold-relief.png')),
    Promise.all(names.map(n=>texLoader.loadAsync(assetURL(base+n+'.webp'))))
  ])
  maps.forEach(map=>{map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(2*Math.atan(304/focal)*180/Math.PI,1.5,5,9000),orbitTarget=new T.Vector3()
  const roots=[new T.Group(),new T.Group(),new T.Group()]
  scene.add(...roots);roots.forEach((r,i)=>r.name=['Stone','Palm','Paper'][i])
  const at=(u,v,z)=>new T.Vector3((u-456)*(1-z/focal),(304-v)*(1-z/focal),z)
  const objects=[],materials=new Set(),geometries=new Set(),lamp={value:0},level={value:1},isolated={value:0}
  const plain=new T.MeshStandardMaterial({color:0xaaa49a,roughness:.86,side:T.DoubleSide})
  const meshMat=new T.MeshBasicMaterial({color:0x92b9ae,wireframe:true,side:T.DoubleSide})
  const goldWire=new T.MeshBasicMaterial({color:0xd49355,wireframe:true})
  const gemWire=new T.MeshBasicMaterial({color:0x8fe9ce,wireframe:true})
  const surfaceWire=new T.MeshBasicMaterial({color:0x506468,wireframe:true})
  const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,polygonOffset:true,
    polygonOffsetFactor:1,polygonOffsetUnits:2})
  const black=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide})
  const ids=new Map()
  function add(root,name,geometry,finish){
    const m=new T.Mesh(geometry,finish)
    m.name=name
    if(!ids.has(name))ids.set(name,new T.MeshBasicMaterial({color:new T.Color().setHSL((ids.size*.61803)%1,.68,.49),side:T.DoubleSide}))
    m.userData={final:finish,id:ids.get(name),geometry}
    objects.push(m);materials.add(finish);geometries.add(geometry);root.add(m)
    return m
  }
  chasing.flipY=false
  const chaseCanvas=document.createElement('canvas');chaseCanvas.width=chasing.image.width;chaseCanvas.height=chasing.image.height
  const chaseContext=chaseCanvas.getContext('2d');chaseContext.drawImage(chasing.image,0,0)
  const ctx={T,add,at,lamp,level,isolated,optics,chasing,chasePixels:chaseContext.getImageData(0,0,chaseCanvas.width,chaseCanvas.height)}
  const data=(Type,k)=>new Type(buffer,...rock.fields[k])
  const g=new T.BufferGeometry()
  const position=Array.from(data(Float32Array,'xyz')),uv=Array.from(data(Float32Array,'uv'))
  const half=position.length/6
  const sides=new Array(half).fill(0).concat(new Array(half).fill(1))
  // Sculpt a shallow seat below the lip and let the shank clear the back of the rock.
  for(let i=0;i<half;i++){
    const x=position[i*3],y=position[i*3+1],z=position[i*3+2]
    const edge=T.MathUtils.smoothstep(Math.abs(x),380,540)+T.MathUtils.smoothstep(-y,230,355)
    const rough=Math.sin(x*.060+y*.022)*Math.cos(y*.09+z*.076)*10+Math.cos(y*.118+z*.25)*3
    position[i*3]+=rough*Math.min(1,edge)
    position[i*3+2]+=rough*Math.min(1,edge)
    const inset=Math.exp(-(((x-38)/205)**2))
    const floor=-130-(z+42)*.22
    const weight=T.MathUtils.smoothstep(y,-285,-185)*T.MathUtils.smoothstep(z,-320,-160)
    const shape=Math.min(y+52*Math.exp(-(((z+38)/80)**2)),floor)
    position[i*3+1]=y+(shape-y)*weight*inset+rough*Math.min(1,edge)
  }
  // Rebuild the connecting wall as a rough, rounded edge. The original
  // extrusion shares UVs at both ends and produces streaks in a side view.
  const faces=[],side=new Map()
  const segments=12
  function connect(i,k){
    const a=Math.min(i,k),b=Math.max(i,k)
    if(!side.has(a)){
      const row=[a]
      for(let n=1;n<segments;n++){
        const t=n/segments,edge=Math.sin(Math.PI*t)
        const [x,y,z]=[0,1,2].map(j=>T.MathUtils.lerp(position[a*3+j],position[b*3+j],t))
        const noise=Math.sin(.094*x+.027*z)*Math.cos(.082*y-.061*z)*9+Math.cos(.11*x+.09*y+.13*z)*4
        row.push(position.length/3)
        sides.push(1)
        position.push(x-edge*(noise+35)*x/390,y-edge*(noise+35)*y/330,z+edge*noise)
        uv.push(.5+x/1550,.52-y/1050)
      }
      row.push(b)
      side.set(a,row)
    }
    const row=side.get(a)
    return i===a?row:row.slice().reverse()
  }
  const triangles=data(Uint32Array,'tri')
  for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
    if((a<half)===(b<half)&&(b<half)===(c<half)){
      faces.push(a,b,c)
      continue
    }
    const [u,v,w]=(a<half)===(b<half)?[a,b,c]:(b<half)===(c<half)?[b,c,a]:[c,a,b]
    const left=connect(u,w),right=connect(v,w)
    for(let n=0;n<segments;n++){
      faces.push(left[n],right[n],left[n+1])
      if(n<segments-1)faces.push(left[n+1],right[n],right[n+1])
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('sideWeight',new T.Float32BufferAttribute(sides,1))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(faces);g.computeVertexNormals()
  maps[0].wrapS=maps[0].wrapT=T.MirroredRepeatWrapping
  const lavaMat=new T.MeshPhysicalMaterial({map:maps[0],specularIntensity:.007,roughness:.86,side:T.DoubleSide})
  const lava=add(roots[0],'vesicular basalt',g,lavaMat);lava.receiveShadow=true
  const wallUniforms={base:{value:0},origin:{value:[new T.Vector2(),new T.Vector2()]},axis:{value:[new T.Vector2(),new T.Vector2()]},beam:{value:[new T.Vector3(),new T.Vector3()]},lamp,level,isolated}
  const wallMat=new T.ShaderMaterial({uniforms:wallUniforms,side:T.DoubleSide,
    vertexShader:'varying vec3 w;void main(){ w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:`varying vec3 w;uniform vec2 origin[2];uniform vec2 axis[2];uniform vec3 beam[2];uniform float lamp;uniform float base;uniform float level;uniform float isolated;
      void main(){vec3 c=vec3(base,base*.81,base*.72)*(1.-isolated);
        for(int i=0;i<2;i++){vec2 delta=w.xy-origin[i];float distance=dot(delta,axis[i])/max(.01,dot(axis[i],axis[i]));float side=delta.x-axis[i].x*distance;
          float width=beam[i].x+max(-20.,distance)*.09;
          float b=beam[i].y*exp(-.5*pow((side+sin(lamp)*300.)/max(8.,width),2.))*exp(-max(-60.,distance)*beam[i].z);
          c+=level*vec3(b,b*.80,b*.58);}
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
      }`})
  const wall=add(roots[0],'studio cyclorama',new T.BoxGeometry(12000,6500,25),wallMat);wall.position.z=-1100
  const rings=roots.map((r,i)=>makeSignet(ctx,r,i))
  const updateHand=createPalm(T,add,roots[1],skinSpec,skinBuffer,maps[1])
  const hand=objects.at(-1)
  makeRoom(ctx,roots[1],Object.fromEntries(names.map((name,i)=>[name,maps[i]])))
  const paper=makePaper(ctx,roots[2],maps[2],maps[3])
  const amb=new T.AmbientLight(0xfffbfa,2.62),sun=new T.DirectionalLight(0xffe5c8,1.35)
  scene.add(amb,sun,sun.target);sun.target.position.set(0,-35,-40)
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-710,right:710,top:650,bottom:-650,near:70,far:2550})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.86;sun.shadow.bias=-.00008
  for(const m of objects){
    if(m.name.includes('gold')||m.name.includes('bezel')||m.name.includes('crown')||m.name.includes('claw')||m.name.includes('emerald'))m.castShadow=true
  }
  // Project the beam in world space onto the actual receiving triangles.
  // The same fragment and depth test run in Final and in isolated Effects.
  const beam={center:{value:new T.Vector3()},right:{value:new T.Vector3()},
    up:{value:new T.Vector3()},phase:{value:0},strength:{value:0},isolated}
  for(const receiver of [lava,hand]){
    const applyMaterial=receiver.userData.final.onBeforeCompile
    receiver.userData.final.onBeforeCompile=shader=>{
      applyMaterial(shader)
      Object.assign(shader.uniforms,beam)
      shader.vertexShader='varying vec3 receiverP;\n'+shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\nreceiverP=(modelMatrix*vec4(transformed,1.)).xyz;')
      if(receiver===lava){
        shader.vertexShader='attribute float sideWeight; varying float sideAmount;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\nsideAmount=sideWeight;')
        shader.fragmentShader='varying float sideAmount;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec3 slope=abs(normalize(cross(dFdx(receiverP),dFdy(receiverP))));
          vec3 weights=pow(slope,vec3(5.));
          weights/=max(.0001,weights.x+weights.y+weights.z);
          vec3 uvw=.5+.5*sin(receiverP*.019+.18*sin(receiverP.yzx*.061));
          vec2 grain=vec2(.104,.60),span=vec2(.174,.16);
          vec3 rockColor=texture2D(map,grain+uvw.yz*span).rgb*weights.x+
            texture2D(map,grain+uvw.xz*span).rgb*weights.y+texture2D(map,grain+uvw.xy*span).rgb*weights.z;
          float stretch=length(dFdx(receiverP))+length(dFdy(receiverP));
          float uvScale=length(dFdx(vMapUv))+length(dFdy(vMapUv));
          float distortion=smoothstep(2350.,3800.,stretch/max(uvScale,.0001));
          float edge=1.-smoothstep(.03,.06,min(vMapUv.x,1.-vMapUv.x));
          edge=max(edge,smoothstep(380.,455.,abs(receiverP.x)));
          edge=max(edge,smoothstep(230.,292.,-receiverP.y));
          distortion=max(distortion,edge);
          diffuseColor.rgb=mix(diffuseColor.rgb,.58*rockColor,max(distortion,smoothstep(0.,.22,sideAmount)));
        `)
      }
      shader.fragmentShader=`varying vec3 receiverP;
        uniform vec3 center,right,up;
        uniform float strength,phase,isolated;
      `+shader.fragmentShader.replace('#include <colorspace_fragment>',`
        #include <colorspace_fragment>
        vec3 delta=receiverP-center;
        vec2 p=vec2(dot(delta,right)/48.,dot(delta,up)/26.);
        float e=exp(-4.*dot(p,p));
        float v=abs(sin(8.*p.x+6.*p.y+phase)+.7*cos(9.*p.y-4.*p.x));
        float l=e*strength*(.2+.8*exp(-3.*v));
        gl_FragColor.rgb=gl_FragColor.rgb*(1.-isolated)+vec3(.012,.94,.53)*l;
      `)
    }
  }
  const dustP=new Float32Array(3*65),seeds=[]
  let seed=347
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<65;i++)seeds.push([rnd()*1190-595,rnd()*600-240,rnd()*240-60,rnd()*6.28])
  const dustG=new T.BufferGeometry();dustG.setAttribute('position',new T.BufferAttribute(dustP,3));geometries.add(dustG)
  const dustMat=new T.PointsMaterial({size:1.65,color:0xffead0,opacity:.63,transparent:true,depthWrite:false});materials.add(dustMat)
  const dust=new T.Points(dustG,dustMat);dust.frustumCulled=false;roots[2].add(dust)
  const shotTracks=roots.map((_,i)=>tracks.filter(r=>Math.floor(r[0]/80)===i))
  const hit=new T.Raycaster(),coord=new T.Vector2(),wallPlane=new T.Plane(new T.Vector3(0,0,1),1087.5)
  function hitPlane(u,v){
    coord.set(u/456-1,1-v/304);hit.setFromCamera(coord,camera)
    return hit.ray.intersectPlane(wallPlane,new T.Vector3())||new T.Vector3()
  }
  function sourceWorld(u,v,z){
    return at(u,v,z).sub(new T.Vector3(0,0,focal)).applyQuaternion(camera.quaternion).add(camera.position)
  }
  let prevPass
  // The camera approaches a fixed ring. A tracked image-space center would
  // slide the band across the rock as the apparent oval opens up.
  const [qx,qy,qz,qw]=sample(rock.cameras,40)
  const stonePose=new T.Quaternion(qx,qy,qz,qw).normalize()
  const fixedPoint=new T.Vector3(57,-4,13)
  // Fit the noisy oval widths and tilt to smooth lens motion. This keeps the
  // reflection in motion without amplifying one-pixel errors near face-on.
  function viewingAngle(frame){
    const roll=-17.75+frame*(-.00826+frame*(.001344+frame*.00000051))
    const yaw=.6625+frame*(-.008815+frame*(.00007789-frame*.000000581))
    const rotation=new T.Quaternion().setFromEuler(new T.Euler(.22,0,-roll*Math.PI/180,'XYZ'))
    return rotation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw))
  }
  const fixedRotation=stonePose.clone().multiply(viewingAngle(40))
  // Anchor the shank to the rising palm, leaving the closing fingers in front.
  const palmDepth=[[80,-29],[85,-23],[90,-18],[95,-9],[100,4],[110,24],[120,79],
    [126,127],[135,170],[137,174],[140,182],[145,187],[150,192],[159,190]]
  const lightsOff=new T.Color(0x000000)
  function update({frame,shot=Math.floor(frame/80),pass='final',light=0,intensity=1}){
    roots.forEach((r,i)=>r.visible=i===shot)
    lamp.value=light
    level.value=intensity
    isolated.value=pass==='effects'?1:0
    dustMat.opacity=.63*intensity
    beam.phase.value=shot===0?frame*.035:0
    beam.strength.value=0
    camera.position.set(0,0,focal);camera.quaternion.identity()
    if(shot===2){
      camera.position.x=.7*Math.sin((frame-160)*.034);camera.position.y=.5*Math.sin((frame-160)*.047)
    }
    camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
    const [u,v,,h,roll]=sample(shotTracks[shot],frame),ring=rings[shot]
    let z=-31, yaw
    if(shot===0){
      z=12
      camera.quaternion.copy(fixedRotation).multiply(viewingAngle(frame).invert())
      camera.position.copy(at(u,v,z)).sub(new T.Vector3(0,0,focal))
      camera.position.applyQuaternion(camera.quaternion).negate().add(fixedPoint)
      camera.updateMatrixWorld(true)
      const lights=sample(lampTracks,frame)
      wallUniforms.base.value=lights[0]
      for(let k=0;k<2;k++){
        const [x,dx,width,power,fall]=lights.slice(1+k*5,6+k*5)
        const head=hitPlane(x,0),tip=hitPlane(x+dx*150,150),right=hitPlane(x+width,0)
        wallUniforms.origin.value[k].copy(head)
        wallUniforms.axis.value[k].set((tip.x-head.x)/150,(tip.y-head.y)/150)
        wallUniforms.beam.value[k].set(right.distanceTo(head),power,fall)
      }
      const gx=u+37-(frame/79)*42,gy=v+h*.80
      coord.set(gx/456-1,1-gy/304);hit.setFromCamera(coord,camera)
      const where=hit.intersectObject(lava)[0]
      if(where){
        beam.center.value.copy(where.point)
        const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),where.face.normal)
        beam.right.value.set(1,0,0).applyQuaternion(rotation)
        beam.up.value.set(0,1,0).applyQuaternion(rotation)
        beam.strength.value=intensity
      }
    }else if(shot===1){
      updateHand(frame)
      z=sample(palmDepth,frame)[0]; yaw=-.03-(frame-80)*.002
      beam.center.value.copy(at(u+42,v+79,-5))
      beam.right.value.set(1,0,0)
      beam.up.value.set(0,Math.cos(.48),-Math.sin(.48))
      beam.strength.value=intensity*Math.max(0,1-(frame-85)/32)
    }else{
      const support=paper.planePoint(u,v+h*.58,8);z=support.z;yaw=-.56
      for(let i=0;i<seeds.length;i++){
        const [x,y,depth,phase]=seeds[i],t=(frame-160)/16
        dustP[3*i]=x+4*t+5*Math.sin(phase+t*.54);dustP[3*i+1]=y+t*3+6*Math.cos(phase+t*.68);dustP[3*i+2]=depth+3*Math.sin(phase+t*.3)
      }
      dustG.attributes.position.needsUpdate=true
    }
    const size=shot===0?114:h*.5*(1-z/focal)
    if(shot===0){
      ring.body.position.copy(fixedPoint)
      ring.body.quaternion.copy(fixedRotation)
    }else{
      ring.body.position.copy(sourceWorld(u,v,z))
      ring.body.quaternion.copy(camera.quaternion)
      if(shot===1)ring.body.rotateX(-.37*T.MathUtils.smoothstep(frame,105,130))
      ring.body.rotateZ(-roll*Math.PI/180)
      ring.body.rotateY(yaw)
    }
    ring.body.scale.set(size*(shot===2?1.17:1),size,size)
    ring.dim(shot===1?Math.max(.12,1-(frame-86)/49):1)
    orbitTarget.copy(ring.body.position)
    const angle=light+(shot===0?-.63+(frame/79)*.69:-.7)
    sun.position.set(1000*Math.sin(angle),780,660*Math.cos(angle));sun.updateMatrixWorld()
    sun.intensity=shot===1?1.05:.80
    if(shot===0){
      sun.intensity=.8+2.15*T.MathUtils.smoothstep(frame,45,79)
      amb.intensity=2.62
      sun.color.setRGB(1,.72,.46)
    }else sun.color.set(0xffe5c8)
    const study=pass==='clay'||pass==='mesh'
    if(study){
      amb.intensity=.37;sun.intensity=2.85
      sun.position.set(-500,700,700)
    }else amb.intensity=2.62
    scene.background=pass==='effects'?lightsOff:new T.Color(study?0x161b1e:[0x17120f,0x180f09,0x2b180d][shot])
    if(prevPass!==pass){
      for(const m of objects){
        m.visible=!(study&&m===wall)
        m.geometry=pass==='mesh'&&m.userData.wire?m.userData.wire:m.userData.geometry
        if(pass==='final')m.material=m.userData.final
        else if(pass==='ids')m.material=m.userData.id
        else if(pass==='mesh'){
          if(m!==wall&&m.userData.final.isShaderMaterial){
            m.material=m.name==='oval faceted emerald'?gemWire:goldWire
          }else m.material=m===lava||m.parent===roots[2]?surfaceWire:meshMat
        }
        else if(pass==='clay')m.material=plain
        else m.material=m.userData.final.isShaderMaterial||m===lava||m===hand?m.userData.final:black
      }
      dust.visible=pass==='final'||pass==='effects'
      prevPass=pass
    }
  }
  return {scene,camera,orbitTarget,update,handlesIntensity:true,render(){
    const previous=renderer.shadowMap.enabled
    renderer.shadowMap.enabled=prevPass==='final'||prevPass==='clay'
    const clear=renderer.autoClear
    const background=scene.background
    try{
      if(prevPass==='mesh'){
        scene.overrideMaterial=depth
        renderer.render(scene,camera)
        scene.overrideMaterial=null
        scene.background=null
        renderer.autoClear=false
      }
      renderer.render(scene,camera)
    }finally{
      scene.overrideMaterial=null
      scene.background=background
      renderer.autoClear=clear
      renderer.shadowMap.enabled=previous
    }
  },dispose(){
    for(const m of objects)for(const mat of [].concat(m.userData.final))materials.add(mat)
    for(const mat of [plain,meshMat,goldWire,gemWire,surfaceWire,depth,black,...ids.values(),...materials])mat.dispose()
    for(const m of objects)m.userData.wire?.dispose()
    for(const geo of geometries)geo.dispose()
    maps.forEach(map=>map.dispose());chasing.dispose();scene.clear()
  }}
}




