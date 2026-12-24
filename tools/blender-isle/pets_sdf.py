# Thú tưởng tượng (rồng, slime, cừu mây, robot, ma) nặn bằng trường khoảng cách; phần cử động tách rời. Dùng lớp F của animals_sdf.py. Ghi parts/pets.npz
import os, re, numpy as np
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'animals_sdf.py')).read(); exec(src[:src.index('W,PK,HO,DK=')])
def rbox(s,c,h,r,col,k=.01,mir=False,**q):
    x=np.abs(s.x) if mir else s.x; a,b,e=np.abs(x-c[0])-h[0]+r,np.abs(s.y-c[1])-h[1]+r,np.abs(s.z-c[2])-h[2]+r
    s.add(np.sqrt(np.maximum(a,0)**2+np.maximum(b,0)**2+np.maximum(e,0)**2)+np.minimum(np.maximum(a,np.maximum(b,e)),0)-r,col,k,**q)
def path(s,pts,r0,r1,col,k=.015,**q):
    n=len(pts)-1
    for i in range(n): s.cap(pts[i],pts[i+1],r0+(r1-r0)*i/n,r0+(r1-r0)*(i+1)/n,col,k,**q)
def cylx(s,c,r,hw,rd,col,k=.004,mir=False,**q):
    x=np.abs(s.x) if mir else s.x; a=np.hypot(s.y-c[1],s.z-c[2])-r+rd; b=np.abs(x-c[0])-hw+rd; s.add(np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-rd,col,k,**q)
def blend(s,m,col): m=np.clip(m,0,1)[...,None]; s.c=s.c*(1-m)+hexc(col)*m
def blush(s,x,z,r,col='#ff8fa0'): blend(s,(1.25-np.hypot((np.abs(s.x)-x)/r,(s.z-z)/(r*.62)))*2*(s.y<-.04)*.8,col)
# ---- rồng con ----
V,V2,BE,GO='#7a55d6','#5a35b4','#ffe2ad','#ffb52e'
s=F((-.30,-.36,-.26),(.30,.34,.34),.0085)
s.ell((0,.03,-.01),(.165,.205,.165),V); s.ell((0,-.05,-.04),(.150,.165,.145),V,.06); s.cap((0,-.10,.06),(0,-.15,.17),.105,.085,V,.05); s.ell((.115,.10,-.09),(.075,.10,.095),V,.03)
bel=np.hypot(s.x/.115,(s.z-.0-.25*(-s.y-.1))/.2)
s.paint((s.y<-.02-.0*s.z)&(bel<1),BE); s.paint((s.y<-.02)&(bel<1)&(np.abs(((s.z+.3)/.052)%1-.5)<.085),'#eebd7c')
blend(s,(s.z-.06)*5*(s.y>-.08),V2)
for y,z,r in((-.075,.185,.034),(.015,.155,.040),(.105,.135,.036),(.175,.08,.030)): s.cap((0,y,z-.015),(0,y+.045,z+.055),r,.006,GO,.006,sharp=True)
s.out('pet_dragon',2600)
s=F((-.32,-.34,-.2),(.32,.26,.36),.0085)
s.ell((0,0,.03),(.165,.155,.145),V); s.ell((.075,-.05,-.015),(.085,.085,.075),V,.04); s.ell((0,-.135,-.035),(.098,.085,.062),V,.05); s.ell((0,-.13,-.065),(.082,.075,.038),BE,.02); s.ell((.040,-.212,-.012),(.017,.012,.012),V2,.008)
blend(s,(s.z-.09)*7*(s.y>-.13),V2); s.ell((.082,-.105,.115),(.052,.025,.016),V2,.02)
path(s,[(.085,.045,.135),(.125,.095,.205),(.140,.150,.245),(.125,.195,.290)],.034,.009,GO,.008,sharp=True)
path(s,[(.140,.02,.045),(.205,.05,.085),(.265,.075,.105)],.036,.010,V,.02); path(s,[(.140,.03,.01),(.200,.07,.02),(.235,.095,.025)],.028,.008,V2,.015)
for y,z,r in((.005,.165,.028),(.075,.150,.030),(.130,.105,.026)): s.cap((0,y,z),(0,y+.035,z+.055),r,.005,GO,.006,sharp=True)
s.cap((.045,-.190,-.052),(.045,-.194,-.082),.0115,.003,'#ffffff',.002,sharp=True); blush(s,.118,-.022,.030); s.out('pet_dragon_head',2600)
s=F((-.16,-.08,-.14),(.16,.52,.36),.0085); P=[(0,-.02,0),(0,.09,-.035),(0,.19,-.035),(0,.28,.01),(0,.345,.085),(0,.36,.165)]; path(s,P,.105,.026,V,.03)
blend(s,(-s.z-.055)*30*(s.y<.25),BE)
for (_,y,z),r in zip(P[1:5],(.03,.027,.023,.019)): s.cap((0,y-.0,z+.055),(0,y+.02,z+.115),r,.004,GO,.005,sharp=True)
s.cap((0,.36,.165),(.052,.365,.215),.026,.018,GO,.012,sharp=True); s.cap((.052,.365,.215),(0,.36,.315),.020,.004,GO,.02); s.ell((0,.362,.225),(.04,.016,.045),GO,.02); s.out('pet_dragon_tail',1300)
s=F((-.1,-.15,-.19),(.1,.12,.09),.0065); s.cap((0,0,.01),(0,-.005,-.085),.058,.046,V); s.ell((0,-.032,-.108),(.056,.074,.034),V,.03)
for x in(0,.034): s.cap((x,-.088+x*.35,-.112),(x*1.1,-.118+x*.35,-.124),.0125,.004,'#fff3d6',.002,sharp=True)
s.d=np.maximum(s.d,-(s.z+.134)); s.out('pet_dragon_leg',420)
def poly(u,w,P):
    d=np.full(u.shape,9e9,np.float32); sg=np.ones(u.shape,np.float32); n=len(P)
    for i in range(n):
        (ax,ay),(bx,by)=P[i],P[i-1]; ex,ey=bx-ax,by-ay; px,py=u-ax,w-ay; t=np.clip((px*ex+py*ey)/(ex*ex+ey*ey+1e-9),0,1); d=np.minimum(d,(px-ex*t)**2+(py-ey*t)**2)
        c1,c2,c3=w>=ay,w<by,ex*py>ey*px; f=(c1&c2&c3)|(~c1&~c2&~c3); sg=np.where(f,-sg,sg)
    return sg*np.sqrt(d)
