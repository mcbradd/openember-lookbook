import {body} from './surfaces.js'

// Store one impact per parent. Four vertices share its time and position,
// so children start exactly when their parent reaches the surface.
export function contacts(gl){
  let seed=381
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const data=[]
  for(let i=0;i<3400;i++){
    const x=random()*1450-150
    let y=500+random()*34,depth=random()
    if(i<1660&&x>=263&&x<1108){
      const j=body.findIndex(row=>row[0]>=x)
      const [ax,ay]=body[j-1], [bx,by]=body[j]
      y=ay+(by-ay)*(x-ax)/(bx-ax)+Math.pow(random(),2)*Math.min(86,303-ay)
      if(x>897&&x<1101&&random()>.61)y=167-(x-895)*.056
      depth=.25+random()*.44
    }else if(i<800)y=385+random()*112
    data.push(x,y,depth,random())
  }
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0)
  gl.vertexAttribDivisor(0,1)
  gl.bindVertexArray(null)
  return vao
}
export const trajectories = `
layout(location=0) in vec4 hit;
out vec4 color, shape;
void main(){
  float id=float(gl_VertexID)+1.;
  float x=hash(id),y=hash(id+364.),z=hash(id+132.),seed=hash(id+572.);
  float t=time,bias=steering*2.-1.;
  float scale=resolution.y/(500.*crop().y);
  vec2 pos;
  float size=1.,alpha=1.;
  vec3 tint;
  shape=vec4(0);
  if(shot==3){
    float child=float(gl_VertexID);
    float slope=-.058+.33*bias+.015*(hit.w-.5)+.008*sin(.92*t);
    float velocity=504.+hit.z*493.;
    float period=546./velocity+.165;
    float age=fract(hit.w+t/period)*period-546./velocity;
    pos=hit.xy;
    if(hit.y<305.)pos+=pointer*vec2(2.3,1.3)*smoothstep(149.,260.,hit.y);
    float light=.44+.56*sq(sin(11.*hit.w+time*1.8));
    tint=mix(vec3(.7,.85,1.),vec3(1.,.43,.4),.57*smoothstep(350.,940.,pos.x));
    if(child==0.){
      pos+=vec2(slope,1.)*age*velocity;
      size=6.+hit.z*hit.z*16.;
      alpha=(1.-step(0.,age))*(.14+.49*hit.z)*light;
      shape=vec4(slope,max(.49,.39*scale+hit.z*.39)/max(1.,size*scale),0.,0.);
    }else{
      float random=hash(float(gl_InstanceID)+child*813.);
      vec2 v=vec2((random-.5)*173.,-39.-99.*hash(random*518.));
      pos+=v*age+vec2(0.,741.*age*age);
      size=1.65+random*2.6;
      alpha=step(0.,age)*(1.-smoothstep(.01,.148,age))*1.16;
      shape.z=1.;
      tint=vec3(.84,.89,1.);
    }
  }else if(shot==1){
    float u=hash(id+608.)*17.+t*(.29+seed*.39);
    float phase=fract(u);
    float squeeze=smoothstep(.04,.21,phase)*(1.-smoothstep(.22,.71,phase));
    float travel=floor(u)+.2*phase+.8*smoothstep(.09,.42,phase);
    float depth=pow(z,3.);
    float a=.34*sin(u*1.17+seed*30.);
    pos=vec2(fract(x+.026*sin(u*1.52+x*16.)+.004*t)*1125.,
        fract(hash(id+210.)-travel*(.017+.039*depth))*557.-28.);
    size=11.+depth*35.;
    alpha=(.35+.57*depth)*(.74+.42*squeeze);
    tint=mix(vec3(.09,.86,1.),vec3(.64,.42,1.),seed*seed);
    shape=vec4(a,squeeze,u,seed);
  }else if(shot==0){
    float life=fract(y+t*(.087+.23*seed));
    float up=life*(254.+328.*z);
    pos=vec2(245.+(x-.38)*704.+(-.33+bias*.76)*up+29.*sin(life*6.+seed*31.),
             502.-up+10.*sin(life*12.+x*66.));
    if(id<235.){
      pos=vec2(312.+(x-.5)*(28.+life*144.)+life*bias*94.,180.-sin(life*3.14)*(32.+seed*124.));
    }
    // Mid-depth embers are swept along the moving convex helmet.
    vec2 center=headMotion(vec3(807,189,0));
    vec2 d=(pos-center)/vec2(251,231);
    float r=length(d);
    if(z<.8&&r<1.){
      pos=center+normalize(d)*vec2(251,231)*(1.+.058*(1.-r));
      pos.y-=5.*(1.-r);
    }
    float blink=sq(sin(t*(2.+seed*4.)+x*193.));
    size=(2.5+z*3.+pow(z,7.)*12.)*(.55+blink*.7);
    alpha=sin(life*3.14)*(.29+.95*blink);
    tint=mix(vec3(1.,.105,.012),vec3(1.,.71,.18),seed*seed);
    shape=vec4(.37+.84*cos(life*5.+x*56.),1.+seed*2.5,0.,0.);
  }else{
    float life=fract(y+t*(.047+z*.057)*(.55+amount));
    float radius=(1.-life)*(.72+seed*.28);
    float theta=x*6.283+life*(1.7+seed*2.)+sq(life)*3.2;
    pos=vec2(818,190)+vec2(cos(theta)*922.,sin(theta)*420.)*radius;
    pos+=radius*vec2((steering+.25)*gust()*53.,13.*sin(t*4.+x*45.));
    size=(2.+pow(z,4.)*15.)*(.45+radius);
    tint=mix(vec3(.21,.17,.12),vec3(.97,.54,.13),seed);
    if(x<.34)tint=vec3(.53,.57,.42);
    alpha=smoothstep(.01,.13,life)*(1.-smoothstep(.79,.96,life))*(.53+.46*z);
    shape=vec4(theta+time*(1.7+z),.18+.81*abs(sin(time*4.+x*39.)),seed,z);
  }
  vec2 st=toScreen(pos);
  if(shot!=3){
    vec4 f=texture(flow,clamp(st,0.,1.));
    st+=wind(f)*(.032+.074*z)/vec2(aspect(),1.);
    alpha*=1.+f.b;
  }
  alpha*=1.-smoothstep(frame()*.86,frame()+.003,st.y-shift());
  alpha*=mix(1.,smoothstep(0.,.12,pos.y/500.),sat(shift()*16.));
  gl_Position=vec4(st*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize=clamp(size*scale,1.35,128.);
  color=vec4(tint,alpha*(.14+1.24*energy));
}`
export const sprite = `
in vec4 color,shape;

uniform float clipX;
out vec4 frag;
void main(){
  if(gl_FragCoord.x<clipX||color.a<=0.)discard;
  vec2 p=gl_PointCoord*2.-1.;
  float a=shape.x;
  vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  float d=dot(p,p),k=0.;
  if(shot==3){
    k=shape.z>.5?exp(-d*4.):exp(-sq((p.x-a*p.y)/shape.y)*.75)*(1.-smoothstep(.26,.98,abs(p.y)));
  }else if(shot==1){
    float u=shape.z,s=shape.y;
    vec2 j=(r+vec2(0,.24))/vec2(.52-.19*s,.38+.097*s);
    float cap=length(j);
    float lip=abs(j.y-.19+.12*j.x*j.x+.047*cos(j.x*14.));
    float dome=(1.-smoothstep(.13,.26,j.y))*(.47*exp(-cap*cap)+.88*band(cap-1.,11.)+.27*band(cap-.74,14.));
    k=dome+1.34*band(lip,9.)*(1.-smoothstep(.87,1.,abs(j.x)));
    for(int i=-2;i<=2;i++){
      float x=float(i)*(.129-.056*s)+(.053+.047*r.y)*sin(10.*r.y+u*6.+float(i));
      k+=band(r.x-x,52.)*smoothstep(-.25,-.09,r.y)*(1.-smoothstep(.02,.84-.11*abs(float(i)),r.y))*.86;
    }
    k+=exp(-d*3.8)*.28;
    k*=1.-smoothstep(.74,1.,d);
  }else if(shot==0){
    r.x*=shape.y;
    k=.22*exp(-d*5.)+1.46*exp(-dot(r,r)*4.);
  }else{
    r.y/=shape.y;
    float leaf=abs(r.y+.16*sin(4.*r.x))+.72*sq(r.x)+.042*sin(25.*r.x);
    float shapeD=shape.z>.44?leaf:max(abs(r.y)*1.26,abs(r.x+.38*r.y));
    k=1.-smoothstep(.39,.57,shapeD);
    vec3 shade=color.rgb*(.53+.56*step(0.,r.y))+.23*band(r.y,29.);
    frag=vec4(shade*k*color.a,k*color.a);
    return;
  }
  frag=vec4(color.rgb*k*color.a,0.);
}`
