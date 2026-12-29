// Run with sharp on NODE_PATH. The full-size authored WebPs remain the fallback.
// Encode the resized pixels losslessly and avoid candidates larger than their originals.
const sharp=require('sharp')
const {stat}=require('node:fs/promises')
const path=require('node:path')
const root=path.resolve(__dirname,'..')

async function resize(name,widths){
  const original=path.join(root,name+'.webp')
  const bytes=(await stat(original)).size
  for(const width of widths){
    const target=path.join(root,name+'-'+width+'.webp')
    const result=await sharp(original).resize({width,withoutEnlargement:true}).webp({lossless:true,effort:6}).toFile(target)
    if(result.width!==width||result.size>=bytes)throw Error('Review derivative: '+target)
    console.log(path.relative(root,target),bytes-result.size,'bytes saved')
  }
}

;(async()=>{
  for(const shot of ['ashfall','bloom','eclipse','flux','monolith','orrery','redline','undertow']){
    await resize(shot+'-pass0',shot==='eclipse'?[450]:[450,576])
  }
  for(const film of ['contour','forest-delivery','last-orders'])await resize('films/'+film,[366])
  await resize('films/still-water',[384,480])
  await resize('films/salt-circuit',[384])
})().catch(error=>{console.error(error);process.exitCode=1})