s=F((-.07,-.26,-.30),(.64,.22,.32),.0085); ca,sa=.80,.60; w=s.z*ca-s.y*sa; nn=s.z*sa+s.y*ca-.05*np.sin(np.clip(s.x/.6,0,1)*np.pi)
T=[(0.,.02),(.20,.18),(.60,.10)]; F1,F2,F3=(.47,-.13),(.27,-.21),(.05,-.17); O=T[:]
for a,b in((T[-1],F1),(F1,F2),(F2,F3)):
    for i in range(1,7): t=i/6; bow=.055*4*t*(1-t); mx,my=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t; O.append((mx+(.20-mx)*bow*3,my+(.18-my)*bow*3))
g=poly(s.x,w,O); s.add(np.maximum(g,np.abs(nn)-.0085),'#c9a8ff',.001); blend(s,(.10-np.hypot(s.x,w))*4,V)
def bone(a,b,r0,r1,col):
    dx,dy=b[0]-a[0],b[1]-a[1]; t=np.clip(((s.x-a[0])*dx+(w-a[1])*dy)/(dx*dx+dy*dy),0,1); s.add(np.sqrt((s.x-a[0]-t*dx)**2+(w-a[1]-t*dy)**2+nn**2)-(r0+(r1-r0)*t),col,.008,sharp=True)
