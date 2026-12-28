// The environment is rendered first so glass can sample this frame's lighting.
export const common = `
precision highp sampler3D;
uniform sampler2D plate, landscape, haven, world;
uniform sampler3D field;
uniform float amount;
const vec2 extent=vec2(1125.,500.);
vec2 toScreen(vec2 p){return (p/extent-origin())/crop();}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float noise(vec3 p){return texture(field,p/64.).r;}
float fbm(vec3 p){
  float v=.52*noise(p);
  p=p.yzx*2.07+13.;
  v+=.27*noise(p);
  p=p.yzx*2.13-9.;
  return v+.14*noise(p)+.07*noise(p*2.05);
}
float band(float x,float scale){return exp(-abs(x)*scale);}
float hash(float x){return fract(sin(mod(x,728.19)*13.721)*4385.312);}
float gust(){return .81+.36*sin(time*2.3)+.25*sin(time*4.7);}
float tilt(){return .028*sin(time*.8)+pointer.x*.04;}
vec2 headMotion(vec3 p){
  float neck=1.-smoothstep(390.,464.,p.y);
  vec2 xy=rot(tilt()*neck)*(p.xy-vec2(823,390))+vec2(823,390);
  xy+=neck*vec2(4.*sin(time*.51)+pointer.x*5.,3.5*sin(time*1.34)+5.*pointer.y);
  return xy+neck*p.z*vec2(.05*sin(time*.77)+.055*pointer.x,.034*pointer.y);
}
float neon(float x){
  float bank=floor((x+15.)/80.);
  float event=noise(vec3(bank,3.,time*3.2));
  return 1.-.86*smoothstep(.68,.83,event)*(.55+.45*sin(71.*time+bank))-.06*noise(vec3(time*14.,bank,1.));
}
`

