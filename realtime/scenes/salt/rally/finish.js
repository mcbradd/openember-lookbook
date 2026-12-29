import {noiseGLSL} from './desert.js'

/** Separate factory finishes share the same measured world-space occlusion volumes. */
export function coat(T,m,u,far){
 for(const [name,mat] of Object.entries(m)){
   const fieldIndex=['enamel','fold','edge','underside','arch','rubber','tread','sidewall','bead','rim','steel','hub','frame','vent','cabin','glass','windshield','lamp','chrome','spring','seat'].indexOf(name)
   const rubber=['tread','rubber','sidewall'].includes(name)
   const paint=['enamel','fold','edge','rim'].includes(name)
   const glass=['glass','windshield'].includes(name)
   mat.customProgramCacheKey=()=>[name,far].join('-')
   mat.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,u)
     shader.vertexShader='varying vec3 vRallyWorld,vRallyLocal;\n'+shader.vertexShader
     shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
     vRallyWorld=(modelMatrix*vec4(transformed,1.)).xyz;vRallyLocal=position;`)
     shader.fragmentShader=`varying vec3 vRallyWorld,vRallyLocal;
       uniform mat4 shadowMatrix,toRig;
       uniform sampler2D tireShadow,coatCorrection;
       vec3 pigmentAt(vec3 P){
         vec3 q=clamp((P-vec3(-1.68,-.12,-2.9))/vec3(3.36,2.64,5.82),0.,1.);
         q.x=abs(q.x-.5)*2.;q*=vec3(20.,16.,29.);
         float iz=floor(q.z);
         vec2 st=(vec2(iz*21.+q.x,${fieldIndex}.0*17.+q.y)+.5)/vec2(630.,357.);
         vec3 a=texture2D(coatCorrection,st).rgb;
         vec3 b=texture2D(coatCorrection,st+vec2(iz<29.?21./630.:0.,0.)).rgb;
         return exp2(mix(a,b,fract(q.z))*5.-2.5);
       }
       uniform highp sampler3D visibilityField;
       uniform float lightAngle;
       ${noiseGLSL}
       float contactShadow(vec3 P){
         vec4 clip=shadowMatrix*vec4(P,1);vec3 q=clip.xyz/clip.w*.5+.5;
         if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;
         vec2 texel=vec2(.0014);float s=0.;
         for(int k=0;k<4;k++){
           vec2 jitter=vec2((k==0||k==3)?.63:-.63,k<2?.63:-.63);
           s+=step(texture2D(tireShadow,q.xy+texel*jitter).r+.0006,q.z)*.25;
         }
         return s;
       }\n`+shader.fragmentShader
     shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec3 worldN=inverseTransformDirection(normal,viewMatrix);
       vec3 surface=(toRig*vec4(vRallyWorld+worldN*.064,1.)).xyz;
       vec3 coord=(surface-vec3(-1.68,-.12,-2.9))/vec3(3.36,2.64,5.82);
       vec2 vis=texture(visibilityField,clamp(coord,.001,.999)).rg;
       float hemi=mix(vis.y,vis.x,clamp(worldN.y*.39+.63,0.,1.));
       float sunBlock=contactShadow(vRallyWorld+worldN*.012);
       vec3 fittedPigment=pigmentAt((toRig*vec4(vRallyWorld,1.)).xyz);
       diffuseColor.rgb*=fittedPigment;
       ${rubber?`
         float grain=noise2(vRallyLocal.yz*630.+vRallyLocal.x*319.);
         float radius=length(vRallyLocal.yz);float a=atan(vRallyLocal.z,vRallyLocal.y);
         float siping=sin(a*149.+vRallyLocal.x*9.)*.5+.5;
         float molded=(1.-smoothstep(.0005,.003,abs(radius-(.444+floor((radius-.444)/.011+.5)*.011))))*
             smoothstep(.416,.440,radius)*(1.-smoothstep(.49,.52,radius));
         diffuseColor.rgb*=.83+.30*grain+.10*molded;
         float onTop=smoothstep(-.25,.90,worldN.y)*(.65+.35*grain);
         float dust=onTop*(.45+.38*siping);
         diffuseColor.rgb+=vec3(.066,.071,.071)*dust*(1.-sunBlock*.83);
         roughnessFactor=clamp(roughnessFactor+.08*grain-.085*molded,.3,.95);
       ` : ''}
       ${paint?`
         float grain=noise2(vRallyLocal.xz*1220.+vRallyLocal.y*855.);
         roughnessFactor*=.96+grain*.10;
         diffuseColor.rgb*=.975+.045*grain;
       ` : ''}
     `)
     shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
       reflectedLight.directDiffuse*=1.-.88*sunBlock;
       reflectedLight.directSpecular*=1.-.98*sunBlock;
       reflectedLight.indirectDiffuse*=mix(.095,1.,pow(hemi,1.45));
       reflectedLight.indirectSpecular*=mix(.12,1.,hemi*hemi);
     `)
     if(rubber)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       float radialFraction=smoothstep(.327,.46,radius)*(1.-smoothstep(.55,.63,radius));
       float exposed=abs(worldN.x)*(.44+.56*max(.0,worldN.y))+.63*max(0.,worldN.y);
       float grazing=pow(1.-abs(dot(worldN,normalize(cameraPosition-vRallyWorld))),2.);
       float powderReflect=(.029+.085*radialFraction)*pow(clamp(exposed,0.,1.),1.1)+.087*max(0.,worldN.y);
       outgoingLight+=vec3(.93,.98,1.)*(powderReflect+.041*grazing)*(.42+.58*hemi)*(1.-.73*sunBlock);
       #include <opaque_fragment>`)
     if(glass)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 V=normalize(cameraPosition-vRallyWorld);float fres=pow(1.-abs(dot(worldN,V)),3.);
       outgoingLight+=vec3(.015,.023,.030)*(.15+.68*fres);
       diffuseColor.a=clamp(diffuseColor.a+fres*.34,.1,.94);
       #include <opaque_fragment>`)
   }
 }
}
