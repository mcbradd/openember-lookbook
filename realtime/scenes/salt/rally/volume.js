/** Local Eulerian density and self-shadow for the entrained salt and ferric dust. */
export function cloudVolume(T,scene,u,far){
 const dims=far?[86,31,196]:[78,39,172]
 const ext=far?[6.8,2.65,23.5]:[5.8,3.0,16.]
 const offset=far?[-3.4,-.02,-1.4]:[-2.9,.027,-12.8]
 const [nx,ny,nz]=dims,N=nx*ny*nz
 const mass=new Float32Array(N),air=new Float32Array(N)
 const voxels=new Uint8Array(N*2)
 const field=new T.Data3DTexture(voxels,nx,ny,nz)
 field.format=T.RGFormat;field.minFilter=field.magFilter=T.LinearFilter;field.unpackAlignment=1;field.needsUpdate=true
 // Periodic 3D value noise with a smooth interpolation kernel. The noise is advected
 // separately from density, so ridges curl while the particles keep their release history.
 const count=48,noise=new Uint8Array(count**3)
 let state=347;for(let i=0;i<noise.length;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;noise[i]=state>>>24}
 const turbul=new T.Data3DTexture(noise,count,count,count);turbul.format=T.RedFormat
 turbul.minFilter=turbul.magFilter=T.LinearFilter;turbul.wrapS=turbul.wrapT=turbul.wrapR=T.RepeatWrapping
 turbul.unpackAlignment=1;turbul.needsUpdate=true
 Object.assign(u,{smokeField:{value:field},flowField:{value:turbul},volOrigin:{value:new T.Vector3()},
  volSize:{value:new T.Vector3(...ext)},viewDepth:{value:null},viewSize:{value:new T.Vector2(1280,720)},
  clipRange:{value:new T.Vector2(.085,3500)},cameraDir:{value:new T.Vector3()}})
 const mat=new T.ShaderMaterial({transparent:true,side:T.BackSide,depthTest:false,depthWrite:false,uniforms:u,
 vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1);}`,
 fragmentShader:`varying vec3 wp;uniform highp sampler3D smokeField,flowField;
 uniform sampler2D viewDepth;uniform vec2 viewSize,clipRange;
 uniform vec3 volOrigin,volSize,cameraDir;uniform float phase,chase,lightAngle,intensity;uniform int mode;
 float noise3(vec3 q){return textureLod(flowField,q/48.,0.).r;}
 float curl(vec3 p){
   vec3 warp=vec3(noise3(p*.91),noise3(p*.91+17.),noise3(p*.91-9.));
   p+=warp*1.65;
   return noise3(p)*.51+noise3(p*2.17)*.29+noise3(p*4.66)*.14+noise3(p*9.0)*.06;
 }
 void main(){
   vec3 rd=normalize(wp-cameraPosition);
   vec3 inv=1./(rd+vec3(.000001));vec3 a=(volOrigin-cameraPosition)*inv,b=(volOrigin+volSize-cameraPosition)*inv;
   vec3 lo=min(a,b),hi=max(a,b);float start=max(0.,max(max(lo.x,lo.y),lo.z)),stop=min(min(hi.x,hi.y),hi.z);
   float depth=texture2D(viewDepth,gl_FragCoord.xy/viewSize).r;
   float eyeDist=clipRange.x*clipRange.y/(clipRange.y-depth*(clipRange.y-clipRange.x));
   stop=min(stop,eyeDist/max(.01,dot(rd,cameraDir)));
   if(stop<=start)discard;
   float stride=max(.052,(stop-start)/85.);float carry=1.;vec3 outputColor=vec3(0.);
   vec3 sun=normalize(chase>.5?vec3(.15,.24,-.96):vec3(-.44,.74,-.51));
   sun=vec3(sun.x*cos(lightAngle)+sun.z*sin(lightAngle),sun.y,-sun.x*sin(lightAngle)+sun.z*cos(lightAngle));
   float t=start+stride*.39;
   for(int i=0;i<86;i++){
     if(t>=stop||carry<.015)break;
     vec3 P=cameraPosition+rd*t;vec3 uv=(P-volOrigin)/volSize;
     vec2 field=textureLod(smokeField,uv,0.).rg;
     if(field.r>.013){
       vec3 advection=vec3(phase*.22,phase*.56,phase*(chase>.5?.30:-.54));
       vec3 q=(P-advection)*7.7;
       float n=curl(q);
       float base=field.r*2.8;
       float den=max(0.,base*(.31+1.66*smoothstep(.31,.72,n))-(.79-n)*1.01);
       if(den>.008){
         float aerial=clamp(field.g,0.,1.);
         float shadow=textureLod(smokeField,uv+sun*.18/volSize,0.).r*.66+
            textureLod(smokeField,uv+sun*.43/volSize,0.).r*.63+
            textureLod(smokeField,uv+sun*.85/volSize,0.).r*.53;
         float direct=exp(-shadow*intensity*(chase>.5?2.12:2.0));
         float lit=clamp(.18+direct*(.38+.68*n)+(n-curl(q+sun*.61))*.95,0.,1.);
         vec3 low=chase>.5?vec3(.48,.15,.026):vec3(.67,.13,.009);
         vec3 high=chase>.5?vec3(1.,.60,.265):vec3(1.,.59,.25);
         vec3 code=mix(low,high,pow(lit,.70));
         code=mix(code,chase>.5?vec3(.87,.81,.77):vec3(.87,.82,.79),aerial);
         if(mode==1)code=vec3(.34+.43*lit);
         if(mode==2)code=vec3(.60,.39,.18);
         if(mode==3)code=vec3(.85,.57,.14);
         float alpha=1.-exp(-den*intensity*stride*(4.15-aerial*1.35));
         outputColor+=code*carry*alpha;carry*=1.-alpha;
       }
     }
     t+=stride;
   }
   float alpha=1.-carry;if(alpha<.003)discard;
   gl_FragColor=vec4(outputColor/alpha,alpha);
 }`})
 const volume=new T.Mesh(new T.BoxGeometry(...ext),mat)
 volume.name='Entrained oxide and salt volume';volume.renderOrder=17;volume.frustumCulled=false;scene.add(volume)
 function update(particles,pos){
  mass.fill(0);air.fill(0)
  const origin=[pos.x+offset[0],offset[1],pos.z+offset[2]]
  u.volOrigin.value.fromArray(origin);volume.position.set(...origin).addScaledVector(u.volSize.value,.5)
  const densityScale=far?.77:.68
  for(const v of particles){
    if(v.info[1]<.01)continue
    const cx=(v.c[0]-origin[0])*nx/ext[0],cy=(v.c[1]-origin[1])*ny/ext[1],cz=(v.c[2]-origin[2])*nz/ext[2]
    const rx=Math.max(1.05,v.r[0]*nx/ext[0]*1.27),ry=Math.max(1.0,v.r[1]*ny/ext[1]*1.23),rz=Math.max(1.1,v.r[2]*nz/ext[2]*1.29)
    const x0=Math.max(0,Math.floor(cx-rx)),x1=Math.min(nx-1,Math.ceil(cx+rx))
    const y0=Math.max(0,Math.floor(cy-ry)),y1=Math.min(ny-1,Math.ceil(cy+ry))
    const z0=Math.max(0,Math.floor(cz-rz)),z1=Math.min(nz-1,Math.ceil(cz+rz))
    for(let k=z0;k<=z1;k++)for(let j=y0;j<=y1;j++){
      const rz2=((k+.5-cz)/rz)**2+((j+.5-cy)/ry)**2;if(rz2>1)continue
      for(let i=x0;i<=x1;i++){
        const d=1-rz2-((i+.5-cx)/rx)**2;if(d<=0)continue
        const q=i+nx*(j+ny*k),weight=d*d*v.info[1]*densityScale
        mass[q]+=weight;air[q]+=weight*v.info[3]
      }
    }
  }
  for(let k=0;k<N;k++){voxels[2*k]=Math.min(255,Math.round(255*(1-Math.exp(-mass[k]))));voxels[2*k+1]=mass[k]>.0001?Math.min(255,255*air[k]/mass[k]):0}
  field.needsUpdate=true
 }
 return {update,volume,dispose(){field.dispose();turbul.dispose()}}
}
