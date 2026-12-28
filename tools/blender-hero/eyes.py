# Mắt nhiều lớp: lòng trắng cong, mống mắt lõm như bát nên có chiều sâu thật, con ngươi ở đáy, hai đốm sáng nổi phía trước, mí trên có mi dày, mí nhắm riêng.
from parts import *
EYEW, IRO, IRI, PUP, LASH, LID, GLINT, BROW = range(13, 21)
C, RX, RY, YAW = np.array([.158,-.045,.356]), .094, .128, .33
def dome(u, v, r=1.): # u,v trong đĩa đơn vị → bề mặt mắt cong
    q = np.clip(u*u+v*v, 0, 1); return np.stack([u*RX*r, v*RY*r, .046*np.sqrt(1-q*.94)*np.ones_like(u)], -1)
def place(p): R = rot(-.04, YAW, 0); return p @ R.T + C
class M:
    def __init__(s): s.P=[]; s.F=[]; s.Z=[]; s.S=[]; s.n=0
    def add(s, p, f, z, sh=None): p=np.asarray(p,float); s.P.append(p); s.F.append(np.asarray(f)+s.n); s.Z.append(np.full(len(p),z)); s.S.append(np.ones(len(p)) if sh is None else np.asarray(sh,float)); s.n+=len(p)
    def grid(s, pts, z, sh=None, tube=False): # pts (a,b,3); mặt cong phải quay ra trước, ống phải quay ra ngoài
        a,b=pts.shape[:2]; i=np.arange(a*b).reshape(a,b); q=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4); V=pts.reshape(-1,3); T=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); nn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); out=(V[T].mean(1)-np.broadcast_to(pts.mean(0),pts.shape).reshape(-1,3)[T].mean(1)) if tube else np.array([[.3,0,1.]]); T=T if (nn*out).sum()>0 else T[:,::-1]; s.add(V, T, z, None if sh is None else np.broadcast_to(sh,(a,b)).ravel())
def build(lod=0):
    n = (44,20,12)[lod]; m = M(); th = np.linspace(0, 2*np.pi, n+1); c, s_ = np.cos(th), np.sin(th); kx, ky, ox = .8, .93, -.05
    def ringset(rs, fz, z, sh): m.grid(np.stack([place(fz(ox+kx*r*c, -.03+ky*r*s_, r)) for r in rs]), z, sh)
    # lòng trắng: từ viền mống mắt ra mép
    rs=np.linspace(0,1,(5,3,2)[lod]); W=[]
    for t in rs: W.append(place(dome((ox+kx*c)*(1-t)+c*t, (-.03+ky*s_)*(1-t)+s_*t)))
    m.grid(np.stack(W), EYEW, np.stack([1-.3*np.clip(s_,0,1)*(.4+.6*t) for t in rs]))
    def bowl(u, v, r): p=dome(u,v); p[...,2]-=.03*(1-r**2.2)+(.004 if r<1 else 0); return p
    ringset(np.linspace(1,.86,2), bowl, IRO, None); g=lambda r: .55+.75*np.clip(-s_*r*.6+.35,0,1)
    R=np.linspace(.86,.45,(4,2,2)[lod]); ringset(R, bowl, IRI, np.stack([g(r) for r in R])); R=np.linspace(.45,0,2); ringset(R, bowl, PUP, None)
    for (u,v,rx,ry) in ((.18,.42,.024,.029),(-.3,-.42,.012,.014)):                                              # đốm sáng
        k=(12,8,6)[lod]; a=np.linspace(0,2*np.pi,k+1); b=place(dome(np.array(u),np.array(v))+[0,0,.004]); L=[place(dome(np.array(u),np.array(v))+np.stack([q*rx*np.cos(a),q*ry*np.sin(a),.006*np.sqrt(1-q*q)*np.ones_like(a)],-1)) for q in (1,.6,0)]; m.grid(np.stack(L), GLINT)
    # mi trên: dải dày dần về đuôi mắt, vểnh nhẹ
    k=(16,9,6)[lod]; a=np.linspace(2.95,-.12,k); w=.0035+.0115*np.sin(np.linspace(0,np.pi,k))**.8*np.linspace(.75,1.2,k); flick=np.clip(np.linspace(-2.2,1,k),0,1)**2; base=dome(np.cos(a),np.sin(a)); base[:,0]+=flick*.03; base[:,1]+=flick*.02; ring_=[]
    for j in np.linspace(0,2*np.pi,(9,7,5)[lod]): d=np.stack([np.cos(a)*np.cos(j)*w, np.sin(a)*np.cos(j)*w, np.sin(j)*w*.9+.024],-1); ring_.append(place(base+d+np.stack([0*a,.006+0*a,0*a],-1)))
    m.grid(np.stack(ring_), LASH, None, True)
    # mí nhắm (LID): vỏ da phủ kín mắt, mép dưới là đường mi; trong game co lại ở trên khi mở mắt
    R=np.linspace(1.06,0,(6,4,3)[lod]); m.grid(np.stack([place(dome(np.minimum(r,1)*c,np.minimum(r,1)*s_,1.05)+[0,0,.012]) for r in R]), LID)
    a=np.linspace(np.pi+.25,2*np.pi-.25,k); base=dome(np.cos(a)*.98,np.sin(a)*.72,1.05)+[0,0,.016]; w=.011*np.sin(np.linspace(.15,np.pi-.15,k))**.5
    m.grid(np.stack([place(base+np.stack([0*w,np.cos(j)*w,np.sin(j)*w],-1)) for j in np.linspace(0,2*np.pi,(7,5,4)[lod])]), LID+100, None, True)
    P=np.concatenate(m.P); F=np.concatenate(m.F); Z=np.concatenate(m.Z); S=np.concatenate(m.S); fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); return P,F,Z,S
def full(lod=0, lid=False):
    P,F,Z,S=build(lod); keep=np.ones(len(F),bool) if lid else (Z[F[:,0]]%100!=LID); F=F[keep]; Z=np.where(Z>=100,LASH,Z); Q=P*[-1,1,1]; return np.concatenate([P,Q]),np.concatenate([F,F[:,::-1]+len(P)]),None,np.concatenate([Z,Z]).astype(int),np.concatenate([S,S])
parts=__import__('parts'); parts.P['eyes']=(lambda q: full(0),0,0,0,'head',0)
@part('brow', (-.4,.02,.1), (.4,.3,.56), 'head', (360,120,50), .006)
def brow(s): s.tube([(.085,.122,.402),(.155,.147,.388),(.238,.127,.336)],[.009,.0135,.005],m=HAIR,k=.004,mirror=True,flat=((.35,.1,.93),.6))
