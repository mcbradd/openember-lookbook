/**
 * Joint centres in half-resolution registration units (u, v, depth).
 * Each ray is anchored at the knuckle, then PIP, DIP and fingertip pad.
 * Thumb uses CMC, MCP, IP and pad. Positive depth comes towards the lens.
 */
const poses=[
  [80,
    [[66,170,-4],[76,135,-36],[94,119,-54],[110,97,-66]],
    [[173,156,-101],[234,109,-110],[272,76,-112],[301,57,-110]],
    [[222,162,-100],[277,112,-110],[317,75,-111],[354,53,-107]],
    [[268,180,-92],[314,136,-100],[349,101,-101],[383,79,-95]],
    [[308,207,-72],[341,173,-82],[366,143,-88],[391,124,-85]]],
  [100,
    [[61,157,10],[79,130,-8],[102,107,-23],[128,84,-32]],
    [[174,152,-86],[228,94,-92],[267,52,-90],[298,32,-81]],
    [[222,159,-84],[273,97,-85],[309,51,-84],[343,29,-73]],
    [[267,179,-75],[308,123,-76],[339,78,-71],[369,55,-63]],
    [[309,204,-53],[340,156,-55],[361,120,-52],[382,100,-46]]],
  [120,
    [[64,149,42],[97,119,43],[143,97,38],[178,77,34]],
    [[164,150,-73],[207,88,-68],[235,36,-38],[268,13,7]],
    [[211,159,-67],[247,95,-51],[269,48,-13],[291,32,36]],
    [[258,177,-56],[286,117,-35],[307,72,1],[326,53,55]],
    [[302,203,-39],[323,154,-3],[331,115,31],[334,89,78]]],
  [140,
    [[79,154,55],[117,106,56],[161,73,45],[191,63,38]],
    [[179,154,-67],[222,78,-43],[241,48,33],[218,59,94]],
    [[224,159,-62],[276,97,6],[250,88,80],[211,122,119]],
    [[268,176,-45],[303,137,27],[261,150,105],[206,184,126]],
    [[309,208,-26],[311,186,48],[264,196,111],[224,218,122]]],
  [159,
    [[81,157,62],[117,112,67],[158,84,47],[195,69,37]],
    [[179,154,-65],[220,85,-42],[242,72,33],[203,97,100]],
    [[224,159,-63],[280,105,2],[270,113,86],[235,135,123]],
    [[269,176,-42],[306,148,30],[269,160,103],[222,195,115]],
    [[310,211,-20],[313,198,48],[276,210,111],[244,240,130]]]
]

// Subdivide before interpolation so the crotches and caps share the very
// same vertices as the shafts. Preserve the cage indices for Mesh view.
function refine(points,faces){
  const next=[],sum=points.map(()=>[]),edges=new Map(),out=points.slice()
  const mean=ids=>ids.map(i=>points[i]).reduce((v,p)=>v.map((x,j)=>x+p[j])).map(x=>x/ids.length)
  const add=p=>out.push(p)-1
  for(const face of faces){
    const mid=add(mean(face))
    const border=face.map((a,i)=>{
      const b=face[(i+1)%face.length],k=Math.min(a,b)*points.length+Math.max(a,b)
      sum[a].push(b,mid)
      if(!edges.has(k))edges.set(k,add(points[a].map((x,j)=>(x+points[b][j]+out[mid][j])*.25)))
      else {
        const e=edges.get(k)
        out[e]=out[e].map((x,j)=>x+out[mid][j]*.25)
      }
      return edges.get(k)
    })
    face.forEach((a,i)=>next.push([a,border[i],mid,border.at(i-1)]))
  }
  sum.forEach((row,i)=>{
    const n=row.length/2
    if(n)out[i]=points[i].map((x,j)=>(x*(n-2)+row.reduce((v,k)=>v+(points[k]??out[k])[j],0)/n)/n)
  })
  return [out,next]
}

