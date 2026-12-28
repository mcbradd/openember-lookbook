"""Ashfall. The face points along +Z, the ear bearings share the X axis."""
from fabricate import *
from formed import pressing, basis_mount, ferrule
enamel,glass,rubber,steel,oxide,fabric,graphite,vents,brass,canvas,conduit,alloy,indicator,webbing,titanium,pauldron=range(16)
attach(1)
# Opening traced by four independent quarter-sections. The bottom
# chord is shallower than the brow. The side rail sweeps in toward the chin.
def section(a):
    k=sin(a)
    x=.874*cos(a)*(1.+.45*k**2)*(1.-.17*np.maximum(-k,0.)**2)
    y=.052+.705*k+.061*np.maximum(-k,0.)**3+.032*k**3
    z=.491+.256*k**2+.378*np.maximum(-k,0.)**3
    # Deep brow ledge over a steeper visor. Flatten the span above eye
    # level and continue the lip round to the two hinge blocks.
    z+=.137*np.maximum(k,0.)**2
    x*=1.+.089*np.maximum(k,0.)**2
    return np.stack([x,y,z],axis=-1)

def crystal(a,u):
    x,y,z=section(a).T
    # Ellipsoidal bow tapering toward a nearly flat lower seal.
    f=sin(u*1.27)/sin(1.27)
    h=(1.-cos(u*1.27))/(1.-cos(1.27))
    return np.stack([f*x,.06+f*(y-.06),1.239+(z-1.239)*h],axis=-1)

def crown(a,t,r):
    x,y,z=section(a).T
    # Section at the horizontal centre is wider than the jaw, with a
    # flatter crown and a swept occiput. Continue into the nape in one loft.
    q=sin(t*math.pi)
    k=sin(a)
    x=x*(1.-t)+q*cos(a)*.372
    y=y*(1.-t)+q*k*(.583+.039*k)-.027*t
    z=z*(1.-t)-1.07*t+.026*q
    if t>.69:
        f=(t-.69)/.31
        x*=1.+.54*f
        y*=1.+.51*f
        z+=.188*f*(1.-f)
    return np.stack([r*x,r*y,z+(r-1.)*.29],axis=-1)

angles=lin(0,tau,144,endpoint=False)
grid([crystal(angles,u) for u in lin(.0001,1,49)],glass,True)
grid([crown(angles,t,.997) for t in lin(0,1,57)],graphite,True)
# Cast metal brow with separate stepped hard seal, visor track, shell lip.
rings=[(-.011,1.),(-.009,1.018),(.006,1.039),(.014,1.042),(.016,1.058),(.022,1.07),(.036,1.07),(.044,1.047),(.052,1.049),(.06,1.071),(.101,1.062),(.11,1.04),(.11,1.)]
for i,m in enumerate([rubber,rubber,steel,rubber,steel,enamel,steel,rubber,steel,enamel,steel,graphite]):
    grid([crown(angles,k,r) for k,r in rings[i:i+2]],m,True)
for a in lin(.15,tau+.15,21,endpoint=False):
    if sin(a)<-.29:continue
    p=crown(a,.078,1.071)
    fastener(p,p,.024)
for i,(lo,hi,m) in enumerate([(-.42,.42,enamel),(.42,.812,enamel),(.812,1.077,oxide),(1.077,2.065,enamel),
                              (2.065,2.33,oxide),(2.33,2.72,enamel),(2.72,3.56,enamel),(3.56,5.86,graphite)]):
    aa=lin(lo+.004,hi-.004,int((hi-lo)*28)+3)
    for a0,a1 in [(.111,.418),(.423,.77)]:
        grid([crown(aa,a0,.999),crown(aa,a0+.002,1.023)]+
             [crown(aa,x,1.036) for x in lin(a0+.006,a1-.006,17)]+
             [crown(aa,a1-.002,1.024),crown(aa,a1,.999)],m)
    if i in [1,3,5]:
        for a in [aa[2],aa[-3]]:
            xyz=crown(a,.381,1.036)
            fastener(xyz,xyz,.019)

for side in [-1,1]:
    attach(1)
    axis=vec([side,0,0])
    ear=vec([0.,-.041,-.147])
    ear_start=len(chunks)
    lathe(ear,axis,[(.709,.489),(.92,.489),(.95,.473),(.95,.438),(.97,.436),(.973,.474),
          (1.012,.472),(1.034,.451),(1.057,.415),(1.062,.389),(1.072,.381),(1.093,.378),
          (1.101,.369),(1.106,.338),(1.097,.333),(1.097,.312),(1.045,.305),(1.045,.02)],
          [rubber,steel,steel,rubber,rubber,enamel,enamel,enamel,steel,graphite,enamel,steel,oxide,steel,steel,rubber,graphite],88)
    lathe(ear,axis,[(1.028,.234),(1.1,.234),(1.122,.219),(1.126,.203),(1.142,.201),(1.15,.193),(1.15,.168),(1.138,.164),(1.147,.151),(1.147,0.)],
          [rubber,titanium,alloy,graphite,steel,alloy,rubber,brass,titanium],72)
    for a in lin(0,tau,16,endpoint=False):
        center=ear+vec([side*1.069,.273*sin(a),.273*cos(a)])
        box(center,[.054,.072,.061],.006,graphite,axis,-side*a)
        if round(a*8/math.pi)%2==0:fastener(center+axis*.032,axis,.012)
    for a in lin(0,tau,6,endpoint=False):
        fastener(ear+axis*1.151+vec([0,.183*sin(a),.183*cos(a)]),axis,.011)
    for p,n,f,m in chunks[ear_start:]:
        p[:,0]=side*(.931+(side*p[:,0]-.926)*.701)
        p[:,1:]=ear[1:]+.921*(p[:,1:]-ear[1:])
    # Jaw plates wrap forward in a shallow arc. Model the raised lip, cut-in
    # grille frame and vent insert separately so they hold up at grazing angles.
    def cheek(points,x,b,m):
        def bend(p):
            p[:,0]-=side*(.483*np.maximum(0.,p[:,2]-.16)**2+1.68*np.maximum(0.,p[:,2]-.827))
            return p
        panel([(side*z,-y) for z,y in points],axis,[side*x,0,0],b,min(.012,b*.36),m,bend)
    cheek([(-.19,-.47),(.21,-.57),(.742,-.709),(.835,-.683),(.835,-.511),(.563,-.336),(.49,.16),(.164,.264)],.609,.237,graphite)
    cheek([(-.06,-.477),(.178,-.502),(.574,-.627),(.571,-.329),(.43,-.256),(.416,.148),(.17,.217)],.79,.169,enamel)
    cheek([(.549,-.644),(.76,-.72),(.892,-.712),(.899,-.503),(.722,-.396),(.599,-.317)],.701,.222,enamel)
    cheek([(.466,-.29),(.516,-.24),(.484,.153),(.323,.198),(.324,-.196)],.812,.096,steel)
    cheek([(.613,-.544),(.656,-.612),(.815,-.646),(.841,-.606),(.824,-.513),(.647,-.476)],.911,.039,steel)
    cheek([(.646,-.536),(.673,-.593),(.807,-.623),(.819,-.606),(.808,-.536),(.669,-.501)],.946,.012,vents)
    for z,y in [(.373,-.344),(.633,-.392),(.306,.087)]:
        fastener([side*((.97 if z<.6 else .927)-.483*(z-.16)**2),y,z],axis,.026)
    # Wraparound lip locks the lower left and right edges into the jaw.
    cheek([(.41,-.323),(.491,-.34),(.559,-.278),(.535,.133),(.479,.171),(.409,.123)],.729,.139,graphite)
    for z in [.375,.434]:
        cheek([(z,-.177),(z+.02,-.169),(z+.02,.061),(z,.073)],.897,.029,steel)
    # Pivot bridge, rear communications pack and guarded service connectors.
    cheek([(-.667,.215),(-.54,.489),(-.31,.592),(.071,.607),(.293,.409),(.21,.344),(-.302,.442)],.701,.181,graphite)
    cheek([(-.611,.33),(-.496,.511),(-.267,.621),(-.032,.627),(.163,.56),(.264,.474),(.268,.423),(.093,.504),(-.114,.533),(-.322,.497),(-.478,.354)],.699,.216,enamel)
    for z,y in [(-.483,.437),(.173,.459)]:
        fastener([side*.916,y,z],axis,.047)
    box([side*.693,.004,-.757],[.361,.442,.287],.049,graphite,axis)
    box([side*.832,.004,-.753],[.32,.349,.081],.028,steel,axis)
    for i in range(5):
        box([side*.878,.099-i*.049,-.769],[.195,.022,.026],.008,rubber,axis)
    # Return below the bearing. The two steps capture the lower end
    # of the hard seal and run into the flexible collar.
    def yoke(u,v,h):
        x=.957-.21*(u-.02)**2-.33*(v+.35)**2
        return np.stack([side*(x+h),v,u],axis=-1)
    pressing([(-.437,-.315),(-.243,-.421),(.217,-.418),(.447,-.349),
              (.436,-.545),(.207,-.623),(-.276,-.568)],yoke,.094,graphite,.017,.062,.075)
    pressing([(-.366,-.369),(-.126,-.456),(.272,-.461),(.412,-.389),
              (.403,-.529),(.193,-.607),(-.239,-.556)],
             lambda u,v,h:yoke(u,v,h+.071),.049,enamel,.012,.041,.074)
    for z in [-.21,.288]:
        fastener(yoke(vec([z]),vec([-.509]),.121)[0],axis,.024)
    # Corrugated air supply. The corrugations follow the transported section
    # frame so the pipe stays round through both bends.
    attach(2)
    path=spline([[side*.831,-.137,-.693],[side*1.033,-.251,-.666],[side*1.102,-.464,-.285],
                 [side*1.051,-.629,.173],[side*.853,-.82,.546],[side*.637,-1.234,.806]],331)
    t=lin(0,1,len(path))
    tube(path,.072+.006*np.cos(t*tau*60),conduit,20)
    for i in [17,96,236,307]:
        ferrule(path,i,.079,oxide if i in (17,307) else titanium)
    # Feed runs in a smaller braid below the pressure line.
    tube(path[22:311]+[side*-.054,-.065,-.038],.024,webbing,9)
    attach(0)
    end=path[-1]
    lathe(end,[0,1,0],[(-.166,.157),(-.019,.174),(.011,.168),(.038,.144),(.041,.101)],
          [graphite,steel,enamel,rubber],32)
