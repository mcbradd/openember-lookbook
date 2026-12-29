import {animals} from './ink/animals.js'
import {finish,lakeDepth,pitch} from './ink/carving.js'
import {landscape} from './ink/landscape.js'
import {crests,lake,margin,mist} from './ink/water.js'

export async function createFilm({THREE:T,renderer,assetURL,signal}) {
  const response=await fetch(assetURL('data/still-water/measurements.json'),{signal})
  if(!response.ok) throw Error('Still Water motion data unavailable')
  const measured=await response.json()
  measured.eye=Object.entries(measured.tracks).filter(([n])=>Number(n)<80).map(([n,v])=>[Number(n),...v])
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-480,480,272,-272,.1,11000)
  scene.background=new T.Color(0xf3eddf)
  const basis=new T.Group()
  basis.rotation.x=-pitch;scene.add(basis)
  const surface=finish(T), land=landscape(T,measured.branches,measured.sedges,measured.roof,surface), fog=mist(T)
  const cast=new T.Mesh(new T.BufferGeometry(),surface), water=lake(T), border=margin(T)
  const waveSets=measured.waves.map((groups,i)=>crests(T,groups,i))
  for(const waves of waveSets)basis.add(waves.mesh)
  basis.add(land,fog,cast);scene.add(water)
  const orbitTarget=new T.Vector3()
  let prior=-1, mode='final'
  function update({frame:index,presentationFrame:frame=index,shot,light,pass,intensity=1}) {
    const time=frame/16
    const zoom=[.96235,1.002,1][shot],tx=[15.16,-1.07,0][shot],ty=[11.07,-.43,0][shot]
    const ox=(480-tx)/zoom-480, oy=272-(272-ty)/zoom
    const forward=new T.Vector3(0,Math.sin(pitch),Math.cos(pitch))
    camera.position.set(ox,oy*Math.cos(pitch),-oy*Math.sin(pitch)).addScaledVector(forward,4200)
    camera.up.set(0,Math.cos(pitch),-Math.sin(pitch)); camera.lookAt(camera.position.clone().sub(forward));camera.zoom=zoom
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    orbitTarget.set(shot===2?147:0,shot===2?50:20,shot===2?350:lakeDepth(469))
    orbitTarget.applyAxisAngle(new T.Vector3(1,0,0),-pitch)
    if(prior!==frame) {
      cast.geometry.dispose();cast.geometry=animals(T,measured,frame,shot);prior=frame
    }
    cast.scale.setScalar(1/zoom);cast.position.set(ox,oy,-oy/Math.tan(pitch))
    const code=['final','clay','mesh','ids','effects'].indexOf(pass)
    scene.background.set(code===4?0x1a1a1a:0xf3eddf)
    fog.visible=intensity>0
    for(const [i,waves] of waveSets.entries()){
      waves.mesh.visible=i===shot && intensity>0
      if(waves.mesh.visible)waves.update(frame,light,code,intensity)
    }
    for (const m of [surface,fog.material,water.material]) {
      m.uniforms.pass.value=code;m.uniforms.light.value=light
      if(m.uniforms.clock)m.uniforms.clock.value=time
    }
    fog.material.uniforms.intensity.value=intensity
    water.material.uniforms.intensity.value=intensity
    surface.wireframe=pass==='mesh';fog.material.wireframe=pass==='mesh'
    water.material.uniforms.phase.value=time;water.material.uniforms.shot.value=shot
    border.material.uniforms.shot.value=shot
    mode=pass
  }
  // Orbit around the bird while keeping the eye on the air side of the lake.
  // Preserve azimuth, distance and the directed screen offset at the limit.
  const offset=new T.Vector3(),safe=new T.Vector3(),lift=new T.Quaternion()
  function render() {
    offset.copy(camera.position).sub(orbitTarget)
    const distance=offset.length(),minRise=distance*Math.sin(.105)
    if(offset.y<minRise) {
      safe.copy(offset);safe.y=0
      safe.setLength(Math.sqrt(distance*distance-minRise*minRise));safe.y=minRise
      lift.setFromUnitVectors(offset.normalize(),safe.clone().normalize())
      camera.position.copy(orbitTarget).add(safe);camera.quaternion.premultiply(lift)
      camera.updateMatrixWorld()
    }
    renderer.render(scene,camera)
    if(mode==='final') {
      const old=renderer.autoClear
      renderer.autoClear=false;renderer.render(border.scene,border.camera);renderer.autoClear=old
    }
  }
  function dispose() {
    for(const mesh of [cast,land,fog,border.scene.children[0],water])mesh.geometry.dispose()
    for(const w of waveSets)w.dispose()
    surface.dispose();fog.material.dispose();border.material.dispose();water.dispose()
  }
  return {scene,camera,orbitTarget,update,render,dispose,handlesIntensity:true}
}
