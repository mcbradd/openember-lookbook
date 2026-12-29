import {loadStage,atmosphere,fetchData,interpolate} from './base/stage.js'

import {pilotDesert} from './base/desert.js'

function pressureGlass(stage,optics) {
  const {T,groups,retain}=stage
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(optics.glass.flat(),3))
  geometry.setIndex(optics.tri);geometry.computeVertexNormals()
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{
    intensity:{value:1},directed:{value:new T.Vector3()},lightDir:{value:new T.Vector3()},mode:{value:0}
  },vertexShader:`varying float rim;varying vec3 p;varying vec3 n;void main(){float row=float(gl_VertexID/193);rim=smoothstep(0.,5.,min(row,46.-row));p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying float rim;uniform float intensity;uniform vec3 directed;varying vec3 p;varying vec3 n;uniform vec3 lightDir;uniform float mode;
    void main(){
      vec3 v=normalize(cameraPosition-p),N=normalize(n);if(dot(N,v)<0.)N=-N;
      vec3 reflected=reflect(-v,N);
      float f=.025+.52*pow(1.-abs(dot(v,N)),3.);
      vec3 env=mix(vec3(.285,.215,.155),vec3(.26,.43,.48),smoothstep(-.17,.17,reflected.y));
      float glint=pow(max(0.,dot(reflected,lightDir)),240.);
      float broad=pow(max(0.,dot(reflected,lightDir)),35.);
      vec3 c=env+glint*1.04+vec3(.82,.72,.48)*broad*.16;
      if(mode==3.)c=vec3(.02,.45,.73);
      float orbit=smoothstep(.001,.12,length(cameraPosition-directed));
      float alpha=clamp(f+glint*.66+broad*.10,.018,.68);
      if(orbit>0.) alpha*=mix(1.,rim,orbit);
      gl_FragColor=vec4(c,alpha*intensity);
      #include <colorspace_fragment>
    }`})
  const glass=new T.Mesh(geometry,material);glass.name='curved-pressure-visor';glass.renderOrder=10;groups.head.add(glass);retain(material,geometry)
  return pose=>{
    const u=material.uniforms;glass.visible=pose.pass!=='mesh'&&pose.intensity>0;u.intensity.value=pose.intensity;u.directed.value.copy(stage.camera.position);u.mode.value=['final','clay','mesh','ids','effects'].indexOf(pose.pass)
    u.lightDir.value.set(-.53,.70,.48).normalize().applyAxisAngle(new T.Vector3(0,1,0),pose.light)
  }
}

