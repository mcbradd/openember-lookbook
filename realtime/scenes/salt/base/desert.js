import {noiseGLSL} from '../rally/desert.js'

/** Horizon, low evaporite ridges and daylight at the pressure suit. */
export function pilotDesert(stage) {
  const {T,scene,retain,motion}=stage
  const stops=motion.atmosphere.filter(row=>row[0]>=505)
  const colors=stops.map(([,rgb])=>new T.Color(...rgb.map(n=>n/255)).convertSRGBToLinear())
  const ground=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{
    bands:{value:stops.map(r=>r[0])},colors:{value:colors},turn:{value:0},mode:{value:0}
  },vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;uniform float bands[${stops.length}],turn,mode;uniform vec3 colors[${stops.length}];
    void main(){
      float row=514.5+2257./max(.7,length(p.xz));vec3 c=colors[0];
      for(int i=1;i<${stops.length};i++)c=mix(c,colors[i],smoothstep(bands[i-1],bands[i],row));
      float lines=sin(p.z*1.3+sin(p.x*.21)+.4*sin(p.z*.17));
      float variation=.021*sin(p.x*.119+p.z*.137)+.012*lines+.013*sin(p.z*.56+p.x*.16);
      c*=1.+variation+smoothstep(-9.,5.,p.x)*.024+.025*cos(turn+.5);
      if(mode==1.)c=vec3(.24);if(mode==2.)c=vec3(.07);if(mode==3.)c=vec3(.28,.20,.035);if(mode==4.)c=vec3(.02);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
  const plane=new T.PlaneGeometry(3200,3200);plane.rotateX(-Math.PI/2)
  const attr=plane.getAttribute('position')
  for(let i=0;i<attr.count;i++)attr.setY(i,-.52+.143*attr.getZ(i))
  const salt=new T.Mesh(plane,ground);scene.add(salt);retain(plane,ground)
  const w=256,h=128,bytes=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const phi=(i/w-.5)*Math.PI*2,elevation=Math.sin((j/h-.5)*Math.PI)
    const c=elevation>0?[.32-.18*elevation,.49-.12*elevation,.51-.07*elevation]:[.43,.35,.265]
    const sun=Math.exp(-((phi+1.18)**2/.20+(elevation-.57)**2/.095))
    const ix=4*(j*w+i);for(let k=0;k<3;k++)bytes[ix+k]=Math.min(255,255*(c[k]+sun*.50))
    bytes[ix+3]=255
  }
  const tex=new T.DataTexture(bytes,w,h);tex.mapping=T.EquirectangularReflectionMapping
  tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true
  const generator=new T.PMREMGenerator(stage.renderer),env=generator.fromEquirectangular(tex)
  generator.dispose();tex.dispose();retain(env);scene.environment=env.texture
  for(const name of ['enamel-pressure-shell','near-ear-service-cover','far-ear-service-cover','near-pressure-connector','far-pressure-connector']){
    const mesh=stage.groups.head.getObjectByName(name)
    if(!mesh)continue
    const m=mesh.material
    m.metalness=name.includes('shell')?.065:.33;m.roughness=name.includes('shell')?.38:.49
    m.specularIntensity=.42;m.clearcoat=name.includes('shell')?.125:.06;m.clearcoatRoughness=.46
    m.envMapIntensity=.24;m.needsUpdate=true
  }
  return pose=>{
    scene.environmentRotation.y=pose.light
    ground.uniforms.turn.value=pose.light
    ground.uniforms.mode.value=['final','clay','mesh','ids','effects'].indexOf(pose.pass)
  }
}

