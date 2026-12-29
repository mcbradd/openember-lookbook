const count = 2300
const samples = 6200

// The editor rounds the source stamps before selecting the last stamp for each output.
export const sourceFrame = frame => Math.floor((frame+.5)*30/24)

// Preserve the edit's discrete choices. In between, sample the original
// integrator, including on the two-source-frame jumps in this conversion.
export function exposureFrame(localFrame) {
  const index=Math.floor(localFrame)
  const a=sourceFrame(index),b=sourceFrame(Math.min(37,index+1))
  return a+(b-a)*(localFrame-index)
}

export function emitter(initial, noise) {
  const position = new Float64Array(count*3)
  const velocity = new Float64Array(count*3)
  let tick = 0
  for (let i=0; i<count; i++) velocity.set(initial.subarray(i*6,i*6+3),i*3)
  // Twelve contiguous samples form the open shutter. Retaining them avoids
  // replaying the whole simulation for every overlapping 60 Hz exposure.
  const shutter=Array.from({length:12},()=>({data:new Float64Array(count*4),used:0}))
  const checkpoints=[]
  const lastNoise=noise.length/samples-17
  return function simulate(frame, emit) {
    if(!Number.isFinite(frame)||frame<0||frame>lastNoise)throw RangeError('Invalid spark exposure')
    const start=Math.round(frame*12),end=start+12
    if(tick>end){
      const key=Math.floor(start/96)
      position.set(checkpoints[key].position);velocity.set(checkpoints[key].velocity)
      tick=key*96
    }
    while (tick < end) {
      if(tick%96===0&&!checkpoints[tick/96])checkpoints[tick/96]={position:position.slice(),velocity:velocity.slice()}
      const sample=shutter[tick%12]
      sample.used=0
      const time = Math.floor(tick/12)/30 + tick%12/360
      for (let i=0; i<count; i++) {
        const age = time - initial[i*6+3]
        if (age < 0) continue
        const drag = initial[i*6+5]
        const p = i*3
        velocity[p] += (.61 - drag*velocity[p])/360
        velocity[p+1] += (-9.81 - drag*velocity[p+1])/360
        velocity[p+2] -= drag*velocity[p+2]/360
        for (let axis=p; axis<p+3; axis++) position[axis] += velocity[axis]/360
        if (position[p+1] < 0) {
          velocity[p] *= .72
          velocity[p+1] *= -.38
          velocity[p+2] *= .72
          position[p+1] *= -.38
        }
        if (tick >= start && age < initial[i*6+4]) {
          const heat = 2.8*(1-age/initial[i*6+4])**2
          sample.data[sample.used++]=position[p]
          sample.data[sample.used++]=position[p+1]
          sample.data[sample.used++]=position[p+2]
          sample.data[sample.used++]=heat
        }
      }
      tick++
    }
    for(let j=start;j<end;j++){
      const {data,used}=shutter[j%12]
      for(let i=0;i<used;i+=4)emit(data[i],data[i+1],data[i+2],data[i+3],0)
    }
    const u = frame/30 - .32
    const radius = u < 0 ? .18-u*2 : (1-Math.exp(-u*2.2))*6.2
    const power = u < 0 ? .3 : 2.9*Math.exp(-4*u)
    const left=Math.floor(frame),right=Math.ceil(frame),mix=frame-left
    const offset=k=>(k+Math.min(k,16))*samples
    const a0=offset(left),a1=offset(right)
    // Frame 15 has the last column field. Never borrow ring noise from 16.
    const b0=a0+samples,b1=offset(Math.min(15,right))+samples
    const column = 2*Math.exp(-Math.abs(u)*16)
    for (let i=0; i<samples; i++) {
      const a = i*2*Math.PI/(samples-1)
      const grain=noise[a0+i]+mix*(noise[a1+i]-noise[a0+i])
      const r = radius*(1+.007*Math.sin(47*a+u*3)+.004*Math.sin(81*a))+grain
      emit(r*Math.cos(a),.013+.04*Math.sin(13*a+u*8),r*Math.sin(a),0,power)
      if (u < .2) {
        const h = i*6/(samples-1)
        const jitter=noise[b0+i]+mix*(noise[b1+i]-noise[b0+i])
        const x = Math.sin(h*4+u*30)*Math.sin(h*15)*.043+jitter
        emit(x,h,0,0,column)
      }
    }
  }
}

