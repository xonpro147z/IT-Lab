import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf
from PIL import Image
b=np.load('parts/bake.npz'); P=b['P'];N=b['N'];A=b['A']; ok=np.abs(P).sum(-1)>0
x,y,z=P[...,0],P[...,1],P[...,2]; ay=np.abs(y)
ss=lambda a,b,t:(lambda u:u*u*(3-2*u))(np.clip((t-a)/(b-a),0,1))
rng=np.random.default_rng(3)
def vn(p,s):   # value noise 3D
    q=p*s; i=np.floor(q).astype(np.int64); f=q-i; f=f*f*(3-2*f); r=0
    for a in (0,1):
        for bb in (0,1):
            for c in (0,1):
                j=i+[a,bb,c]; h=np.sin(j[...,0]*127.1+j[...,1]*311.7+j[...,2]*74.7)*43758.5453; h-=np.floor(h)
                r=r+h*(f[...,0] if a else 1-f[...,0])*(f[...,1] if bb else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r.astype(np.float32)
fb=lambda s:(vn(P,s)*.5+vn(P+9,s*2.1)*.3+vn(P-5,s*4.3)*.2)
n1,n2,n3=fb(.12),fb(.5),fb(3.2)
def cells(sp):  # vảy
    lo,hi=P[ok].min(0),P[ok].max(0); g=np.stack(np.meshgrid(*[np.arange(l-sp,h+sp,sp) for l,h in zip(lo,hi)],indexing='ij'),-1).reshape(-1,3); g+=rng.uniform(-.38,.38,g.shape)*sp
    d,_=cKDTree(g).query(P.reshape(-1,3),k=2,workers=2); return ((d[:,1]-d[:,0])/sp).reshape(x.shape).astype(np.float32)
sc=cells(2.1)
line=lambda d,w:1-ss(w*.75,w*1.1,np.abs(d))
def drum(u,v,r):      # hoa văn trống đồng: sao 12 cánh + vành + răng cưa
    q=np.hypot(u,v)/r; a=np.arctan2(v,u); w=.028
    m=np.maximum.reduce([line(q-1,w*1.6),line(q-.86,w),line(q-.52,w),line(q-.44,w*.8)])
    k=np.abs(((a/(2*np.pi)*12)%1)-.5)*2; m=np.maximum(m,(q<.40)*(1-ss(.0,.12,q/.40-(.36+.64*np.clip(k*1.6-.6,0,1)))))
    k2=np.abs(((a/(2*np.pi)*36)%1)-.5)*2; m=np.maximum(m,((q>.57)&(q<.80))*(1-ss(0,.15,(q-.57)/.23-k2)))
    return m*(q<1.06)
# --- tấm mai
ang=np.arctan2(y/34,x/42); n=22; sg=ang/(2*np.pi)*n; fr=sg-np.floor(sg)-.5; pid=np.floor(sg).astype(int)%n
rr=np.hypot(x/42,y/34); isS=(rr>.72)&(z<.4)&(z>-15)&(np.hypot(x/42,y/34)<1.04)&~((x>38)&(ay<7.5)&(z<-1))
isF=((ay>29)&(np.abs(x-22)<22)&(z<-2.6)&(rr>1.0))|((x<-24)&(ay>18)&(rr>1.0))
isS=np.zeros_like(isF); isF=(ay>13)|(x<0); L=2*np.pi*np.hypot(42*np.sin(ang),34*np.cos(ang))/n; u=fr*L; v=z+5.4
hw,hh=L/2-1.1,4.6
box=np.maximum(np.abs(u)-hw,np.abs(v)-hh); m=line(box,.17); inn=box<-.35
even=(pid%2==0); R=3.1
circ=np.zeros_like(x)
dr=drum(u,v,R); 
# mạch điện: đường gấp khúc quanh vành
tr=np.zeros_like(x)
for k,(yy,x0) in enumerate([(2.9,1.6),(1.6,2.9),(-1.6,2.9),(-2.9,1.6)]):
    tr=np.maximum(tr,line(v-yy,.13)*(np.abs(u)>x0)*(np.abs(u)<hw-.9)); tr=np.maximum(tr,1-ss(.32,.42,np.hypot(np.abs(u)-(hw-.9),v-yy)))
tr=np.maximum(tr,line(np.abs(u)-(hw-.9),.12)*(np.abs(v)<2.9))
dr2=np.maximum.reduce([drum(u,v,1.9),line(np.maximum(np.abs(u)-2.6,np.abs(v)-2.6),.13),line(np.abs(np.abs(u)+np.abs(v))-5.2,.13)*(np.abs(v)<4)])
mS=np.maximum(m,np.where(even,np.maximum(dr,tr*(np.hypot(u,v)>R*1.05)),dr2)*inn)*isS
seam=isS*ss(.44,.485,np.abs(fr))
# --- chân chèo
def poly(Pt):
    D=np.full(x.shape,1e9,np.float32);T=np.zeros_like(D)
    acc=0
    for i in range(len(Pt)-1):
        a=np.array(Pt[i]);c=np.array(Pt[i+1]);d=c-a;l=np.hypot(*d);t=np.clip(((x-a[0])*d[0]+(ay-a[1])*d[1])/(l*l),0,1);q=np.hypot(x-a[0]-t*d[0],ay-a[1]-t*d[1]);w=q<D;D=np.where(w,q,D);T=np.where(w,acc+t*l,T);acc+=l
    return D,T
def fl(Pt,c1,r1,c2,r2):
    D,T=poly(Pt); q1=np.hypot(x-c1[0],ay-c1[1]);q2=np.hypot(x-c2[0],ay-c2[1])
    lines=np.maximum.reduce([line(D-2.6,.17),line(D-1.5,.12)*(np.sin(T*1.1)>-.6),line(D-4.2,.15)]); nod=1-ss(.3,.42,np.hypot(D-2.0,((T+1.4)%2.86)-1.43)); lines=np.maximum(lines,nod*.9)
    lines*=(q1>r1*1.08)*(q2>r2*1.08)*(T>3); return np.maximum.reduce([lines,drum(x-c1[0],ay-c1[1],r1),drum(x-c2[0],ay-c2[1],r2)])
mF=np.where(x>0,fl([(27,24),(31,34),(27,45),(17,55)],(30.4,35.5),4.3,(25,47.5),2.3),fl([(-27,20),(-36,28),(-45,34)],(-36.5,28.5),3.2,(-41,32),1.6))
top=ss(.15,.5,N[...,2]); mF=mF*isF*top
# --- đầu
isH=(x>43)&~isS; cr=np.maximum.reduce([drum(x-54.5,y,3.1),line(ay-1.1,.14)*(x>58)*(x<63.5),line(ay-1.4,.14)*(x>45)*(x<51),line(ay-3.6,.13)*(x>46)*(x<53),1-ss(.35,.5,np.hypot(x-58,ay-1.1)),1-ss(.35,.5,np.hypot(x-53,ay-3.6))])*(N[...,2]>.45)
mH=cr*isH
cop=np.clip(np.maximum.reduce([mS,mF,mH]),0,1)
# --- cao độ
scale=ss(.02,.22,sc); skin=~isS
H=np.where(skin,scale*.13,0)*(1-cop)+cop*.16-seam*.35+(n3-.5)*.10+(n2-.5)*.14
lip=isS*np.maximum(0,-np.maximum(np.abs(fr)*L-(L/2-.55),-9))*0; H+=lip
moss=ss(.55,.68,n2*.55+n1*.45+(N[...,2]-.35)*.22+seam*.16)*ss(-.05,.4,N[...,2])*np.where(isH&(x>49),.0,1)*(1-cop*.75)
rim=isS*ss(-1.6,-.1,z+(n2-.5)*2.5); moss=np.maximum(moss,rim); H+=moss*(.12+n3*.35)
# --- màu (tuyến tính hoá sau)
c=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
C=mix(c('#2f5f58')*np.ones(3),c('#5c8a72'),ss(.3,.7,n1)); C=mix(C,c('#7a6a45'),ss(.55,.75,n2)*.45)   # đồng xanh rêu
Sk=mix(c('#4d7d6d')*np.ones(3),c('#86a886'),ss(.3,.7,n2)); Sk=mix(Sk,c('#2c4f49'),(1-scale)*.75)
C=np.where(skin[...,None],Sk,C)
bel=ss(-.15,-.65,N[...,2])*np.where(isS,.35,1); C=mix(C,c('#d9cda2'),bel*.85)
C=mix(C,mix(c('#b8743c')*np.ones(3),c('#f0b878'),ss(.3,.7,n3)),cop)
C=mix(C,c('#1c332f'),np.clip(seam+isS*(1-ss(0,.35,np.abs(mS-.5)*2))*.45,0,1)*.7)
Mo=mix(c('#47692a')*np.ones(3),c('#86a045'),ss(.3,.75,n3)); C=mix(C,Mo,moss)
beak=ss(62.8,64.6,x+(n2-.5)*1.2)*isH; C=mix(C,mix(c('#8f7a4d')*np.ones(3),c('#d8c48a'),n3),beak*.85); ring=isH*(1-ss(2.6,3.5,np.sqrt((x-57.4)**2+(ay-7.1)**2+(z-4.1)**2))); C=mix(C,c('#24443c'),ring*.8)
no=isH*(1-ss(.32,.55,np.hypot((ay-1.15)/1.0,(z-1.0)/.8)))*(x>63); C=mix(C,c('#2a2418'),no*.9)   # lỗ mũi
ao=np.clip(A,0,1); C=C*(.55+.45*ao[...,None])*(.92+.16*n3[...,None])
# --- normal
def g(a,ax): return np.gradient(a,axis=ax)
du,dv=np.linalg.norm(g(P,1),axis=-1),np.linalg.norm(g(P,0),axis=-1); med=np.median(du[ok]); du=np.clip(du,med*.4,med*2);dv=np.clip(dv,med*.4,med*2)
H=gf(H.astype(np.float32),.7); K=.9; nx,ny=np.clip(-g(H,1)/du*K,-1.5,1.5),np.clip(-g(H,0)/dv*K,-1.5,1.5); l=np.sqrt(nx*nx+ny*ny+1); NM=np.stack([nx/l,ny/l,1/l],-1)*.5+.5; NM[~ok]=[.5,.5,1]
rough=np.where(skin,.62,.55)*(1-cop)+.34*cop; rough=rough*(1-moss)+.95*moss; metal=(cop*.85+isS*.25*(1-cop))*(1-moss)
sv=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)[::-1]).save(n)
sv(C,'parts/turtle_c.png');sv(NM,'parts/turtle_n.png');sv(np.stack([ao,rough,metal],-1),'parts/turtle_orm.png')
