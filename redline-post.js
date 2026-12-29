// Redline has no frame-to-frame history. Even on a seek, every exposure is
// integrated from fresh renders of this instant's shutter interval.
const vertex=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,1.,1.);
}`
const fragment=`#version 300 es
precision highp float;
uniform sampler2D image;
uniform int accumulate;
in vec2 uv;
out vec4 pixel;
float luma(vec3 c){return dot(c,vec3(.282,.592,.126));}
vec3 tap(vec2 p){return textureLod(image,p,0.).rgb;}
uniform highp sampler2D carDepth;
uniform mat3 basisNow,basisA,basisB;
uniform vec3 originNow,originA,originB;
uniform vec4 filmNow,filmA,filmB,rotation;
uniform vec2 steering;
vec2 locate(vec3 p,vec3 eye,mat3 view,vec4 film){
 vec3 q=(p-eye)*view;
 return film.xy-film.zw*q.xy/q.z;
}
float depth(vec2 p){return textureLod(carDepth,p,0.).r;}
vec3 integrate(vec3 c){
 vec2 size=vec2(textureSize(image,0));
 float d=depth(uv);
 if(d==1.){
   // Extend nearby surface motion a few pixels past the silhouette so
   // edges can sweep through the background during a stratum.
   vec2 x=vec2(5./size.x,0.),y=vec2(0.,3./size.y);
   d=min(min(depth(uv-x),depth(uv+x)),min(depth(uv-y),depth(uv+y)));
   if(d==1.)return c;
 }
 // Invert the production projection, including its near plane, then move
 // the visible point between the two ends of the shutter stratum.
 vec3 ray=basisNow*vec3((uv-filmNow.xy)/filmNow.zw,-1.);
 vec3 p=originNow+ray*(.06/(1.000125-d));
 // Approximate each wheel by its steered cylinder. Add the tangential
 // velocity from its measured phase change, independent of chassis travel.
 vec3 hub=vec3(sign(p.x)*.982,.348,sign(p.z)*1.64);
 int wheel=(p.z<0.?2:0)+(p.x<0.?1:0);
 float a=wheel<2?steering[wheel]:0.;
 vec3 axle=vec3(cos(a),0.,-sin(a));
 vec3 v=p-hub;
 float lateral=dot(v,axle);
 vec3 r=v-lateral*axle;
 vec3 delta=vec3(0.);
 if(abs(lateral)<.157&&dot(r,r)<.349*.349)
   delta=.5*rotation[wheel]*cross(axle,r);
 vec2 drift=locate(p+delta,originB,basisB,filmB)-locate(p-delta,originA,basisA,filmA);
 float pixels=length(drift*size);
 if(pixels<1.)return c;
 float taps=clamp(ceil(pixels*.5),1.,9.);
 vec2 stepUV=drift/(taps*2.+1.);
 vec3 sum=c;
 for(float i=1.;i<=9.;i++){
   if(i>taps)break;
   sum+=tap(uv+stepUV*i)+tap(uv-stepUV*i);
 }
 return sum/(taps*2.+1.);
}
vec3 glow(float level){
 vec3 s=textureLod(image,uv,level).rgb;
 float hi=max(s.r,max(s.g,s.b));
 return smoothstep(.31,.91,hi)*s*s;
}
void main(){
 vec3 c=tap(uv);
 if(accumulate!=0){pixel=vec4(accumulate==2?integrate(c):c,1.);return;}
 // Along-edge filtering preserves the narrow running lights. A mild
 // cross filter also suppresses isolated sub-pixel droplet scintillation.
 vec2 texel=1./vec2(textureSize(image,0));
 vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
 vec3 a=tap(uv-x),b=tap(uv+x),d=tap(uv-y),e=tap(uv+y);
 vec2 slope=vec2(luma(b-a),luma(e-d));
 vec2 tangent=vec2(-slope.y,slope.x)/max(length(slope),.0001);
 vec2 shift=tangent*texel*.74;
 vec3 along=.5*(tap(uv+shift)+tap(uv-shift));
 vec3 crossMean=.25*(a+b+d+e);
 c=mix(c,along,.61*smoothstep(.055,.36,length(slope)));
 c=mix(c,crossMean,.18);
 // Low-frequency light is drawn only from the current exposure. The
 // wider lobe catches wet highlights without whitening the black floor.
 vec3 bloom=.133*glow(1.45)+.142*glow(2.65)+.065*glow(4.15);
 c+=bloom*(1.-c);
 pixel=vec4(c,1.);
}`

// Keep the shutter partition complete while switching sample budgets.
// New strata open from zero width. Their centres move with both edges
// and their contribution to the running mean is their share of time.
function transition(from,to,t,grid){
 const count=Math.max(from,to)
 const samples=Array.from({length:count},()=>({span:0,x:0,y:0}))
 for(const n of [from,to]){
   for(let i=0;i<n;i++){
     const s=samples[Math.floor((i+.5)*count/n)]
     s.span+=(n===from?1-t:t)/n
     if(grid&&n===from){
       s.x=grid[i][0]*(1-t)
       s.y=grid[i][1]*(1-t)
     }
   }
 }
 // Keep the weighted optical centre fixed even as a sample disappears.
 let x=0,y=0,end=0
 for(const s of samples){x+=s.span*s.x;y+=s.span*s.y}
 for(const s of samples){
   s.x-=x
   s.y-=y
   s.mid=end+s.span*.5-.5
   end+=s.span
   s.alpha=s.span/end
 }
 return samples
}

export function createExposure(gl,batch,pose){
 const {p:pipeline,u}=batch.add(vertex,fragment)
 const source=gl.createTexture(),sum=gl.createTexture(),buffer=gl.createFramebuffer()
 const extension=gl.getExtension('WEBGL_debug_renderer_info')
 const renderer=extension?gl.getParameter(extension.UNMASKED_RENDERER_WEBGL):''
 // The existing canvas budget already scales resolution. Reserve additional
 // scene draws for discrete GPUs on non-touch layouts. Other devices retain
 // all materials, depth-tested smoke, antialiasing and highlight diffusion.
 const multi=!matchMedia('(pointer:coarse)').matches&&/GeForce RTX|Radeon RX|Apple M[2-9]/i.test(renderer)
 // Balanced positions in pixel units keep the optical center fixed. Resolve
 // narrow headlamps, rolled seams and wheel spokes even on still frames.
 const grid4=[[.375,.125],[-.125,.375],[-.375,-.125],[.125,-.375]]
 const grid2=[[.25,.25],[-.25,-.25]]
 let width=0,height=0,hasSum=false
 function allocate(tex){
   gl.bindTexture(gl.TEXTURE_2D,tex)
   // The shared canvas is opaque. Copying that RGB framebuffer into an
   // RGBA destination would be an invalid format combination on ANGLE.
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,width,height,0,gl.RGB,gl.UNSIGNED_BYTE,null)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,5)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 }
 // Camera basis and eye in axle coordinates. Use the same lens fit as
 // the directed shot and follow orbit offsets throughout the exposure.
 function camera(m,origin,basis,film,controls){
   const {cos,sin}=Math
   let x=m.camera[0]-m.car[0],z=m.camera[2]-m.car[2],y=m.camera[1]
   let {pan,tilt,bank}=m
   let lens=m.lens*Math.min(height,width*352/800)
   const {yaw:dx=0,pitch:dy=0}=controls
   if(dx||dy){
     // Match arm(), angles(), basis() and lens() in redline-motion.
     const ease=(a,b,v)=>{
       const t=Math.max(0,Math.min(1,(v-a)/(b-a)))
       return t*t*(3-2*t)
     }
     const offset=Math.hypot(dx,dy),distance=Math.hypot(x,y-.55,z)
     const az=Math.atan2(x,z),el=Math.atan2(y-.55,Math.hypot(x,z))
     const a=az+dx,b=Math.max(Math.asin(-.43/distance),Math.min(1.45,el-dy))
     const keep=1-ease(.01,.73,offset)
     pan=a+(pan-az)*keep
     tilt=b+(tilt-el)*keep
     bank*=keep
     x=distance*sin(a)*cos(b)
     z=distance*cos(a)*cos(b)
     y=.55+distance*sin(b)
     const d=Math.abs(cos(a-m.yaw))*2.7+Math.abs(sin(a-m.yaw))*1.16
     const h=Math.max(0,sin(b)),extent=h*d
     const below=(extent+.55*cos(b))/(distance-cos(b)*d+.55*h)
     const above=(extent+.63*cos(b))/(distance+cos(b)*d-.63*h)
     const limit=.91*height*Math.min(m.center[1]/below,(1-m.center[1])/above)
     lens*=1-.18*ease(.06,.79,offset)
     lens+=Math.min(0,limit-lens)*ease(.01,.26,offset)
   }
   const c=cos(m.yaw),s=sin(m.yaw)
   gl.uniform3f(origin,c*x-s*z,y,s*x+c*z)
   const cp=cos(pan-m.yaw),sp=sin(pan-m.yaw)
   const ct=cos(tilt),st=sin(tilt),cb=cos(bank),sb=sin(bank)
   gl.uniformMatrix3fv(basis,false,[
     cb*cp-sb*st*sp,sb*ct,-cb*sp-sb*st*cp,
     -sb*cp-cb*st*sp,cb*ct,sb*sp-cb*st*cp,
     ct*sp,st,ct*cp
   ])
   gl.uniform4f(film,m.center[0]+(m.sampleX||0),m.center[1]+(m.sampleY||0),lens/width,lens/height)
 }
 return (time,draw,controls)=>{
   gl.activeTexture(gl.TEXTURE0)
   if(width!==gl.drawingBufferWidth||height!==gl.drawingBufferHeight){
     width=gl.drawingBufferWidth
     height=gl.drawingBufferHeight
     allocate(source)
     hasSum=false
   }
   const f=time*24
   const edge=f<180?Math.min(f-121,171-f):Math.min(f-244,331-f)
   const fast=multi&&edge>0
   // Keep the shutter budget tied to the full-size frame. Lowering the
   // drawing buffer resolution must never buy more exposure samples.
   const pixels=(controls.quality?.width??width)*(controls.quality?.height??height)
   const grid=multi&&pixels<1700000?(pixels<480000?grid4:grid2):null
   const budget=grid===grid4?11:grid?7:3
   const ease=x=>x*x*(3-2*x)
   const close=ease(Math.max(0,Math.min(1,Math.min(f-277,322-f)/3)))
   const shutter=fast?Math.min(1,edge/9)*((1-close)/76+close/48):0
   // Collapse the subpixel grid over two frames as time samples separate.
   // Reach full coverage before the close pass and retain it throughout.
   let plan
   if(fast&&grid&&edge<2)plan=transition(grid.length,3,ease(edge/2),grid)
   else if(fast&&budget>3&&close>0&&close<1)plan=transition(3,budget,close)
   const count=plan?.length||(fast?(close===1?budget:3):grid?.length||1)
   if(count>1&&!hasSum){
     allocate(sum)
     gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sum,0)
     gl.bindFramebuffer(gl.FRAMEBUFFER,null)
     hasSum=true
   }
   gl.bindTexture(gl.TEXTURE_2D,source)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   const moving=shutter>0
   let a=moving?pose(time-shutter/2):null
   for(let i=0;i<count;i++){
     const s=plan?.[i]
     const at=time+(s?s.mid:(i+.5)/count-.5)*shutter
     const m=s?draw(at,s.x/width,s.y/height):
       !fast&&grid?draw(at,grid[i][0]/width,grid[i][1]/height):draw(at,0,0)
     gl.activeTexture(gl.TEXTURE0)
     gl.bindTexture(gl.TEXTURE_2D,source)
     gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,width,height)
     gl.bindVertexArray(null)
     gl.useProgram(pipeline)
     if(count===1)break
     gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
     gl.uniform1i(u.accumulate,moving?2:1)
     if(moving){
       const b=pose(at+(s?shutter*s.span*.5:shutter/(2*count)))
       camera(a,u.originA,u.basisA,u.filmA,controls)
       camera(m,u.originNow,u.basisNow,u.filmNow,controls)
       camera(b,u.originB,u.basisB,u.filmB,controls)
       gl.uniform4fv(u.rotation,b.wheelSpin.map((spin,j)=>spin-a.wheelSpin[j]))
       gl.uniform2fv(u.steering,m.wheelSteer)
       gl.activeTexture(gl.TEXTURE4)
       gl.bindTexture(gl.TEXTURE_2D,m.opaqueDepth)
       gl.uniform1i(u.carDepth,4)
       gl.activeTexture(gl.TEXTURE0)
       a=b
     }
     if(i){
       gl.enable(gl.BLEND)
       gl.blendColor(0,0,0,s?s.alpha:1/(i+1))
       gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)
     }
     gl.drawArrays(gl.TRIANGLES,0,3)
     if(moving){
       gl.activeTexture(gl.TEXTURE4)
       gl.bindTexture(gl.TEXTURE_2D,null)
       gl.activeTexture(gl.TEXTURE0)
     }
     gl.disable(gl.BLEND)
     gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   }
   if(count>1){
     gl.blendColor(0,0,0,0)
     gl.blendFunc(gl.ONE,gl.ZERO)
     gl.bindTexture(gl.TEXTURE_2D,sum)
   }
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.uniform1i(u.accumulate,0)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindTexture(gl.TEXTURE_2D,null)
 }
}
