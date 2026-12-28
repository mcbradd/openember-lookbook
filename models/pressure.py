"""Ashfall. The face points along +Z, the ear bearings share the X axis."""
from fabricate import *
enamel,glass,rubber,steel,oxide,fabric,graphite,vents,brass=range(9)
attach(1)
# Opening traced by four independent quarter-sections. The bottom
# chord is shallower than the brow. The side rail sweeps in toward the chin.
def section(a):
    k=sin(a)
    x=.868*cos(a)*(1.+.32*k**2)*(1.-.17*np.maximum(-k,0.)**2)
    y=.061+.739*k+.059*np.maximum(-k,0.)**3
    z=.419+.29*k**2+.334*np.maximum(-k,0.)**3
    return np.stack([x,y,z],axis=-1)

def crystal(a,u):
    x,y,z=section(a).T
    # Ellipsoidal bow tapering toward a nearly flat lower seal.
    f=sin(u*1.27)/sin(1.27)
    h=(1.-cos(u*1.27))/(1.-cos(1.27))
    return np.stack([f*x,.06+f*(y-.06),1.285+(z-1.285)*h],axis=-1)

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
    ear=vec([0.,.015,-.147])
    ear_start=len(chunks)
    lathe(ear,axis,[(.709,.489),(.92,.489),(.95,.473),(.95,.438),(.97,.436),(.973,.474),
          (1.012,.472),(1.034,.451),(1.057,.415),(1.062,.389),(1.072,.381),(1.093,.378),
          (1.101,.369),(1.106,.338),(1.097,.333),(1.097,.312),(1.045,.305),(1.045,.02)],
          [rubber,steel,steel,rubber,rubber,enamel,enamel,enamel,steel,graphite,enamel,steel,oxide,steel,steel,rubber,graphite],88)
    lathe(ear,axis,[(1.028,.234),(1.1,.234),(1.122,.219),(1.126,.203),(1.142,.201),(1.15,.193),(1.15,.168),(1.138,.164),(1.147,.151),(1.147,0.)],
          [rubber,steel,steel,graphite,steel,steel,rubber,brass,enamel],72)
    for a in lin(0,tau,16,endpoint=False):
        center=ear+vec([side*1.069,.273*sin(a),.273*cos(a)])
        box(center,[.054,.072,.061],.006,graphite,axis,-side*a)
        if round(a*8/math.pi)%2==0:fastener(center+axis*.032,axis,.012)
    for a in lin(0,tau,6,endpoint=False):
        fastener(ear+axis*1.151+vec([0,.183*sin(a),.183*cos(a)]),axis,.011)
    for p,n,f,m in chunks[ear_start:]:
        p[:,0]=side*(.937+(side*p[:,0]-.926)*.75)
        p[:,1:]=ear[1:]+.932*(p[:,1:]-ear[1:])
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
    # Corrugated air supply. The corrugations follow the transported section
    # frame so the pipe stays round through both bends.
    attach(2)
    path=spline([[side*.831,-.137,-.693],[side*1.033,-.251,-.666],[side*1.102,-.464,-.285],
                 [side*1.051,-.629,.173],[side*.853,-.82,.546],[side*.637,-1.234,.806]],331)
    t=lin(0,1,len(path))
    tube(path,.091+.009*np.cos(t*tau*66),rubber,18)
    for i in [10,72,205,307]:
        d=unit(path[i+1]-path[i-1])
        lathe(path[i],d,[(-.053,.093),(-.046,.112),(-.031,.114),(-.029,.107),(.031,.107),(.033,.114),(.046,.114),(.054,.093)],
              [steel,steel,rubber,enamel,steel,steel,steel],26)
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
    y=-.554+.123*(1.-c)-t*(.233+.097*c)
    x=.926*sin(a)*r
    z=(1.188+.092*(1.-c))*c*r
    return np.stack([x,y,z],axis=1)
profile=[(-.084,.51),(-.079,.993),(-.047,1.011),(.018,1.017),(.06,1.032),(.13,1.032),
         (.139,1.007),(.181,1.006),(.211,1.029),(.719,1.026),(.798,1.016),(.851,.996),
         (.862,.96),(.963,.951),(1.,.92),(1.,.54),(-.084,.51)]
for i,m in enumerate([rubber,steel,enamel,enamel,steel,graphite,rubber,steel,enamel,enamel,steel,graphite,rubber,steel,rubber,rubber]):
    grid([jaw(*profile[i]),jaw(*profile[i+1])],m)