const vertexShader = `
attribute vec2 energy;
varying vec2 flux;
uniform float turn,intensity;
void main(){
  vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
  vec2 pixel=(clip.xy/clip.w*.5+.5)*vec2(1280.,720.);
  pixel=floor(pixel*vec2(1.,-1.))*vec2(1.,-1.)+vec2(.5,-.5);
  clip.xy=(pixel/vec2(640.,360.)-1.)*clip.w;
  gl_Position=clip;
  gl_PointSize=1.;
  // Neutral emission at zero. A moved inspection light grazes the spark cloud.
  vec2 direction=vec2(sin(turn),cos(turn)-1.);
  float gain=1.+.25*dot(normalize(position.xz+vec2(.001)),direction);
  flux=energy*gain*intensity;
}`

export async function createShot({THREE, renderer, assetURL, signal}) {
  const load = async (name,Type) => {
    const response = await fetch(assetURL('data/salt-circuit/sim/'+name+'.bin'),{signal})
    if (!response.ok) throw Error('Missing emitter data '+name)
    return new Type(await response.arrayBuffer())
  }
  const [initial,noise] = await Promise.all([load('sparks',Float64Array),load('noise',Float32Array)])
  const simulate = emitter(initial,noise)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(2*Math.atan(360/1400)*180/Math.PI,16/9,1,100)
  camera.projectionMatrix.elements[8] = .08
  camera.projectionMatrix.elements[9] = (158.4-238)/360
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const orbitTarget = new THREE.Vector3()
  const geometry = new THREE.BufferGeometry()
  const capacity = count*24+samples*2
  const position = new THREE.BufferAttribute(new Float32Array(capacity*3),3)
  const energy = new THREE.BufferAttribute(new Float32Array(capacity*2),2)
  geometry.setAttribute('position', position)
  geometry.setAttribute('energy', energy)
  const material = new THREE.ShaderMaterial({
    uniforms:{turn:{value:0},intensity:{value:1}}, vertexShader,
    fragmentShader:'varying vec2 flux; void main(){gl_FragColor=vec4(flux,0.,1.);}',
    blending:THREE.AdditiveBlending, transparent:true, depthWrite:false
  })
  const points = new THREE.Points(geometry,material)
  points.frustumCulled = false
  scene.add(points)
  let size = 0
  function emit(x,y,z,hot,arc) {
    position.setXYZ(size,x,y,-z)
    energy.setXY(size++,hot,arc)
    if (hot) {
      position.setXYZ(size,x,-y,-z)
      energy.setXY(size++,hot*.1,0)
    }
  }
  const optics = glow(THREE,renderer)
  let prepared,fieldFrame,fieldTurn,fieldIntensity
  const fieldView=new THREE.Matrix4()
  return {
    scene,camera,orbitTarget,
    update({localFrame, light, pass,intensity}) {
      camera.position.set(0,1.87,11)
      camera.quaternion.identity()
      material.uniforms.turn.value = light
      material.uniforms.intensity.value=intensity
      const frame=exposureFrame(localFrame)
      if(prepared!==frame){
        size = 0
        simulate(frame,emit)
        geometry.setDrawRange(0,size)
        for(const attribute of [position,energy]){
          attribute.clearUpdateRanges()
          attribute.addUpdateRange(0,size*attribute.itemSize)
          attribute.needsUpdate=true
        }
        prepared=frame
      }
      optics.mode.value = ['final','clay','mesh','ids','effects'].indexOf(pass)
    },
    render() {
      const previous = renderer.getRenderTarget()
      camera.updateMatrixWorld()
      const {turn,intensity}=material.uniforms
      if(fieldFrame!==prepared||fieldTurn!==turn.value||fieldIntensity!==intensity.value||!fieldView.equals(camera.matrixWorldInverse)){
        renderer.setRenderTarget(optics.field)
        renderer.render(scene,camera)
        fieldView.copy(camera.matrixWorldInverse)
        fieldFrame=prepared;fieldTurn=turn.value;fieldIntensity=intensity.value
      }
      optics.draw(previous)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      optics.dispose()
    }
  }
}

