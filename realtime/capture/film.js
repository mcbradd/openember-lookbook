import { makeEyes } from './eyes.js'
import { extendWoodland } from './woodland-set.js'
/** Load closed, painted world-space surfaces and their calibrated camera and skeletal motion. */
async function fetchData(url, kind, signal) {
  const response = await fetch(url, {signal})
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

async function loadShot({ THREE: T, assetURL, signal }, slug, key) {
  const path = name => assetURL(`data/${slug}/${key}/${name}`)
  const [spec, buffer] = await Promise.all([
    fetchData(path('shot.json'), 'json', signal), fetchData(path('mesh.bin'), 'arrayBuffer', signal)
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
    signal?.throwIfAborted()
    map.colorSpace = T.SRGBColorSpace
    map.flipY = false
    map.anisotropy = 4
    const geometry = new T.BufferGeometry()
    resources.add(geometry)
    geometry.setAttribute('position', new T.BufferAttribute(view(Float32Array, part.vertices), 3))
    geometry.setAttribute('uv', new T.BufferAttribute(view(Uint16Array, part.uv), 2, true))
    geometry.setIndex(new T.BufferAttribute(view(Uint32Array, part.triangles), 1))
    if (slug==='forest-delivery' && part.name==='shelter') trimSurface(geometry)
    if (slug==='forest-delivery') shapeRest(T, part, geometry, key)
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
    const courier=slug==='forest-delivery' && part.name==='courier-model'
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
      if(courier && key===180) {
        separateHand(T,geometry)
        plantFeet(T,geometry,nodes.length/3)
      }
      mesh.normalizeSkinWeights()
      const bones = []
      for (let n = 0; n < nodes.length; n += 3) {
        const bone = new T.Bone()
        bone.position.fromArray(nodes, n)
        bone.name = `${part.name}-joint-${n/3}`
        mesh.add(bone)
        bones.push(bone)
      }
      if(courier && (key===180 || key===90)) {
        const foot=new T.Bone()
        foot.name='Foot contact'
        bones.push(foot)
        mesh.add(foot)
        if(key===90){
          const palm=new T.Bone()
          palm.name='Moving palm contact'
          bones.push(palm)
          mesh.add(palm)
        }
      }
      mesh.updateMatrixWorld(true)
      const skeleton = new T.Skeleton(bones)
      mesh.bind(skeleton)
      resources.add(skeleton)
      animate = frame => {
        const [a,b,mix] = bracket(skin.times, frame)
        const count=nodes.length/3
        for (let n = 0; n < count; n++) {
          const bone = bones[n]
          const i = 7*(a*count+n), j = 7*(b*count+n)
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
    if(courier && key!==180) {
      // Split the fused pack at its saddle and the rain tunic at its hem.
      const cut=key===20
        ? (x,y,z)=>y>.387 && x<.103 && z< -4.388
        : (x,y)=>y<-.221-.138*T.MathUtils.smoothstep(-x,.48,.79)
      trimSurface(geometry,cut)
    }
    geometry.computeVertexNormals()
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
  let previous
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
        if(frame!==previous)object.animate?.(frame)
      }
      cast?.(frame,pass,light,frame!==previous)
      previous=frame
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


// Work on welded positions, preserving the atlas seams for rendering. Remove
// disconnected flecks, then close each directed boundary before skinning.
// Keep the unused bind points available to the replacement parts as markers.
function trimSurface(geometry,cut) {
  const attr=geometry.attributes,p=attr.position,src=geometry.index.array
  const weld=new Map(),id=new Int32Array(p.count),parent=new Int32Array(p.count)
  const removed=new Uint8Array(p.count)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const key=x+','+y+','+z
    if(!weld.has(key))weld.set(key,i)
    id[i]=weld.get(key)
    parent[i]=i
    removed[i]=cut?.(x,y,z)?1:0
  }
  const find=i=>{
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
    return i
  }
  const keep=new Uint8Array(src.length/3)
  for(let i=0;i<src.length;i+=3) {
    const a=src[i],b=src[i+1],c=src[i+2]
    if(removed[a]||removed[b]||removed[c])continue
    keep[i/3]=1
    parent[find(id[b])]=parent[find(id[c])]=find(id[a])
  }
  const sizes=new Uint32Array(p.count)
  let main=0
  for(let i=0;i<src.length;i+=3)if(keep[i/3]){
    const n=find(id[src[i]])
    if(++sizes[n]>sizes[main])main=n
  }
  const out=[],edges=new Map()
  const edge=(a,b)=>{
    const m=id[a],n=id[b]
    if(!edges.delete(n*p.count+m))edges.set(m*p.count+n,[a,b])
  }
  const groups=geometry.groups.length?geometry.groups:[{start:0,count:src.length}]
  for(const group of groups){
    const start=out.length
    for(let i=group.start;i<group.start+group.count;i+=3){
      const a=src[i],b=src[i+1],c=src[i+2]
      if(!keep[i/3]||find(id[a])!==main)continue
      out.push(a,b,c)
      if(cut){edge(a,b);edge(b,c);edge(c,a)}
    }
    group.start=start
    group.count=out.length-start
  }
  const boundary=new Map()
  for(const [a,b] of edges.values()){
    if(!boundary.has(id[a]))boundary.set(id[a],[])
    boundary.get(id[a]).push(b)
  }
  const lining=new Float32Array(p.count)
  const loops=[]
  while(boundary.size){
    const start=boundary.keys().next().value
    const ring=[]
    let next=start
    do{
      const from=id[next],links=boundary.get(from)
      next=links.pop()
      if(!links.length)boundary.delete(from)
      // Two contour loops can touch at one welded seam vertex. Each
      // needs its own cap so no radial edge is incident to four faces.
      const fork=ring.findIndex(i=>id[i]===id[next])
      if(fork>=0)loops.push(ring.splice(fork))
      ring.push(next)
    }while(id[next]!==start)
    loops.push(ring)
  }
  let center=0
  for(const ring of loops){
    // Reuse an excised vertex. The cap follows the adjacent cloth joints.
    while(!removed[center])center++
    const n=ring.length
    const mean=get=>ring.reduce((sum,i)=>sum+get.call(p,i),0)/n
    const x=mean(p.getX),y=mean(p.getY),z=mean(p.getZ)
    const distance=i=>(p.getX(i)-x)**2+(p.getY(i)-y)**2+(p.getZ(i)-z)**2
    const nearest=ring.reduce((a,b)=>distance(a)<distance(b)?a:b)
    for(const a of Object.values(attr))a.copyAt(center,a,nearest)
    for(const a of geometry.morphAttributes.position||[])a.copyAt(center,a,nearest)
    p.setXYZ(center,x,y>0?y-.123:y+.088,z)
    lining[center]=1
    for(const i of ring)lining[i]=.82
    for(let i=0;i<n;i++)out.push(ring[(i+1)%n],ring[i],center)
    groups.at(-1).count+=3*n
    center++
  }
  if(cut)geometry.setAttribute('lining',new p.constructor(lining,1))
  geometry.setIndex(out)
}

// Give the sole of each rear foot a fixed contact patch. Let the knee and
// ankle absorb the original crouch and reach without dragging the toe pads.
function plantFeet(T,geometry,joint) {
  const {position,skinIndex,skinWeight}=geometry.attributes
  for(let i=0;i<position.count;i++){
    const y=position.getY(i),z=position.getZ(i)
    const strength=T.MathUtils.smoothstep(-y,.336,.702)
    if(!strength)continue
    const near=z> -4.55
    position.setY(i,y+T.MathUtils.smoothstep(-y,.178,.63)*(near?.093:.074))
    const k=i*4
    // Keep the strongest three captured influences through the ankle.
    let slot=k
    for(let j=k+1;j<k+4;j++)if(skinWeight.array[j]<skinWeight.array[slot])slot=j
    const factor=(1-strength)/(1-skinWeight.array[slot])
    for(let j=k;j<k+4;j++)skinWeight.array[j]*=factor
    skinIndex.array[slot]=joint
    skinWeight.array[slot]=strength
  }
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
      // Roll the cut end of each frond down into its petiole and root.
      const stem=smooth(Math.abs(x/z),.515,.53)
      const sign=Math.sign(x),base=key===90?-8.8:-7.92
      p.setXYZ(i,T.MathUtils.lerp(x*depth/z,sign*(.53*-base+.081)+.05*y,stem),
        T.MathUtils.lerp(y*depth/z,.233+.084*y,stem),T.MathUtils.lerp(depth,base+(depth-base)*.18,stem))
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
    const mesh=geometry.hasAttribute('skinIndex')?new T.SkinnedMesh(geometry,final):new T.Mesh(geometry,final)
    if(mesh.isSkinnedMesh){
      const body=find('courier-model')
      mesh.bind(body.skeleton,body.bindMatrix)
      mesh.frustumCulled=false
    }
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
  const cast={part,ball,pin,find,night:spec.key===90}
  // Replace painted pupils and the incomplete far cheek in bind space.
  // The skin pigmentation travels with the head as the animal turns.
  const night=spec.key===90, handoff=spec.key===180
  const near=handoff ? [-.47,.51,-3.93] : night ? [.33,.39,-4.08] : [.34,.56,-4.04]
  const far=handoff ? [-.17,.55,-4.24] : night ? [.745,.408,-4.43] : [.708,.50,-4.28]
  for(const mat of find('courier-model').material){
    mat.customProgramCacheKey=()=>'courier-'+spec.key
    mat.onBeforeCompile=shader=>{
      if(!handoff){
        shader.vertexShader='attribute float lining; varying float seam;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n seam=lining;')
        shader.fragmentShader='varying float seam;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          float yarn=cos(145.*(bindPoint.z-bindPoint.x)+.48*sin(bindPoint.y*280.));
          float row=sin(265.*(bindPoint.z+bindPoint.x)+1.7*yarn);
          float wool=.74+.26*yarn+.14*row;
          diffuseColor.rgb=mix(diffuseColor.rgb,wool*${night?'vec3(.002,.003,.008)':'vec3(.014,.024,.045)'},smoothstep(.05,.79,seam));`)
      }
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
  for(const side of [-1,1]){
    const stalk=part(root,'Fern stem',new T.SphereGeometry(1,12,20),night?0x0e2832:handoff?0x777029:0x65712c)
    const {position,uv}=stalk.geometry.attributes
    const depth=night?-8.8:-7.92
    for(let i=0;i<position.count;i++){
      const t=1-uv.getY(i)
      position.setXYZ(i,side*(-.53*depth-.106+1.14*t-.47*t*t)+.084*position.getX(i),
        .34-2.57*t*t,depth+.094*position.getZ(i)-.091*t)
    }
    stalk.geometry.computeVertexNormals()
    // Carry the taper past the last scanned leaflet with paired pinnae.
    for(let j=0;j<5;j++)for(const facing of [-1,1]){
      const t=.121+j*.087+.012*facing
      const len=.286-j*.041, angle=.842-1.38*t
      const blade=ball(root,'Fern pinna',night?0x0c2334:handoff?0x968039:0x778638)
      blade.position.set(
        side*(-.53*depth-.106+1.14*t-.47*t*t+facing*.82*len*Math.cos(angle)),
        .34-2.57*t*t+facing*.82*len*Math.sin(angle),depth+.041-.093*t)
      blade.scale.set(len,.083-j*.006,.059)
      blade.rotation.z=side*angle
      blade.material.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 lobe;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lobe=position;')
        shader.fragmentShader='varying vec3 lobe;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float vein=sin(30.*lobe.x-6.*abs(lobe.y));
          outgoingLight=diffuseColor.rgb*(.7+.25*lobe.y+.22*lobe.z+.21*vein+.14*sin(lobe.x*12.));
          #include <opaque_fragment>`)
      }
    }
  }
  if(night) updates.push(rainSuit(T,cast,root))
  updates.push(makeEyes(T,root,spec,cast))
  if(find('mouth-vault'))updates.push(bindSmile(T,cast,root,tracked,resources))
  updates.push(fruitRig(T,cast,root,spec.key))
  if(spec.key===180) {
    // The far toes had no separate painted pads under the original moss.
    const sweep=wardrobe(T,cast,root)
    for(const [x,z] of [[-.652,-4.653],[-.537,-4.714],[-.448,-4.831]]){
      sweep('Hind toe',0x747129,[
        [-.781,-.70,-4.948],[-.716,-.708,-4.886,.044],
        [(x-.716)*.5,-.717,(z-4.886)*.5,.033],[x,-.73,z,.047],[x+.033,-.733,z+.033]
      ],{tip:0xb87241,axis:[0,1,0]})
    }
    updates.push(snailRig(T,cast,root))
  }
  return (frame,pass,angle,moving)=>{
    sun.set(.5,.91,.21).normalize().applyAxisAngle(axis,angle)
    if(moving){
      for(const source of tracked)source.updateMatrixWorld(true)
      for(const step of updates)step(frame)
    }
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

// Closed sweeps in the courier's bind space. Every ring interpolates the
// captured influences at its two section guides. The seam shares vertices,
// and each end terminates at one pole, including on the mesh pass.
function wardrobe(T,cast,root){
  const body=cast.find('courier-model')
  const source=body.geometry.attributes
  const p=new T.Vector3()
  const sole=body.skeleton.bones.findIndex(b=>b.name==='Foot contact')
  const palm=body.skeleton.bones.findIndex(b=>b.name==='Moving palm contact')
  function weights(point){
    let best=Infinity, index=0
    for(let i=0;i<source.position.count;i++){
      const d=p.fromBufferAttribute(source.position,i).distanceToSquared(point)
      if(d<best){best=d;index=i}
    }
    return Array.from({length:4},(_,j)=>[
      source.skinIndex.array[index*4+j],source.skinWeight.array[index*4+j]
    ])
  }
  return (name,color,sections,{axis=[0,0,1],ribs=0,sides=ribs*5||24,tip}={})=>{
    const mesh=new T.BufferGeometry()
    const line=sections.map(([x,y,z])=>new T.Vector3(x,y,z))
    const sizes=sections.map(([,,,a=0,b=a])=>new T.Vector3(a,b,0))
    const curve=new T.CatmullRomCurve3(line,false,'catmullrom')
    const radius=new T.CatmullRomCurve3(sizes,false,'catmullrom')
    const bones=line.map(weights)
    const vertices=[],colors=[],index=[],joints=[],influence=[],chart=[]
    const ref=new T.Vector3(...axis),u=new T.Vector3(),v=new T.Vector3()
    const base=new T.Color(color),end=new T.Color(tip??color)
    const steps=(sections.length-1)*4
    let previous=0
    for(let j=0;j<=steps;j++){
      const t=j/steps,at=curve.getPoint(t),dir=curve.getTangent(t),size=radius.getPoint(t)
      u.crossVectors(ref,dir).normalize()
      v.crossVectors(dir,u).normalize()
      const slot=Math.min(sections.length-2,Math.floor(j/4)),f=j/4-slot
      const blend=new Map()
      for(const k of [slot,slot+1]){
        for(const [id,w] of bones[k])blend.set(id,(blend.get(id)||0)+w*(k===slot?1-f:f))
      }
      // Transition to the planted sole joint through the ankle, never
      // translating the upper body or locking the wrist to the sleeve.
      if(name.startsWith('Courier')||name==='Hind toe'){
        const lock=name==='Hind toe'?1:T.MathUtils.smoothstep(-at.y,.618,.845)
        for(const [id,w] of blend)blend.set(id,w*(1-lock))
        const near=name.startsWith('Courier') && at.z>-4.5
        blend.set(near?palm:sole,lock)
      }
      const skin=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4)
      const total=skin.reduce((sum,b)=>sum+b[1],0)
      while(skin.length<4)skin.push([0,0])
      const start=vertices.length/3
      const ring=j===0||j===steps?1:sides
      for(let i=0;i<ring;i++){
        const a=2*Math.PI*i/sides
        const rib=ribs?Math.cos(a*ribs+.21*Math.sin(t*62+Math.sin(a*5))):0
        const scale=1+.012*rib+.004*Math.sin(7*a+9*t)
        p.copy(at).addScaledVector(u,size.x*Math.cos(a)*scale).addScaledVector(v,size.y*Math.sin(a)*scale)
        vertices.push(p.x,p.y,p.z)
        chart.push(Math.cos(a),Math.sin(a),t)
        const c=base.clone().lerp(end,T.MathUtils.smoothstep(t,.62,.83))
        c.multiplyScalar(1+.24*rib+.046*Math.sin(6*a+17*t))
        colors.push(c.r,c.g,c.b)
        for(const [id,w] of skin){joints.push(id);influence.push(w/total)}
      }
      if(j)for(let i=0;i<sides;i++){
        const n=(i+1)%sides
        if(j===1)index.push(previous,start+n,start+i)
        else if(j===steps)index.push(previous+i,previous+n,start)
        else index.push(previous+i,previous+n,start+i,previous+n,start+n,start+i)
      }
      previous=start
    }
    mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    mesh.setAttribute('skinWeight',new T.Float32BufferAttribute(influence,4))
    mesh.setIndex(index)
    mesh.computeVertexNormals()
    mesh.setAttribute('chart',new T.Float32BufferAttribute(chart,3))
    const piece=cast.part(root,name,mesh,0xffffff,{vertexColors:true,roughness:ribs?.91:.52})
    const mat=piece.material,baseShader=mat.onBeforeCompile
    const wet=name.startsWith('Courier')
    const night=cast.night
    mat.customProgramCacheKey=()=>'courier-fit-'+[ribs,wet,night].join('-')
    mat.onBeforeCompile=shader=>{
      baseShader(shader)
      shader.vertexShader='attribute vec3 chart; varying vec3 yarn; varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n yarn=chart; localPoint=position;')
      shader.fragmentShader='varying vec3 yarn; varying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 P=localPoint;
        float fleck=sin(122.*P.x+12.*sin(21.*P.z))*cos(127.*P.y+8.*sin(41.*P.x));
        float detail=sin(P.x*288.+P.z*97.)*cos(P.y*280.-P.z*130.);
        ${ribs?`
          float column=atan(yarn.y,yarn.x)*${ribs}.0;
          float row=yarn.z*${ribs>25?'180.':'112.'};
          float cable=cos(column+.43*sin(row*.56));
          float stitch=sin(row-1.8*abs(sin(column)));
          float weave=.76+.16*cable+.1*stitch+.12*fleck+.1*detail;
          outgoingLight=diffuseColor.rgb*weave*(.18+.84*bounce)*${night?'vec3(.28,.46,.72)':'vec3(.77,.78,.82)'};
        `:wet?`
          float cool=smoothstep(-.56,.62,dot(n,vec3(-.55,.76,-.33)));
          vec3 glint=vec3(.018,.178,.315)*pow(cool,5.);
          vec3 scattered=diffuseColor.rgb*vec3(.42,.51,.35)*(.08+.67*bounce);
          outgoingLight=(scattered+glint*(.59+.28*bounce)+vec3(.01,.07,.052)*gloss)*(.9+.035*detail+.115*fleck);
        `:`
          outgoingLight=(.13+.99*bounce)*diffuseColor.rgb*(.96+.054*fleck+.055*detail);
        `}
        #include <opaque_fragment>`)
    }
    return piece
  }
}

function packSaddle(T,cast,root) {
  const sweep=wardrobe(T,cast,root)
  sweep('Leather saddle',0x793f2b,[
    [-.391,.205,-4.839],[-.391,.28,-4.839,.27,.265],[-.391,.342,-4.839,.328,.312],
    [-.391,.361,-4.839,.329,.312],[-.391,.382,-4.839,.332,.312],[-.391,.4,-4.839,.29,.264],[-.391,.411,-4.839]
  ],{sides:48})
  sweep('Shoulder yoke',0x253454,[
    [-.472,.168,-4.955],[-.322,.172,-4.803,.24,.128],[-.144,.213,-4.637,.301,.228],
    [.027,.253,-4.49,.315,.253],[.147,.289,-4.318]
  ],{axis:[0,1,0],ribs:32})
  sweep('Neck ribbing',0x253454,[
    [-.148,.345,-4.307],[-.059,.413,-4.355,.063],[-.006,.451,-4.408,.074],
    [.057,.468,-4.523,.076],[.139,.441,-4.613,.074],[.238,.319,-4.659,.063],[.329,.216,-4.653]
  ],{axis:[0,1,0],ribs:9})
  sweep('Rolled harness',0x95563e,[
    [-.55,.222,-4.472],[-.468,.306,-4.446,.04],[-.332,.367,-4.445,.043],[-.238,.408,-4.42,.041],
    [-.149,.436,-4.374,.042],[-.113,.39,-4.282,.041],[-.065,.223,-4.245,.038],[.019,.113,-4.212]
  ])
}

function rainSuit(T,cast,root){
  const sweep=wardrobe(T,cast,root)
  const body=cast.find('courier-model')
  const palm=body.skeleton.bones.at(-1)
  const navy=0x111d45,skin=0x1b6140
  sweep('Ribbed rain tunic',navy,[
    [-.628,-.19,-5.245],[-.537,-.185,-5.155,.319,.206],[-.46,-.174,-5.097,.382,.259],
    [-.257,-.187,-4.963,.406,.299],[-.041,-.182,-4.784,.411,.318],
    [.15,-.151,-4.613,.386,.239],[.268,-.106,-4.486,.318,.171],[.357,-.084,-4.408]
  ],{axis:[0,1,0],ribs:48})
  sweep('Near knitted sleeve',navy,[
    [-.195,.045,-4.603],[-.187,-.059,-4.481,.125,.128],[-.17,-.168,-4.389,.157,.16],
    [-.126,-.292,-4.338,.142,.134],[-.087,-.352,-4.316,.133,.126],
    [-.069,-.393,-4.296,.142,.13],[-.057,-.424,-4.281,.121,.114],[-.041,-.435,-4.273]
  ],{ribs:18})
  sweep('Far knitted sleeve',navy,[
    [.217,.034,-4.821],[.352,-.094,-4.898,.149],[.485,-.247,-4.97,.145],
    [.56,-.366,-5.014,.125],[.59,-.407,-5.017,.139],[.61,-.446,-5.017,.125],[.628,-.46,-5.018]
  ],{ribs:18})
  sweep('Courier near wrist',skin,[
    [-.139,-.293,-4.333],[-.079,-.384,-4.295,.082],[-.012,-.506,-4.25,.091],
    [.036,-.61,-4.202,.079],[.103,-.738,-4.166,.064],[.143,-.805,-4.126,.096,.073],
    [.171,-.848,-4.087,.104,.065],[.195,-.881,-4.056]
  ])
  sweep('Courier far wrist',skin,[
    [.532,-.321,-5.033],[.615,-.435,-5.021,.089],[.687,-.56,-4.963,.083],
    [.745,-.696,-4.881,.069],[.799,-.798,-4.818,.08],[.857,-.845,-4.761,.096,.064],
    [.885,-.866,-4.734]
  ])
  const toes=(base,ends,tip)=>{
    const [x,y,z]=base
    for(const [a,c] of ends){
      const q=(t,r)=>[x+(a-x)*t,y+(-.925-y)*t+.022*Math.sin(t*Math.PI),z+(c-z)*t,r]
      sweep('Courier toe',skin,[q(-.21,0),q(.02,.046),q(.44,.037),q(.68,.034),q(.9,.047),q(1.036,.039),q(1.14,0)],{tip,sides:16,axis:[0,1,0]})
    }
  }
  toes([.156,-.833,-4.116],[[.068,-3.976],[.208,-3.961],[.344,-4.052]],0xb5d4c9)
  toes([.836,-.835,-4.781],[[.753,-4.644],[.905,-4.604],[1.029,-4.705]],0x95bdb3)
  sweep('Courier rear thigh',skin,[
    [-.453,-.179,-4.968],[-.54,-.339,-4.844,.129,.143],[-.591,-.487,-4.768,.145,.143],
    [-.64,-.616,-4.76,.114,.111],[-.704,-.645,-4.786]
  ])
  sweep('Courier rear shank',skin,[
    [-.544,-.61,-4.732],[-.644,-.62,-4.756,.113],[-.813,-.578,-4.878,.098],
    [-.944,-.553,-4.969,.081],[-1.016,-.565,-5.028,.077],[-1.07,-.634,-5.083]
  ])
  sweep('Courier rear instep',skin,[
    [-.998,-.495,-5.012],[-1.023,-.572,-5.047,.073],[-1.086,-.701,-5.094,.061],
    [-1.115,-.817,-5.076,.086],[-1.075,-.869,-4.996,.099,.064],[-1.036,-.886,-4.927]
  ])
  toes([-1.089,-.866,-5.031],[[-1.169,-4.796],[-1.003,-4.839],[-.875,-4.939]],0xc8987f)
  sweep('Courier hidden thigh',skin,[
    [-.342,-.121,-5.047],[-.172,-.26,-5.204,.149],[-.009,-.433,-5.317,.142],
    [.103,-.553,-5.35,.103],[.149,-.602,-5.354]
  ])
  sweep('Courier hidden instep',skin,[
    [.161,-.498,-5.34],[.081,-.546,-5.351,.097],[-.057,-.609,-5.467,.079],
    [-.118,-.71,-5.476,.071],[-.072,-.849,-5.406,.074],[.017,-.882,-5.327]
  ])
  toes([-.061,-.848,-5.405],[[.033,-5.192],[.128,-5.262],[.166,-5.401]],0xb9866b)
  const marker=cast.pin('courier-model',[.16,-.8,-4.11])
  const bind=marker().clone()
  return ()=>{
    const point=marker()
    palm.position.subVectors(point,bind)
    // The leading hand lifts on arrival and again before the handoff.
    const y=palm.position.y
    palm.position.y=.34*(y+Math.hypot(y,.006))
  }
}

function fruitRig(T,cast,root,key) {
  const night=key===90, label=night?'berry':'near-berry'
  const fruit=strawberry(T,cast,root,label+' flesh',night)
  if(key===20){
    const anchor=cast.pin('courier-model',[-.32,.681,-5.047])
    fruit.scale.set(1.34,1.13,1.30)
    fruit.rotation.z=.38
    const offset=new T.Vector3(-.025,.025,.202)
    packSaddle(T,cast,root)
    return ()=>{
      fruit.position.copy(anchor())
      fruit.position.add(offset)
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