for i in (31,38,50,57):
    p=jaw(.426,1.031)[i]
    fastener(p,[p[0],-.1,p[2]],.016)
box([0,-.782,1.207],[.213,.152,.026],.021,steel)
box([0,-.782,1.232],[.17,.112,.014],.011,graphite)
for j in range(4):
    box([0,-.812+.019*j,1.243],[.123,.011,.014],.004,rubber)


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

shell([(-.58,.69,-.26,-.851,.25,.18),(-.227,.842,-.221,-1.063,.325,.22),
       (.398,.789,-.23,-1.056,.374,.29),(.679,.616,-.145,-.873,.26,.213),
       (.89,.371,.014,-.542,.117,.15)],enamel)
shell([(-.078,.426,-.869,-1.098,.086,.04),(.42,.428,-.682,-1.113,.094,.051),
       (.749,.335,-.462,-.887,.071,.083)],steel)
shell([(-.046,.388,-.96,-1.126,.061,.038),(.398,.414,-.898,-1.14,.056,.04),
       (.768,.331,-.558,-.89,.051,.07)],enamel)
back=(0,0,-1)
box([0,.332,-1.146],[.682,.028,.013],.004,steel,back)
box([0,.233,-1.145],[.28,.082,.018],.005,oxide,back)
box([0,-.324,-.994],[1.071,.462,.231],.083,rubber,back)
for i in range(6):box([0,-.192-.046*i,-1.118],[.137,.023,.04],.007,graphite,back)
for x in [-.278,.278]:
    for y in [.06,.239]:fastener([x,y,-1.146],back,.027)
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
    path=spline([[side*.272,-.351,-1.157],[side*.347,-.399,-1.435],
                 [side*.826,-.689,-1.776],[side*1.081,-.957,-1.789],
                 [side*.963,-1.378,-1.304]],281)
    t=lin(0,1,len(path))
    tube(path,.117+.0075*cos(tau*56*t),rubber,18)
    attach(0)
    for i in [252,274]:
        lathe(path[i],unit(path[i+1]-path[i-1]),[(-.051,.124),(-.043,.15),(.031,.152),(.05,.144),(.053,.108)],
              [graphite,steel,graphite,rubber],32)
    attach(1)

# Pressure collar and armoured vertebral support
attach(0)
lathe([0,0,0],[0,1,0],[(-1.39,.974),(-1.159,.976),(-.967,.82),(-.938,.853),(-.896,.863),
      (-.872,.84),(-.815,.845),(-.79,.775),(-.611,.748),(-.51,.682)],
      [fabric,enamel,steel,enamel,steel,graphite,steel,rubber,steel],92)
shell([(-1.395,.813,-.21,-1.286,.331,.203),(-.856,.727,-.29,-1.027,.352,.192),
       (-.642,.585,-.286,-.867,.28,.206)],enamel)
box([0,-1.147,-1.186],[.52,.332,.113],.045,steel,(0.,.45,-1.))
box([0,-1.145,-1.24],[.46,.26,.129],.042,enamel,(0.,.45,-1.))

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
sleeve([(-.98,0,0,.91,.72),(-1.462,0,0,1.45,.882),(-2.209,0,0,1.428,.936),
        (-3.642,0,0,1.189,.827),(-4.712,0,0,1.169,.768),(-5.46,0,0,1.235,.754),
        (-5.94,0,0,.866,.615)],rubber)
# Curved armour split into fitted polygonal plates. The faceted bevels
# and recessed dark carrier under each plate are actual geometry.
def armour(points,s,z,d,m,curve=.21,bevel=.023):
    def mount(p):
        p[:,2]-=np.sign(z)*curve*p[:,0]**2
        return p
    panel([(-s*np.sign(z)*x,-y) for x,y in points],[0,0,np.sign(z)],[0,0,z],d,bevel,m,mount)
armour([(-.95,-3.232),(.95,-3.232),(.765,-4.967),(-.765,-4.967)],1,.856,.146,9,.165)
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
box([0,-1.831,-1.697],[.428,.199,.072],.046,rubber,back)
box([0,-1.831,-1.743],[.223,.052,.035],.008,brass,back)
for i in range(8):box([0,-2.772-.088*i,-1.53],[1.108-.039*i,.048,.062],.014,graphite,back)

