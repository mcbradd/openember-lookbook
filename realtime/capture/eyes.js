/** Socket locations in the rest mesh. The pupils share the lid's frame of
 * reference, so the shape is readable from both sides of the muzzle. */
const sockets = {
  20: [[.34,.565,-3.956], [.733,.511,-4.124]],
  90: [[.33,.378,-4.02], [.752,.402,-4.31]],
  180:[[-.47,.514,-3.875], [-.173,.551,-4.116]]
}

export function makeEyes(T,root,spec,cast) {
  const night=spec.key===90,delivery=spec.key===180
  const scratch=new T.Vector3(), up=new T.Vector3(0,0,1)
  const pair=sockets[spec.key].map((point,i)=>{
    const near=i===0, name=near?'near-eye':'far-eye'
    const track=spec.eyes?.[i],anchor=cast.pin('courier-model',point)
    const color=night ? new T.Color().setRGB(...track.white.map(v=>v/255),T.SRGBColorSpace) : 0xffefd9
    const globe=cast.ball(root,name+' globe',color)
    const pupil=cast.ball(root,name+' pupil',night ? 0x070c11 : 0x231308)
    const green=night ? 0x285538 : 0xa4b44d
    const socket=cast.ball(root,name+' socket',green)
    const r=near ? .099 : .092
    globe.scale.set(r,r*.995,r*.965)
    socket.scale.set(r*1.28,r*1.31,r*1.22)
    const lid=night ? cast.find(name+'-lid') : null
    if(lid)lid.visible=false
    const hood=cast.part(root,name+' hood',new T.SphereGeometry(1,36,20),green)
    hood.scale.copy(globe.scale).multiplyScalar(1.12)
    return {track,globe,pupil,hood,anchor,lid,near,socket,normal:new T.Vector3()}
  })
  return frame=>{
    for(const {track,globe,pupil,hood,anchor,lid,near,normal,socket} of pair) {
      globe.position.copy(anchor())
      globe.position.x+=near ? -.006 : night ? .066 : .028
      globe.position.y+=near ? 0 : night ? .036 : .009
      globe.position.z+=near ? -.032 : night ? -.035 : -.069
      socket.position.copy(globe.position)
      socket.position.z-=.073
      socket.position.x-=near ? .033 : .047
      socket.position.y+=.009
      if(track){
        const keys=track.keys
        let j=keys.findIndex(k=>k[0]>frame)
        if(j<0)j=keys.length
        const l=keys[Math.max(0,j-1)],r=keys[Math.min(j,keys.length-1)]
        const t=l===r?0:(frame-l[0])/(r[0]-l[0])
        normal.fromArray(l,4).lerp(scratch.fromArray(r,4),t).normalize()
      }else{
        const look=delivery ? T.MathUtils.smoothstep(frame,178,210)*(1-T.MathUtils.smoothstep(frame,222,237)) : 0
        normal.set(near ? .62 : .69, delivery ? -.21-.35*look : .03, .79-.18*look).normalize()
      }
      pupil.position.copy(globe.position).add(scratch.copy(normal).multiply(globe.scale).multiplyScalar(.955))
      pupil.quaternion.setFromUnitVectors(up,normal)
      const radius=night ? .037 : .043
      pupil.scale.set(radius,radius*1.1,radius*.32)
      hood.position.copy(globe.position)
      const reach=(lid?.morphTargetInfluences[0]||0)*2.46
      hood.visible=reach>.12
      if(!hood.visible)continue
      const {position,uv}=hood.geometry.attributes
      for(let i=0;i<position.count;i++){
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
