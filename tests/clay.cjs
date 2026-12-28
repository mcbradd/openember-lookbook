// Capture untextured geometry through the public stage, with no camera overrides.
const {chromium}=require('playwright'),fs=require('node:fs')
const frames=[0,24,48,72,87,112,137,163,184,201,220,239,12,36,60,80,99,125,151,174,211,231,30,93,143,192,226]
const out=process.env.EVIDENCE||'.git/qa/clay-fit'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const page=await b.newPage({reducedMotion:'reduce'})
  // Diagnostic draw keeps the original vertex path and depth test.
  // R = finish+1, G = attachment+1, B = feature class.
  await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype,original=proto.shaderSource
    proto.shaderSource=function(shader,src){
      if(src.includes('wearMask')&&src.includes('gl_Position')){
        src=src.replace('out float wearMask;', 'flat out int bone; out float wearMask;')
               .replace('int joint=int(finish)/16;', 'int joint=int(finish)/16; bone=joint;')
      }else if(src.includes('in float wearMask;')){
        const feature=`
          float tag=255.;
          if(bone==1&&abs(raw.x)>1.07&&length(raw.yz-vec2(.015,-.147))<.238)tag=201.;
          if(bone==0&&abs(raw.x)>.61&&abs(raw.x)<1.4&&raw.z>.38&&raw.y< -2.3&&raw.y> -3.13&&part==14)tag=202.;
          if(bone==0&&raw.z>1.12&&abs(raw.x)<.28&&raw.y< -1.85&&raw.y> -2.32)tag=203.;
          pixel=vec4(float(part+1),float(bone+1),tag,255.)/255.;`
        const line=src.includes('film(pass==4?wire(key):clay)')?
          'pixel=vec4(film(pass==4?wire(key):clay),1.);':'pixel=vec4(film(c),1.);'
        if(!src.includes(line))throw Error('Clay output changed')
        src=src.replace('in float wearMask;', 'flat in int bone; in float wearMask;')
               .replace(line,'if(pass==1){'+feature+'}else{'+line+'}')
      }
      return original.call(this,shader,src)
    }
  })
  await page.goto((process.env.SITE||'http://127.0.0.1:8241/')+'site.css')
  await page.evaluate(async()=>{
    const {createStage}=await import('./stage.js?v=31')
   window.target=document.createElement('canvas')
   target.width=1600;target.height=704
   window.stage=createStage(target)
   await stage.select(0)
  })
  for(const frame of frames){
   const png=await page.evaluate(f=>{
    stage.draw(f/24,0,0,1,.65,{shot:f/24})
    if(target.getContext('webgl2').getError())throw Error('WebGL error')
    return target.toDataURL().split(',')[1]
   },frame)
   fs.writeFileSync(out+'/'+frame+'-id.png',Buffer.from(png,'base64'))
   const clay=await page.evaluate(f=>{
     stage.draw(f/24,0,0,3,.65,{shot:f/24,split:1})
     return target.toDataURL().split(',')[1]
   },frame)
   fs.writeFileSync(out+'/'+frame+'.png',Buffer.from(clay,'base64'))
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