bone(T[0],T[1],.036,.026,V); bone(T[1],T[2],.026,.009,V)
for f in(F1,F2): bone(T[1],f,.020,.008,V)
bone(T[1],(.215,.255),.018,.003,GO); s.out('pet_dragon_wing',1500)
# ---- slime thạch ----
s=F((-.36,-.36,-.03),(.36,.36,.56),.0085); s.ell((0,0,.165),(.265,.255,.20),'#58dd86'); s.ell((0,0,.05),(.295,.285,.06),'#58dd86',.09); s.cap((0,0,.33),(0,.02,.40),.085,.045,'#58dd86',.09); s.cap((0,.02,.40),(0,.055,.445),.042,.014,'#58dd86',.03)
for a in(.4,1.5,2.6,3.9,5.1): s.ell((.285*np.cos(a),.275*np.sin(a),.03),(.062,.062,.035),'#58dd86',.05,mir=False)
s.d=np.maximum(s.d,-s.z); blend(s,(s.z-.12)*2.6,'#a6ffb4'); blend(s,(.10-s.z)*7,'#1fae73'); s.c=np.where((np.hypot(s.x+.10,s.z-.315)<.036)[...,None]&(s.y<0)[...,None],hexc('#f4fff4'),s.c); s.c=np.where((np.hypot(s.x+.155,s.z-.255)<.018)[...,None]&(s.y<0)[...,None],hexc('#f4fff4'),s.c); blush(s,.150,.135,.036,'#ff9aa8'); s.out('pet_slime',2400)
# ---- cừu mây ----
s=F((-.36,-.40,-.24),(.36,.40,.34),.009); WH='#ffffff'; s.ell((0,.03,.03),(.20,.23,.155),WH)
rng=np.random.RandomState(4)
for i in range(34):
    z=1-2*(i+.5)/34; a=i*2.39996; r=np.sqrt(1-z*z); q=.072+.035*rng.rand(); s.ell((.205*r*np.cos(a),.03+.235*r*np.sin(a),.03+(.17 if z>0 else .10)*z),(q,q,q),WH,.018,mir=False)
