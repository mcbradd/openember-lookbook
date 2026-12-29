import {optics} from './orrery-optics.js?v=1'

// Closed, turned profiles in the local XY plane. Each corner is a real
// change in slope so the narrow bevels catch light independently.
const tau = 2*Math.PI
const origin = [0,0,0]
const zAxis = [0,0,1]
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a]
const unit = v => v.map(x=>x/Math.hypot(...v))
const add = (a,b,t=1) => a.map((x,i)=>x+t*b[i])
const radial = angle => [Math.cos(angle),Math.sin(angle),0]
const bezel = 0, meridian = 1, ecliptic = 2, rail = 3, carriage = 4, solar = 5, lunar = 6, support = 7
const brass = 0, gold = 1, bronze = 2, enamel = 3, ruby = 4, dial = 5, scale = 6, steel = 7

function makeInstrument(){
  const data = [],indices=[]
  function pointIndex(v){
    const index=data.length/8
    data.push(...v)
    return index
  }
  function triangle(a,b,c){
    indices.push(a,b,c)
  }
  function turnProfile(part,material,profile,steps=192,center=origin,axis=zAxis,start=0,sweep=tau,closed=true){
    const u = unit(cross(Math.abs(axis[1])>.9?zAxis:[0,1,0],axis))
    const v = cross(axis,u)
    const directions = Array.from({length:steps+1},(_,i)=>{
      const angle = start+sweep*i/steps
      return add(u.map(x=>x*Math.cos(angle)),v,Math.sin(angle))
    })
    for(let j=0;j<profile.length-(closed?0:1);j++){
      const [r,h] = profile[j]
      const [s,k] = profile[(j+1)%profile.length]
      const normal = unit([k-h,r-s])
      function point(dir,radius,height){
        const p = add(add(center,axis,height),dir,radius)
        return pointIndex([...p,...add(dir.map(x=>x*normal[0]),axis,normal[1]),part,material])
      }
      // Share only within a smooth strip. Each bevel and the final seam
      // keep their own normals, material, joint and endpoint coordinates.
      let a=point(directions[0],r,h),d=point(directions[0],s,k)
      for(let i=0;i<steps;i++){
        const b = point(directions[i+1],r,h)
        const c = point(directions[i+1],s,k)
        if(r) triangle(a,b,c)
        if(s) triangle(a,c,d)
        a=b
        d=c
      }
    }
  }
  function rim(part,material,inner,outer,front,back,bevel=.003,steps=256){
    turnProfile(part,material,[
      [inner,back+bevel],[inner+bevel,back],[outer-bevel,back],[outer,back+bevel],
      [outer,front-bevel],[outer-bevel,front],[inner+bevel,front],[inner,front-bevel]
    ],steps)
  }
  function shaft(part,material,center,axis,r,a,b,steps=20){
    const bevel = Math.min(r*.18,(b-a)*.2)
    turnProfile(part,material,[[0,a],[r-bevel,a],[r,a+bevel],[r,b-bevel],[r-bevel,b],[0,b]],steps,center,axis,0,tau,false)
  }
  function bearing(part,center,axis,r){
    const collar = [[0,-.4],[1,-.4],[1.1,-.26],[1.1,.12],[.96,.24],[.92,.42],[.76,.56],[0,.56]]
    turnProfile(part,bronze,collar.map(([x,y])=>[x*r,y*r]),24,center,axis,0,tau,false)
    shaft(part,gold,center,axis,.94*r,.12*r,.37*r)
    shaft(part,enamel,center,axis,.77*r,.37*r,.63*r)
    turnProfile(part,ruby,[[.57,.62],[.52,.77],[.35,.91],[0,.98]].map(([x,y])=>[x*r,y*r]),20,center,axis,0,tau,false)
  }
  function teeth(part,r,count,width,thickness){
    for(let i=0;i<count;i++){
      const a = i*tau/count
      const span = tau/count*.55
      turnProfile(part,bronze,[[r-.002,-thickness],[r+width,-thickness],[r+width,thickness],[r-.002,thickness]],1,origin,zAxis,a,span)
      for(const side of [0,1]){
        const dir = radial(a+side*span)
        const normal = cross(zAxis,dir).map(x=>x*(side?1:-1))
        const corners = [[r,-thickness],[r+width,-thickness],[r+width,thickness],[r,thickness]].map(([s,h])=>
          pointIndex([...add(add(origin,dir,s),zAxis,h),...normal,part,bronze]))
        triangle(corners[0],corners[1],corners[2])
        triangle(corners[0],corners[2],corners[3])
      }
    }
  }
  rim(bezel,bronze,.855,1,.044,-.05,.008,384)
  rim(bezel,dial,.87,.983,.054,.04,.003,384)
  rim(bezel,gold,.855,.868,.058,.036,.003,384)
  rim(bezel,gold,.985,1,.057,.034,.004,384)
  rim(bezel,bronze,.975,.983,.055,.052,.001,384)
  rim(bezel,gold,.855,.863,-.037,-.056,.002,384)
  for(let i=0;i<24;i++){
    const d = radial(i*tau/24)
    if(i%6){
      const c = add(origin,d,.926)
      shaft(bezel,bronze,c,zAxis,.012,.052,.058)
      shaft(bezel,gold,c,zAxis,.008,.057,.061)
      shaft(bezel,enamel,c,zAxis,.003,.060,.062)
    }else{
      shaft(bezel,bronze,origin,d,.019,.821,1.048)
      shaft(bezel,gold,origin,d,.041,.992,1.027)
      shaft(bezel,bronze,origin,d,.033,1.025,1.038)
      shaft(bezel,gold,origin,d,.021,1.037,1.064)
      bearing(bezel,add(add(origin,d,.927),zAxis,.063),zAxis,.029)
      bearing(bezel,add(origin,d,.844),d.map(x=>-x),.021)
    }
  }
  // The meridian pivots sit on the stationary dial at 34 degrees from vertical.
  for(const sign of [-1,1]){
    const axis = radial(2.165+(sign<0?Math.PI:0))
    shaft(bezel,steel,origin,axis,.014,.801,.938)
    bearing(bezel,add(add(origin,axis,.909),zAxis,.06),zAxis,.036)
    shaft(meridian,bronze,origin,[sign,0,0],.028,.799,.855)
    shaft(meridian,gold,origin,[sign,0,0],.031,.832,.843)
  }
  rim(meridian,scale,.8,.839,.025,-.025,.004)
  rim(meridian,gold,.8,.807,.028,.021,.002)
  rim(meridian,gold,.8,.807,-.021,-.028,.002)
  rim(meridian,bronze,.834,.84,.026,-.026,.002)
  rim(ecliptic,scale,.73,.772,.019,-.019,.004)
  rim(ecliptic,gold,.73,.737,.022,-.022,.002)
  teeth(ecliptic,.772,192,.011,.013)
  for(const sign of [-1,1]){
    const axis = [sign,0,0]
    shaft(ecliptic,steel,origin,axis,.012,.745,.812)
    shaft(ecliptic,gold,origin,axis,.019,.773,.791)
    bearing(ecliptic,add(origin,axis,.793),axis,.024)
    shaft(support,steel,origin,axis,.009,.672,.742)
    shaft(support,gold,origin,axis,.015,.691,.715)
    bearing(support,add(origin,axis,.716),axis,.017)
  }
  rim(rail,bronze,.646,.666,.009,-.009,.002)
  rim(rail,gold,.656,.667,.011,.007,.001)
  rim(rail,gold,.656,.667,-.007,-.011,.001)
  shaft(carriage,bronze,[.56,0,0],unit([.064,0,.126]),.008,.05,.142)
  shaft(carriage,gold,[.56,0,0],unit([.064,0,.126]),.013,.095,.108)
  shaft(carriage,steel,[.624,0,.126],[1,0,0],.007,.008,.024)
  bearing(carriage,[.624,0,.132],zAxis,.018)
  bearing(carriage,[.624,0,.115],[0,0,-1],.018)
  // Fine tension wires run along chords, outside the stellar surface.
  for(const side of [-1,1]){
    shaft(meridian,gold,[0,side*.795,0],[1,0,0],.002,-.167,.167,10)
    for(const x of [-.167,.167]) bearing(meridian,[x,side*.795,.023],zAxis,.009)
  }
  const cradle = [[.988,-.049],[1.05,-.049],[1.061,-.041],[1.061,.041],[1.05,.049],[.988,.049]]
  turnProfile(bezel,bronze,cradle,96,origin,zAxis,-2.12,1.1)
  turnProfile(bezel,gold,[[1.048,.048],[1.06,.041],[1.063,.046],[1.052,.054]],96,origin,zAxis,-2.12,1.1)
  const vertical = [0,1,0]
  const base = [
    [0,-1.42],[.625,-1.42],[.625,-1.39],[.61,-1.38],[.57,-1.375],[.57,-1.35],
    [.515,-1.345],[.495,-1.324],[.46,-1.304],[.41,-1.295],[.31,-1.287],
    [.245,-1.27],[.194,-1.246],[.153,-1.215],[.127,-1.18],[.114,-1.14],
    [.116,-1.125],[.128,-1.119],[.128,-1.095],[.12,-1.09],[.072,-1.086],
    [.069,-1.054],[.088,-1.048],[.088,-1.008],[0,-1.008]
  ]
  turnProfile(bezel,brass,base,224,origin,vertical,0,tau,false)
  for(const [r,y,h] of [[.128,-1.12,.02],[.078,-1.083,.015],[.515,-1.346,.011],[.611,-1.39,.008]]){
    shaft(bezel,gold,origin,vertical,r,y,y+h,160)
  }
  for(let i=0;i<12;i++) bearing(bezel,add([0,-1.354,0],[Math.cos(i*tau/12),0,Math.sin(i*tau/12)],.545),vertical,.025)
  for(const [part,r] of [[solar,.285],[lunar,.07]]){
    const profile = Array.from({length:97},(_,i)=>[r*Math.sin(i*Math.PI/96),-r*Math.cos(i*Math.PI/96)])
    turnProfile(part,enamel,profile,144,origin,zAxis,0,tau,false)
  }
  return {vertices:new Float32Array(data),indices:new Uint32Array(indices)}
}
const vertex = optics + `
layout(location=0) in vec3 localPoint;
layout(location=1) in vec3 localNormal;
layout(location=2) in vec2 partMaterial;
out vec3 world, normal, local, bary;
out float face;
flat out int part, material;
mat3 axisFrame(vec3 axis, vec3 perpendicular){
  vec3 forward=normalize(cross(axis,perpendicular));
  return mat3(axis,cross(forward,axis),forward);
}
mat3 spin(float angle){
  return mat3(1.,0.,0.,0.,cos(angle),sin(angle),0.,-sin(angle),cos(angle));
}
void main(){
  part=int(partMaterial.x);
  material=int(partMaterial.y);
  local=localPoint;
  mat3 frame=mat3(1.);
  vec3 offset=vec3(0.);
  if(part==1 || part==2 || part==7){
    vec3 axis=vec3(cos(2.165),sin(2.165),0.);
    float travel=amount/.65;
    mat3 first=axisFrame(axis,vec3(-.19,-.128,.97));
    // Keep the travel control responsive at the resting pose.
    float bias=.45*(amount-.65);
    mat3 meridian=first*spin(travel*(.52*sin(phase())+.34*pushIn())+bias);
    frame=meridian;
    if(part!=1){
      vec3 secondNormal=normalize(vec3(-.46,.8,.46));
      vec3 pivot=normalize(cross(first[2],secondNormal));
      mat3 initial=axisFrame(pivot,cross(secondNormal,pivot));
      mat3 second=meridian*transpose(first)*initial*spin(travel*(.46*sin(phase())+.96*pushIn()));
      frame=second;
      if(part==7){
        vec3 plane=normalize(cross(moonStart(),moonTangent()));
        // Intersect the offset orbit rail with the moving ecliptic plane.
        vec3 tangent=normalize(cross(plane,second[2]));
        vec3 radial=cross(second[2],tangent);
        float rise=.126/dot(radial,plane);
        float side=localPoint.x<0.?-1.:1.;
        vec3 joint=normalize(radial*rise+tangent*side*sqrt(.656*.656+.126*.126-rise*rise));
        frame=axisFrame(joint*side,cross(plane,joint*side));
      }
    }
  }
  if(part==3){
    frame=axisFrame(normalize(moonStart()),moonTangent());
    offset=frame[2]*.126;
  }
  if(part==4) frame=axisFrame(normalize(moonCenter()),cross(cross(moonStart(),moonTangent()),moonCenter()));
  if(part==6) offset=moonCenter();
  normal=frame*localNormal;
  face=abs(localNormal.z);
  world=frame*localPoint+offset;
  int index=gl_VertexID%3;
  bary=vec3(index==0,index==1,index==2);
  gl_Position=project(world);
}
`

