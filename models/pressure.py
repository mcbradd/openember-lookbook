"""Ashfall. The face points along +Z, the ear bearings share the X axis."""
from fabricate import *
enamel,glass,rubber,steel,oxide,fabric,graphite,vents,brass=range(9)
attach(1)
# Opening traced by four independent quarter-sections. The bottom
# chord is shallower than the brow. The side rail sweeps in toward the chin.
def section(a):
    k=sin(a)
    x=.854*cos(a)*(1.-.17*np.maximum(-k,0.)**2)
    y=.061+.764*k+.021*np.maximum(-k,0.)**3
    z=.419+.29*k**2+.177*np.maximum(-k,0.)**3
    return np.stack([x,y,z],axis=-1)

def crystal(a,u):
    x,y,z=section(a).T
    # Ellipsoidal bow tapering toward a nearly flat lower seal.
    f=sin(u*1.27)/sin(1.27)
    h=(1.-cos(u*1.27))/(1.-cos(1.27))
    return np.stack([f*x,.06+f*(y-.06),1.206+(z-1.206)*h],axis=-1)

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
    for a0,a1 in [(.111,.418),(.423,.69),(.694,.999)]:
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
                 [side*1.051,-.629,.173],[side*.853,-.82,.546],[side*.58,-1.223,.842]],331)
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
    # Shoulder plates and suit pleats.
    a=lin(0,tau,85,endpoint=False)
    arm=vec([side*1.227,-1.461,-.04])
    def cuff(u):
        r=.694+.018*sin(42.*u+.79*sin(5.*a+u))+.012*cos(7.*a+u*13.)
        return arm+np.stack([side*r*sin(u)*cos(a),r*cos(u),1.15*r*sin(u)*sin(a)],axis=1)
    grid([cuff(u) for u in lin(.001,2.58,81)],fabric,True)
    for u0,u1,m in [(0.,.523,enamel),(.523,.862,enamel),(.862,.914,steel)]:
        def guard(u,r):
            p=np.stack([side*r*sin(u)*cos(a),np.full_like(a,r*cos(u)),1.14*r*sin(u)*sin(a)],axis=1)
            p[:,0:2]=p[:,0:2]@vec([[.96,-.28*side],[.28*side,.96]])
            return arm+p
        grid([guard(u,.758) for u in lin(u0,u1,10)]+[guard(u1+.009,.737)],m,True)
    # A contrasting rescue stripe across the convex shoulder guard.
    rows=[]
    for x in lin(-.117,.117,8):
        arc=lin(-.734,.734,42)
        radius=math.sqrt(.762**2-x*x)
        p=np.stack([np.full_like(arc,x),radius*cos(arc),1.14*radius*sin(arc)],axis=1)
        p[:,0:2]=p[:,0:2]@vec([[.96,-.28*side],[.28*side,.96]])
        rows.append(arm+p)
    grid(rows,oxide)
    strap=spline([[side*.81,-1.49,.976],[side*.976,-1.106,.61],[side*.978,-.923,.008],[side*.93,-1.06,-.72]],43)
    tube(strap,.048,graphite)
    for k in range(4):
        box(strap[k*4+3],[.146,.068,.093],.011,steel)
# Closed mandible. Each row is the centre section swept into cheek
# armour. All stations have the same section loop, including the gasket.
attach(1)
a=lin(-1.583,1.583,89)
def jaw(t,r):
    c=cos(a)
    y=-.621+.167*(1.-c)-t*(.176+.029*c)
    x=.926*sin(a)*r
    z=(.955+.089*(1.-c))*c*r
    return np.stack([x,y,z],axis=1)
profile=[(-.084,.51),(-.079,.993),(-.047,1.011),(.018,1.017),(.06,1.032),(.13,1.032),
         (.139,1.007),(.181,1.006),(.211,1.029),(.719,1.026),(.798,1.016),(.851,.996),
         (.862,.96),(.963,.951),(1.,.92),(1.,.54),(-.084,.51)]
for i,m in enumerate([rubber,steel,enamel,enamel,steel,graphite,rubber,steel,enamel,enamel,steel,graphite,rubber,steel,rubber,rubber]):
    grid([jaw(*profile[i]),jaw(*profile[i+1])],m)
for i in (31,38,50,57):
    p=jaw(.426,1.031)[i]
    fastener(p,[p[0],-.1,p[2]],.016)
box([0,-.768,.984],[.213,.152,.026],.021,steel)
box([0,-.77,1.004],[.17,.112,.014],.011,graphite)
for j in range(4):
    box([0,-.803+.019*j,1.016],[.123,.011,.014],.004,rubber)

attach(0)
lathe([0,0,0],[0,1,0],[(-1.37,.948),(-.884,.79),(-.842,.818),(-.807,.814),(-.797,.81),(-.781,.833),(-.72,.833),(-.701,.81),(-.542,.72)],
      [fabric,steel,graphite,rubber,steel,enamel,steel,rubber],92)
a=lin(0,tau,108,endpoint=False)
rows=[]
for t in lin(0,1,72):
    r=.826+.476*t+.024*sin(39.*t+1.6*sin(a*5.+2.*t))+.015*sin(8.*a+21.*t)
    rows.append(np.stack([1.177*r*cos(a),-.956-t+ .045*sin(a*3.+t),r*sin(a)],axis=1))
grid(rows,fabric,True)
for j in range(3):
    box([0,-1.218,-.988-.157*j],[1.862-.08*j,1.317-.09*j,.274],.069,[graphite,enamel,graphite][j],(0,0,-1))
for i in range(9):
    box([0,-.861-.043*i,-1.439],[1.38,.026,.033],.009,steel,(0,0,-1))
attach(1)
lathe([0.,0.,0.],[0,0,-1],[(.963,.331),(1.062,.31),(1.089,.29),(1.091,.234),(1.06,.218),(1.063,0.)],[graphite,steel,enamel,steel,graphite])
for i in range(7):
    box([0.,.134-i*.045,-1.073],[.294,.021,.026],.005,steel,(0,0,-1))
for s in (-1,1):
    for i in range(3):
        box([s*.334,-.225-i*.063,-.886],[.186,.053,.204],.013,graphite,(0,0,-1))
export('pressure')