function build(T,[frame,...digits]){
  const vec=(...p)=>new T.Vector3(...p)
  const at=([u,v,z])=>vec((u-228)*(1-z/725),(152-v)*(1-z/725),z).multiplyScalar(2)
  const mix=(a,b,t)=>a.clone().lerp(b,t)
  const t=T.MathUtils.smoothstep(frame,80,140)
  const points=[],faces=[],sections=[]
  // The last channels are the palm/dorsum blend, nail and contact shade.
  const vertex=(v,skin=1,nail=0,shade=1,tip=0,finger=0)=>points.push([...v.toArray(),skin,nail,shade,tip,finger])-1
  const bridge=(a,b)=>a.forEach((v,i)=>{
    const j=(i+1)%a.length
    faces.push([v,a[j],b[j],b[i]])
  })
  const palm=[]
  function row(front,back){
    const a=[],b=[]
    for(let i=0;i<9;i++){
      const k=i>>1,l=Math.min(4,k+1)
      const x=mix(at(front[k]),at(front[l]),(i%2)*.5)
      const y=mix(at(back[k]),at(back[l]),(i%2)*.5)
      if(i%2)x.z+=12
      if(i===0||i===8){
        x.lerp(y,.18)
        y.lerp(x,.18)
      }
      a.push(vertex(x,i===0||i===8?.55:1))
      b.push(vertex(y,0))
    }
    palm.push({a,b})
  }
  // Cross sections run from the proximal forearm to the distal palm. The
  // thenar mound rises on opposition. A concave central pad seats the band.
  for(const [y,w,x,z] of [[501,115,45,127],[388,103,87,107],[299,103,134,79],[259,121,152,57],[218,137,172,26]]){
    const surface=[],dorsum=[]
    for(let i=-2;i<=2;i++){
      const u=x+i*w/2+14*t, v=y+i*19
      const mass=1-i*i*.14
      surface.push([u,v,z+mass*55+(i===-1?28*t:0)])
      dorsum.push([u,v,z-57*mass-42])
    }
    row(surface,dorsum)
  }
  row([[51+7*t,163,47+51*t],[121+22*t,180,51+56*t],[199,189,-36+20*t],[259,214,-24+25*t],[326,248,6]],
      [[72,165,-59],[120,181,-104],[197,183,-129],[263,213,-118],[319,245,-77]])
  row([[107+17*t,152,2+51*t],[158,158,-43+34*t],[214,172,-68+33*t],[266,192,-49+28*t],[328,225,-18+18*t]],
      [[105,154,-100],[150,156,-139],[212,171,-147],[264,192,-134],[330,224,-93]])
  const front=[],back=[]
  for(let i=0;i<=4;i++){
    const a=digits[Math.max(1,i)][0],b=digits[Math.min(4,i+1)][0]
    const x=(a[0]+b[0])/2+(i===0?-25:i===4?22:0),y=(a[1]+b[1])/2-10+(i===0?-5:i===4?14:0)
    const z=(a[2]+b[2])/2
    front.push([x,y,z+29]);back.push([x,y,z-28])
  }
  row(front,back)
  for(const [i,r] of palm.entries()){
    const middle=j=>vertex(mix(vec(...points[r.a[j]]),vec(...points[r.b[j]]),.5),.18)
    r.left=i===5?null:middle(0);r.right=middle(8)
    if(i===0)faces.push([r.left,...r.a,r.right,...r.b.slice().reverse()].reverse())
    if(i>0){
      const p=palm[i-1]
      for(let j=0;j<8;j++){
        faces.push([p.a[j],p.a[j+1],r.a[j+1],r.a[j]])
        faces.push([p.b[j+1],p.b[j],r.b[j],r.b[j+1]])
      }
      faces.push([p.a[8],p.right,r.right,r.a[8]],[p.right,p.b[8],r.b[8],r.right])
      if(i!==5&&i!==6)faces.push([p.b[0],p.left,r.left,r.b[0]],[p.left,p.a[0],r.a[0],r.left])
    }
  }
  const last=palm.at(-1),web=[last.left]
  for(const j of [2,4,6])web.push(vertex(mix(vec(...points[last.a[j]]),vec(...points[last.b[j]]),.5),.3,0,.48))
  web.push(last.right)
  const [p,q,r]=palm.slice(4,7)
  const roots=[[p.left,p.a[0],q.a[0],r.a[0],r.left,r.b[0],q.b[0],p.b[0]]]
  for(let i=0;i<4;i++)roots.push([web[i],...last.a.slice(i*2,i*2+3),web[i+1],...last.b.slice(i*2,i*2+3).reverse()])
  digits.forEach((coords,d)=>{
    const [a,b,c,e]=coords.map(at)
    const width=[27,25,26,26,24][d]*2
    const circles=[
      [mix(a,b,.31),1.1],[mix(a,b,.68),1.03],[mix(a,b,.89),1.04],[b,.97],[mix(b,c,.2),1.01],
      [mix(b,c,.55),.98],[mix(b,c,.82),.96],[c,.92],[mix(c,e,.21),.94],[mix(c,e,.58),.98],[e,.96]]
    const axis=e.clone().sub(c).normalize()
    circles.push([e.clone().addScaledVector(axis,width*.48),.83],[e.clone().addScaledVector(axis,width*.84),.54],[e.clone().addScaledVector(axis,width*.98),.2])
    const sectionsOfDigit=[];sections.push(sectionsOfDigit)
    let loop=roots[d],side=d===0?vec(1,-.12,-.28):vec(.85,-.53,.2)
    for(const [i,[centre,radius]] of circles.entries()){
      const before=circles[i-1]?.[0]??a,after=circles[i+1]?.[0]??centre.clone().add(axis)
      const along=after.clone().sub(centre).normalize().add(centre.clone().sub(before).normalize()).normalize()
      side.addScaledVector(along,-side.dot(along)).normalize()
      const pad=side.clone().cross(along)
      const ring=[]
      for(let j=0;j<8;j++){
        const u=Math.cos(Math.PI*j/4),v=Math.sin(Math.PI*j/4)
        const spike=(j%2===0?1.08:1.145)*width*radius
        const nail=i>=10&&i<=11&&j===6?1.8:0
        const pt=centre.clone().addScaledVector(side,-u*spike).addScaledVector(pad,v*spike*(v>0?1:.92)+(-nail*1.6))
        ring.push(vertex(pt,v>.35?1:v<-.35?0:.26,nail,(i===3||i===7)?.72:1,i-10,d===0?-1:1))
      }
      sectionsOfDigit.push({centre:i>10?e:centre,ring})
      bridge(loop,ring);loop=ring
    }
    faces.push(loop)
  })
  // Flatten pads along the separating planes of adjacent phalanges.
  // On the gripping pose the pads conform without joining their surfaces.
  sections.forEach((digit,d)=>digit.forEach(({centre,ring})=>{
    for(const index of ring){
      const v=vec(...points[index])
      for(const k of [d-1,d+1]){
        if(!sections[k])continue
        for(const joint of sections[k]){
          const delta=joint.centre.clone().sub(centre)
          const r=delta.length()
          if(r>120||r===0)continue
          delta.multiplyScalar(1/r)
          const penetration=v.clone().sub(centre).dot(delta)-r*.49+2.75
          if(penetration>0)v.addScaledVector(delta,-penetration)
        }
      }
      points[index].splice(0,3,...v.toArray())
    }
  }))
  // Fair the transitions between the palm, webs and the proximal phalanges.
  const neighbours=points.map(()=>[])
  for(const face of faces)face.forEach((i,j)=>neighbours[i].push(face[(j+1)%face.length]))
  const stiffness=new Float32Array(points.length)
  for(const digit of sections)digit.forEach(({ring},n)=>{
    for(const id of ring)stiffness[id]=[.62,.52,.26,.38,.34][n]??0
  })
  for(const loop of roots)for(const v of loop)stiffness[v]=.48
  for(let step=0;step<4;step++){
    const prev=points.slice()
    neighbours.forEach((row,i)=>{
      if(!stiffness[i])return
      const m=vec()
      for(const j of row)m.add(vec(...prev[j]))
      m.multiplyScalar(1/row.length)
      points[i]=[...vec(...prev[i]).lerp(m,stiffness[i]).toArray(),...prev[i].slice(3)]
    })
  }
  const [first,grid]=refine(points,faces)
  return refine(first,grid)
}

