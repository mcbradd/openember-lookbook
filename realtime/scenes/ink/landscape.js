import {Carving, at, clamp, grey, ink, lakeDepth, lerp, paper, random} from './carving.js'

const distant = [[-1300,206],[-700,169],[-200,215],[24,226],[156,238],[247,195],[320,187],[377,167],[407,155],[445,169],[492,174],[552,195],[590,180],[599,182],[638,202],[696,217],[786,207],[880,235],[1100,170],[1900,191]]
const near = [[-1300,298],[230,343],[455,321],[570,284],[625,248],[671,224],[697,213],[729,192],[751,188],[779,165],[796,155],[820,149],[837,155],[850,152],[890,173],[907,171],[947,184],[1000,178],[1090,144],[1320,218],[1900,179]]
const bank = [[-1600,252],[-270,226],[0,245],[94,259],[154,269],[235,281],[325,270],[386,289],[446,305],[528,316],[587,338],[644,344],[672,332],[738,302],[812,283],[903,258],[996,244],[1430,221],[2120,249]]
const lip = [[-1600,435],[-120,427],[20,409],[90,400],[188,399],[270,398],[350,396],[376,395],[385,393],[347,388],[356,377],[477,367],[614,359],[716,356],[814,359],[940,359],[1360,372],[2120,389]]
const height = (keys,x) => at(keys,x)[0]

function range(b,rng, profile, base, depth, color, front) {
  const columns=[], ridgeAt=x=>height(profile,x)+Math.sin(x*.123)*1.1+Math.sin(x*.32)*.45
  const ridgeDepth=x=>depth+Math.sin(x*.011)*18
  for(let x=-6200; x<=6200;x+=8) {
    const top=ridgeAt(x), d=ridgeDepth(x), foot=base+Math.sin(.004*x)*4
    const row=[]
    for(const [y,z] of [[foot+5,d-140],[top+19,d-35],[top,d],[lerp(top,foot,.32),d+38],[lerp(top,foot,.64),d+66],[foot,lakeDepth(foot)+4],[foot+8,lakeDepth(foot)-5]]) {
      row.push(b.point([x,y,z],color,2))
    }
    if(columns.length) for(let j=0;j<row.length-1;j++) b.quad(columns.at(-1)[j],row[j],row[j+1],columns.at(-1)[j+1])
    columns.push(row)
  }
  for(let i=0;i<950;i++) {
    const x=rng()*2400-730, top=ridgeAt(x), d=ridgeDepth(x)
    let dx=(ridgeAt(x+10)-ridgeAt(x-10))*1.9+(rng()-.50)*43
    if(Math.abs(dx)<5) dx+=13
    const start=3+rng()**1.6*48, drop=4+rng()**1.4*(front?49:42)
    const points=[]
    for(let j=0;j<6;j++) {
      const t=j/5, y=top+start+drop*t
      const xx=x+dx*t**1.12+Math.sin(t*Math.PI)*3
      const rz=ridgeDepth(xx)+Math.max(0,(y-ridgeAt(xx)))*1.6+2
      points.push([xx,y,rz,Math.sin(t*Math.PI)*(.35+rng()*.6)+.07,.3])
    }
    const c=front?(rng()<.4?[172,163,148]:[104,99,91]):[165,156,142]
    b.tube(points,c,2,4)
  }
}

