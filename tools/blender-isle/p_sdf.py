# SDF rùa -> lưới; trục: x = trước (đầu), z = lên
import numpy as np
from skimage.measure import marching_cubes
h=.4
X=np.arange(-52,71,h,dtype=np.float32);Y=np.arange(-58,58,h,dtype=np.float32);Z=np.arange(-20,14,h,dtype=np.float32)
x,y,z=np.meshgrid(X,Y,Z,indexing='ij'); y=np.abs(y)
def smin(a,b,k): t=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-t)+a*t-k*t*(1-t)
def ell(cx,cy,cz,rx,ry,rz):
    px,py,pz=(x-cx)/rx,(y-cy)/ry,(z-cz)/rz; k0=np.sqrt(px*px+py*py+pz*pz); k1=np.sqrt((px/rx)**2+(py/ry)**2+(pz/rz)**2)+1e-6; return k0*(k0-1)/k1
def cap(a,b,ra,rb):
    a=np.array(a,np.float32);b=np.array(b,np.float32);d=b-a
    t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1); return np.sqrt((x-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
# mai: vành dốc + mặt phẳng trên
shell=ell(0,0,-4,42,34,14); shell=np.maximum(shell,z-0.0)
ang=np.arctan2(y/34,x/42); n=22; seg=(ang/(2*np.pi)*n)
gro=np.abs((seg-np.floor(seg))-.5)*2          # 1 ở khe giữa hai tấm
rr=np.sqrt((x/42)**2+(y/34)**2)
shell+= .9*np.clip((gro-.9)/.1,0,1)*(rr>.6)*(z<1)          # khe tấm mai
belly=ell(0,0,-9,36,27,9)
# cổ + đầu
neck=smin(cap((16,0,-9),(34,0,-7),7.6,7.4),cap((33,0,-7),(48,0,-.5),7.4,6.2),1.5)
head=ell(54,0,2.6,10.5,8.4,7.4); head=smin(head,ell(61.5,0,.4,5.6,5.6,4.7),3.2)
head=smin(head,ell(65.2,0,-.9,2.3,2.7,3.0),1.6)          # mỏ
head=smin(head,ell(55.5,5.6,-1.2,5,3.2,3.2),2.5)          # má
head=smin(head,ell(57.2,6.2,6.9,3.5,1.7,1.25),1.3)         # mí trên
q=np.sqrt((x-57.4)**2+(y-7.1)**2+(z-4.1)**2)-2.35; head=np.maximum(head,-q)   # hốc mắt
mouth=np.abs(z-(-1.9+.022*(x-62)**2))-.2; head=np.where(x>55,np.maximum(head,-np.maximum(mouth,-(head+.8))),head)
body=smin(neck,head,4)
# chân chèo: chuỗi đĩa dẹt cong
def flip(P,W,T):
    d=None
    for i in range(len(P)-1):
        for t in np.linspace(0,1,7)[:-1]:
            c=np.array(P[i])*(1-t)+np.array(P[i+1])*t; w=W[i]*(1-t)+W[i+1]*t; th=T[i]*(1-t)+T[i+1]*t
            dr=np.array(P[i+1])-np.array(P[i]); a=np.arctan2(dr[1],dr[0]); ca,sa=np.cos(a),np.sin(a)
            u=(x-c[0])*ca+(y-c[1])*sa; v=-(x-c[0])*sa+(y-c[1])*ca
            k=np.sqrt((u/w)**2+(v/w)**2+((z-c[2])/th)**2); e=(k-1)*th
            d=e if d is None else smin(d,e,.8)
    return d
f1=flip([(27,24,-7),(31,34,-6),(27,45,-6.5),(17,55,-8.5)],[6.5,7.2,6,2.2],[3.4,2.2,1.6,.8])
f2=flip([(-27,20,-8),(-36,28,-8.5),(-45,34,-10)],[5.5,5.2,2.4],[2.8,1.8,.9])
d=np.minimum(np.minimum(body,f1),f2)
v,f,_,_=marching_cubes(d,0,spacing=(h,)*3); v+=np.array([X[0],Y[0],Z[0]])
np.savez('parts/raw.npz',v=v.astype(np.float32),f=f.astype(np.int32)); print(v.shape,f.shape,v.min(0),v.max(0))
