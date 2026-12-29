/** Trace a viewer ray through the measured convex crown and pavilion.
 * Illumination is a shared, low-frequency angular radiance model per setting. */
export function cutEmerald(ctx,root,variant) {
  const {T,add,optics,lamp}=ctx
  const geom=new T.BufferGeometry(),p=optics.faces.flatMap(face=>face.flatMap(i=>optics.vertices[i]))
  geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.computeVertexNormals()
  const planes=optics.planes.map(v=>new T.Vector4(...v))
  const lights=optics.lights.map(v=>new T.Vector4(...v))
  const shader=new T.ShaderMaterial({uniforms:{lamp,level:ctx.level,isolated:ctx.isolated,dim:{value:1},planes:{value:planes},lights:{value:lights},power:{value:optics.profiles[variant]}},
    vertexShader:`varying vec3 localP;varying vec3 localN;varying vec3 worldP;varying mat3 axes;
      void main(){localP=position;localN=normal;axes=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
      vec4 p=modelMatrix*vec4(position,1.);worldP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 localP;varying vec3 localN;varying vec3 worldP;varying mat3 axes;
      uniform vec4 planes[${planes.length}];uniform vec4 lights[${lights.length}];uniform float power[${lights.length}];uniform float level;uniform float isolated;uniform float dim;uniform float lamp;
      float studio(vec3 d){d=axes*d;d.xz=mat2(cos(lamp),-sin(lamp),sin(lamp),cos(lamp))*d.xz;
        float value=.004;for(int i=0;i<${lights.length};i++){value+=power[i]*exp((clamp(dot(d,lights[i].xyz),-1.,1.)-1.)*lights[i].w);}return value;}
      void main(){vec3 n=normalize(localN),d=normalize(transpose(axes)*(worldP-cameraPosition));vec3 r=reflect(d,n);
        float f=.05+.48*pow(1.-abs(dot(n,d)),5.);
        vec3 ray=refract(d,n,1./1.58),pos=localP+.001*ray;
        float flight=0.;float escape=.36;
        for(int bounce=0;bounce<5;bounce++){
          float near=1e6;vec3 side=vec3(0,0,1);
          for(int k=0;k<${planes.length};k++){
            vec4 plane=planes[k];float den=dot(plane.xyz,ray);
            if(den>0.){float t=-(dot(plane.xyz,pos)+plane.w)/den;if(t>.0001 && t<near){near=t;side=plane.xyz;}}
          }
          near=min(near,2.7);flight+=near;pos+=near*ray;
          if(dot(ray,side)>.778){ray=refract(ray,-side,1.58);escape=1.;break;}
          ray=reflect(ray,side);pos+=ray*.001;
        }
        vec3 color=studio(ray)*vec3(.004,.54,.32)*exp(-flight*vec3(1.5,.34,.42))*escape+f*studio(r);
        // Restore contrast across the dark pavilion and high-angle flashes.
        color=pow(max(color,vec3(0)),vec3(2.1))*vec3(.98,4.35,4.05);
        // A narrow white reflection sweeps the table as the camera moves.
        vec3 reflected=axes*r;
        reflected.xz=mat2(cos(lamp),-sin(lamp),sin(lamp),cos(lamp))*reflected.xz;
        float pane=smoothstep(.32,.66,reflected.z)*smoothstep(.08,.26,reflected.y)
          *smoothstep(-.22,.02,reflected.x)*(1.-smoothstep(.54,.78,reflected.x));
        color+=pane*vec3(.33,.39,.37);
        vec3 body=vec3(.003,.042,.021)*(1.-isolated);
        color=body*(1.-level)+color*level;
        gl_FragColor=vec4(max(vec3(0),color*dim),1.);
        #include <colorspace_fragment>
      }`})
  add(root,'oval faceted emerald',geom,shader)
  return shader
}
