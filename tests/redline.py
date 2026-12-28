"""Strict, offline Redline comparison. Input files and paired evidence stay private.

Use tests/redline.cjs first. See REDLINE-SPEC.md. Nonzero exit means a
failed measurement or incomplete evidence. Never tune on --holdout output.
"""
import argparse
import hashlib
import json
import math
import os
import subprocess
import wave
from collections import defaultdict
from pathlib import Path

import cv2 as cv
import numpy as np

import redline_marks as marks

CATEGORIES = ('models', 'effects', 'sound', 'physics', 'camera', 'lighting')
SHAPE = (352, 800, 3)
SAMPLES = 481333
WEIGHTS = np.array([.2126, .7152, .0722], np.float32)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def summary(rows):
    valid = [r for r in rows if r['pct'] is not None]
    result = dict(expected=len(rows), detected=len(valid), missing=len(rows)-len(valid),
                  failed=sum(not r['ok'] for r in rows))
    if valid:
        a = np.array([r['pct'] for r in valid])
        result.update(median=float(np.median(a)), p95=float(np.percentile(a, 95)),
                      rms=float(np.sqrt((a*a).mean())), worst=max(valid, key=lambda r:r['pct']))
    return result


class Scores:
    def __init__(self):
        self.rows = []

    def add(self, category, frame, region, found, reference, scale, units='px'):
        require(math.isfinite(scale) and scale > 0, 'Invalid scale')
        expected = np.asarray(reference, dtype=float)
        require(np.isfinite(expected).all(), 'Invalid reference')
        error = None
        if found is not None:
            actual = np.asarray(found, dtype=float)
            require(actual.shape == expected.shape and np.isfinite(actual).all(), 'Invalid value')
            error = 100*float(np.linalg.norm(actual-expected))/float(scale)
            found = actual.tolist()
        self.rows.append(dict(category=category, frame=frame, region=region, actual=found,
                              reference=expected.tolist(), scale=float(scale), units=units,
                              pct=error, ok=error is not None and error < 5))

    def report(self):
        by_region = defaultdict(list)
        for row in self.rows:
            by_region[row['category']+'/'+row['region']].append(row)
        return dict(categories={c:summary([r for r in self.rows if r['category']==c])
                                for c in CATEGORIES},
                    regions={k:summary(v) for k,v in by_region.items()}, observations=self.rows)


def hub(ids, component):
    y,x = np.where((ids[:,:,2]==component) & (ids[:,:,1]==9))
    return (x.mean(),y.mean()) if len(x) else None


def span(mask):
    x = np.flatnonzero(mask)
    return (int(x[0]),int(x[-1])) if len(x) else (None,None)


def bounds(mask):
    y,x = np.where(mask)
    return [x.min(),y.min(),x.max(),y.max()] if len(x) else None


