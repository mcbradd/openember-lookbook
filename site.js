const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const studio=$('#studio'), canvas=$('#film'), poster=$('#poster')
const shots=[
  {
    name:'Ashfall', frames:240, focus:59, technique:'Volumetric smoke & molten rock',
    alt:"A volcanic eruption reflected in an astronaut’s visor.",
    detail:'Watch the spray arc above the crater and cool as it falls. Turn the helmet to see the same plume and lava field reflected across the curved visor.',
    action:'Tap to ignite the crater. Drag to look around the helmet.'
  },{
    name:'Undertow', focus:54, technique:'Bioluminescence & creature animation',
    alt:'A tiny diver swims below a luminous, winged sea creature.',
    detail:'Follow the wave of light from the eye to the fins and tendrils. Below, a trail of bubbles marks the diver’s last few breaths.',
    action:'Drag to orbit the creature. Move to steer the diver’s lamp.'
  },{
    name:'Flux', focus:65, technique:'3D filaments & meteor trails',
    alt:'Ribbons of electric blue and magenta light twist through a cloud of sparks.',
    detail:'Follow the bright crest of a pulse around the glass braid. The trail records where it passed, and only the bright strands spread light into the dark.',
    action:'Tap to send a pulse along the knot. Drag to orbit.'
  },{
    name:'Redline', frames:360, focus:46, technique:'Drift smoke & wet reflections',
    alt:'A scarlet prototype car sits under red neon in the rain.',
    detail:'Flash the headlights to catch drops in the mist and ripples on the asphalt. Play the shot to see tire smoke and fresh tracks through the turn.',
    action:'Drag to orbit. Move across the paint to sweep a light or tap to flash the headlights.'
  },{
    name:'Monolith', focus:76, technique:'Portal, cloth & water reflections',
    alt:'A traveler faces a stone portal that opens onto a sunlit valley above a stormy lake.',
    detail:'Look down through the ring at the valley. Lightning picks out the gold seams and reaches the lake through a shifting reflection broken by rain.',
    action:'Tap to call lightning. Drag to see through the portal.'
  },{
    name:'Eclipse', focus:64, technique:'Gravitational lensing & stellar plasma',
    alt:'A black hole bends a glowing disc of gold and violet gas into a halo.',
    detail:'Hot bands shear as they orbit. A bent ray can pass through the disc more than once, showing its far side above and below the dark center.',
    action:'Drag to orbit the disc and watch the stars bend around it.'
  },{
    name:'Bloom', focus:64, technique:'Procedural growth & translucent petals',
    alt:'A coral flower unfolds around a cluster of golden stamens.',
    detail:'Turn the light to move the shadows between petals and catch dew on their veins. A tap shakes pollen from the tips of the stamens.',
    action:'Drag to turn the flower and see how the petals overlap.'
  },{
    name:'Orrery', frames:360, focus:64, technique:'Mechanical motion & solar flares',
    alt:'A mechanical orrery surrounds a glowing sun with nested brass rings.',
    detail:'Tilt the gimbals to change how the rings cross the sun. Turn the window light to trace the edges of the metal.',
    action:'Drag to orbit the rings and tap for a solar burst.'
  }
]
const directions=[
  ['Ignite the crater','Tap to release hot embers. Drag to orbit the helmet.','Wind'],
  ['Follow the dive','Tap for a wave of light. Drag to orbit the creature.','Sun angle'],
  ['Orbit the knot','Tap a strand to fire two pulses. Drag to turn the sculpture.','Shape'],
  ['Light the rain','Drag to orbit. Flash the headlights with a tap.','Rain angle'],
  ['Steer the wind','Tap to call lightning. Drag to orbit the ring.','Wind'],
  ['Bend the light','Tap to send a flare inward. Drag to orbit the disc.','Inclination'],
  ['Open the petals','Tap to release pollen. Drag to turn the flower.','Sun angle'],
  ['Move the rings','Drag or use WASD to orbit. Tap or press F for a solar burst.','Window light']
]
const amount=$('#amount'),amountNames=['Lava flow','Approach','Trail length','Runoff','Pull','Gravity','Unfurl','Gimbal travel']
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let playing=!motion.matches, index=0, stage, ready=false, fallback=false
let time=0, last=0, raf=0, pass=0, token=0, quality=1, timings=[], budget
let x=0, y=0, toX=0, toY=0
const intensity=$('#intensity'), lab=$('#lab'), video=$('video')
const steering=$('#steering'),rate=$('#rate'),comparison=$('#comparison')
let cinema=false,wasPlaying=false
const seek=$('#seek'), sound=$('#sound')
const fps=24, mixDuration=481333/32000
// iOS can silence Web Audio with the ringer even while its clock runs.
// Use the native media path, including on iPads with a desktop user agent.
const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
let elapsed=0, origin=0, audio, mix, source, media, audioTicket=0, audible=true, muted=false, holdFrame=false
let tap,yaw=0,pitch=0,drag,previousFocus
const directing=()=>lab.classList.contains('live')
const passButtons=$$('.passes button')
const names=shots.map(shot=>shot.name.toLowerCase())
// Stage indices are stable renderer IDs, independent of gallery order.
const thumbs=$$('#strip button')
const order=[3,0,1,2,4,5,6,7]
const adjacent=step=>order[(order.indexOf(index)+step+order.length)%order.length]
const shotFromHash=()=>{
  const id=names.indexOf(location.hash.slice(1).toLowerCase())
  return id<0?order[0]:id
}
const gesture=$('#gesture')
let hintTimer
function hideGesture(){
  clearTimeout(hintTimer)
  gesture.hidden=true
}
function hintOrbit(){
  hideGesture()
  if(!ready||inspecting())return
  gesture.hidden=false
  hintTimer=setTimeout(hideGesture,4200)
}
const imagePath=()=>{
  const saved='-pass'+pass
  return names[index]+saved+'.webp?v='+(index===7?1:index===3?32:21)
}
const inspecting=()=>!lab.hidden