# Closed mandible. Each row is the centre section swept into cheek
# armour. All stations have the same section loop, including the gasket.
attach(1)
a=lin(-1.583,1.583,89)
def jaw(t,r):
    c=cos(a)
    y=-.544+.245*(1.-c)-t*(.215+.086*c)
    # Raise the cheek guard beside the visor, then step down at the
    # forward catch. Leave the bottom edge seated on the pressure seal.
    y+=.137*np.clip((abs(a)-.588)*15.,0,1)*np.clip((1.51-abs(a))*3.1,0,1)*(1.-t)
    x=.926*sin(a)*(1.-.138*c**4)*r
    z=(1.212+.087*(1.-c))*c*r
    return np.stack([x,y,z],axis=1)
profile=[(-.084,.51),(-.079,.993),(-.047,1.011),(.018,1.017),(.06,1.032),(.13,1.032),
         (.139,1.007),(.181,1.006),(.211,1.029),(.719,1.026),(.798,1.016),(.851,.996),
         (.862,.96),(.963,.951),(1.,.92),(1.,.54),(-.084,.51)]
for i,m in enumerate([rubber,steel,enamel,enamel,steel,graphite,rubber,steel,enamel,enamel,steel,graphite,rubber,steel,rubber,rubber]):
    grid([jaw(*profile[i]),jaw(*profile[i+1])],m)
for i in (31,38,50,57):
    p=jaw(.426,1.031)[i]
    fastener(p,[p[0],-.1,p[2]],.016)
# Jaw lock. The chin vent projects past the visor and is recessed in
# a cast horseshoe with a graphite seal and machined vent surrounds.
def chin(x,y,z):
    return np.stack([x,y,1.166-.51*x*x+z*1.45],axis=-1)
pressing([(-.347,-.611),(.347,-.611),(.287,-.768),(.173,-.891),(-.173,-.891),(-.287,-.768)],
         chin,.085,enamel,.018,.042,.063,.04,titanium)
for j in range(4):
    y=-.697-.036*j
    box([0,y,1.268],[.386-.049*j,.023,.018],.007,rubber)
    box([0,y-.011,1.277],[.36-.049*j,.008,.014],.003,alloy)
for s in [-1,1]:
    fastener([s*.247,-.662,1.251],[.24*s,0.,1.],.019)
    # Form the inspection hatch on the same arc as the cheek. A recessed
    # perforated insert sits between the top lip and the return flange.
    def hatch(u,v,h):
        c=cos(u)
        return np.stack([s*.926*sin(u)*(1.-.138*c**4)*(1.029+h),v,
                         (1.212+.087*(1.-c))*c*(1.029+h)],axis=-1)
    pressing([(.654,-.455),(.699,-.381),(.94,-.308),(1.046,-.298),
              (1.045,-.512),(.712,-.659),(.654,-.62)],
             hatch,.032,enamel,.009,.025,.039)
    pressing([(.721,-.478),(.752,-.439),(.957,-.376),(.982,-.394),
              (.978,-.471),(.763,-.572),(.721,-.554)],
             lambda u,v,h:hatch(u,v,h+.03),.018,steel,.004,.012,.022,.014,vents)
    for u,v in [(.69,-.581),(.998,-.345)]:
        fastener(hatch(vec([u]),vec([v]),.036)[0],[s*sin(u),0,cos(u)],.014)
    # Air intake hinge, safety catch and two locking tabs under cheek.
    for z in [.105,.268]:
        lathe([s*.904,-.411,z],[s,0,0],[(0.,.068),(.065,.07),(.078,.066),(.08,.052),(.073,.047),(.074,0.)],
              [graphite,steel,alloy,graphite,titanium],24)
        fastener([s*.979,-.411,z],[s,0,0],.028)
    box([s*.949,-.411,.181],[.154,.052,.038],.011,titanium,(s,0,0))
    box([s*.955,-.143,.304],[.055,.153,.028],.007,steel,(s,0,0))
    # Emergency disconnect behind the side bearing.
    p=vec([s*.875,.003,-.762])
    for y in [-.131,.132]:
        box(p+[s*.017,y,0],[.243,.035,.029],.007,alloy,(s,0,0))
    box(p+[s*.023,.013,0],[.099,.14,.049],.013,oxide,(s,0,0))
    # Quarter-turn dial in the ear hub with guard ring and index teeth.
    hub=vec([s*1.103,.015,-.147])
    lathe(hub,[s,0,0],[(0.,.133),(.011,.135),(.02,.122),(.02,.109),(.015,.099),(.016,0.)],
          [steel,alloy,graphite,steel,titanium],56)
    for a in lin(0,tau,28,endpoint=False):
        box(hub+[s*.01,.221*sin(a),.221*cos(a)],[.015,.006,.007],.002,brass if a<.65 else alloy,(s,0,0),-s*a)
    for j in [-1,1]:
        box(hub+[s*.017,0.,.069*j],[.019,.069,.011],.004,steel,(s,0,0))
    box(hub+[s*.026,0.,0.],[.076,.018,.008],.002,graphite,(s,0,0))


