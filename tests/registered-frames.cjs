'use strict'
// Offline only. node tests/registered-frames.cjs reference.json candidate.json
// Input is {schema:1,frames:[...]}. Each row supplies the registration fields
// below, revision, events, contacts, a display PNG (file, sha256), named mask
// PNGs (masks[name]={file,sha256}) and optionally linear RGB float32le
// (linear={file,sha256}). Coordinates are top-left, in displayed pixels.
// Prefer compareFrame for already decoded captures. Never run during timing.
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {readFileSync} = require('node:fs')
const {resolve, dirname} = require('node:path')
const {isDeepStrictEqual} = require('node:util')

const hash = data => createHash('sha256').update(data).digest('hex')
const weights = Array.from({length:11}, (_, i) => Math.exp(-((i-5)**2)/(2*1.5**2)))
const sum = weights.reduce((a,b) => a+b)
const kernel = weights.map(x => x/sum)
const c1 = (.01*255)**2, c2 = (.03*255)**2
const luma = (data, i) => .2126*data[i]+.7152*data[i+1]+.0722*data[i+2]

// Separable Gaussian with replicated edges. The five moment planes share an
// 11-row ring so a 4K comparison need not hold five full float images.
function ssim(a,b,stride,[left,top,w,h]) {
  const rows = Array.from({length:11}, () => new Float64Array(5*w))
  const first = new Float64Array(w), second = new Float64Array(w)
  let total = 0
  for (let row=0;row<h+10;row++) {
    const y = top+Math.min(h-1,Math.max(0,row-5))
    const current = rows[row%11]
    for (let x=0;x<w;x++) {
      const i = 4*(stride*y+left+x)
      first[x] = luma(a,i)
      second[x] = luma(b,i)
    }
    for (let x=0;x<w;x++) {
      let u=0,v=0,uu=0,vv=0,uv=0
      for (let j=0;j<11;j++) {
        const k=Math.max(0,Math.min(w-1,x+j-5)), p=first[k], q=second[k], g=kernel[j]
        u+=g*p; v+=g*q; uu+=g*p*p; vv+=g*q*q; uv+=g*p*q
      }
      const i=x*5
      current[i]=u; current[i+1]=v; current[i+2]=uu; current[i+3]=vv; current[i+4]=uv
      if (row<10) continue
      u=v=uu=vv=uv=0
      for (let j=0;j<11;j++) {
        const r=rows[(row-10+j)%11], g=kernel[j]
        u+=g*r[i]; v+=g*r[i+1]; uu+=g*r[i+2]; vv+=g*r[i+3]; uv+=g*r[i+4]
      }
      const means=(2*u*v+c1)/(u*u+v*v+c1)
      const contrast=(2*(uv-u*v)+c2)/(uu-u*u+vv-v*v+c2)
      total+=means*contrast
    }
  }
  return Math.min(1,total/(w*h))
}

const fields = ['route','shot','frame','time','seed','camera','pass','controls',
  'colorTransform','width','height','registrationVersion','crops']
function entries(object, name) {
  assert.ok(object && !Array.isArray(object) && typeof object==='object' &&
    Object.keys(object).length>0, 'missing '+name)
  return Object.entries(object)
}
function validate(row) {
  for (const key of [...fields,'revision']) assert.ok(row[key]!=null && row[key]!=='', 'missing '+key)
  const {width:w,height:h,rgba} = row
  assert.ok(Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0)
  assert.ok(Number.isSafeInteger(row.frame)&&Number.isFinite(row.time))
  assert.ok(Array.isArray(row.events),'expected ordered events')
  assert.ok(rgba instanceof Uint8Array && rgba.length===4*w*h,'invalid RGBA buffer')
  for (const [name,crop] of entries(row.crops,'hero crops')) {
    assert.ok(Array.isArray(crop)&&crop.length===4&&crop.every(Number.isSafeInteger))
    const [x,y,cw,ch]=crop
    assert.ok(x>=0&&y>=0&&cw>0&&ch>0&&x+cw<=w&&y+ch<=h, 'outside image '+name)
  }
  for (const [name,data] of entries(row.masks,'masks')) {
    assert.ok(data instanceof Uint8Array && [w*h,4*w*h].includes(data.length),'invalid mask '+name)
  }
  for (const [name,p] of entries(row.contacts,'contacts')) {
    assert.ok(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite),'invalid contact '+name)
  }
  if (row.linear!=null) assert.ok(row.linear instanceof Float32Array &&
    row.linear.length===3*w*h && row.linear.every(Number.isFinite),'invalid linear RGB')
}

