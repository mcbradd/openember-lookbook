'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {compareFrame}=require('./registered-frames.cjs')
const trial={exact:false}

function image(frame=40) {
  const width=96, height=64, rgba=new Uint8Array(width*height*4)
  const silhouette=new Uint8Array(width*height)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=y*width+x
    const hero=x>=40&&x<56&&y>=24&&y<40
    const value=hero?((x+y)%2?224:45):100
    silhouette[i]=Number(hero)
    rgba.set([value,value,value,255],4*i)
  }
  rgba.set([255,250,225],4*(11*width+9))
  const spark=new Uint8Array(width*height)
  spark[11*width+9]=1
  return {route:'example',registrationVersion:'stone-1',revision:'fixture',shot:0,frame,time:frame/16,
    seed:332,camera:{focal:1450},controls:{yaw:0,pitch:0,intensity:1,light:0},
    pass:'final',colorTransform:'sRGB',width,height,rgba,crops:{ring:[40,24,16,16]},
    masks:{silhouette,spark},contacts:{seat:[42,39]},events:['flash','impact']}
}
test('identity and one-pixel contact boundary',()=>{
  const ref=image(), candidate=image()
  const result=compareFrame(ref,candidate)
  assert.ok(result.pass)
  assert.equal(result.overall,1)
  assert.equal(result.crops.ring,1)
  candidate.contacts.seat[0]++
  assert.ok(compareFrame(ref,candidate,trial).pass)
  candidate.contacts.seat[0]++
  assert.deepEqual(compareFrame(ref,candidate,trial).failures,['contact seat'])
})
test('one-frame cut shift and mismatched controls fail before grading',()=>{
  assert.throws(()=>compareFrame(image(),image(41)),/registration mismatch: frame/)
  for(const patch of [{shot:1},{controls:{yaw:1}},{registrationVersion:'stone-2'},
    {crops:{ring:[42,24,16,16]}},{camera:{focal:1300}},{seed:16}]) {
    assert.throws(()=>compareFrame(image(),{...image(),...patch}),/registration mismatch/)
  }
  assert.throws(()=>compareFrame(image(),{...image(),masks:{}}),/missing masks/)
})
test('missing spark is caught despite high whole-frame similarity',()=>{
  const candidate=image()
  candidate.rgba.set([100,100,100],4*(11*96+9))
  candidate.masks.spark.fill(0)
  const result=compareFrame(image(),candidate,trial)
  assert.ok(result.overall>.98)
  assert.deepEqual(result.failures,['mask spark'])
})
test('local blur fails named hero SSIM, large blur fails whole-frame SSIM',()=>{
  const ref=image(),candidate=image()
  for(let y=29;y<35;y++)for(let x=45;x<51;x++){
    candidate.rgba.set([134,134,134],4*(y*96+x))
  }
  const local=compareFrame(ref,candidate,trial)
  assert.ok(local.overall>=.98)
  assert.deepEqual(local.failures,['crop ring'])
  for(let i=0;i<candidate.rgba.length;i+=4)candidate.rgba.set([100,100,100],i)
  const global=compareFrame(ref,candidate,trial)
  assert.ok(global.failures.includes('overall SSIM'))
})
test('subtle alternating shimmer changes adjacent-frame residuals',()=>{
  const previous=[image(39),image(39)],candidate=image()
  for(let i=0;i<96*64;i++){
    if(candidate.rgba[i*4]>253)continue
    previous[1].rgba[i*4]-=2
    candidate.rgba[i*4]+=2
  }
  assert.ok(compareFrame(image(),candidate,trial).pass)
  const result=compareFrame(image(),candidate,{...trial,previous})
  assert.equal(result.temporalPeak,4)
  assert.deepEqual(result.failures,['temporal residual'])
})
test('occlusion, event ordering, pre-clipping differences and lossless checks stay independent',()=>{
  const ref=image(),candidate=image()
  candidate.masks.silhouette[30*96+45]=0
  candidate.events.reverse()
  candidate.rgba[3]--
  ref.linear=new Float32Array(96*64*3).fill(2)
  candidate.linear=ref.linear.slice()
  candidate.linear[0]=3
  const result=compareFrame(ref,candidate)
  assert.deepEqual(result.failures,['event order','mask silhouette','linear difference requires review','RGBA differs'])
  assert.equal(result.maxChannel,1)
  assert.equal(result.linearPeak,1)
})
