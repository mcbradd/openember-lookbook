import { makeEyes } from './eyes.js'
import { extendWoodland } from './woodland-set.js'
/** Load closed, painted world-space surfaces and their calibrated camera and skeletal motion. */
async function fetchData(url, kind) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load ${url} (${response.status})`)
  return response[kind]()
}

function bracket(times, t) {
  if (t <= times[0]) return [0, 0, 0]
  const last = times.length - 1
  if (t >= times[last]) return [last, last, 0]
  let a = 0, b = last
  while (b - a > 1) {
    const mid = (a + b) >> 1
    if (times[mid] > t) b = mid
    else a = mid
  }
  return [a, b, (t - times[a]) / (times[b] - times[a])]
}

async function loadShot({ THREE: T, assetURL }, slug, key) {
  const path = name => assetURL(`data/${slug}/${key}/${name}`)
  const [spec, buffer] = await Promise.all([
    fetchData(path('shot.json'), 'json'), fetchData(path('mesh.bin'), 'arrayBuffer')
  ])
  const view = (Type, [offset, count]) => new Type(buffer, offset, count)
  const root = new T.Group()
  const objects = []
  const loader = new T.TextureLoader()
  const scratch = new T.Quaternion()
  const resources = new Set()
  const ready = await Promise.allSettled(spec.objects.map(async (part, index) => {
    const map = await loader.loadAsync(path(part.albedo))
    resources.add(map)
    map.colorSpace = T.SRGBColorSpace
    map.flipY = false
    map.anisotropy = 4
    const geometry = new T.BufferGeometry()
    resources.add(geometry)
    geometry.setAttribute('position', new T.BufferAttribute(view(Float32Array, part.vertices), 3))
    geometry.setAttribute('uv', new T.BufferAttribute(view(Uint16Array, part.uv), 2, true))
    geometry.setIndex(new T.BufferAttribute(view(Uint32Array, part.triangles), 1))
    if (slug==='forest-delivery') shapeRest(T, part, geometry, key)
    geometry.computeVertexNormals()
    const materials = {
      final: new T.MeshPhysicalMaterial({ map, roughness: part.roughness, metalness: part.metalness, specularIntensity: part.specular ?? .035 }),
      clay: new T.MeshStandardMaterial({ color: 0xaaaaaa, roughness: .84 }),
      mesh: new T.MeshBasicMaterial({ color: 0x82c5b7, wireframe: true }),
      ids: new T.MeshBasicMaterial({ color: new T.Color().setHSL((index*.61803)%1, .72, .49), toneMapped: false }),
      effects: new T.MeshBasicMaterial({ color: 0 })
    }
    Object.values(materials).forEach(material => resources.add(material))
    if (part.groups) {
      const finishes = [], regions = []
      part.groups.forEach((group, i) => {
        geometry.addGroup(group.start,group.count,i)
        const finish=materials.final.clone()
        finish.name=group.name
        const id=materials.ids.clone()
        id.name=group.name
        id.color.setHSL(((index+i*.127)*.61803)%1,.72,.49)
        resources.add(finish);resources.add(id)
        finishes.push(finish);regions.push(id)
      })
      materials.final=finishes;materials.ids=regions
    }
    const skin = part.skin
    let mesh, animate
    if (skin) {
      mesh = new T.SkinnedMesh(geometry, materials.final)
      const nodes = view(Float32Array, skin.nodes)
      const indices = view(Uint8Array, skin.near)
      const weights = view(Uint8Array, skin.weights)
      const poses = view(Float32Array, skin.poses)
      const count = geometry.getAttribute('position').count
      const influence = new Uint16Array(count * 4)
      const weight = new Float32Array(count * 4)
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < skin.stride; j++) {
          influence[i*4+j] = indices[i*skin.stride+j]
          weight[i*4+j] = weights[i*skin.stride+j] / 255
        }
      }
      geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(influence, 4))
      geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4))
      if(slug==='forest-delivery' && key===180 && part.name==='courier-model') separateHand(T,geometry)
      mesh.normalizeSkinWeights()
      const bones = []
      for (let n = 0; n < nodes.length; n += 3) {
        const bone = new T.Bone()
        bone.position.fromArray(nodes, n)
        bone.name = `${part.name}-joint-${n/3}`
        mesh.add(bone)
        bones.push(bone)
      }
      mesh.updateMatrixWorld(true)
      const skeleton = new T.Skeleton(bones)
      mesh.bind(skeleton)
      resources.add(skeleton)
      animate = frame => {
        const [a,b,mix] = bracket(skin.times, frame)
        for (let n = 0; n < bones.length; n++) {
          const bone = bones[n]
          const i = 7*(a*bones.length+n), j = 7*(b*bones.length+n)
          bone.position.set(
            nodes[n*3]+poses[i]+(poses[j]-poses[i])*mix,
            nodes[n*3+1]+poses[i+1]+(poses[j+1]-poses[i+1])*mix,
            nodes[n*3+2]+poses[i+2]+(poses[j+2]-poses[i+2])*mix
          )
          bone.quaternion.fromArray(poses, i+3).slerp(scratch.fromArray(poses,j+3), mix)
        }
      }
    } else {
      mesh = new T.Mesh(geometry, materials.final)
    }
    if (part.morph) {
      geometry.morphTargetsRelative = true
      geometry.morphAttributes.position = [new T.BufferAttribute(view(Float32Array, part.morph.offset), 3)]
      mesh.updateMorphTargets()
      const move = animate
      const keys = part.morph.keys
      const times = keys.map(k => k[0])
      animate = frame => {
        move?.(frame)
        const [a,b,alpha] = bracket(times, frame)
        mesh.morphTargetInfluences[0] = keys[a][1] + (keys[b][1]-keys[a][1])*alpha
      }
    }
    mesh.castShadow=part.kind==="registered"
    mesh.receiveShadow=part.name==="moss-covered-log"
    mesh.name = part.name
    mesh.userData.componentID = index+1
    mesh.userData.surface = part.kind
    mesh.userData.components = part.groups?.map(g=>g.name) || [part.name]
    mesh.frustumCulled = false
    root.add(mesh)
    objects.push({ mesh, materials, animate })
  }))
  const failed = ready.find(result => result.status === 'rejected')
  if (failed) {
    resources.forEach(resource => resource.dispose())
    throw failed.reason
  }
  const dressing = spec.dressing ? await extendWoodland(T,root,spec,path) : null
  const cast=slug==='forest-delivery' ? forestCast(T,root,spec,resources) : null
  const cameraTimes = spec.cameras.map(p => p[0])
  const pos = new T.Vector3()
  return {
    root, background: dressing?.background, woodland: !!spec.dressing, fov: spec.fov, target: new T.Vector3(...spec.target),
    pose(camera, frame, pass, light) {
      dressing?.pass(pass)

      const [a,b,mix] = bracket(cameraTimes, frame)
      const left = spec.cameras[a], right = spec.cameras[b]
      camera.position.fromArray(left,1).lerp(pos.fromArray(right,1),mix)
      camera.quaternion.fromArray(left,4).slerp(scratch.fromArray(right,4),mix)
      for (const object of objects) {
        object.mesh.material = object.materials[pass] || object.materials.final
        object.animate?.(frame)
      }
      cast?.(frame,pass,light)
    },
    dispose() { dressing?.dispose(); resources.forEach(resource => resource.dispose()) }
  }
}

export async function createCapturedFilm(context, slug, keys) {
  const { THREE: T } = context
  const loaded = await Promise.allSettled(keys.map(key => loadShot(context, slug, key)))
  const shots = loaded.filter(r => r.status === 'fulfilled').map(r => r.value)
  const error = loaded.find(r => r.status === 'rejected')
  if (error) { shots.forEach(s => s.dispose()); throw error.reason }
  const scene = new T.Scene()
  scene.background = new T.Color(0x27352b)
  const camera = new T.PerspectiveCamera(shots[0].fov, 1.5, .025, 130)
  const orbitTarget = new T.Vector3()
  const viewPos = new T.Vector3()
  let clearance = null
  let active = shots[0]
  const ambient = new T.AmbientLight(0xffffff, Math.PI*.68)
  const keyLight = new T.DirectionalLight(0xffffff, Math.PI*.48)
  const lightAxis = new T.Vector3(0,1,0)
  scene.add(ambient, keyLight, keyLight.target)
  for (const shot of shots) { shot.root.visible = false; scene.add(shot.root) }
  function update({ frame, shot, pass='final', light=0 }) {
    const current = shots[shot]
    if (!current) throw new Error(`Invalid capture shot ${shot}`)
    shots.forEach(s => { s.root.visible = s === current })
    camera.fov = current.fov
    camera.updateProjectionMatrix()
    active=current
    current.pose(camera,frame,pass,light)
    clearance=current.woodland ? -.9 : null
    orbitTarget.copy(current.target)
    keyLight.position.set(-.33,.59,.74).applyAxisAngle(lightAxis, light)
    keyLight.target.position.set(0,0,0)
  }
  update({frame:0,shot:0})
  function render() {
    if(clearance!==null && camera.position.y<clearance){
      // Slide along the permitted world floor, retaining the inspection radius and yaw.
      viewPos.copy(camera.position).sub(orbitTarget)
      const radius=viewPos.length(), height=clearance-orbitTarget.y
      viewPos.y=0
      viewPos.setLength(Math.sqrt(Math.max(0,radius*radius-height*height)))
      camera.position.copy(orbitTarget).add(viewPos);camera.position.y=clearance
      camera.lookAt(orbitTarget)
    }
    if(active.background)scene.background=active.background(context.renderer,camera)
    context.renderer.render(scene,camera)
  }
  return { scene, camera, orbitTarget, update, render, dispose() { shots.forEach(s => s.dispose()) } }
}


// Refit the two sides of the thin frond to the same bent rib. The source mesh
// carries the correct sawtooth outline, but depth jumps across overlapping pinnae.
function shapeRest(T, part, geometry, key) {
  const {position:p,uv}=geometry.attributes
  const smooth=T.MathUtils.smoothstep
  if(part.name==='moss-covered-log'){
    // The front of the trunk has to carry the front toes and both berries.
    // Broaden the existing closed sections, retaining the bark and the knots.
    const crown=key===90 ? -.96 : key===20 ? -.835 : -.778
    const center=key===90 ? -5.46 : key===20 ? -5.21 : -5.07
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const weight=1-smooth(Math.abs(x),1.85,3.5)
      const depth=z+weight*(key===180 ? .69 : .91)*smooth(z,center-.55,center+.76)
      const level=smooth(y,crown-.31,crown-.093)*weight
      p.setXYZ(i,x,T.MathUtils.lerp(y,crown,level),depth)
    }
  }
  if(part.name==='courier-model' && key===20){
    // The original pack fruit was joined to the bag. Keep its attachment
    // enclosed inside the new radial shell and driven by the same joints.
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const w=smooth(y,.34,.52)*(1-smooth(x,-.16,.09))*smooth(-z,4.28,4.49)
      if(w)p.setXYZ(i,x+w*(-.32-x)*.84,y+w*(.711-y)*.85,z+w*(-4.81-z)*.85)
    }
  }
  if(part.name==='courier-model' && key===90){
    // The unseen portion beneath the sweater was fused to the front wrist.
    // Fold the shared volume into a single tapered forearm rather than letting
    // a metre-wide strip follow the rear knee.
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const a=smooth(-y,.337,.51)*smooth(x,-.38,-.12)*(1-smooth(x,.424,.537))
      if(!a)continue
      const joint=smooth(-y,.43,.865)
      const cx=-.046+.206*joint,cz=-4.36+.197*joint
      const radius=.077+.165*smooth(-y,.705,.867)
      const scale=Math.min(1,radius/Math.max(.001,Math.hypot(x-cx,z-cz)))
      p.setXYZ(i,x+(cx-x)*(1-scale)*a,y,z+(cz-z)*(1-scale)*a)
    }
  }
  if(part.name==='shelter') {
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const d=-5.53-.29*x+.17*Math.sin(x*2.1+y*.5)+.18*(1-y)
      const depth=d+(uv.getY(i)>.5 ? -.024 : .024)+.055*Math.tanh((z-d)*3)
      p.setXYZ(i,x*depth/z,y*depth/z,depth)
    }
  }
  if(part.name.endsWith('-fern')){
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const d=key===90?-8.79:-7.91
      const depth=d+.23*Math.sin(2.1*y+x)+.075*Math.tanh((z-d)*5)
      p.setXYZ(i,x*depth/z,y*depth/z,depth)
    }
  }
  if(part.name==='snail-shell'){
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i),depth=-4.15+(z+4.13)*1.39
      p.setXYZ(i,p.getX(i)*depth/z,p.getY(i)*depth/z,depth)
    }
  }
}

function forestCast(T,root,spec,resources) {
  const V=T.Vector3, unit=new T.SphereGeometry(1,24,16)
  const find=name=>root.getObjectByName(name)
  const tracked=new Set(), actors=[], updates=[]
  const axis=new V(0,1,0),sun=new V()
  const light={value:sun}, specular={value:spec.key===90?.05:.46}
  const clay=new T.MeshStandardMaterial({color:0xaaaaaa,roughness:.84})
  const wire=new T.MeshBasicMaterial({color:0x82c5b7,wireframe:true})
  const black=new T.MeshBasicMaterial({color:0})
  ;[unit,clay,wire,black].forEach(x=>resources.add(x))
  function part(parent,name,geometry,color,opts={}){
    const final=new T.MeshStandardMaterial({color,roughness:.63,...opts})
    // Give the new organic surfaces the same deep falloff as the miniature.
    final.onBeforeCompile=shader=>{
      shader.uniforms.sun=light;shader.uniforms.specularGain=specular
      shader.fragmentShader='uniform vec3 sun; uniform float specularGain;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        float bounce=smoothstep(-.75,.85,dot(n,sun));
        float gloss=pow(max(0.,dot(n,normalize(sun+inverseTransformDirection(normalize(vViewPosition),viewMatrix)*.54))),22.);
        outgoingLight=outgoingLight*(.13+1.15*bounce)+vec3(1.,.84,.69)*gloss*specularGain;
        #include <opaque_fragment>`)
    }
    if(name.startsWith('Courier ')||name==='Grasp digit'){
      const surface=final.onBeforeCompile
      final.customProgramCacheKey=()=>'forest-skin'
      final.onBeforeCompile=shader=>{
        surface(shader)
        shader.vertexShader='varying vec3 skinPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skinPoint=position;')
        shader.fragmentShader='varying vec3 skinPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec3 p=skinPoint;
          float grain=sin(p.x*36.+3.*sin(p.z*14.))*cos(32.*p.y+2.*sin(p.x*24.));
          float spot=sin(p.z*77.+11.*p.y)*cos(81.*p.x-35.*p.y);
          diffuseColor.rgb*=.84+.11*grain+.035*spot-.25*smoothstep(.84,1.,spot);`)
      }
    }
    const ids=new T.MeshBasicMaterial({color:new T.Color().setHSL(((actors.length+30)*.61803)%1,.73,.5)})
    const mesh=new T.Mesh(geometry,final)
    mesh.name=name
    mesh.castShadow=true
    parent.add(mesh)
    actors.push({mesh,passes:{final,clay,mesh:wire,effects:black,ids}})
    resources.add(geometry);resources.add(final);resources.add(ids)
    return mesh
  }
  const ball=(parent,name,color)=>part(parent,name,unit,color)
  // Bind once in rest space. All secondary forms follow the same skinning
  // matrices as the captured shell, including on seeks and in inspection passes.
  function pin(name,point) {
    const source=find(name),positions=source.geometry.attributes.position
    const target=new V(...point),p=new V()
    let nearest=0,best=Infinity
    for(let i=0;i<positions.count;i++){
      const d=p.fromBufferAttribute(positions,i).distanceToSquared(target)
      if(d<best){best=d;nearest=i}
    }
    tracked.add(source)
    return ()=>source.getVertexPosition(nearest,p)
  }
  const cast={part,ball,pin,find}
  // Replace painted pupils and the incomplete far cheek in bind space.
  // The skin pigmentation travels with the head as the animal turns.
  const night=spec.key===90, handoff=spec.key===180
  const near=handoff ? [-.47,.51,-3.93] : night ? [.33,.39,-4.08] : [.34,.56,-4.04]
  const far=handoff ? [-.17,.55,-4.24] : night ? [.745,.408,-4.43] : [.708,.50,-4.28]
  for(const mat of find('courier-model').material){
    mat.customProgramCacheKey=()=>'courier-'+spec.key
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 bindPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bindPoint=position;')
      shader.fragmentShader='varying vec3 bindPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 p=bindPoint;
        vec3 nearEye=vec3(${near.join(',')});
        vec3 farEye=vec3(${far.join(',')});
        float eye=min(length((p-nearEye)/vec3(.155,.149,.178)),length((p-farEye)/vec3(.16,.156,.245)));
        vec3 cheek=p-farEye;
        float skin=smoothstep(-.15,.01,cheek.x)*(1.-smoothstep(.31,.445,cheek.z));
        skin*=smoothstep(-.545,-.345,cheek.y)*(1.-smoothstep(-.04,.09,cheek.y));
        float lower=1.-smoothstep(-.405,-.235,cheek.y);
        float freckles=sin(81.*p.y+6.*sin(42.*p.z))*cos(p.x*127.+p.y*30.);
        vec3 pigment=${night?'vec3(.009,.069,.046)':'vec3(.51,.547,.087)'};
        pigment*=.925+.075*freckles-.18*smoothstep(.79,1.,freckles);
        pigment*=1.-.71*lower;
        pigment*=.84+.15*cos(23.*cheek.y+3.*cheek.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,pigment,max(skin,1.-smoothstep(.73,1.,eye)));
        ${handoff ? `float stain=smoothstep(-.63,-.49,p.x)*(1.-smoothstep(-.11,-.005,p.y))*smoothstep(-4.55,-4.30,p.z);
        float row=.53+.33*sin((p.x-p.y)*178.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.039,.062)*row,stain);` : ''}
      `)
    }
  }
  if(night) {
    // Round the rain-darkened wrists between the cuff and the tracked toes.
    for(const [from,to] of [[[-.074,-.47,-4.26],[.183,-.80,-4.114]],[[.623,-.508,-4.98],[.889,-.82,-4.74]]]){
      const a=pin('courier-model',from), b=pin('courier-model',to)
      const limb=link(T,cast,root,'Courier wrist',0x082b21)
      updates.push(()=>bridge(limb,a(),b(),.068))
    }
  }
  if(handoff) {
    const base=pin('courier-model',[-.339,.175,-3.869])
    const jaw=ball(root,'Lower jaw',0x70651d)
    jaw.scale.set(.218,.111,.158)
    jaw.rotation.z=.16
    updates.push(()=>{
      jaw.position.copy(base())
      jaw.position.y-=.025
      jaw.position.x+=.006
      jaw.position.z-=.245
    })
  }
  updates.push(makeEyes(T,root,spec,cast))
  if(find('mouth-vault'))updates.push(bindSmile(T,cast,root,tracked,resources))
  updates.push(fruitRig(T,cast,root,spec.key))
  if(spec.key===180) {
    updates.push(snailRig(T,cast,root))
  }
  return (frame,pass,angle)=>{
    sun.set(.5,.91,.21).normalize().applyAxisAngle(axis,angle)
    for(const source of tracked)source.updateMatrixWorld(true)
    for(const step of updates)step(frame)
    for(const {mesh,passes} of actors)mesh.material=passes[pass]||passes.final
  }
}