// Each cornea is a complete sphere set behind the eyelid opening. The margin
// sweeps over that sphere from two fixed canthi as the levator relaxes.
async function eyes(stage,optics) {
  const {T}=stage, controls=[]
  for(const data of optics.eyes){
    const vec=k=>new T.Vector3(...data[k])
    const L=vec('left'),R=vec('right'),U=vec('top'),D=vec('lower')
    const x=R.clone().sub(L).normalize(),y=U.clone().sub(D).normalize()
    const z=x.clone().cross(y).normalize();if(z.z<0)z.negate()
    y.crossVectors(z,x).normalize()
    const width=R.distanceTo(L)*.5,hei=U.distanceTo(D)*.5,opening=U.clone().lerp(D,.5)
    const ctr=opening.clone().addScaledVector(z,-width*.925)
    const group=new T.Group();group.position.copy(ctr)
    group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
    stage.groups.head.add(group)
    const ball=new T.Mesh(new T.SphereGeometry(width,48,36),new T.MeshPhysicalMaterial({
      roughness:.27,specularIntensity:.18}))
    ball.name=data.name+'-cornea'
    // Pigment lies underneath a stable corneal highlight and follows the eye.
    const color=ball.material
    color.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 ocularNormal;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nocularNormal=normalize(position);')
      shader.fragmentShader='varying vec3 ocularNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 eye=normalize(ocularNormal);
        float r=distance(eye,normalize(vec3(-.06,.06,1.)));
        float a=atan(eye.y,eye.x+.16);
        float fiber=.5+.5*sin(47.*a+8.*sin(13.*a)+18.*r);
        vec3 iris=mix(vec3(.047,.028,.018),vec3(.104,.085,.055),fiber*.62);
        iris=mix(vec3(.018,.015,.012),iris,1.-smoothstep(.47,.61,r));
        iris=mix(vec3(.009,.008,.006),iris,smoothstep(.24,.29,r));
        diffuseColor.rgb=mix(iris,vec3(.23,.18,.145),smoothstep(.59,.63,r));
        diffuseColor.rgb+=vec3(.70,.65,.56)*(1.-smoothstep(.018,.057,distance(eye,normalize(vec3(-.19,.22,1.)))));
      `)
    }
    stage.register(ball,color,'head');group.add(ball)
    const span=45,rows=8
    async function lid(upper){
      const pts=new Float32Array(span*rows*3),uv=new Float32Array(span*rows*2),indices=[]
      const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(pts,3)
      for(let j=0;j<rows-1;j++)for(let i=0;i<span-1;i++){
        const k=j*span+i;indices.push(k,k+span,k+1,k+1,k+span,k+span+1)
      }
      for(let j=0;j<rows;j++)for(let i=0;i<span;i++)uv.set([i/(span-1),j/(rows-1)],(j*span+i)*2)
      geo.setIndex(indices);geo.setAttribute('position',attr);geo.setAttribute('uv',new T.BufferAttribute(uv,2))
      const map=await new T.TextureLoader().loadAsync(stage.url(data.name+(upper?'-upper-lid.webp':'-lower-lid.webp')))
      map.flipY=false;map.colorSpace=T.SRGBColorSpace;stage.retain(map)
      const m=new T.MeshStandardMaterial({map,roughness:.87,side:T.DoubleSide,envMapIntensity:.02})
      const mesh=new T.Mesh(geo,m);mesh.name=data.name+(upper?'-upper-lid':'-lower-lid')
      stage.register(mesh,m,'head');group.add(mesh)
      return amount=>{
        for(let i=0;i<span;i++){
          const t=i/(span-1)*2-1,arc=Math.sqrt(Math.max(0,1-t*t))
          const margin=(upper?hei*(.72-1.64*amount):-hei*.82)*arc
          for(let j=0;j<rows;j++){
            const s=j/(rows-1),px=t*width*.971
            const py=margin*(1-s)+(upper?1:-1)*width*.91*arc*s
            const pz=Math.sqrt(Math.max(.0000006,width*width-px*px-py*py))+.00042
            attr.setXYZ(j*span+i,px,py,pz)
          }
        }
        attr.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
      }
    }
    controls.push(...await Promise.all([lid(true),lid(false)]))
  }
  const keys=[[66,0],[107,.04],[119,.66],[121,.91],[125,.95],[127,.88],[131,.77],[137,.63]]
  return frame=>{const closure=interpolate(keys,frame)[1];for(const move of controls)move(closure)}
}
export async function createShot(context){
  const stage=await loadStage(context,'pilot')
  let glass,lids
  try{const optics=await fetchData(stage.url('optics.json'),'json');glass=pressureGlass(stage,optics);lids=await eyes(stage,optics)}
  catch(error){stage.dispose();throw error}
  const sky=atmosphere(stage,true),desert=pilotDesert(stage)
  const {scene,camera,orbitTarget}=stage
  return {scene,camera,orbitTarget,update(pose){
    stage.update(pose)
    const body=interpolate(stage.motion.garment,pose.frame)
    stage.groups.suit.position.fromArray(body,1);stage.groups.suit.quaternion.fromArray(body,4).normalize()
    sky(pose);desert(pose);glass(pose);lids(pose.frame)
  },dispose:stage.dispose}
}
