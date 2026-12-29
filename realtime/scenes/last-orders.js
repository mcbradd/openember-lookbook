import {buildFoam} from './quay/foam.js'
import {finish} from './quay/finish.js'
import {atelier} from './quay/model.js'
import {buildBoat} from './quay/boat.js'
import {buildWater,buildWeather} from './quay/weather.js'
import {makeCat,poseCats} from './quay/cats.js'

const effectKinds = new Set(['water','foam','rain','steam'])
const displayIds = {
  'hull':0x2f8fb7,'deck':0x946722,'door':0xfe9837,'cup':0xaf419a,'plants':0x428434,
  'ridge':0x6a7061,'roof':0xb04651,'awning':0xbd9873,'hut':0xc6c385,'food':0x52d9b0,
  'lantern':0xffcf45,'counter':0xdb8b45,'timber':0x665483,'window':0xfbb474,
  'stool':0x673880,'dock':0x939977,'crate':0xc56f30,'ginger':0xff713c,'blue':0x718fef,
  'foam':0xb2dfdc,'water':0x175d82,'water-base':0x08495c,'fish':0x3bde98,'rain':0x9aaaff,'steam':0xf1e5f1
}
export async function createFilm({THREE:T,renderer,assetURL,signal}) {
  const [tracks,palettes,wakes,tiles]=await Promise.all(['stage','palette','foam','tile'].map(async name=>{
    const res=await fetch(assetURL('data/last-orders/'+name+'.json'),{signal})
    if(!res.ok)throw Error('Could not load Last Orders '+name)
    return res.json()
  }))
  const finishPass=finish(T,renderer)
  const A=atelier(T),scene=new T.Scene()
  const camera=new T.OrthographicCamera(-4.56,4.56,3.04,-3.04,.05,90)
  const orbitTarget=new T.Vector3()
  const hemi=new T.HemisphereLight(0xffffff,0xb9bfd3,1.23)
  const key=new T.DirectionalLight(0xfff0d9,2.45)
  key.castShadow=true;key.shadow.mapSize.set(768,768)
  Object.assign(key.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.1,far:24})
  key.shadow.bias=-.00028;key.shadow.normalBias=.012;key.shadow.radius=3.5;key.shadow.blurSamples=8
  const fill=new T.DirectionalLight(0xffdab0,.46)
  fill.position.set(3.8,2.2,4.2)
  scene.add(hemi,key,key.target,fill)
  const lamps = [[-.72,1.63,.28],[.69,1.63,.27],[-.06,1.47,.39]].map(p=>{
    const l=new T.PointLight(0xffb13d,.46,2.4,2)
    l.position.set(...p);scene.add(l);return l
  })
  const oldShadow={enabled:renderer.shadowMap.enabled,type:renderer.shadowMap.type}
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.VSMShadowMap
  const mirrorTarget=new T.WebGLRenderTarget(456,304,{
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:true,
    type:T.HalfFloatType
  })
  const mirrored=camera.clone(), mirroredTarget=new T.Vector3(),direction=new T.Vector3()
  const shadowFloor=new T.Mesh(new T.PlaneGeometry(140,140),new T.ShadowMaterial({opacity:.25,color:0x966963}))
  shadowFloor.material.depthWrite=false
  shadowFloor.rotation.x=-Math.PI/2;shadowFloor.position.y=-.204;shadowFloor.receiveShadow=true
  scene.add(shadowFloor)
  const stages=[]
  const clay=new T.MeshStandardMaterial({color:0xc2b7a9,roughness:.84,side:T.DoubleSide})
  const wire=new T.MeshBasicMaterial({color:0xbad5e7,wireframe:true})
  const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
  const ids=new Map(Object.entries(displayIds).map(([k,c])=>[k,new T.MeshBasicMaterial({color:c,side:T.DoubleSide})]))
  for(let shot=0;shot<3;shot++){
    const root=A.group(scene,['Closing time','Call','Counter'][shot])
    buildBoat(A,root,shot)
    const water=buildWater(A,root,shot,tiles[shot])
    A.batch(root)
    const cats=[makeCat(A,root,false,shot===2,shot===2)]
    if(shot)cats.push(makeCat(A,root,true,true,shot===2))
    const weather=buildWeather(A,root,shot)
    const foam=shot<2?buildFoam(A,root,wakes[shot],shot===1):null
    const parts=[],finishes=new Map()
    root.traverse(o=>{
      if(!o.isMesh)return
      const base=o.material,kind=o.userData.kind,grade=palettes[shot][kind]
      if(base.isMeshStandardMaterial && grade && !(kind==='window'&&base.emissiveIntensity>.8)){
        // A single color response per painted material class, independent of
        // frame, camera and position. Physical shading precedes this finish.
        const id=base.uuid+kind
        if(!finishes.has(id)){
          const m=base.clone(),upstream=base.onBeforeCompile.bind(base)
          if(shot===1&&['roof','dock','deck'].includes(kind))m.roughness=.31
          m.onBeforeCompile=shader=>{
            upstream(shader)
            if(kind==='lantern'&&base.emissiveIntensity>.8){
              shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                float opticalDepth=abs(dot(normalize(normal),normalize(vViewPosition)));
                outgoingLight*=mix(vec3(.86,.36,.11),vec3(1.03,.82,.66),smoothstep(0.,.94,opticalDepth));
                #include <opaque_fragment>
              `)
            }
            if(shot===1&&['dock','deck','roof'].includes(kind)){
              shader.vertexShader='varying vec3 wetPlace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wetPlace=(modelMatrix*vec4(position,1.)).xyz;')
              shader.fragmentShader='varying vec3 wetPlace;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
                vec2 pp=wetPlace.xz;
                float pool=.5*sin(pp.x*28.+pp.y*13.)+.28*cos(pp.y*28.-pp.x*7.)+.22*sin(pp.x*62.+pp.y*39.);
                float wet=smoothstep(.24,.69,pool);
                vec3 V=normalize(cameraPosition-wetPlace);
                vec3 L=normalize(vec3(-.94,1.66,.49)-wetPlace);
                vec3 H=normalize(V+L);
                float lampSpec=pow(max(0.,H.y),71.);
                float skylight=pow(max(0.,1.-abs(V.y)),2.);
                outgoingLight+=wet*(lampSpec*vec3(.93,.41,.10)+skylight*vec3(.075,.092,.13));
                #include <opaque_fragment>
              `)
            }
            if(shot===2&&['food','counter'].includes(kind)){
              // Compress hot highlights before the painted finish and bloom.
              const shoulder=kind==='food'?.87:.67
              shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
                outgoingLight*=${shoulder}/max(1.,peak);
                #include <opaque_fragment>
              `)
            }
            const ceramic=shot===2&&kind==='food'
            shader.uniforms.quayScale={value:new T.Vector3(...(ceramic?[1.07,1.15,1.20]:grade[0]))}
            shader.uniforms.quayLift={value:new T.Vector3(...(ceramic?[.055,.016,.009]:grade[1]))}
            shader.fragmentShader='uniform vec3 quayScale;uniform vec3 quayLift;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
              vec3 pigment=sRGBTransferOETF(vec4(max(outgoingLight,vec3(0.)),1.)).rgb;
              pigment=max(vec3(0.),pigment*quayScale+quayLift);
              outgoingLight=sRGBTransferEOTF(vec4(pigment,1.)).rgb;
              #include <opaque_fragment>
            `)
          }
          m.customProgramCacheKey=()=>base.customProgramCacheKey()+'-quay-finish-'+shot+'-'+kind+'-'+base.emissiveIntensity
          A.resources.add(m);finishes.set(id,m)
        }
        o.material=finishes.get(id)
      }
      parts.push([o,o.material])
    })
    const drops=parts.map(([o])=>o).filter(o=>o.userData.kind==='rain')
    const effects=parts.filter(([o])=>['rain','foam','steam'].includes(o.userData.kind))
    const hidden=parts.filter(([o])=>['water','water-base','foam'].includes(o.userData.kind))
    const masks=parts.filter(([o])=>!effectKinds.has(o.userData.kind))
    stages.push({root,cats,water,weather,foam,parts,drops,effects,hidden,masks,pass:null})
    root.visible=false
  }
  let current=-1, currentPass='final'
  function update({frame:index,presentationFrame:frame=index,shot=Math.floor(frame/80),light=0,pass='final',intensity=1}) {
    current=shot;currentPass=pass
    const stage=stages[shot], night=shot===1,close=shot===2,local=frame-shot*80
    stages.forEach((s,i)=>{s.root.visible=i===shot})
    const base=Math.floor(frame)
    let cam=tracks.camera[base]
    if(close){
      const t=local/79
      cam=[.728,.477,319.37,334.7+1.1*Math.sin(t*5),536.05+2*Math.sin(t*4.7)]
    }else if(frame>base&&local<79){
      const next=tracks.camera[base+1]
      cam=cam.map((v,i)=>{
        const diff=next[i]-v
        return v+(frame-base)*(i<2?Math.atan2(Math.sin(diff),Math.cos(diff)):diff)
      })
    }
    const [az,el,scale,u,v]=cam
    const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el)
    const right=A.vec(ca,0,sa),up=A.vec(se*sa,ce,-se*ca),look=A.vec(-sa*ce,se,ca*ce)
    orbitTarget.copy(right).multiplyScalar((456-u)/scale).addScaledVector(up,(v-304)/scale)
    orbitTarget.addScaledVector(look,close?1.06:.53)
    camera.position.copy(orbitTarget).addScaledVector(look,16)
    camera.up.set(0,1,0);camera.lookAt(orbitTarget)
    camera.left=-456/scale;camera.right=456/scale;camera.top=304/scale;camera.bottom=-304/scale
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    scene.background=new T.Color(pass==='effects'?0x0a1223:pass==='ids'?0x111117:pass==='mesh'?0x101923:night?0x172957:close?0x14274a:0xf8e7d3)
    const a=light-2.24
    key.position.set(Math.sin(a)*6.20,7.60,Math.cos(a)*6.20)
    key.color.set(night?0xffd8bd:close?0xffe4ba:0xffefdc)
    key.intensity=night?2.07:close?3.11:2.70
    hemi.intensity=night?1.04:close?.97:1.23
    hemi.color.set(night?0xd2d9ff:close?0xffefe1:0xfff8e9)
    hemi.groundColor.set(night?0x6c709a:close?0x8c97b2:0xc8c3be)
    fill.color.set(night?0x83b1ff:close?0xa9cbff:0xffefdf)
    fill.intensity=night?.55:close?.58:.64
    lamps.forEach((l,i)=>l.intensity=(night?.63:close?.52:.17)*(i===2?(shot?2.05:1.35):1))
    shadowFloor.material.color.set(night?0x080d29:0x966963)
    shadowFloor.visible=pass==='final'&&!close
    const effects=pass==='effects'
    if(stage.pass!==pass){
      for(const [o,m] of stage.parts){
        const kind=o.userData.kind
        const mask=effects&&!effectKinds.has(kind)
        o.visible=!o.userData.contact||pass==='final'
        o.renderOrder=mask?-1:0
        o.material=mask?depth:pass==='ids'?(ids.get(kind)||clay):pass==='mesh'?wire:pass==='clay'?clay:m
      }
      stage.pass=pass
    }
    const t=local/16
    for(const [o] of stage.effects)o.visible=intensity>0
    if(stage.frame!==frame||stage.intensity!==intensity){
      stage.weather(t,intensity);stage.foam?.(frame,intensity)
      stage.frame=frame;stage.intensity=intensity
    }
    // Pass changes reset object visibility including eyes and lids.
    poseCats(stage.cats,shot,frame,az)
    stage.water.m.uniforms.intensity.value=intensity
    stage.water.m.uniforms.isolated.value=effects
    stage.water.m.uniforms.clock.value=t
    stage.water.m.uniforms.turn.value=light
  }
  function render(){
    const stage=stages[current],{water}=stage
    if(currentPass==='final'||currentPass==='effects'){
      // Render the same geometry from the physical mirror camera. Distortion
      // is applied in the water surface's world normal field after projection.
      mirrored.copy(camera)
      camera.getWorldDirection(direction)
      mirroredTarget.copy(camera.position).add(direction)
      mirroredTarget.y=.002-mirroredTarget.y
      mirrored.position.y=.002-camera.position.y
      mirrored.up.copy(A.vec(0,1,0).applyQuaternion(camera.quaternion));mirrored.up.y*=-1
      mirrored.lookAt(mirroredTarget);mirrored.updateMatrixWorld()
      const u=water.m.uniforms, previous=renderer.getRenderTarget(),floor=shadowFloor.visible
      // Reflections need the original finishes even when the direct view is a depth mask.
      const masks=currentPass==='effects'?stage.masks:[]
      for(const [o,m] of masks)o.material=m
      const hidden=stage.hidden.filter(([o])=>o.visible)
      for(const [o] of hidden)o.visible=false
      shadowFloor.visible=false
      const background=scene.background
      scene.background=new T.Color(current===0?0x419fae:0x102a4b)
      renderer.setRenderTarget(mirrorTarget);renderer.render(scene,mirrored);renderer.setRenderTarget(previous)
      scene.background=background
      for(const [o] of masks)o.material=depth
      shadowFloor.visible=floor;for(const [o] of hidden)o.visible=true
      u.mirror.value.multiplyMatrices(mirrored.projectionMatrix,mirrored.matrixWorldInverse)
      u.reflection.value=mirrorTarget.texture;u.mirrored.value=1
    }
    if(currentPass==='final')finishPass.render(scene,camera,608/(camera.top-camera.bottom),current,stages[current].drops)
    else renderer.render(scene,camera)
  }
  function dispose(){
    for(const resource of [...A.resources,clay,wire,depth,...ids.values(),shadowFloor.material,shadowFloor.geometry,mirrorTarget])resource.dispose()
    for(const s of stages)s.root.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
    finishPass.dispose()
    key.shadow.map?.dispose()
    Object.assign(renderer.shadowMap,oldShadow)
    scene.clear()
  }
  update({frame:0})
  return {scene,camera,orbitTarget,update,render,dispose,handlesIntensity:true}
}