// Wrap the inner lip strip around the deformed muzzle. Independent mouth
// tracking drifts away from the cheek as the courier withdraws the hand.
function bindSmile(T,{part,find},root,tracked) {
  const face=find('courier-model'),vault=find('mouth-vault')
  vault.visible=false
  tracked.add(face)
  const geometry=vault.geometry.clone(), {uv,position}=geometry.attributes
  geometry.deleteAttribute('skinIndex');geometry.deleteAttribute('skinWeight')
  geometry.morphAttributes={}
  const strip=part(root,'Fitted inner lip',geometry,0xffffff,{map:vault.material.map,side:T.DoubleSide})
  strip.frustumCulled=false
  const V=T.Vector3, ray=new T.Ray(new V(),new V(0,0,-1))
  const a=new V(),b=new V(),c=new V(),hit=new V(),weights=new V()
  const src=face.geometry.attributes.position, indices=face.geometry.index.array
  const rows=[]
  for(let k=0;k<=48;k++){
    const t=k/48
    let id=0,error=Infinity
    for(let i=0;i<uv.count;i++){
      const d=Math.abs(uv.getX(i)-t)
      if(d<error){error=d;id=i}
    }
    ray.origin.set(position.getX(id),position.getY(id),0)
    let top=-Infinity,anchor=null
    for(let j=0;j<indices.length;j+=3){
      const ia=indices[j],ib=indices[j+1],ic=indices[j+2]
      a.fromBufferAttribute(src,ia);b.fromBufferAttribute(src,ib);c.fromBufferAttribute(src,ic)
      if(!ray.intersectTriangle(a,b,c,false,hit) || hit.z<=top)continue
      T.Triangle.getBarycoord(hit,a,b,c,weights)
      anchor={ia,ib,ic,weights:weights.clone(),point:new V()}
      top=hit.z
    }
    rows.push(anchor)
  }
  for(let i=0;i<rows.length;i++)if(!rows[i])rows[i]=rows[i-1]||rows.find(x=>x)
  return ()=>{
    const open=vault.morphTargetInfluences[0]
    for(const {ia,ib,ic,weights:w,point} of rows) {
      face.getVertexPosition(ia,a);face.getVertexPosition(ib,b);face.getVertexPosition(ic,c)
      point.copy(a).multiplyScalar(w.x).addScaledVector(b,w.y).addScaledVector(c,w.z)
    }
    for(let i=0;i<position.count;i++){
      const t=uv.getX(i),v=uv.getY(i)*2-1,k=Math.round(t*48)
      const q=rows[k].point
      let y=0,z=0
      for(let j=-5;j<=5;j++){
        const p=rows[Math.max(0,Math.min(48,k+j))].point
        y+=p.y/11;z+=p.z/11
      }
      const line=rows[0].point.y*(1-t)+rows[48].point.y*t-.034*Math.sin(Math.PI*t)
      const span=Math.pow(Math.sin(t*Math.PI),.65)
      const h=span*(.004+.049*open)
      const depth=.006+span*.032*open-(i>=position.count/2 ? .041 : 0)
      position.setXYZ(i,q.x,T.MathUtils.lerp(y,line,open)-v*h,Math.max(q.z,z)+depth)
    }
    position.needsUpdate=true
    geometry.computeVertexNormals()
  }
}

