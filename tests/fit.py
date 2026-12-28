"""Measure the projected clay against hand annotations at source resolution.
Rows are [y, left, right]. None denotes an occluded boundary.
Box entries are [left,top,right,bottom]. Points use image coordinates.
Run tests/clay.cjs first, then python tests/fit.py PATH. Use --strict-points to gate individual errors too.
"""
import sys
from pathlib import Path
import numpy as np
import cv2

# Fixed reference observations, in 800 x 352 pixels, origin top left.
# Diameter for normalization, helmet, visor bounds, ear axis, body width,
# armor rows, breast control and left/right filter centers.
ref={
0:(385,[(54,418,756),(130,396,773),(220,417,None)],(396,34,566,253),(695,130),0,[],[]),
24:(390,[(58,411,767),(130,391,765),(223,416,None)],(391,37,533,251),(657,119),0,[],[]),
48:(357,[(45,369,671),(99,344,690),(177,335,None)],(334,78,385,229),(458,133),0,[],[]),
72:(276,[(42,356,589),(101,330,596)],None,(334,144),569,[(297,174,704),(344,151,724)],[]),
87:(226,[(37,296,498),(76,279,505),(113,277,507)],None,None,544,[(283,144,643),(317,126,661),(346,122,664)],[]),
112:(229,[(46,294,480),(92,278,503),(132,None,503)],None,(466,131),375,[(253,194,562),(291,192,567),(338,193,552)],[]),
137:(216,[(45,310,491),(86,292,507),(125,None,501)],(449,58,506,164),(394,107),288,[(241,234,479),(295,232,516),(343,232,509)],[]),
163:(169,[(49,331,458),(96,305,474),(126,309,470)],(382,52,474,151),(340,108),272,[(198,255,477),(247,258,493),(277,235,495),(330,227,480)],[(464,249),(385,307)]),
184:(136,[(69,331,449),(108,319,451),(142,324,440)],(354,65,452,151),(329,116),281,[(198,255,490),(230,263,491),(281,233,500),(344,225,516)],[(431,242),(351,290)]),
201:(116,[(65,348,448),(105,334,450),(134,335,439)],(354,65,448,141),None,297,[(178,274,496),(211,279,493),(251,255,510),(316,242,527)],[(415,222),(345,264)]),
220:(108,[(59,355,447),(89,350,454),(117,352,451)],(361,60,447,128),None,282,[(164,295,501),(193,301,497),(229,279,519),(300,265,534),(340,262,542)],[(408,203),(349,239),(461,239)]),
239:(99,[(56,367,449),(83,359,456),(108,360,455)],(369,54,446,114),None,262,[(149,311,502),(177,312,500),(212,297,521),(265,284,532),(310,279,539)],[(407,185),(356,217),(459,216)]),
# Intermediate frames annotated separately after first fit.
12:(386,[(63,410,778),(115,400,786),(200,408,None)],(398,35,562,250),(689,125),0,[],[]),
36:(390,[(43,387,737),(102,367,753),(171,367,None)],(364,50,465,248),(579,120),0,[],[]),
60:(316,[(45,374,631),(92,345,655),(175,341,None)],(340,105,355,201),(392,147),555,[(305,250,768),(339,231,786)],[]),
80:(267,[(41,305,529),(83,296,541),(119,279,542)],None,None,575,[(280,134,659),(316,112,680),(340,108,681)],[]),
99:(241,[(50,310,489),(99,280,504),(130,277,513)],None,None,456,[(270,218,634),(301,185,641),(340,196,636)],[]),
125:(228,[(37,298,472),(80,273,495),(107,285,500)],(468,67,501,166),(419,112),316,[(236,216,493),(298,212,521),(340,207,515)],[]),
151:(191,[(48,315,472),(82,295,482),(107,299,486)],(409,57,486,158),(355,108),267,[(221,232,467),(267,242,496),(326,240,492)],[]),
174:(151,[(60,326,451),(99,312,461),(131,312,454)],(368,60,461,151),(332,115),281,[(207,253,487),(244,260,486),(280,230,492),(329,227,500)],[(449,247),(363,298)]),
211:(111,[(63,354,441),(94,343,449),(121,341,446)],(357,64,445,135),None,291,[(177,283,497),(204,290,495),(242,267,516),(304,254,531),(344,248,538)],[(409,214),(344,252),(457,253)]),
231:(101,[(61,362,449),(90,356,456),(110,358,452)],(365,57,447,120),None,269,[(159,304,503),(184,310,497),(228,291,521),(274,279,534),(325,272,541)],[(407,191),(352,224),(458,225)]),
# Further validation views.
30:(395,[(67,393,763),(112,381,767),(201,390,None)],(379,41,505,250),(626,117),0,[],[]),
93:(246,[(49,303,488),(92,279,502),(121,273,510)],None,None,498,[(282,174,643),(310,161,656),(344,159,655)],[]),
143:(207,[(47,311,481),(78,295,496),(104,300,500)],(432,56,500,161),(377,105),276,[(231,233,474),(286,238,507),(343,239,504)],[]),
192:(128,[(68,337,444),(100,330,450),(132,326,444)],(354,65,449,147),(333,115),297,[(196,263,494),(223,269,488),(278,243,508),(331,234,523)],[(423,234),(347,278)]),
226:(105,[(61,361,447),(90,352,455),(115,357,450)],(362,58,447,125),None,274,[(151,305,498),(178,301,502),(223,286,521),(286,273,536),(337,268,541)],[(407,196),(351,231),(462,231)])
}

