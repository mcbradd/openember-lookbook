import {hullProfile} from './boat.js'
const vert = `
varying vec3 place;
uniform mat4 mirror;
varying vec4 refl;
void main() {
  vec4 p=modelMatrix*vec4(position,1.);
  place=p.xyz;
  refl=mirror*p;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const frag = `
uniform float clock, intensity;
uniform bool isolated;
uniform float shot;
uniform float turn;
uniform float mirrored;
uniform sampler2D reflection;
uniform sampler2D hullSdf;
uniform vec3 water;
uniform vec3 shadowWater;
uniform vec3 froth;
varying vec3 place;
varying vec4 refl;
float band(float x,float d,float width){return 1.-smoothstep(width*.48,width*.65,abs(x-d));}
float pulse(float x,float low,float high){return smoothstep(low,high,x);}
void main() {
  vec2 p=place.xz;float t=clock;
  vec2 v=vec2(p.x/1.27,p.y/2.20);
  float r=length(v),angle=atan(v.y,v.x);
  vec2 toward=normalize(cameraPosition.xz);
  vec2 across=vec2(toward.y,-toward.x);
  float along=dot(p,toward), transverse=dot(p,across);
  float chop=.9*sin(transverse*3.6+along*6.72+t*.74)+.57*cos(along*8.4-transverse*3.3);
  float rip=sin(along*28.+chop+sin(transverse*8.+t)*1.9+t*2.)*.37+sin(along*12.-transverse*4.-t*1.5)*.40+sin(p.x*7.+p.y*8.-t)*.2;
  float insideShadow=exp(-dot((p-vec2(.25,-.04))*vec2(.78,.54),(p-vec2(.25,-.04))*vec2(.78,.54))*1.1);
  vec3 color=mix(water,shadowWater,insideShadow*.91);
  float frothMask=0.;
  if(shot<1.5){
    float dist=texture2D(hullSdf,p/4.8+.5).r*3.-.7;
    float curl=.045*sin(angle*8.-t*.95)+.023*sin(angle*15.+t*1.35);
    float line=dist-.128-curl;
    float thickness=.162+.071*cos(angle*6.1+t*.5);
    float contact=1.-smoothstep(thickness*.59,thickness*.86,abs(line));
    float wave=dist-.40-.110*sin(angle*4.+t*.54)-.031*sin(angle*11.-t);
    float outer=(1.-smoothstep(.021,.035,abs(wave)))*smoothstep(-.35,.22,sin(angle*3.+t*.50));
    float farwave=dist-.66-.21*sin(angle*3.0-t*.4)-.05*cos(angle*9.+t*.89);
    float fringe=.102+.055*sin(angle*7.-t*.4);
    outer=max(outer,(1.-smoothstep(fringe*.74,fringe,abs(farwave)))*smoothstep(-.32,.25,cos(angle*3.4+t*.44)));
    float glint=(1.-smoothstep(.003,.009,abs(wave+.074)))*smoothstep(-.1,.7,sin(angle*9.+t*.79));
    vec2 casting=p-vec2(.48,.31);
    float shadowFalloff=exp(-dot(casting*vec2(.71,.51),casting*vec2(.71,.51))*.94);
    color=mix(color,shadowWater,.49*exp(-max(dist,0.)*3.2)+shadowFalloff*.32);
    color*=1.-.17*exp(-pow((line-.084)/.049,2.));
    frothMask=.18*contact+.15*glint;
    color*=.97+.04*sin(p.x*2.+p.y*2.4+t*.7);
  } else {
    color*=.24+2.1*pow(.5+.5*rip,2.65);
  }
  vec3 base=isolated?sRGBTransferEOTF(vec4(10.,18.,35.,255.)/255.).rgb:mix(water,shadowWater,insideShadow*.91);
  vec3 eye=normalize(cameraPosition-place);
  vec3 n=normalize(vec3(.055*cos(p.x*8.+sin(p.y*3.)+t),1.,.12*rip));
  vec2 uv=refl.xy/max(.01,refl.w)*.5+.5;
  if(mirrored>.5 && all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.)))) {
    vec3 reflectColor=texture2D(reflection,clamp(uv+vec2(n.x*.019,n.z*.059),.001,.999)).rgb;
    color=mix(color,reflectColor,shot>1.5?.075:.13);
  }
  if(shot>.5){
    // The reflected highlights spread along the local ripple normal, with
    // the direction tied to the camera and to the emitting lantern positions.
    float stripe=0.;
    if(shot<1.5){
      for(int i=0;i<3;i++){
        vec3 lamp=i==2?vec3(-.87,1.33,-.54):vec3(i==0?-.96:.97,1.65,.49);
        vec2 image=lamp.xz+eye.xz*lamp.y/max(.17,eye.y);
        float dx=length((p-image)*vec2(2.9,1.4));
        stripe=max(stripe,exp(-dx*dx*(i==2?.82:1.56)));
      }
    }
    float small=sin(along*15.+t*2.+2.65*sin(transverse*10.+along*4.+t)+.76*sin(transverse*23.+along*5.1));
    float spark=smoothstep(.49,.89,small+.32*rip)*smoothstep(.20,.84,stripe)*(.67+.33*sin(along*15.+t*.85));
    if(shot>1.5){
      // Bend the lantern image with overlapping wave fronts. Short crests
      // split into separate flecks as they travel through the light.
      float x=transverse-dot(vec2(1.69,.41),across);
      float swell=sin(along*6.1+t*.66)+.58*sin(along*13.7-t*.91);
      float phase=along*35.+swell*1.62+1.17*sin(x*16.+along*7.+t*1.24)
        +.61*sin(x*24.-along*11.+t*.91);
      float edge=x-.075*swell-.043*sin(along*22.-t*1.35);
      float width=.151+.067*sin(along*9.-t*.83);
      float reach=1.-smoothstep(.54,1.24,abs(edge)/width);
      float rough=sin(x*33.+along*24.+t)+.48*cos(x*47.-along*18.-t*.5);
      float crest=sin(phase)+.21*rough+.18*sin(along*17.+t*.61);
      spark=smoothstep(.54,.88,crest)*reach*smoothstep(-1.12,.05,rough+.74*swell);
    }
    color=mix(color,vec3(1.,.68,.24),clamp(spark*1.8,0.,1.));
  }
  color=mix(color,froth,frothMask*(shot<.5?.96:.80));
  gl_FragColor=vec4(max(vec3(0.),mix(base,color,intensity)),1.);
  #include <colorspace_fragment>
}`
function hash(i){return ((Math.sin(i*353.651+27.11)*39564.197)%1+1)%1}
export function buildWater(A,root,shot,outlineXZ){
  const {T,mesh,box,material,group,skin,cyl}=A, night=shot===1,close=shot===2
  const size=close?38:4.8
  let waterGeometry
  if(!close){
    const outline=new T.Shape()
    outlineXZ.forEach(([x,z],i)=>i?outline.lineTo(x,-z):outline.moveTo(x,-z))
    outline.closePath()
    const block=new T.ExtrudeGeometry(outline,{depth:.184,bevelThickness:.005,bevelSize:.005,bevelSegments:2,curveSegments:1})
    block.rotateX(-Math.PI/2)
    mesh(root,block,night?'#0b4864':'#2da3b1','water-base',[0,-.193,0])
    waterGeometry=new T.ShapeGeometry(outline)
  } else waterGeometry=new T.PlaneGeometry(size,size)
  const sdfSize=192,data=new Uint8Array(sdfSize*sdfSize)
  const outline=[]
  for(const side of [-1,1])for(let j=0;j<64;j++){
    const z=-2.39+4.64*(side===1?j:63-j)/63
    outline.push([side*hullProfile(z)[0]*.80,z*.82])
  }
  for(let j=0;j<sdfSize;j++)for(let i=0;i<sdfSize;i++){
    const x=((i+.5)/sdfSize-.5)*4.8,z=((j+.5)/sdfSize-.5)*4.8
    let dist=9
    for(let k=0;k<outline.length;k++){
      const a=outline[k],b=outline[(k+1)%outline.length],dx=b[0]-a[0],dz=b[1]-a[1]
      const u=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz+1e-10)))
      dist=Math.min(dist,(x-a[0]-u*dx)**2+(z-a[1]-u*dz)**2)
    }
    const inside=z>=-2.39*.82&&z<=2.25*.82&&Math.abs(x)<hullProfile(z/.82)[0]*.80
    data[j*sdfSize+i]=Math.round(Math.min(1,Math.max(0,(Math.sqrt(dist)*(inside?-1:1)+.7)/3))*255)
  }
  const sdf=new T.DataTexture(data,sdfSize,sdfSize,T.RedFormat)
  sdf.magFilter=T.LinearFilter;sdf.minFilter=T.LinearFilter;sdf.needsUpdate=true;A.resources.add(sdf)
  const m=new T.ShaderMaterial({uniforms:{
    intensity:{value:1},isolated:{value:false},clock:{value:0},shot:{value:shot},turn:{value:0},mirrored:{value:0},
    mirror:{value:new T.Matrix4()},reflection:{value:null},hullSdf:{value:sdf},
    water:{value:new T.Color(close?'#074a82':night?'#155674':'#64c8c9')},
    shadowWater:{value:new T.Color(close?'#062755':night?'#083651':'#148ca1')},
    froth:{value:new T.Color(night?'#b9cfe2':'#f2fbf6')}
  },vertexShader:vert,fragmentShader:frag})
  A.resources.add(m)
  const surface=mesh(root,waterGeometry,m,'water',[0,.001,0])
  surface.rotation.x=-Math.PI/2
  surface.castShadow=false
  return {m,surface}
}
export function buildWeather(A,root,shot) {
  const {T,group,vec,egg,rope,mesh,skin}=A
  const fx=group(root,'Weather')
  fx.userData.animated=true
  if(shot===2) {
    // Volumetric steam on both hot dishes. Each band expands and curls with age.
    const strands=[]
    for(let i=0;i<3;i++){
      const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
        uniforms:{weight:{value:.18}},
        vertexShader:`
          attribute float vaporHeight;varying vec3 radial;varying vec3 point;varying float h;
          void main(){vec4 p=modelMatrix*vec4(position,1.);point=p.xyz;radial=mat3(modelMatrix)*normal;
            h=vaporHeight;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader:`
          uniform float weight;varying vec3 radial;varying vec3 point;varying float h;
          void main(){
            float facing=abs(dot(normalize(radial),normalize(cameraPosition-point)));
            float alpha=weight*pow(facing,1.5)*smoothstep(0.,.09,h)*(1.-smoothstep(.61,1.,h));
            gl_FragColor=vec4(1.,.84,.62,alpha);
            #include <colorspace_fragment>
          }`})
      A.resources.add(mat)
      const rings=22,sides=10,pts=new Float32Array(rings*sides*3),ids=[],radial=[],height=[]
      for(let h=1;h<rings;h++)for(let j=0;j<sides;j++){
        const k=h*sides+j,prev=h*sides+(j+1)%sides
        ids.push(k,prev,k-sides,prev,prev-sides,k-sides)
      }
      for(let h=0;h<rings;h++)for(let j=0;j<sides;j++){
        radial.push(Math.sin(j/sides*Math.PI*2),0,Math.cos(j/sides*Math.PI*2));height.push(h/(rings-1))
      }
      const geo=new T.BufferGeometry();geo.setIndex(ids);geo.setAttribute('position',new T.BufferAttribute(pts,3))
      geo.setAttribute('normal',new T.Float32BufferAttribute(radial,3));geo.setAttribute('vaporHeight',new T.Float32BufferAttribute(height,1))
      const steam=mesh(fx,geo,mat,'steam')
      steam.frustumCulled=false;steam.castShadow=false;steam.receiveShadow=false
      strands.push({steam,mat,pts,rings,sides,x:[-.556,.188,-.188][i],z:[.357,.355,.330][i],i})
    }
    return (time,intensity)=>{
      for(const {steam,mat,pts,rings,sides,x,z,i} of strands){
        for(let h=0;h<rings;h++){
          const u=h/(rings-1),phase=u*8-time*2.8+i
          const xx=x+Math.sin(phase)*.055*u+u*.035
          const zz=z+Math.cos(phase*.83)*.038*u
          const rr=(.012+.021*u)*Math.sin(Math.PI*u)**.6
          for(let j=0;j<sides;j++){
            const a=j/sides*Math.PI*2,k=(h*sides+j)*3
            pts[k]=xx+Math.sin(a)*rr;pts[k+1]=1.15+u*(.32+.080*Math.sin(time+i))
            pts[k+2]=zz+Math.cos(a)*rr
          }
        }
        steam.geometry.attributes.position.needsUpdate=true
        mat.uniforms.weight.value=intensity*(i===2?.038:.21)*(.75+.25*Math.sin(time*1.8+i))
      }
    }
  }
  // Fish is a true volume just below a transparent foreground ripple.
  const fish=group(fx,'fish')
  egg(fish,[0,0,0],[.092,.067,.175],shot?'#16394f':'#204e58','fish',12,'facet')
  egg(fish,[0,-.023,.037],[.089,.051,.14],shot?'#476477':'#a7b949','fish',12,'facet')
  for(const s of [-1,1]){
    egg(fish,[s*.067,.034,.087],[.026,.028,.029],'#d5c879','fish',10)
    egg(fish,[s*.082,.044,.092],[.014,.016,.017],'#162c37','fish',8)
    const fin=egg(fish,[s*.102,-.002,-.039],[.049,.012,.063],'#205766','fish',8,'facet');fin.rotation.y=s*.58
  }
  const tail=skin(fish,[[-.006,0,-.115],[0,.083,-.239],[.045,.011,-.219],[0,-.067,-.248],[-.041,.014,-.217]],
    [0,1,2,0,2,3,0,3,4,0,4,1,1,4,2,2,4,3],'#204959','fish',true)
  tail.material.side=T.DoubleSide
  A.batch(fish)
  if(shot===0)return time=>{
    const p=time/5
    fish.position.set(-1.49-.37*Math.sin(p*Math.PI),.048,.77+p*1.23)
    fish.scale.setScalar(1.18);fish.rotation.y=-2.05+p*2.57;fish.rotation.z=.08*Math.sin(time*4)
  }
  // A deterministic impact schedule drives both falling streaks and the
  // expanding crown or ring at their landing surface.
  const count=146, splashCount=65
  const dropM=new T.MeshBasicMaterial({color:'#c5d9ef',transparent:true,opacity:.37,depthWrite:false})
  const splashM=new T.MeshBasicMaterial({color:'#bfd9ea',transparent:true,opacity:.72,depthWrite:false})
  A.resources.add(dropM);A.resources.add(splashM)
  const g=new T.SphereGeometry(1,7,6);g.scale(1,.5,1)
  const ringG=new T.SphereGeometry(1,16,8)
  ringG.scale(1,1,.18)
  const jetG=new T.TubeGeometry(new T.QuadraticBezierCurve3(vec(0,0,0),vec(.42,.95,0),vec(1,.66,0)),6,.047,5,false)
  A.resources.add(jetG)
  A.resources.add(g);A.resources.add(ringG)
  function instances(geo,mat,n){
    const obj=new T.InstancedMesh(geo,mat,n)
    obj.frustumCulled=false;obj.userData.kind='rain';fx.add(obj)
    return obj
  }
  const drops=instances(g,dropM,count),rings=instances(ringG,splashM,splashCount)
  const splashes=instances(jetG,splashM,splashCount*3)
  const beads=instances(g,splashM,splashCount*3)
  const q=new T.Quaternion(),o=new T.Object3D(),up=vec(0,1,0)
  const direction=vec(.18,1,.16).normalize()
  const records=Array.from({length:count},(_,i)=>{
    const dock=i>=31&&i<45
    const x=dock?-2.02+hash(i*5+1)*.69:(hash(i*5+1)-.5)*(i<31?2.0:4.7)
    const z=dock?-.87+hash(i*5+2)*.63:(hash(i*5+2)-.5)*(i<31?1.83:4.7)-(i<31?.51:0)
    const roof=Math.abs(x)<1.06 && Math.abs(z+.51)<1.03
    const y=dock?.448+(x+2.08)*.37:roof?2.735-.64*Math.abs(z+.51): Math.abs(x)<1.02 && z>.42 && z<1.81?.61:.009
    return {x,z,y,roof,dock,period:.43+hash(i*5+3)*.35,offset:hash(i*5+4),len:.19+.48*hash(i*5+5)}
  })
  return (time,intensity)=>{
    dropM.opacity=.37*intensity
    splashM.opacity=.72*intensity
    fish.position.set(-1.59-.09*Math.sin(time*1.7),.04,1.13+.17*Math.sin(time))
    fish.rotation.y=-1.34+.26*Math.sin(time)
    for(let i=0;i<count;i++){
      const {x,z,y,roof,dock,period,offset,len}=records[i]
      const phase=(time/period+offset)%1
      const h=(1-phase)*3.6
      o.position.set(x+.18*h,y+h+len*.5,z+.16*h)
      o.scale.set(.0095,len,.0095);o.quaternion.setFromUnitVectors(up,direction);o.updateMatrix()
      drops.setMatrixAt(i,o.matrix)
      if(i>=splashCount)continue
      const age=phase*period
      const r=age<.25?.014+.275*age:.00001
      o.position.set(x,y+.006,z)
      o.rotation.set(-Math.PI/2+(roof?(z>-.51?.56:-.56):0),0,dock?.35:0)
      o.scale.set(r,r,r*.55);o.updateMatrix();rings.setMatrixAt(i,o.matrix)
      for(let j=0;j<3;j++){
        const a=j*2.10+offset*4
        const ht=age<.25?Math.max(0,age*1.45-5.8*age*age):0
        o.position.set(x+Math.cos(a)*age*.12,y+.006,z-Math.sin(a)*age*.12)
        o.rotation.set(0,a,0);o.scale.set(ht*.88+.00001,ht*1.83+.00001,ht+.00001)
        o.updateMatrix();splashes.setMatrixAt(i*3+j,o.matrix)
        o.position.x+=Math.cos(a)*ht*.95;o.position.y+=ht*1.26;o.position.z-=Math.sin(a)*ht*.95
        o.scale.set(ht*.10+.00001,ht*.24+.00001,ht*.10+.00001);o.updateMatrix()
        beads.setMatrixAt(i*3+j,o.matrix)
      }
    }
    for(const obj of [rings,drops,splashes,beads])obj.instanceMatrix.needsUpdate=true
  }
}

