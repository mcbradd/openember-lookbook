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
vec3 glow(float level){
 vec3 s=textureLod(image,uv,level).rgb;
 float hi=max(s.r,max(s.g,s.b));
 return smoothstep(.31,.91,hi)*s*s;
}
void main(){
 vec3 c=tap(uv);
 if(accumulate==1){pixel=vec4(c,1.);return;}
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

export function createExposure(gl){
 const pipeline=gl.createProgram()
 for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(kind)
   gl.shaderSource(shader,source)
   gl.compileShader(shader)
   gl.attachShader(pipeline,shader)
   gl.deleteShader(shader)
 }
 gl.linkProgram(pipeline)
 if(!gl.getProgramParameter(pipeline,gl.LINK_STATUS))
   throw Error(gl.getProgramInfoLog(pipeline)+gl.getAttachedShaders(pipeline).map(s=>gl.getShaderInfoLog(s)).join(' '))
 const accumulate=gl.getUniformLocation(pipeline,'accumulate')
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
 return (time,draw)=>{
   gl.activeTexture(gl.TEXTURE0)
   if(width!==gl.drawingBufferWidth||height!==gl.drawingBufferHeight){
     width=gl.drawingBufferWidth
     height=gl.drawingBufferHeight
     allocate(source)
     hasSum=false
   }
   const f=time*24
   const fast=multi&&((f>121&&f<171)||(f>244&&f<331))
   const close=fast&&f>=280&&f<=319
   const pixels=width*height
   const grid=multi&&!fast&&pixels<1700000?(pixels<480000?grid4:grid2):null
   const count=fast?(close&&pixels<1700000?(pixels<480000?11:7):3):grid?.length||1
   // Sample the midpoint of each stratum. Ease the shutter open at the
   // beginning of each turn and close it before the return to the hero.
   const amount=Math.max(0,Math.min(1,(f<180?Math.min(f-121,171-f):Math.min(f-244,331-f))/9))
   const shutter=fast?amount*(close?1/48:1/76):0
   if(count>1&&!hasSum){
     allocate(sum)
     gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sum,0)
     gl.bindFramebuffer(gl.FRAMEBUFFER,null)
     hasSum=true
   }
   gl.bindTexture(gl.TEXTURE_2D,source)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   for(let i=0;i<count;i++){
     const at=time+((i+.5)/count-.5)*shutter
     if(grid)draw(at,grid[i][0]/width,grid[i][1]/height)
     else draw(at,0,0)
     gl.activeTexture(gl.TEXTURE0)
     gl.bindTexture(gl.TEXTURE_2D,source)
     gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,width,height)
     gl.bindVertexArray(null)
     gl.useProgram(pipeline)
     if(count===1)break
     gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
     gl.uniform1i(accumulate,1)
     if(i){
       gl.enable(gl.BLEND)
       gl.blendColor(0,0,0,1/(i+1))
       gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)
     }
     gl.drawArrays(gl.TRIANGLES,0,3)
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
   gl.uniform1i(accumulate,0)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.bindTexture(gl.TEXTURE_2D,null)
 }
}
