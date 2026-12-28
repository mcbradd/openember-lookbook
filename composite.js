export const finish = `
uniform sampler2D scene;
in vec2 uv;
out vec4 frag;
vec3 live(vec2 v){return texture(scene,vec2(v.x,1.-v.y)).rgb;}
vec3 reflectedLake(vec2 p,vec3 base){
  vec2 q=p*extent;
  float t=time;
  float shore=smoothstep(332.,362.,q.y)*smoothstep(163.,310.,q.x-.77*(q.y-335.));
  if(shore<.001)return base;
  float pool=smoothstep(353.,394.,q.y);
  float depth=1./max(.021,p.y-.634);
  vec2 s=vec2((p.x-.69)*depth,depth)*vec2(15.,7.);
  float wave=fbm(vec3(s+vec2(-t*1.2,t*.9),t*.5))-.5;
  vec2 delta=(q-vec2(695.,402.))*vec2(.36,1.);
  float radius=length(delta);
  float ripple=sin(radius*1.41-t*4.)*band(radius,.078);
  float warp=(wave*24.+ripple*3.)*(.28+pool);
  vec2 at=toScreen(vec2(q.x+warp*.27,699.-q.y*1.04+warp));
  vec3 reflection=live(at);
  vec3 water=live(uv+vec2(0,warp*.00069));
  float body=bell(vec2((q.x-818.)*.006,(q.y-382.)*.005));
  water=mix(water,reflection*vec3(.73,.85,.95),body*.89);
  // A separate contact plane for the traveler standing in the shallows.
  vec2 foot=vec2(q.x+warp*.35,805.-q.y+warp*.38);
  float figure=smoothstep(680.,689.,foot.x)*(1.-smoothstep(737.,748.,foot.x))
    *smoothstep(330.,354.,foot.y)*(1.-smoothstep(402.,405.,foot.y));
  vec3 robe=live(toScreen(foot));
  water=mix(water,robe*.63,figure*sat((robe.r-robe.b)*12.+.13));
  water+=vec3(.77,.89,1.)*(smoothstep(.19,.44,wave)*.46+.16*ripple);
  float keep=step(676.,q.x)*step(q.x,757.)*step(q.y,402.)*sat((base.r-base.b)*17.+1.-smoothstep(.07,.19,base.b));
  return mix(base,water,shore*(1.-keep));
}
void main(){
  vec2 p=uv*crop()+origin();
  vec3 original=texture(plate,p).rgb;
  vec3 base=live(uv),fx=vec3(0);
  vec4 f=texture(flow,uv);
  float t=time;
  vec2 mouse=(pointer*.5+.5-uv)*vec2(aspect(),1.);
  float pool=bell(mouse*4.);
  vec2 q=p*vec2(2.25,1.);
  float n=fbm(vec3(q*vec2(8.,13.)-wind(f)*1.85+vec2(0.,t),t*.3));
  if(shot==0){
    float pulse=.68+.17*sin(t*3.2)+.12*sin(8.*t);
    vec2 sun=q-vec2(1.135+.01*sin(t*.8)+.023*pointer.x,.34+.074*sin(.92*t)+pointer.y*.044);
    fx+=vec3(1.,.49,.14)*(.36*bell(sun*10.)+.37*band(sun.y,343.)*band(sun.x,5.))*pulse;
    fx+=vec3(1.,.29,.042)*(pool*.19+f.b*(.34+1.32*n+length(wind(f))))+vec3(1.,.74,.24)*sq(f.a);
    fx+=vec3(.63,.23,.071)*smoothstep(.48,.85,n)*smoothstep(.59,1.,q.y)*.39;
  }else if(shot==1){
    vec2 d=q-vec2(1.43+.19*pointer.x+(steering-.5)*1.3,-.28);
    float slope=d.x/(d.y+.22);
    float beams=noise(vec3(slope*23.-t*.35,t*.29,1.))*.7+noise(vec3(slope*58.,t*.34,2.))*.3;
    float rays=sq(beams)*(.55+noise(vec3(slope*124.,t*.61,3.))*.63)*bell(vec2(slope,d.y*.82));
    float edge=length(vec2(dFdx(f.b),dFdy(f.b)))*resolution.y*.034;
    fx+=vec3(.39,.86,1.)*(rays*.49+.12*pool+min(edge,.43)+f.b*(n+.13)+.46*f.a);
    fx+=vec3(.14,.78,.89)*base.g*band(n-.51,28.)*.35;
  }else if(shot==3){
    vec2 head=q-vec2(1.352,.603);
    fx+=vec3(.71,.8,1.)*(band(head.y+.073*head.x,153.)*band(head.x,4.)*.53+bell(head*vec2(6.,18.))*.25);
    fx+=vec3(1.,.13,.059)*(pool*.18+f.a*.6)+vec3(.63,.82,1.)*f.b*n;
    fx+=vec3(.49,.54,.66)*band(q.y-.78,15.)*smoothstep(.48,.81,n)*.18;
  }else{
    base=reflectedLake(p,base);
    float r=length((p*extent-vec2(818.,190.+7.*sin(.93*t)))/vec2(92.,96.));
    fx+=vec3(.45,1.,.83)*band(r-1.,6.)*(.22+.069*sin(1.8*t))*amount;
    fx+=vec3(.84,.65,.41)*(f.b*(.31+n)+.54*f.a+pool*.14);
  }
  vec3 col=base+fx*(1.25*energy);
  if(pass==1||(pass==3&&uv.x<split))col=original;
  if(pass==2)col=fx*1.7;
  if(pass==4)col=live(uv);
  float tail=1.-smoothstep(frame()-min(.24,frame()*.28),frame()+.003,uv.y-shift());
  col*=mix(1.,smoothstep(-.01,.16,p.y),sat(shift()*16.));
  col*=mix(tail,1.,smoothstep(.80,1.,frame()));
  frag=vec4(col,1.);
}`
