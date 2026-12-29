import {finishes} from './workshop.js'
import {coat} from './finish.js'
import {vehicle} from './vehicle.js'
import {terrain,sky} from './desert.js'
import {dust} from './dust.js'

function sample(rows,frame,extend=false){
 let hi=rows.findIndex(a=>a[0]>=frame)
 if(hi<0)hi=rows.length-1
 if(hi===0&&!extend)return rows[0].slice(1)
 hi=Math.max(hi,1)
 const a=rows[hi-1],b=rows[hi],fraction=(frame-a[0])/(b[0]-a[0])
 const t=extend?fraction:Math.max(0,Math.min(1,fraction))
 return a.slice(1).map((v,i)=>v+(b[i+1]-v)*t)
}

function mineralScatter(T,scene,m,far,clasts,u){
 const measured=clasts.filter(q=>q[0]===far),count=measured.length+180,geom=new T.IcosahedronGeometry(1,1)
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.97})
 mat.name='salt crystal'
 const batch=new T.InstancedMesh(geom,mat,count)
 const f=n=>{const v=Math.sin(n*28.014)*12741.716;return v-Math.floor(v)}
 const tmp=new T.Object3D(),color=new T.Color()
 for(let i=0;i<count;i++){
   const q=measured[i],x=q?q[1]:(f(i+4)-.5)*(far?38:25),z=q?q[2]:(f(i+104)-.5)*(far?90:31)
   const size=q?q[3]:.002+Math.pow(f(i+143),16)*.033
   tmp.position.set(x,-size*.09,z);tmp.scale.set(size,q?Math.min(q[4]*1.15,size):size*.65,size*(.82+.27*f(i+77)))
   tmp.rotation.set(.22*f(i+87),f(i+13)*6,.22*f(i+32));tmp.updateMatrix();batch.setMatrixAt(i,tmp.matrix)
   if(q)color.setRGB(q[5],q[6],q[7],T.SRGBColorSpace);else color.setScalar(.22+.7*f(i+280));batch.setColorAt(i,color)
 }
 batch.name='crystals';scene.add(batch)
 return batch
}

function envMap(T,far){
 const w=180,h=90,bytes=new Uint8Array(w*h*4)
 const colors=far?[[.18,.25,.34],[.66,.47,.36],[.56,.52,.47]]:[[.37,.55,.65],[.85,.82,.77],[.61,.55,.47]]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=y/(h-1),k=a<.50?0:1,t=a<.5?a*2:(a-.5)*2
   const j=(y*w+x)*4
   for(let c=0;c<3;c++)bytes[j+c]=255*(colors[k][c]*(1-t)+colors[k+1][c]*t)
   bytes[j+3]=255
 }
 const tex=new T.DataTexture(bytes,w,h);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace
 tex.needsUpdate=true;return tex
}