const fragment = optics + `
in vec3 world, normal, local, bary;
in float face;
flat in int part, material;
out vec4 color;

float numeral(vec2 p,int value){
  const int masks[10]=int[10](63,6,91,79,102,109,125,7,127,111);
  float d=1.;
  for(int j=0;j<7;j++){
    if((masks[value]&(1<<j))==0)continue;
    bool horizontal=j==0||j==3||j==6;
    vec2 center=horizontal?vec2(0.,j==0?.8:j==3?-.8:0.):
      vec2(j==1||j==2?.4:-.4,j==1||j==5?.4:-.4);
    vec2 q=abs(p-center);
    if(!horizontal)q=q.yx;
    d=min(d,max(q.x-.3, q.y-.07));
  }
  return d;
}

float engraving(){
  bool outer=material==5;
  float r=length(local.xy);
  float arc=atan(local.y,local.x)/TAU;
  float along=arc*(outer?360.:144.);
  float divisions=outer?10.:6.;
  float tick=abs(fract(along+.5)-.5);
  float major=abs(fract(along/divisions+.5)-.5);
  float lengthTick=outer?(major<.01?.039:.021): (major<.01?.017:.010);
  float dist=max(tick-.105,(outer?.973:part==1?.831:.766)-lengthTick-r);
  float blur=clamp(fwidth(along)*.54,.015,.5);
  float marks=1.-smoothstep(-blur,blur,dist);
  if(outer){
    float a=arc*36.;
    float index=mod(floor(a+.5),36.);
    vec2 q=vec2((fract(a+.5)-.5)*11.,(r-.898)*95.);
    float number=numeral(q-vec2(.61,0.),int(mod(index,10.)));
    if(index>=10.)number=min(number,numeral(q+vec2(.61,0.),int(index/10.)));
    marks=max(marks,1.-smoothstep(-.14,.14,number));
  }
  return marks*smoothstep(.83,.99,face);
}

vec3 sunSurface(vec3 N,vec3 V){
  float t=phase();
  vec3 p=local/.285;
  p.xz=turn(t)*p.xz;
  vec3 motion=vec3(cos(t),sin(t),sin(2.*t));
  vec3 flow=vec3(cloud(p*3.+motion),cloud(p*3.+19.-motion),cloud(p*3.+42.+motion.yzx));
  vec3 q=7.*p+6.*flow;
  float a=cloud(q+2.*motion);
  float b=cloud(q.zxy*1.9+motion.yxz);
  float c=cloud(q*4.5-2.*motion);
  float heat=.56*a+.29*b+.15*c;
  float veins=exp(-abs(heat-.515)*34.);
  float fire=smoothstep(.46,.665,heat);
  float detail=cloud(q*8.+3.*motion);
  float intensity=fire+.53*veins+.13*smoothstep(.45,.68,detail);
  vec3 emission=mix(vec3(.35,.018,.001),vec3(3.8,.57,.023),intensity);
  emission+=vec3(2.4,2.6,1.64)*smoothstep(.55,1.,intensity);
  float limb=1.-sat(dot(N,V));
  emission+=vec3(1.6,.46,.04)*pow(limb,3.);
  return emission*(.55+.69*energy+.37*burst());
}

vec3 moonSurface(vec3 N,vec3 V){
  vec3 p=local/.07;
  p.xy=turn(phase())*p.xy;
  float terrain=cloud(6.*p+12.);
  float land=cloud(24.*p+terrain*9.);
  float cirrus=smoothstep(.53,.7,cloud(12.*p+7.*land));
  float lit=dot(N,-normalize(moonCenter()));
  float rim=pow(1.-sat(dot(N,V)),4.5);
  vec3 rock=mix(vec3(.006,.035,.16),vec3(.055,.18,.46),smoothstep(.36,.62,terrain));
  rock+=vec3(.13,.26,.52)*cirrus;
  float key=sat(dot(N,normalize(vec3(-.55,.73,.4))));
  float night=smoothstep(-.92,.05,lit);
  vec3 blue=rock*(.014+.13*key+.76*night*key)+vec3(.014,.09,.4)*night*key;
  blue+=vec3(.025,.35,1.3)*rim;
  vec3 flame=vec3(.94,.28,.07)*(.45+.78*cirrus+.61*land);
  float edge=smoothstep(.65,.95,rim);
  return blue+flame*(smoothstep(.02,.95,lit)+.89*edge)*(.65+energy*.57);
}

vec3 metalSurface(vec3 N,vec3 V){
  vec3 key=normalize(vec3(-1.02+steering*.65,.75,.54));
  vec3 reflected=reflect(-V,N);
  float radius=length(world);
  vec3 sun=-world/radius;
  float shadow=smoothstep(.074,.18,length(cross(world,normalize(moonCenter()))));
  float occult=mix(.27,1.,max(shadow,step(dot(world,moonCenter()),.31)));
  float glow=(.36+energy*.86+.53*burst())*occult/(.35+radius*radius);
  vec3 albedo=vec3(.54,.32,.095);
  if(material==1)albedo=vec3(.83,.58,.21);
  if(material==2)albedo=vec3(.25,.105,.034);
  if(material==3)albedo=vec3(.018,.012,.011);
  if(material==4)albedo=vec3(.21,.018,.008);
  if(material==7)albedo=vec3(.125,.13,.145);
  float grain=cloud(local*104.);
  float patina=cloud(local*11.+5.);
  float abrasion=cloud(local*380.);
  float turned=n(vec3(length(local.xy)*1300.,local.z*140.,patina*4.));
  float oxidation=smoothstep(.56,.78,patina+.12*(grain-.5));
  float roughness=sat(.06+grain*.32+oxidation*.38);
  float flecks=1.-smoothstep(.32,.55,abrasion);
  albedo*=.73+.28*grain+.08*turned;
  if(material!=3 && material!=4){
    albedo=mix(albedo,vec3(.024,.065,.057),oxidation*.74);
    albedo*=1.-.19*flecks;
  }
  float cuts=0.;
  if(material==5 || material==6)cuts=engraving();
  float occlusion=1.;
  if(part==0 && radius>.85 && radius<1.01){
    float r=length(local.xy);
    float nearLip=min(abs(r-.87),abs(r-.982));
    occlusion=.6+.4*smoothstep(.0,.018,nearLip);
    float rivet=abs(fract(atan(local.y,local.x)*24./TAU+.5)-.5);
    occlusion*=.49+.51*smoothstep(.013,.045,length(vec2(rivet*.24,r-.927)));
  }
  vec3 window=vec3(.67,.84,.91);
  vec3 ambient=vec3(.037,.039,.045)+vec3(.081,.064,.043)*sat(N.y);
  vec3 warm=vec3(1.,.21,.025)*glow;
  vec3 diffuse=ambient+window*.39*sat(dot(key,N))+warm*sat(dot(N,sun));
  float shine=mix(210.,18.,roughness);
  float spec=pow(sat(dot(reflected,key)),shine);
  float fill=pow(sat(dot(reflected,normalize(vec3(.84,.43,-.16)))),shine*.54);
  float streak=exp(-abs(reflected.x+.42)*12.)*smoothstep(-.18,.23,reflected.y);
  vec3 reflectedWindow=normalize(vec3(-.51+.46*(steering-.5),.48,-.73));
  float arch=pow(sat(dot(reflected,reflectedWindow)),13.);
  float band=exp(-sq((reflected.x+.42)/.23))*smoothstep(-.24,.04,reflected.y);
  float topEdge=pow(sat(dot(reflected,normalize(vec3(-.44,.88,.15)))),33.);
  float baseLight=pow(sat(dot(reflected,normalize(vec3(-.22,.45,.89)))),35.);
  float bounce=pow(sat(dot(reflected,normalize(vec3(-.57,.54,.65)))),15.);
  vec3 highlight=window*(spec*4.3+streak*.4+fill*.7+arch*2.8+band*.46+topEdge*2.6);
  highlight+=vec3(1.,.9,.7)*(baseLight*2.8+bounce*1.65);
  highlight*=1.-.55*oxidation;
  highlight+=warm*(2.4*pow(sat(dot(reflected,sun)),shine*.24)+.29*pow(1.-sat(dot(V,N)),4.));
  vec3 result=albedo*(diffuse+highlight)+highlight*.17*albedo.r;
  if(material==3 || material==4)result+=highlight*.46;
  return result*occlusion*(1.-.88*cuts);
}

void main(){
  vec3 V=normalize(eye()-world);
  vec3 N=normalize(normal);
  if(part==5 || part==6)N=normalize(local);
  if(pass==4){
    vec3 edges=smoothstep(vec3(0.),max(vec3(.0001),fwidth(bary))*.72,bary);
    float d=min(edges.x,min(edges.y,edges.z));
    vec3 ink=vec3(.05,.54,.79);
    color=vec4(film(mix(ink,vec3(.006,.024,.033)*(.6+sat(dot(N,V))),d)),1.);
    return;
  }
  vec3 linear;
  if(before()){
    vec3 key=normalize(vec3(-.45,.7,.63));
    float light=.17+.56*sat(dot(N,key))+.21*sat(dot(N,V));
    linear=vec3(.56,.545,.51)*light;
  }else if(part==5){
    linear=sunSurface(N,V);
  }else if(pass==2){
    linear=vec3(0.);
  }else if(part==6){
    linear=moonSurface(N,V);
  }else{
    linear=metalSurface(N,V);
  }
  color=vec4(film(linear),1.);
}
`