for side in [-1,1]:
    s=side
    axis=(s,0,0)
    attach(0)
    for x,y in [(.408,-1.653),(.296,-2.063),(.231,-2.337)]:
        fastener([s*x,y,-1.621],back,.024)
    lathe([s*1.084,-1.943,-1.122],axis,[(-.198,.32),(.079,.317),(.128,.294),(.142,.271),(.142,.225),
          (.112,.196),(.118,.158),(.133,.154),(.133,.102),(.103,.082),(.102,0.)],
          [enamel,steel,graphite,rubber,steel,graphite,steel,rubber,steel,rubber],48)
    shell_pts=[(.009,-1.131),(.901,-1.148),(1.326,-1.367),(1.42,-1.988),(1.288,-2.6),(1.333,-2.99),
               (.87,-3.278),(.48,-3.667),(.012,-3.686)]
    armour(shell_pts,s,.746,.344,graphite,.242)
    armour(shell_pts,s,.89,.264,enamel,.232)
    armour([(.008,-1.203),(.952,-1.252),(1.247,-1.437),(1.08,-1.862),(.377,-2.303),(.016,-2.147)],s,1.048,.189,enamel)
    armour([(.339,-2.346),(1.302,-1.695),(1.373,-2.022),(.625,-2.589),(.429,-3.419)],s,1.104,.092,oxide)
    armour([(.339,-2.34),(.566,-2.517),(.584,-3.395),(.31,-3.62)],s,1.148,.083,enamel)
    armour([(.891,-1.242),(1.244,-1.41),(1.337,-1.737),(.901,-1.975),(.772,-1.813)],s,1.175,.095,enamel)
    # Deep bevelled triangular lower intake with individual vanes.
    for k,z,m in [(1.,1.118,steel),(.92,1.175,enamel),(.694,1.228,steel),(.59,1.275,rubber)]:
        armour([(1.+k*(x-1.),-2.827+k*(y+2.827)) for x,y in [(.657,-2.834),(1.171,-2.36),
             (1.352,-2.771),(1.352,-3.035),(1.125,-3.263),(.691,-3.039)]],s,z,.066,m,.343,.013)
    for j in range(5):
        x=.917+.066*j
        box([s*x,-2.886+j*.038,1.35-.343*x*x],[.026,.183+.024*j,.027],.006,steel,(.56*s,0,1),s*.532)
    for x,y in [(.422,-2.058),(.653,-1.481),(.911,-1.896),(.395,-3.393)]:
        fastener([s*x,y,1.234-.21*x*x],[.38*s,0,1],.021)
    belt=spline([[s*.581,-1.606,1.215],[s*.715,-1.332,1.184],[s*.894,-.981,.731],
                 [s*.974,-.897,.069],[s*.947,-.976,-.665],[s*.813,-1.429,-1.269]],60)
    grid([belt+[q,0.,0.] for q in lin(-.132,.132,6)],graphite)
    for x in [-.117,.117]:tube(belt+[x,0,0],.024,steel,8)
    for i in [1,4,7,10,14,19,25,35,43,48]:
        n=unit(np.cross(belt[i+1]-belt[i-1],[1,0,0]))*-1
        box(belt[i]+.024*n,[.293,.109,.066],.015,steel if i in [1,7,14,35] else rubber,n)
    # Hips and legs just below the photographed crop.
    sleeve([(-5.32,.581,0,.613,.694),(-5.796,.648,0,.616,.711),(-6.706,.67,0,.539,.57),
            (-8.061,.693,.05,.525,.515),(-9.985,.709,0,.439,.415)],9,s,div=48)
    armour([(.25,-5.388),(.853,-5.413),(1.13,-5.703),(1.089,-6.993),(.504,-7.161),(.27,-6.91)],s,.55,.166,enamel,.132)
    attach(3)
    sleeve([(-1.173,1.387,0,.221,.292),(-1.678,1.559,.013,.407,.54),(-2.557,1.632,.031,.375,.493),
            (-3.436,1.746,.017,.421,.397),(-4.095,1.855,.121,.392,.412),
            (-5.293,1.916,.331,.3,.312)],rubber,s,.012)
    sleeve([(-2.326,1.647,.041,.373,.484),(-2.693,1.687,.048,.423,.522),
            (-3.18,1.764,.046,.412,.475)],9,s,.022,44)

    def plate(level,u,v,depth=0.):
        # The outside follows an asymmetric quadrant. Across the arm, the
        # section wraps below the crest into front and rear flanges.
        b=v*1.29
        along=.49*level+u*.782
        x=.954+1.255*sin(along*1.217)
        y=-.971-1.322*(1.-cos(along*.989))
        x-=.067*level-.062
        y-=.051*level-.051
        width=.672+.126*sin(along*1.74)-.047*level
        x-=(.038+.214*along+.057*level)*(1.-cos(b))
        y-=(.47+.012*level)*(1.-cos(b))
        x+=depth*sin(along*1.41)*cos(b)
        y+=depth*cos(along*1.41)*cos(b)
        z=(width+depth)*sin(b)-.041
        return np.stack(np.broadcast_arrays(side*x,y,z),axis=-1)
    for level in range(3):
        attach(3+level)
        # Thick folded returns, edge mouldings and a darker inner laminate.
        v=lin(-1.,1.,39)
        us=lin(.0,1.,26)
        for lo,hi,m in [(-1.,-.254,enamel),(-.254,.176,oxide if level<2 else enamel),(.176,1.,enamel)]:
            vv=lin(lo,hi,int((hi-lo)*21)+2)
            grid([plate(level,u,vv) for u in us],m)
        grid([plate(level,u,v,-.078) for u in us[::2].tolist()+[1.]],graphite)
        for u in (0.,1.):
            k=1 if u else -1
            profile=[(u,0.),(u+.008*k,-.009),(u+.009*k,-.028),(u+.003*k,-.037),(u,-.064),(u-.007*k,-.078)]
            for i,m in enumerate([steel,enamel,steel,graphite,rubber]):
                grid([plate(level,f,v,d) for f,d in profile[i:i+2]],m)
        for edge in [-1.,1.]:
            grid([plate(level,us,edge+edge*b,d) for b,d in [(0.,0.),(.006,-.009),(.007,-.052),(0.,-.078)]],steel)
            for u in [.154,.874]:
                p=plate(level,u,edge*.863)
                fastener(p,[side*.36,.32,edge],.023)
        p=plate(level,.49,.874)
        lathe(p,[side*.43,.29,1.],[(-.043,.076),(.011,.076),(.022,.066),(.022,.048),(.003,.042),(.003,0.)],
              [graphite,steel,enamel,rubber,steel],24)
        fastener(p+[side*.006,.005,.012],[side*.43,.29,1.],.027)

    # Outer bicep, wrist guards and elbow hinge.
    for outline,x,m in [
      ([(-.428,-2.319),(.397,-2.297),(.511,-2.527),(.361,-3.086),(-.273,-3.226),(-.451,-3.021)],2.079,enamel),
      ([(-.318,-2.396),(.292,-2.369),(.363,-2.496),(.246,-2.568),(-.316,-2.584)],2.159,steel),
      ([(-.349,-3.767),(.126,-3.51),(.517,-3.747),(.668,-5.122),(-.122,-5.171)],2.129,enamel),
      ([(-.267,-3.88),(.139,-3.694),(.336,-3.738),(.491,-4.98),(-.058,-5.035)],2.237,enamel)]:
        panel([(s*z,-y) for z,y in outline],axis,[s*(x-.287),0,0],.354,.034,m)
    for y in [-3.316,-3.561,-3.892,-4.368,-5.131]:
        lathe([s*(1.816-.058*(y+3.5)),y,.139-.11*(y+3.5)],[0,1,.12],
              [(-.084,.411),(-.066,.487),(.066,.487),(.084,.411)],
              [steel,graphite if y>-3.8 else enamel,steel],36)
    box([s*1.912,-4.921,.656],[.513,.702,.163],.057,enamel,(0,.143,1))
    box([s*1.912,-4.756,.746],[.351,.183,.023],.018,oxide)
    sleeve([(-5.134,1.938,.326,.288,.282),(-5.487,1.948,.413,.307,.369),
            (-5.871,1.925,.447,.24,.381),(-6.286,1.917,.417,.18,.221)],graphite,s,.009,26)
    for i in range(4):
        box([s*2.058,-5.947,.148+.179*i],[.207,.672,.16],.053,enamel,(s,0,0))
    box([s*1.792,-5.748,.733],[.254,.451,.236],.056,steel,(s,0,0),s*.42)

