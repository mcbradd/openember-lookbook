/** Closed globe, pupil and folded upper lid share one animated socket. */
export function makeEyes(T, root, eyes, cast) {
  if (!eyes?.length) return () => {}
  const scratch = new T.Vector3(), up = new T.Vector3(0,0,1)
  const sockets = eyes.map(eye => {
    const near = eye.name === 'near-eye'
    const anchor = cast.pin('courier-model', near ? [.327,.362,-4.02] : [.751,.40,-4.295])
    const color = new T.Color().setRGB(...eye.white.map(v=>v/255),T.SRGBColorSpace)
    const globe = cast.ball(root,eye.name+' globe',color)
    const pupil = cast.ball(root,eye.name+' pupil',0x080708)
    globe.scale.fromArray(eye.radius)
    const lid = cast.find(eye.name+'-lid')
    lid.visible = false
    // The last latitude folds inside the globe instead of ending at an open edge.
    const shape = new T.SphereGeometry(1,36,20)
    const hood = cast.part(root,eye.name+' hood',shape,near ? 0x254b2b : 0x1f442d)
    hood.scale.copy(globe.scale).multiplyScalar(1.13)
    return { eye, globe, pupil, hood, anchor, lid, near, normal:new T.Vector3() }
  })
  return frame => {
    for (const {eye,globe,pupil,hood,anchor,lid,near,normal} of sockets) {
      const keys=eye.keys
      let j=keys.findIndex(k=>k[0]>frame)
      if(j<0)j=keys.length
      const l=keys[Math.max(0,j-1)],r=keys[Math.min(j,keys.length-1)]
      const t=l===r?0:(frame-l[0])/(r[0]-l[0])
      globe.position.copy(anchor())
      globe.position.z -= near ? .041 : .013
      normal.fromArray(l,4).lerp(scratch.fromArray(r,4),t).normalize()
      pupil.position.copy(globe.position).add(scratch.copy(normal).multiply(globe.scale).multiplyScalar(.968))
      pupil.quaternion.setFromUnitVectors(up,normal)
      pupil.scale.set(eye.pupil,eye.pupil,eye.pupil*.30)
      hood.position.copy(globe.position)
      const reach=.64+lid.morphTargetInfluences[0]*1.7
      const {position,uv}=hood.geometry.attributes
      for (let i=0;i<position.count;i++) {
        const u=uv.getX(i)*Math.PI*2,v=(1-uv.getY(i))*20
        const phi=Math.min(v/18,1)*reach
        const r=v>19.5 ? 0 : v>18.5 ? .84 : 1
        position.setXYZ(i,-Math.cos(u)*Math.sin(phi)*r,Math.cos(phi)*r,Math.sin(u)*Math.sin(phi)*r)
      }
      position.needsUpdate=true
      hood.geometry.computeVertexNormals()
    }
  }
}
