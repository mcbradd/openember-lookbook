// Run with NODE_PATH=.git/qa/node_modules. The server only accepts local frames.
const {chromium}=require('playwright')
const sharp=require('sharp')
const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')
const {createHash}=require('node:crypto')
const {spawn}=require('node:child_process')
const {once}=require('node:events')

const root=path.resolve(__dirname,'..')
const output=process.env.ORRERY_OUTPUT||path.join(require('node:os').tmpdir(),'orrery')
const mode=process.argv[2]
if(!['preview','proof','encode'].includes(mode))throw Error('Specify preview, proof or encode')
const encode=mode==='encode'
const width=mode==='preview'?960:1920
const height=width*9/16
const samples=mode==='preview'?1:4
const frames=encode?Array.from({length:360},(_,i)=>i):
  process.argv.length>3?process.argv.slice(3).map(Number):[0,48,96,132,156,168,180,192,204,228,264,312]
const files=new Set(['/space.js','/orrery-optics.js','/orrery-instrument.js',
  '/orrery-observatory.js','/tools/orrery-film.js'])
const sheet=[]
const signatures=new Set()
let encoder,frame

async function accept(data){
  if(data.length!==width*height*4)throw Error('Frame length mismatch')
  if(encode){
    const signature=createHash('sha256').update(data).digest('hex')
    if(signatures.has(signature))throw Error('Duplicate frame: '+frame)
    signatures.add(signature)
    if(!encoder.stdin.write(data))await once(encoder.stdin,'drain')
    return
  }
  const raw={width,height,channels:4}
  const filename=path.join(output,mode+'-'+String(frame).padStart(3,'0')+'.png')
  await sharp(data,{raw}).flip().png().toFile(filename)
  const input=await sharp(filename).resize(480,270).png().toBuffer()
  sheet.push({input,left:sheet.length%3*480,top:Math.floor(sheet.length/3)*270})
}

const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost')
  try{
    if(url.pathname==='/pixels'&&req.method==='POST'){
      const chunks=[]
      for await(const chunk of req)chunks.push(chunk)
      await accept(Buffer.concat(chunks))
    }else if(url.pathname==='/'){
      res.setHeader('Content-Type','text/html')
      res.write('<!doctype html><title>Orrery</title>')
    }else if(url.pathname==='/favicon.ico'){
      res.statusCode=204
    }else if(files.has(url.pathname)){
      res.setHeader('Content-Type','application/javascript')
      res.write(fs.readFileSync(path.join(root,url.pathname)))
    }else res.statusCode=404
  }catch(err){
    console.error(err)
    res.statusCode=500
  }
  res.end()
})

async function main(){
  fs.mkdirSync(output,{recursive:true})
  server.listen(8264,'127.0.0.1')
  await once(server,'listening')
  const browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding'
  ]})
  try{
    const page=await browser.newPage()
    page.on('console',msg=>console.log(msg.text()))
    await page.goto('http://127.0.0.1:8264/')
    const gpu=await page.evaluate(async({width,height})=>{
      const {setup}=await import('/tools/orrery-film.js')
      return setup(width,height)
    },{width,height})
    console.log(gpu)
    if(encode){
      encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba',
        '-s',width+'x'+height,'-r','24','-i','pipe:0','-vf','vflip,scale=out_color_matrix=bt709,format=yuv420p',
        '-c:v','libx264','-crf','15','-preset','slow','-maxrate','17M','-bufsize','10M',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
        '-movflags','+faststart','-an',path.join(output,'orrery.mp4')],{stdio:['pipe','ignore','inherit']})
    }
    const start=Date.now()
    for(frame of frames){
      await page.evaluate(({frame,samples})=>window.capture(frame,samples),{frame,samples})
      if(!encode||frame%12===0)console.log(frame,((Date.now()-start)/1000).toFixed(2)+'s')
    }
    if(encode){
      const done=once(encoder,'exit')
      encoder.stdin.end()
      const [status]=await done
      if(status!==0)throw Error('FFmpeg failed')
      console.log(signatures.size+' unique source frames')
    }else{
      const create={width:1440,height:Math.ceil(sheet.length/3)*270,channels:3,background:'black'}
      await sharp({create}).composite(sheet).png().toFile(path.join(output,mode+'-sheet.png'))
    }
  }finally{
    await browser.close()
    if(encoder&&!encoder.stdin.writableEnded)encoder.kill()
  }
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close())
