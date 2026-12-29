// Solid draws reuse the vertices along each cell boundary. Mesh draws
// keep all six corners so each triangle gets distinct edge coordinates.
export const parameterGrid=`
uniform int kind;
uniform ivec2 steps;
vec2 gridPoint(out vec3 bary){
 if(pass==4){
   int k=gl_VertexID%6,i=gl_VertexID/6;
   bary=vec3(k%3==0,k%3==1,k%3==2);
   return (vec2(i/steps.y,i%steps.y)+vec2(k==1||k>3,k==2||k==3||k==5))/vec2(steps);
 }
 bary=vec3(0.);
 int stride=steps.y+1;
 return vec2(gl_VertexID/stride,gl_VertexID%stride)/vec2(steps);
}`
export const grid=parameterGrid+`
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
 uv=gridPoint(edge);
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
export function gridIndices(m,n){
 // WebGL2 reserves the maximum index for primitive restart.
 const indices=(m+1)*(n+1)<=65535?new Uint16Array(6*m*n):new Uint32Array(6*m*n)
 for(let x=0,k=0;x<m;x++)for(let y=0;y<n;y++){
   const a=x*(n+1)+y,b=a+n+1
   indices[k++]=a
   indices[k++]=b
   indices[k++]=a+1
   indices[k++]=a+1
   indices[k++]=b
   indices[k++]=b+1
 }
 return indices
}

export function createSurfaces(gl){
 const grids=new Map()
 return (u,pass,parts)=>{
   for(const [kind,m,n,count=1] of parts){
     gl.uniform1i(u.kind,kind)
     gl.uniform2i(u.steps,m,n)
     if(pass===4){
       gl.drawArraysInstanced(gl.TRIANGLES,0,6*m*n,count)
       continue
     }
     const key=m+'x'+n
     let grid=grids.get(key)
     if(!grid){
       const indices=gridIndices(m,n)
       grid={buffer:gl.createBuffer(),type:indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}
       grids.set(key,grid)
       gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,grid.buffer)
       gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
     }else gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,grid.buffer)
     gl.drawElementsInstanced(gl.TRIANGLES,6*m*n,grid.type,0,count)
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
 }
}
