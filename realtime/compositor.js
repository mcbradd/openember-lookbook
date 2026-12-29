import * as THREE from 'three'

// Compose after each scene's own optics, reflection and display conversion.
// A scissor on the scene itself can crop off-screen reflection or blur passes.
export function compositor(renderer, slug, {width, height, frames, fps}) {
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  const geometry = new THREE.PlaneGeometry(2, 2)
  const fade = new THREE.MeshBasicMaterial({
    color: 0, transparent: true, depthTest: false, depthWrite: false, toneMapped: false
  })
  const clay = new THREE.FramebufferTexture(width, height)
  // The opaque WebGL drawing buffer has no alpha channel to copy.
  clay.format = THREE.RGBFormat
  clay.internalFormat = 'RGB8'
  const wipe = new THREE.ShaderMaterial({
    uniforms: {clay: {value: clay}, boundary: {value: 0}},
    depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D clay;
      uniform float boundary;
      void main() {
        if (gl_FragCoord.x >= boundary) discard;
        gl_FragColor = texelFetch(clay, ivec2(gl_FragCoord.xy), 0);
      }`
  })
  const plane = new THREE.Mesh(geometry, fade)
  plane.frustumCulled = false
  scene.add(plane)

  function overlay(material) {
    plane.material = material
    const clear = renderer.autoClear
    renderer.autoClear = false
    try { renderer.render(scene, camera) }
    finally { renderer.autoClear = clear }
  }

  // The edit fades in display space, including on diagnostic captures.
  function finish(frame) {
    const level = slug === 'salt-circuit'
      ? Math.min(1, frame / (fps * .22), 18.55 - frame / fps)
      : Math.min(1, frame / 5, (frames - frame) / 14)
    if (level >= 1) return
    fade.opacity = 1 - Math.max(0, level)
    overlay(fade)
  }

  return {
    draw(state, render) {
      if (state.pass !== 'split') {
        render(state.pass)
        finish(state.presentationFrame ?? state.frame)
        return
      }
      render('clay')
      finish(state.presentationFrame ?? state.frame)
      renderer.copyFramebufferToTexture(clay)
      render('final')
      finish(state.presentationFrame ?? state.frame)
      wipe.uniforms.boundary.value = state.split * width
      overlay(wipe)
    },
    dispose() {
      clay.dispose()
      wipe.dispose()
      fade.dispose()
      geometry.dispose()
    }
  }
}
