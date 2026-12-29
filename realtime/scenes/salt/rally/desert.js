export const noiseGLSL = `
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);}
float fb(vec2 p){return noise2(p)*.55+noise2(p*2.12)*.28+noise2(p*4.23)*.13+noise2(p*8.1)*.04;}
`

export function terrain(T,scene,far,data,u,strata){
 const ground=new T.ShaderMaterial({uniforms:u,vertexShader:`
 varying vec3 P;
 void main(){P=(modelMatrix*vec4(position,1)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}
 `,fragmentShader:`
 varying vec3 P;uniform float chase,lightAngle,phase;
 uniform highp sampler3D smokeField;
 uniform vec3 volOrigin,volSize;uniform float intensity;
 uniform mat4 shadowMatrix,toRig;uniform sampler2D tireShadow,crust;
 uniform int mode;
 ${noiseGLSL}
 float shadow(){
   vec4 clip=shadowMatrix*vec4(P,1);vec3 s=clip.xyz/clip.w*.5+.5;
   if(any(lessThan(s.xy,vec2(0)))||any(greaterThan(s.xy,vec2(1))))return 0.;
   float blocked=0.;
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)blocked+=step(texture2D(tireShadow,s.xy+vec2(float(x),float(y))*.0019).r+.001,s.z);
   return blocked/9.;
 }
 void main(){
   vec2 g=P.xz;float distanceXZ=length(cameraPosition.xz-g);
   float fade=1.-smoothstep(30.,170.,distanceXZ);
   float fineLod=1.-smoothstep(.011,.09,max(fwidth(g.x),fwidth(g.y)));
   float grain=(fb(g*10.)-.5)*fade;float fine=(noise2(g*77.)-.5)*fineLod;
   float vein=fb(g*vec2(1.9,.64)+vec2(fb(g*2.1)*1.4,0));
   float bl=fb(g*vec2(6.,1.3));float cracks=smoothstep(.56,.77,vein*.77+bl*.23)*fade;
   float v=grain*.26+fine*.13+(fb(g*.66)-.5)*.094*fade;
   vec3 rgb=vec3(.842,.831,.821)+vec3(v);
   rgb=mix(rgb,vec3(.69,.49,.38)+grain*.26,cracks*.82);
   vec3 crusty=texture2D(crust,g/1.28+vec2(.11,.32)+vec2(fb(g*.49),fb(g*.31+6.))*.37).rgb;
   vec3 crusty2=texture2D(crust,mat2(.86,.51,-.51,.86)*g/2.72).rgb;
   float terrainLuma=mix(crusty.g,crusty2.g,.25);
   rgb=vec3(.852,.845,.838)+(terrainLuma-.816)*vec3(.83,.91,.99)+fine*.043;
   float ore=smoothstep(.086,.45,crusty.r*.53+crusty2.r*.27+cracks*.12);
   rgb=mix(rgb,vec3(.78,.59,.46)+(terrainLuma-.82)*.8,ore*.64*fade);
   if(chase<.5){
     for(int i=0;i<5;i++){
       float lane=-3.4+float(i)*1.14;
       float off=g.x-lane+.048*sin(g.y*.83+lane);
       float shoulder=exp(-pow((abs(off)-.17)/.093,2.))*fade;
       float tread=pow(.5+.5*cos(36.*(g.y+abs(off)*.70)),3.);
       rgb-=shoulder*vec3(.040,.094,.129)*(.5+.5*bl);
       rgb-=exp(-pow(off/.27,2.))*.034*vec3(.85,.91,1.)*tread*fade;
     }
   }
   if(chase>.5){
     float brush=fb(vec2(g.x*4.,g.y*.16));float stria=noise2(vec2(g.x*79.,g.y*1.8));
     float path=exp(-pow(abs(g.x)/5.8,2.));
     float bands=fb(vec2(g.x*1.8,g.y*.017));
     rgb=vec3(.764,.770,.788)+vec3(grain*.028+fine*.030+(brush-.5)*.12*fade+(bands-.5)*.24*fade);
     rgb+=(terrainLuma-.81)*.46*fade;
     rgb-=vec3(.065,.057,.037)*smoothstep(-2.,-12.,g.x);
     float many=fb(vec2(g.x*13.,g.y*.036));
     rgb+=(many-.5)*.088*fade;
     rgb-=vec3((1.-path)*.05);
     float grooves=0.;float ridges=0.;
     for(int j=-1;j<=1;j+=2){float s=float(j);
       float off=g.x-s*(1.15+.04*sin(g.y*.22)+.028*sin(g.y*.34+.6))-.0014*g.y;
       float track=(1.-smoothstep(.13,.23,abs(off)));
       float flank=exp(-pow((abs(off)-.22)/.07,2.));
       grooves+=track; ridges+=flank;
     }
     float centerTrack=exp(-pow((g.x-.05)/.24,2.));
     float tread=.5+.5*cos((g.x*9.+g.y)*51.);
     float channels=pow(.5+.5*cos(g.x*260.),3.);
     rgb-=grooves*vec3(.28,.28,.26)*(.68+.39*channels+.27*tread)*fade;
     rgb-=centerTrack*vec3(.15,.13,.10)*(.3+channels)*fade;
     rgb+=ridges*vec3(.072,.042,.01)*(brush+.45)*fade;
     rgb=mix(rgb,vec3(.70,.62,.55)+v*.5,clamp((path*.15+grooves*.13)*fade,0.,1.));
     rgb+=(stria-.5)*.038*fade;
   }
   vec3 local=(toRig*vec4(P,1)).xyz;
   float ambient=exp(-pow(local.x/.98,4.)-pow(local.z/1.85,4.));
   rgb*=1.-.25*ambient;
   float sh=shadow();rgb=mix(rgb,rgb*vec3(.30,.34,.42),.91*sh);
   rgb+=vec3(.017,.009,-.008)*sin(lightAngle);
   // Integrate the same animated dust field along the incident light.
   // One ground sample per fragment avoids overlapping translucent quads
   // whose multisample blends depended on GPU draw order.
   if(mode==0 && intensity>0. && abs(P.x-volOrigin.x-.5*volSize.x)<.5*volSize.x+2.){
     vec3 sun=chase>.5?vec3(.15,.24,-.96):vec3(-.44,.74,-.51);
     vec2 dir=mat2(cos(lightAngle),-sin(lightAngle),sin(lightAngle),cos(lightAngle))*sun.xz/sun.y;
     float mass=0.;
     for(int i=0;i<7;i++){
       float h=.07+.17*float(i);
       vec3 q=(P+vec3(dir.x*h,h,dir.y*h)-volOrigin)/volSize;
       if(all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.))))mass+=textureLod(smokeField,q,0.).r;
     }
     rgb=mix(vec3(.21,.19,.20),rgb,exp(-.15*intensity*mass));
   }
   if(mode==1)rgb=vec3(.67+v*.32)*(1.-sh*.44);
   if(mode==2){vec2 grid=abs(fract(g*2.)-.5)/max(fwidth(g)*2.,.0001);rgb=mix(vec3(.1,.22,.22),vec3(.32,.65,.60),1.-smoothstep(0.,.75,min(grid.x,grid.y)));}
   if(mode==3)rgb=vec3(.20,.37,.58);
   if(mode==4)rgb=vec3(.012);
   gl_FragColor=vec4(rgb,1);
 }`})
 const geom=new T.PlaneGeometry(3600,3600);geom.rotateX(-Math.PI/2);geom.translate(0,far?-.065:-.010,0)
 const plane=new T.Mesh(geom,ground);plane.name='Evaporite floor';scene.add(plane)
 // The near salt crust is cut by physical wheel furrows and displaced outer banks.
 const bed=new T.PlaneGeometry(31,far?128:48,230,far?260:104);bed.rotateX(-Math.PI/2)
 if(far)bed.translate(0,0,-12)
 const pos=bed.getAttribute('position')
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i);let y=.008*Math.sin(x*13+Math.sin(z*4))+.005*Math.cos(z*7.2+x*2.4)
   for(const lane of (far?[-1.15,1.15]:[-3.4,-2.26,-1.12,.02,1.16])){
     const off=x-lane+.031*Math.sin(z*.24+lane),r=Math.abs(off)
     y-=.033*Math.exp(-Math.pow(off/.16,2))
     y+=.021*Math.exp(-Math.pow((r-.19)/.055,2))*(.8+.2*Math.sin(z*14.+lane))
   }
   const margin=Math.min(15.5-Math.abs(x),far?64-Math.abs(z+12):24-Math.abs(z))
   pos.setY(i,T.MathUtils.lerp(-.09,y+(far?0:.055),T.MathUtils.smoothstep(margin,0,2.5)))
 }
 bed.computeVertexNormals()
 const road=new T.Mesh(bed,ground);road.name='Cut salt crust';scene.add(road)
 if(far)return
 // Volumetric mesa plateaus have near talus, irregular cliff walls and top faces.
 const [theta,D,shift,H,tilt,f]=data.base,cos=Math.cos,sin=Math.sin
 const eye=new T.Vector3(-sin(theta)*D+cos(theta)*shift,H,cos(theta)*D+sin(theta)*shift)
 const verts=[],cols=[],indices=[],edgeRise=[];const count=2600
 const levels=Array.from({length:35},(_,i)=>i/34).concat([1.035,1.07])
 function survey(x,h,ch){
   const iy=Math.max(0,Math.min(38,Math.round(h*38))),ix=Math.max(0,Math.min(639,Math.round(x/2)))
   return strata[(iy*640+ix)*2+ch]/255
 }
 const wave=(i)=>Math.sin(i*2.288)*.45+Math.sin(i*.76)*.33+Math.sin(i*.17)*.22
 for(let i=0;i<=count;i++){
   const a=i/count*Math.PI*2-Math.PI,rayX=sin(theta+a),rayZ=-cos(theta+a)
   const u0=640+f*Math.tan(a), x=Math.max(0,Math.min(1276,u0))
   const ix=Math.floor(x/4),frac=x/4-ix
   const h=data.mesa[ix][1]*(1-frac)+data.mesa[Math.min(ix+1,data.mesa.length-1)][1]*frac
   const norm=(360-h)/f
   const elevation=(norm*cos(tilt)-sin(tilt))/(norm*sin(tilt)+cos(tilt))*Math.cos(a)
   const distance=835+33*Math.sin(a*9)+wave(i)*1.4
   const measured=u0>=0&&u0<=1279&&Math.cos(a)>0
   const edge=Math.max(0,Math.abs(a)-Math.atan(640/f))
   const blend=Math.min(1,edge/.24)
   const distant=9+6*Math.sin(a*13)+3*Math.sin(a*23+2)
   const height=measured?Math.max(2,eye.y+elevation*distance):distant
   const extension=measured?0:(Math.max(2,eye.y+elevation*distance)-height)*(1-blend)
   const left=1/(1+Math.exp((u0-450)/160))
   for(let j=0;j<levels.length;j++){
     const h=levels[j],erode=measured?survey(x,h,0):.31+.18*wave(i+j*.32)
     const deposit=measured?survey(x,h,1):.27+.09*wave(i*.77+j*.32)
     const talus=.057*Math.exp(-h*6.2),top=j>34?(j-34)*.056:0
     const fluting=erode*(2.1+height*.12)*Math.pow(Math.sin(Math.min(1,h)*Math.PI),.63)
     const r=distance*(.966-talus+top)+wave(i*.64+j*.19)*.99+fluting
     const y=h*height+(j>0&&j<34?.17*wave(i+2*j):0)
     edgeRise.push(extension*h)
     verts.push(eye.x+rayX*r,y,eye.z+rayZ*r)
     const hue=1-left*.85,light=.44+deposit*.77-.12*erode
     let r0=light+.106*hue,g=light-.113*hue,b=light-.188*hue
     if(h<.22){r0+=.045;g+=.037;b+=.033}
     if(left>.5){r0-=.02;g-=.005;b+=.007}
     cols.push(r0,g,b)
     if(i&&j){const n=i*levels.length+j;indices.push(n-1,n,n-levels.length,n-1,n-levels.length,n-levels.length-1)}
   }
 }
 const cliffs=new T.BufferGeometry()
 cliffs.setAttribute('position',new T.Float32BufferAttribute(verts,3));cliffs.setAttribute('color',new T.Float32BufferAttribute(cols,3));cliffs.setIndex(indices)
 cliffs.setAttribute('edgeRise',new T.Float32BufferAttribute(edgeRise,1))
 const mesa=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:u,
 vertexShader:`attribute float edgeRise;uniform vec3 directed;varying vec3 vcol,wp;void main(){wp=position;wp.y+=edgeRise*smoothstep(.001,.3,length(cameraPosition-directed));vcol=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1);}`,
 fragmentShader:`varying vec3 vcol,wp;uniform float lightAngle;uniform int mode;${noiseGLSL}
 void main(){float grit=fb(vec2((wp.x+wp.z)*.88,wp.y*1.3));float band=fb(vec2((wp.x+wp.z)*.045,wp.y*4.2));
 vec3 c=vcol+(grit-.5)*.087+(band-.5)*.08+.04*sin(lightAngle+wp.x*.012);
 if(mode==1)c=vec3(.57+grit*.1);if(mode==2)c=vec3(.13,.33,.33);if(mode==3)c=vec3(.60,.34,.22);if(mode==4)c=vec3(.012);
 gl_FragColor=vec4(c,1);}`})
 scene.add(new T.Mesh(cliffs,mesa))
}

