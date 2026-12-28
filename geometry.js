// Tessellate rectangular surface domains. Every triangle carries its own
// edge coordinates so the inspector shows the actual rendered topology.
export const grid=`
uniform int kind;
uniform ivec2 steps;
out vec2 uv;
out vec3 pos,raw,norm,edge;
flat out int part;
flat out float id;
vec3 surface(vec2 st);
vec3 place(vec3 p);
vec4 project(vec3 p);
vec3 sphere(vec2 st){
 float a=st.y*TAU,b=st.x*TAU*.5;
 return vec3(sin(b)*cos(a),sin(b)*sin(a),cos(b));
}
vec3 segment(vec3 a,vec3 b,vec3 shape){
 vec3 d=normalize(b-a);
 vec3 u=normalize(cross(d,abs(d.z)>.9?vec3(1,0,0):vec3(0,0,1)));
 return mix(a,b,.5+.5*shape.z)+u*shape.x+cross(d,u)*shape.y;
}
void main(){
 part=kind;
 id=float(gl_InstanceID);
 int k=gl_VertexID%6,i=gl_VertexID/6;
 uv=(vec2(i/steps.y,i%steps.y)+vec2(k==1||k>3,k==2||k==3||k==5))/vec2(steps);
 edge=vec3(k%3==0,k%3==1,k%3==2);
 raw=surface(uv);
 pos=place(raw);
 vec2 a=clamp(uv,.001,.999),d=vec2(.0007,0.);
 vec3 du=place(surface(a+d))-place(surface(a-d));
 vec3 dv=place(surface(a+d.yx))-place(surface(a-d.yx));
 norm=normalize(cross(du,dv));
 gl_Position=project(pos);
}`
export const inputs=`
in vec2 uv;
in vec3 pos,raw,norm,edge;
flat in int part;
flat in float id;
vec3 wire(float light){
 vec3 e=smoothstep(vec3(0.),max(vec3(.0001),fwidth(edge))*.85,edge);
 return mix(vec3(.092,.61,.78),vec3(.018,.048,.065)*(.32+light),min(e.x,min(e.y,e.z)));
}`
export function surfaces(gl,u,parts){
 for(const [kind,m,n,count=1] of parts){
   gl.uniform1i(u.kind,kind)
   gl.uniform2i(u.steps,m,n)
   gl.drawArraysInstanced(gl.TRIANGLES,0,6*m*n,count)
 }
}