def geometry(s, f, ids, ref, paths):
    skin,material,part = ids.transpose(2,0,1)
    # 10–13 are the actual gasket, hardware, duct lining and cavity meshes.
    # Keep the center-lock mask for hub observations exclusive to finish 9.
    require(skin.max()==1 and material.max()<=13 and part.max()<=17
            and np.array_equal(skin,material>0) and np.array_equal(skin,part>0),
            f'Invalid component or channel order at frame {f}')
    for c,x,y,d,row in ref.wheels.get(f,[]):
        p = hub(ids,c)
        s.add('models',f,f'hub {c}',p,(x,y),d)
        paths[c].append((f,p,(x,y)))
        if row is not None:
            contact = span(np.any(part==c,axis=1))[1]
            s.add('physics',f,f'contact row {c}',contact,row,d)
    if f in ref.boxes:
        x,y,r,b = ref.boxes[f]
        X,Y,R,B = bounds(skin)
        s.add('camera',f,'center x',(X+R)/2,(x+r)/2,800)
        s.add('camera',f,'visible width',R-X,r-x,r-x)
        if b is not None:
            s.add('camera',f,'center y',(Y+B)/2,(y+b)/2,352)
            s.add('camera',f,'visible height',B-Y,b-y,b-y)
    for name,mask,table in [('body',skin,ref.edges),('canopy',material==2,ref.glass)]:
        for row,l,r in table.get(f,[]):
            left,right = span(mask[row])
            s.add('models',f,name+' left '+str(row),left,l,r-l)
            s.add('models',f,name+' right '+str(row),right,r,r-l)
    for n,(m,l,y,r,z) in enumerate(ref.lamps.get(f,[])):
        # Choose the connected LED with maximum horizontal overlap, never
        # a nearby reflection or the other side of a split guide.
        count,labels,stats,_ = cv.connectedComponentsWithStats(np.uint8(material==m))
        choice = None
        best = 0
        for i in range(1,count):
            x0,_,w,_,_ = stats[i]
            overlap = min(x0+w,r+1)-max(x0,l)
            if overlap > best:
                best,choice = overlap,i
        for side,x,yy in [('left',l,y),('right',r,z)]:
            got = None
            if choice is not None:
                ys,xs = np.where(labels==choice)
                edge = xs.min() if side=='left' else xs.max()
                got = (edge,np.median(ys[xs==edge]))
            s.add('models',f,f'LED {n} {side}',got,(x,yy),math.hypot(r-l,z-y))


def travel(s, paths):
    for c,points in paths.items():
        for (f,a,p),(g,b,q) in zip(points,points[1:]):
            d = math.dist(p,q)
            if g-f<=24 and d>=10:
                s.add('physics',g,f'travel {c}',None if a is None or b is None
                      else np.subtract(b,a),np.subtract(q,p),d)


def contact_history(s,motion,frames):
    # Reconstruct an earlier rear contact from two later motion.track buffers.
    # This exercises fixed-time history independently of the current camera.
    def rear(x,z,yaw,side):
        c,t = math.cos(yaw),math.sin(yaw)
        return np.array([x+c*side*.982-t*1.64,z-t*side*.982-c*1.64])
    checks = []
    for f in frames:
        if f+48>360:
            continue
        now = motion[str(f)]
        q = 10*now['shotTime']
        h = q-math.floor(q)
        for delay in (24,48):
            later = motion[str(f+delay)]
            track = np.asarray(later['track']).reshape(96,4)
            i = 2+math.floor(10*later['shotTime'])-math.floor(q)
            a,b,c,d = track[i+1:i-3:-1]
            # Older captures store points on the path. The revised fit uses
            # uniform cubic B-spline controls to keep acceleration continuous.
            # Evaluate the basis independently of the shader's polynomial.
            spline = later.get('trackSpline', 'catmull-rom')
            require(spline in ('catmull-rom', 'uniform-cubic'), 'Unknown contact spline')
            if spline == 'uniform-cubic':
                old = 1-h
                past = (old**3*a + (1+3*old+3*old**2-3*old**3)*b
                        + (1+3*h+3*h**2-3*h**3)*c + h**3*d)/6
            else:
                past = b+.5*h*(c-a+h*(2*a-5*b+4*c-d+h*(3*(b-c)+d-a)))
            for side in (-1,1):
                original = rear(now['car'][0],now['car'][2],now['yaw'],side)
                delta = np.linalg.norm(original-rear(*past[:3],side))
                checks.append(dict(frame=f,side=side,delay=delay,driftMetres=float(delta)))
    require(checks,'Empty contact history')
    # Keep the 1 cm engineering guard out of the distribution of film errors.
    worst = max(checks,key=lambda r:r['driftMetres'])
    s.add('physics',worst['frame'],'fixed-time history within 1 cm',
          int(worst['driftMetres']<.01),1,1,'boolean')
    return dict(count=len(checks),worst=worst,checks=checks)


def luma(a):
    return cv.transform(a.astype(np.float32),WEIGHTS[None,:])