def bounds(mask):
    y,x=np.where(mask)
    if not len(x):return np.full(4,np.nan)
    return np.array([min(x),min(y),max(x),max(y)])/2

def center(mask):
    b=bounds(mask)
    return (b[:2]+b[2:])/2

def errors(mask,rows):
    for y,l,r in rows:
        b=bounds(mask[2*y:2*y+2])
        if l is not None:yield float(b[0]-l)
        if r is not None:yield float(b[2]-r)

def evaluate(root):
    worst=0.
    samples=[]
    for i,(size,rows,glass,ear,width,body,features) in ref.items():
        b,g,r=cv2.split(cv2.imread(str(root/f'{i}-id.png')))
        assert r.shape==(704,1600) and (g==2).any()
        h=list(errors(g==2,rows))
        if glass:h.extend(bounds(r==2)-glass)
        if ear:
            # Each view annotates the near hub. A sliver of the far hub
            # can also be visible. Never measure the midpoint of both.
            _,labels,stats,_=cv2.connectedComponentsWithStats((b==201).astype('uint8'))
            hub=np.argmax(stats[1:,cv2.CC_STAT_AREA])+1
            h.append(np.linalg.norm(center(labels==hub)-ear))
        a=list(errors((g<=11)&(g!=2),body))
        x=np.arange(1600)[None,:]
        if features:
            mid=center(b==203)[0]
            for mask,p in zip([b==203,(b==202)&(x<2*mid),(b==202)&(x>=2*mid)],features):
                a.append(np.linalg.norm(center(mask)-p))
        for title,values,scale in [('head',h,size),('armor',a,width)]:
            if not values:continue
            score=100*np.sqrt(np.mean(np.square(values)))/scale
            for j,value in enumerate(values):
                samples.append((100*abs(value)/scale if np.isfinite(value) else float('inf'),i,title,j))
            print('%3d %5s %6.2f'%(i,title,score),np.round(values,1).tolist())
            worst=max(worst,score if np.isfinite(score) else float('inf'))
    misses=[s for s in samples if s[0]>=5]
    for error,frame,region,index in sorted(misses,reverse=True):
        print('miss %3d %s[%d] %.3f%%'%(frame,region,index,error))
    peak=max(samples)
    print('%d/%d misses, p95 %.3f%%, maximum %.3f%% at %d %s[%d]'%(
        len(misses),len(samples),np.percentile([s[0] for s in samples],95),*peak))
    return worst,peak[0]

if __name__=='__main__':
    worst,peak_error=evaluate(Path(sys.argv[1]))
    print('worst projected RMSE (%)',round(worst,3))
    sys.exit(int(worst>=5 or ('--strict-points' in sys.argv and peak_error>=5)))