# Faceted occipital shell. Broad crown falls to a short trapezoidal
# service cover with an undercut for the two hose ferrules.
def shell(sections,mat):
    # y, half-width, front, rear, chamfer in X, chamfer in Z
    rings=[]
    for y,w,z,b,x,d in sections:
        rings.append([(sx*q,y,v) for sx,q,v in [(1,w-x,b),(1,w,b+d),(1,w,z-d),(1,w-x,z),
                       (-1,w-x,z),(-1,w,z-d),(-1,w,b+d),(-1,w-x,b)]])
    grid(rings,mat,True,True)
    for r in (rings[0],rings[-1]):cap(vec(r),mat)

# Form the rear shell over curved transverse sections. Let the underside
# lift around both hose sockets, with a stepped rebate for the radio lid.
def occiput(u,t,h):
    y,w,depth=CubicSpline([0.,.12,.26,.55,.78,1.],
        [[-.491,.699,.781],[-.266,.851,1.081],[.003,.904,1.184],
         [.532,.863,1.184],[.827,.682,1.034],[.987,.264,.391]])(t).T
    a=1.481*u
    x=(w+h)*sin(a)
    z=-.166-(depth-.166+h)*cos(a)**.72
    y=y+.209*(1.-abs(u))**2*(1.-t)**6-.086*u*u*t
    return np.stack([x,y,z],axis=-1)
u=lin(-1,1,81)
for low,high,shift,m in [(0.,.072,.0,graphite),(.072,.081,.012,steel),
                           (.081,.986,.009,enamel),(.986,1.,0.,titanium)]:
    grid([occiput(u,np.full_like(u,t),shift) for t in lin(low,high,max(3,int((high-low)*41)))],m)
for s in [-1,1]:
    def carrier(u,v,h):
        return occiput(s*u,v,h+.014)
    pressing([(.274,.206),(.581,.107),(.905,.183),(.865,.538),(.653,.744),(.298,.641)],
             carrier,.044,enamel,.012,.061,.059)
    for u1,t in [(.373,.236),(.685,.656)]:
        fastener(carrier(vec([u1]),vec([t]),.044)[0],[s*sin(u1*1.48),.42,-cos(u1*1.48)],.024)

shell([(-.078,.426,-.869,-1.209,.086,.04),(.42,.428,-.682,-1.213,.094,.051),
       (.749,.335,-.462,-.887,.071,.083)],steel)
shell([(-.046,.388,-.96,-1.238,.061,.038),(.398,.414,-.898,-1.25,.056,.04),
       (.768,.331,-.558,-.89,.051,.07)],enamel)
back=(0,0,-1)
box([0,.332,-1.256],[.682,.028,.013],.004,steel,back)
# Rear radio handset latch with sliding bar and protected status light.
pressing([(-.207,-.081),(.207,-.081),(.24,.061),(.211,.083),(-.211,.083),(-.24,.061)],
         basis_mount([0,.174,-1.235],back),.047,titanium,.009,.024,.091,.016,graphite)
box([0,.161,-1.275],[.278,.078,.027],.01,oxide,back)
for i in range(6):
    box([-.081+.032*i,.161,-1.292],[.01,.056,.01],.003,steel,back)
box([0,.262,-1.275],[.112,.014,.014],.004,indicator,back)
box([0,-.324,-.994],[1.071,.462,.231],.083,rubber,back)
for i in range(6):box([0,-.192-.046*i,-1.118],[.137,.023,.04],.007,graphite,back)
for x in [-.278,.278]:
    for y in [.06,.239]:fastener([x,y,-1.256],back,.027)
# Guard over the crown camera, sealed external lens and sunshade.
box([0,1.026,.092],[.625,.819,.112],.049,graphite,(0,1,0))
box([0,1.089,.097],[.589,.817,.107],.043,enamel,(0,1,0))
box([0,1.128,.128],[.414,.479,.115],.051,steel,(0,1,0))
box([0,1.143,.361],[.318,.066,.022],.009,rubber)
for side in [-1,1]:
    axis=[side,0,0]
    for z in [-.197,.405]:fastener([side*.25,1.145,z],[0,1,0],.017)
    # Sweep the mandible up to the temple at the corners of the visor.
    def wrap(p):
        p[:,0]-=side*(.51*(p[:,2]-.29)**2+1.04*np.maximum(0.,p[:,2]-.887))
        return p
    panel([(side*z,-y) for z,y in [(.66,-.569),(.769,-.71),(1.07,-.793),(1.095,-.546),(.881,-.445),(.733,-.434)]],
          axis,[side*.548,0,0],.27,.015,enamel,wrap)
    lathe([side*.272,-.351,-1.01],back,[(0.,.195),(.118,.195),(.16,.174),(.17,.138)], [steel,graphite,rubber],40)
    attach(2)
    path=spline([[side*.272,-.351,-1.157],[side*.347,-.399,-1.38],
                 [side*.784,-.704,-1.697],[side*1.069,-.963,-1.682],
                 [side*.963,-1.378,-1.304]],281)
    t=lin(0,1,len(path))
    tube(path,.098+.0064*cos(tau*51*t),conduit,20)
    for i in [21,221]:
        ferrule(path,i,.105,oxide if i==21 else brass)
    attach(0)
    # Inclined cast boss continues beneath the ferrule into the flat face
    # of the pack. Its inner end overlaps the pack below the shoulder bevel.
    anchor=spline([path[249],path[267],path[-1],[side*.872,-1.493,-1.212],
                   [side*.808,-1.624,-1.062]],20)
    tube(anchor,lin(.134,.241,20),titanium,30)
    tube(anchor[9:18],lin(.196,.245,9),enamel,30)
    # A stepped circular flange on each pack shoulder seats the union.
    d=unit(path[238]-path[240])
    lathe(path[249],d,[(-.178,.19),(-.069,.209),(-.026,.209),(-.007,.186),
          (.004,.182),(.011,.155),(.04,.155),(.062,.125)],
          [graphite,enamel,steel,alloy,graphite,rubber,titanium],36)
    attach(1)

# Pressure collar and armoured vertebral support
attach(0)
lathe([0,0,0],[0,1,0],[(-1.39,.974),(-1.159,.976),(-.967,.82),(-.938,.853),(-.896,.863),
      (-.872,.84),(-.815,.845),(-.79,.775),(-.611,.748),(-.51,.682)],
      [fabric,enamel,steel,enamel,steel,graphite,steel,rubber,steel],92)
shell([(-1.395,.813,-.21,-1.286,.331,.203),(-.856,.727,-.29,-1.027,.352,.192),
       (-.642,.585,-.286,-.867,.28,.206)],enamel)
# Bellows close the shallow V between the ring and the chest carrier.
a=lin(-1.13,1.13,65)
def neck_fold(t,r):
    y=-.908-t*(.204+.286*cos(a)**3)
    return np.stack([(.88+.16*t+r)*sin(a),y,(.834+.33*t+r)*cos(a)],axis=-1)
grid([neck_fold(t,.024*cos(19*t)) for t in lin(0.,1.,34)],fabric)
tube(neck_fold(.818,.048),.039,enamel,10)
# Neck interlock, filter and guide rails follow the slope of the nape.
lathe([0,0,0],[0,1,0],[(-.979,.822),(-.928,.914),(-.899,.914),(-.891,.89),
      (-.819,.863),(-.801,.829)],[graphite,alloy,rubber,graphite,steel],76)
def nape(x,y,z):
    return np.stack([x,y,-1.027+.56*(y+.856)-z],axis=-1)
pressing([(-.283,-.776),(.283,-.776),(.368,-1.137),(.211,-1.211),(-.296,-1.201)],
         nape,.083,steel,.019,.048,.096,.044,vents)