def fixture(a,x,y):
    patch = a[max(y-7,0):y+8,x-15:x+16].astype(int)
    rows,cols = np.where((patch[:,:,0]>195)&(patch[:,:,0]-patch[:,:,1]>55))
    return (cols.mean()+x-15,rows.mean()+max(y-7,0)) if len(cols)>=3 else None


def envelope(s,f,name,source,render,smoke):
    # Source and reconstruction use the same fixed display-code segmentation.
    # A density pass alone cannot establish apparent smoke brightness.
    def support(a):
        if name=='streak':
            return (a[:,:,0]>140)&(a[:,:,0].astype(int)-a[:,:,1]>50)
        if name=='pool':
            return luma(a)>95
        return a[:,:,1]>40
    a,b = support(source),support(render)
    box = bounds(a)
    require(box is not None, f'Invalid reference support {f} {name}')
    observed = bounds(b)
    if 'smoke' in name.lower() and not smoke.any():
        observed = None
    category = 'lighting' if name=='pool' else 'effects'
    for i,edge in enumerate(('left','top','right','bottom')):
        scale = max(1,box[i%2+2]-box[i%2])
        s.add(category,f,name+' '+edge,None if observed is None else observed[i],box[i],scale)
    if name=='pool':
        s.add('lighting',f,'reflection length',None if observed is None else observed[3]-observed[1],
              box[3]-box[1],max(1,box[3]-box[1]))
    # Visible-area occupancy and contrast are independent of extent.
    s.add('effects',f,name+' coverage',b.mean(),a.mean(),1,'fraction')
    for label,func in [('brightness',np.mean),('contrast',np.std)]:
        s.add('effects',f,name+' '+label,func(luma(render)),func(luma(source)),255,'code')


def photometry(s,f,a,b,smoke,ref):
    for i,(x,y) in enumerate(ref.fixtures.get(f,[])):
        pos = fixture(a,x,y)
        require(pos is not None,f'Invalid reference neon {f} {i}')
        got = fixture(b,x,y)
        for axis,label,scale in [(0,'x',800),(1,'y',352)]:
            s.add('camera',f,f'neon {i} {label}',None if got is None else got[axis],pos[axis],scale)
        s.add('lighting',f,f'neon {i} core',got,pos,31)
    for key,(x,y,r,z) in ref.regions.get(f,{}).items():
        A,B = a[y:z,x:r],b[y:z,x:r]
        errors = list(cv.absdiff(A,B).mean((0,1)))+[cv.absdiff(luma(A),luma(B)).mean()]
        for channel,err in zip('RGBY',errors):
            s.add('lighting',f,key+' '+channel,err,0,255,'mean absolute code error')
        if key in ('halo','streak','pool','spray','smoke','lowSmoke','litSmoke'):
            envelope(s,f,key,A,B,smoke[y:z,x:r])


def pulse(a):
    return [a[195:268,355:530].mean(),a[118:165,739:785,1].mean(),
            a[245:282,665:720,1].mean(),a[145:178,15:135,0].mean()]


def events(s,signals):
    for key,i,start,end,level,sign in [
        ('beam attack',0,0,18,90,1),('rear vapor',1,12,33,40,1),
        ('front spray',2,12,33,40,1),('streak fade',3,316,336,110,-1),
        ('beam fade',0,339,360,55,-1)]:
        ref,got = [next((f for f in range(start,end+1) if f in signals
                         and sign*(signals[f][j][i]-level)>=0),None) for j in [0,1]]
        require(ref is not None,'No source event '+key)
        s.add('effects',ref,key,got,ref,end-start,'frames')
        if key=='front spray':
            s.add('physics',ref,'visible spray onset',got,ref,end-start,'frames')