export async function createRally({THREE:T,renderer,assetURL},far){
 const folder='data/salt-circuit/rally/'
 const [data,storm,visibility,clasts,crustImage,pigmentImage,emission,strata]=await Promise.all(['camera.json','storm.bin',(far?'pursuit':'rover')+'-visibility.bin','clasts.json','crust.png',(far?'pursuit':'rover')+'-finish.png','emission.json','strata.bin'].map(async name=>{
   const r=await fetch(assetURL(folder+name));if(!r.ok)throw Error('Rally '+name+' '+r.status)
   return name.endsWith('json')?r.json():name.endsWith('.png')?createImageBitmap(await r.blob(),{colorSpaceConversion:'none'}):r.arrayBuffer()
 }))
 const tex=new T.DataTexture(new Uint8Array(storm),512,145,T.RGFormat,T.UnsignedByteType)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;tex.unpackAlignment=1
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.085,3500)
 const orbitTarget=new T.Vector3(),up=new T.Vector3(0,1,0)
 const target=new T.WebGLRenderTarget(768,768,{depthTexture:new T.DepthTexture(768,768)})
 const ortho=new T.OrthographicCamera(-4.7,4.7,4.7,-4.7,.1,26)
 ortho.layers.set(1)
 const depth=new T.MeshBasicMaterial({color:0,side:T.DoubleSide})
 const uniforms={inverseLens:{value:camera.projectionMatrixInverse},directed:{value:new T.Vector3()},intensity:{value:1},cloudDepth:{value:tex},lightAngle:{value:0},phase:{value:0},chase:{value:far?1:0},mode:{value:0},
  shadowMatrix:{value:new T.Matrix4()},tireShadow:{value:target.depthTexture}}
 const vol=new T.Data3DTexture(new Uint8Array(visibility),79,60,137)
 vol.format=T.RGFormat;vol.type=T.UnsignedByteType;vol.minFilter=vol.magFilter=T.LinearFilter;vol.unpackAlignment=1;vol.needsUpdate=true
 uniforms.visibilityField={value:vol};uniforms.toRig={value:new T.Matrix4()}
 const crust=new T.Texture(crustImage);crust.wrapS=crust.wrapT=T.RepeatWrapping
 crust.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());crust.needsUpdate=true
 uniforms.crust={value:crust}
 const pigment=new T.Texture(pigmentImage);pigment.flipY=false
 pigment.minFilter=pigment.magFilter=T.LinearFilter;pigment.generateMipmaps=false;pigment.needsUpdate=true
 uniforms.coatCorrection={value:pigment}
 const m=finishes(T);coat(T,m,uniforms,far)
 const rig=vehicle(T,m,data.base,far);scene.add(rig.root)
 if(far){
   rig.body.scale.y=.90
   for(const {tire,steer,xSide} of rig.wheels){
     tire.scale.set(1,.71,.71);steer.position.y=.437;steer.position.x=xSide*1.15
   }
 }
 const items=[]
 rig.root.traverse(o=>{if(o.isMesh){o.layers.enable(1);items.push([o,o.material])}})
 const min=mineralScatter(T,scene,m,far,clasts,uniforms);items.push([min,min.material])
 const diagnostic=new Map()
 const clay=new T.MeshStandardMaterial({color:0xb5b0a7,roughness:.83,side:T.DoubleSide})
 const wire=new T.MeshBasicMaterial({color:0x95c9ba,wireframe:true})
 const effects=new T.MeshBasicMaterial({color:0x030303,side:T.DoubleSide})
 function id(mat){
  if(!diagnostic.has(mat)){
   const index=Object.values(m).indexOf(mat)+1
   const color=new T.Color().setHSL((index*.141+.07)%1,.65,.48)
   diagnostic.set(mat,new T.MeshBasicMaterial({color,side:T.DoubleSide}))
  }
  return diagnostic.get(mat)
 }
 const light=new T.DirectionalLight(0xfff4e5,far?2.0:2.75)
 const fill=new T.HemisphereLight(far?0xd1d5ea:0xdcf2ff,far?0xa8978d:0xd9b7a4,far?1.60:1.41)
 scene.add(light,light.target,fill)
 scene.environment=envMap(T,far);scene.environmentIntensity=far?.51:.72
 terrain(T,scene,far,data,uniforms,new Uint8Array(strata));sky(T,scene,uniforms)
 function track(t){
  if(far)return {x:0,z:-t*emission.speed,yaw:.014*Math.sin(t*.85)}
  const v=sample(data.road,253+t*24,true)
  return {x:v[0],z:v[1],yaw:v[2]}
 }
 const powder=dust(T,scene,far,uniforms,track,far?1.15:rig.W,rig.L,emission)
 const depthPass=new T.WebGLRenderTarget(768,432,{depthTexture:new T.DepthTexture(768,432)})
 const viewport=new T.Vector2()
 scene.traverse(o=>{if(o.isMesh&&(o.layers.test(ortho.layers)||o.name==='Cut salt crust'||o.name==='Evaporite floor'||o.name==='crystals'))o.layers.enable(2)})
 const depthView=new T.Matrix4(),depthLens=new T.Matrix4()
 let passName,shadowDirty=true,lastFrame,lastLight,powderFrame,depthFrame
 function update({frame,localFrame,light:angle=0,pass='final',intensity,continuous}){
   const cut=far?339:253,n=localFrame??(frame-cut)
   // The source print duplicates every third take. In continuous mode the
   // stage and wheel integrators follow their own uninterrupted 24 Hz time.
   const i=!continuous&&n%3===1?n-1:n,t=i/24,edit=cut+i,pos=track(t)
   const moving=edit!==lastFrame
   rig.root.position.set(pos.x,0,pos.z);rig.root.rotation.y=pos.yaw;rig.root.updateMatrixWorld(true);uniforms.toRig.value.copy(rig.root.matrixWorld).invert()
   const bounce=.007*Math.sin(t*12.8+.5)+.005*Math.sin(t*20.4)
   rig.update(t,pos.z,far?.018*Math.sin(t*2):.035*Math.sin(t*1.6),bounce)
   orbitTarget.set(pos.x,far?.92:1.1,pos.z)
   if(far){
     const [x,top,w]=sample(data.pursuit,edit)
     const f=1000,dist=f*2.73/w+rig.L
     const H=1.96+(top-362)*dist/f
     const cx=-(x-601)*dist/f
     camera.position.set(cx,H,pos.z+dist)
     camera.lookAt(cx+.039,H+.002,pos.z+dist-1)
     camera.fov=T.MathUtils.radToDeg(2*Math.atan(360/f))
   }else{
     const [a,D,side,H,tilt,f]=sample(data.poses,edit)
     const s=Math.sin(a),c=Math.cos(a),v=new T.Vector3(-s*D+c*side,H,c*D+s*side)
     camera.position.copy(v.applyAxisAngle(up,pos.yaw)).add(rig.root.position)
     const dir=new T.Vector3(s*Math.cos(tilt),-Math.sin(tilt),-c*Math.cos(tilt)).applyAxisAngle(up,pos.yaw)
     camera.lookAt(dir.add(camera.position));camera.fov=T.MathUtils.radToDeg(2*Math.atan(360/f))
   }
   uniforms.directed.value.copy(camera.position)
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
   const dir=far?new T.Vector3(2.1,4.35,-4.9):new T.Vector3(-4.2,7.0,-2.6)
   dir.applyAxisAngle(up,angle)
   light.position.copy(orbitTarget).add(dir);light.target.position.copy(orbitTarget)
   ortho.position.copy(orbitTarget).add(dir.normalize().multiplyScalar(12))
   ortho.lookAt(orbitTarget);ortho.updateMatrixWorld(true)
   uniforms.shadowMatrix.value.multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse)
   uniforms.phase.value=t;uniforms.lightAngle.value=angle
   uniforms.intensity.value=intensity
   if(intensity>0&&edit!==powderFrame){powder.update(t);powderFrame=edit}
   if(pass!==passName){
     uniforms.mode.value=['final','clay','mesh','ids','effects'].indexOf(pass)
     for(const [o,mat] of items)o.material=({final:mat,clay,mesh:wire,ids:id(mat),effects})[pass]||mat
     passName=pass
   }
   shadowDirty=shadowDirty||moving||angle!==lastLight
   lastLight=angle;lastFrame=edit
 }
 function render(){
   if(shadowDirty){
     const old=renderer.getRenderTarget(),auto=renderer.autoClear,oldOverride=scene.overrideMaterial
     scene.overrideMaterial=depth;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.clear()
     renderer.render(scene,ortho);renderer.setRenderTarget(old);scene.overrideMaterial=oldOverride;renderer.autoClear=auto;shadowDirty=false
   }
   powder.visibility()
   // Layer 2 is the solid rig, mineral and terrain only. Its override
   // material is invariant across passes and light or intensity changes.
   if(uniforms.intensity.value>0){
     uniforms.viewDepth.value=depthPass.depthTexture;camera.getWorldDirection(uniforms.cameraDir.value)
     renderer.getDrawingBufferSize(viewport);uniforms.viewSize.value.copy(viewport)
     if(depthFrame!==lastFrame||!depthLens.equals(camera.projectionMatrix)||!depthView.equals(camera.matrixWorldInverse)){
       const previous=renderer.getRenderTarget(),saved=scene.overrideMaterial,mask=camera.layers.mask
       camera.layers.set(2);scene.overrideMaterial=depth
       try{
         renderer.setRenderTarget(depthPass);renderer.clear();renderer.render(scene,camera)
         depthFrame=lastFrame;depthLens.copy(camera.projectionMatrix);depthView.copy(camera.matrixWorldInverse)
       }finally{renderer.setRenderTarget(previous);camera.layers.mask=mask;scene.overrideMaterial=saved}
     }
   }
   renderer.render(scene,camera)
 }
 function dispose(){
  const geometry=new Set(),materials=new Set([...Object.values(m),clay,wire,effects,...diagnostic.values(),depth])
  scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)materials.add(o.material)})
  for(const g of geometry)g.dispose();for(const a of materials)a.dispose()
  scene.environment.dispose();target.dispose();depthPass.dispose();powder.dispose();tex.dispose();vol.dispose();crust.dispose();crustImage.close();pigment.dispose();pigmentImage.close()
 }
 return {scene,camera,orbitTarget,eyeFloor:far?.74:.50,update,render,dispose}
}