function pine(b,x,y,base,width,depth,randomness) {
  const h=base-y
  b.tube([[x,base+3,depth,Math.max(1.6,width*.085)],[x+.4,y,depth,.3]],ink,3,7)
  for(let k=0;k<9;k++) {
    const t=(k+.8)/10, span=width*t**.68, cy=y+h*t
    for(let j=0;j<7;j++) {
      const a=j*Math.PI*2/7+k*.84+randomness
      const dx=Math.cos(a)*span, dz=Math.sin(a)*span*.92
      b.tube([[x,cy-3,depth,span*.15+.5,span*.16],
        [x+dx*.43,cy+h*.055,depth+dz*.48,span*.17+.7,span*.18],
        [x+dx*.82,cy+h*.064,depth+dz*.80,span*.12+.3,span*.12],
        [x+dx,cy+h*.035,depth+dz,.35,.3]],ink,3,5)
    }
  }
}
function vegetation(b,branches,sedges,roof,rng) {
  // Distinct soil banks descend to their shoreline. Their hidden slopes
  // continue behind the conifers, providing solid land when viewed from above.
  const shore=[[-1600,425],[-200,425],[30,405],[143,399],[293,396],[375,395],[371,392],[352,388],[295,381],[330,373],[447,371],[543,365],[610,358],[735,356],[898,357],[1100,362],[1900,383]]
  for(const [profile,front] of [[bank,false],[shore,true]]) {
    let old
    for(let x=-6200;x<=6200;x+=6) {
      const ground=front?height(lip,x):360, summit=front?height(shore.filter((v,i,a)=>!i||v[0]>a[i-1][0]).sort((a,b)=>a[0]-b[0]),x)-24:height(profile,x)
      const foot=front?Math.max(summit+2,ground):361+Math.sin(x*.002)*4
      const d=lakeDepth(foot)
      const row=[[x,summit+9,d-110],[x,summit+Math.sin(x*.13)*1.4,d-52],[x,foot,d],[x,foot+2,d-20]]
        .map(p=>b.point(p,ink,3))
      if(old) for(let i=0;i<3;i++) b.quad(old[i],row[i],row[i+1],old[i+1])
      old=row
    }
  }
  for(let x=-660;x<1500;) {
    const base=height(bank,x)+8+rng()*9, h=12+rng()**2*49
    pine(b,x,base-h,base,3+h*.20,295+Math.sin(x*.006)*30,rng()*3)
    x+=9+rng()*15
  }
  // Large pines supply the identifying points above the black forest line.
  for(const [x,y,base,w] of [[61,152,257,24],[120,185,266,16],[192,192,261,12],[277,217,278,14],[356,230,305,20],[386,256,310,11],[412,251,307,13],[437,269,325,10],[459,272,323,13],[512,288,328,12],[550,290,341,11],[715,291,337,11],[753,277,326,16],[789,246,304,21],[824,260,303,11],[864,218,296,23],[911,205,294,24]]) {
    pine(b,x,y,base,w,326,x)
  }
  // Attach the irregular summit of each conifer to its own crown cross
  // sections. At this distance the treeline reads as a narrow ink silhouette.
  // The same cones and trees continue behind and beneath the marked front.
  let prevRow
  for(const [x,y] of roof) {
    const base=358, radius=7+2*Math.sin(x*.22),d=331+13*Math.sin(x*.037)
    const row=[[x,y+11,d-radius],[x,y,d],[x,y+8,d+radius],[x,base,d+32],[x,base,d-15]]
      .map(p=>b.point(p,ink,3))
    if(prevRow)for(let j=0;j<4;j++)b.quad(prevRow[j],row[j],row[j+1],prevRow[j+1])
    prevRow=row
  }
  const trunks=[[36,354,8,485],[57,350,4,466],[88,361,11,494],[123,353,3,451],[152,367,13,485],[200,355,4,449],[236,361,14,483],[284,349,4,439],[322,350,8,462]]
  const wd=x=>480+22*Math.sin(x*.049)+11*Math.sin(x*.023)
  for(const [x,base,r,d] of trunks) {
    b.tube([[x-4,base,d,r*1.24,r*1.05],[x+2,base-73,d+1,r,r],[x+5,200,d,r*.87,r*.84],[x+7,105,d-3,r*.74,r*.8],[x+12,-55,d-9,r*.60,r*.65],[x+14,-190,d-14,r*.34,r*.43]],ink,3,12,3)
    for(let i=0;i<34;i++){
      const u=(rng()-.5)*1.75,rise=10+rng()**1.5*87, y=base-6-rng()*90
      b.tube([[x+u*r-3,y,d+Math.sqrt(Math.max(0,1-u*u))*r+1, .22],[x+u*r+1,y-rise*.65,d+r+1,.5+rng()*.7],[x+u*r+2,y-rise,d+r,.1]],[103,99,91],3,5)
    }
    // The complete upper crown is outside the printed crop in the directed
    // view. Boughs grow radially around each live trunk on an alternating pitch.
    for(let i=0;i<18;i++){
      const y=-178+i*10, angle=i*2.40+x*.29, spread=11+Math.sin(i/19*Math.PI)*79
      const dx=spread*Math.cos(angle), dz=spread*Math.sin(angle)
      const ax=x+14+dx,ay=y-23-rng()*17,az=d+dz
      b.tube([[x+12,y,d,r*.32],[x+13+dx*.40,y-16,d+dz*.40,r*.18],[ax,ay,az,1]],ink,3,6)
      for(let j=0;j<10;j++){
        const wig=j*.76+angle,ex=ax+Math.cos(wig)*19,ey=ay-8-rng()*12,ez=az+Math.sin(wig)*18
        b.tube([[ax,ay,az,.75],[ex,ey,ez,.6]],ink,3,5)
        for(let k=0;k<4;k++){
          const t=(k+1)/5,mx=lerp(ax,ex,t),my=lerp(ay,ey,t),mz=lerp(az,ez,t)
          b.lens(mx,my,mz,3.1,2.2,3.2,ink,3,6)
        }
      }
    }
    // Back branches project primarily into depth and complete the crown.
    for(let i=0;i<9;i++){
      const y=20+rng()*202, sign=rng()<.5?-1:1
      const dx=(rng()-.5)*30, reach=(18+rng()*42)*sign
      b.tube([[x+6,y,d,r*.22],[x+dx/2,y-14,d+reach*.5,r*.15],[x+dx,y-24,d+reach,r*.09]],ink,3,6)
    }
  }
  const ends=new Set()
  for(const path of branches) {
    b.tube(path.map(([x,y,r])=>[x,y,wd(x)+Math.sin(y*.027+x*.013)*13,Math.min(r,21),Math.min(r,20)*.9]),ink,3,7)
    for(const [x,y,r] of [path[0],path[path.length-1]]) {
      const id=x+':'+y
      if(r>6||r<1.1||ends.has(id))continue
      ends.add(id)
      b.lens(x,y,wd(x)+Math.sin(y*.027+x*.013)*13,r*.94,r*.94,r*.85,ink,3,6)
    }
  }
  // Reeds, sedge and exposed roots on the two foreground shelves.
  for(const path of sedges) {
    const [sx]=path[0]
    const base=sx>800?353:height(lip,sx)
    const d=lakeDepth(base)+13
    b.tube(path.map(([x,y,r])=>[x,y,d+Math.sin(.049*x+.053*y)*5+(base-y)*.15,Math.min(r,9),Math.min(r,9)*.85]),grey,3,7)
  }
  for(const [x,y,w,h] of [[71,385,69,44],[184,390,37,42],[285,392,42,26],[905,349,34,31]]) {
    const z=lakeDepth(y)-31
    for(let i=0;i<25;i++){
      const dx=(rng()-.5)*w, dy=(.3+rng()*.65)*h,dz=(rng()-.5)*48
      b.tube([[x+dx*.50,y,z,1],[x+dx*.72,y-dy*.52,z+dz*.5,2.0],[x+dx,y-dy,z+dz,.13]],grey,3,6)
    }
  }
  for(const [x,y,r] of [[15,518,58],[56,524,72],[118,528,52],[167,531,36],[211,536,41],[242,540,22]]) {
    b.lens(x,y,lakeDepth(y)+33,r,r*.50,r*.63,ink,3,20)
  }
  for(let i=0;i<20;i++){
    const x=54+rng()*28,y=513+rng()*6,dx=(rng()-.48)*158,dy=23+rng()**2*127,d=lakeDepth(y)+28
    b.tube([[x,y,d,2],[x+dx*.30,y-dy*.44,d+8,4.3],[x+dx*.72,y-dy*.82,d+6,3.1],[x+dx,y-dy,d,.08]],i%6===0?grey:ink,3,7,3)
    b.tube([[x,y,d+4,.16],[x+dx*.3+2.8,y-dy*.44,d+14,.82],[x+dx*.72+1.7,y-dy*.82,d+11,.77],[x+dx,y-dy,d+3,.12]],paper,3,5,3)
  }
  for(const [x,y,r] of [[55,523,65],[108,524,45],[151,533,39],[191,534,24]]) {
    const z=lakeDepth(y)+75
    const line=[]
    for(let i=0;i<20;i++){
      const a=Math.PI*(.13+i*.038)
      line.push([x+Math.cos(a)*r,y-Math.sin(a)*r*.54,z+Math.sin(a)*8,.9,1])
    }
    b.tube(line,paper,3,6)
  }
  for(let i=0;i<92;i++){
    const x=17+rng()*245,y=513+rng()*17,z=lakeDepth(y)+82
    if((x<45 || x>157) && y>519-Math.sin(x*.035)*5)b.lens(x,y,z,.5+rng()*.8,.6+rng()*.8,1,paper,3,6)
  }
}
export function landscape(T,branches,sedges,roof,material) {
  const b=new Carving(),rng=random(19842)
  range(b,rng,distant,353,26,[100,97,91],false)
  range(b,rng,near,352,82,[28,25,23],true)
  vegetation(b,branches,sedges,roof,rng)
  b.lens(695.3,115.8,-128,59.0,58.7,13,[228,40,22],6,80)
  return new T.Mesh(b.geometry(T),material)
}