/** Repack the palmar islands of the existing UV atlas for the new cage.
 * Only the rest coordinates and albedo participate, once, before animation.
 * These UVs remain attached to the same skin points in every view and pose.
 */
function transfer(T,spec,bytes,atlas){
  const field=(Type,name)=>new Type(bytes,...spec.fields[name])
  const p=field(Float32Array,'rest'),uv=field(Uint16Array,'uv'),tri=field(Uint32Array,'tri')
  const source=atlas.image,w=source.width,h=source.height
  if(w<=1)return
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  ctx.drawImage(source,0,0)
  const pixels=ctx.getImageData(0,0,w,h).data
  const width=912,height=800
  const colors=ctx.createImageData(width,height),rgba=colors.data
  const depth=new Float32Array(width*height).fill(-1e4)
  const x=[],y=[]
  for(let k=0;k<p.length;k+=3){
    const factor=1450/(1450-p[k+2])
    x.push(456+p[k]*factor);y.push(304-p[k+1]*factor)
  }
  for(let i=0;i<tri.length;i+=3){
    const a=tri[i],b=tri[i+1],c=tri[i+2]
    const bx=x[b]-x[a],by=y[b]-y[a],cx=x[c]-x[a],cy=y[c]-y[a]
    const det=bx*cy-by*cx
    if(Math.abs(det)<1e-6)continue
    const l=Math.max(0,Math.ceil(Math.min(x[a],x[b],x[c]))),r=Math.min(width-1,Math.max(x[a],x[b],x[c]))
    const t=Math.max(0,Math.ceil(Math.min(y[a],y[b],y[c]))),end=Math.min(height-1,Math.max(y[a],y[b],y[c]))
    for(let v=t;v<=end;v++)for(let u=l;u<=r;u++){
      const j=((u-x[a])*cy-(v-y[a])*cx)/det,k=((v-y[a])*bx-(u-x[a])*by)/det,s=1-j-k
      if(j<0||k<0||s<0)continue
      const z=s*p[a*3+2]+j*p[b*3+2]+k*p[c*3+2],idx=v*width+u
      if(z<depth[idx])continue
      depth[idx]=z
      const sx=(s*uv[a*2]+j*uv[b*2]+k*uv[c*2])*w/65536
      const sy=(s*uv[a*2+1]+j*uv[b*2+1]+k*uv[c*2+1])*h/65536
      const src=((sy|0)*w+(sx|0))*4
      for(let channel=0;channel<3;channel++)rgba[idx*4+channel]=pixels[src+channel]
      rgba[idx*4+3]=255
    }
  }
  // Pad the edge texels to prevent missing atlas samples at UV seams.
  for(let y=0;y<height;y++){
    let first=-1,last=-1
    for(let x=0;x<width;x++){
      if(!rgba[(y*width+x)*4+3])continue
      if(first===-1)first=x
      last=x
    }
    if(first<0)continue
    for(let dx=1;dx<60;dx++)for(const side of [-1,1]){
      const x=side<0?first:last,v=x+side*dx
      if(v<0||v>=width)continue
      const src=(y*width+x-side*(4+dx))*4
      if(rgba[src+3])rgba.copyWithin((y*width+v)*4,src,src+4)
    }
  }
  canvas.width=width;canvas.height=height
  ctx.putImageData(colors,0,0)
  ctx.globalCompositeOperation='destination-over'
  ctx.filter='blur(10px)'
  for(let i=0;i<3;i++)ctx.drawImage(canvas,0,0)
  ctx.filter='none';ctx.fillStyle='#85462d';ctx.fillRect(0,0,width,height)
  atlas.image=canvas;atlas.needsUpdate=true
}

