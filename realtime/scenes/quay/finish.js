/** Screen-space contact shading and camera lens diffusion. Both use this view's depth and light. */
export function finish(T, renderer){
  const target=new T.WebGLRenderTarget(912,608,{type:T.HalfFloatType,depthBuffer:true,samples:4})
  target.depthTexture=new T.DepthTexture(912,608,T.UnsignedIntType)
  const vertexShader=`
    varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
  `
  const scene=new T.Scene(),camera=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2))
  scene.add(quad)
  // Transparent splash meshes overlap on the rainy roof. Keep the stage's
  // multisample lighting and depth, but blend rain at four fixed subpixels
  // per pixel to avoid order-dependent multisample blending on the GPU.
  const rain=new T.WebGLRenderTarget(1824,1216)
  const night=new T.WebGLRenderTarget(912,608,{type:T.HalfFloatType,depthBuffer:false})
  const prepare=new T.ShaderMaterial({vertexShader,depthFunc:T.AlwaysDepth,
    uniforms:{depthMap:{value:target.depthTexture}},
    fragmentShader:`
      uniform sampler2D depthMap;
      void main(){
        gl_FragDepth=texelFetch(depthMap,ivec2(gl_FragCoord.xy)/2,0).r;
        gl_FragColor=vec4(0.);
      }`})
  const resolve=new T.ShaderMaterial({vertexShader,depthTest:false,depthWrite:false,
    uniforms:{base:{value:target.texture},drops:{value:rain.texture}},
    fragmentShader:`
      uniform sampler2D base,drops;
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy);
        vec4 layer=texture2D(drops,gl_FragCoord.xy/vec2(912.,608.));
        vec3 color=texelFetch(base,p,0).rgb*(1.-layer.a)+layer.rgb;
        gl_FragColor=vec4(color,1.);
      }`})
  function rainPass(source,view,drops){
    const background=source.background,mask=view.layers.mask,clear=renderer.autoClear
    const shadows=renderer.shadowMap.autoUpdate
    try{
      for(const mesh of drops)mesh.layers.set(1)
      renderer.setRenderTarget(target);renderer.render(source,view)
      quad.material=prepare
      renderer.setRenderTarget(rain);renderer.render(scene,camera)
      source.background=null;view.layers.set(1)
      renderer.autoClear=false;renderer.shadowMap.autoUpdate=false
      renderer.render(source,view)
      quad.material=resolve
      renderer.setRenderTarget(night);renderer.render(scene,camera)
    }finally{
      for(const mesh of drops)mesh.layers.set(0)
      source.background=background;view.layers.mask=mask
      renderer.autoClear=clear;renderer.shadowMap.autoUpdate=shadows
    }
  }
  const blurTargets=Array.from({length:2},()=>new T.WebGLRenderTarget(228,152,{
    type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter
  }))
  const blur=new T.ShaderMaterial({depthWrite:false,depthTest:false,vertexShader,uniforms:{
    tex:{value:null},axis:{value:new T.Vector2()},first:{value:1}},
    fragmentShader:`
      uniform sampler2D tex;
      uniform vec2 axis;
      uniform float first;
      varying vec2 uv0;
      vec3 readTap(vec2 p){
        vec3 c=texture2D(tex,p).rgb;
        if(first>.5){
          float hot=smoothstep(.60,1.40,max(c.r,max(c.g,c.b)))*smoothstep(.07,.29,c.r-1.18*c.g);
          // Include yellow lantern glass and window light in the night diffusion.
          if(first>1.5)hot=max(hot,smoothstep(.78,1.03,c.r)*smoothstep(.48,.78,c.g)*(1.-smoothstep(.46,.80,c.b)));
          c*=hot;
        }
        return c;
      }
      void main(){
        vec3 c=readTap(uv0)*.195;
        for(int k=1;k<=5;k++){
          float f=float(k), w=exp(-f*f*.117)*.195;
          c+=(readTap(uv0+axis*f)+readTap(uv0-axis*f))*w;
        }
        gl_FragColor=vec4(c,1.);
      }`})
  const composite=new T.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader,uniforms:{
    tex:{value:target.texture},depthMap:{value:target.depthTexture},bloom:{value:blurTargets[1].texture},
    pxScale:{value:100},glow:{value:.10},macro:{value:0}},
    fragmentShader:`
      uniform sampler2D tex,depthMap,bloom;
      uniform float pxScale,glow,macro;
      varying vec2 uv0;
      float depth(vec2 p){return texture2D(depthMap,p).r*89.95;}
      void main(){
        vec3 c=texture2D(tex,uv0).rgb;
        vec2 pixel=vec2(1./912.,1./608.);
        float here=depth(uv0);
        float lens=.53+macro*min(2.,max(0.,abs(here-15.75)-.91)*.97);
        vec3 neighbors=texture2D(tex,uv0+pixel*vec2(.7,.7)*lens).rgb+texture2D(tex,uv0+pixel*vec2(-.7,.7)*lens).rgb+
          texture2D(tex,uv0+pixel*vec2(.7,-.7)*lens).rgb+texture2D(tex,uv0+pixel*vec2(-.7,-.7)*lens).rgb;
        c=mix(c,neighbors*.25,.63);
        vec2 grad=vec2(dFdx(here)*912., dFdy(here)*608.);
        float occ=0.;
        for(int i=0;i<20;i++){
          float f=float(i)+.5;
          float r=.031+.221*sqrt(f/20.);
          float a=f*2.39996;
          vec2 off=vec2(cos(a),sin(a))*pixel*r*pxScale;
          float d=here+clamp(dot(grad,off),-r*4.,r*4.)-depth(uv0+off);
          occ+=smoothstep(.008,r*.61+.009,d)*(1.-smoothstep(.25,1.1,d));
        }
        c*=1.-occ*.031;
        vec3 diffuseGlow=texture2D(bloom,uv0).rgb;
        // A soft shoulder keeps hot ceramic surfaces from picking up a second highlight.
        float shoulder=1.-smoothstep(.22,.75,c.r);
        c+=diffuseGlow*glow*mix(1.,shoulder,step(.3,glow));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  function render(source,view,scale,shot,drops){
    const prev=renderer.getRenderTarget()
    const stage=shot===1?night:target
    if(shot===1)rainPass(source,view,drops)
    else{renderer.setRenderTarget(target);renderer.render(source,view)}
    quad.material=blur
    blur.uniforms.tex.value=stage.texture;blur.uniforms.axis.value.set(1/228,0);blur.uniforms.first.value=shot===1?2:1
    renderer.setRenderTarget(blurTargets[0]);renderer.render(scene,camera)
    blur.uniforms.tex.value=blurTargets[0].texture;blur.uniforms.axis.value.set(0,1/152);blur.uniforms.first.value=0
    renderer.setRenderTarget(blurTargets[1]);renderer.render(scene,camera)
    quad.material=composite
    composite.uniforms.tex.value=stage.texture
    composite.uniforms.pxScale.value=scale;composite.uniforms.macro.value=shot===2?1:0;composite.uniforms.glow.value=shot===1?.52:shot===2?.13:.038
    renderer.setRenderTarget(prev);renderer.render(scene,camera)
  }
  return {render,dispose(){for(const o of [target,rain,night,prepare,resolve,...blurTargets,composite,blur,quad.geometry])o.dispose()}}
}
