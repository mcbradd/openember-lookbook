// The direct-light control rotates all three emitters. Keep the exact neutral
// visibility bake, but trace a fresh depth field for each moved light.
export const centers = [[-1.6,2.8,1.2],[1.1,1.65,-.8],[.6,.4,1.6]]

export function shiftedShadows(THREE,renderer,geometry) {
  const scene = new THREE.Scene()
  const material = new THREE.MeshBasicMaterial({side:THREE.DoubleSide})
  scene.add(new THREE.Mesh(geometry,material))
  const cameras = centers.map(() => new THREE.PerspectiveCamera(70,1,.1,10))
  const targets = centers.map(() => new THREE.WebGLRenderTarget(512,512,{
    depthTexture:new THREE.DepthTexture(512,512)
  }))
  const transforms = centers.map(() => new THREE.Matrix4())
  const up = new THREE.Vector3(0,1,0)
  let lastLight
  return {
    uniforms:{
      depth0:{value:targets[0].depthTexture},
      depth1:{value:targets[1].depthTexture},
      depth2:{value:targets[2].depthTexture},
      lightMatrix:{value:transforms}
    },
    update(light) {
      if (!light || light===lastLight) return
      const previous = renderer.getRenderTarget()
      for (const [i,camera] of cameras.entries()) {
        camera.position.fromArray(centers[i]).applyAxisAngle(up,light)
        camera.lookAt(0,0,0)
        camera.updateMatrixWorld()
        transforms[i].multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
        renderer.setRenderTarget(targets[i])
        renderer.render(scene,camera)
      }
      renderer.setRenderTarget(previous)
      lastLight = light
    },
    dispose() {
      material.dispose()
      for (const target of targets) target.dispose()
    }
  }
}
