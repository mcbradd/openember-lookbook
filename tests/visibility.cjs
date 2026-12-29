// Diagnostic only. GPU queries, readback and screenshots invalidate timing data.
// Run from repo root with Chrome and the README .git/qa dependencies installed.
const {chromium} = require('../.git/qa/node_modules/playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const site = process.env.SITE || 'http://127.0.0.1:8241/'
const out = path.resolve('.git/qa', 'visibility-' + Date.now())
const studies = ['ashfall','undertow','flux','redline','monolith','eclipse','bloom','orrery']
const passes = ['final','clay','effects','split','mesh']
const profiles = [
  {name:'front',yaw:0,pitch:0},
  {name:'side',yaw:1.24,pitch:.32},
  {name:'back',yaw:Math.PI,pitch:-.43}
]

// This runs in Chrome. Each query belongs to the draw's own framebuffer.
// A positive result does not establish contribution to the final composite.
async function capture({item, view, pass, id, control}) {
  const player = window.atelierPlayer
  const target = player ? player.canvas : window.surface
  const gl = target.getContext('webgl2')
  if (player) {
    player.pause()
    player.setPass(pass)
    player.orbit(view.yaw, view.pitch)
  } else {
    const [w,h] = item.size
    if (target.width !== w || target.height !== h) {
      target.width = w
      target.height = h
    }
  }
  function draw() {
    if (player) {
      player.seek(item.frame)
      const state = player.state
      if (!state.ready || state.frame !== item.frame || state.pass !== pass ||
          state.shot !== item.cut || state.playing || state.light !== 0 ||
          state.intensity !== 1 || state.split !== .5 ||
          state.yaw !== view.yaw || state.pitch !== view.pitch ||
          target.width !== item.size[0] || target.height !== item.size[1]) {
        throw Error('Invalid film pose')
      }
    } else {
      const time = item.frame / 24
      window.probeStage.draw(time,0,0,id,.65,{
        yaw:view.yaw, pitch:view.pitch, shot:item.directed ? time : -1,
        steering:.5, split:.5, amount:.65
      })
    }
  }
  function pixels() {
    const data = new Uint8Array(target.width * target.height * 4)
    gl.readPixels(0,0,target.width,target.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('Invalid readback')
    return data
  }
  draw()
  const reference = pixels()
  const pending = []
  const keys = control ? [] : ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']
  const variant = gl.ANY_SAMPLES_PASSED
  if (gl.getQuery(variant, gl.CURRENT_QUERY)) throw Error('Query already in use')
  try {
    for (const key of keys) {
      const original = gl[key]
      gl[key] = function(...args) {
        const n = args[key.startsWith('drawArrays') ? 2 : 1]
        const instances = key.endsWith('Instanced') ? args.at(-1) : 1
        const triangles = args[0] === gl.TRIANGLES ? Math.floor(n/3) :
          [gl.TRIANGLE_STRIP,gl.TRIANGLE_FAN].includes(args[0]) ? Math.max(n-2,0) : 0
        const query = gl.createQuery()
        if (!query) throw Error('No occlusion query')
        pending.push({query, mode:args[0], n, instances, triangles:triangles*instances,
          auxiliary:!!gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),
          viewport:Array.from(gl.getParameter(gl.VIEWPORT))})
        gl.beginQuery(variant,query)
        try { return original.apply(this,args) }
        finally { gl.endQuery(variant) }
      }
    }
    draw()
  } finally {
    for (const key of keys) delete gl[key]
  }
  if (!control && !pending.length) throw Error('No draws')
  const actual = pixels()
  let changed = 0, maxDelta = 0, nonBlack = 0
  const differences = []
  for (let i=0; i<actual.length; i+=4) {
    const d = Math.max(Math.abs(actual[i]-reference[i]),
      Math.abs(actual[i+1]-reference[i+1]),Math.abs(actual[i+2]-reference[i+2]))
    if (d) {
      if (changed<4096) differences.push([i/4%target.width,
        target.height-1-Math.floor(i/4/target.width),
        ...reference.subarray(i,i+3),...actual.subarray(i,i+3)])
      changed++
    }
    if (d>maxDelta) maxDelta=d
    if (actual[i] || actual[i+1] || actual[i+2]) nonBlack++
  }
  const png = pass==='final'||changed ? target.toDataURL() : undefined
  const hash = async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))
    .map(byte=>byte.toString(16).padStart(2,'0')).join('')
  const hashes = await Promise.all([hash(reference),hash(actual)])
  gl.flush()
  const deadline = performance.now()+15000
  while (!pending.every(d=>gl.getQueryParameter(d.query,gl.QUERY_RESULT_AVAILABLE))) {
    if (performance.now()>deadline || gl.isContextLost()) throw Error('Occlusion result missing')
    await new Promise(resolve=>setTimeout(resolve,5))
  }
  const draws = pending.map(({query,...d})=>{
    const visible = gl.getQueryParameter(query,gl.QUERY_RESULT)
    gl.deleteQuery(query)
    if (![0,1,false,true].includes(visible)) throw Error('Invalid occlusion answer '+visible)
    return {...d,visible:Boolean(visible)}
  })
  if (gl.getError()!==gl.NO_ERROR) throw Error('Occlusion query failed')
  return {size:[target.width,target.height],draws,changed,maxDelta,nonBlack,png,hashes,differences}
}

