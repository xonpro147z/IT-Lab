# 2 tấm mai (A có trống lớn, B có trống nhỏ) lặp quanh đảo: u dọc vành, v từ mép cỏ (1) ra nước (0)
import numpy as np
from scipy.ndimage import gaussian_filter as gf, zoom
from PIL import Image
W,H=2048,768; PW,PH=13.4,10.0; rng=np.random.default_rng(8)
X,Y=np.meshgrid(np.linspace(0,2*PW,W,endpoint=False),np.linspace(PH,0,H)); u=(X%PW)-PW/2; v=Y-PH/2; even=X<PW
ss=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1)); line=lambda d,w:1-ss(w*.75,w*1.1,np.abs(d))
def ns(kx,ky):
    a=gf(rng.random((ky,kx)),.9,mode='wrap'); a=(a-a.min())/np.ptp(a); a=np.pad(a,((0,1),(0,1)),mode='wrap'); r=zoom(a,((H)/(ky)+.02,(W)/(kx)+.02),order=1); return r[:H,:W]
n1,n2,n3=ns(16,6),ns(64,24),ns(320,120)
def drum(u,v,r):
    q=np.hypot(u,v)/r; a=np.arctan2(v,u); w=.026; m=np.maximum.reduce([line(q-1,w*1.6),line(q-.86,w),line(q-.52,w),line(q-.44,w*.8)])
    k=np.abs(((a/(2*np.pi)*12)%1)-.5)*2; m=np.maximum(m,(q<.40)*(1-ss(0,.12,q/.40-(.36+.64*np.clip(k*1.6-.6,0,1))))); k2=np.abs(((a/(2*np.pi)*40)%1)-.5)*2; m=np.maximum(m,((q>.57)&(q<.80))*(1-ss(0,.15,(q-.57)/.23-k2))); return m*(q<1.06)
hw,hh=PW/2-.9,PH/2-.7; box=np.maximum(np.abs(u)-hw,np.abs(v)-hh); inn=box<-.3; m=line(box,.17); R=3.3; q=np.hypot(u,v)
tr=np.zeros_like(u)
for y0,x0 in((3.1,1.6),(1.7,3.2),(-1.7,3.2),(-3.1,1.6)): tr=np.maximum(tr,line(v-y0,.12)*(np.abs(u)>x0)*(np.abs(u)<hw-.8)); tr=np.maximum(tr,1-ss(.3,.4,np.hypot(np.abs(u)-(hw-.8),v-y0)))
tr=np.maximum(tr,line(np.abs(u)-(hw-.8),.12)*(np.abs(v)<3.1)); tr*=q>R*1.06
B=np.maximum.reduce([drum(u,v,2.1),line(np.maximum(np.abs(u)-2.8,np.abs(v)-2.8),.13),line(np.abs(u)+np.abs(v)-5.8,.13)*(np.abs(v)<4)])
cop=np.clip(np.maximum(m,np.where(even,np.maximum(drum(u,v,R),tr),B)*inn),0,1); seam=ss(PW/2-.45,PW/2-.12,np.abs(u))
moss=np.clip(ss(PH-2.2,PH-.3,Y+(n2-.5)*3)+ss(.60,.74,n2*.6+n1*.4)*.9+seam*ss(.35,.6,n2)*.8,0,1)*(1-cop*.55)
c=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.; mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]; one=np.ones(3)
C=mix(c('#336860')*one,c('#649678'),ss(.3,.7,n1)); C=mix(C,c('#7a6a45'),ss(.6,.8,n2)*.4); C=mix(C,mix(c('#b8743c')*one,c('#f0b878'),n3),cop); C=mix(C,c('#1c332f'),np.clip(seam*.75+inn*(1-ss(0,.35,np.abs(cop-.5)*2))*.35,0,1)); C=mix(C,mix(c('#4c7327')*one,c('#93b04a'),ss(.3,.75,n3)),moss); C=mix(C,c('#20433f'),ss(1.6,0,Y)*.6); C*=(.9+.2*n3[...,None])
h=gf(cop*.17-seam*.5+moss*(.1+.3*n3)+(n3-.5)*.08+(n2-.5)*.15,.8); d=2*PW/W; nx=-np.gradient(h,axis=1)/d*.9; ny=np.gradient(h,axis=0)/(PH/H)*.9; l=np.sqrt(nx*nx+ny*ny+1)
sv=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save('tex/'+n,quality=88)
sv(C,'ring_C.jpg'); sv(np.stack([nx/l,ny/l,1/l],-1)*.5+.5,'ring_N.jpg')
for k,s in(('c',2048),('n',1024)): Image.open(f'tex/turtle_{k}.png').resize((s,s),3).save(f'tex/tk_{k}.jpg',quality=86)
# sân quảng trường: cắt từ ảnh mặt đất, vẽ lại độ phân giải cao
P=np.asarray(Image.open('tex/pave_diff.jpg').convert('RGB'),np.float32)/255; lum=P.mean(-1); lum=lum-gf(lum,128,mode='wrap')+.5; t=np.clip((lum-.5)*1.7+.5,0,1)[...,None]; pv=c('#8d7c63')*(1-t)+c('#efe0c2')*t
sv(pv,'pave_C.jpg'); S=1024; x,y=np.meshgrid(np.linspace(-7,7,S),np.linspace(7,-7,S)); f=pv[((y/4.2)%1*1023).astype(int),((x/4.2)%1*1023).astype(int)]; r=np.hypot(x,y); a=np.arctan2(y,x)
st=((r>2.9)&(r<6.4)&(np.abs(((a/(2*np.pi)*12)%1)-.5)*2>.18+.82*(r-2.9)/3.5))|(np.abs(r-6.6)<.13)|(np.abs(r-2.8)<.1); sv(np.where(st[...,None],f*np.array([.88,.56,.34])*1.1,f),'plaza.jpg')
g=np.asarray(Image.open('tex/grass_diff.jpg').convert('L').resize((512,512),3),np.float32)/255; g=g-gf(g,60,mode='wrap')+.5; sv(np.repeat(np.clip((g-.5)*1.5+.5,0,1)[...,None],3,-1),'grass_D.jpg')
g=np.asarray(Image.open('tex/plas_diff.jpg').convert('L').resize((512,512),3),np.float32)/255; w=np.asarray(Image.open('tex/rock_diff.jpg').convert('L').resize((512,512),3),np.float32)/255; g=(g-gf(g,40,mode='wrap'))*2.2+(w-gf(w,40,mode='wrap'))*.55+.5; sv(np.repeat(np.clip(g,0,1)[...,None],3,-1),'grain.jpg')
