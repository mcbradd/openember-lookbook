/** Seeded, seekable world-space droplets and motes for the miniature woodland. */
export function woodlandWeather(T, scene) {
  const resources = []
  function take(item) { resources.push(item); return item }
  let seed = 6132
  const random = () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  const rainGeometry = take(new T.SphereGeometry(1,5,4))
  const rainPaint = take(new T.MeshPhysicalMaterial({
    color:0x7098ce, roughness:.18, metalness:.1, transparent:true, opacity:.36,
    depthWrite:false, specularIntensity:.72
  }))
  const pollenPaint = take(new T.MeshStandardMaterial({
    color:0xeecc71, emissive:0x8c6a2e, emissiveIntensity:.24, transparent:true,
    opacity:.56, depthWrite:false, roughness:.72
  }))
  const mist = new T.InstancedMesh(rainGeometry,rainPaint,228)
  const grains = new T.InstancedMesh(rainGeometry,pollenPaint,64)
  mist.name='Falling rain and fern drips'
  grains.name='Sunlit pollen'
  scene.add(mist,grains)
  mist.frustumCulled=grains.frustumCulled=false
  const pose = new T.Object3D()
  const drops = Array.from({length:228},(_,i)=>({
    x:(random()-.5)*8.6, z:-3.0-random()*8.8, y:1.55+random()*.75,
    speed:2.7+random()*1.7, phase:random()*4.2, size:.0016+random()*.0025,
    drip:i%14===0
  }))
  const pollen = Array.from({length:64},()=>({
    x:(random()-.5)*8.4,y:(random()-.5)*4.0,z:-4.3-random()*6.1,
    phase:random()*Math.PI*2, size:.003+random()*.009
  }))
  let rainTime,rainCount,pollenTime,pollenCount
  return {
    update({shot,frame=0,localTime=(frame-shot*80)/16,pass='final',intensity=1}, strength=intensity) {
      const amount=Math.min(2,Math.max(0,strength))
      mist.count=Math.round(114*amount)
      grains.count=Math.round(32*amount)
      mist.visible=grains.visible=false
      if(amount===0) return
      const isolated=pass==='effects'
      rainPaint.emissive.setHex(isolated ? 0x96cfff : 0)
      rainPaint.opacity=(isolated ? .86 : .49)*Math.min(1,amount)
      pollenPaint.emissiveIntensity=isolated ? 1 : .24
      pollenPaint.opacity=(isolated ? .86 : .56)*Math.min(1,amount)
      mist.visible=shot===1 && (pass==='final'||pass==='effects')
      grains.visible=shot!==1 && (pass==='final'||pass==='effects')
      if(mist.visible&&(rainTime!==localTime||rainCount!==mist.count)) {
        rainTime=localTime;rainCount=mist.count
        drops.slice(0,mist.count).forEach((d,i)=>{
          const start=d.drip ? .89 : d.y
          const travel=start+1.20
          const age=(localTime+d.phase)%(travel/d.speed)
          const fall=d.speed*age
          pose.position.set(d.x-.048*fall,start-fall,d.z)
          pose.rotation.set(0,0,-.048)
          const length=d.drip ? .025 : .14
          pose.scale.set(d.size,length,d.size)
          pose.updateMatrix();mist.setMatrixAt(i,pose.matrix)
        })
        mist.instanceMatrix.needsUpdate=true
      }
      if(grains.visible&&(pollenTime!==localTime||pollenCount!==grains.count)) {
        pollenTime=localTime;pollenCount=grains.count
        pollen.slice(0,grains.count).forEach((p,i)=>{
          const t=localTime*.52+p.phase
          pose.position.set(p.x+.13*Math.sin(t),p.y+.09*Math.sin(t*1.2),p.z+.09*Math.cos(t*.8))
          pose.scale.setScalar(p.size);pose.rotation.set(0,0,0)
          pose.updateMatrix();grains.setMatrixAt(i,pose.matrix)
        })
        grains.instanceMatrix.needsUpdate=true
      }
    },
    dispose(){scene.remove(mist,grains);mist.dispose();grains.dispose();resources.forEach(r=>r.dispose())}
  }
}