for y in lin(-1.104,-.868,5):
    box([0,y,-1.086+.56*(y+.856)],[.443,.025,.049],.008,titanium,(0,.478,-1))
for s in [-1,1]:
    box([s*.461,-1.032,-1.088],[.127,.512,.157],.029,graphite,(s*.346,.434,-1))
    for y in [-1.186,-.936]:
        box([s*.461,y,-1.14+.474*(y+1.03)],[.144,.069,.142],.018,steel,(s*.346,.434,-1))
    fastener([s*.455,-1.043,-1.183],[s*.346,.434,-1],.037)
    lathe([s*.69,-.966,-.643],[s,0,0],[(0,.125),(.096,.175),(.132,.161),
          (.139,.117),(.143,.082),(.148,.001)],[rubber,titanium,steel,brass,graphite],36)
    fastener([s*.841,-.966,-.643],[s,0,0],.057)

# Flexible underlayer with local folds at the waist.
def sleeve(knots,m,side=0,fold=.015,div=86):
    a=lin(0,tau,56,endpoint=False)
    rows=[]
    for y,x,z,w,d in CubicSpline(lin(0,1,len(knots)),knots)(lin(0,1,div)):
        r=fold*(sin(32*y+1.52*sin(a*3+y*4))+.46*sin(51*y+cos(6*a)+a*3))
        rows.append(np.stack([side*x+(w+r)*cos(a),y+.72*r,z+(d+r)*sin(a)],axis=1))
    grid(rows,m,True)
    cap(rows[0],m)
    cap(rows[-1],m)
sleeve([(-.98,0,0,.91,.72),(-1.462,0,0,1.45,.882),(-2.209,0,0,1.268,.896),
        (-3.13,0,0,1.172,.829),(-3.91,0,0,1.135,.764),(-4.712,0,0,1.175,.768),(-5.46,0,0,1.235,.754),
        (-5.94,0,0,.866,.615)],rubber)
# Curved armour split into fitted polygonal plates. The faceted bevels
# and recessed dark carrier under each plate are actual geometry.
def armour(points,s,z,d,m,curve=.21,bevel=.023):
    def mount(p):
        p[:,2]-=np.sign(z)*curve*p[:,0]**2
        return p
    panel([(-s*np.sign(z)*x,-y) for x,y in points],[0,0,np.sign(z)],[0,0,z],d,bevel,m,mount)
# The bias-cut front bib narrows under tension at the waist. Compression
# folds terminate at the sewn edges rather than continuing around the ribs.
def bib(u,v):
    a=u*(1.027-.331*v)
    y=-2.979-1.772*v+.107*u*u
    fold=.013*sin(21*v+2.7*u+.9*sin(4*u))+.009*sin(36*v-2*u*u)
    depth=.965-.094*v+fold*(1.-u*u)
    return np.stack([(1.217-.061*v)*sin(a),y,depth*cos(a)],axis=-1)
v=lin(0,1,65)
grid([bib(lin(-1,1,73),t) for t in v],canvas)
for s in (-1,1):
    for u,r,m in [(1.,.022,webbing),(.965,.012,brass),(.907,.006,fabric)]:
        tube(bib(s*u,v),r,m,8)
    # Side gusset folds angle up towards the underside of the filter.
    for j in range(4):
        a=lin(1.064,1.97,23)
        y=-3.482-.14*j-.16*sin(2.8*(a-1.06)+.43*j)
        tube(np.stack([s*1.144*sin(a),y,.806*cos(a)],axis=-1),.024,fabric,8)

# Life support pack with sloped shoulders, recessed red locking lever.
shell([(-4.11,.843,-.578,-1.056,.201,.112),(-3.732,1.003,-.543,-1.255,.183,.214),
       (-1.79,1.209,-.462,-1.498,.388,.236),(-1.378,1.146,-.411,-1.426,.39,.24),
       (-1.134,.633,-.44,-1.28,.191,.223)],enamel)
for size,d,m in [(1.,.113,steel),(.963,.175,enamel)]:
    armour([(x*size,-2.582+(y+2.582)*size) for x,y in [(-.64,-1.21),(.64,-1.21),(1.189,-1.56),
        (1.172,-2.01),(.906,-3.808),(.637,-3.97),(-.637,-3.97),(-.906,-3.808),(-1.172,-2.01),(-1.189,-1.56)]],
        1,-1.348,d,m,.157)
for k,z,d,m in [(1.,-1.514,.102,graphite),(.88,-1.596,.059,steel),(.69,-1.638,.045,oxide)]:
    armour([(x*k,-1.969+k*(y+1.969)) for x,y in [(-.464,-1.529),(.464,-1.529),(.54,-1.638),(.296,-2.452),
         (-.296,-2.452),(-.54,-1.638)]],1,z,d,m,.067)
# Recessed pack release with external rails, safety pin and pull bar.
box([0,-1.837,-1.69],[.491,.311,.064],.044,titanium,back)
box([0,-1.824,-1.738],[.419,.209,.053],.027,rubber,back)
for s in [-1,1]:
    box([s*.17,-1.832,-1.771],[.052,.173,.121],.017,steel,back)
    fastener([s*.17,-1.796,-1.834],back,.02)
    for x in [.603,.661]:
        tube(spline([[s*x,-1.477,-1.512],[s*(x+.31),-1.618,-1.417],
                     [s*(x+.452),-1.827,-1.359]],23),.022,alloy,9)
    box([s*.613,-2.128,-1.482],[.182,.391,.087],.032,steel,back,s*.379)
    box([s*.613,-2.128,-1.531],[.129,.326,.042],.017,graphite,back,s*.379)
    for i in range(3):
        box([s*(.613-.024*(i-1)),-2.128-.062*(i-1),-1.556],[.069,.034,.018],.009,
            indicator if i==0 else brass,back,s*.379)
lathe([0,-1.872,-1.784],[1,0,0],[(-.185,.061),(-.142,.061),(-.134,.047),(.134,.047),(.142,.061),(.185,.061)],
      [steel,alloy,brass,alloy,steel],22)
for i in range(6):
    box([-.105+.042*i,-1.87,-1.832],[.026,.055,.008],.003,rubber,back)

for i in range(8):box([0,-2.772-.088*i,-1.53],[1.108-.039*i,.048,.062],.014,graphite,back)