def trajectory(s,motion):
    def view(m):
        return [*m['camera'],m['pan'],m['tilt'],m['lens']]
    a,b = (motion[str(f)] for f in (0,192))
    s.add('camera',192,'moving view',int(view(a)!=view(b)),1,1,'boolean')
    # Relative heading reversal, estimated to +/-2 frames in the film.
    turn = [(f,motion[str(f)]['pan']-motion[str(f)]['yaw']) for f in range(180,205)
            if str(f) in motion]
    f = min(turn,key=lambda v:v[1])[0]
    s.add('physics',192,'relative heading reversal',f,192,24,'frames')
    for i in range(4):
        s.add('physics',192,f'wheel {i} moves',int(a['wheelSpin'][i]!=b['wheelSpin'][i]),1,1,'boolean')


def sound(s,raw,pcm):
    require(len(raw)==len(pcm)==4*SAMPLES,'Wrong PCM length')
    a,b = (np.frombuffer(x,dtype='<i2').reshape(-1,2).astype(float) for x in (raw,pcm))
    require(a.any(),'Empty reference mix')
    for c,label in enumerate('LR'):
        s.add('sound',0,label+' exact PCM',int(np.array_equal(a[:,c],b[:,c])),1,1,'boolean')
        for index in range(0,SAMPLES,3200):
            x,y = a[index:index+3200,c],b[index:index+3200,c]
            f = index*24//32000
            for key,func in [('peak',lambda v:abs(v).max()),('rms',lambda v:np.sqrt((v*v).mean()))]:
                s.add('sound',f,label+' '+key,func(y),func(x),max(1,func(x)),'PCM')
            s.add('sound',f,label+' transient',abs(y).argmax(),abs(x).argmax(),len(x),'samples')


def playback(s,report):
    frames = report['sound']['full']['frames']
    for lo,hi in [(0,12),(12,60),(60,120),(120,168),(168,216),(216,264),(264,312),(312,348),(348,361)]:
        values = [(abs(v['time']-v['estimated']),v['time']) for v in frames
                  if v.get('output') and v['output']['contextTime']>0 and v['estimated']>=0
                  and lo<=v['time']*24<hi and v['time']<15]
        if not values:
            s.add('sound',lo,'estimated A/V',None,0,hi-lo,'frames')
            continue
        d,t = max(values)
        s.add('sound',round(t*24),'estimated A/V',d*24,0,hi-lo,'frames')
        s.add('sound',round(t*24),'sub-frame sync',int(d*24<1),1,1,'boolean')

def private_marks(path):
    from types import SimpleNamespace
    return SimpleNamespace(**{k:{int(f):v for f,v in table.items()}
                              for k,table in json.loads(path.read_text()).items()})


MANUAL = {
    'models':'Inspect hood and engine openings, panel returns, seams, fasteners and wing ends in shaded, clay and orbit views',
    'effects':'Smoke depth order, spray birth and fade, glare and wet streak breakup',
    'physics':'Check vehicle heading, countersteer, inside and outside wheel travel, suspension, arc radii, contact, stationary marks and spray by direct seek and continuous playback',
    'camera':'Horizon, vanishing directions, parallax, framing and orbit during replay',
    'lighting':'Inspect lacquer, flake scale, clearcoat, dark and bright reflections during orbit, highlight clipping, hue and texture stability at speed',
    'sound':'Listen for attack, squeal, passing rush, impact and final decay in sync',
}