// Use the surveyed waterline, but build a continuous bank around the inlet.
// The original fan of triangles stops abruptly at both sides of the lens and
// its atlas stretches across the shore when seen from the west.
function saltBank({T,groups}){
  const bar=groups.set.getObjectByName('tidal-bar'),dunes=groups.set.getObjectByName('wind-cut-dunes')
  const geometry=bar.geometry,survey=geometry.attributes.position
  const columns=geometry.index.getX(1),first=survey.count-columns
  const x0=survey.getX(first),x1=survey.getX(survey.count-1)
  function shore(x){
    if(x<x0)return survey.getZ(first)+.16*(x0-x)+3*Math.sin((x0-x)*.13)
    if(x>x1)return survey.getZ(survey.count-1)+.62*(x-x1)+4*Math.sin((x-x1)*.14)
    let i=first
    while(i<survey.count-2&&survey.getX(i+1)<x)i++
    const t=(x-survey.getX(i))/(survey.getX(i+1)-survey.getX(i))
    return T.MathUtils.lerp(survey.getZ(i),survey.getZ(i+1),t)
  }
  const pos=[],faces=[],rows=86,steps=440
  for(let i=0;i<=steps;i++){
    const u=i/steps*2-1,x=u*(52+174*u*u)
    const edge=shore(x)+.14*Math.sin(1.7*x)+.09*Math.cos(4.2*x)
    for(let j=0;j<=rows;j++){
      const t=j/rows,z=T.MathUtils.lerp(edge,-235,t*(.065+.935*t))
      const relief=.16*Math.sin(.29*x+.09*z)+.07*Math.sin(.47*z-.25*x)
      const bank=.013+.14*T.MathUtils.smoothstep(edge-z,2,24)
      const end=T.MathUtils.smoothstep(Math.abs(x)+30*relief,145,217)+T.MathUtils.smoothstep(-z,143+60*relief,225)
      const y=bank*(1+relief)*(1-2*end)
      pos.push(x,j===0?-.012:y,z)
      if(i&&j){
        const k=pos.length/3-1,b=k-rows-1
        faces.push(b-1,k-1,k,b-1,k,b)
      }
    }
  }
  geometry.setIndex(faces)
  geometry.deleteAttribute('uv');geometry.deleteAttribute('normal')
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.computeVertexNormals()
  bar.material.map=null
  // Salt efflorescence joins the sand on both sides of the topographic seam.
  for(const material of [bar.material,dunes.material])material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 bankPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbankPoint=position;')
    shader.fragmentShader=noiseGLSL+'varying vec3 bankPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=bankPoint.xz;
      float drift=fb(.27*p),ridge=fb(vec2(p.x+.7*p.y,p.y-.35*p.x)*vec2(.4,1.42)+drift*2.);
      float scale=1.-smoothstep(.05,.55,max(fwidth(p.x),fwidth(p.y)));
      float grain=(noise2(p*14.)-.5)*scale;
      float crust=smoothstep(.48,.74,.56*drift+.44*ridge+grain*.16);
      vec3 salt=mix(vec3(.705,.463,.266),vec3(.87,.71,.49),.74*crust);
      salt*=.98+.12*(ridge-.5)+.09*grain-.14*(1.-smoothstep(0.,.012,bankPoint.y));
      #ifdef USE_MAP
        float centre=1.-smoothstep(.56,.87,abs(p.x/p.y));
        float bankBlend=smoothstep(.15,1.45,bankPoint.y)*centre;
        diffuseColor.rgb=mix(salt,diffuseColor.rgb,bankBlend);
      #else
        diffuseColor.rgb=salt;
      #endif
    `)
  }
  // Continue the flanking ridges beyond the surveyed sector. Ease the ends
  // below the lake bed so no vertical cut intersects a reflected sightline.
  const dune=dunes.geometry.attributes.position
  for(let i=0;i<dune.count;i++){
    const x=dune.getX(i),z=dune.getZ(i),y=dune.getY(i)
    const side=T.MathUtils.smoothstep(Math.abs(x/z),.73,1.10)
    const edge=Math.max(side,T.MathUtils.smoothstep(-z,165,205),T.MathUtils.smoothstep(z,-41,-36.3))
    dune.setXYZ(i,x*(1+side*.64),T.MathUtils.lerp(y,-.55,edge),z)
  }
  dunes.geometry.computeVertexNormals()
}

export function stationHorizon(stage) {
  const {T,scene,retain}=stage
  saltBank(stage)
  // A low, enclosed ring of receding salt formations surrounds the surveyed set.
  const rows=17,steps=512,pos=[],colors=[],indices=[]
  for(let j=0;j<rows;j++)for(let i=0;i<=steps;i++){
    const a=2*Math.PI*i/steps,t=j/(rows-1)
    const d=217+36*Math.sin(a*6)+9*Math.cos(a*19)+t*164
    const ridges=.52+.29*Math.sin(a*5+t*6)+.14*Math.sin(a*13+t*11)+.10*Math.sin(37*a+t*3)+.036*Math.cos(151*a)
    const y=-.6+Math.sin(Math.PI*t)*ridges*6.8
    pos.push(Math.sin(a)*d,y,Math.cos(a)*d)
    const c=new T.Color().setRGB((206-42*t+10*ridges)/255,(162+12*ridges)/255,(124+24*t)/255,T.SRGBColorSpace)
    colors.push(c.r,c.g,c.b)
    if(j+1<rows&&i<steps){const k=j*(steps+1)+i;indices.push(k,k+steps+1,k+1,k+1,k+steps+1,k+steps+2)}
  }
  const geom=new T.BufferGeometry();geom.setIndex(indices);geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})
  const ring=new T.Mesh(geom,mat);ring.name='distant-salt-ridges';stage.register(ring,mat)
  // Crystallized salt forms a low lip and small clasts on exposed margins.
  const unit=new T.IcosahedronGeometry(1,0),crust=new T.MeshStandardMaterial({color:0xeeead4,roughness:.96})
  const count=160,rocks=new T.InstancedMesh(unit,crust,count),tmp=new T.Object3D()
  const rnd=i=>{const x=Math.sin(i*73.87+15.23)*16237.57;return x-Math.floor(x)}
  for(let i=0;i<count;i++){
    const x=(rnd(i+13)-.38)*51,z=-16-rnd(i+23)*9
    // Preserve the measured shore silhouette at the directed viewpoint.
    const projectedX=640+x/(-z)*1030,py=stage.surface.cy+2060/(-z)
    const bank=552+Math.max(0,projectedX-175)*.102
    const visibleShore=py<bank&&py>bank-8
    const size=visibleShore?.015+.056*rnd(i+41):0
    tmp.position.set(x,.013,z);tmp.scale.set(size*1.6,size*.7,size);tmp.rotation.y=rnd(i+82)*6.28;tmp.updateMatrix()
    rocks.setMatrixAt(i,tmp.matrix)
  }
  scene.add(rocks);retain(unit,crust,rocks)
}
