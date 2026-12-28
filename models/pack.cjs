// Offline pass after pressure.py. No vertex quantization or runtime dependency.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict')
const {MeshoptEncoder:optimizer}=require('meshoptimizer')
const path=process.argv[2]||'models/pressure.mesh'
;(async()=>{
  await optimizer.ready
  const source=fs.readFileSync(path)
  const src=zlib.gunzipSync(source)
  const count=src.readUInt32LE(),faces=src.readUInt32LE(4)
  assert(!(count>>>31),'Already packed. Rebuild from pressure.py first.')
  assert.equal(src.length,8+12*(count+faces))
  const vertices=new Uint32Array(src.buffer,src.byteOffset+8,count*3)
  const indices=new Uint32Array(src.buffer,src.byteOffset+8+12*count,faces*3)
  for(const optsize of [false,true]){
    const reordered=indices.slice()
    const [map,n]=optimizer.reorderMesh(reordered,true,optsize)
    const data=Buffer.alloc(8+12*(n+faces))
    data.writeUInt32LE(n+0x80000000)
    data.writeUInt32LE(faces,4)
    const dst=new Uint32Array(data.buffer,data.byteOffset+8,n*3)
    for(let i=0;i<count;i++){
      if(map[i]>=n)continue
      for(let j=0;j<3;j++)dst[3*map[i]+j]=vertices[3*i+j]
    }
    // Neighboring vertices have similar attributes. Residuals are
    // independent modulo 256, so signed normal bytes also round-trip.
    for(let i=8+n*12-1;i>=20;i--)data[i]-=data[i-12]
    const out=new Int32Array(data.buffer,data.byteOffset+8+n*12)
    let last=0,misses=0
    const cache=new Int32Array(n).fill(-33)
    for(let i=0;i<out.length;i++){
      const v=reordered[i]
      if(misses-cache[v]>32)cache[v]=++misses
      out[i]=v-last
      last=v
    }
    const result=zlib.gzipSync(data,{level:9})
    console.log({optsize,vertices:n,faces,bytes:result.length,fifo32:misses})
    if(!optsize)fs.writeFileSync(path,result)
  }
})().catch(e=>{console.error(e);process.exitCode=1})
