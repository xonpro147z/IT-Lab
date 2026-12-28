# Bộ nặn khối mềm (trường khoảng cách) cho nhân vật. Trục như trong game: x ngang, y lên, z ra trước; đơn vị mét.
# Mỗi khối mang một mã vùng màu m; k là độ hoà mềm vào phần đã có. Chỉ tính trong hộp quanh khối nên lưới mịn vẫn nhanh.
import numpy as np
from skimage.measure import marching_cubes
SKIN, TOP, TRIM, BOT, BOTD, SHOE, SOLE, ACC, HAIR, RED, WHITE, INK, GOLD = range(13)
def rot(rx=0, ry=0, rz=0):
    c, s = np.cos, np.sin; X = np.array([[1,0,0],[0,c(rx),-s(rx)],[0,s(rx),c(rx)]]); Y = np.array([[c(ry),0,s(ry)],[0,1,0],[-s(ry),0,c(ry)]]); Z = np.array([[c(rz),-s(rz),0],[s(rz),c(rz),0],[0,0,1]]); return Y @ X @ Z
class Sculpt:
    def __init__(s, lo, hi, h=.008):
        s.h = h; s.lo = np.array(lo, np.float32); s.n = np.ceil((np.array(hi) - s.lo) / h).astype(int) + 1; s.d = np.full(s.n, 9., np.float32); s.m = np.zeros(s.n, np.uint8)
    def _win(s, lo, hi, pad):
        a = np.clip(((np.array(lo) - pad - s.lo) / s.h).astype(int), 0, s.n); b = np.clip(((np.array(hi) + pad - s.lo) / s.h).astype(int) + 2, 0, s.n)
        sl = tuple(slice(p, q) for p, q in zip(a, b)); g = np.meshgrid(*[s.lo[i] + s.h * np.arange(a[i], b[i], dtype=np.float32) for i in range(3)], indexing='ij', sparse=True); return sl, g
    def _mix(s, sl, d, m, k, op):
        D = s.d[sl]; k = max(k, 1e-4)
        if op == 'add': t = np.clip(.5 + .5 * (D - d) / k, 0, 1); s.m[sl] = np.where(t > .5, m, s.m[sl]); s.d[sl] = D * (1 - t) + d * t - k * t * (1 - t)
        elif op == 'sub': t = np.clip(.5 - .5 * (D + d) / k, 0, 1); s.d[sl] = D * (1 - t) - d * t + k * t * (1 - t)
        elif op == 'paint': s.m[sl] = np.where(d < 0, m, s.m[sl])
    def _each(s, f, mirror):
        f(1)
        if mirror: f(-1)
    # khối bầu dục tâm c, bán kính r, xoay R=(rx,ry,rz) rad; e>2 thì vuông dần như hộp bo
    def ell(s, c, r, m=SKIN, k=.03, R=(0,0,0), e=2., op='add', mirror=False):
        def f(sg):
            cc = np.array(c, np.float32) * [sg,1,1]; M = rot(R[0], R[1]*sg, R[2]*sg); ext = np.abs(M) @ np.array(r); sl, (x,y,z) = s._win(cc-ext, cc+ext, k*max(r)/min(r)*1.3 + 3*s.h); p = [x-cc[0], y-cc[1], z-cc[2]]
            q = [np.abs(M[0,i]*p[0] + M[1,i]*p[1] + M[2,i]*p[2]) / r[i] for i in range(3)]; n = (q[0]**e + q[1]**e + q[2]**e) ** (1/e); s._mix(sl, ((n - 1) * min(r)).astype(np.float32), m, k, op)
        s._each(f, mirror)
    # ống nối các điểm pts, bán kính rs tại từng điểm; flat=(phương, hệ số) bóp dẹt theo phương đó
    def tube(s, pts, rs, m=SKIN, k=.03, op='add', mirror=False, flat=None, smooth=14):
        P = np.array(pts, float); rs = np.broadcast_to(np.array(rs, float), (len(P),)).copy()
        if smooth and len(P) > 2:
            t = np.linspace(0, len(P)-1, (len(P)-1)*smooth+1); Q = np.concatenate([2*P[:1]-P[1:2], P, 2*P[-1:]-P[-2:-1]]); i = np.minimum(t.astype(int), len(P)-2); u = (t-i)[:,None]; a,b,c_,d = Q[i],Q[i+1],Q[i+2],Q[i+3]
            rs = np.interp(t, range(len(P)), rs); P = .5*(2*b+(c_-a)*u+(2*a-5*b+4*c_-d)*u*u+(3*b-a-3*c_+d)*u**3)
        def f(sg):
            V = P * [sg,1,1]; sl, (x,y,z) = s._win(V.min(0)-rs.max(), V.max(0)+rs.max(), k + 3*s.h); D = None; fl = None
            if flat: fl = np.array(flat[0], float)*[sg,1,1]; fl /= np.linalg.norm(fl)
            for i in range(len(V)-1):
                a, b = V[i], V[i+1]; ab = b-a; L = ab@ab + 1e-9; px,py,pz = x-a[0],y-a[1],z-a[2]; t = np.clip((px*ab[0]+py*ab[1]+pz*ab[2])/L,0,1); X,Y,Z = px-t*ab[0],py-t*ab[1],pz-t*ab[2]; q = X*X+Y*Y+Z*Z
                if fl is not None: w = X*fl[0]+Y*fl[1]+Z*fl[2]; q = q + w*w*(1/flat[1]**2-1)
                dd = np.sqrt(q) - (rs[i]+(rs[i+1]-rs[i])*t); D = dd if D is None else np.minimum(D, dd)
            s._mix(sl, D.astype(np.float32) * (flat[1] if flat else 1), m, k, op)
        s._each(f, mirror)
    # hộp bo góc: h = nửa kích thước, r = bán kính bo
    def box(s, c, h, r=.02, m=SKIN, k=.01, R=(0,0,0), op='add', mirror=False):
        def f(sg):
            cc = np.array(c, float)*[sg,1,1]; M = rot(R[0], R[1]*sg, R[2]*sg); ext = np.abs(M) @ np.array(h); sl,(x,y,z) = s._win(cc-ext, cc+ext, k+3*s.h); p=[x-cc[0],y-cc[1],z-cc[2]]
            q = [np.abs(M[0,i]*p[0]+M[1,i]*p[1]+M[2,i]*p[2])-(h[i]-r) for i in range(3)]; o = np.sqrt(sum(np.maximum(v,0)**2 for v in q)); s._mix(sl, (o+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r).astype(np.float32), m, k, op)
        s._each(f, mirror)
    # hàm tự do: f(x,y,z,d) trả về d mới; mask(x,y,z,d) tô vùng m
    def warp(s, f): _, (x,y,z) = s._win(s.lo, s.lo+s.h*(s.n-1), 0); s.d = f(x,y,z,s.d).astype(np.float32)
    def paint(s, f, m): _, (x,y,z) = s._win(s.lo, s.lo+s.h*(s.n-1), 0); s.m = np.where(f(x,y,z,s.d), m, s.m).astype(np.uint8)
    def at(s, P, a, order=1):
        from scipy.ndimage import map_coordinates; return map_coordinates(a, ((P-s.lo)/s.h).T, order=order, mode='nearest')
    # lưới + vùng màu + độ tối khe (đo ngay trên trường khoảng cách)
    def mesh(s):
        v, f, n, _ = marching_cubes(s.d, 0); g = np.stack(np.gradient(s.d, s.h), -1); P = v*s.h + s.lo; N = np.stack([s.at(P, g[...,i]) for i in range(3)], 1); N /= np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        ao = np.ones(len(P)); 
        for r in (.02,.045,.09): ao -= .9*np.clip(r - s.at(P+N*r, s.d), 0, r)/r*.33
        z = s.at(P + 0*N - N*s.h*.5, s.m, 0).astype(np.uint8); return P.astype(np.float32), f.astype(np.int32), N.astype(np.float32), z, np.clip(ao,.35,1).astype(np.float32)