for side in [-1,1]:
    s=side
    axis=(s,0,0)
    attach(0)
    for x,y in [(.408,-1.653),(.296,-2.063),(.231,-2.337)]:
        fastener([s*x,y,-1.621],back,.024)
    lathe([s*1.084,-1.863,-1.122],axis,[(-.198,.32),(.079,.317),(.128,.294),(.142,.271),(.142,.225),
          (.112,.196),(.118,.158),(.133,.154),(.133,.102),(.103,.082),(.102,0.)],
          [enamel,steel,graphite,rubber,steel,graphite,steel,rubber,steel,rubber],48)
    # A cut-away rubber cuirass backs the individual ceramic facets.
    # Keep the outer armhole clear above the filter.
    def chest(x,y,z):
        rise=.095*np.exp(-((y+2.136)/.71)**2)
        slope=.217*np.maximum(-y-2.62,0.)+.18*np.maximum(y+1.76,0.)
        wrap=.13*x+.36*np.maximum(x-.67,0.)+.67*np.maximum(x-1.09,0.)
        return np.stack([s*x,y,1.035+rise-slope-wrap+z],axis=-1)
    shell=[(.0,-1.318),(.82,-1.096),(1.205,-1.308),(1.369,-1.804),
           (1.245,-2.231),(1.391,-2.812),(1.208,-3.074),(.85,-3.026),
           (.435,-3.403),(.0,-3.446)]
    pressing(shell,chest,.084,graphite,.017,.043,.101)
    # A continuous gorget under both straps. The lower corners enter the
    # same sockets as the diagonal ridges of the breastplate.
    if s==1:
        def collar(x,y,z):
            return chest(abs(x),y,z)*np.stack([np.sign(x),np.ones_like(x),np.ones_like(x)],axis=-1)
        pressing([(-.837,-1.121),(-.46,-1.289),(0,-1.321),(.46,-1.289),(.837,-1.121),
                  (.738,-1.449),(.351,-1.792),(-.351,-1.792),(-.738,-1.449)],
                 collar,.207,enamel,.017,.042,.073)
        pressing([(-.613,-1.289),(0,-1.371),(.613,-1.289),(.309,-1.652),(-.309,-1.652)],
                 collar,.224,pauldron,.012,.038,.087)
    # The diagonal fold is a break in the surface normal. On the medial
    # face the raised ridge meets the upper corners of the control rail.
    def wing(x,y,h):
        ridge=.985*x-.516*(y+1.69)-.759
        return chest(x,y,h+.091-.314*abs(ridge))
    pressing([(.321,-1.835),(.75,-1.38),(1.052,-1.265),(1.29,-1.414),
              (1.386,-1.788),(1.21,-2.003),(.541,-2.26),(.298,-2.203)],
             wing,.179,enamel,.016,.045,.058)
    pressing([(.961,-1.235),(1.212,-1.259),(1.415,-1.582),(1.379,-1.783),
              (1.265,-1.87),(1.127,-1.592)],chest,.212,pauldron,.016,.039,.082)
    # Recessed oxblood gasket in the crease between upper and lower plates.
    pressing([(.473,-2.182),(1.319,-1.859),(1.173,-2.093),(.703,-2.416),
              (.578,-2.41)],chest,.124,oxide,.012,.041,.076)
    def keel(x,y,h):
        return chest(x,y,h+.081-.393*abs(x-.482-.155*(y+2.82)))
    pressing([(.292,-2.168),(.578,-2.296),(.744,-2.559),(.608,-3.052),
              (.312,-3.408),(.195,-3.431)],keel,.157,enamel,.016,.034,.064)
    pressing([(.589,-2.402),(1.198,-2.056),(1.278,-2.26),(.853,-2.929),
              (.474,-3.258)],chest,.154,pauldron,.017,.035,.081)
    # Filter cassettes sit in a deep black boot. Their inner edge follows
    # the keel, the intake slots rake down toward the lateral seam.
    throat=[(.659,-2.751),(1.13,-2.285),(1.377,-2.589),(1.332,-3.008),
            (1.213,-3.114),(.698,-2.937)]
    for k,z,m,b in [(1.093,.211,graphite,.02),(1.,.251,enamel,.023),(.716,.267,titanium,.012)]:
        pressing([(1.052+k*(x-1.052),-2.754+k*(y+2.754)) for x,y in throat],
                 chest,z,m,b,.061,.076,.033 if m==titanium else 0.,vents if m==titanium else None)
    for i in range(6):
        x=.894+.051*i
        y=-2.791+i*.019
        a=.063+.014*i
        tube(chest(x+lin(-a,a,7)*.41,y+lin(-a,a,7),.265),.012,steel,8)
    for x,y in [(.49,-2.023),(1.131,-1.532)]:
        fastener(wing(vec(x),vec(y),.179),[s*.53*x,.1,1],.018)
    fastener(keel(vec(.371),vec(-3.21),.158),[s*.22,-.25,1],.019)
    # Recessed return behind the raised medial blade.
    tube(keel(lin(.555,.36,19),lin(-2.494,-3.186,19),.161),.006,steel,7)
    # Capture the shoulder strap anchor in a diagonal recessed joint.
    tube(wing(lin(.832,.447,30),lin(-1.571,-2.197,30),.187),.007,alloy,7)
    # Tensioned harness with a leather edge, keeper and raised cam buckle.
    belt=spline([[s*.794,-1.626,1.237],[s*.884,-1.397,1.07],[s*.983,-1.044,.686],
                 [s*.992,-.868,.09],[s*.969,-.936,-.663],[s*.815,-1.399,-1.286]],84)
    normal=unit(np.cross([1,0,0],np.gradient(belt,axis=0)))
    # Lay the strap on the sloped clavicle. The outer edge sits lower.
    crossfall=.59*np.clip((belt[:,2]-.56)*2.21,0.,1.)
    def tape(q):
        return belt+[q,0.,0.]-normal*(s*q*crossfall[:,None])
    grid([tape(q)+normal*.022*cos(q*10.) for q in lin(-.172,.172,15)],webbing)
    for x in [-.17,.17]:
        tube(tape(x),.016,rubber,8)
        tube(tape(x*.76)+.012*normal,.005,canvas,6)
    for i in [2,9,17,41,58,73]:
        n=unit(normal[i]+[s*crossfall[i],0,0])
        c=belt[i]+n*.033
        # Pass the webbing beneath a channel-section clamp.
        for dx in [-.187,.187]:
            box(tape(dx)[i]+n*.033,[.046,.139,.094],.011,titanium,n)
        box(c+n*.045,[.428,.084,.053],.012,alloy if i in [9,58] else graphite,n)
        if i in [9,58]:
            box(c+n*.071,[.235,.036,.016],.004,rubber,n)
            for dx in [-.14,.14]:fastener(c+n*.067+[dx,0,0],n,.012)
    # Padded hip and femur. Close the crotch under the belt with an
    # overlapping articulated pelvic guard on a stationary carrier.
    if s==-1:
        sleeve([(-4.862,0,0,1.215,.81),(-5.221,0,0,1.246,.812),
                (-5.59,0,0,1.138,.765),(-5.928,0,0,.528,.546)],canvas,fold=.012,div=33)
        def groin(x,y,h):
            return np.stack([x,y,.844-.271*(y+5.241)**2-.289*x*x+h],axis=-1)
        pressing([(-.662,-5.068),(.662,-5.068),(.433,-5.459),(.241,-5.937),
                  (-.241,-5.937),(-.433,-5.459)],groin,.102,graphite,.027,.092,.13)
        for j in range(3):
            w=.583-.133*j
            y=-5.124-.228*j
            def lap(x,v,h):
                return groin(x,v,h+.088+.037*(y-v))
            pressing([(-w,y),(w,y),(w-.097,y-.214),(0,y-.274),(-w+.097,y-.214)],
                     lap,.069,enamel,.018,.053,.11,.027,pauldron)
    hip=[s*1.143,-5.346,.072]
    lathe(hip,[s,0,0],[(-.127,.319),(.148,.323),(.197,.278),(.204,.189),(.229,.179),
          (.233,.107),(.211,.093),(.207,.0)],[webbing,rubber,steel,graphite,alloy,brass,vents],44)
    attach(6 if s>0 else 9)
    sleeve([(-5.011,.581,0,.581,.673),(-5.796,.648,0,.647,.719),(-6.706,.67,0,.601,.606),
            (-8.061,.693,.05,.525,.515),(-9.985,.709,0,.439,.415)],9,s,div=48)
    # Continuous hip gusset and conformal thigh shells for portrait framing.
    def thigh(u,v,h):
        t=np.clip((-v-5.71)/1.15,0.,1.)
        return np.stack([s*(.638+.038*t+(.696-.064*t+h)*sin(u)),v,
                         (.794-.123*t+h)*cos(u)],axis=-1)
    for y in [-5.631,-6.942]:
        a=lin(-1.079,3.933,39)
        grid([thigh(a,np.full_like(a,y+dy),h) for dy,h in [(-.083,-.146),(-.08,.02),
              (.08,.02),(.083,-.146)]],webbing,False,True)
    pressing([(-.722,-5.87),(-.351,-5.564),(.717,-5.302),(1.418,-5.526),
              (1.212,-6.731),(.036,-7.134),(-.666,-6.849)],thigh,.088,enamel,.019,.143,.194,.048,titanium)
    def thigh_insert(u,v,h):
        return thigh(u,v,h+.046)
    pressing([(-.536,-5.893),(.738,-5.503),(1.164,-5.657),(.968,-6.586),
              (.062,-6.959),(-.576,-6.724)],thigh_insert,.071,pauldron,.022,.099,.139)
    pressing([(-.386,-6.1),(.892,-5.827),(.881,-5.912),(-.374,-6.179)],
             thigh_insert,.079,oxide,.009,.032,.18)
    for j in range(3):
        u=lin(-.347,.319+j*.137,14)
        tube(thigh(u,-6.651+.103*j+u*.15,.122),.019,titanium,7)
    for u,v in [(-.378,-5.936),(.003,-6.787),(.974,-5.635)]:
        fastener(thigh(vec([u]),vec([v]),.12)[0],[s*sin(u),0,cos(u)],.032)
    # Folded thigh pocket and webbing retention strap.
    def flank(u,v,h):
        return thigh(u,v,h+.022)
    pressing([(1.245,-5.864),(2.106,-5.821),(2.259,-6.694),(1.262,-6.763)],
             flank,.153,canvas,.038,.119,.149,.056,webbing)
    pressing([(1.188,-5.797),(2.217,-5.78),(2.181,-6.131),(1.705,-6.196),(1.209,-6.129)],
             lambda u,v,h:flank(u,v,h+.119),.061,canvas,.021,.084,.145)
    attach(7 if s>0 else 10)
    for y in [-7.311,-7.51,-7.708]:
        lathe([s*.682,y,.05],[0,1,0],[(-.123,.449),(-.068,.589),(.058,.584),(.124,.468)],
              [rubber,graphite,rubber],36)
    def shin(u,v,h):
        return np.stack([s*(.701+(.566+h)*sin(u)),v,.05+(.576+h)*cos(u)],axis=-1)
    pressing([(-1.361,-7.886),(-.789,-7.659),(.768,-7.673),(1.392,-7.939),
              (1.031,-9.38),(-.728,-9.401)],shin,.094,steel,.027,.083,.151,.051,enamel)
    for y in [-8.087,-8.212]:
        u=lin(-.83,.83,22)
        tube(shin(u,y+.106*u*u,.056),.023,webbing,8)
    knee=[s*.692,-7.427,.05]
    lathe(knee,[s,0,0],[(.366,.244),(.606,.244),(.661,.195),(.666,.112),(.681,.104),(.682,0.)],
          [graphite,steel,enamel,rubber,steel],36)
    def kneecap(u,v,h):
        return np.stack([s*(.692+(.599+h)*sin(u)),v,
                         .061+(.633+h)*cos(u)-.47*(v+7.486)**2],axis=-1)
    pressing([(-1.282,-7.339),(-.653,-7.021),(.52,-7.045),(1.305,-7.39),
              (.977,-7.776),(0,-7.984),(-.986,-7.835)],kneecap,.158,titanium,.031,.143,.161,.083,enamel)
    for i in range(3):
        u=lin(-.56,.56,19)
        tube(kneecap(u,-7.478-.093*i+.082*u*u,.11),.019,graphite,7)
    attach(3)
    sleeve([(-1.173,1.387,0,.221,.292),(-1.678,1.559,.013,.407,.54),(-2.557,1.632,.031,.347,.452),
            (-3.436,1.746,.017,.421,.397),(-4.095,1.855,.121,.392,.412),
            (-5.293,1.916,.331,.3,.312)],rubber,s,.012)
    # Padded upper sleeve. The inboard end is lower than the outer
    # fasteners, so the flexible pleats fan out under a raised arm.
    a=lin(0,tau,64,endpoint=False)
    def bicep(a,t,h):
        y=-2.27-.762*t+.207*cos(a)+.026*sin(2*a+3*t)
        r=.437+.024*sin(t*math.pi)+h
        return np.stack([s*(1.669+.078*t+r*cos(a)),y,.047+(r+.083)*sin(a)],axis=-1)
    grid([bicep(a,t,h) for t,h in [(-.074,-.086),(-.048,.008),(-.023,.018),(0,0)]
          +[(t,.012*cos(25.133*t)-.012*np.exp(-((t-.5)/.07)**2)) for t in lin(.001,.992,46)]
          +[(1.,0),(1.019,.016),(1.051,.007),(1.088,-.097)]],canvas,True)
    for t in [.04,.964]:
        tube(bicep(lin(0,tau,60),t,.016),.011,webbing,7)

    # Two separate shells: an arched floating saddle and chamfered
    # deltoid plate. Shape the saddle's cutaway around the side joint.
    def saddle(u,v,h):
        a=.042+1.107*u
        b=v*1.304
        end=u**3
        notch=np.exp(-((v-.084)/.525)**6)
        x=1.016+(1.181+.018*np.clip(-v*2,0,1))*sin(a)-(.103+.248*u)*(1.-cos(b))
        y=-.91-(.781*(1.-cos(a))+.422*(1.-cos(b)))
        y+=.154*notch*end+.049*u*np.clip(-v*1.84,0,1)+.046*u-.079*v*end-.152*np.maximum(u-.48,0.)-.126*np.maximum(v,0.)*u
        z=(.502+.167*sin(a)+.048*np.clip(-v*2,0,1))*sin(b)-.012
        return np.stack(np.broadcast_arrays(s*(x+h*sin(a)*cos(b)),y+h*cos(a)*cos(b),z+h*sin(b)),axis=-1)

    us=lin(.0,1.,26)
    for va,vb,m in [(-1.,-.28,pauldron),(-.28,.159,oxide),(.159,1.,pauldron)]:
        vv=lin(va,vb,int((vb-va)*29)+2)
        grid([saddle(u,vv,.02) for u in us],m)
    vv=lin(-1.,1.,62)
    grid([saddle(u,vv,-.072) for u in us[::2].tolist()+[1.]],graphite)
    for u,sign in [(0.,-1),(1.,1)]:
        loops=[(0.,.02),(.011,.016),(.018,.003),(.018,-.019),(.016,-.025),(.013,-.061),(.0,-.072)]
        for j,m in enumerate([enamel,enamel,titanium,alloy,graphite,rubber]):
            grid([saddle(u+sign*d,vv,h) for d,h in loops[j:j+2]],m)
        tube(saddle(u-sign*.041,vv,.018),.007,titanium,7)
    for edge in [-1,1]:
        grid([saddle(us,edge*(1.+d),h) for d,h in [(0.,.02),(.009,.013),(.024,-.041),(0.,-.072)]],enamel)
        tube(saddle(us,.94*edge,.017),.011,steel,8)
        for u in [.203,.823]:
            fastener(saddle(u,.814*edge,.019),[s*.34,.36,edge],.027)
    # Narrow raised return, following the break in the upper plate.
    for edge in (-1,1):
        path=saddle(lin(.177,.894,32),edge*.815,.022)
        tube(path,.014,enamel,7)
    # Compound curvature on the overlapping outer shield and edge returns.
    attach(4)
    def guard(u,v,h):
        angle=u*1.43
        radius=.486+.089*cos((v+1.688)*3.18)+h
        x=1.514+radius*cos(angle)
        y=v-.099*u*u+.125*np.maximum(-v-1.64,0.)
        z=.027+(.041+radius)*sin(angle)
        return np.stack([s*x,y,z],axis=-1)
    edges=[(-.881,-1.555),(-.14,-1.351),(.864,-1.572),(1.107,-1.79),(.896,-2.172),
           (.484,-2.295),(-.293,-2.199),(-.827,-2.071),(-.981,-1.704)]
    pressing(edges,guard,.072,enamel,.02,.116,.095,.037,pauldron)
    for q in [-1,1]:
        p=guard(vec([q*.789]),vec([-1.714]),vec([.066]))[0]
        hinge=unit(vec([s*.48,0,q*.86]))
        lathe(p,hinge,[(-.081,.127),(.0,.124),(.011,.116),(.013,.101),(.01,.09),(.024,.074),(.027,0.)],
              [graphite,titanium,alloy,rubber,titanium,steel],36)
        fastener(p+hinge*.031,hinge,.052)
        tube(guard(lin(q*.613,q*.451,15),lin(-1.739,-1.931,15),.049),.009,titanium)
    for u,v in [(-.494,-1.934),(.312,-1.966),(-.615,-1.643),(.606,-1.662)]:
        fastener(guard(vec([u]),vec([v]),.041)[0],[s*cos(u*1.43),0,sin(u*1.43)],.021)
    attach(3)
    # Conformal sleeves. u measures arc angle, v is height along the arm.
    def upper(u,v,h):
        return np.stack([s*(1.692-.104*(v+2.7)+(.446+h)*cos(u)),v,
                         .046+(.538+h)*sin(u)],axis=-1)
    def lower(u,v,h):
        t=(-v-3.64)/1.59
        return np.stack([s*(1.81+.132*t+(.401-.061*t+h)*cos(u)),v,
                         .077+.256*t+(.452-.106*t+h)*sin(u)],axis=-1)
    def binding(surface,y,w):
        a=lin(0,tau,49,endpoint=False)
        grid([surface(a,a*0+y+dh,r) for dh,r in
              [(-w,-.059),(-w,.004),(.93*w,.004),(w,-.059)]],webbing,True,True)
        for off in (-.79,.79):
            tube(surface(lin(0,tau,50),np.full(50,y+w*off),.005),.006,canvas,6)
    pressing([(-1.26,-2.29),(.317,-2.029),(.997,-2.224),(1.043,-2.739),
              (.725,-3.001),(-.815,-2.969),(-1.261,-2.74)],
             upper,.103,enamel,.022,.071,.112,.041,pauldron)
    for u,y in [(-.79,-2.317),(.746,-2.333),(.642,-2.84)]:
        fastener(upper(vec([u]),vec([y]),.079)[0],[s*cos(u),0,sin(u)],.026)
    tube(upper(lin(.771,.706,15),lin(-2.385,-2.77,15),.085),.012,alloy,8)

    # Sealed elbow concertina, with concentric bearing on the outboard side.
    joint=[s*1.758,-3.415,.031]
    lathe(joint,[0,1,.044],[(-.339,.341),(-.254,.41),(.241,.41),(.328,.388)],rubber,44)
    for y in lin(-.164,.164,3):
        lathe(joint,[0,1,.044],[(y+a,r) for a,r in
              [(-.083,.402),(-.029,.443),(.032,.444),(.081,.406)]],
              [rubber,fabric,rubber],44)
    lathe(joint,[s,0,0],[(.335,.252),(.444,.264),(.482,.233),(.482,.182),
          (.479,.164),(.516,.141),(.516,.108),(.508,.105),(.508,.001)],
          [rubber,steel,enamel,rubber,graphite,alloy,brass,steel],40)
    fastener([s*2.27,-3.415,.031],[s,0,0],.069)
    # Outer elbow cup wraps the bearing, leaving the inside of the
    # joint flexible. Its return lip travels with the forearm.
    attach(5)
    def cup(u,v,h):
        return np.stack([s*(1.768+(.475+h)*cos(u)),v,.032+(.478+h)*sin(u)],axis=-1)
    pressing([(-1.624,-3.268),(-.488,-3.096),(.743,-3.225),(.983,-3.558),
              (.585,-3.796),(-1.029,-3.693)],cup,.062,titanium,.02,.071,.154,.038,graphite)
    lathe(joint,[s,0,0],[(.506,.214),(.554,.206),(.577,.184),(.577,.133),(.581,.125),
          (.601,.073),(.601,.0)],[rubber,alloy,enamel,steel,graphite,steel],36)
    fastener([s*2.362,-3.415,.031],[s,0,0],.051)
    pressing([(-.91,-3.588),(.846,-3.633),(1.676,-3.927),(1.839,-4.955),
              (1.067,-5.206),(-1.281,-5.109),(-1.712,-4.893),(-1.571,-3.864)],
             lower,.087,enamel,.022,.129,.19,.049,pauldron)
    for angle in [-.93,-.583,.343]:
        t=lin(0.,1.,20)
        tube(lower(angle+.164*t,-3.879-1.021*t,.055),.022,enamel,9)
    for y in [-3.951,-4.83]:
        for u in [-1.197,1.079]:
            fastener(lower(vec([u]),vec([y]),.056)[0],[s*cos(u),.151,sin(u)],.032)
    lathe([s*1.932,-5.212,.339],[0,1,-.133],[(-.189,.293),(-.163,.36),(-.118,.38),
          (-.072,.385),(-.062,.378),(.062,.382),(.077,.425),(.135,.425),(.164,.387)],
          [rubber,steel,alloy,rubber,oxide,steel,enamel,steel],52)
    binding(lower,-3.827,.107)
    # Load straps cross the forearm liner. The ceramic splint is on the
    # outside of the arm so the wrist can flex towards the palm.
    for y in (-4.078,-4.764):
        binding(lambda u,v,h:lower(u,v,h+.091),y,.089)
    pressing([(-.21,-3.652),(.639,-3.671),(.902,-3.985),(.804,-5.047),
              (.273,-5.134),(-.246,-5.013)],lower,.142,enamel,.016,.064,.087)
    for y in (-4.078,-4.764):
        mount=basis_mount(lower(vec([1.051]),vec([y]),.098)[0],[s*.497,.082,.867])
        pressing([(-.107,-.102),(.107,-.102),(.107,.102),(-.107,.102)],
                 mount,.047,alloy,.009,.023,.046,.024,webbing)
    attach(8)
    # Glove. Curl every digit from its own knuckle. Offset the opposed
    # thumb toward the palm and vary phalanx lengths across the hand.
    sleeve([(-5.236,1.938,.326,.288,.282),(-5.487,1.948,.413,.282,.353),
            (-5.743,1.916,.418,.212,.373),(-5.873,1.903,.398,.157,.326)],rubber,s,.009,21)
    for j in range(4):
        z=.145+.176*j
        reach=[.495,.617,.659,.602][j]
        path=spline([[s*1.927,-5.673,z],[s*1.957,-5.82,z],[s*1.922,-5.79-.46*reach,z],
                     [s*1.817,-5.79-.813*reach,z+.013],[s*1.679,-5.79-reach,z+.028]],15)
        tube(path,[.109,.116,.12,.118,.11,.104,.094,.099,.113,.102,.096,.088,.085,.063,0],fabric,11)
        box(path[3]+[s*.106,0,0],[.149,.186,.112],.034,enamel,(s,0,0))
        box(path[7]+[s*.084,-.039,0],[.133,.161,.081],.024,titanium,(s*.911,-.407,0))
    path=spline([[s*1.919,-5.493,.521],[s*1.797,-5.605,.727],
                 [s*1.663,-5.741,.813],[s*1.601,-5.985,.782],[s*1.65,-6.067,.706]],12)
    tube(path,[.17,.167,.151,.134,.127,.119,.111,.116,.108,.095,.068,0],graphite,14)
    tube(path[3:7],[.139,.149,.14,.13],canvas,14)
    for y in [-5.393,-5.486]:
        lathe([s*1.936,y,.388],[0,1,-.139],[(-.051,.302),(-.04,.337),(.034,.337),(.045,.302)],
              [rubber,webbing,canvas],32)

