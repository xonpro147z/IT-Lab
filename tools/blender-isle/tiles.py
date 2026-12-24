import numpy as np, math
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as gf, zoom
from layout import *
T='tex/'; rng=np.random.default_rng(5)
L=lambda n,s=1024:np.asarray(Image.open(T+n+'_diff.jpg').convert('RGB').resize((s,s),3),np.float32)/255
c=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.
def tint(n,a,b,k=1.,s=512,keep=.25):   # giữ chi tiết ảnh thật, đổi màu theo bảng màu đảo
    t=L(n,s); l=t.mean(-1); l=l-gf(l,s/8,mode='wrap')+.5; l=np.clip((l-.5)*k*2.2+.5,0,1)[...,None]; o=c(a)*(1-l)+c(b)*l; d=t-t.mean(-1,keepdims=True); return np.clip(o+d*keep,0,1)
sv=lambda a,n,q=88:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(T+n,quality=q)
def nr(n,s=512): Image.open(T+n+'_nor_gl.jpg').resize((s,s),3).save(T+n+'_N.jpg',quality=88)
G=tint('grass','#4c7526','#a9c455',1.1,1024,.15); PV=tint('pave','#8d7c63','#efe0c2',.8,1024,.15); S=tint('soil','#4a3020','#8a5e3c',1,1024)
sv(tint('plas','#d9d0bd','#fffaf0',.8),'plas_C.jpg');sv(tint('rock','#5b5747','#b9ad92',1.),'rock_C.jpg');sv(tint('wood','#5e3a20','#a9713f',1.1),'wood_C.jpg');sv(tint('stone','#8f846e','#e6dac0',1.),'stone_C.jpg')
for n in['plas','rock','wood','stone']: nr(n)
# ---- mặt đất: cỏ + đường lát + đất vườn
R=2048; X,Y=np.meshgrid(np.linspace(-42,42,R),np.linspace(34,-34,R)); X=X.astype(np.float32);Y=Y.astype(np.float32)
def tile(t,m): u=((X/m)%1*1023).astype(int);v=((Y/m)%1*1023).astype(int); return t[v,u]
def ns(k): a=gf(rng.random((k,k)),1); a=(a-a.min())/np.ptp(a); return zoom(a,R/k,order=1)[:R,:R]
n1,n2=ns(24),ns(160); ss=lambda a,b,t:(lambda u:u*u*(3-2*u))(np.clip((t-a)/(b-a),0,1))
D=np.full(X.shape,99,np.float32)
for P in PATHS:
    for (ax,ay),(bx,by) in zip(P,P[1:]):
        dx,dy=bx-ax,by-ay; t=np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy),0,1); D=np.minimum(D,np.hypot(X-ax-t*dx,Y-ay-t*dy)-1.35)
