"""Build inspectable surface meshes. Run from the checkout root with NumPy,
SciPy and embreex. One model unit is a shell radius on the suit, a metre on
the prototype. Packed positions use scaled signed shorts and normals use signed bytes.
"""
import math
from pathlib import Path
import gzip
import struct
import numpy as np
from scipy.interpolate import CubicSpline
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh

tau=math.tau
vec=np.asarray
lin=np.linspace
sin,cos=np.sin,np.cos
def unit(v):
    return v/np.maximum(1.e-12,np.linalg.norm(v,axis=-1,keepdims=True))

def axis_frame(axis):
    z=unit(np.array(axis,dtype=float))
    x=unit(np.cross(z,[0,1,0] if abs(z[1])<.97 else [0,0,1]))
    return x,np.cross(z,x),z

def panel(points,axis,offset,depth,bevel,material,transform=None):
    """Extrusion with perimeter chamfers, optional curved mounting face."""
    x,y,z=axis_frame(axis)
    q=vec(points,dtype=float)
    c=q.mean(axis=0)
    size=np.ptp(q,axis=0)
    def row(shrink,t):
        uv=c+(q-c)*(1.-2.*shrink/size)
        p=vec(offset)+uv[:,0,None]*x+uv[:,1,None]*y+t*z
        return transform(p) if transform else p
    b=bevel
    rows=[row(0,0),row(0,depth-b),row(b*.27,depth-b*.31),row(b,depth)]
    grid(rows,material,wrap=True,sharp=True)
    for r in [rows[0],rows[-1]]:
        cap(r,material)

def box(center,size,bevel,mat,axis=(0,0,1),twist=0.):
    x,y,z=axis_frame(axis)
    a,b,d=np.array(size)*.5
    r=min(bevel*1.6,.47*a,.47*b)
    points=vec([(a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r),(-a+r,-b),(a-r,-b),(a,-b+r),(a,b-r)])
    points=points@vec([[cos(twist),sin(twist)],[-sin(twist),cos(twist)]])
    panel(points,axis,vec(center)-d*z,2.*d,min(d*.8,r*.59),mat)

def lathe(center,axis,profile,materials,count=64,flat=False,warp=None):
    """Profile is (axial distance, radius), each interval gets a finish."""
    x,y,z=axis_frame(axis)
    t=lin(0,tau,count,endpoint=False)
    d=cos(t[:,None])*x+sin(t[:,None])*y
    rings=np.array([vec(center)+z*a+r*d for a,r in profile])
    if warp:
        rings=warp(rings)
    for i,(a,b) in enumerate(zip(rings,rings[1:])):
        m=materials[i] if isinstance(materials,list) else materials
        if m>=0:
            grid([a,b],m,wrap=True,sharp=flat)

def fastener(center,axis,r,metal=3,dark=2):
    # Countersink, socket rim, recessed six-sided driver.
    lathe(center,axis,np.array([[-.36,1.15],[.03,1.15],[.06,.96],[.04,.83],[.26,.71],[.26,.43]])*r,
          [dark,dark,metal,metal,metal],14)
    lathe(center,axis,np.array([[.26,.49],[.26,.39],[.02,.39],[.02,0.]])*r,[metal,dark,dark],6,True)

def tube(path,radius,mat,count=12):
    path=vec(path)
    tangents=unit(np.gradient(path,axis=0))
    x=axis_frame(tangents[0])[0]
    axes=[]
    for t in tangents:
        x=unit(x-np.dot(x,t)*t)
        axes.append(x)
    a=lin(0,tau,count,endpoint=False)[None,:,None]
    side=vec(axes)[:,None,:]*cos(a)+np.cross(tangents,axes)[:,None,:]*sin(a)
    grid(path[:,None,:]+side*np.broadcast_to(radius,(len(path),))[:,None,None],mat,wrap=True)

def spline(controls,n):
    knots=np.cumsum([0]+list(np.linalg.norm(np.diff(controls,axis=0),axis=1)))
    return CubicSpline(knots,controls)(lin(0,knots[-1],n))

chunks=[]
attachment=0
def attach(index):
    global attachment
    attachment=index
