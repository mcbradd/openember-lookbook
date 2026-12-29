// Ashfall service markings. Draw once at high resolution, then sample
// with mipmaps in undeformed component space so text follows the joints.
function markings(gl){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=1024
  const ctx=canvas.getContext('2d')
  ctx.fillRect(0,0,1024,1024)
  const dark='#ff0000',ivory='#00ff00',yellow='#0000ff'
  function tile(i){
    ctx.setTransform(1,0,0,1,512*(i%2),256*Math.floor(i/2))
  }
  function rect(x,y,w,h,col=dark){
    ctx.fillStyle=col
    ctx.fillRect(x,y,w,h)
  }
  function stencil(text,x,y,w,h,color=dark){
    ctx.fillStyle=color
    ctx.font='900 140px Arial, sans-serif'
    ctx.save()
    ctx.translate(x,y+h)
    ctx.scale(w/ctx.measureText(text).width,h/99)
    ctx.fillText(text,0,0)
    ctx.restore()
  }
  function stripes(x,y,n,size,col){
    for(let i=0;i<n;i++){
      ctx.beginPath()
      const a=x+i*size
      ctx.moveTo(a,y+size)
      ctx.lineTo(a+.51*size,y)
      ctx.lineTo(a+size,y)
      ctx.lineTo(a+.49*size,y+size)
      ctx.fillStyle=col
      ctx.fill()
    }
  }
  tile(0)
  stencil('07',65,28,302,157)
  rect(392,30,15,157)
  rect(422,30,15,157)
  stencil('RESCUE',73,205,357,33)
  tile(1)
  rect(20,36,472,184)
  rect(48,56,32,144,ivory)
  rect(99,56,32,144,ivory)
  stencil('EVA',153,56,324,91,ivory)
  stencil('THERMAL',153,166,324,33,ivory)
  tile(2)
  stencil('O₂',35,39,168,126)
  rect(221,37,9,133)
  stencil('FLOW',246,45,209,65)
  rect(254,131,188,18)
  stripes(33,189,13,32,dark)
  tile(3)
  rect(24,42,464,166)
  stencil('LIFT',54,73,221,100,ivory)
  stripes(298,94,3,51,yellow)
  tile(4)
  stencil('PLSS',21,38,212,81)
  stencil('7A',21,141,127,76)
  for(let x=264;x<473;){
    const w=5+Math.floor((x*13)%9)
    rect(x,43,w,128)
    x+=w+5
  }
  stencil('221  076',267,185,206,32)
  tile(5)
  stencil('LOCK',34,50,445,97,ivory)
  stripes(41,167,10,41,yellow)
  tile(6)
  stencil('A 07',26,44,461,129)
  rect(32,197,448,14)
  tile(7)
  stencil('PURGE',23,68,462,111)
  const tex=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.bindTexture(gl.TEXTURE_2D,null)
  return tex
}

export const lightProjection=`
vec3 lamp(){return normalize(vec3(-.59,.83,.69));}
vec3 lightSpace(vec3 p){
 vec3 l=lamp();
 vec3 x=normalize(cross(vec3(0,1,0),l));
 vec3 q=p+vec3(0.,2.31,0.);
 return vec3(dot(q,x)/3.45,dot(q,cross(l,x))/4.39,-dot(q,l)/7.);
}
`

export function suitPasses(gl,draw,vertex,fragment,pose){
  const shadowPose=new Float64Array(pose.length).fill(NaN)
  const ink=markings(gl)
  const size=matchMedia('(pointer: coarse)').matches?1024:2048
  const texture=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  const target=gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture,0)
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Missing pressure suit depth target')
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.bindTexture(gl.TEXTURE_2D,null)
  return [
    {vertex,fragment:'void main(){}',draw(gl,small,pass,u){
      if(pass===1||pass===4)return
      if(pose.every((value,i)=>value===shadowPose[i]))return
      gl.uniform1i(u.castShadow,1)
      gl.bindFramebuffer(gl.FRAMEBUFFER,target)
      gl.viewport(0,0,size,size)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.3,2)
      draw(gl,small,0)
      shadowPose.set(pose)
      gl.disable(gl.POLYGON_OFFSET_FILL)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
    }},
    {vertex,fragment,draw(gl,small,pass,u){
      gl.uniform1i(u.castShadow,0)
      gl.activeTexture(gl.TEXTURE4)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.uniform1i(u.suitShadow,4)
      gl.activeTexture(gl.TEXTURE5)
      gl.bindTexture(gl.TEXTURE_2D,ink)
      gl.uniform1i(u.suitInk,5)
      gl.activeTexture(gl.TEXTURE1)
      draw(gl,small,pass)
    }}
  ]
}

