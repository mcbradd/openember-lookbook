// One strike per 22 cm cell on the apron. The parked study uses the same
// seed and absolute impact time in the rain pass and the reflected road.
// The calibrated shot retains its original spray, shutter and exposure.
export const rainField=`
const float cellSize=.22;
vec3 groundStrike(vec2 cell){
 float id=cell.x+64.+128.*(cell.y+64.);
 float key=id*17.+76.;
 float rate=.84+.38*hash(key+3.);
 float tick=time*rate+hash(key);
 // Change location once the last ripple has decayed and before the
 // incoming streak is near the surface.
 float birth=floor(tick+.72);
 vec2 jitter=vec2(hash(key+71.*birth+7.),hash(key+71.*birth+8.))-.5;
 return vec3((cell+.5+.39*jitter)*cellSize,(tick-birth)/rate);
}
float inBeam(vec3 p){
 vec3 q=worldToCar(p);
 float d=max(0.,q.z-2.28);
 float x=abs(q.x)-.74-.06*d;
 float y=q.y-.34+.055*d;
 return smoothstep(.015,.22,d)*exp(-.19*d-sq(x/(.32+.22*d))-sq(y/(.082+.087*d)));
}
`

export const rainSurface=rainField+`
// Compact support keeps the entire ring within its cell. A second crest
// follows the initial impulse. Broaden distant crests over their footprint.
vec3 rainWave(vec3 p,float range){
 vec2 cell=floor(p.xz/cellSize);
 if(any(greaterThan(abs(cell+.5),vec2(64.)))||range>13.)return vec3(0.);
 vec3 strikeData=groundStrike(cell);
 float age=strikeData.z;
 if(age<0.||age>.224)return vec3(0.);
 vec3 local=worldToCar(vec3(strikeData.x,0.,strikeData.y));
 if(abs(local.x)<1.14&&abs(local.z)<2.55)return vec3(0.);
 vec2 v=p.xz-strikeData.xy;
 float dist=length(v);
 float width=.004+.58*range/(resolution.y*lens());
 float d=(dist-.254*age)/width;
 float fade=amount*(1.-smoothstep(.076,.224,age))*(1.-smoothstep(7.,13.,range));
 fade*=.004/width*(1.-smoothstep(.055,.066,dist));
 float crest=exp(-d*d),wake=exp(-sq(d+2.55));
 float slope=d*crest+.45*(d+2.55)*wake;
 return vec3(v/max(.001,dist)*slope,crest+.42*wake)*fade;
}
`