def mesh(v,f,mat,sharp=False):
    f=vec(f,dtype=np.int32)
    v=vec(v,dtype=float)
    if sharp:
        v=v[f].reshape(-1,3)
        f=np.arange(len(v)).reshape(-1,3)
    a,b,c=v[f].transpose(1,0,2)
    n=np.cross(b-a,c-a)
    good=np.linalg.norm(n,axis=1)>1.e-10
    normals=np.zeros_like(v)
    for k in range(3):
        np.add.at(normals,f[:,k],unit(n))
    chunks.append((v,unit(normals),f[good],mat+16*attachment))

def grid(rows,mat,wrap=False,sharp=False):
    points=vec(rows,dtype=float)
    w=points.shape[1]
    idx=np.arange(points.shape[0]*w).reshape(-1,w)
    if wrap:idx=np.column_stack([idx,idx[:,0]])
    a,b,c,d=[v.ravel() for v in (idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1])]
    faces=np.stack([a,b,c,c,d,a],axis=1).reshape(-1,3)
    mesh(points.reshape(-1,3),faces,mat,sharp)

def cap(row,mat):
    i=np.arange(len(row))
    mesh(np.vstack([row,np.mean(row,axis=0)]),np.stack([i,(i+1)%len(i),i*0+len(i)],axis=1),mat)

def contact(v,n,f,samples):
    # Estimate accessibility on both sides. A closed component's brighter
    # side is usually its exposed one. Use a short radius to avoid baking
    # the silhouette of the full scene into movable parts.
    scene=rtcore_scene.EmbreeScene()
    geo=TriangleMesh(scene,v.astype('f'),f.astype('i'))
    acc=np.zeros((2,len(v)))
    for i in range(samples):
        t=i*2.399963
        h=(i+.5)*2./samples-1.
        direction=vec([cos(t)*math.sqrt(1-h*h),sin(t)*math.sqrt(1-h*h),h])
        scalar=np.sum(n*direction,axis=1)
        ray=np.broadcast_to(direction,v.shape).astype('f')
        origin=v+.00085*n*np.sign(scalar[:,None])
        dist=scene.run(origin.astype('f'),ray,query='DISTANCE')
        occ=np.minimum(dist*6.1,1.)
        for side in range(2):
            acc[side]+=np.maximum(0,scalar*(side*2.-1.))*occ
    return np.clip(acc.max(0)*4./samples,.0,1.)

def rim_exposure(n,packed):
    """Estimate the dihedral break across split normals at a shared position.
    Use squared cosine so opposite windings of adjacent sheets are equivalent.
    """
    _,ix=np.unique(packed,axis=0,return_inverse=True)
    ix=ix.ravel()
    moments=np.zeros((ix.max()+1,3,3))
    np.add.at(moments,ix,n[:,:,None]*n[:,None,:])
    mean=moments/np.bincount(ix)[:,None,None]
    agreement=np.einsum('ni,nij,nj->n',n,mean[ix],n)
    return np.clip(3.3*(1.-agreement)-.04,0,1)

def export(name,samples=40,scale=1.,bake_wear=False):
    v=np.vstack([p for p,n,f,m in chunks])
    n=np.vstack([n for p,n,f,m in chunks])
    m=np.concatenate([np.full(len(p),m,dtype='u1') for p,n,f,m in chunks])
    starts=np.cumsum([0]+[len(p) for p,n,f,m in chunks])
    f=np.vstack([ch[2]+off for off,ch in zip(starts,chunks)])
    assert np.max(np.abs(v))*scale<3.999
    ao=contact(v,n,f,samples)
    attr=np.zeros(len(v),dtype=[('p','<i2',3),('n','i1',3),('m','u1'),('ao','u1'),('pad','u1')])
    attr['p']=np.round(v*8192*scale)
    attr['n']=np.round(n*127)
    attr['m']=m
    attr['ao']=np.round(255*ao)
    if bake_wear:
        attr['pad']=np.round(rim_exposure(n,attr['p'])*255)
    vertices,back=np.unique(attr,return_inverse=True)
    indices=back.reshape(-1)[f]
    valid=(indices[:,0]!=indices[:,1])&(indices[:,1]!=indices[:,2])&(indices[:,2]!=indices[:,0])
    triangles=indices[valid].astype('<u4')
    data=struct.pack('<II',len(vertices),len(triangles))+vertices.tobytes()+triangles.tobytes()
    out=Path('models')/(name+'.mesh')
    out.write_bytes(gzip.compress(data,compresslevel=6,mtime=0))
    print(name,len(vertices),'vertices',len(triangles),'triangles',out.stat().st_size,'bytes')
    return v,n,f,m,ao