s.ell((0,.285,.06),(.07,.07,.065),WH,.02); blend(s,(.02-s.z)*4.2,'#a9c9ff'); blend(s,(-.05-s.z)*7,'#d7b5ff'); s.out('pet_cloud',3000)
s=F((-.27,-.25,-.17),(.27,.2,.27),.0075); FA='#ffe3cf'; s.ell((0,-.02,0),(.108,.112,.118),FA); s.ell((0,-.085,-.035),(.075,.055,.052),FA,.04); s.ell((0,-.137,-.020),(.019,.012,.012),'#e58a8f',.006)
s.cap((.095,.0,.045),(.185,-.005,.005),.032,.024,FA,.02); s.ell((.17,-.022,.008),(.030,.010,.016),'#ffb3b3',.006)
for x,y,z,r in((0,-.03,.125,.062),(.062,-.01,.105,.055),(0,.05,.11,.075),(.075,.05,.065,.055),(.035,-.075,.105,.040)): s.ell((x,y,z),(r,r,r*.95),WH,.014)
an=np.linspace(0,5.0,12); path(s,[(.112+.012*i/3,.03-.052*np.sin(t)*(1-i*.045),.085+.052*np.cos(t)*(1-i*.045)) for i,t in enumerate(an)],.026,.008,GO,.004,sharp=True)
blush(s,.074,-.028,.026); s.out('pet_cloud_head',2400)
s=F((-.07,-.08,-.15),(.07,.07,.06),.006); s.cap((0,0,.02),(0,0,-.075),.032,.027,FA); s.ell((0,-.006,-.098),(.036,.042,.024),'#8a6bb8',.006,sharp=True); s.d=np.maximum(s.d,-(s.z+.116)); s.out('pet_cloud_leg',220)
# ---- robot ----
A,OR,DG,TE='#f4f1ea','#ff7a3c','#2a3440','#42e6e0'
s=F((-.23,-.21,.04),(.23,.21,.40),.007); rbox(s,(0,0,.215),(.150,.125,.125),.055,A); rbox(s,(0,0,.105),(.128,.112,.040),.030,DG,.008,sharp=True); rbox(s,(0,-.118,.225),(.092,.016,.060),.014,DG,.003,sharp=True); s.cap((0,0,.33),(0,0,.375),.045,.045,DG,.003,sharp=True); rbox(s,(0,.135,.225),(.085,.045,.075),.025,OR,.004,sharp=True); s.paint((np.abs(s.z-.318)<.010)&(s.z>.2)&(np.abs(s.x)<.16)&(np.hypot(s.x,s.y)>.06),OR); cylx(s,(.158,0,.265),.036,.016,.007,OR,.003,mir=True,sharp=True); s.out('pet_robot',2200)
s=F((-.25,-.2,-.14),(.25,.2,.30),.0075); rbox(s,(0,0,.02),(.172,.138,.118),.075,A); rbox(s,(0,-.112,.015),(.134,.036,.082),.034,DG,.005,sharp=True); cylx(s,(.178,0,.02),.052,.022,.010,OR,.003,mir=True,sharp=True); cylx(s,(.200,0,.02),.026,.012,.006,DG,.002,mir=True,sharp=True)
s.cap((0,0,.12),(0,0,.150),.030,.022,OR,.004,sharp=True); s.cap((0,0,.14),(0,0,.225),.0085,.0085,DG,.002,sharp=True); s.paint((np.abs(s.x)<.022)&(s.y>-.07)&(s.z>.1)&(s.z<.137),OR); s.out('pet_robot_head',2200)
s=F((-.07,-.1,-.17),(.12,.1,.06),.0065); s.ell((.0,0,0),(.036,.036,.036),DG,.01,mir=False); 
for a,b,r,c in(((.018,0,-.01),(.040,-.01,-.085),.024,A),): s.cap(a,b,r,r*1.15,c,.004,sharp=True)
s.ell((.043,-.012,-.108),(.034,.034,.034),OR,.004,mir=False,sharp=True); s.d=np.maximum(s.d,-(np.hypot(s.y+.03,s.z+.128)-.018)); s.out('pet_robot_arm',420)
s=F((-.05,-.1,-.1),(.05,.1,.1),.0052); cylx(s,(0,0,0),.080,.030,.016,DG); th=np.arctan2(s.z,s.y); rr=np.hypot(s.y,s.z); s.d=np.where((rr>.066),s.d+.0045*(np.cos(th*14)>.35),s.d); cylx(s,(0,0,0),.046,.034,.008,OR,.002,sharp=True); cylx(s,(0,0,0),.018,.039,.006,A,.002,sharp=True); s.out('pet_robot_leg',900)
# ---- ma nhỏ ----
s=F((-.30,-.30,-.30),(.30,.36,.42),.0085); an=np.arctan2(s.y,s.x); G='#eef1ff'
R=np.interp(s.z,[-.30,-.22,-.10,.05,.18,.28,.34,.37],[.215,.225,.205,.200,.195,.150,.085,.0]).astype(np.float32)*(1+.085*np.cos(an*6)*np.clip((-s.z-.02)*5,0,1)); hem=-.185+.032*np.cos(an*6+3.14)
d=(np.hypot(s.x,s.y)-R)*.82; d=np.maximum(d,hem-s.z); s.add(d,G,.001); s.d=np.maximum(s.d,-np.maximum((np.hypot(s.x,s.y)-R+.05),(s.z+.10))); blend(s,(-s.z+.02)*3.6,'#a99cf5'); blend(s,(-s.z-.12)*6,'#7fd0ff'); blush(s,.122,.120,.032); s.out('pet_ghost',2400)
s=F((-.06,-.1,-.12),(.17,.1,.09),.0065); s.cap((.0,0,0),(.075,-.02,-.03),.042,.036,G); blend(s,(s.x-.03)*8,'#cfd0ff'); s.out('pet_ghost_wing',260)
# ---- kỳ lân con ----
U,U2='#fff6fb','#f3dcf5'
s=F((-.26,-.36,-.22),(.26,.36,.34),.0085); s.ell((0,.02,0),(.150,.225,.145),U); s.ell((0,-.13,.03),(.128,.125,.135),U,.06); s.ell((.07,.13,-.02),(.085,.105,.115),U,.05); s.cap((0,-.15,.08),(0,-.215,.25),.095,.078,U,.06); blend(s,(-.05-s.z)*7,U2); s.out('pet_unicorn',2400)
s=F((-.24,-.38,-.2),(.24,.24,.34),.0085); s.ell((0,0,.03),(.148,.150,.142),U); s.ell((.06,-.05,-.03),(.085,.08,.075),U,.04); s.ell((0,-.165,-.045),(.088,.100,.075),'#ffe3ee',.05); s.ell((.036,-.262,-.030),(.011,.010,.014),'#d77fa5',.005)
s.cap((.092,.03,.135),(.128,.045,.245),.040,.010,U,.015); s.ell((.112,.012,.182),(.018,.014,.036),'#ffb7d2',.004); blush(s,.112,-.022,.030,'#ff9cc0'); s.out('pet_unicorn_head',2400)
s=F((-.1,-.12,-.30),(.1,.12,.08),.007); s.cap((0,0,0),(0,0,-.17),.060,.046,U); s.ell((0,-.004,-.215),(.060,.064,.050),'#ffc24a',.006,sharp=True); s.d=np.maximum(s.d,-(s.z+.25)); s.out('pet_unicorn_leg',360)
np.savez('parts/pets.npz',**OUT)