async function run() {
  fs.mkdirSync(out,{recursive:true})
  console.log(out)
  const {films} = await import('../realtime/clock.mjs')
  const browser = await chromium.launch({channel:'chrome'})
  const failures = []
  try {
    const jobs = [{slug:'gallery',items:studies.map((slug,index)=>({
      slug,index,frame:48,size:[960,540],directed:false
    })).concat([['redline',176,960,422],['ashfall',184,640,640],['orrery',180,960,540]]
      .map(([slug,frame,w,h])=>({slug,index:studies.indexOf(slug),frame,size:[w,h],directed:true})))}]
    for (const [slug,film] of Object.entries(films)) {
      jobs.push({slug,items:film.cuts.map((start,cut)=>({slug,cut,
        size:[film.width,film.height],frame:Math.floor((start+(film.cuts[cut+1]??film.frames))/2)}))})
    }
    const control = process.argv.includes('--control')
    const meta = {site,version:browser.version(),jobs,profiles,passes,control}
    fs.writeFileSync(path.join(out,'plan.json'),JSON.stringify(meta,null,2))
    fs.writeFileSync(path.join(out,'rows.jsonl'),'')
    for (const job of jobs) {
      const page = await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
      page.on('pageerror',e=>failures.push([job.slug,e.message]))
      try {
        const gallery = job.slug==='gallery'
        const url = new URL(gallery?'':job.slug+'/',site).href
        assert.ok((await page.goto(url,{timeout:90000})).ok())
        assert.equal(page.url(),url)
        if (!gallery) assert.equal(await page.getAttribute('[data-film]','data-film'),job.slug)
        await page.waitForFunction(()=>window.atelierPlayer?.state.ready ||
          document.querySelector('#studio.ready'),null,{timeout:90000})
        if (gallery) await page.evaluate(async()=>{
          const entry = performance.getEntriesByType('resource')
            .find(x=>new URL(x.name).pathname.endsWith('/stage.js'))
          if (!entry) throw Error('Stage module not loaded')
          const {createStage} = await import(entry.name)
          window.surface = document.createElement('canvas')
          window.probeStage = createStage(window.surface)
        })
        for (const item of job.items) {
          const key = item.slug+'-'+(item.cut??(item.directed?'shot':'study'))
          if (gallery) assert.ok(await page.evaluate(i=>window.probeStage.select(i),item.index))
          for (const view of profiles) {
            for (const [id,pass] of passes.entries()) {
              const {png,...result} = await page.evaluate(capture,{item,view,pass,id,control})
              if (png) fs.writeFileSync(path.join(out,key+'-'+view.name+'-'+pass+'.png'),
                Buffer.from(png.split(',')[1],'base64'))
              fs.appendFileSync(path.join(out,'rows.jsonl'),
                JSON.stringify({key,view:view.name,pass,...result})+'\n')
              if (pass==='final' && !result.nonBlack) failures.push([key,view.name,'black Final'])
              if (result.hashes[0]!==result.hashes[1]) {
                failures.push([key,view.name,pass,'unstable',result.changed])
              }
            }
          }
          console.log(key, 'sampled')
        }
      } catch(e) { console.error(job.slug,e.message); failures.push([job.slug,e.message]) }
      finally { await page.close() }
    }
    const rows = fs.readFileSync(path.join(out,'rows.jsonl'),'utf8').trim().split('\n').map(JSON.parse)
    const expected = jobs.reduce((s,j)=>s+j.items.length,0)*profiles.length*passes.length
    assert.equal(rows.length,expected,JSON.stringify(failures))
    assert.equal(new Set(rows.map(r=>[r.key,r.view,r.pass].join('/'))).size,expected)
    if (!control) {
      const draws = rows.flatMap(r=>r.draws)
      const zero = draws.filter(d=>!d.visible)
      const triangles = list=>list.reduce((sum,d)=>sum+d.triangles,0)
      console.log({draws:draws.length,empty:zero.length,triangles:triangles(draws),
        emptyTriangles:triangles(zero)})
    }
    console.log(rows.length,'cases',failures.length,'exceptions')
    assert.deepEqual(failures,[])
  } finally { await browser.close() }
}
run().catch(e=>{ console.error(e); process.exitCode=1 })