attach(0)
for k,z,m in [(1.,1.094,steel),(.904,1.157,graphite)]:
    armour([(k*x,y) for x,y in [(-.343,-1.966),(.343,-1.966),(.24,-3.611),(-.24,-3.611)]],1,z,.158,m,0.)
for i,y in enumerate([-2.143,-2.497,-2.816,-3.136,-3.433]):
    w=.531-.051*i
    box([0,y,1.322],[w,.257,.146],.033,enamel if i==0 else steel)
    box([0,y,1.408],[w-.083,.127,.062],.023,graphite)
    box([0,y,1.442],[w-.151,.044,.022],.008,brass)
a=lin(0,tau,72,endpoint=False)
for y,h,m in [(-4.89,.476,graphite),(-4.877,.391,9)]:
    grid([np.stack([r*1.242*cos(a),np.full_like(a,y+u*h),r*.946*sin(a)],axis=1)
          for u,r in [(-.5,.92),(-.44,1.),(.44,1.),(.5,.92)]],m,True)
for i in range(16):
    a=i*tau/16
    box([1.223*sin(a),-4.878,.931*cos(a)],[.093,.423,.092],.013,steel,(sin(a),0,cos(a)))
for w,h,z,m in [(.641,.501,.976,steel),(.49,.41,1.045,graphite),(.311,.353,1.091,enamel)]:
    box([0,-4.881,z],[w,h,.118],.027,m)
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
            (-2.189,1.672,.021,.377,.515),(-2.42,1.665,.014,.377,.5)],5,s,.012,36)
    sleeve([(-3.69,1.80,.027,.375,.383),(-4.373,1.861,.23,.378,.414),
            (-5.099,1.95,.286,.342,.33)],9,s,.008,35)
    # A folded strip closes the bicep plate over the flexible arm band.
    panel([(s*z,-y) for z,y in [(.249,-2.439),(.51,-2.42),(.546,-2.95),(.303,-3.12),(.176,-3.016)]],
          [s,0,0],[s*1.902,0,0],.273,.019,enamel)
    for y in (-2.456,-3.031):
        fastener([s*2.19,y,.292],[s,0,0],.029)