// Integrate the two radiance channels before the source's exponential response.
function glow(THREE,renderer) {
  const targets = []
  function target(width,height) {
    const buffer = new THREE.WebGLRenderTarget(width,height,{type:THREE.HalfFloatType,depthBuffer:false})
    targets.push(buffer)
    return buffer
  }
  const field = target(1280,720)
  const composite = target(1280,720)
  const low = target(320,180)
  const temp = target(320,180)
  const narrow = target(320,180)
  const broad = target(320,180)
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2),null)
  quad.frustumCulled = false
  scene.add(quad)
  const uniforms = {
    field:{value:field.texture}, narrow:{value:narrow.texture}, broad:{value:broad.texture},
    inputField:{value:null}, stepUV:{value:new THREE.Vector2()}, mode:{value:0}
  }
  function shader(code) {
    return new THREE.ShaderMaterial({
      uniforms, depthTest:false, depthWrite:false,
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 st;
      uniform sampler2D field,narrow,broad,inputField;
      uniform vec2 stepUV; uniform int mode;
      void main(){${code}}`
    })
  }
  function blur(sigma) {
    const radius = Math.round(sigma*4)
    const weight = i => Math.exp(-.5*(i/sigma)**2)
    let total = 1
    for (let i=1;i<=radius;i++) total += 2*weight(i)
    let code = 'vec4 sum=texture2D(inputField,st)/'+total+';'
    for (let i=1;i<=radius;i+=2) {
      const a = weight(i)
      const b = i===radius ? 0 : weight(i+1)
      const offset = (i+b/(a+b)).toFixed(6)
      code += 'sum+=(texture2D(inputField,st+stepUV*'+offset+')+texture2D(inputField,st-stepUV*'+offset+'))*'+((a+b)/total).toFixed(8)+';'
    }
    return shader(code+'gl_FragColor=sum;')
  }
  const resolve = shader(`
    vec3 color=texture2D(inputField,st).rgb;
    vec2 stepUV=1./vec2(1280.,720.);
    vec3 filtered=vec3(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec3 other=texture2D(inputField,st+vec2(i,j)*stepUV).rgb;
      filtered+=other*(i==0?2.:1.)*(j==0?2.:1.)/16.;
    }
    vec3 luma=vec3(.2126,.7152,.0722);
    vec3 mixed=mix(color,filtered,.72);
    if(mode==0) color=mixed+dot(color-mixed,luma)*.9;
    gl_FragColor=vec4(color,1.);`)
  const box = shader(`
    vec4 sum=vec4(0.);
    for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)
      sum+=texture2D(field,st+vec2(i,j)/vec2(1280.,720.));
    gl_FragColor=sum*.25;`)
  const small = blur(2)
  const large = blur(11)
  const finish = shader(`
    vec2 sum=vec2(0.);
    if(mode!=4)for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){
      vec2 v=vec2(i,j);
      sum+=texture2D(field,st+v/vec2(1280.,720.)).rg*exp(-dot(v,v)/1.4112)/4.4335;
    }
    vec2 halo=vec2(0.);
    if(mode==0||mode==4)halo=texture2D(narrow,st).rg*2.+texture2D(broad,st).rg*8.;
    vec2 energy=sum+halo;
    vec3 rgb=energy.x*vec3(1.,.27,.038)+energy.y*vec3(.05,.54,.9);
    vec3 color=sqrt(1.-exp(-rgb));
    // Match the dark toe of the two encoded passes. Keep isolated spark cores visible.
    color=max(vec3(0.),color-vec3(.0155));
    if(mode==1) color=vec3(sqrt(1.-exp(-sum.x-sum.y)));
    if(mode==2) color=vec3(step(.001,sum.x+sum.y));
    if(mode==3) color=vec3(step(.001,sum.x),step(.001,sum.y),step(.001,sum.y));
    if(mode==4) color=sqrt(1.-exp(-vec3(halo.x,halo.y,halo.y)));
    gl_FragColor=vec4(color,1.);`)
  function draw(material,buffer) {
    quad.material = material
    renderer.setRenderTarget(buffer)
    renderer.render(scene,camera)
  }
  return {
    field, mode:uniforms.mode,
    draw(previous) {
      if(uniforms.mode.value===0||uniforms.mode.value===4){
        draw(box,low)
        for (const [filter,output] of [[small,narrow],[large,broad]]) {
          uniforms.inputField.value = low.texture
          uniforms.stepUV.value.set(1/320,0)
          draw(filter,temp)
          uniforms.inputField.value = temp.texture
          uniforms.stepUV.value.set(0,1/180)
          draw(filter,output)
        }
      }
      draw(finish,composite)
      uniforms.inputField.value = composite.texture
      draw(resolve,previous)
    },
    dispose() {
      for (const object of [...targets,box,small,large,finish,resolve,quad.geometry]) object.dispose()
    }
  }
}