D=np.minimum(D,np.hypot(X-PLAZA[0],Y-PLAZA[1])-PLAZA[2]); D=np.minimum(D,np.hypot(X-SCHOOL[0],Y-SCHOOL[1])-9.6); D=np.minimum(D,np.hypot(X-ARENA[0],Y-ARENA[1])-ARENA[2]-1.2); D=np.minimum(D,np.maximum(np.abs(X-SHOP[0]-.3)-7.5,np.abs(Y-SHOP[1])-6))
for t in TOWERS: D=np.minimum(D,np.hypot(X-t[0],Y-t[1])-t[2]-1)
g=tile(G,7)*(.78+.42*n1[...,None])*(.9+.2*n2[...,None]); g=g*(1-.25*ss(.6,.9,n1)[...,None])+np.array([.75,.72,.3])*.25*ss(.6,.9,n1)[...,None]
p=tile(PV,4.2); q=np.hypot(X-PLAZA[0],Y-PLAZA[1]); an=np.arctan2(Y-PLAZA[1],X-PLAZA[0])
star=(q>2.7)&(q<6.3)&(np.abs(((an/(2*np.pi)*12)%1)-.5)*2>.18+.82*(q-2.7)/3.6); ring=(np.abs(q-6.45)<.14)|(np.abs(q-2.6)<.12); p=np.where(((star|ring)&(q<6.7))[...,None],p*np.array([.80,.55,.36])*1.1,p)
e=(D+(n2-.5)*.9)[...,None]; w=ss(.12,-.12,e); O=g*(1-w)+p*w; O*=1-.38*np.exp(-((e-.15)/.35)**2)
O=np.concatenate([O],-1); sv(O,'ground_C.jpg',86); np.save('pathD.npy',D[::8,::8]); sv(np.repeat((.95-.3*w),3,-1)*[0,1,0]+[1,0,0],'ground_R.jpg')
Nn=lambda n:np.asarray(Image.open(T+n+'_nor_gl.jpg').convert('RGB'),np.float32)/255
sv(tile(Nn('grass'),7)*(1-w)+tile(Nn('pave'),4.2)*w,'ground_N.jpg',84)
# ---- cụm lá
def leaves(n,s,cnt,ln,wd,pal,rad):
    K=3; im=Image.new('RGBA',(s*K,s*K),(70,100,35,0)); d=ImageDraw.Draw(im); 
    for i in range(cnt):
        r=rad*math.sqrt((cnt-i)/cnt)*rng.uniform(.75,1); a=rng.uniform(0,6.283); x=s*K*(.5+r*math.cos(a)*.5); y=s*K*(.5+r*math.sin(a)*.5); b=a+rng.uniform(-.7,.7); l=ln*s*K*rng.uniform(.8,1.2); w=l*wd
        k=i/cnt; col=np.array(pal[0])*(1-k)+np.array(pal[1])*k; col=col*rng.uniform(.88,1.1); f=tuple(int(min(255,v)) for v in col)+(255,)
        pt=lambda t,o:(x+math.cos(b)*l*t-math.sin(b)*o,y+math.sin(b)*l*t+math.cos(b)*o)
        up=[pt(t/10,w*math.sin(math.pi*(t/10)**.8)) for t in range(11)]; dn=[pt(t/10,-w*math.sin(math.pi*(t/10)**.8)) for t in range(10,-1,-1)]
        d.polygon(up+dn,fill=f); d.polygon(up+[pt(1,0),pt(0,0)],fill=tuple(int(v*.88) for v in f[:3])+(255,)); d.line([pt(0,0),pt(.95,0)],fill=tuple(min(255,int(v*1.18)) for v in f[:3])+(255,),width=K)
    im=im.resize((s,s),1); a=np.asarray(im).copy(); m=a[...,3]>8; bg=a[m][:,:3].mean(0); a[~m,:3]=bg; Image.fromarray(a).save(T+n)