attach(0)
# Sewn seam binding at the waist. Keep the belt proud of the padded layers.
for s in [-1,1]:
    for x in [.733,.771]:
        tube(spline([[s*.812,-3.018,.854],[s*x,-3.648,.913],[s*(x-.059),-4.689,.915]],23),.018,steel)
    for i in range(4):
        y=-3.805-i*.178
        box([s*1.109,y,.28],[.376,.079,.055],.013,fabric,(s,.08,.41))
    # Overlapping tabard, backing fabric and shoulder pivot.
    armour([(.352,-2.025),(.63,-1.737),(1.041,-1.461),(.964,-1.303),(.784,-1.224),(.171,-1.863)],s,1.166,.082,enamel)
    armour([(.108,-1.337),(.681,-1.337),(.225,-1.89),(.014,-1.89)],s,1.172,.097,enamel)
    for x,y in [(.201,-1.483),(.475,-1.451),(.67,-1.77)]:
        fastener([s*x,y,1.263-.21*x*x],[.31*s,0,1],.018)
    attach(3)
    for i in range(2):
        y=-4.034-i*.579
        box([s*1.927,y,.572],[.363,.331,.108],.033,9,(0.,.104,1.))
    attach(0)
# Sternum latch, two folded webbing keepers and stitched waist guards.
for s in [-1,1]:
    for x in [.376,.573]:
        box([s*x,-4.875,.948],[.176,.346,.103],.033,enamel)
        box([s*x,-4.868,1.009],[.028,.248,.019],.008,steel)
    for y in [-2.41,-3.192]:
        fastener([s*.206,y,1.325],[0,0,1],.023)
    for i in range(3):
        box([s*.691,-1.123-.056*i,-1.024],[.164,.024,.036],.008,graphite,(s*.462,.337,-1.))
    attach(3)
    for y in [-4.672,-5.131]:
        for x in [1.756,2.071]:
            fastener([s*x,y,.759],[0,0,1],.023)
    attach(0)
# Move the back harness up onto the sloped yoke. Lower the collar to give
# the articulated head clearance; leave the hose anchors on the pack.
for p,n,f,m in chunks:
    if m//16==0:
        p[:,1]-=.102*np.exp(-((p[:,1]+1.06)/.51)**2)*np.clip((p[:,2]+.49)*2,0,1)
        p[:,1]+=.132*np.exp(-((p[:,1]+1.9)/1.3)**2)*np.clip((-p[:,2]-.972)*3.,0,1)
    if m//16==3 or m//16==4 or m//16==5:
        p[:,0]+=np.sign(p[:,0])*.143*np.clip((-p[:,1]-1.52)*.56,0,1)
    if m//16==1 and m%16!=glass:
        p[:,1]-=.026*np.clip((p[:,2]-.625)*2,0,1)*np.clip(-p[:,1]*2,0,1)
export('pressure',scale=.25)