attach(0)
# Central service rail. The switch, covered purge port and ratcheting
# lock use distinct profiles, depths and hinge axes.
def rail(x,y,z):
    return np.stack([x,y,1.214+z-.189*(y+2.164)**2],axis=-1)
rail_start=len(chunks)
pressing([(-.353,-1.826),(.353,-1.826),(.278,-2.432),(.226,-3.45),(.163,-3.618),
          (-.163,-3.618),(-.226,-3.45),(-.278,-2.432)],rail,.164,titanium,.028,.071,.096,.049,graphite)
for j,(y,w) in enumerate([(-2.092,.243),(-2.626,.195),(-3.306,.149)]):
    z=1.396-.189*(y+2.164)**2
    normal=unit(vec([0,.378*(y+2.164),1.]))
    mount=basis_mount([0,y,z],normal)
    pressing([(-w,-.174),(w,-.174),(w,.144),(.73*w,.173),(-.73*w,.173),(-w,.144)],
             mount,.069,enamel if j==0 else steel,.015,.041,.078,.033,rubber)
    box(mount(vec([0]),vec([0]),vec([.069]))[0],[1.38*w,.092,.046],.016,
        graphite if j==0 else oxide,normal)
    for k in [-1,0,1]:
        box(mount(vec([k*.057]),vec([0]),vec([.097]))[0],[.033,.026,.011],
            .005,indicator if j==0 and k<1 else titanium,normal)