export const background = `
in vec2 uv;
out vec4 frag;
// Short front-to-back integration with a second density tap toward the light.
vec3 atmosphere(vec3 sky,vec2 p,float mask,float light,bool hot){
  if(mask<.01)return sky;
  vec3 sum=vec3(0.);
  float transmission=1.;
  vec2 drift=hot?vec2(-time*(steering-.5)*.91,time*.53):vec2(-time*.33,0.);
  vec3 ray=vec3(p*vec2(8.,10.)+drift,time*.14);
  ray.xy+=.74*noise(ray*.67);
  for(int i=0;i<7;i++){
    vec3 r=ray+vec3((p-.5)*.28, .37)*float(i);
    float density=fbm(r);
    float shade=sat(.52+2.6*(density-fbm(r+vec3(.16,.34,-.19))));
    float alpha=.34*smoothstep(.36,.77,density)*mask;
    vec3 lit=hot?mix(vec3(.055,.033,.035),vec3(.87,.31,.084)*light,shade):
                 mix(vec3(.062,.11,.18),vec3(.54,.64,.74)*light,shade);
    sum+=transmission*alpha*lit;
    transmission*=1.-alpha;
  }
  return sky*transmission+sum;
}
vec3 eruption(vec2 p){
  float t=time;

  float plume=bell((p-vec2(.28,.23))*vec2(7.,4.));
  float pulse=.85+.32*sin(3.2*t)+.14*sin(8.*t)+.09*sin(13.*t);
  float cloud=1.-smoothstep(.27,.42,p.y);
  vec2 drift=vec2((steering-.5)*.038*sin(.52*t),.026*sin(t*.72));
  vec2 turbulence=vec2(fbm(vec3(p*14.,t*.36)),fbm(vec3(p*21.,t*.51)))-.5;
  vec2 at=p+cloud*(drift+.044*turbulence);
  vec3 c=texture(landscape,at).rgb;
  float hot=smoothstep(.23,.78,c.r-c.b)*smoothstep(.35,.5,p.y);
  if(hot>.01){
    // Two offset phases carry the crust downhill without a visible loop seam.
    float u=fract(t*.78),v=fract(u+.5);
    // Tangent changes sign at the three hairpins in the main river.
    float slope=mix(.48,-1.,smoothstep(.41,.47,p.y));
    slope=mix(slope,1.47,smoothstep(.515,.567,p.y));
    slope=mix(slope,-1.3,smoothstep(.643,.69,p.y));
    slope=mix(slope,.43,smoothstep(.775,.837,p.y));
    slope=mix(slope,-.95,smoothstep(.846,.914,p.y));
    vec2 velocity=vec2(slope,.53)*(.008+.019*amount);
    vec3 crust=mix(texture(landscape,at-(u-.5)*velocity).rgb,
                   texture(landscape,at-(v-.5)*velocity).rgb,abs(2.*u-1.));
    float stream=fbm(vec3(p*vec2(75.,49.)+turbulence*3.-velocity*t*86.,t*.19));
    c=mix(c,crust,.69*hot);
    c+=hot*vec3(.92,.46,.079)*((stream-.45)*2.+.19*pulse)*(.5+amount);
  }
  float fissure=fbm(vec3(p*vec2(74.,86.),2.));
  c+=vec3(.8,.13,.012)*smoothstep(.57,.87,p.y)*band(fissure-.57,125.)*
       smoothstep(.5,.78,noise(vec3(p*37.,t*.58)))*amount;
  float flame=fbm(vec3(p*vec2(31.,21.)+vec2(0,t*2.7),t*.41));
  c+=plume*vec3(1.,.38,.052)*(.2+pulse)*smoothstep(.37,.71,flame);
  c=atmosphere(c,p,cloud,.23+plume*(.87+pulse),true);
  return c+vec3(1.,.37,.08)*plume*pulse*.15;
}
vec3 abyss(vec2 p){
  float t=time;
  vec2 d=p-vec2(.62,-.06);
  vec3 water=vec3(.002,.043,.072)+vec3(.067,.32,.38)*bell(d*vec2(3.,2.7));
  float ripple=fbm(vec3(p*vec2(19.,88.)+vec2(.55*t,0),t*.33));
  float top=1.-smoothstep(.01,.116+.045*ripple,p.y);
  vec2 at=vec2(.5+(p.x-.57)*.24,.016+p.y*.22+.024*(ripple-.5));
  water=mix(water,texture(plate,at).rgb,top*.96);
  float diver=bell((p-vec2(.49,.82))*vec2(11.,10.));
  vec2 swim=p+vec2(.006*sin(.45*t),.009*sin(.73*t));
  water=mix(water,texture(plate,swim).rgb,smoothstep(.06,.78,diver)*smoothstep(.65,.77,p.y));
  return water;
}
vec3 pit(vec2 p){
  float t=time;
  vec2 q=p*extent;
  float floorMask=smoothstep(.566,.62,p.y);
  float rain=fbm(vec3(p*vec2(78,293),t*2.9));
  vec2 rip=vec2(.008,.015)*(rain-.5);
  vec3 c=texture(landscape,p+floorMask*rip).rgb;
  float lamp=neon(q.x);
  float lit=band(q.y+.171*q.x-222.,.043);
  c*=1.-(1.-lamp)*max(lit,floorMask*.78);
  // Preserve the painted tire contact and headlamp reflections on the road.
  float near=smoothstep(397.,414.,q.y+max(q.x-878.,0.)*.20);
  float under=smoothstep(163.,300.,q.x)*smoothstep(296.,376.,q.y);
  c*=1.-under*.92;
  c=mix(c,texture(plate,p+rip*vec2(1.,.56)).rgb,near);
  float steam=fbm(vec3(p*vec2(15.,12.)+vec2(-t*.55,t*.93),.48*t));
  float vent=bell((q-vec2(464.,218.))*vec2(.009,.022))+bell((q-vec2(961.,216.))*vec2(.009,.024));
  float spray=bell(vec2((q.x-614.)*.0014,(q.y-302.)*.016));
  c+=vec3(.95,.59,.56)*smoothstep(.34,.77,steam)*(vent*.57+spray*.41)*(.36+energy);
  c+=vec3(.28,.42,.58)*floorMask*smoothstep(.68,.92,rain)*.39;
  return c;
}
vec3 ruin(vec2 p){
  float t=time;
  float clouds=smoothstep(.12,.37,p.x)*(1.-smoothstep(.32,.49,p.y));
  float n=fbm(vec3(p*vec2(6.,11.)-vec2(t*.34,0.),t*.16));
  vec2 at=p+vec2(.021*sin(t*.51)+.023*(n-.5),.023*(n-.5))*clouds;
  vec3 c=texture(landscape,at).rgb*vec3(.77,.79,.86);
  float cycle=mod(t+4.5,10.7);
  float flash=(band(cycle-7.,13.)+.46*band(cycle-7.26,19.))*clouds;
  c=atmosphere(c,p,clouds*.74,.64+flash*2.,false);
  if(flash>.01){
    float arc=fbm(vec3(p.x*51.,.6,floor((t+4.5)/10.7)));
    float fork=abs(p.y-.19-.13*(arc-.5)-.061*sin(15.*p.x));
    c+=vec3(.49,.72,1.)*flash*band(p.x-.48,9.)*(.85+band(fork,320.)*6.);
  }
  float gully=bell(vec2((p.y-.566-.042*sin(p.x*13.))*13.,(p.x-.51)*2.2));
  float mist=fbm(vec3(p*vec2(13.,38.)+vec2(-t*.73,t*.13),t*.28));
  c=mix(c,vec3(.74,.8,.82),gully*smoothstep(.27,.79,mist)*.58);
  return c;
}
void main(){
  vec2 p=uv*crop()+origin();
  vec3 c;
  if(shot==0)c=eruption(p);
  else if(shot==1)c=abyss(p);
  else if(shot==3)c=pit(p);
  else c=ruin(p);
  frag=vec4(c,1.);
}`