// In perceptual trials masks are still exact. A changed ID, missing feature,
// reordered event or unregistered crop cannot disappear into a global average.
function compareFrame(ref,trial,{previous,exact=true,temporalLimit=0}={}) {
  validate(ref); validate(trial)
  assert.ok(Number.isFinite(temporalLimit)&&temporalLimit>=0)
  for (const key of fields) assert.deepEqual(trial[key],ref[key],'registration mismatch: '+key)
  for (const key of ['contacts','masks']) assert.deepEqual(Object.keys(trial[key]).sort(),Object.keys(ref[key]).sort(),'missing '+key)
  assert.equal(!!ref.linear,!!trial.linear,'unpaired linear buffer')
  const {width:w,height:h,rgba:a}=ref, b=trial.rgba
  const failures=[]
  if (!isDeepStrictEqual(ref.events,trial.events)) failures.push('event order')
  for (const [name,data] of Object.entries(ref.masks)) {
    const other=trial.masks[name]
    assert.equal(data.length,other.length,'different mask encoding')
    if (!Buffer.from(data.buffer,data.byteOffset,data.length).equals(other)) failures.push('mask '+name)
  }
  let maxSlip=0, changed=0, maxChannel=0, temporalPeak=0, linearPeak=null
  for (const [name,[x,y]] of Object.entries(ref.contacts)) {
    const [u,v]=trial.contacts[name]
    const distance=Math.hypot(u-x,v-y)
    maxSlip=Math.max(maxSlip,distance)
    if (distance>1) failures.push('contact '+name)
  }
  if (previous) {
    for (const item of previous) assert.ok(item.width===w&&item.height===h&&item.route===ref.route)
  }
  for (let i=0;i<a.length;i+=4) {
    let peak=0
    for (let c=i;c<i+4;c++) {
      const delta=b[c]-a[c]
      peak=Math.max(peak,Math.abs(delta))
      if (previous) temporalPeak=Math.max(temporalPeak,Math.abs(delta-(previous[1].rgba[c]-previous[0].rgba[c])))
    }
    if (peak) changed++
    maxChannel=Math.max(maxChannel,peak)
  }
  if (ref.linear) {
    linearPeak=0
    for (let i=0;i<ref.linear.length;i++) linearPeak=Math.max(linearPeak,Math.abs(ref.linear[i]-trial.linear[i]))
    if (linearPeak>0) failures.push('linear difference requires review')
  }
  if (changed && exact) failures.push('RGBA differs')
  if (temporalPeak>temporalLimit) failures.push('temporal residual')
  const overall=changed?ssim(a,b,w,[0,0,w,h]):1
  if (overall<.98) failures.push('overall SSIM')
  const crops={}
  for (const [name,crop] of Object.entries(ref.crops)) {
    crops[name]=changed?ssim(a,b,w,crop):1
    if (crops[name]<.96) failures.push('crop '+name)
  }
  return {pass:!failures.length,failures,overall,crops,maxSlip,changed,maxChannel,temporalPeak,linearPeak,
    frame:ref.frame,shot:ref.shot,reference:hash(a),candidate:hash(b)}
}

async function compareCaptures(reference,candidate) {
  const sharp=require('../.git/qa/node_modules/sharp')
  function open(path) {
    const capture=JSON.parse(readFileSync(path,'utf8'))
    assert.equal(capture.schema,1)
    assert.ok(Array.isArray(capture.frames)&&capture.frames.length>0)
    function read({file,sha256}) {
      const data=readFileSync(resolve(dirname(path),file))
      assert.equal(hash(data),sha256,'capture hash mismatch '+file)
      return data
    }
    return {length:capture.frames.length,async load(i){
      const row=capture.frames[i]
      async function decode(source) {
        const {data,info}=await sharp(read(source)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
        assert.deepEqual([info.width,info.height,info.channels],[row.width,row.height,4])
        return data
      }
      const masks={}
      for (const [name,file] of entries(row.masks,'masks')) masks[name]=await decode(file)
      const linear=row.linear?new Float32Array(Uint8Array.from(read(row.linear)).buffer):undefined
      return {...row,masks,linear,rgba:await decode(row)}
    }}
  }
  const ref=open(reference),trial=open(candidate)
  assert.equal(ref.length,trial.length,'incomplete sequence')
  const results=[]
  let previous
  for (let i=0;i<ref.length;i++) {
    const pair=await Promise.all([ref.load(i),trial.load(i)])
    results.push(compareFrame(...pair,{previous}))
    previous=pair
  }
  return results
}

module.exports={compareFrame,compareCaptures}
if (require.main===module) {
  compareCaptures(...process.argv.slice(2)).then(results=>{
    console.log(JSON.stringify(results,null,2))
    if (results.some(row=>!row.pass)) process.exitCode=1
  }).catch(error=>{console.error(error);process.exitCode=1})
}
