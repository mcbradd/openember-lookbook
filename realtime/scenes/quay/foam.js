/** Keyed, world-space whitewater ridges. Each measured wake has a rounded cross section. */
export function buildFoam(A, parent, keys, night) {
  const {T}=A, N=43,S=8
  const cap=44
  const positions=new Float32Array(cap*S*N*3),normals=new Float32Array(positions.length)
  const indices=[]
  for(let i=0;i<cap;i++)for(let j=0;j<N-1;j++)for(let k=0;k<S;k++){
    const a=(i*N+j)*S+k,b=(i*N+j)*S+(k+1)%S
    indices.push(a,a+S,b+S,a,b+S,b)
  }
  const geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage)
  const norm=new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos);geo.setAttribute('normal',norm);geo.setIndex(indices)
  const mat=new T.MeshStandardMaterial({color:night?0xb3d3ea:0xecfcf8,emissive:night?0x8aaec1:0xa4bfbc,
    emissiveIntensity:night?.26:.34,roughness:.63,side:T.DoubleSide})
  A.resources.add(mat)
  const obj=A.mesh(parent,geo,mat,'foam')
  obj.userData.animated=true;obj.frustumCulled=false;obj.castShadow=false
  return (frame,intensity)=>{
    let b=keys.findIndex(([f])=>f>=frame)
    if(b<0)b=keys.length-1
    const a=Math.max(0,b-1)
    const [fa,curvesA]=keys[a],[fb,curvesB]=keys[b]
    const weight=fb===fa?0:Math.max(0,Math.min(1,(frame-fa)/(fb-fa)))
    let count=0
    for(const id of new Set([...Object.keys(curvesA),...Object.keys(curvesB)])){
      const pa=curvesA[id]||curvesB[id],pb=curvesB[id]||curvesA[id]
      const strength=curvesA[id]?(curvesB[id]?1:1-weight):weight
      if(strength<.015 || count===cap)continue
      const sample=(j,axis)=>pa[j][axis]*(1-weight)+pb[j][axis]*weight
      const at=(i,axis)=>{
        const q=i*17/(N-1),j=Math.min(16,Math.floor(q)),t=q-j,t2=t*t
        const v0=sample(Math.max(0,j-1),axis),v1=sample(j,axis),v2=sample(j+1,axis),v3=sample(Math.min(17,j+2),axis)
        return .5*((2*v1)+(-v0+v2)*t+(2*v0-5*v1+4*v2-v3)*t2+(-v0+3*v1-3*v2+v3)*t2*t)
      }
      for(let j=0;j<N;j++){
        const x=at(j,0),z=at(j,1),width=at(j,2)*strength*intensity
        const j0=Math.max(0,j-1),j1=Math.min(N-1,j+1)
        const dx=at(j1,0)-at(j0,0),dz=at(j1,1)-at(j0,1),l=Math.hypot(dx,dz)||1
        const nx=-dz/l,nz=dx/l
        const height=Math.min(.016,width*.19)
        for(let k=0;k<S;k++){
          const q=k/S*2*Math.PI,s=Math.sin(q),c=Math.cos(q),n=((count*N+j)*S+k)*3
          positions[n]=x+nx*c*width;positions[n+1]=.019+height*s;positions[n+2]=z+nz*c*width
          const nl=Math.hypot(c*.49,s)||1
          normals[n]=nx*c*.49/nl;normals[n+1]=s/nl;normals[n+2]=nz*c*.49/nl
        }
      }
      count++
    }
    pos.needsUpdate=true;norm.needsUpdate=true
    geo.setDrawRange(0,count*(N-1)*S*6)
  }
}