// The hand masks the near half of the captured fruit. Grow full radial
// sections around the peduncle, including seed recesses on the unseen side.
function strawberry(T,{ball,part},root,label,night) {
  const group=new T.Group()
  root.add(group)
  const geometry=new T.SphereGeometry(1,144,88)
  const {position,uv}=geometry.attributes
  const colors=[],red=new T.Color(night ? 0x681524 : 0xe32412)
  const seed=new T.Color(night ? 0x996142 : 0xffc350)
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i), phi=(1-uv.getY(i))*Math.PI
    const y=Math.cos(phi), radius=Math.sin(phi)*(.94+.255*y)
    const row=Math.round(phi*11/Math.PI)
    const count=Math.max(4,Math.round(18*Math.sin(row*Math.PI/11)*(1+.23*Math.cos(row*Math.PI/11))))
    const ring=u*count+.5*(row%2)
    const x=(ring-Math.round(ring))*2*Math.PI*radius/count
    const dy=phi-row*Math.PI/11+.017*Math.sin(6*Math.PI*u+row)
    const d=x*x+dy*dy*1.45
    const center=row>0&&row<11
    const inset=center ? Math.exp(-d*180) : 0, kernel=center ? Math.exp(-d*1100) : 0
    const size=1-.078*inset+.045*kernel+.004*Math.sin(u*12*Math.PI+phi*5)*radius
    const theta=u*2*Math.PI
    position.setXYZ(i,-Math.cos(theta)*radius*.276*size,.347*y*size,Math.sin(theta)*radius*.26*size)
    const shade=.68+.43*y+.12*Math.cos(theta*2+phi)-.46*inset
    const color=red.clone().multiplyScalar(Math.max(.15,shade)).lerp(seed,Math.min(1,kernel*1.3))
    colors.push(color.r,color.g,color.b)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  part(group,label,geometry,0xffffff,{vertexColors:true,roughness:.42})
  for(let i=0;i<6;i++){
    const leaf=ball(group,label+' sepal',night?0x234533:0x8b9b3b)
    const angle=i*Math.PI/3+.35
    leaf.position.set(.095*Math.cos(angle),.321,.095*Math.sin(angle))
    leaf.rotation.order='YXZ'
    leaf.rotation.y=-angle;leaf.rotation.z=-.44
    leaf.scale.set(.14,.023,.049)
  }
  const stalk=ball(group,label+' stem',night?0x304724:0x99a341)
  stalk.scale.set(.029,.066,.027);stalk.position.y=.371;stalk.rotation.z=.23
  return group
}

