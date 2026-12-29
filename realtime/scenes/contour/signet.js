import {cutEmerald} from './emerald.js'
/** Crown, girdle and pavilion are independent closed optical and metal volumes. */
export function makeSignet(ctx, parent, variant) {
  const {T, add} = ctx
  const body = new T.Group()
  parent.add(body)
  const material = engraved => new T.ShaderMaterial({
    uniforms:{lamp:ctx.lamp,level:ctx.level,isolated:ctx.isolated,dim:{value:1},relief:{value:ctx.chasing},engraved:{value:engraved}},
    side:T.DoubleSide,
    vertexShader:`varying vec3 P;varying vec3 N;varying vec2 st;
      void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normalize(transpose(mat3(viewMatrix))*normalMatrix*normal);
        st=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float lamp;uniform float level;uniform float isolated;uniform float dim;uniform float engraved;uniform sampler2D relief;
      varying vec3 P;varying vec3 N;varying vec2 st;
      vec3 studio(vec3 d){d.xz=mat2(cos(lamp),-sin(lamp),sin(lamp),cos(lamp))*d.xz;
        float panel=smoothstep(.11,.30,d.y+.38*d.x)*smoothstep(-.34,-.04,-d.x+.50*d.z);
        float stripe=exp(-7.*abs(d.x+.40*d.z+.22))*smoothstep(-.4,.3,d.y);
        float rim=exp(-12.*abs(d.x+.58*d.y-.72))*smoothstep(-.4,.25,d.z);
        return vec3(.012,.013,.014)+vec3(1.6,1.45,1.22)*panel+vec3(2.6,2.2,1.95)*stripe+vec3(1.3)*rim+vec3(.13,.095,.052)*max(0.,-d.y);}
      void main(){vec3 n=normalize(N);vec3 v=normalize(cameraPosition-P);vec3 d=reflect(-v,n);
        vec3 reliefSample=texture2D(relief,st).rgb;
        float scratches=.91+.09*sin(391.*st.x+4.*sin(19.*st.y)+3.*sin(81.*st.x))*sin(1700.*st.y+.5*sin(st.x*34.));
        float recess=mix(1.,mix(.23,1.8,smoothstep(.08,.91,reliefSample.r)),engraved*reliefSample.b);
        vec3 base=vec3(.053,.022,.006)*(1.-isolated);
        vec3 color=(studio(d)*vec3(1.,.635,.231)*level+base)*(.91+.09*max(0.,n.y))*scratches*recess;
        gl_FragColor=vec4(max(vec3(0),color*dim),1.);
        #include <colorspace_fragment>
      }`
  })
  const gold=material(0),chased=material(1)
  const group=new T.Group();body.add(group)
  function surface(name,nu,nv,fn,mat){
    const p=[],uv=[],inds=[]
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){p.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv)}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const a=i*(nv+1)+j,b=a+nv+1
      inds.push(a,b,a+1,b,b+1,a+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(inds)
    g.computeVertexNormals()
    const mesh=add(group,name,g,mat)
    // Draw the control grid at a readable density in wireframe. Final, Clay
    // and Effects use the complete chased surface at the same coordinates.
    const stepU=nu>150?6:4,stepV=nv>20?5:2
    const grid=[]
    for(let i=0;i<nu;i+=stepU)for(let j=0;j<nv;j+=stepV){
      const a=i*(nv+1)+j,b=Math.min(nu,i+stepU)*(nv+1)+j,d=Math.min(nv-j,stepV)
      grid.push(a,b,a+d,b,b+d,a+d)
    }
    const wire=new T.BufferGeometry()
    wire.setAttribute('position',g.attributes.position)
    wire.setIndex(grid)
    mesh.userData.wire=wire
    return mesh
  }
  const tau=Math.PI*2
  const radius=variant===1?.95:variant===2?1.20:1.49
  const topWidth=variant===0?1.01:1.07
  const stoneH=1, stoneW=.862
  // The shoulder narrows towards the rear of the through-hole. Two radial
  // walls and two annular lips complete one continuous tapered solid gold shank.
  function band(theta,v,inside){
    const front=.5+.5*Math.cos(theta)
    const half=.15+Math.pow(front,2.5)*.71
    const side=Math.sin(theta),c=Math.cos(theta)
    const pattern=Math.sin(theta*14+2.55*Math.sin(v*5.1+theta*3))+Math.cos(v*9+2.4*Math.sin(theta*11))*.51
    const engraving=Math.pow(Math.max(0,1-Math.abs(pattern)*2.5),2)*.025*Math.abs(side)**.8*front
    const ux=Math.round(((theta/tau%1+1)%1)*(ctx.chasePixels.width-1))
    const uy=Math.round(v*(ctx.chasePixels.height-1))
    const index=4*(uy*ctx.chasePixels.width+ux),pix=ctx.chasePixels.data
    const relief=(pix[index]/255-.5)*pix[index+2]/255*.065
    const r=inside?radius-.25:radius+.055*Math.cos(Math.PI*(v-.5))-.055+engraving*.23+relief
    return [Math.sin(theta)*r*topWidth,(v*2-1)*half,Math.cos(theta)*r-radius-.29]
  }
  for(const inside of [false,true])surface(inside?'shank bore':'chased gold shoulders',216,80,(u,v)=>band((inside?-1:1)*tau*u,v,inside),inside?gold:chased)
  for(const v of [0,1])surface('rolled shank edge',144,8,(u,r)=>{
    const a=band(u*tau,v,true),b=band(u*tau,v,false)
    return a.map((p,k)=>p+(b[k]-p)*r+(k===1?(v-.5)*.047*Math.sin(r*Math.PI):0))
  },gold)
  function bezel(t,r,depth) {return [Math.cos(t)*(stoneW+r),Math.sin(t)*(stoneH+r),depth]}
  surface('bezel wall',112,12,(u,v)=>bezel(u*tau,.132+(1-v)*.027,-.36+.376*v),gold)
  surface('brushed crown rim',112,18,(u,v)=>bezel(u*tau,.132*(1-v),.016+.055*Math.sin(Math.PI*v)),gold)
  surface('bezel basket back',112,10,(u,v)=>bezel(u*tau,.159*(1-v)-.78*v,-.36+.055*v),gold)
  // Seat the girdle against the inner lip. The tapered back closes around the pavilion.
  surface('bezel inner seat',112,8,(u,v)=>bezel(u*tau,-.02,-.05+.066*v),gold)
  surface('bezel seat lip',112,8,(u,v)=>bezel(u*tau,-.02*(1-v),.016),gold)
  const emerald=cutEmerald(ctx,group,variant)
  for(const a of [Math.PI*.23,Math.PI*.77,Math.PI*1.23,Math.PI*1.77]){
    const claw=add(group,'burnished retaining claw',new T.SphereGeometry(1,22,14),gold)
    claw.position.set(Math.cos(a)*.868,Math.sin(a)*.978,.071)
    claw.rotation.z=a-Math.PI/2;claw.rotation.x=.35;claw.scale.set(.068,.161,.079)
  }
  // Crown socket and the back of the bezel share a continuous annular joint.
  surface('socket',112,8,(u,v)=>bezel(u*tau,-.78+.76*v,-.305+.255*v),gold)
  gold.side=T.DoubleSide;emerald.side=T.DoubleSide
  return {body,dim(v){gold.uniforms.dim.value=v;chased.uniforms.dim.value=v;emerald.uniforms.dim.value=v}}
}




