import {cloudVolume} from './volume.js'

const unit=(n)=>{const q=Math.sin(n*127.1+311.7)*43758.5453;return q-Math.floor(q)}
const scatter=(n)=>unit(n)*2-1
export function dust(T,scene,far,uniforms,path,W,L,emission){
  const max=1200,volume=cloudVolume(T,scene,uniforms,far)
  const buffers={}
  for(const [k,size] of [['center',3],['radii',3],['dustInfo',4]]){
    const attr=new T.InstancedBufferAttribute(new Float32Array(max*size),size)
    attr.setUsage(T.DynamicDrawUsage);buffers[k]=attr
  }
  const shGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  for(const k of ['center','radii','dustInfo'])shGeo.setAttribute(k,buffers[k])
  const shadow=new T.Mesh(shGeo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute vec3 center,radii;attribute vec4 dustInfo;varying vec2 local;
    varying float shade;uniform float lightAngle;
    void main(){local=position.xy;shade=dustInfo.y*(1.-dustInfo.w*.75)*.105;
    vec3 P=vec3(center.x+(local.x*radii.x)-center.y*.64*cos(lightAngle),.061,center.z+local.y*radii.z+center.y*.21);
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`,
    fragmentShader:`varying vec2 local;varying float shade;uniform float intensity;uniform int mode;void main(){if(mode!=0)discard;
      float a=max(0.,1.-dot(local,local));gl_FragColor=vec4(.21,.19,.20,a*a*shade*intensity);}`}))
  shadow.frustumCulled=false;shadow.renderOrder=9;scene.add(shadow)
  const grains=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xffffff,roughness:.88}),1100)
  grains.name='Ballistic sand and salt chips';grains.frustumCulled=false;scene.add(grains)
  const chip=new T.Object3D(),tint=new T.Color()
  function history(t,side){
    const curve=emission.curves[side>0?1:0]
    const idx=Math.max(0,Math.min(curve.length-2,Math.floor((t-curve[0][0])*16)))
    const a=curve[idx],b=curve[idx+1],v=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])))
    return [1,2,3].map(k=>a[k]+v*(b[k]-a[k]))
  }
  let particles=[]
  function update(t){
    particles=[]
    const rate=far?30:38
    for(const axle of [-1,1])for(const side of [-1,1]){
      if(far&&axle<0)continue
      const life=far?4.05:2.75
      for(let j=Math.floor((t-life)*rate);j<=Math.floor(t*rate);j++){
        const id=j+401+(side+1)*929+(axle+1)*337,age=t-(j+unit(id)*.68)/rate
        if(age<0||age>life)continue
        const pos=path(t-age)
        const cs=Math.cos(pos.yaw),sn=Math.sin(pos.yaw)
        const wx=side*W,wz=axle*L,phase=unit(id+1),vel=unit(id+5)
        const e=(1-Math.exp(-age*1.32)),lifeBlend=Math.max(0,1-age/life)
        const burst=Math.max(0,Math.sin(j*(far?.29:.36)+side*4.1+1.6*Math.sin(j*.081+axle)))
        const wave=.17+.83*burst**1.3
        let lateral=wx+side*e*((far?.68:.51)+.31*phase)+scatter(id+6)*e*.25
        let fore=wz+(far?1:-1)*e*((far?3.6:4.8)+vel*1.8)+scatter(id+11)*e*.36
        const loft=unit(id+9),veil=loft>(far?.78:.80)
        let ry=(far?.070:.056)+(far?.165:.091)*age*(.9+.42*vel)
        let y=(far?.017:.062)+e*(far?.15:.06)+wave*Math.max(0,Math.sin(age*3.2))*(far?.24:.14)
        if(veil){ry*=2.3;y+=e*(far?.33:.50)+age*(far?.07:.17)}
        const rs=far?1:1.12
        const r=[(.088+(.17+phase*.12)*age)*rs,ry*rs,(.11+(.21+vel*.13)*age)*rs]
        if(veil){r[0]*=1.65;r[2]*=1.60}
        let x=pos.x+cs*lateral+sn*fore,z=pos.z-sn*lateral+cs*fore
        const axleWeight=far?(axle===1?1:.37):(axle===1?1:.75)
        let opacity=(veil?.31:1.95)*axleWeight*lifeBlend**(far?.93:1.1)*(.17+1.57*wave)*Math.min(1,age*27)
        if(far){
          const [power,wind,radius]=history(t-age,side)
          const pulse=Math.max(.03,power*5.6)
          lateral=wx+wind*e*1.27+scatter(id+10)*e*.22
          fore=wz+emission.drift*e+scatter(id+27)*.17*e
          x=pos.x+cs*lateral+sn*fore;z=pos.z-sn*lateral+cs*fore
          y=.024+Math.min(1,age*5)*(.083+.055*vel)*Math.min(1.65,pulse)+(veil?.084*age:0)
          r[0]=(.075+radius*1.15*e)*(veil?1.85:1)*(.78+.27*vel)
          r[1]=(.08+(.085+.064*phase)*e*(.63+Math.min(1.65,pulse)))*(veil?2.2:1)
          r[2]=(.12+(.16+.13*phase)*e)*(veil?1.75:1)
          opacity=(veil?.22:1.80)*pulse**1.34*(.38+wave*.89)*Math.min(1,age*24)
        }
        particles.push({c:[x,y,z],r,info:[phase*32,opacity,age,veil?.87+.12*vel:far?.10+.38*age/life:.035+.34*age/life]})
      }
    }
    if(!far){
      for(const side of [-1,1])for(let j=Math.floor((t-4.2)*10);j<=Math.floor(t*10);j++){
        const age=t-(j+.5)/10;if(age<0)continue
        const id=j+4527+side*71,e=1-Math.exp(-age*.86),pos=path(t-age)
        const speed=2.45+1.25*unit(id),cs=Math.cos(pos.yaw),sn=Math.sin(pos.yaw)
        const lateral=side*(W+.45*e)+Math.sin(j*.61)*.33*age
        const fore=-L-speed*e-age*.28
        const y=.10+age*(.47+.35*unit(id+2))+.21*Math.sin(age*2.1)
        const r=[.20+age*.26,.23+age*.32,.28+age*.44]
        const c=[pos.x+cs*lateral+sn*fore,y,pos.z-sn*lateral+cs*fore]
        const opacity=.18*e*(1-age/4.2)*(.30+.70*(.5+.5*Math.sin(j*.31+side*.54))**2)
        particles.push({c,r,info:[unit(id)*32,opacity,age,.94]})
      }
    }
    volume.update(particles,path(t))
    let count=0
    for(const side of [-1,1])for(const axle of (far?[1]:[-1,1])){
      const rate=far?98:84
      for(let j=Math.floor((t-(far?2.3:1.5))*rate);j<=Math.floor(t*rate);j++){
        const id=j+3061+(side+1)*935+(axle+1)*354,dt=t-(j+unit(id)*.84)/rate
        if(dt<0)continue
        const upward=.5+unit(id+21)**2*(far?3.4:2.6),flight=upward*2/9.81
        const age=Math.min(dt,flight),pos=path(t-dt)
        const lateral=side*(W+age*(.24+1.33*unit(id+2)))+scatter(id+34)*age*.60
        const fore=axle*L+(far?1:-1)*age*(.6+unit(id+4)*3.7)
        const cs=Math.cos(pos.yaw),sn=Math.sin(pos.yaw)
        const s=.0035+unit(id+6)**4*.017
        chip.position.set(pos.x+cs*lateral+sn*fore,(far?.007:.062)+s*.4+upward*age-4.905*age*age,pos.z-sn*lateral+cs*fore)
        chip.scale.set(s*.90,s*(.60+.31*unit(id+7)),s*1.4)
        chip.rotation.set(age*5,id*.81,dt*3.)
        chip.updateMatrix();grains.setMatrixAt(count,chip.matrix)
        tint.setRGB(.12+.40*unit(id+7),.041+.14*unit(id+7),.014+.065*unit(id+7))
        grains.setColorAt(count++,tint)
      }
    }
    grains.count=count;grains.instanceMatrix.needsUpdate=true;if(grains.instanceColor)grains.instanceColor.needsUpdate=true
  }
  function sort(camera){
    grains.visible=uniforms.intensity.value>0
    const direction=new T.Vector3();camera.getWorldDirection(direction)
    for(const a of particles)a.depth=a.c[0]*direction.x+a.c[1]*direction.y+a.c[2]*direction.z
    particles.sort((a,b)=>b.depth-a.depth)
    for(let i=0;i<particles.length;i++){
      const p=particles[i];buffers.center.setXYZ(i,...p.c);buffers.radii.setXYZ(i,...p.r);buffers.dustInfo.setXYZW(i,...p.info)
    }
    for(const b of Object.values(buffers))b.needsUpdate=true
    shGeo.instanceCount=particles.length
  }
  return {update,sort,dispose:volume.dispose}
}
