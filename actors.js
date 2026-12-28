export const deform = `
layout(location=0) in vec3 xyz;
layout(location=1) in float material;
layout(location=2) in vec2 local;
layout(location=3) in vec2 bary;
out vec2 source, param;
out vec3 edge;
flat out int part;
void main(){
  float t=time;
  vec2 p=xyz.xy;
  part=int(material);
  param=local;
  source=p;
  edge=vec3(bary,1.-bary.x-bary.y);
  float w=1.;
  if(shot==0){
    p=headMotion(xyz);
    p.x+=smoothstep(992.,1125.,xyz.x)*14.;
    p.y-=14.*(1.-smoothstep(0.,55.,p.y));
  }else if(shot==1){
    float stroke=sin(.51*t);
    float nearPass=.5-.5*cos(.36*t);
    float closeness=nearPass*(.44+.89*amount)+amount*.62;
    float flap=sin(1.22*t-p.x*.009);
    if(part==1)p.y+=flap*33.*(1.-smoothstep(105.,428.,p.x));
    if(part==4)p.y+=flap*28.*smoothstep(847.,1032.,p.x);
    if(part>=10||part==3){
      float reach=local.x;
      float phase=t*1.48-reach*5.+material*1.34;
      p.y+=reach*(sin(phase)*21.+sin(phase*.53)*9.);
      p.x+=reach*8.*cos(phase*.85);
    }
    vec2 axis=vec2(655,177);
    w=1.-xyz.z*.00038*closeness;
    p=axis+(p-axis)*(.98+.37*closeness)/w;
    p+=vec2(49.*cos(.36*t)-36.*stroke+pointer.x*9.,13.*sin(.71*t)-14.*closeness+pointer.y*7.);
    // The source ends at the camera gate. Keep the trailing tips beyond it.
    p.x+=smoothstep(990.,1125.,xyz.x)*84.;
    p.y-=max(0.,p.y+5.)*(1.-smoothstep(0.,46.,xyz.y));
  }else if(shot==3){
    p.x+=pointer.x*xyz.z*.029;
    p.y+=pointer.y*xyz.z*.016;
  }else{
    vec2 center=vec2(833,177);
    if(part==40||part==43){
      vec2 a=p-center;
      float yaw=.24*sin(.66*t)+pointer.x*.13;
      a.x=a.x*cos(yaw)+xyz.z*sin(yaw);
      w=1.+a.x*sin(yaw)*.00061;
      p=center+rot(.046*sin(.71*t))*a*.87/w+vec2(-15.+3.*sin(t*.41),13.+7.*sin(.93*t));
    }else if(part>=50){
      float id=material-50.;
      float seed=hash(id+5.);
      float theta=id*2.4+t*(.115+.163*seed)*(.5+amount);
      vec2 orbit=vec2(cos(theta),sin(theta));
      vec2 shard=rot(theta+t*(seed-.5)*1.6)*(p-vec2(633,83));
      p=vec2(818,190)+orbit*vec2(190.+seed*51.,167.+seed*38.)+
        shard*(.1+.82*pow(hash(id+18.),2.))*(.86+.2*orbit.y);
    }else{
      float tail=smoothstep(700.,742.,p.x);
      p.y+=tail*(8.*sin(t*5.6-tail*5.)+3.*sin(t*9.-tail*8.)-5.*gust());
      p.x+=tail*(gust()*6.+steering*10.);
    }
  }
  gl_Position=vec4((toScreen(p)*vec2(2,-2)+vec2(-1,1))*w,0.,w);
}`