for y in [-2.367,-2.914,-3.013]:
    z=1.409-.189*(y+2.164)**2
    lathe([0,y,z],[1,0,0],[(-.207,.049),(-.171,.049),(-.159,.037),(.159,.037),(.171,.049),(.207,.049)],
          [alloy,titanium,brass,titanium,alloy],20)
    for x in [-.201,.201]:
        box([x,y,z-.029],[.054,.137,.131],.012,graphite)

for p,n,f,m in chunks[rail_start:]:
    p[:,1]+=.132+.046*np.maximum(-p[:,1]-2.,0.)
    p[:,2]+=.062*np.clip((p[:,1]+2.8)*1.21,0.,1.)+.048*np.exp(-((p[:,1]+2.092)/.338)**2)
# Padded waist belt, stitched piping and two-stage buckle.
belt_start=len(chunks)
a=lin(0,tau,72,endpoint=False)
def waist(u,v,h):
    return np.stack([(1.242+h)*sin(u),v-.091*cos(u*2),(.952+h)*cos(u)],axis=-1)
for y,h,m,offset in [(-4.817,.498,graphite,0),(-4.819,.441,canvas,.046)]:
    grid([waist(a,np.full_like(a,y+u*h),r+offset)
          for u,r in [(-.5,-.083),(-.44,0.),(.44,0.),(.5,-.083)]],m,True,True)