export const finishes=lightProjection+`
in float wearMask;
uniform highp sampler2DShadow suitShadow;
uniform highp sampler2D suitInk;

float visibility(vec3 p,vec3 N){
 vec3 uv=lightSpace(p+.004*N)*.5+.5;
 if(max(abs(uv.x-.5),abs(uv.y-.5))>.496)return 1.;
 vec2 texel=1./vec2(textureSize(suitShadow,0));
 float v=0.;
 for(int i=0;i<9;i++){
   float a=2.4*float(i);
   vec2 d=vec2(cos(a),sin(a))*sqrt(float(i))*.82;
   v+=texture(suitShadow,vec3(uv.xy+d*texel,uv.z-.00045));
 }
 return v/9.;
}
vec3 stamp(vec2 p,vec2 wh,float index,float footprint){
 vec2 uv=p/wh+.5;
 if(any(greaterThan(abs(uv-.5),vec2(.496))))return vec3(0.);
 vec2 cell=vec2(mod(index,2.),floor(index*.5));
 float mip=clamp(log2(512.*footprint/wh.x),0.,5.);
 return textureLod(suitInk,(cell+uv)*vec2(.5,.25),mip).rgb;
}
vec3 transfers(float footprint){
 vec3 code=vec3(0.);
 vec2 side=vec2(-sign(raw.x)*raw.z,-raw.y);
 if(part==15&&raw.y< -1.54&&abs(raw.x)>1.96){
   code=stamp(side-vec2(-sign(raw.x)*.031,1.789),vec2(.465,.222),raw.x<0.?0.:1.,footprint);
 }else if(part==0){
   if(raw.z< -1.566&&abs(raw.x)<.378&&raw.y< -1.04)
     code=stamp(vec2(-raw.x,-raw.y-1.137),vec2(.405,.118),3.,footprint);
   else if(raw.z< -1.1&&raw.y>-.03)
     code=stamp(vec2(-raw.x,.066+raw.y*-1.),vec2(.354,.058),6.,footprint);
   else if(raw.x>.83&&raw.y>-.422&&raw.y<-.17)
     code=stamp(side-vec2(-.235,.305),vec2(.168,.078),2.,footprint);
   else if(raw.x<-.83&&raw.y>-.422&&raw.y<-.17)
     code=stamp(side-vec2(.235,.305),vec2(.168,.078),4.,footprint);
   else if(raw.z>.765&&raw.y< -1.63){
     if(raw.x<0.)code=stamp(vec2(raw.x+.815,-raw.y-1.856),vec2(.231,.083),6.,footprint);
     else code=stamp(vec2(raw.x-.815,-raw.y-1.856),vec2(.231,.093),4.,footprint);
   }
 }else if(part==4&&raw.z< -1.5&&raw.y< -1.6)
   code=stamp(vec2(-raw.x,-raw.y-2.094),vec2(.268,.113),7.,footprint);
 else if(part==14&&abs(raw.x)>1.1&&abs(raw.y)<.157)
   code=stamp(side-vec2(sign(raw.x)*.147,-.015),vec2(.109,.046),5.,footprint);
 return code;
}

// Isotropic GGX with correlated Smith masking and Schlick Fresnel.
// Broaden the lobe for large light sources and the pixel footprint.
vec3 highlight(vec3 N,vec3 V,vec3 L,vec3 F0,float a){
 vec3 H=normalize(L+V);
 float nl=sat(dot(N,L)),nv=max(.002,dot(N,V));
 float nh=sat(dot(N,H)),vh=sat(dot(V,H));
 float aa=a*a;
 float d=aa/(3.14159*sq(nh*nh*(aa-1.)+1.));
 float v=.5/max(.0001,nl*sqrt(nv*nv*(1.-aa)+aa)+nv*sqrt(nl*nl*(1.-aa)+aa));
 return mix(F0,vec3(1.),pow(1.-vh,5.))*nl*d*v;
}
`
