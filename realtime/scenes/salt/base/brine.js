import {Reflector} from 'three/addons/objects/Reflector.js'
import {noiseGLSL} from '../rally/desert.js'

export function brine(stage) {
  const {T,scene,retain}=stage
  const geometry=new T.PlaneGeometry(1300,1300)
  const shader={
    uniforms:{...Reflector.ReflectorShader.uniforms,intensity:{value:1},clock:{value:0},mode:{value:0}},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 reflection;varying vec3 p;
      void main(){reflection=textureMatrix*vec4(position,1.);p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse;uniform float clock,mode,intensity;varying vec4 reflection;varying vec3 p;
      ${noiseGLSL}
      void main(){vec2 uv=reflection.xy/reflection.w;
        float wave=fb(p.xz*vec2(.53,2.7)+clock*vec2(-.09,.25))-.5;
        float ripple=wave*(1.-smoothstep(25.,165.,length(p-cameraPosition)));
        vec3 reflected=texture2D(tDiffuse,uv+vec2(ripple*.0018,ripple*.0029)).rgb;
        reflected*=1.+ripple*.09;
        vec3 c=mix(vec3(.29,.405,.327),reflected,min(1.,.81*intensity));
        if(mode==1.)c=vec3(.42); if(mode==2.)c=vec3(.11,.16,.19);
        if(mode==3.)c=vec3(.015,.28,.52); if(mode==4.)c=reflected*intensity;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }
  const water=new Reflector(geometry,{textureWidth:1024,textureHeight:576,multisample:0,clipBias:.00015,shader})
  water.rotation.x=-Math.PI/2;scene.add(water);retain(water,geometry)
  const reflect=water.onBeforeRender,skip=()=>{}
  return p=>{
    const u=water.material.uniforms
    u.intensity.value=p.intensity
    u.clock.value=p.time
    u.mode.value=['final','clay','mesh','ids','effects'].indexOf(p.pass)
    water.onBeforeRender=p.intensity>0&&(p.pass==='final'||p.pass==='effects')?reflect:skip
  }
}