function fruitRig(T,cast,root,key) {
  const night=key===90, label=night?'berry':'near-berry'
  const fruit=strawberry(T,cast,root,label+' flesh',night)
  if(key===20){
    const anchor=cast.pin('courier-model',[-.325,.714,-4.815])
    fruit.scale.set(1.34,1.13,1.30)
    fruit.rotation.z=.38
    const tray=cast.ball(root,'Pack top flap',0x733e2a)
    tray.scale.set(.345,.096,.323)
    tray.rotation.z=.16
    return ()=>{
      fruit.position.copy(anchor())
      fruit.position.x-=.025
      tray.position.copy(fruit.position)
      tray.position.y-=.33
      tray.position.x-=.046
    }
  }
  cast.find(label).visible=cast.find(label+'-calyx').visible=false
  if(night){
    const anchor=cast.pin('berry',[-.32,.64,-4.52])
    fruit.rotation.z=3.0
    fruit.scale.set(1.18,1.01,1.05)
    return ()=>{
      fruit.position.copy(anchor())
      fruit.position.z-=.36
    }
  }
  cast.find('ground-berry').visible=cast.find('ground-berry-calyx').visible=false
  const settled=strawberry(T,cast,root,'Resting berry',false)
  settled.scale.setScalar(.91)
  settled.position.set(.328,0,-4.522);settled.rotation.z=.76
  fruit.scale.setScalar(.957)
  const log=cast.find('moss-covered-log')
  // Seat the lowest point of the rotated flesh on the actual bark at its
  // footprint. A pair of contact shadows follows both bodies in world space.
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const surface=new T.Vector3(),q=new T.Vector3()
  function seat(group){
    const points=group.children[0].geometry.attributes.position
    group.position.y=0
    group.updateMatrix()
    surface.set(0,Infinity,0)
    for(let i=0;i<points.count;i++){
      q.fromBufferAttribute(points,i).applyMatrix4(group.matrix)
      if(q.y<surface.y)surface.copy(q)
    }
    ray.ray.origin.set(surface.x,0,surface.z)
    const hit=ray.intersectObject(log,false)[0]
    if(!hit)throw new Error('Fruit footprint outside the log')
    return hit.point.y-surface.y-.004
  }
  settled.position.y=seat(settled)
  fruit.rotation.set(0,.17,-.76)
  fruit.position.set(.424,0,-3.919)
  const placed=seat(fruit)
  const previous=log.material.onBeforeCompile
  log.material.onBeforeCompile=(shader,renderer)=>{
    previous(shader,renderer)
    shader.uniforms.berry={value:fruit.position}
    shader.uniforms.fixedFruit={value:settled.position}
    shader.fragmentShader='uniform vec3 berry,fixedFruit;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 d=grovePoint.xz-berry.xz;
      vec2 e=grovePoint.xz-fixedFruit.xz;
      outgoingLight*=1.-.55*exp(-dot(e,e)*19.)-.58*exp(-dot(d,d)*18.)*(1.-smoothstep(.305,.67,berry.y-grovePoint.y));
      #include <opaque_fragment>`)
  }
  const keyFn=log.material.customProgramCacheKey()
  log.material.customProgramCacheKey=()=>keyFn+'-fruit'
  const poses=[
    [160,-.182,-.235,-4.084],[173,-.024,-.139,-4.04],[180,.013,-.095,-4.02],
    [190,.146,-.133,-3.978],[200,.278,-.177,-3.941],[210,.342,-.246,-3.915],
    [220,.414,placed,-3.919],[224,.424,placed,-3.919]
  ]
  const times=poses.map(p=>p[0]),p=new T.Vector3()
  const grasp=handoff(T,cast,root,fruit)
  return frame=>{
    const [a,b,t]=bracket(times,frame)
    fruit.position.fromArray(poses[a],1).lerp(p.fromArray(poses[b],1),t)
    fruit.rotation.z=-.56-.20*T.MathUtils.smoothstep(frame,180,220)
    fruit.rotation.y=.17*T.MathUtils.smoothstep(frame,180,220)
    grasp(frame)
  }
}

