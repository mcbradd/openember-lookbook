// Quantized indexed surfaces for beauty. Expand the index stream only for
// inspection, where each triangle needs distinct barycentric coordinates.
export async function loadMesh(gl,name){
  const response=await fetch(new URL(name+'.mesh?v='+(name==='pressure'?7:1),import.meta.url))
  if(!response.ok)throw Error(name+' mesh unavailable')
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const [header,triangles]=new Uint32Array(bytes,0,2)
  const count=header&0x7fffffff
  if(bytes.byteLength!==8+12*(count+triangles))throw Error('Incomplete mesh')
  const vertices=new Uint8Array(bytes,8,count*12),indices=new Uint32Array(bytes,8+count*12)
  if(header>>>31){
    // Restore byte deltas and signed index offsets in place before upload.
    for(let i=12;i<vertices.length;i++)vertices[i]+=vertices[i-12]
    for(let i=1;i<indices.length;i++)indices[i]+=indices[i-1]
  }
  function bind(data){
    const vao=gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    for(const [i,size,type,normalized,start] of [
      [0,3,gl.SHORT,false,0],[1,3,gl.BYTE,true,6],[2,1,gl.UNSIGNED_BYTE,false,9],[3,1,gl.UNSIGNED_BYTE,true,10],
      [4,1,gl.UNSIGNED_BYTE,true,11]
    ]){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,size,type,normalized,12,start)
    }
    return vao
  }
  const normal=bind(vertices)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  let inspection
  return (gl,small,pass)=>{
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    if(pass===4){
      if(!inspection){
        const buffer=new Uint32Array(indices.length*3)
        const xyz=new Uint32Array(bytes,8,count*3)
        for(let i=0;i<indices.length;i++){
          const j=indices[i]*3
          buffer[i*3]=xyz[j]
          buffer[i*3+1]=xyz[j+1]
          buffer[i*3+2]=xyz[j+2]
        }
        inspection=bind(buffer)
      }
      gl.bindVertexArray(inspection)
      gl.drawArrays(gl.TRIANGLES,0,indices.length)
    }else{
      gl.bindVertexArray(normal)
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0)
    }
    gl.bindVertexArray(null)
  }
}

export const hardware=`
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 direction;
layout(location=2) in float finish;
layout(location=3) in float contact;
#ifdef PRESSURE
layout(location=4) in float exposed;
out float wearMask;
uniform bool castShadow;
void pose(vec3 p,vec3 n,int joint,out vec3 point,out vec3 normal);
#endif
out vec3 pos,raw,norm,edge;
out float ao;
flat out int part;
vec3 orient(vec3 p,float weight);
vec4 project(vec3 p);
void main(){
 #ifdef PRESSURE
 wearMask=exposed;
 raw=xyz/2048.;
 #else
 raw=xyz/8192.;
 #endif
 part=int(finish)%16;
 int joint=int(finish)/16;
 float weight=joint==0?0.:joint==1?1.:smoothstep(-1.126,-.235,raw.y);
 #ifdef PRESSURE
 // Round the rear crown and pad the lower sleeves in object space.
 if(joint==1){
   float dome=smoothstep(.18,.76,raw.y)*(1.-smoothstep(-.61,.31,raw.z));
   raw.x*=1.+.006*dome;
   raw.z-=.006*dome;
 }
 if(joint==5||joint==8){
   float pad=smoothstep(-5.4,-4.38,raw.y)*(1.-smoothstep(-4.3,-3.6,raw.y));
   raw.x+=sign(raw.x)*.014*pad;
 }
 if(joint>=3){
   pose(raw,direction,joint,pos,norm);
 }else
 #endif
 {
   pos=orient(raw,weight);
   norm=orient(direction,weight);
 }
 ao=contact;
 int k=gl_VertexID%3;
 edge=vec3(k==0,k==1,k==2);
 #ifdef PRESSURE
 if(castShadow)gl_Position=vec4(lightSpace(pos),1.);
 else
 #endif
 gl_Position=project(pos);
}`
export const metalInputs=`
in vec3 pos,raw,norm,edge;
in float ao;
flat in int part;
vec3 wire(float key){
 vec3 e=smoothstep(vec3(0.),max(vec3(.0001),fwidth(edge))*.72,edge);
 return mix(vec3(.094,.5,.61),vec3(.016,.028,.051)*(.42+key),min(e.x,min(e.y,e.z)));
}`