def validate_review(folder,manifest,frames,s):
    # A signed local review can add evidence, never replace a failed sample.
    # Copy review-template.json to review.json. Each metric uses the units and
    # denominator in the spec. Keep supporting artifacts inside this split.
    identity = dict(candidate=manifest['candidate'],build=manifest['build'],split=manifest['split'],
                    manifest=digest((folder/'manifest.json').read_bytes()))
    template = dict(**identity,reviewer='',
        measurementFields=['frame','region','actual','reference','scale','units'],checks={
        c:dict(task=description,passed=None,notes='',files=[],measurements=[])
        for c,description in MANUAL.items()})
    (folder/'review-template.json').write_text(json.dumps(template,indent=2))
    path = folder/'review.json'
    review = json.loads(path.read_text()) if path.exists() else template
    require(all(review[k]==value for k,value in identity.items()),'Review for another capture')
    missing = []
    for category,description in MANUAL.items():
        item = review['checks'].get(category,{})
        if not (review.get('reviewer','').strip() and item.get('notes','').strip()
                and item.get('files') and type(item.get('passed')) is bool
                and (category in ('sound','lighting') or item.get('measurements'))):
            missing.append(description)
            continue
        for filename in item['files']:
            p = (folder/filename).resolve()
            require(p.is_relative_to(folder.resolve()) and p.is_file() and p.stat().st_size>0,
                    'Missing review artifact')
        s.add(category,frames[0],'signed review',int(item['passed']),1,1,'boolean')
        for value in item.get('measurements',[]):
            require(value['frame'] in frames and value['region'] and value['units'],'Invalid review sample')
            s.add(category,value['frame'],value['region'],value['actual'],value['reference'],
                  value['scale'],value['units'])
    return missing


def negative_tests():
    def check(run,category,label):
        good,bad = Scores(),Scores()
        run(good,False)
        run(bad,True)
        require(good.rows and all(r['ok'] for r in good.rows),'Control failed '+label)
        require(any(not r['ok'] and r['category']==category for r in bad.rows),'Mutant passed '+label)
        print('Rejected',label)
    def geometry_test(s,offset):
        ids = np.zeros(SHAPE,np.uint8)
        ids[212,628+offset] = (1,9,14)
        from types import SimpleNamespace
        ref = SimpleNamespace(wheels={0:[(14,628,212,100,None)]},boxes={},edges={},glass={},lamps={})
        geometry(s,0,ids,ref,defaultdict(list))
    check(lambda s,m:geometry_test(s,6*m),'models','6% hub shift')
    check(lambda s,m:geometry_test(s,5*m),'models','5.000% boundary')
    def motion(s,shift=0,freeze=False):
        trajectory(s,{str(i):dict(camera=[0 if freeze else i,0,0],pan=0,tilt=0,lens=1,
                                     yaw=-(i-192-shift)**2,wheelSpin=[i]*4)
                      for i in [0,*range(180,205)]})
    check(lambda s,m:motion(s,shift=2*m),'physics','late reversal')
    check(lambda s,m:motion(s,freeze=m),'camera','identical cameras')
    check(lambda s,m:travel(s,{14:[(0,(0,0),(0,0)),(12,(20*(1-m),0),(20,0))]}),
          'physics','frozen wheel')
    bank = np.full((45,90,3),100,np.uint8)
    check(lambda s,m:envelope(s,168,'smoke',bank,bank*(1-m),bank[:,:,0]*(1-m)),
          'effects','erased bank')
    def neon(s,m):
        from types import SimpleNamespace
        a = np.zeros(SHAPE,np.uint8)
        a[79:82,448:466] = (254,45,23)
        photometry(s,0,a,np.roll(a,4*m,axis=1),None,SimpleNamespace(fixtures={0:[(457,80)]},regions={}))
    check(neon,'lighting','displaced light bar')
    raw = np.arange(SAMPLES*2,dtype='<i2').tobytes()
    check(lambda s,m:sound(s,raw,bytes(len(raw)) if m else raw),'sound','silent mix')