function sizeStage(){
  const area=cinema?$('#stage'):studio
  const w=area.clientWidth,h=area.clientHeight
  const portrait=Math.min(1,Math.max(0,(1-w/h)*2))
  const shift=portrait*[0,.092,0,.136,.092,.07,.07,.07][index]
  const span=Math.min(1,.46+w/h*.51)-shift*1.96
  poster.style.height=(span*100)+'%'
  poster.style.top=(shift*100)+'%'
  poster.style.maskImage=shift>0?'linear-gradient(transparent,black 15%,black 78%,transparent)':''
  const scale=Math.min(devicePixelRatio||1,2,Math.sqrt(budget*quality/(w*h)),4096/w,4096/h)
  const width=Math.round(w*scale), height=Math.round(h*scale)
  if(canvas.width!==width||canvas.height!==height){
    canvas.width=width
    canvas.height=height
  }
}
function render(){
  if(!ready||!stage)return
  stage.draw(time,x,y,pass,Number(intensity.value)*.01,{
    tap,yaw,pitch,shot:cinema?time:-1,amount:amount.valueAsNumber/100,steering:steering.valueAsNumber/100,split:comparison.valueAsNumber/100
  })
  studio.classList.add('ready')
}
function loop(now){
  raf=0
  if(!playing||!ready||document.hidden||$('dialog[open]')){last=0;return}
  const elapsed=last?now-last:0
  // Cap the work on fast-refresh displays and ignore hidden-tab gaps.
  if(elapsed&&elapsed<15){raf=requestAnimationFrame(loop);return}
  last=now
  const delta=Math.min(elapsed,100)*.001*rate.valueAsNumber/100
  if(cinema){
    advanceShot()
    updateShot()
  }else time+=delta
  const k=1-Math.exp(-.009*elapsed)
  x+=(toX-x)*k
  y+=(toY-y)*k
  if(elapsed>0)timings.push(elapsed)
  if(timings.length===32){
    const median=timings.sort((a,b)=>a-b)[16]
    const next=median>37?Math.max(.32,quality*.70):median<21?Math.min(1,quality*1.12):quality
    timings=[]
    if(next!==quality){quality=next;sizeStage()}
  }
  render()
  raf=requestAnimationFrame(loop)
}
function wake(){
  if(!raf&&ready){last=0;raf=requestAnimationFrame(loop)}
}
function syncPlay(){
  $('#prompt').textContent=fallback?'Still preview. Compare the source, effects and finished frame.'
    :playing?shots[index].action:'Motion paused. Compare the passes or open Explore scene to edit this frame.'
  if(directing())$('#prompt').textContent=directions[index][1]
  if(pass===4)$('#prompt').textContent=index===5?'Blue contours show each ray’s nearest approach. Gold marks crossings of the gas disc.':'The lines trace the triangles used to draw the moving surfaces.'
  if(pass===3)$('#prompt').textContent=index===5?'Drag to compare straight rays on the left with curved rays on the right.':index===2?'Drag the divider. Left shows the raw render, right adds bloom.':'Drag to compare the clay model with the final lighting.'
  const label=playing?'Pause motion':'Resume motion'
  $('#toggle use').setAttribute('href',playing?'#pause':'#start')
  $('#toggle').setAttribute('aria-label',label)
  $('#toggle').title=label
  $('#toggle').hidden=fallback
  if(cinema)updateShot()
  if(playing)wake()
}
function selectPass(n){
  pass=n
  $('#divider').hidden=n!==3
  for(const button of passButtons)button.setAttribute('aria-pressed',Number(button.dataset.pass)===n)
  intensity.disabled=pass===1||pass===4
  if(fallback)poster.src=imagePath()
  syncPlay()
  render()
}
function handleFallback(){
  hideGesture()
  ready=false
  if(cinema)endShot()
  $('#sequence').hidden=true
  fallback=true
  stage=null
  if(pass===3||pass===4)selectPass(0)
  studio.classList.add('inactive')
  if(directing())setLabMode(false)
  studio.classList.remove('ready')
  poster.src=imagePath()
  $('.energy').hidden=true
  syncPlay()
}
async function show(i,update=true,launch=false){
  hideGesture()
  const ticket=++token
  if(cinema)endShot()
  index=(i+shots.length)%shots.length
  $('#sequence').hidden=true
  const shot=shots[index], name=names[index]
  studio.classList.toggle('redline',index===3)
  studio.classList.toggle('orrery',index===7)
  $('#explore').title=index===7?'WASD to orbit, F for a solar burst':''
  $('#sequence').title=index===7?'WASD to orbit during playback':''
  $('#roll').title=$('#sequence').title
  $('#sequence').lastChild.textContent=index===3||!shot.frames?'Play shot':'Play '+shot.frames/fps+'s shot'
  ready=false
  resetControls()
  quality=1
  budget=matchMedia('(pointer:coarse)').matches?1370000:2620000
  timings=[]
  studio.classList.remove('ready')
  pass=0
  poster.src=imagePath()
  poster.alt=shot.alt
  studio.style.setProperty('--focus',shot.focus+'%')
  $('#title').textContent=$('#breakTitle').textContent=shot.name
  $('#technique').textContent=shot.technique
  $('#current').textContent=String(order.indexOf(index)+1).padStart(2,'0')
  updateNotes()
  $('#description').textContent=shot.detail
  $('[data-pass="1"]').textContent=index===5?'Straight':index===2?'Strands':'Clay'
  $('[data-pass="2"]').textContent=index===5?'Gas':index===6?'Light':index===2?'Trails':'Effects'
  $('[data-pass="4"]').textContent=index===5?'Rays':'Mesh'
  thumbs.forEach((button,j)=>order[j]===index?button.setAttribute('aria-current','true'):button.removeAttribute('aria-current'))
  selectPass(0)
  if(update&&location.hash!=='#'+name){
    try{history.replaceState(null,'','#'+name)}catch{} // Some embedded viewers restrict history changes.
  }
  if(!motion.matches&&update){
    $('#intro').animate([{opacity:.25,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:360,easing:'cubic-bezier(.18,.78,.16,1)'})
  }
  sizeStage()
  if(fallback)return
  try{
    const {createStage}=await import('./stage.js?v=34')
    if(ticket!==token)return
    if(!stage)stage=createStage(canvas)
    if(!await stage.select(index)||ticket!==token)return
    ready=true
    $('#sequence').hidden=!shot.frames
    if(launch&&shot.frames)startShot(!motion.matches,true)
    else hintOrbit()
    render()
    wake()
  }catch(e){
    if(ticket===token){console.warn('Using the still edition.',e);handleFallback()}
  }
}

function updateNotes(){
  $('#amountName').textContent=amountNames[index]
  $('[for="intensity"]').textContent=index===7?'Flare strength':'Intensity'
  $('[data-pass="4"]').hidden=false
  $('#steerName').textContent=directions[index][2]
  $('#credit').textContent=directing()?directions[index][0]:'Procedural 3D · WebGL 2'
}
function resetControls(){
  time=yaw=pitch=x=y=toX=toY=0
  tap=null
  drag=null
  amount.value=intensity.value=65
  rate.value=100
  steering.value=comparison.value=50
  updateReadouts()
}
function updateReadouts(){
  $('#amountValue').textContent=amount.value+'%'
  $('#value').textContent=intensity.value+'%'
  $('#rateValue').textContent=rate.valueAsNumber/100+'×'
  $('#steerValue').textContent=steering.value+'%'
  $('#divider').style.setProperty('--split',comparison.value+'%')
  comparison.setAttribute('aria-valuetext',comparison.value+'% before')
}
function setLabMode(live){
  lab.classList.toggle('live',live)
  $('#switchMode span').textContent=live?'Breakdown':'Explore scene'
  $('#switchMode use').setAttribute('href',live?'#layers':'#adjust')
  $('#back').setAttribute('aria-label',live?'Close scene controls':'Close breakdown')
  updateNotes()
  selectPass(0)
}
function inspect(open,live=false){
  hideGesture()
  if(open)previousFocus=live?$('#explore'):$('#inspect')
  lab.hidden=!open
  studio.classList.toggle('inspecting',open)
  setLabMode(open&&live&&!fallback)
  const focus=open?$('#back'):fallback?$('#inspect'):previousFocus
  focus.focus({preventScroll:true})
}
function immersive(on,request=true){
  if(!on&&cinema){endShot();return}
  studio.classList.toggle('immersive',on)
  $('#exit').hidden=!on
  $(on?'#exit':'#full').focus({preventScroll:true})
  if(!request)return
  if(on)studio.requestFullscreen?.().catch(()=>{})
  else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
}
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement)immersive(false,false)
})
function updateShot(){
  seek.value=Math.floor(time*fps+1e-8)
  $('#counter').textContent=time.toFixed(2)+' s'
  $('#roll').setAttribute('aria-label',playing?'Pause shot':'Play shot')
  $('#roll use').setAttribute('href',playing?'#pause':'#start')
}
const shotDuration=()=>index===3?mixDuration:shots[index].frames/fps
function clock(){
  if(!source)return performance.now()/1000
  if(source===media)return media.ended?mixDuration:media.currentTime
  // The output timestamp estimates which sample has reached the device.
  const output=audio.getOutputTimestamp?.()
  return output?.contextTime??Math.max(0,audio.currentTime-(audio.baseLatency||0)-(audio.outputLatency||0))
}
function stopSource(){
  audioTicket++
  holdFrame=false
  if(sound.hasAttribute('aria-busy'))setSound(audible)
  if(media)media.pause()
  if(source&&source!==media){
    source.stop()
    source.disconnect()
  }
  source=null
  origin=clock()-elapsed
}
function advanceShot(){
  if(holdFrame)return
  if(media&&source===media&&media.error)retrySound()
  if(media&&source===media&&media.paused&&!media.ended){
    playing=false
    stopSource()
    return
  }
  const duration=shotDuration()
  // Native media wraps its own clock. Web Audio and silent playback use an advancing clock.
  elapsed=source&&source===media?clock():Math.max(elapsed,clock()-origin)
  if(elapsed>=duration){
    origin+=Math.floor(elapsed/duration)*duration
    elapsed%=duration
  }
  time=Math.min(elapsed,shots[index].frames/fps)
}
function pauseShot(){
  if(playing)advanceShot()
  playing=false
  stopSource()
  syncPlay()
  render()
}
function setSound(on){
  audible=on
  sound.setAttribute('aria-pressed',on)
  sound.removeAttribute('aria-busy')
  sound.textContent=on?'Sound on':muted?'Sound off':'Play sound'
  sound.title=on?'Mute shot':muted?'Enable sound':'Browser blocked autoplay. Play sound.'
}
async function loadMix(){
  const response=await fetch('./redline.wav?v=1')
  if(!response.ok)throw new Error('Audio unavailable')
  const buffer=await audio.decodeAudioData(await response.arrayBuffer())
  // decodeAudioData resamples to the device rate if 32 kHz is unavailable.
  if(buffer.numberOfChannels!==2||buffer.sampleRate!==audio.sampleRate||
    Math.abs(buffer.length-mixDuration*buffer.sampleRate)>=1)throw new Error('Unexpected audio format')
  return buffer
}
function playMix(buffer){
  const node=audio.createBufferSource()
  node.buffer=buffer
  node.loop=true
  node.connect(audio.destination)
  const start=audio.currentTime
  node.start(start,elapsed)
  source=node
  origin=start-elapsed
}
function retrySound(){
  stopSource()
  media=null
  setSound(false)
  sound.textContent='Retry sound'
  sound.title='Sound unavailable. Try again.'
}
async function startSound(hold=false,automatic=false){
  const ticket=++audioTicket
  let timer,opening,pending
  try{
    if(audio?.state==='running'&&mix?.duration){
      playMix(mix)
      setSound(true)
      return
    }
    holdFrame=hold
    sound.setAttribute('aria-busy','true')
    sound.textContent='Loading…'
    if(!appleMobile&&!media&&(!audio||audio.state==='closed')){
      const Context=window.AudioContext||window.webkitAudioContext
      try{audio=new Context({sampleRate:32000})}
      catch{
        try{audio=new Context()}
        catch{audio=null}
      }
      if(audio)audio.onstatechange=()=>{if(source&&audio.state!=='running')pauseShot()}
    }
    let ready
    if(audio){
      const resume=audio.resume()
      // A blocked resume can remain pending until the next gesture.
      if(automatic){
        holdFrame=true
        const allowed=await Promise.race([resume.then(()=>true),new Promise(resolve=>setTimeout(()=>resolve(false),120))])
        if(ticket!==audioTicket)return
        if(!allowed||audio.state!=='running'){
          holdFrame=false
          return setSound(false)
        }
        // Keep the opening cue on a fast load, but let slow downloads catch up.
        opening=setTimeout(()=>{
          if(ticket!==audioTicket)return
          holdFrame=false
          origin=clock()-elapsed
        },600)
      }
      pending=mix??=loadMix().catch(error=>{
        if(mix===pending)mix=null
        throw error
      })
      ready=Promise.all([resume,pending])
    }else{
      // Safari needs audible play() in the tap itself. Unmuting later can
      // lose the gesture and cause the browser to pause the element.
      media??=new Audio('./redline.wav?v=1')
      media.loop=true
      media.muted=false
      if(media.readyState||elapsed)media.currentTime=elapsed
      ready=media.play()
    }
    const timeout=new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error('Audio timed out')),15000)
    })
    const result=await Promise.race([ready,timeout])
    if(pending&&mix===pending)mix=result[1]
    if(ticket!==audioTicket||!cinema||!audible||document.hidden||$('dialog[open]'))return
    if(audio&&audio.state!=='running')throw new Error('Audio suspended')
    if(playing)advanceShot()
    if(!playing)return startShot(true)
    holdFrame=false
    if(media){
      if(media.paused)return pauseShot()
      if(media.muted)throw new Error('Media playback interrupted')
      if(Math.abs(media.currentTime-elapsed)>1/32000)media.currentTime=elapsed
      source=media
      origin=0
    }else playMix(result[1])
    setSound(true)
  }catch(error){
    if(mix===pending&&ticket===audioTicket)mix=null
    if(ticket!==audioTicket)return
    if(media?.paused&&error.name==='AbortError')return pauseShot()
    if(automatic&&error.name==='NotAllowedError'){
      stopSource()
      return setSound(false)
    }
    retrySound()
  }finally{
    clearTimeout(timer)
    clearTimeout(opening)
  }
}
sound.onclick=()=>{
  if(playing)advanceShot()
  stopSource()
  muted=audible
  setSound(!muted)
  if(audible){
    if(time>=shots[index].frames/fps)return startShot(true)
    const paused=!playing
    playing=true
    startSound(paused)
    syncPlay()
    return
  }
  updateShot()
}
function startShot(play,automatic=false){
  if(!ready||!shots[index].frames)return
  if(!cinema){
    wasPlaying=playing
    $('#player').append($('.processing'))
    $('#stage').append($('#divider'))
    hintOrbit()
  }
  stopSource()
  cinema=true
  studio.classList.add('cinema')
  immersive(true,false)
  $('#player').hidden=false
  $('#transport').setAttribute('aria-label',shots[index].name+' camera playback')
  seek.max=shots[index].frames
  sound.hidden=index!==3
  $('#roll').focus({preventScroll:true})
  resetControls()
  elapsed=0
  origin=clock()
  last=0
  playing=play
  if(index===3){
    setSound(!muted)
    if(play&&!muted)startSound(!automatic,automatic)
  }
  sizeStage()
  syncPlay()
  render()
}
function endShot(){
  stopSource()
  media=null
  cinema=false
  hideGesture()
  $('.labBody').prepend($('.processing'))
  $('.labBody').before($('#divider'))
  selectPass(0)
  studio.classList.remove('cinema','immersive')
  $('#exit').hidden=$('#player').hidden=true
  playing=wasPlaying
  resetControls()
  sizeStage()
  syncPlay()
  render()
  $('#sequence').focus({preventScroll:true})
}
$('#sequence').onclick=$('#again').onclick=()=>startShot(true)
$('#roll').onclick=()=>{
  if(playing)return pauseShot()
  if(elapsed>=shotDuration())return startShot(true)
  origin=clock()-elapsed
  playing=true
  if(index===3&&!muted){
    setSound(true)
    startSound(true)
  }
  syncPlay()
}
seek.oninput=()=>{
  playing=false
  elapsed=time=seek.valueAsNumber/fps
  stopSource()
  tap=null
  syncPlay()
  render()
}
$('#full').onclick=()=>immersive(true)
$('#exit').onclick=()=>immersive(false)
$('#toggle').onclick=()=>{playing=!playing;syncPlay()}
motion.addEventListener('change',e=>{
  if(cinema){if(e.matches)pauseShot();return}
  playing=!e.matches
  syncPlay()
})
$('#inspect').onclick=()=>inspect(true)
$('#explore').onclick=()=>inspect(true,true)
$('#switchMode').onclick=()=>setLabMode(!directing())
$('#stepBack').onclick=()=>show(adjacent(-1))
$('#stepForward').onclick=()=>show(adjacent(1))
$('#restore').onclick=()=>{
  resetControls()
  render()
}
$('#back').onclick=()=>inspect(false)
for(const button of passButtons)button.onclick=()=>selectPass(Number(button.dataset.pass))
for(const control of [intensity,steering,amount,rate,comparison,seek]){
  if(control!==seek)control.oninput=()=>{updateReadouts();render()}
  // Native mobile ranges can abandon a diagonal stroke. Capture the pointer
  // until release, including above/below the track. Keep native keyboard input.
  let active
  function slide(e){
    if(e.pointerId!==active||control.disabled)return
    const rect=control.getBoundingClientRect()
    const inset=control===comparison?0:8
    const fraction=Math.max(0,Math.min(1,(e.clientX-rect.left-inset)/(rect.width-2*inset)))
    const before=control.value
    control.valueAsNumber=Number(control.min)+fraction*(control.max-control.min)
    if(control.value!==before)control.dispatchEvent(new Event('input',{bubbles:true}))
  }
  control.addEventListener('touchstart',e=>{
    if(e.cancelable&&e.touches.length===1)e.preventDefault()
  },{passive:false})
  control.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||control.disabled)return
    e.preventDefault()
    active=e.pointerId
    control.setPointerCapture(active)
    control.focus({preventScroll:true})
    if(control===seek&&playing)pauseShot()
    slide(e)
  }
  control.onpointermove=slide
  control.onlostpointercapture=e=>{if(e.pointerId===active)active=undefined}
}
thumbs.forEach((button,i)=>button.onclick=()=>show(order[i]))
$('#prev').onclick=()=>show(adjacent(-1))
$('#next').onclick=()=>show(adjacent(1))
window.addEventListener('hashchange',()=>show(shotFromHash(),false))
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(cinema)pauseShot()}
  else wake()
})
window.addEventListener('pagehide',()=>{if(cinema)pauseShot()})
window.addEventListener('pageshow',event=>{
  if(!event.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return
  if(!history.state?.fromFilms)return
  const link=$('.bar a[href="films/"]')
  const target=$('#navigation[open] a')|| (link.offsetWidth?link:$('[data-open="navigation"]'))
  target.focus({preventScroll:true})
})
for(const link of $$('a[href="films/"]'))link.addEventListener('click',()=>{
  history.replaceState({...history.state,fromFilms:true},'')
})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();token++;handleFallback()})
canvas.addEventListener('webglcontextrestored',()=>{
  fallback=false
  studio.classList.remove('inactive')
  $('.energy').hidden=false
  show(index,false)
})
new ResizeObserver(()=>{sizeStage();render()}).observe(studio)
// Keep trackpad gestures on the artwork, even inside a scrolling embed.
// Leave browser zoom and native scrolling in the sibling dialogs untouched.
studio.addEventListener('wheel',e=>{
  if(e.cancelable&&!e.ctrlKey&&!e.metaKey)e.preventDefault()
},{passive:false})
studio.addEventListener('dragstart',e=>e.preventDefault())
function move(e){
  if(!e.isPrimary||e.target.closest('button,a,input,dialog,.processing,.labLinks')||$('dialog[open]'))return
  if(!drag&&(!playing||cinema))return
  if(inspecting()&&!drag&&index!==0&&index!==1&&index!==3)return
  const rect=studio.getBoundingClientRect()
  if(drag){
    yaw=drag.yaw+(e.clientX-drag.x)*Math.PI*2/rect.width
    pitch=drag.pitch+(e.clientY-drag.y)*Math.PI/rect.height
  }else{
    toX=(e.clientX-rect.left)/rect.width*2-1
    toY=(e.clientY-rect.top)/rect.height*2-1
  }
  // A deliberate stroke must also work with reduced motion and on a paused frame.
  if(drag&&!playing){
    render()
  }
}
studio.addEventListener('pointermove',move)
studio.addEventListener('pointerdown',e=>{
  hideGesture()
  if(!e.isPrimary||e.button!==0||e.target.closest('a,button,input,.processing,.labLinks'))return
  if(pass===3)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
  studio.setPointerCapture(e.pointerId)
  move(e)
})
function burst(x,y){
  const age=index===7&&!playing?.14:0
  tap={time:time-age,x,y}
}
function endStroke(e){
  if(!drag||e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(e.type==='pointerup'&&Math.hypot(dx,dy)<7){
    const r=studio.getBoundingClientRect()
    if(!cinema)burst((e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height)
  }
  drag=null
  if(!playing)render()
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])studio.addEventListener(type,endStroke)
function orbitKey(e){
  if(index!==7||!ready||e.isComposing||e.shiftKey||e.defaultPrevented)return
  if(!e.target.closest('button,input[type="range"]')||!studio.contains(e.target))return
  if(cinema&&!e.target.closest('#player,#exit,#comparison'))return
  if(!cinema&&(!inspecting()||!directing()))return
  switch(e.key){
    case 'a': yaw-=.12;break
    case 'd': yaw+=.12;break
    case 'w': pitch-=.1;break
    case 's': pitch+=.1;break
    case 'f':
      if(cinema||e.repeat)return
      burst(.5,.5)
      break
    default:return
  }
  e.preventDefault()
  if(!playing)render()
}
document.addEventListener('keydown',e=>{
  if($('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return
  orbitKey(e)
  if(e.key==='Escape'){
    if(inspecting())inspect(false)
    else if(!$('#exit').hidden)immersive(false)
  }
  if(e.target===comparison||e.target===intensity)return
  if(cinema&&e.key.startsWith('Arrow')){
    e.preventDefault()
    seek.value=seek.valueAsNumber+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)
    seek.oninput()
    return
  }
  if(e.target.matches('input'))return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault()
    show(adjacent(e.key==='ArrowRight'?1:-1))
  }
  if(e.code==='Space'&&!e.target.closest('button,a,input')&&!$('#toggle').hidden){
    e.preventDefault()
    if(!e.repeat)$(cinema?'#roll':'#toggle').click()
  }
})

for(const dialog of $$('dialog')){
  const close=$('#dismiss').content.firstElementChild.cloneNode(true)
  close.onclick=()=>dialog.close()
  dialog.prepend(close)
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
  })
  dialog.addEventListener('close',()=>{
    if(dialog.id==='reel')video.pause()
    $('#status').textContent=''
    wake()
  })
}
for(const button of $$('[data-open]'))button.onclick=()=>{
  const dialog=$('#'+button.dataset.open)
  if(cinema)pauseShot()
  $('dialog[open]')?.close()
  dialog.showModal()
  dialog.scrollTop=0
  if(dialog.id==='reel'){
    if(!video.hasAttribute('src')){
      video.poster=video.dataset.poster
      video.src=video.dataset.src
    }
    video.currentTime=0
    video.play().catch(()=>{}) // Native controls stay visible if playback is restricted.
  }
}
$('#copyEmail').onclick=async()=>{
  const email=$('.email a')
  try {
    await navigator.clipboard.writeText(email.textContent)
    $('#status').textContent='Email copied'
  }catch{
    const range=document.createRange()
    range.selectNodeContents(email)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    $('#status').textContent='Email selected for copying'
  }
}
const requested=names.indexOf(new URLSearchParams(location.search).get('shot'))
const launch=!location.hash&&!!shots[requested]?.frames
show(launch?requested:shotFromHash(),false,launch)
