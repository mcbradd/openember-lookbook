// The camera, clock and satellite are shared by the offline film and the study.
export const optics = `
uniform vec4 framing;
uniform vec2 filmOffset;

float sceneTime(){return mod(time,15.);}
float phase(){return TAU*sceneTime()/15.;}
vec3 moonStart(){return vec3(.48,.28,.073);}
float pushIn(){return sq(sin(.5*phase()));}
vec3 moonTangent(){
  vec3 across=normalize(vec3(-.28,.48,0.));
  vec3 forward=normalize(cross(moonStart(),across));
  return (.66144*across+.75*forward)*length(moonStart());
}
vec3 moonCenter(){
  float angle=phase()-.8*pushIn();
  return cos(angle)*moonStart()+sin(angle)*moonTangent();
}
float burst(){
  float transit=exp(-sq((sceneTime()-7.5)/.69));
  float pulse=smoothstep(0.,.12,strike.z)*exp(-sq((strike.z-.14)/.66));
  return max(transit,pulse);
}

// A high approach and low return meet on the line of transit.
vec3 cameraAxis(){
  vec3 eclipse=normalize(-cos(.8)*moonStart()+sin(.8)*moonTangent());
  vec2 angle=vec2(atan(eclipse.x,eclipse.z),asin(eclipse.y))*pushIn()
            +vec2(.21,.23)*sin(phase())+orbit;
  angle.y=clamp(angle.y,-1.36,1.36);
  return vec3(sin(angle.x)*cos(angle.y),sin(angle.y),cos(angle.x)*cos(angle.y));
}
vec3 eye(){
  float distanceScale=framing.w>0.?framing.w:1.;
  return cameraAxis()*max(1.4,distanceScale*mix(4.5,1.55,pushIn()));
}
mat3 cameraBasis(){
  vec3 back=cameraAxis();
  vec3 right=normalize(cross(vec3(0.,1.,0.),back));
  vec3 up=cross(back,right);
  float roll=.10*sin(phase())*pushIn();
  return mat3(right*cos(roll)+up*sin(roll),up*cos(roll)-right*sin(roll),back);
}
float focalPixels(){
  float scale=framing.z>0.?framing.z:1.;
  float fit=min(resolution.y,resolution.x*1.12);
  return fit*(1386./768.)*scale*(1.+.09*sq(pushIn()));
}
vec2 opticalCenter(){
  return resolution*(vec2(.5,.5+38./768.*(1.-pushIn()))+framing.xy)+filmOffset;
}
vec4 project(vec3 world){
  vec3 local=(world-eye())*cameraBasis();
  float w=-local.z;
  vec2 xy=2.*(local.xy*focalPixels()+(opticalCenter()-.5*resolution)*w)/resolution;
  return vec4(xy,w*1.001001-.050025,w);
}
vec3 viewRay(vec2 fragCoord){
  return normalize(cameraBasis()*vec3(fragCoord-opticalCenter(),-focalPixels()));
}
`