export function sky(T,scene,u){
 const geometry=new T.SphereGeometry(1700,48,24)
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
 vertexShader:`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1);}`,fragmentShader:`
 varying vec3 P;uniform vec2 viewSize;uniform mat4 inverseLens;uniform sampler2D cloudDepth;uniform float chase,lightAngle;uniform int mode;
 ${noiseGLSL}
 vec2 weather(vec3 q){
    // Cross-sections of a distant rain bank in metric world coordinates.
    vec2 uv=vec2(.5+q.x/2730.,1.-q.y/773.);
    vec2 ext=max(-uv,uv-1.);
    float blend=smoothstep(-.045,.095,max(ext.x,-uv.y));
    blend=max(blend,smoothstep(.005,.15,uv.y-1.));
    return mix(texture2D(cloudDepth,clamp(uv,vec2(.001),vec2(.999))).rg,vec2(.38+.24*fb(q.xy*.006),.02),blend);
 }
 void main(){
  vec2 ndc=gl_FragCoord.xy/viewSize*2.-1.;
  vec3 r=normalize(transpose(mat3(viewMatrix))*(inverseLens*vec4(ndc,1.,1.)).xyz);vec3 color;
  if(chase<.5){
    float elevation=clamp(r.y/.134,0.,1.85);
    color=vec3(.688,.732,.758)-vec3(.382,.227,.192)*pow(elevation,.89);
    color+=vec3(.024)*(fb(r.xz*75.+r.xy*60.)-.5);
    color=max(color,vec3(.17,.37,.46));
  }else{
   vec3 right=normalize(vec3(1.,0.,.039)),forward=normalize(vec3(.039,0.,-1.));
   float fd=dot(r,forward),u=dot(r,right)/max(.18,fd)-.060,v=r.y/max(.18,fd);
   // A single solar disc. Rays facing away from the surveyed cloud bank
   // should sample the wraparound storm, never reproject the sun behind us.
   float coverage=smoothstep(.55,.78,fd);
   vec2 sd=vec2(u-sin(lightAngle)*.42,v-.076+(1.-coverage)*3.);
   float d=length(sd),sn=exp(-d*8.),air=1./(1.+exp(-(sd.x+.18)*12.));
   color=mix(vec3(.26,.47,.63),vec3(.18+.58*air,.24+.30*air,.34+.10*air),exp(-max(0.,v)*4.));
   color+=vec3(.49,.32,.12)*sn+vec3(.48,.39,.31)*exp(-d*35.);
   vec3 shade=vec3(.046+sn*.47,.142+sn*.19,.229+sn*.09);
   float surrounding=fb(r.xz*10.+r.xy*9.);
   color=mix(mix(vec3(.34,.39,.48),vec3(.19,.35,.54),smoothstep(0.,.35,r.y)),color,coverage);
   float tau=0.,rim=0.;
   if(fd>.55){
     vec3 cam=vec3(dot(cameraPosition,right),cameraPosition.y,dot(cameraPosition,forward));
     vec3 rd=vec3(dot(r,right),r.y,fd);
     // The density hangs between irregular near and far surfaces. Integrate along
     // the ray. The reconstructed radial thickness varies with local extinction.
     float frontZ=2133.;
     vec3 center=cam+rd*((frontZ-cam.z)/fd);
     vec2 field=weather(center);
     float thick=3.+field.x*26.;float noise=fb(center.xy*.006);
     vec3 surface=cam+rd*((frontZ-cam.z-(noise-.5)*5.)/fd);
     for(int k=0;k<5;k++){
       float h=(float(k)+.5)/5.-.5;
       vec3 wp=surface+rd*(h*thick/fd);
       // Expand the interior around storm cells in the volume, with finer edge erosion.
       vec2 local=weather(wp);float n=fb(wp.xy*.042+wp.z*.018)-.5;
       tau+=clamp(local.x+n*.068,0.,1.)*.2;
       rim+=local.y*.2;
     }
   }
   tau=mix(.19+surrounding*.6,tau,coverage);
   rim=mix(.025,rim,coverage);
   vec3 rimColor=vec3(1.,.77,.55)*(.83+.17*cos(lightAngle));
   color=color*(1.-tau-rim)+shade*tau+rimColor*rim;
   float solar=exp(-dot(sd/vec2(.042,.016),sd/vec2(.042,.016)));
   float corona=pow(abs(sin(atan(sd.y,sd.x)*8.+.4)),4.)*.055*exp(-d*28.);
   color=mix(color,vec3(1.,.975,.902),clamp(solar*1.27,0.,1.))+vec3(corona,corona*.73,corona*.4)*.33;
  }
  if(mode==1)color=vec3(.68);if(mode==2||mode==4)color=vec3(.012);if(mode==3)color=vec3(.07,.15,.24);
  gl_FragColor=vec4(clamp(color,0.,1.),1);
 }`})
 const mesh=new T.Mesh(geometry,material);mesh.renderOrder=-25;mesh.frustumCulled=false;scene.add(mesh)
}