function bridge(node,from,to,radius) {
  node.position.copy(from).lerp(to,.5)
  node.scale.set(radius*2,from.distanceTo(to)/2+radius*.86,radius*2)
  node.quaternion.setFromUnitVectors(node.userData.axis,node.userData.axis2.subVectors(to,from).normalize())
}
function link(T,cast,root,label,color){
  const node=cast.part(root,label,new T.CapsuleGeometry(.5,1,8,16),color)
  node.userData.axis=new T.Vector3(0,1,0)
  node.userData.axis2=new T.Vector3()
  return node
}

function snailRig(T,cast,root) {
  const V=T.Vector3,peach=0xf0a36c
  cast.find('snail').visible=false
  const chin=cast.pin('snail',[.855,-.403,-4.12])
  const rump=cast.pin('snail-shell',[1.15,-.62,-4.15])
  const head=new T.Object3D()
  const neck=cast.part(root,'Snail neck',new T.SphereGeometry(1,28,36),peach)
  const stem=neck.geometry.attributes.position
  neck.frustumCulled=false
  const foot=new T.Object3D()
  const eyes=[-1,1].map(side=>({
    side, anchor:cast.pin('snail',[side<0?.77:.963,-.17,-4.25]),
    stalk:link(T,cast,root,'Snail feeler',peach),
    orb:cast.ball(root,'Snail eye',0xffc88b),
    pupil:cast.ball(root,'Snail pupil',0x3c1f12)
  }))
  const arc=[]
  for(let i=-5;i<=5;i++)arc.push(new V(i*.012,-.018+.001*i*i,.139-.00055*i*i))
  const smile=cast.part(root,'Snail smile',new T.TubeGeometry(new T.CatmullRomCurve3(arc),20,.006,8),0x77341f)
  const p=new V(),q=new V()
  return ()=>{
    head.position.copy(chin());head.position.z-=.084;head.position.y=Math.max(-.455,head.position.y)
    foot.position.copy(rump());foot.position.x-=.075;foot.position.y=-.68
    p.copy(foot.position);p.x-=.123
    // Continuous mantle, neck and creeping foot, with the mouth attached
    // at the front of the widest head section.
    const h=head.position
    const rings=[
      [h.x,h.y+.137,h.z,0,0,0],
      [h.x,h.y+.111,h.z,.084,.084,0],
      [h.x,h.y+.067,h.z,.123,.123,0],
      [h.x,h.y,h.z,.143,.143,0],
      [h.x,h.y-.067,h.z,.122,.12,0],
      [h.x+.01,h.y-.123,h.z,.096,.105,.09],
      [h.x+.024,(h.y+foot.position.y)/2-.052,h.z,.097,.116,.29],
      [p.x-.019,-.642,p.z,.112,.136,.91],
      [p.x+.037,-.675,p.z,.104,.148,1.45],
      [p.x+.175,-.681,p.z,.098,.148,1.57],
      [p.x+.288,-.677,p.z,.078,.113,1.57],
      [p.x+.357,-.664,p.z,.039,.068,1.57],
      [p.x+.406,-.645,p.z,0,0,1.57]
    ]
    for(let j=5;j<=8;j++){
      for(let n=0;n<6;n++)rings[j][n]=.22*rings[j-1][n]+.56*rings[j][n]+.22*rings[j+1][n]
    }
    for(let i=0;i<stem.count;i++){
      const uv=neck.geometry.attributes.uv
      const u=uv.getX(i)*Math.PI*2,v=(1-uv.getY(i))*12
      const k=Math.min(11,Math.floor(v)),r=v-k
      const [x,y,z,w,d,theta]=rings[k].map((value,j)=>T.MathUtils.lerp(value,rings[k+1][j],r))
      const dx=Math.cos(u)*w
      stem.setXYZ(i,x-dx*Math.cos(theta),y-dx*Math.sin(theta),z+d*Math.sin(u))
    }
    stem.needsUpdate=true
    neck.geometry.computeVertexNormals()
    smile.position.copy(head.position);smile.rotation.y=-.42
    for(const {side,anchor,stalk,orb,pupil} of eyes){
      orb.position.copy(anchor())
      orb.scale.set(.061,.064,.058)
      p.copy(head.position);p.x+=side*.038;p.y+=.069
      bridge(stalk,p,orb.position,.029)
      pupil.position.copy(orb.position).add(q.set(-.03,-.004,.044))
      pupil.scale.set(.021,.027,.015)
      pupil.rotation.y=-.55
    }
  }
}

