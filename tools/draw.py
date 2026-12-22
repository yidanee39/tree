# 사이트의 모든 그림을 만드는 스크립트.
# 실행: pip install numpy scipy opencv-python-headless pillow && python tools/draw.py
# 획 하나하나를 따로 긋는 크레용. 가장자리로 갈수록 힘이 빠져 종이 결이 드러난다.
import json, math, pathlib, numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.special import erf
W,H=780,1688
ROOT=pathlib.Path(__file__).resolve().parent.parent/'src'; ART=ROOT/'art'; ART.mkdir(exist_ok=True)
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)/255
def fld(s,r,w,h): n=gaussian_filter(r.standard_normal((h,w)).astype(np.float32),s,mode='wrap'); return n/n.std()
def curve(P,step=3):
    P=np.array(P,float); 
    if len(P)==2: n=max(2,int(np.hypot(*(P[1]-P[0]))/step)); return P[0]+(P[1]-P[0])*np.linspace(0,1,n)[:,None]
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]; n=max(2,int(np.hypot(*(c-b))/step)); t=np.linspace(0,1,n,endpoint=False)[:,None]
        out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    return np.vstack(out+[P[-1:]])
class Sheet:
    def __init__(s,paper,seed,dark,w=W,h=H):
        s.r=np.random.default_rng(seed); s.dark=dark; s.w,s.h=w,h; s.paper=hexc(paper); s.a=np.zeros((h,w),np.float32)
        s.g=.5*(1+erf((fld(.85,s.r,w,h)*.8+fld(1.7,s.r,w,h)*.6)/1.414)).astype(np.float32)
        s.c=np.tile(s.paper,(h,w,1))
    def line(s,pts,w,col,p=.8,taper=True,jit=1.2,raw=False):
        r=s.r; q=np.array(pts,float) if raw else curve(pts); n=len(q)
        if n<2: return
        k=np.arange(n)/14; 
        wob=lambda a:np.interp(np.arange(n),np.linspace(0,n,max(3,n//12)),r.normal(0,a,max(3,n//12)))
        q=q+np.stack([wob(jit),wob(jit)],1)
        m=int(w*1.6)+6; x0,y0=np.floor(q.min(0)).astype(int)-m; x1,y1=np.ceil(q.max(0)).astype(int)+m
        x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,s.w),min(y1,s.h)
        if x1-x0<3 or y1-y0<3: return
        idx=np.full((y1-y0,x1-x0),255,np.uint8); par=np.zeros((y1-y0,x1-x0),np.float32)
        ii=np.round(q-[x0,y0]).astype(int)
        for i in range(n-1): cv2.line(idx,tuple(map(int,ii[i])),tuple(map(int,ii[i+1])),0,1); cv2.line(par,tuple(map(int,ii[i])),tuple(map(int,ii[i+1])),float(i),1)
        d,lab=cv2.distanceTransformWithLabels(idx,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        zy,zx=np.nonzero(idx==0); lut=np.zeros(lab.max()+1,np.float32); lut[lab[zy,zx]]=par[zy,zx]; t=np.clip(lut[lab].astype(int),0,n-1)
        rad=w/2*(1+wob(.10)); pr=p*(1+wob(.13))
        if taper: e=np.minimum(np.arange(n),np.arange(n)[::-1])*3/(w*1.2); pr=pr*np.clip(.72+e*.28,0,1); rad=rad*np.clip(.65+e*.35,0,1)
        prof=np.clip(1-(d/rad[t])**2.6,0,1)
        P=pr[t]*(.35+.65*prof)*(prof>0)
        a=np.clip((P-s.g[y0:y1,x0:x1])/.16+.5,0,1)*np.clip(prof*5,0,1)*.93
        reg=s.c[y0:y1,x0:x1]; C=hexc(col)*(1+r.normal(0,.018))
        ink=C if s.dark or C.mean()>.86 else C*(.72+.28*reg)
        s.c[y0:y1,x0:x1]=reg*(1-a[...,None])+ink*a[...,None]
        s.a[y0:y1,x0:x1]=1-(1-s.a[y0:y1,x0:x1])*(1-a)
    def fill(s,poly,col,w=9,gap=.8,ang=-.7,p=.72,passes=1,over=2,raw=False):
        # 한 붓 지그재그로 채우기: 모양을 조금 넘거나 모자라게
        poly=np.array(poly,float) if raw else curve(list(poly)+[poly[0]])
        for k in range(passes):
            A=ang+k*s.r.uniform(.25,.5); ca,sa=math.cos(A),math.sin(A); R=np.array([[ca,sa],[-sa,ca]]); q=poly@R.T
            y=q[:,1].min()+w*.45; pts=[]; f=1
            while y<q[:,1].max()-w*.2:
                a,b=q,np.roll(q,-1,0); hit=(a[:,1]<=y)!=(b[:,1]<=y)
                xs=a[hit,0]+(y-a[hit,1])/(b[hit,1]-a[hit,1])*(b[hit,0]-a[hit,0])
                if len(xs)>1:
                    l,rr=xs.min()+w*.4,xs.max()-w*.4; l,rr=l+s.r.normal(0,over),rr+s.r.normal(0,over)
                    if rr<l: l=rr=(l+rr)/2
                    pts+= [(l,y),(rr,y+w*gap*.3)] if f>0 else [(rr,y),(l,y+w*gap*.3)]; f=-f
                y+=w*gap*s.r.uniform(.8,1.2)
            if len(pts)>1:
                P=np.array(pts)@R; Q=[]
                for i in range(len(P)-1): Q.append(curve([P[i],P[i+1]]))
                s.line(np.vstack(Q),w,col,p,jit=.8,raw=True)
    def save(s,name,crop=None,q=82):
        a=s.a[...,None]; rgb=np.where(a>.01,(s.c-(1-a)*s.paper)/np.maximum(a,.01),0)
        im=(np.clip(np.concatenate([rgb,a],-1),0,1)*255+.5).astype(np.uint8)
        if crop: im=im[crop[0]:crop[1]]
        Image.fromarray(im).save(ART/f'{name}.webp',quality=q,method=6); print(name,im.shape[1::-1],(ART/f'{name}.webp').stat().st_size//1024,'KB')
def circ(x,y,rx,ry=None,n=9,a0=-1.6,ext=0): ry=ry or rx; return [(x+rx*math.cos(a0+i/n*(6.283+ext)),y+ry*math.sin(a0+i/n*(6.283+ext))) for i in range(n+(1 if ext else 0))]
RED,OCH,BLU,PNK,BRN,CRM,GRN='#b8402f','#d99a2b','#3f6d96','#d98a86','#7d4f33','#f6efdf','#4b7a52'
DK={'#a8683c':'#5f361c','#8b7258':'#51402f','#c9623a':'#7d3a1e','#e3c08f':'#8f6a3c','#e0852f':'#9a5316','#c98f4a':'#7a4d1c','#8f4a70':'#56263f','#f0bf4c':'#a8741f',RED:'#7d2a20',OCH:'#96631a',BLU:'#26486a',PNK:'#a4544f',BRN:'#51301d',CRM:'#8d8577',GRN:'#2e5038'}
def orn(s,k,x,y,z=1.0):
    P=lambda L:[(x+a*z,y+b*z) for a,b in L]; ln=lambda L,c,w=5,p=1.05:s.line(P(L),w*z,c,p,jit=.5)
    pol=lambda L:np.vstack([curve([a,b]) for a,b in zip(P(L),P(L[1:]+L[:1]))])
    def shape(L,c,ang=-.6,hard=False,w=8,o=3.2,p=.98):
        q=pol(L) if hard else curve(P(L)+[P(L)[0]]); s.fill(q,c,w*z,.66,ang=ang,p=p,passes=2,over=.6,raw=True)
        s.line(np.vstack([q,q[:6]]),o*z,DK.get(c,'#8d8577'),1.0,jit=.7,raw=True)
    dk='#efe6d0' if s.dark else '#4a3a33'
    ln([(0,-3),(1,15)],dk,2.6)
    if k=='bauble': shape(circ(0,42,27),RED); ln([(-25,36),(-8,45),(9,44),(25,35)],CRM,5.5); ln([(-4,14),(5,14)],OCH,6)
    if k=='star': shape([(0,12),(8,34),(33,35),(13,51),(21,76),(0,61),(-21,75),(-13,50),(-33,35),(-9,33)],OCH,hard=True,w=7)
    if k=='mitten': shape([(-17,30),(17,30),(19,46),(33,38),(40,46),(26,64),(18,82),(0,88),(-18,80),(-20,54)],BLU,1.2); shape([(-21,15),(21,14),(20,31),(-20,32)],CRM if s.dark else '#fffaf0',.05,True); ln([(-13,58),(-5,51),(3,59),(11,51)],CRM,4)
    if k=='cane':
        L=[(-19,40),(-17,22),(-1,13),(15,23),(16,48),(15,88)]; q=curve(P(L)); s.line(q,17*z,'#8d8577',1,raw=True,jit=.3); s.line(q,13*z,'#fffaf0',1.2,raw=True,jit=.3)
        for i in range(5,len(q)-4,8): t=q[i+2]-q[i-2]; t/=np.hypot(*t)+1e-6; n=np.array([-t[1],t[0]]); s.line([q[i]-n*6*z-t*3,q[i]+n*6*z+t*3],5*z,RED,1.1,jit=.2)
    if k=='bell': s.fill(P(circ(1,78,7)),BRN,6*z,.6,p=1); shape([(-6,14),(6,14),(17,28),(20,52),(32,71),(-32,72),(-20,52),(-17,28)],OCH,1.35,True); ln([(-22,60),(0,63),(23,59)],DK[OCH],3); ln([(0,17),(-15,9),(-17,21),(0,17),(15,8),(18,20),(0,17)],RED,5)
    if k=='gift': shape([(-29,30),(29,28),(28,80),(-28,81)],PNK,.1,True); ln([(1,29),(0,80)],CRM,8,1.2); ln([(-28,54),(28,53)],CRM,7,1.2); ln([(0,28),(-17,13),(-22,26),(0,28),(18,12),(23,25),(0,28)],RED,5.5)
    if k=='ginger': shape([(0,14),(15,22),(15,36),(9,44),(30,48),(30,60),(12,61),(20,88),(7,92),(0,76),(-7,92),(-20,88),(-12,61),(-30,60),(-30,48),(-9,44),(-15,36),(-15,22)],'#a8683c',.2); [ln([(a,b),(a+1.2,b+1)],CRM,4.5,1.2) for a,b in((-5,27),(6,27),(0,53),(0,64))]; ln([(-5,35),(0,38),(6,35)],CRM,3,1.1); ln([(-26,50),(-25,58)],CRM,3,1.1); ln([(26,50),(26,58)],CRM,3,1.1)
    _more(s,k,shape,ln); _more2(s,k,x,y,z,P,shape,ln)
    if k=='snowman': c='#fffaf0'; shape(circ(0,68,22),c,w=8,p=1.2); shape(circ(0,33,15),c,w=7,p=1.2); ln([(-13,47),(0,51),(13,46),(13,63)],RED,7); [ln([(a,30),(a+1,31)],'#3a302c',4,1.2) for a in(-5,6)]; ln([(1,36),(13,38)],OCH,4,1.1); [ln([(0,b),(1,b+1)],'#3a302c',4,1.2) for b in(64,75)]
def _more(s,k,shape,ln):
    if k=='stocking': shape([(-15,28),(17,28),(17,56),(14,68),(-6,84),(-26,86),(-32,74),(-24,64),(-13,58)],RED,1.2); shape([(-19,14),(21,13),(20,31),(-18,32)],'#fffaf0',.05,True); ln([(-13,43),(16,42)],CRM,5,1.2); ln([(-13,52),(15,51)],CRM,4,1.2)
    if k=='reindeer':
        for sd in (-1,1): ln([(sd*8,36),(sd*20,28),(sd*27,12)],BRN,5,1.2); ln([(sd*21,27),(sd*35,24)],BRN,4.5,1.2); ln([(sd*15,31),(sd*14,17)],BRN,4,1.2); shape([(sd*14,42),(sd*36,38),(sd*30,50),(sd*15,50)],'#a8683c',.2,w=6)
        shape([(0,32),(15,37),(17,52),(12,72),(0,88),(-12,72),(-17,52),(-15,37)],'#a8683c',.3); [ln([(sd*8,51),(sd*8+1,53)],'#2f221b',4.5,1.3) for sd in (-1,1)]; s_=circ(0,75,8); shape(s_,RED,w=6)
def _more2(s,k,x,y,z,P,shape,ln):
    W_='#fffaf0'; dab=lambda a,b,c,w:ln([(a,b),(a+1.2,b+1)],c,w,1.2)
    if k=='snowflake':
        for c,w in ((BLU,9),(W_,5)):
            for i in range(6):
                t=i*math.pi/3+math.pi/2; f=lambda r,o=0:(r*math.cos(t+o),48+r*math.sin(t+o)); ln([f(0),f(32)],c,w,1.1)
                for o in (-.42,.42): ln([f(17),f(28,o)],c,w-1,1.1)
    if k=='santahat':
        shape([(-26,68),(-22,46),(-10,24),(6,15),(22,22),(33,42),(24,46),(20,42),(24,68)],RED,1.1,True); shape(circ(31,50,8.5),W_,w=6); shape([(-31,64),(28,63),(30,80),(-31,81)],W_,.05,True)
    if k=='wreath':
        ring=[(24*math.cos(a),48+24*math.sin(a)) for a in np.linspace(0,6.5,16)]; ln(ring,DK[GRN],19,1.0); ln(ring,GRN,14,.95)
        for a in np.linspace(.3,6,17): r=24+5*math.sin(a*9); ln([(r*math.cos(a),48+r*math.sin(a)),((r+5)*math.cos(a+.22),48+(r+5)*math.sin(a+.22))],'#8db56f',3,.95)
        for a in (.2,1.0,2.3,3.2,4.1,5.4): dab(24*math.cos(a),48+24*math.sin(a),RED,7)
        ln([(0,71),(-17,62),(-18,80),(0,71),(17,62),(18,80),(0,71)],RED,6.5,1.2); ln([(-2,72),(-9,88)],RED,5,1.1); ln([(2,72),(9,88)],RED,5,1.1)
    if k=='candle':
        shape([(-26,78),(26,78),(18,90),(-18,90)],OCH,.05,True); shape([(-11,44),(11,43),(11,79),(-11,79)],W_,1.4,True); ln([(-7,47),(-6,58)],'#cfc4ab',3); ln([(0,43),(0,36)],'#4a3a33',2.6)
        shape([(0,14),(8,27),(5,37),(-5,37),(-8,27)],OCH,1.5,w=6); ln([(0,26),(0,33)],'#fbe7a8',5,1.2); ln([(-20,74),(-14,71)],RED,5); ln([(14,71),(20,74)],GRN,5)
    if k=='heart':
        shape([(1.95*16*math.sin(t)**3,46-1.95*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in np.linspace(0,6.1,34)],RED,hard=True); ln([(-20,32),(-22,40),(-19,48)],'#eab3a2',4.5,1.1)
    if k=='bird':
        ln([(-3,76),(-4,88)],BRN,3.2); ln([(6,76),(7,88)],BRN,3.2); shape([(16,52),(39,38),(41,52),(20,66)],'#8b7258',.2,w=7); shape([(-10,20),(8,24),(22,42),(24,60),(8,77),(-12,76),(-25,60),(-26,36)],'#8b7258',-.4)
        shape([(-18,46),(-4,50),(2,64),(-6,75),(-20,68),(-25,56)],'#c9623a',.4,w=7); shape([(-25,37),(-38,42),(-25,46)],OCH,hard=True,w=5); dab(-13,35,'#2f221b',5.5); ln([(4,46),(14,54),(10,62)],DK['#8b7258'],3.5)
    if k=='house':
        shape([(12,20),(21,20),(21,40),(12,40)],BRN,1.5,True,w=6); shape([(-25,46),(25,46),(25,88),(-25,88)],'#e3c08f',.1,True); shape([(-34,51),(0,17),(34,51)],RED,.6,True); ln([(-32,49),(-16,33),(0,18),(17,34),(32,49)],W_,7,1.2)
        shape([(-17,64),(-3,64),(-3,87),(-17,87)],BRN,1.5,True,w=6,o=2.4); shape([(5,60),(18,60),(18,73),(5,73)],'#f3cf6a' if s.dark else OCH,.1,True,w=5,o=2.4)
    if k=='cocoa':
        ln([(19,48),(36,48),(36,68),(17,72)],DK[BLU],9,1.1); ln([(19,48),(36,48),(36,68),(17,72)],BLU,5.5,1.1); shape([(-26,40),(22,40),(19,80),(12,88),(-16,88),(-23,80)],BLU,.15); shape(circ(-2,39,24,8),BRN,0,w=6)
        for a,b in ((-13,35),(1,32),(11,37)): shape([(a-6,b-5),(a+6,b-5),(a+6,b+5),(a-6,b+5)],W_,.1,True,w=5,o=2)
        ln([(-22,62),(-12,57),(-2,63),(8,57),(18,62)],W_,4,1.1); ln([(-10,25),(-6,19),(-10,13)],'#efe6d0' if s.dark else '#8d8577',2.6,.9)
    if k=='tangerine':
        shape(circ(0,56,31,27),'#e0852f',.4); ln([(-19,45),(-10,38)],'#f6c98a',5,1.1); [dab(a,b,DK['#e0852f'],2.6) for a,b in ((-12,62),(2,72),(13,60),(18,48),(-3,54),(7,44))]
        ln([(0,31),(1,22)],BRN,4); shape([(2,27),(12,16),(29,17),(20,29)],GRN,.4,w=6)
    if k=='fishbread':
        c='#c98f4a'; shape([(-35,52),(-24,35),(-4,30),(12,40),(22,46),(37,32),(34,52),(38,72),(22,60),(10,68),(-6,75),(-25,69)],c,.2); d=DK[c]
        ln([(-16,36),(-11,51),(-17,68)],d,3.4); dab(-25,48,'#2f221b',5.5); ln([(-33,57),(-27,59)],d,3)
        for a in (-3,8): [ln([(a,b-5),(a+5,b),(a,b+5)],d,2.8) for b in (44,55,64)]
        [ln([(26,b),(33,b+(b-52)*.35)],d,2.8) for b in (45,52,59)]; ln([(-6,32),(0,24),(8,37)],d,3)
    if k=='sweetpotato':  # 껍질을 반쯤 깐 군고구마. 길쭉한 모양을 비스듬히 눕힌다
        c='#8f4a70'; R=lambda L,t=-.72:[(u*math.cos(t)-v*math.sin(t),55+u*math.sin(t)+v*math.cos(t)) for u,v in L]
        ln([(0,14),(0,34)],'#efe6d0' if s.dark else '#4a3a33',2.6)
        shape(R([(-4,-15),(12,-17),(27,-13),(37,-5),(43,1),(35,9),(24,14),(10,16),(-4,14)]),'#f0bf4c',.5); ln(R([(14,-9),(27,-6)]),'#fbe7a8',5,1.1); ln(R([(14,5),(27,4)]),DK['#f0bf4c'],2.6)
        shape(R([(10,-18),(3,-9),(12,-3),(2,4),(11,10),(4,18),(-12,18),(-27,13),(-38,6),(-48,3),(-39,-5),(-27,-14),(-10,-19)]),c,-.1,True); [ln(R([(a,b),(a+1.5,b+7)]),DK[c],3) for a,b in ((-30,-7),(-20,3),(-11,-12),(-6,5))]
def star(s,x,y,R,w=8,c=OCH):
    a=[(-1.571+i*2.5133) for i in range(6)]; Q=[(x+R*math.cos(t)+s.r.normal(0,2),y+R*math.sin(t)+s.r.normal(0,2)) for t in a]
    for p,q in zip(Q,Q[1:]): s.line([p,q],w,c,.95,jit=.8)
G={0:('#3f6b4c','#5d8557','#2f5a55'),1:('#7fae7c','#a3bd74','#5f9a8c')}
def A(s):  # 한 줄로 이어 그린 트리
    g=G[s.dark]; rows=[(392,430,398,430),(330,505,470,480),(300,590,500,560),(240,685,545,650),(212,790,590,748),(150,900,618,855),(118,1012,672,965),(70,1130,712,1080)]
    Q=[(396,392)]
    for i,(l,yl,r,yr) in enumerate(rows[1:]): 
        Q+=[(l+26,yl-26),(l,yl-4),(l+22,yl+12),((l+r)/2,(yl+yr)/2+30+i*2.2),(r-22,yr+44),(r,yr+36),(r-26,yr+60)]
    s.line([(392,1120),(388,1180),(394,1238)],22,BRN,.9); s.line([(412,1122),(414,1236)],17,BRN,.8)
    s.line(Q[:-1],19,g[0],.92,jit=2)
    star(s,396,352,42,9)
    q=curve(Q[:-1]); return [('bauble',385,528),('star',330,628),('mitten',490,628),('cane',262,744),('bell',430,730),('gift',560,818),('snowman',300,846),('ginger',190,955),('bauble',452,944),('star',610,1026),('mitten',330,1064)],[p for p in q[::6] if 455<p[1]<1092]
def B(s):  # 색종이처럼 큼직한 면
    g=G[s.dark]
    s.fill([(362,1090),(420,1088),(424,1240),(358,1242)],BRN,16,.75,ang=1.5,passes=2)
    T=[([(392,770),(560,960),(718,1112),(560,1138),(380,1128),(200,1146),(66,1120),(230,950)],g[2],-.35),([(398,580),(520,730),(652,868),(500,892),(380,880),(250,902),(136,872),(276,720)],g[0],.45),([(390,398),(470,520),(562,640),(470,662),(385,652),(300,668),(222,642),(310,515)],g[1],-.55)]
    for poly,c,a in T: s.fill(poly,c,26,.74,ang=a,p=.93,passes=2,over=5)
    star(s,390,366,40,12)
    P=[curve(list(p)+[p[0]]).astype(np.float32) for p,_,_ in T]
    return [('bauble',392,500),('star',330,570),('ginger',462,560),('mitten',300,724),('snowman',420,738),('cane',540,770),('gift',206,960),('bell',330,980),('bauble',462,990),('star',590,1004)],[np.array([x,y],float) for x in range(60,730,10) for y in range(440,1080,10) if max(cv2.pointPolygonTest(p,(float(x),float(y+46)),True) for p in P)>26]
def C(s):  # 성긴 가지에 색연필
    g=G[s.dark]; s.line([(392,392),(388,620),(396,860),(390,1090),(393,1244)],11,BRN,.95,jit=2); s.line([(398,860),(401,1240)],9,BRN,.85)
    n=10; tips=[]
    for i in range(n):
        y=470+i*66
        for sd in(-1,1):
            L=(58+i*27+s.r.normal(0,14)); yy=y+s.r.normal(0,12)+(14 if sd>0 else 0); dr=36+i*7+s.r.normal(0,6)
            q=[(392,yy),(392+sd*L*.5,yy+dr*.45),(392+sd*L*.86,yy+dr*1.0),(392+sd*L,yy+dr*.93)]; s.line(q,7,g[0],.9,jit=1); cc=curve(q); tips.append(cc)
            m=len(cc); k=6
            while k<m-1:
                t=cc[min(k+3,m-1)]-cc[k-3]; t/=np.hypot(*t)+1e-6
                for up in(-1,1):
                    a=math.atan2(t[1],t[0])+up*s.r.uniform(.65,1.0); l=s.r.uniform(17,30)*(1-.35*k/m)*(1.1 if up*sd>0 else .8)
                    s.line([cc[k],cc[k]+np.array([math.cos(a)*l,math.sin(a)*l+4])],5,g[int(s.r.choice([0,0,1,2]))],.82,jit=.4)
                k+=int(s.r.integers(4,7))
    star(s,392,366,38,7)
    pre=[(k,*(tips[i][int(len(tips[i])*f)]+[0,3])) for k,(i,f) in zip(['bauble','star','mitten','cane','ginger','bell','gift','snowman','bauble','star'],[(1,.8),(4,.75),(7,.86),(10,.8),(8,.5),(11,.9),(14,.86),(15,.5),(17,.62),(16,.42)])]
    return pre,[p for c in tips for p in c[int(len(c)*.3):int(len(c)*.93)][::4] if p[1]<1090]

def draft_snow(s,y0,wv=14):
    c='#f3f1ea' if not s.dark else '#c9d0e2'; y=y0; f=1; Q=[]
    while y<H+30:
        xs=np.linspace(-40,W+40,9)[::f]; yy=[y+wv*math.sin(x/170+y0)+s.r.normal(0,3) for x in xs]; Q+=list(zip(xs,yy)); y+=s.r.uniform(19,25); f=-f
    s.line(Q,34,c,.98,jit=1.5); 
def draft(fn,dark):
    # 확정한 시안과 난수 순서까지 똑같이 맞춰서 획 하나하나가 시안과 같게 나온다
    s=Sheet(INK[dark],ord(fn.__name__),dark); fld(1.0,s.r,W,H); draft_snow(s,1190)
    s.c[:]=s.paper; s.a[:]=0; preset,cand=fn(s); return s,preset,cand
TOP,BOT=290,1260  # 그림에서 트리가 차지하는 세로 범위
NAMES=dict(ginger='gingerbread',cane='candycane')
def slots(preset,cand,n=20):
    # 시안에 있던 자리를 먼저 쓰고, 나머지는 가장 빈 곳부터 채운다. 앞 번호부터 달아도 고르게 퍼지게 순서를 정한다
    sc=np.array([80,98]); far=lambda P,k:int(np.argmax(np.min([np.hypot(*((P-q)/sc).T) for q in k],0)))
    P=np.array([[x,y] for _,x,y in preset],float); o=[int(np.argmin(np.hypot(*(P-[392,800]).T)))]
    while len(o)<len(P): o.append(far(P,[P[i] for i in o]))
    k=[P[i] for i in o]; C=np.array(cand)
    while len(k)<n: k.append(C[far(C,k)])
    print('  간격',round(min(np.hypot(*((a-b)/sc)) for i,a in enumerate(k) for b in k[:i]),2))
    pct=[[round(float(x)/W*100,2),round((float(y)-TOP)/(BOT-TOP)*100,2)] for x,y in k]
    return dict(slots=pct,decor=[NAMES.get(preset[i][0],preset[i][0]) for i in o])
INK={0:'#d9d8cc',1:'#3a3f60'}  # 밝은 종이 / 어두운 종이의 중간색
PALETTE=json.loads((ROOT/'lib/palette.json').read_text())
def snow(p):
    c,deep=PALETTE[p]['snow'],PALETTE[p]['deep']; w,h=1600,900; s=Sheet(deep,7,1,w,h); y=70; f=1; Q=[]
    while y<h+60:
        xs=np.linspace(-60,w+60,15)[::f]; Q+=[(x,y+13*math.sin(x/210+1)+s.r.normal(0,3)) for x in xs]; y+=s.r.uniform(20,25); f=-f
    s.line(Q,34,c,.98,jit=1.5)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); s.a=np.maximum(s.a,np.clip((yy-100-13*np.sin(xx/210+1))/50,0,1))  # 아래쪽 틈은 불투명하게
    t=np.clip((yy-h+160)/150,0,1)[...,None]; s.c=s.c*(1-t)+hexc(c)*t; s.save('snow-'+p,q=68)
def glow(k,cols,n):
    # 노을: 지평선에 가까울수록 촘촘해지는 가로 획
    w,h=1600,640; s=Sheet(PALETTE[k]['bg'],int(k)+40,1,w,h)
    for _ in range(n):
        t=s.r.beta(1.15,2.6); y=h-20-t*(h-60); x=s.r.uniform(-60,w+20); l=s.r.uniform(110,360)*(1.1-t*.6); c=cols[min(len(cols)-1,int(np.clip(t*1.5+s.r.normal(0,.13),0,.99)*len(cols)))]
        s.line([(x,y),(x+l*.35,y-s.r.uniform(2,9)),(x+l*.7,y+s.r.uniform(-4,5)),(x+l,y-s.r.uniform(0,8))],s.r.uniform(13,24),c,.80-t*.22,jit=1.0)
    s.save('glow-'+k,q=74)
def heaven():
    for n,c,seed in (('sunrise','#dc5f38',4),('sun','#f7cd62',6)):
        s=Sheet('#efdca6',seed,1,220,220); s.fill(circ(110,110,74),c,17,.66,ang=-.6,p=.98,passes=2,over=2.5); s.line(circ(110,110,77,n=14,ext=.5),7,c,.9,jit=1.6); s.save(n,q=84)
    s=Sheet('#26314f',5,1,220,220); s.fill(circ(104,112,78),'#f6e6b4',9,.6,ang=.8,p=.98,passes=2,over=1); yy,xx=np.mgrid[0:220,0:220]; s.a*=np.clip((np.hypot(xx-123,yy-102)-73+fld(2.2,s.r,220,220)*1.4)/3,0,1).astype(np.float32); s.save('moon',q=84)
    s=Sheet('#26314f',9,1,1600,900)
    for _ in range(74):
        x,y=s.r.uniform(10,1590),900*s.r.beta(1,1.5)*.86; r=s.r.uniform(3.5,13)
        if r>9: [s.line([(x-a,y-b),(x+a,y+b)],4.6,'#f3e3b4',.95,jit=.3) for a,b in ((r,0),(0,r),(r*.6,r*.6))]
        else: s.line([(x,y),(x+2,y+1)],min(r,7),'#efe4c6',.95,jit=.3)
    s.save('stars',q=74)
    glow('06',['#e79a86','#d98a9a','#a97fa6'],150); glow('08',['#f2a04e','#f0856a','#f3b9a4','#f6d29a'],210); glow('16',['#d8512f','#e9793f','#f0b04e','#d77a72'],270); glow('18',['#e8703f','#d95a5c','#a8567a'],200)
if __name__=='__main__':
    S={}
    for name,fn in dict(line=A,fill=B,branch=C).items():
        for d in (0,1):
            s,preset,cand=draft(fn,d); s.save(f'tree-{name}'+'-dark'*d,(TOP,BOT))
        S[name]=slots(preset,cand)
    (ROOT/'lib/slots.json').write_text(json.dumps(S))
    for k in 'bauble star snowman ginger cane mitten bell gift'.split()+['stocking','reindeer']+'snowflake santahat wreath candle heart bird house cocoa tangerine fishbread sweetpotato'.split():
        for d in (0,1): s=Sheet(INK[d],11,d,160,160); orn(s,k,80,8,1.5); s.save('o-'+NAMES.get(k,k)+'-dark'*d,q=86)
    heaven()
    for p in PALETTE: snow(p)
    s=Sheet('#26314f',5,1,200,200)
    for k in range(2): s.line([(100+(86+3*math.sin(3*a+k))*math.cos(a+k*2),100+(86+3*math.cos(2*a))*math.sin(a+k*2)) for a in np.linspace(0,6.7,24)],6,RED,.95)
    s.save('ring')
    s=Sheet('#26314f',8,1,40,40); s.line([(16,20),(23,19)],17,'#ffffff',1.0); s.save('flake')
    r=np.random.default_rng(3); n=fld(1.0,r,400,400); a=(np.clip(np.abs(n)*6,0,22)).astype(np.uint8); v=np.where(n>0,255,0).astype(np.uint8)
    Image.fromarray(np.dstack([v,v,v,a])).save(ART/'paper.webp',quality=60)
