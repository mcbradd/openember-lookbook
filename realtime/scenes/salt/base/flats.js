import {interpolate} from './stage.js'

export function walker(stage) {
  const {T,register,motion}=stage
  const group=new T.Group(),skin=new T.MeshStandardMaterial({color:0x452725,roughness:.9})
  const suit=new T.MeshStandardMaterial({color:0xef3e15,roughness:.88})
  const boots=new T.MeshStandardMaterial({color:0x4c251e,roughness:.72})
  const add=(name,geometry,material)=>{
    const mesh=new T.Mesh(geometry,material);mesh.name=name;register(mesh,material);group.add(mesh);return mesh
  }
  const ball=(name,c,x,y,z,mat)=>{
    const m=add(name,new T.SphereGeometry(1,20,16),mat);m.position.fromArray(c);m.scale.set(x,y,z);return m
  }
  const body=ball('red-suit',[0,1.12,0],.19,.355,.126,suit)
  const hips=ball('belt',[0,.87,0],.167,.13,.12,suit)
  const head=ball('head',[0,1.576,-.006],.093,.123,.097,skin)
  const hair=ball('hair',[0,1.631,.002],.097,.076,.098,boots)
  function limb(name,length,r0,r1,material){
    const m=add(name,new T.CylinderGeometry(r1,r0,length,12,3),material)
    const axis=new T.Vector3(0,1,0),d=new T.Vector3()
    return (a,b)=>{
      d.subVectors(b,a);m.position.copy(a).lerp(b,.5);m.scale.y=d.length()/length;m.quaternion.setFromUnitVectors(axis,d.normalize())
    }
  }
  const vec=(x,y,z)=>new T.Vector3(x,y,z)
  const legs=[-1,1].map(side=>({side,upper:limb('thigh',.43,.066,.085,suit),lower:limb('shin',.41,.041,.059,suit),
    foot:ball('boot',[0,0,0],.054,.038,.097,boots)}))
  const arms=[-1,1].map(side=>({side,upper:limb('upper-arm',.27,.047,.063,suit),lower:limb('forearm',.24,.036,.051,suit),
    hand:ball('glove',[0,0,0],.042,.064,.042,skin)}))
  stage.scene.add(group)
  return frame=>{
    const [,cx,top,bottom,left,right,lo,hi]=interpolate(motion.walker,frame)
    const depth=2060/(bottom-stage.surface.cy)
    group.position.set((cx-640)*depth/1030,.012,-depth)
    const scale=(bottom-top)/1030*depth/1.7;group.scale.setScalar(scale)
    const phase=(frame-16)*.128
    for(const {side,upper,lower,foot} of legs) {
      const swing=Math.sin(phase)*side
      const ankle=vec(((side===-1?left:right)-cx)*depth/1030/scale,.054+.025*Math.max(0,swing),.13*swing)
      const knee=vec(side*.095,.43+.035*swing,ankle.z*.36-.059)
      upper(vec(side*.092,.86,0),knee);lower(knee,ankle);foot.position.copy(ankle);foot.position.z-=.03
    }
    for(const {side,upper,lower,hand} of arms) {
      const swing=-Math.sin(phase)*side
      const wrist=vec(((side===-1?lo:hi)-cx)*depth/1030/scale,.72+.018*swing,.092*swing)
      const elbow=vec(side*.212,.996,.048*swing)
      upper(vec(side*.145,1.36,0),elbow);lower(elbow,wrist);hand.position.copy(wrist)
    }
    body.rotation.y=.12*Math.sin(phase);hips.rotation.y=-body.rotation.y*.6;head.rotation.y=hair.rotation.y=.13
  }
}

export function dust(stage) {
  const {T,scene,retain}=stage
  const centers=[
    [410,461,79,46,40,.30],[426,418,76,29,23,.25],[458,401,77,24,22,.20],
    [465,461,73,49,32,.24],[661,412,75,41,50,.19],[697,459,67,60,32,.34],
    [838,467,63,56,49,.40],[867,472,62,80,46,.47],[920,492,61,90,59,.62],
    [975,501,55,91,58,.59],[1016,461,58,95,45,.46],[1054,396,68,69,57,.36],
    [1083,367,70,47,39,.24],[1122,400,72,49,39,.37],[1194,371,76,45,56,.27],
    [1216,332,79,42,36,.18],[1251,348,81,45,54,.24]]
  const objects=[]
  for(const [i,[x,y,d,rx,ry,density]] of centers.entries()){
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,
      uniforms:{clock:{value:0},seed:{value:i*1.871},strength:{value:density},lamp:{value:0},mode:{value:0}},
      vertexShader:`varying vec3 p;varying vec3 eye;
        void main(){p=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 p;varying vec3 eye;uniform float clock,seed,strength,lamp,mode;
        float hash(vec3 p){p=fract(p*.3183099+vec3(.12,.61,.84));p*=19.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
        void main(){vec3 ray=normalize(p-eye);float path=max(0.,-2.*dot(p,ray));float a=0.;
          for(int j=0;j<10;j++){vec3 q=p+(float(j)+.5)*.1*path*ray;
            float r=length(q);vec3 s=q*2.+vec3(seed-clock*.048,clock*.06,0.);
            s.x+=.51*sin(s.y*2.4+seed);s.y+=.36*cos(s.z*2.+seed);
            float h=noise3(s)*.7+.3*noise3(s*2.7);
            a+=smoothstep(.34,.69,h)*(1.-smoothstep(.42,1.,r))*.16*path;}
          vec3 c=vec3(.85,.58,.305)*(.97+.07*cos(lamp+seed));if(mode==1.)c=vec3(.6);
          if(mode==3.)c=vec3(.79,.19,.04);
          gl_FragColor=vec4(c,clamp(a*strength*2.9,0.,.79));
          #include <colorspace_fragment>
        }`})
    const m=new T.Mesh(new T.SphereGeometry(1,22,16),material)
    m.position.set((x-640)*d/1030,2-(y-stage.surface.cy)*d/1030,-d);m.scale.set(rx*d/1030,ry*d/1030,rx*d/1030*.78)
    scene.add(m);retain(m.geometry,material);objects.push(m)
  }
  return pose=>{for(const [i,m] of objects.entries()){
    m.visible=pose.pass!=='mesh'&&pose.intensity>0
    const {uniforms:u}=m.material;u.strength.value=centers[i][5]*pose.intensity;u.clock.value=pose.time;u.lamp.value=pose.light
    u.mode.value=['final','clay','mesh','ids','effects'].indexOf(pose.pass)
  }}
}
