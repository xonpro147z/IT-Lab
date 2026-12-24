# Rùa Đồng bé và đảo nổi nhỏ cho ảnh trang chủ. Ghi parts/home.npz
import os,numpy as np
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'animals_sdf.py')).read(); exec(src[:src.index('W,PK,HO,DK=')])
def noise(s,f,p=0): return (np.sin(s.x*f+1.3+p)*np.cos(s.y*f*1.1+.4+p)+np.sin(s.z*f*1.2+s.x*f*.6+p)*np.cos(s.y*f*.7-s.x*f*.3+2.1))*.5
def blend(s,m,col): m=np.clip(m,0,1)[...,None]; s.c=s.c*(1-m)+hexc(col)*m
SK,SK2,CR='#62c9ae','#2f9a93','#ffeecb'
s=F((-20,-22,-8),(20,16,7.5),.17)
s.ell((0,0,-.6),(10.6,11.4,5.2),'#c98a5a',.1); s.d=np.maximum(s.d,s.z+.1); an=np.arctan2(s.y/11.4,s.x/10.6); blend(s,(-s.z-3.3)*1.5,CR)
q=np.abs(((an/np.pi*11)%1)-.5); s.paint((q>.44)&(s.z>-3.4),'#8a4f3a')
r=np.hypot(s.x/11.0,s.y/11.8); rim=np.sqrt(((r-1)*11.2)**2+((s.z+.35)*1.05)**2)-1.15+.16*(q>.42); s.add(rim.astype(np.float32),'#f0b45c',.25,sharp=True); rm=(np.abs(rim)<.5)&(s.z>-1.9); s.paint(rm&(q>.42),'#b5703f'); s.c=np.where((rm&(((an/np.pi*11)//1)%2==0)&(q<=.42))[...,None],hexc('#ffd789'),s.c)
s.cap((0,-9.2,-2.4),(0,-12.8,.2),2.7,2.3,SK,.9); s.ell((0,-14.7,1.9),(3.35,3.2,2.95),SK,.8); s.ell((0,-16.95,1.0),(2.35,1.55,1.5),SK,.9); s.ell((1.65,-15.8,.55),(1.5,1.4,1.2),SK,.7); s.ell((.48,-18.42,1.62),(.15,.18,.21),SK2,.05)
for i,(x,y,z,a,b,c) in enumerate(((9.0,-7.4,-2.3,3.2,2.7,1.3),(11.8,-9.0,-2.6,3.2,2.5,1.05),(14.6,-9.8,-3.0,2.8,2.0,.85),(16.6,-9.4,-3.2,1.9,1.4,.65),(7.6,8.6,-2.4,2.6,2.4,1.2),(9.6,10.9,-2.8,2.5,2.0,.9))): s.ell((x,y,z),(a,b,c),SK,.9)
s.cap((0,10.8,-2),(0,14.0,-2.8),1.3,.3,SK,.8)
sk=(r>1.03)|(s.z<-3); g=((s.c-hexc(SK))**2).sum(-1)<.02; n=noise(s,1.05); s.c=np.where((g&(n>.28))[...,None],hexc('#8fe0bd'),s.c); blend(s,g*(-s.z-1.0-.0*r)*.35,CR); blend(s,g*(s.z-3.6)*.45,SK2)
bl=1.3-np.hypot((np.abs(s.x)-2.35)/.72,(s.z-.72)/.44); blend(s,bl*1.6*(s.y<-15)*.6,'#ffb3a6')
s.out('turtle',42000)
s=F((-2.7,-2.7,-3.0),(2.7,2.7,.7),.045); rr=np.hypot(s.x,s.y); a=np.arctan2(s.y,s.x)
R=2.15*np.clip(1-(np.clip(-s.z,0,9)/2.75)**1.35,0,1)**.8*(1+.07*np.sin(a*3+1)+.05*np.sin(a*7)); s.d=((rr-R)*.6+.10*noise(s,3.4)).astype(np.float32); s.d=np.maximum(s.d,s.z); s.c[:]=hexc('#b48a8f'); blend(s,(-s.z-.5)*.9,'#7a6aa8'); st=noise(s,2.2,1); blend(s,(st-.2)*2,'#d3a79a')
gz=.10+.20*(1-(rr/2.2)**2)-.0; gr=np.maximum(np.maximum(rr-2.22*(1+.07*np.sin(a*3+1)+.05*np.sin(a*7)),s.z-gz),-.20-.16*np.sin(a*9)*np.cos(a*4)-s.z); s.add(gr.astype(np.float32),'#74bd52',.05,sharp=True); m=(s.z>-.42)&(gr<.06); blend(s,m*(.5+.6*noise(s,2.1)),'#a9d968'); s.out('islet',9000)
np.savez('parts/home.npz',**OUT)