// Pull the occluded webbing into the sleeve end. Its original connection to
// the underside of the chin made the closing hand stretch the entire cheek.
function separateHand(T,geometry) {
  const {position,skinIndex,skinWeight}=geometry.attributes
  const smooth=T.MathUtils.smoothstep
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    if(y>.0 && y<.24 && x>-.45 && z>-4.5){
      const lip=-.389+1.38*y
      if(x>lip-.10){
        position.setX(i,Math.min(x,lip+.04*(x-lip)))
        const w=smooth(y,.01,.23)
        skinIndex.setXYZW(i,39,78,31,16)
        skinWeight.setXYZW(i,.60*(1-w),.4*(1-w),.5*w,.5*w)
        continue
      }
    }
    const cut=smooth(x,-.614,-.369)*smooth(-y,-.088,.052)*smooth(z,-4.56,-4.31)
    if(!cut)continue
    const weight=cut*(1-smooth(-y,.29,.45))
    const collar=smooth(y,-.25,.08)
    const chest=-.50+.14*collar
    position.setXYZ(i,x+weight*(chest-x),y+weight*(-.145-.45*y),z+weight*(-4.24-z)*.64)
    if(weight>.08){
      skinIndex.setXYZW(i,0,32,39,56)
      skinWeight.setXYZW(i,.35,.36,.24*collar,.29-.24*collar)
    }
  }
  geometry.computeVertexNormals()
}