export function createPalm(T,add,root,spec,bytes,atlas){
  transfer(T,spec,bytes,atlas)
  const [bind,faces]=build(T,poses[0])
  const xyz=vertices=>new Float32Array(vertices.flatMap(p=>p.slice(0,3)))
  const samples=[poses[0]]
  // Refit the limiting planes through the sweep to keep neighbouring pads
  // in their proper order between the photographed extremes.
  for(let i=1;i<poses.length;i++){
    const a=poses[i-1],b=poses[i]
    for(const t of i===1?[.5,1]:[.25,.5,.75,1]){
      const frame=a[0]+t*(b[0]-a[0])
      const controls=b.slice(1).map((digit,k)=>digit.map((p,j)=>p.map((v,n)=>T.MathUtils.lerp(a[k+1][j][n],v,t))))
      samples.push([frame,...controls])
    }
  }
  const keys=samples.map((p,i)=>xyz(i?build(T,p)[0]:bind))
  const position=new T.BufferAttribute(keys[0].slice(),3).setUsage(T.DynamicDrawUsage)
  const g=new T.BufferGeometry()
  g.setAttribute('position',position)
  g.setIndex(faces.flatMap(([a,b,c,d])=>[a,b,c,a,c,d]))
  g.setAttribute('uv',new T.Float32BufferAttribute(bind.flatMap(([x,y,z,,,,tip,digit])=>{
    const inset=T.MathUtils.smoothstep(tip,-4,2)*Math.abs(digit)
    return [(456+x/(1-z/1450)-inset*12)/912,(304-y/(1-z/1450)+inset*14)/800]
  }),2))
  g.setAttribute('complexion',new T.Float32BufferAttribute(bind.flatMap(p=>p.slice(3,6)),3))
  g.setAttribute('digit',new T.Float32BufferAttribute(bind.flatMap(p=>p.slice(6)),2))
  g.computeVertexNormals()
  const mat=new T.MeshPhysicalMaterial({map:atlas,roughness:.74,specularIntensity:.13})
  const shade={value:0}
  mat.onBeforeCompile=shader=>{
    shader.uniforms.curl=shade
    shader.vertexShader='attribute vec3 complexion;attribute vec2 digit;varying vec2 joint;varying vec3 detail;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndetail=complexion;joint=digit;')
    shader.fragmentShader='varying vec3 detail;varying vec2 joint;uniform float curl;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 nn=normalize(vNormal);
      vec3 lamp=normalize((viewMatrix*vec4(-.83,.62,.21,0.)).xyz);
      float light=clamp(dot(nn,lamp),0.,1.);
      float rim=pow(light,4.);
      float gloss=pow(max(0.,dot(nn,normalize(lamp+normalize(vViewPosition)))),32.);
      float nail=smoothstep(.38,.54,detail.y);
      float tip=smoothstep(.77,1.33,joint.x);
      float cuticle=smoothstep(.2,.36,detail.y)*(1.-nail);
      float pore=sin(vMapUv.x*2113.+sin(vMapUv.y*542.))*sin(vMapUv.y*1214.);
      vec3 pigment=mix(vec3(.43,.119,.048),vec3(.85,.38,.22),smoothstep(.32,1.1,detail.y));
      pigment=mix(pigment,vec3(.85,.53,.32),tip);
      vec3 dorsum=vec3(.255,.076,.033)*(.93+.23*diffuseColor.r+.024*pore);
      float palm=smoothstep(.0,.83,detail.x);
      float thumb=smoothstep(.0,.72,-joint.y);
      vec3 albedo=mix(dorsum,diffuseColor.rgb,palm);
      albedo=mix(albedo,albedo*vec3(.51,.24,.14)+vec3(.095,.023,.009),thumb*(.16+.84*curl));
      albedo=mix(albedo,pigment,nail)*(1.-cuticle*.29)*detail.z;
      float shadow=clamp(.08+.72*light+2.2*rim,.08,2.4);
      float fold=mix(.23,shadow,clamp(abs(joint.y),0.,1.));
      float occlusion=smoothstep(.57,.86,vMapUv.x)*smoothstep(.04,.24,vMapUv.y);
      fold*=1.-.69*occlusion;
      vec3 grip=albedo*fold+vec3(1.,.6,.35)*gloss*(.05+.5*nail);
      grip+=vec3(1.,.52,.26)*rim*(.14+.36*nail)*(1.-.77*occlusion);
      diffuseColor.rgb=mix(albedo,grip,curl);
        `)
  }
  const hand=add(root,'articulated hand, wrist and nails',g,mat)
  hand.castShadow=true;hand.receiveShadow=true;hand.frustumCulled=false
  let current=-1
  return frame=>{
    if(current===frame)return
    let b=samples.findIndex(([f])=>f>=frame)
    if(b<0)b=samples.length-1
    const a=Math.max(0,b-1),t=a===b?0:(frame-samples[a][0])/(samples[b][0]-samples[a][0])
    for(let j=0;j<position.array.length;j++)position.array[j]=keys[a][j]*(1-t)+keys[b][j]*t
    position.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null
    shade.value=T.MathUtils.smoothstep(frame,96,140)
    current=frame
  }
}