export const material = `
in vec2 source, param;
in vec3 edge;
flat in int part;
out vec4 frag;
vec3 env(vec2 uv){
  // The scene target uses GL's bottom-left origin.
  return texture(world,vec2(uv.x,1.-uv.y)).rgb;
}
vec3 visor(vec2 p,vec3 c){
  vec2 glass=(p-vec2(689,197))/vec2(129,155);

  float slope=mix(332.-(p.x-619.)*.49,305.-(p.x-674.)*.79,smoothstep(657.,680.,p.x));
  float mask=(1.-smoothstep(.97,1.,length(glass)))*(1.-smoothstep(0.,2.,p.y-slope))
    *(1.-smoothstep(0.,2.,p.x-772.+min(0.,(p.y-161.)*.48)));
  float heat=.55+.24*sin(time*3.2)+.12*sin(8.*time);
  c+=vec3(1.,.34,.05)*heat*band(p.x-583.,.016)*.39;
  if(mask>.001){
    vec3 normal=normalize(vec3(glass*.68,sqrt(max(.02,1.-dot(glass,glass)*.79))));
    vec3 dir=reflect(vec3(0,0,-1),normal);
    vec2 lookup=vec2(.345,.385)+vec2(-.26,.365)*dir.xy;
    lookup+=vec2(tilt()*1.24+.055*sin(time*.77),.013*sin(time*1.34))+pointer*.067;
    vec2 st=toScreen(lookup*extent);
    vec3 reflection=mix(texture(landscape,lookup).rgb,env(st),smoothstep(.0,.065,min(min(st.x,st.y),min(1.-st.x,1.-st.y))));
    float sheen=pow(1.-normal.z,2.);
    vec3 mirror=reflection*vec3(.89,.74,.58)*(.74+sheen)+vec3(.044,.019,.009);
    c=mix(c,mirror,mask*.86);
    c+=mask*(vec3(1.,.58,.26)*(.19*sheen+band(glass.x+.51+tilt()*4.+glass.y*.32,38.)*.17));
  }
  return c;
}
vec3 leviathan(vec2 p,vec3 c){
  if(part==2){
    vec2 eye=rot(.43)*(p-vec2(652.,170.));
    vec2 e=eye/vec2(35.,18.);
    float r=length(e);
    if(r<1.15){
      float blink=1.-smoothstep(.024,.23,abs(mod(time+1.1,8.7)-4.35));
      float gap=sqrt(max(0.,1.-sq(e.x)))*(1.-blink);
      vec2 pupil=e-.12*pointer-vec2(.12*sin(.74*time),.034);
      float iris=band(length(pupil)-.61,7.)*(.7+.3*sin(atan(pupil.y,pupil.x)*38.));
      vec3 lens=vec3(.003,.03,.052)+iris*vec3(.024,.24,.33);
      vec2 bend=vec2(.51,.065)+rot(-.43)*e*vec2(.27,.165)+pointer*.062;
      lens+=env(bend)*(.25+.43*sq(r))*(1.-smoothstep(.8,1.1,r));
      lens+=bell((pupil+vec2(.32,.38))*vec2(6.,11.))*vec3(.73,.96,1.);
      vec2 lid=vec2(eye.x,sign(eye.y)*(19.+abs(eye.y)*.33));
      vec3 skin=texture(plate,(rot(-.43)*lid+vec2(652,170))/extent).rgb;
      c=mix(c,mix(skin,lens,1.-smoothstep(gap-.11,gap,abs(e.y))),1.-smoothstep(.94,1.1,r));
    }
  }
  float silver=fbm(vec3(p*.042+vec2(time*.57,0),time*.28));
  c+=vec3(.17,.7,.94)*band(silver-.49,39.)*(.07+c.g*.34)*energy;
  return c;
}
// Flow coordinates follow the glass and the two front fenders. Each lane
// accumulates a refractive head and leaves a thinner, interrupted rivulet.
vec3 runoff(vec2 p,vec3 c){
  float t=time;
  float glass=smoothstep(535.,657.,p.x)*(1.-smoothstep(762.,859.,p.x))*(1.-smoothstep(215.,240.,p.y));
  float hood=smoothstep(.04,.32,c.r-c.g)*(1.-smoothstep(272.,352.,p.y));
  float wet=max(glass,hood)*smoothstep(137.,160.,p.y);
  float fall=p.y-145.;
  float lane=p.x+fall*(.53+glass*.26)+.003*fall*fall*glass-.28*fall*sin(p.x*.014);
  float x=lane/14.+.26*sin(lane*.105);
  float id=floor(x),seed=hash(id);
  float y=fract(fall/(42.+45.*seed)+seed*13.-t*(.21+.63*seed));
  float dx=(fract(x)-.5)*10.+1.2*sin(.115*p.y+seed*33.)+.51*sin(.31*p.y+id);
  float dy=(y-.81)*88.;
  float bead=bell(vec2(dx*.89,dy*.43));
  float line=band(dx,2.5)*(.22+.53*seed)*smoothstep(.17,.82,y)*(1.-smoothstep(.81,.84,y));
  float wetness=wet*(bead+line*.7)*amount*1.6;
  float channel=band(p.y-237.+.077*(p.x-560.)+1.3*sin(.075*p.x+t*3.),.8)
    *smoothstep(535.,570.,p.x)*(1.-smoothstep(683.,745.,p.x));
  c=mix(c,texture(plate,(p+vec2(dx*3.,2.))/extent).rgb,sat(wetness*.79));
  c+=vec3(.69,.8,.95)*(.37*wetness+.66*amount*channel)*(.5+energy);
  // Fine drops in the clear coat pick up the passing neon.
  vec2 cell=p/4.7;
  vec2 cellID=floor(cell);
  float drop=hash(dot(cellID,vec2(1.,123.)));
  vec2 rel=fract(cell)-vec2(.26+.49*drop,.5+.18*sin(drop*43.));
  float glint=bell(rel*vec2(11.,15.))*smoothstep(.66,.88,drop);
  c+=vec3(.89,.92,1.)*glint*wet*amount*(.47+.46*sin(7.*t+drop*67.));
  float sweep=band(p.x+p.y*.4-mod(time*147.,1570.),.017);
  float pulse=neon(p.x);
  return c*(.77+.23*pulse)+vec3(.8,.87,1.)*(sweep*(.06+c.r*.27)+wetness*.11);
}
void main(){
  vec2 p=source;
  vec3 c=texture(plate,p/extent).rgb;

  if(part>=10&&part<20)c+=vec3(.012,.099,.13)*sin(param.y*3.14);
  if(shot==0)c=visor(p,c);
  if(shot==1){
    c=leviathan(p,c);
    if(part==1){
      vec2 screen=gl_FragCoord.xy/resolution;
      c=mix(texture(world,screen).rgb,c,.92*(1.-smoothstep(.51,1.,param.y)));
    }
  }
  if(shot==3)c=runoff(p,c);
  if(shot==4){
    vec2 d=(p-vec2(833,180))/vec2(106,110);
    float r=length(d);
    if(part==43){
      if(r>1.21)discard;
      vec2 h=.5+d*.41+pointer*.027+vec2(.009*sin(time*.54),0.);
      float mist=fbm(vec3(h*vec2(58.,28.)-vec2(0,time*2.7),time*.52));
      vec3 valley=texture(haven,h).rgb;
      float falls=smoothstep(.31,.39,h.y)*(1.-smoothstep(.7,.78,h.y))*smoothstep(.52,.89,valley.b);
      c=texture(haven,h+falls*vec2(.004,.024)*(mist-.5)).rgb;
      c+=vec3(.3,.59,.47)*mist*falls;
    }else if(part==40){
      // Reject the warm sky at the broken outside edge of the source ring.
      if(param.y>.78&&c.r>.57&&c.r-c.b>.14)discard;
      c*=vec3(.82,.91,1.);
      c+=vec3(.58,1.,.79)*band(param.y,9.)*(.72+.21*sin(time*1.9+param.x*24.));
    }else if(part>=50){
      c*=vec3(.64,.73,.87);
    }else c*=vec3(1.15,.9,.75);
  }
  if(pass==4){
    vec3 line=smoothstep(vec3(0.),fwidth(edge)*1.15,edge);
    c=mix(vec3(.34,.94,.94),c*.48,min(line.x,min(line.y,line.z)));
  }
  frag=vec4(c,1.);
}`