function buildInstrument(gl){
  function bind(vertices){
    const vao=gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
    for(const [index,components,offset] of [[0,3,0],[1,3,12],[2,2,24]]){
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index,components,gl.FLOAT,false,32,offset)
    }
    return vao
  }
  let {vertices,indices}=makeInstrument()
  const count=indices.length
  const solid=bind(vertices)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  let wire
  return pass=>{
    if(pass===4){
      if(!wire){
        // Only Mesh needs gl_VertexID to enumerate individual corners.
        const expanded=new Float32Array(count*8)
        for(let i=0;i<count;i++){
          const start=indices[i]*8
          for(let j=0;j<8;j++)expanded[8*i+j]=vertices[start+j]
        }
        wire=bind(expanded)
        vertices=indices=null
      }
      gl.bindVertexArray(wire)
      gl.drawArrays(gl.TRIANGLES,0,count)
    }else{
      gl.bindVertexArray(solid)
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
    }
  }
}

const meshes=new WeakMap()
function draw(gl,small,pass){
  if(!meshes.has(gl)){
    meshes.set(gl,buildInstrument(gl))
    gl.canvas.addEventListener('webglcontextlost',()=>meshes.delete(gl),{once:true})
  }
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LESS)
  meshes.get(gl)(pass)
  gl.bindVertexArray(null)
}

export const instrument=[{vertex,fragment,draw}]
