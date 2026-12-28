"""Small-batch castings and pressings for the Ashfall pressure suit.

Outlines are drawn in the tangent plane of a component. A mount maps their
local u, v and depth to the curved surface on the suit. Subdivide before
bending, including the front face: a fan of long chords cuts through a
curved carrier. All dimensions use the helmet radius.
"""
from fabricate import *


def outline(points, radius, spacing):
    points=vec(points,dtype=float)
    path=[]
    for i,p in enumerate(points):
        a=points[i-1]-p
        b=points[(i+1)%len(points)]-p
        lengths=np.linalg.norm([a,b],axis=1)
        r=min(radius,.36*min(lengths))
        for t in lin(0,1,5):
            path.append(p+r*((1-t)**2*unit(a)+t*t*unit(b)))
    samples=[]
    for a,b in zip(path,path[1:]+path[:1]):
        count=max(1,math.ceil(np.linalg.norm(b-a)/spacing))
        samples.extend(lin(a,b,count,endpoint=False))
    return vec(samples)


def pressing(points,mount,depth,material,edge=.017,radius=.055,spacing=.095,
             inset=0.,lining=None):
    """Radius the exterior rim and optionally stamp a recessed centre."""
    loop=outline(points,radius,spacing)
    mid=vec(points).mean(axis=0)
    size=np.ptp(loop,axis=0)
    def row(shrink,z):
        q=mid+(loop-mid)*(1.-2*shrink/size)
        return mount(q[:,0],q[:,1],np.full(len(q),z))
    b=min(edge,depth*.48,min(size)*.14)
    grid([row(0.,0.),row(0.,depth-b)],material,True)
    grid([row(b*(1.-cos(t)),depth-b*(1.-sin(t))) for t in lin(0,math.pi/2,5)],material,True)
    lip=b
    z=depth
    if inset:
        lip=min(.31*min(size),b+inset)
        grid([row(b,z),row(lip-b*.7,z),row(lip,z-b*.74)],material,True)
        z-=b*.74
        grid([row(lip,z),row(lip,z-b*.8)],6,True)
        z-=b*.8
    face=material if lining is None else lining
    centre=mount(np.array([mid[0]]),np.array([mid[1]]),np.array([z]))[0]
    uv=(loop-mid)*(1.-2*lip/size)
    def section(k):
        q=mid+k*uv
        return mount(q[:,0],q[:,1],np.full(len(q),z))
    rings=[section(k) for k in lin(1,.1,max(3,int(max(size)/(.96*spacing))))]
    grid(rings,face,True)
    ids=np.arange(len(loop))
    mesh(np.vstack([rings[-1],centre]),np.stack([ids,(ids+1)%len(ids),ids*0+len(ids)],axis=1),face)
    cap(row(0.,0.),material)


def basis_mount(center,axis):
    a,b,c=axis_frame(axis)
    def place(x,y,z):
        return vec(center)+x[:,None]*a+y[:,None]*b+z[:,None]*c
    return place


def ferrule(path,station,r,mark=4):
    """Hose gland with compressed boot, locking sleeve and witness band."""
    axis=unit(path[station+1]-path[station-1])
    section=[(-1.05,.94),(-.96,1.1),(-.73,1.1),(-.65,1.23),(-.56,1.25),(-.54,1.16),
             (-.43,1.16),(-.38,1.22),(.24,1.22),(.27,1.18),(.36,1.18),(.39,1.27),
             (.64,1.27),(.68,1.1),(.87,1.1),(.95,.98)]
    lathe(path[station],axis,vec(section)*r,[2,6,11,3,3,2,11,14,11,6,3,mark,11,6,2],32)
    x,y,z=axis_frame(axis)
    for a in lin(0,tau,10,endpoint=False):
        normal=x*cos(a)+y*sin(a)
        p=path[station]+normal*r*1.216-z*.07*r
        tube([p-z*r*.235,p+z*r*.235],r*.042,3,6)