def evaluate(root,source,blind,rescore):
    split = 'holdout' if blind else 'calibration'
    folder = root/split
    report_path = folder/'report.json'
    require(rescore or not report_path.exists(),'Existing report. Use a fresh capture or --rescore for review.')
    manifest = json.loads((folder/'manifest.json').read_text())
    frames = [f for f in range(361) if (f%12==7)==blind]
    require(manifest['frames']==frames and manifest['split']==split and
            manifest['dimensions']==[800,352], 'Incorrect capture or frame split')
    require(manifest['candidate'] and manifest['device']['renderer'] and manifest['browser'],
            'Missing capture identity')
    assets = sorted(manifest['assets'].items())
    require(manifest['build']==digest(json.dumps(assets,separators=(',',':')).encode()),'Invalid build')
    require(manifest['completed']>=manifest['started'],'Invalid capture timestamps')
    source_hash = digest(source.read_bytes())
    label_path = Path(os.environ.get('REDLINE_HOLDOUT','.git/qa/red-eval/holdout.json'))
    label_hash = digest(label_path.read_bytes()) if label_path.exists() else None
    evaluator_hash = digest(Path(__file__).read_bytes()+Path(marks.__file__).read_bytes()+
                            Path(__file__).with_suffix('.cjs').read_bytes())
    if blind:
        lock = json.loads((root/'calibration'/'report.json').read_text())
        require((lock['build'],lock['site'],lock['source'],lock['evaluator'],lock['blindLabels'])==
                (manifest['build'],manifest['site'],source_hash,evaluator_hash,label_hash),
                'Locked candidate, observations or evaluator changed')
    ref = private_marks(label_path) if blind else marks
    require(set(ref.regions)<=set(frames) and len(ref.regions)>=30,'Missing reference observations')
    def read(name):
        data = (folder/name).read_bytes()
        require(manifest['files'][name]==digest(data),'Stale or corrupt '+name)
        return data
    def png(name,scale=1):
        im = cv.imdecode(np.frombuffer(read(name),np.uint8),cv.IMREAD_UNCHANGED)
        require(im is not None and im.shape[:2]==(352*scale,800*scale) and im.dtype==np.uint8
                and (im.shape[2]==3 or (im.shape[2]==4 and im[:,:,3].min()==255)), 'Invalid '+name)
        return cv.cvtColor(im,cv.COLOR_BGR2RGB)
    s = Scores()
    ff = ['ffmpeg','-v','error','-i',str(source)]
    raw = subprocess.check_output(ff+['-map','0:a:0','-af',f'atrim=end_sample={SAMPLES}',
                                      '-ar','32000','-ac','2','-f','s16le','-'])
    read('mix.wav')
    with wave.open(str(folder/'mix.wav'),'rb') as wav:
        require(wav.getparams()[:4]==(2,2,32000,SAMPLES),'Unexpected audio format')
        sound(s,raw,wav.readframes(SAMPLES))
    missing = validate_review(folder,manifest,frames,s)
    limits = ['Single views cannot establish unseen geometry, friction or absolute photon flux.',
              'Clock estimates cannot establish physical speaker-to-screen latency.']
    record = root/'redline-playback.json'
    if record.exists():
        info = json.loads(record.read_text())
        require(info['site']==manifest['site'] and info['browser']==manifest['browser'],'Playback site mismatch')
        served = info['sound'].get('assets',{})
        needed = [(k,v) for k,v in assets if k.split('?')[0].endswith(('.js','.wav'))]
        if not all(served.get(k)==v for k,v in needed):
            missing.append('Playback assets missing or from a different build')
        else:
            playback(s,info)
    else:
        missing.append('Browser A/V evidence unavailable')
    pairs = folder/'pairs'
    pairs.mkdir(exist_ok=True)
    paths,signals,global_mae = defaultdict(list),{},{}
    with subprocess.Popen(ff+['-map','0:v:0','-vf','scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24',
                              '-f','rawvideo','-'],stdout=subprocess.PIPE) as decoder:
        try:
            for f in range(361):
                buf = decoder.stdout.read(math.prod(SHAPE))
                require(len(buf)==math.prod(SHAPE),'Truncated film')
                if f not in frames:
                    continue
                a = np.frombuffer(buf,np.uint8).reshape(SHAPE)
                b,clay,ids,smoke = [png(f'{f}-{p}.png') for p in (0,1,5,6)]
                require(b.max()!=b.min() and clay.max()!=clay.min() and
                        np.array_equal(smoke[:,:,0],smoke[:,:,1]) and np.array_equal(smoke[:,:,0],smoke[:,:,2]),
                        f'Invalid pass at {f}')
                require(abs(manifest['motion'][str(f)]['shotTime']-f/24)<1e-6,'Invalid time')
                geometry(s,f,ids,ref,paths)
                photometry(s,f,a,b,smoke[:,:,0],ref)
                global_mae[f] = float(cv.absdiff(a,b).mean()/2.55)
                signals[f] = (pulse(a),pulse(b))
                if f in ref.regions:
                    require(cv.imwrite(str(pairs/f'{f}.png'),np.hstack((a,b))[:,:,::-1]),'Cannot save evidence')
            require(not decoder.stdout.read(1) and decoder.wait()==0,'Extra frames or decode failure')
        finally:
            if decoder.poll() is None:
                decoder.kill()
    travel(s,paths)
    history = contact_history(s,manifest['motion'],frames)
    if blind:
        limits.append('Sub-second event timing evaluated on the dense calibration sequence only.')
    else:
        events(s,signals)
        trajectory(s,manifest['motion'])
        for name,f in [('reset',168),('reverse',96),('replay',0)]:
            s.add('camera',f,name,int(np.array_equal(png(name+'.png'),png(f'{f}-0.png'))),1,1,'boolean')
        s.add('lighting',168,'split identity',int(np.array_equal(png('split.png')[:,400:],
              png('168-0.png')[:,400:])),1,1,'boolean')
        for name in ('side','rear','above'):
            orbit = png(name+'.png')
            s.add('camera',0,name+' view',int(orbit.any() and not np.array_equal(orbit,png('0-0.png'))),1,1,'boolean')
        hi,lo = bounds(png('double.png',2)[:,:,0]),bounds(png('168-5.png')[:,:,0])
        for i in range(4):
            s.add('camera',168,'2x silhouette',hi[i]/2,lo[i],(800,352)[i%2])
    report = s.report()
    report.update(split=split,source=source_hash,evaluator=evaluator_hash,build=manifest['build'],
                  blindLabels=label_hash,limitations=limits,contactHistory=history,
                  candidate=manifest['candidate'],site=manifest['site'],frames=len(frames),
                  unverified=missing,exploratory_full_frame_rgb_pct=global_mae,
                  uncertainty='Manual marks approx 1-4 px, blurred hubs up to 8 px. Timing +/-1 frame, reversal +/-2. No allowance subtracted.')
    report_path.write_text(json.dumps(report,indent=2,allow_nan=False))
    print(split,len(frames),'frames. Exploratory full RGB median/p95/max',
          np.percentile(list(global_mae.values()),[50,95,100]).round(3))
    for category,entry in report['categories'].items():
        require(entry['expected']>0,'Empty '+category)
        worst = entry.get('worst',{})
        print(category,entry['failed'],'failed of',entry['expected'],'including',entry['missing'],'missing',
              'median/p95/max',*[round(n,3) if n is not None else '-' for n in
              (entry.get('median'),entry.get('p95'),worst.get('pct'))],worst.get('frame'),worst.get('region'))
    print('Unverified:',*missing,sep='\n')
    return 1 if missing or any(not r['ok'] for r in s.rows) else 0


if __name__=='__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--capture',type=Path)
    args.add_argument('--reference',type=Path)
    args.add_argument('--holdout',action='store_true')
    args.add_argument('--rescore',action='store_true',help='Recompute an existing report after signed review')
    args.add_argument('--self-test',action='store_true')
    opts = args.parse_args()
    if opts.self_test:
        negative_tests()
    else:
        require(opts.reference and opts.capture,'Specify --capture and --reference')
        raise SystemExit(evaluate(opts.capture,opts.reference,opts.holdout,opts.rescore))