leaves('leaf.png',512,190,.15,.24,((70,98,34),(168,196,80)),.74)
def frond():
    K=3;W,H=256*K,512*K; im=Image.new('RGBA',(W,H),(90,130,50,0)); d=ImageDraw.Draw(im)
    for i in range(34):
        t=i/34; y=H*(.97-.92*t); l=W*.47*math.sin(math.pi*(.12+.84*t))**.6
        for s in(-1,1):
            k=rng.uniform(.85,1.12); c0=(int(98*k),int(148*k),int(52*k),255); x1=W/2+s*l; y1=y-l*.62; w=H*.0075
            d.polygon([(W/2,y+w),(W/2+s*l*.5,y-l*.24+w),(x1,y1),(W/2+s*l*.5,y-l*.38-w*.3),(W/2,y-w)],fill=c0); d.line([(W/2,y),(x1,y1)],fill=(150,185,80,255),width=2)
    d.line([(W/2,H*.99),(W/2,H*.05)],fill=(176,170,90,255),width=6*K//2); im=im.resize((256,512),1); a=np.asarray(im).copy(); m=a[...,3]>8; a[~m,:3]=(98,145,52); Image.fromarray(a).save(T+'frond.png')
frond()
# ---- mái trống đồng (nhìn từ trên)
s=1024; u,v=np.meshgrid(np.linspace(-1,1,s),np.linspace(1,-1,s)); q=np.hypot(u,v); a=np.arctan2(v,u); line=lambda d,w:1-ss(w*.7,w*1.15,np.abs(d)); tr=lambda k:np.abs(((a/(2*np.pi)*k)%1)-.5)*2
m=np.zeros_like(q)
for r,w in[(.30,.006),(.33,.004),(.44,.004),(.47,.006),(.62,.006),(.65,.004),(.78,.004),(.81,.006),(.93,.008),(.97,.006)]: m=np.maximum(m,line(q-r,w))
m=np.maximum(m,(q<.28)*(1-ss(0,.06,q/.28-(.32+.68*np.clip(tr(14)*1.7-.7,0,1)))))
def band(r0,r1,k): t=(q-r0)/(r1-r0); return ((t>0)&(t<1))*(1-ss(0,.12,t-tr(k)))
m=np.maximum(m,band(.35,.42,56)); m=np.maximum(m,band(.83,.91,96))
# vành chấm + vành mạch điện
t=((a/(2*np.pi)*60)%1-.5)*2*np.pi/60*.5*q*2; m=np.maximum(m,1-ss(.010,.014,np.hypot(t,q-.715))); m=np.maximum(m,line(np.hypot(t,q-.715)-.022,.004))
f=(a/(2*np.pi)*20)%1; st=np.where(f<.5,.515,.575); m=np.maximum(m,line(q-st,.0055)*(q>.48)*(q<.61)); m=np.maximum(m,((np.abs(q-.545)<.03))*(1-ss(.0045,.0075,np.minimum(np.abs(f-.5),np.minimum(f,1-f))*2*np.pi/20*q))); 
n=ns(48)[:s,:s]*.6+ns(200)[:s,:s]*.4
base=c('#6d4a2a')*(1-n[...,None])+c('#a5713c')*n[...,None]; pat=ss(.62,.8,n)[...,None]*.45; base=base*(1-pat)+c('#5f8f7c')*pat; o=base*(1-m[...,None])+c('#f3bf78')*m[...,None]; sv(o,'dome_C.jpg',90)
h=gf(m,1.)*1.; nx,ny=-np.gradient(h,axis=1)*2.4,np.gradient(h,axis=0)*2.4; l=np.sqrt(nx**2+ny**2+1); sv(np.stack([nx/l,ny/l,1/l],-1)*.5+.5,'dome_N.jpg',90)
# ---- pin mặt trời
s=256; y,x=np.mgrid[0:s,0:s]; o=np.ones((s,s,3))*c('#1d4f9a')+(x+y)[...,None]/s*.10; o[(x%64<3)|(y%64<3)]=c('#c9dcec'); o[(x%16==8)]=o[(x%16==8)]*.7+.25; sv(np.clip(o*1.35,0,1),'solar.png'); sv(tint('wood','#5a4a3a','#a08a6c',1.1),'bark_C.jpg')
from PIL import ImageFilter
y,x=np.mgrid[0:256,0:256]/256.
pt=rng.random((26,2)); d=np.sort(np.stack([np.hypot(*[(np.abs(q-p)-np.round(np.abs(q-p))) for q,p in((x,a),(y,b))]) for a,b in pt]),0); k=np.clip(1-(d[1]-d[0])/.05,0,1)[...,None]; sv(c('#2fa9bd')*(1-k*.55)+np.array([.9,1,1])*k*.55,'pool.png')
def tuft(n,fl):
    K=3;s=256*K; im=Image.new('RGBA',(s,s),(120,160,60,0)); d=ImageDraw.Draw(im)
    for i in range(34):
        b=s*rng.uniform(.3,.7); t=b+s*rng.uniform(-.3,.3); h=s*rng.uniform(.45,.9 if not fl else .7); w=s*.014; k=rng.uniform(.8,1.15); m=((b+t)/2-(t-b)*.15,s-h*.55); d.polygon([(b-w,s),(m[0]-w*.8,m[1]),(t,s-h),(m[0]+w*.8,m[1]),(b+w,s)],fill=(int(112*k),int(158*k),int(56*k),255))
    if fl:
        for i in range(9):
            X0,Y0=s*rng.uniform(.18,.82),s*rng.uniform(.12,.5); R=s*.055
            for j in range(6): a=j*1.047; d.ellipse((X0+R*math.cos(a)-R*.7,Y0+R*math.sin(a)-R*.7,X0+R*math.cos(a)+R*.7,Y0+R*math.sin(a)+R*.7),fill=(255,255,255,255) )
            d.ellipse((X0-R*.55,Y0-R*.55,X0+R*.55,Y0+R*.55),fill=(255,205,70,255))
    im=im.resize((256,256),1); a=np.asarray(im).copy(); m=a[...,3]>8; a[~m,:3]=(120,160,60); Image.fromarray(a).save(T+n)
tuft('grass.png',0); tuft('flower.png',1)