for y in [-4.974,-4.663]:
    tube(waist(lin(0,tau,90),np.full(90,y),.045),.012,webbing,7)
for s in [-1,1]:
    for angle in [.368,.932,1.704,2.432]:
        mount=basis_mount(waist(vec([s*angle]),vec([-4.811]),.067)[0],[s*sin(angle),0,cos(angle)])
        pressing([(-.097,-.224),(.097,-.224),(.097,.224),(-.097,.224)],
                 mount,.066,titanium,.014,.039,.13,.029,webbing)
    box([s*.248,-4.915,1.023],[.169,.399,.168],.024,alloy)
    box([s*.264,-4.915,1.104],[.071,.235,.035],.015,brass)
for w,h,z,m in [(.411,.485,1.061,steel),(.347,.412,1.121,graphite),(.293,.29,1.165,enamel)]:
    box([0,-4.921,z],[w,h,.118],.031,m)
box([0,-4.879,1.233],[.237,.079,.057],.013,oxide)
for x in [-.083,.083]:
    fastener([x,-5.006,1.226],[0,0,1],.023)
for p,n,f,m in chunks[belt_start:]:
    p[:,1]+=.262
# Reinforced pressure bladder below the hard plates, elbow gaiters,
# shoulder retainers and services on the rear panel.
for s in (-1,1):
    attach(0)
    for i in range(3):
        box([s*.787,-1.691-.087*i,-1.501],[.232,.028,.031],.008,steel,back,s*.361)
    for x,y,z in [(.71,-1.44,-1.436),(.679,-2.031,-1.477),(.654,-2.344,-1.48)]:
        fastener([s*x,y,z],back,.03)
    # Service panel bolts and the chamfered cap at the back of each temple.
    attach(1)
    for h in (.143,.359):
        fastener([s*.623,h,-.925],[s*.644,0,-.764],.032)
    box([s*.62,.344,-.925],[.428,.045,.038],.01,graphite,(s*.644,0,-.764))
    attach(3)
    sleeve([(-1.29,1.504,0,.225,.36),(-1.714,1.572,0,.432,.596),
            (-2.189,1.672,.021,.349,.456),(-2.42,1.665,.014,.329,.424)],5,s,.012,36)
    attach(5)
    sleeve([(-3.69,1.80,.027,.341,.35),(-4.373,1.861,.23,.363,.397),
            (-5.099,1.95,.286,.342,.33)],9,s,.008,35)

attach(0)
# Shorten the gap between the bottom of the rail and the waist.
# Move all belt hardware as a unit; preserve the overlap over the hips.
# Small angled vent blades either side of the collar.
for s in [-1,1]:
    for i in range(3):
        box([s*.691,-1.123-.056*i,-1.024],[.164,.024,.036],.008,graphite,(s*.462,.337,-1.))
# Move the back harness up onto the sloped yoke. Lower the collar to give
# the articulated head clearance; leave the hose anchors on the pack.
for p,n,f,m in chunks:
    if m//16==0:
        p[:,1]-=.102*np.exp(-((p[:,1]+1.06)/.51)**2)*np.clip((p[:,2]+.49)*2,0,1)
        p[:,1]+=.132*np.exp(-((p[:,1]+1.9)/1.3)**2)*np.clip((-p[:,2]-.972)*3.,0,1)
    if m//16 in (3,4,5,8):
        # The load-bearing arm hangs closer to the ribs. Keep its cuff,
        # pivot and sleeve on the same line of action.
        spread=np.where(p[:,0]>0,.153,.359)
        p[:,0]+=np.sign(p[:,0])*spread*np.clip((-p[:,1]-1.52)*.252,0,1)
    # Offset the high pack behind the ear line. The yoke and breathing
    # pipes follow the same displacement all the way to their sockets.
    if m//16 in (0,2,3,4,5,8):
        amount=np.clip((-p[:,1]-.5)*1.32,0.,1.)*np.clip((5.5+p[:,1])*.72,0.,1.)
        aft=np.clip((-.48-p[:,2])*1.5,0.,1.)
        # Tuck the breastplate under the shoulder straps. The slope
        # increases towards the clavicle but leaves the lower rail proud.
        clavicle=np.clip((p[:,2]-.29)*1.31,0.,1.)*np.exp(-((p[:,1]+1.354)/.549)**2)
        p[:,2]-=amount*(.139+.126*aft)+.302*clavicle
        p[:,1]+=aft*amount*.128
    if m//16==1 and m%16!=glass:
        # Cant the lower jaw inboard from the temple at the gasket.
        p[:,0]*=1.-.084*np.clip((-p[:,1]-.28)*3.7,0,1)*np.clip((abs(p[:,0])-.64)*3,0,1)
        taper=np.clip((-p[:,1]-.22)*5,0,1)*np.clip((p[:,2]-.36)*3.1,0,1)
        p[:,0]*=1.-.103*taper*np.clip((abs(p[:,0])-.3)*3,0,1)
        p[:,1]-=.026*np.clip((p[:,2]-.625)*2,0,1)*np.clip(-p[:,1]*2,0,1)
export('pressure',scale=.25,bake_wear=True)
