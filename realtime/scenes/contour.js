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
// Static, world-space basalt. Reject only runs whose padded box the beam
// misses, then let Three intersect the original triangles in source order.
export function basaltProbe(T,lava){
  const g=lava.geometry,p=g.attributes.position,index=g.index
  const blocks=[],point=new T.Vector3(),hits=[]
  for(let start=0;start<index.count;start+=192){
    const count=Math.min(192,index.count-start),box=new T.Box3()
    for(let i=start;i<start+count;i++)box.expandByPoint(point.fromBufferAttribute(p,index.getX(i)))
    blocks.push({box:box.expandByScalar(.01),start,count})
  }
  return hit=>{
    const {start,count}=g.drawRange
    hits.length=0
    try{
      for(const block of blocks)if(hit.ray.intersectsBox(block.box)){
        g.setDrawRange(block.start,block.count)
        lava.raycast(hit,hits)
      }
    }finally{g.setDrawRange(start,count)}
    return hits.sort((a,b)=>a.distance-b.distance)[0]
  }
}
export async function createFilm({THREE:T,renderer,assetURL,signal}){
  const base='data/contour/'
  const load=async(name,method='json')=>{
    const res=await fetch(assetURL(base+name),{signal})
    if(!res.ok)throw new Error('Failed to load Contour '+name)
    return res[method]()
  }
  const texLoader=new T.TextureLoader()
  const names=['hand-albedo','walnut','wedding-print','plaster','glass','vertical-jamb','cross-jamb','window-sill']
  const [rock,tracks,lampTracks,skinSpec,skinBuffer,optics,chasing,maps]=await Promise.all([
    load('basalt.json'),load('gem-track.json'),load('wall-lights.json'),load('articulated-hand.json'),load('articulated-hand.bin','arrayBuffer'),load('emerald.json'),texLoader.loadAsync(assetURL(base+'gold-relief.png')),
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
  // A closed shell with a steep, broken perimeter and a flattened top.
  // Its central shelf retains the surveyed contact height beneath the bezel.
  const g=new T.SphereGeometry(1,256,112)
  const positions=g.attributes.position
  for(let i=0;i<positions.count;i++){
    const u=positions.getX(i),v=positions.getY(i),w=positions.getZ(i)
    const r=Math.hypot(u,w),theta=Math.atan2(w,u)
    const shoulder=1+.076*Math.sin(5*theta+.8)+.043*Math.sin(9*theta-1.6)+.031*Math.cos(17*theta)
    const radius=Math.pow(r,.64)*shoulder*(1-.1*Math.max(0,-v))
    const x=radius*493*u/Math.max(.0001,r)
    const z=-135+radius*362*w/Math.max(.0001,r)
    const edge=T.MathUtils.smoothstep(r,.46,1)
    const ridge=17*Math.sin(.042*x+.018*z)*Math.sin(.034*z-.021*x)+8*Math.sin(.069*x-.095*z)
    const rough=4*Math.sin(.127*x+.25*z)*Math.cos(.163*x-.173*z)
    const lip=-130-(z+42)*.22
    const shelf=Math.exp(-(((x-56)/125)**2)-(((z+43)/82)**2))
    const top=-136-.30*z+ridge+rough-24*edge
    const rear=Math.exp(-(((x+162)/94)**2)-(((z+247)/105)**2))
    const y=T.MathUtils.lerp(top+14*rear,lip,shelf)-35*Math.pow(1-Math.abs(v),2)
      -Math.max(0,-v)*250
    const cut=edge*(rough+ridge*.38)
    positions.setXYZ(i,x+cut*u,y,z+cut*w)
  }
  g.computeVertexNormals()
  // Build a periodic pore field once. Both sides of each seam receive the
  // same grain, with independently varied cavities and illuminated lips.
  const grainSize=512,grain=new Uint8Array(grainSize*grainSize*4)
  let state=332
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  for(let i=0;i<grain.length;i+=4){
    const value=64+random()*44
    grain.set([value,value,value,255],i)
  }
  for(let i=0;i<6200;i++){
    const x=random()*grainSize,y=random()*grainSize,r=1.25+6*random()**3
    const shade=10+random()*23
    for(let j=Math.floor(y-r-1);j<=y+r+1;j++)for(let k=Math.floor(x-r-1);k<=x+r+1;k++){
      const d=Math.hypot(k-x,(j-y)*1.15)/r
      if(d>1.15)continue
      const index=4*((j&511)*grainSize+(k&511))
      const value=shade+Math.max(0,(j-y)/r)*Math.max(0,1-Math.abs(d-1)*6)*100
      grain.set([value,value,value,255],index)
    }
  }
  const pores=new T.DataTexture(grain,grainSize,grainSize)
  pores.wrapS=pores.wrapT=T.RepeatWrapping
  pores.minFilter=T.LinearMipmapLinearFilter
  pores.magFilter=T.LinearFilter
  pores.generateMipmaps=true;pores.needsUpdate=true
  pores.colorSpace=T.SRGBColorSpace
  const lavaMat=new T.MeshPhysicalMaterial({map:pores,specularIntensity:.007,roughness:.86,side:T.DoubleSide})
  const lava=add(roots[0],'vesicular basalt',g,lavaMat);lava.receiveShadow=true
  const probe=basaltProbe(T,lava)
  const wallUniforms={base:{value:0},origin:{value:[new T.Vector2(),new T.Vector2()]},axis:{value:[new T.Vector2(),new T.Vector2()]},beam:{value:[new T.Vector3(),new T.Vector3()]},lamp,level,isolated}
  const wallMat=new T.ShaderMaterial({uniforms:wallUniforms,side:T.BackSide,
    vertexShader:'varying vec3 w;void main(){ w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:`varying vec3 w;uniform vec2 origin[2];uniform vec2 axis[2];uniform vec3 beam[2];uniform float lamp;uniform float base;uniform float level;uniform float isolated;
      void main(){vec3 c=vec3(base,base*.81,base*.72)*(1.-isolated);
        // The virtual beam receiver stays on the surveyed studio plane.
        vec3 ray=w-cameraPosition;
        float travel=(-1087.5-cameraPosition.z)/min(-.001,ray.z);
        vec2 receiver=cameraPosition.xy+ray.xy*travel;
        if(ray.z<0.&&travel>0.)for(int i=0;i<2;i++){vec2 delta=receiver-origin[i];float distance=dot(delta,axis[i])/max(.01,dot(axis[i],axis[i]));float side=delta.x-axis[i].x*distance;
          float width=beam[i].x+max(-20.,distance)*.09;
          float b=beam[i].y*exp(-.5*pow((side+sin(lamp)*300.)/max(8.,width),2.))*exp(-max(-60.,distance)*beam[i].z);
          c+=level*vec3(b,b*.80,b*.58);}
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
      }`})
  const wall=add(roots[0],'studio cyclorama',new T.BoxGeometry(6400,6400,6400),wallMat)
  const rings=roots.map((r,i)=>makeSignet(ctx,r,i))
  const updateHand=createPalm(T,add,roots[1],skinSpec,skinBuffer,maps[0])
  const hand=objects.at(-1)
  makeRoom(ctx,roots[1],Object.fromEntries(names.map((name,i)=>[name,maps[i]])))
  const paper=makePaper(ctx,roots[2],maps[1],maps[2])
  const amb=new T.AmbientLight(0xfffbfa,2.62),sun=new T.DirectionalLight(0xffe5c8,1.35)
  scene.add(amb,sun,sun.target);sun.target.position.set(0,-35,-40)
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-710,right:710,top:650,bottom:-650,near:70,far:2550})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.86;sun.shadow.bias=-.00008
  for(const m of objects){
    if(m.parent.parent===rings[0].body||m.name.includes('gold')||m.name.includes('bezel')||m.name.includes('crown')||m.name.includes('claw')||m.name.includes('emerald'))m.castShadow=true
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
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 slope=abs(normalize(cross(dFdx(receiverP),dFdy(receiverP))));
          vec3 weights=pow(slope,vec3(4.));
          weights/=max(.0001,weights.x+weights.y+weights.z);
          vec3 uvw=receiverP/310.;
          vec3 rockColor=texture2D(map,uvw.yz).rgb*weights.x+
            texture2D(map,uvw.xz).rgb*weights.y+texture2D(map,uvw.xy).rgb*weights.z;
          vec2 seat=(receiverP.xz-vec2(-36.,-138.))/vec2(156.,135.);
          float ao=1.-.86*exp(-dot(seat,seat));
          // The thin bezel touches at (54,-130,-43). Its nearby lip blocks
          // the ambient light that the direct shadow cannot extinguish.
          vec2 contact=(receiverP.xz-vec2(54.,-43.))/vec2(57.,26.);
          ao*=1.-.93*exp(-dot(contact,contact));
          float ridge=.55+.29*sin(receiverP.x*.031+receiverP.z*.021);
          diffuseColor.rgb=rockColor*ridge*ao;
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
  const directedEye=new T.Vector3(),normal=new T.Vector3(0,1.04,1).normalize()
  const radial=new T.Vector3(),rightAxis=new T.Vector3(),turn=new T.Quaternion(),tilt=new T.Quaternion()
  // Paper's tabletop obeys z + 1.04*y = -64. Rotate around its own normal
  // and span the available elevation on each side of the original eye.
  // Leave twelve degrees above the support even at full downward travel.
  function paperOrbit(yaw,pitch){
    radial.subVectors(directedEye,orbitTarget)
    rightAxis.crossVectors(normal,radial).normalize()
    const elevation=Math.asin(normal.dot(radial)/radial.length())
    const sweep=pitch>0?elevation-Math.PI/15:Math.PI*.48-elevation
    tilt.setFromAxisAngle(rightAxis,sweep*pitch/(Math.PI/3))
    turn.setFromAxisAngle(normal,yaw).multiply(tilt)
    camera.position.copy(radial).applyQuaternion(turn).add(orbitTarget)
    camera.quaternion.copy(turn)
    camera.updateMatrixWorld()
  }
  let beamFrame,beamHit,dustFrame,shadowShot,shadowFrame,shadowAngle,shadowPass
  function update({frame:index,presentationFrame:frame=index,shot=Math.floor(frame/80),pass='final',light=0,intensity=1}){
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
      if(frame!==beamFrame){
        beamHit=probe(hit)
        beamFrame=frame
      }
      const where=beamHit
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
      directedEye.copy(camera.position)
      if(dustFrame!==frame)for(let i=0;i<seeds.length;i++){
        const [x,y,depth,phase]=seeds[i],t=(frame-160)/16
        dustP[3*i]=x+4*t+5*Math.sin(phase+t*.54);dustP[3*i+1]=y+t*3+6*Math.cos(phase+t*.68);dustP[3*i+2]=depth+3*Math.sin(phase+t*.3)
      }
      if(dustFrame!==frame){dustG.attributes.position.needsUpdate=true;dustFrame=frame}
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
    if(shot===2)paper.seat(ring.body,directedEye)
    ring.dim(shot===1?Math.max(.12,1-(frame-86)/49):1)
    orbitTarget.copy(ring.body.position)
    const angle=light+(shot===0?-.63+(frame/79)*.69:-.7)
    sun.position.set(1000*Math.sin(angle),780,660*Math.cos(angle));sun.updateMatrixWorld()
    sun.intensity=shot===1?1.05:.80
    if(shot===0){
      sun.intensity=1.4+3.6*T.MathUtils.smoothstep(frame,45,79)
      amb.intensity=2.62
      sun.color.setRGB(1,.72,.46)
    }else sun.color.set(0xffe5c8)
    const study=pass==='clay'||pass==='mesh'
    if(study){
      amb.intensity=.37;sun.intensity=2.85
      sun.position.set(-500,700,700)
    }else amb.intensity=shot===0?.97:2.62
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
  return {scene,camera,orbitTarget,update,handlesIntensity:true,render({shot,frame,presentationFrame=frame,yaw=0,pitch=0,light=0}){
    if(shot===2&&(yaw||pitch))paperOrbit(yaw,pitch)
    const previous=renderer.shadowMap.enabled
    renderer.shadowMap.enabled=prevPass==='final'||prevPass==='clay'
    if(renderer.shadowMap.enabled){
      sun.shadow.autoUpdate=false
      sun.shadow.needsUpdate=shot!==shadowShot||presentationFrame!==shadowFrame||light!==shadowAngle||prevPass!==shadowPass
      shadowShot=shot;shadowFrame=presentationFrame;shadowAngle=light;shadowPass=prevPass
    }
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
    sun.shadow.dispose()
    for(const m of objects)for(const mat of [].concat(m.userData.final))materials.add(mat)
    for(const mat of [plain,meshMat,goldWire,gemWire,surfaceWire,depth,black,...ids.values(),...materials])mat.dispose()
    for(const m of objects)m.userData.wire?.dispose()
    for(const geo of geometries)geo.dispose()
    maps.forEach(map=>map.dispose());pores.dispose();chasing.dispose();scene.clear()
  }}
}