function handoff(T,cast,root,fruit) {
  const V=T.Vector3, green=0xa1b74e
  const elbow=cast.pin('courier-model',[-.589,-.179,-3.96])
  const shoulder=cast.pin('courier-model',[-.53,.034,-4.4])
  const hands=[1,-1].map(side=>({
    side,
    sleeve:side<0 ? link(T,cast,root,'Far cuff',0x293447) : null,
    arm:link(T,cast,root,'Courier forearm',0x71933a),
    palm:cast.ball(root,'Courier palm',green),
    fingers:[[-.031,.151],[.108,.088],[.121,-.02],[.06,-.113]].map(([x,y])=>({
      x,y,
      digit:link(T,cast,root,'Grasp digit',green),
      tip:new V()
    }))
  }))
  const lower=new V(),start=new V(),offset=new V(),reach=new V(),forward=new V(0,0,1)
  return frame=>{
    const release=T.MathUtils.smoothstep(frame,220,237)
    const bank=T.MathUtils.smoothstep(frame,180,220)
    for(const {side,sleeve,arm,palm,fingers} of hands){
      const pose=palm.position
      pose.copy(fruit.position)
      pose.x-=.207+.061*bank
      pose.y-=.09-.055*bank
      pose.z+=side*.128
      if(side>0) {
        pose.lerp(reach.set(-.475,-.415,-3.82),release)
        lower.copy(elbow());lower.x-=.032
      } else {
        pose.lerp(reach.set(-.003,-.389,-4.14),release)
        lower.copy(shoulder());lower.y-=.18;lower.x+=.195
        bridge(sleeve,shoulder(),lower,.095)
      }
      bridge(arm,lower,pose,.082)
      palm.scale.set(.103,.083,.056)
      palm.rotation.y=-side*.44
      for(const {x,y,digit,tip} of fingers){
        offset.set(x+.059,y-.045*bank,side*(.066+x*.38))
        offset.applyAxisAngle(forward,-.34*release)
        tip.copy(pose).add(offset)
        start.copy(pose);start.y+=y*.22
        bridge(digit,start,tip,.034)
      }
    }
  }
}
