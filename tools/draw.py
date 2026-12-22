# 크레파스 드로잉 엔진: 획(cairo) x 종이 결(grain) 을 여러 겹 쌓아 그림을 만듭니다.
# 실행: pip install numpy scipy opencv-python-headless cairocffi cairosvg pillow && python tools/draw.py [ornaments tree bits sky land]
import json, re, sys, math, numpy as np, cv2, cairocffi as cairo, cairosvg, io
from scipy.ndimage import gaussian_filter
from PIL import Image
rng = np.random.default_rng(12)
import pathlib
HERE = pathlib.Path(__file__).parent
OUT = str(HERE.parent / 'src/art') + '/'
import os; os.makedirs(OUT, exist_ok=True)
hexc = lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
def mix(a,b,t): return a*(1-t)+b*t
def noise(h,w,s):
    n = rng.standard_normal((h,w)).astype(np.float32)
    n = gaussian_filter(n,s,mode='wrap'); return n/n.std()
def uni(n):
    from scipy.special import erf
    return .5*(1+erf(n/1.414)).astype(np.float32)
class Paper:
    def __init__(s,w,h,g):
        s.w,s.h,s.g=w,h,g
        s.c=np.zeros((h,w,4),np.float32)
        s.grain=uni(noise(h,w,.75*g)*.75+noise(h,w,2.2*g)*.65)
        s.wx,s.wy=noise(h,w,14*g),noise(h,w,14*g)
        s.edge=noise(h,w,1.6*g)
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32); s.xx,s.yy=xx,yy
    def over(s,rgb_pre,a):
        s.c*= (1-a)[...,None]; s.c[...,:3]+=rgb_pre; s.c[...,3]+=a
    def press(s,p,soft=.22): return np.clip((p-s.grain)/soft+.5,0,1)
    def surf(s):
        f=cairo.ImageSurface(cairo.FORMAT_ARGB32,s.w,s.h); return f,cairo.Context(f)
    def arr(s,f):
        a=np.frombuffer(f.get_data(),np.uint8).reshape(s.h,f.get_stride()//4,4)[:,:s.w].astype(np.float32)/255
        return a[...,2::-1],a[...,3]
    def wobble(s,m,k=1.6):
        k*=s.g; return cv2.remap(m,s.xx+s.wx*k,s.yy+s.wy*k,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    def rough(s,m,r=1.0):
        b=cv2.GaussianBlur(m,(0,0),1.1*s.g*r); return np.clip((b+np.clip(s.edge,-2.4,2.4)*.13-.5)*3+.5,0,1)*(b>.12)
    def flat(s,m,col,p):
        a=m*s.press(p); s.over(a[...,None]*col.astype(np.float32),a)
    def strokes(s,lst,mask=None,p=.6):
        f,x=s.surf(); x.set_line_cap(cairo.LINE_CAP_ROUND)
        for pts,w,col in lst:
            x.set_source_rgba(*np.clip(col,0,1),1); x.set_line_width(w); x.move_to(*pts[0])
            if len(pts)==3: x.curve_to(*pts[1],*pts[1],*pts[2])
            else: [x.line_to(*q) for q in pts[1:]]
            x.stroke()
        rgb,a=s.arr(f); k=s.press(p)
        if mask is not None: k=k*mask
        s.over(rgb*k[...,None],a*k)
    def hatch(s,mask,cols,ang,p,sp=3.2,ln=34,w=2.8,jit=.05,dens=1.0):
        g=s.g; ys,xs=np.nonzero(mask[::4,::4]>.15)
        if len(xs)==0: return
        area=len(xs)*16; n=int(area/(sp*ln*g*g)*dens)+6; idx=rng.integers(0,len(xs),n); L=[]
        for i in idx:
            cx,cy=xs[i]*4+rng.uniform(-2,2),ys[i]*4+rng.uniform(-2,2)
            a=ang+rng.normal(0,.09); l=ln*g*rng.uniform(.5,1.2)/2; dx,dy=math.cos(a)*l,math.sin(a)*l; b=rng.normal(0,.12)*l
            col=cols[rng.integers(len(cols))]*(1+rng.normal(0,jit))+rng.normal(0,jit*.35,3)
            L.append((((cx-dx,cy-dy),(cx-dy/l*b,cy+dx/l*b),(cx+dx,cy+dy)),w*g*rng.uniform(.6,1.3),col))
        s.strokes(L,mask,p)
    def crayon(s,m,col,ang=-.9,shade=.9,outline=.55,ln=34,wob=1.6,light=(-.6,-.8),rough=1.0,line=1.0,under=.3):
        m=s.rough(s.wobble(m,wob),rough)
        ys,xs=np.nonzero(m>.3)
        if len(xs)<8: return
        x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
        t=((s.xx-(x0+x1)/2)/max(x1-x0,1)*light[0]+(s.yy-(y0+y1)/2)/max(y1-y0,1)*light[1])
        t=np.clip(t+.5,0,1)
        dark=mix(col*.62,hexc('#3d2438'),.18); lite=mix(col,hexc('#fff0cf'),.42)
        warm=mix(col,hexc('#d98a4e'),.16); cool=mix(col,hexc('#5a6a92'),.16)
        s.flat(m,mix(col,hexc('#f3e2c2'),under),2.0); s.flat(m,col*.93,.84)
        s.hatch(m,[col,warm,cool,mix(col,lite,.35)],ang,.6,ln=ln)
        s.hatch(m*np.clip(1.15-t*2.1,0,1),[dark,mix(col,dark,.6)],ang+.12,.62*shade,ln=ln*.8)
        s.hatch(m*np.clip(t*2.1-1.05,0,1),[lite],ang-.1,.5*shade,ln=ln*.7,w=2.4)
        if outline:
            r=max(1,int(1.3*s.g*line)); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
            e=cv2.GaussianBlur(m-cv2.erode(m,k),(0,0),.5*s.g)
            s.flat(np.clip(e*1.2,0,1),dark*.9,outline)
    def save(s,name,size=None,q=82,crop=None):
        a=np.clip(s.c[...,3:],0,1); rgb=np.where(a>1e-3,s.c[...,:3]/np.maximum(a,1e-3),0)
        im=(np.clip(np.concatenate([rgb,a],-1),0,1)*255+.5).astype(np.uint8)
        if (im[...,3]>250).all(): im=im[...,:3]
        im=Image.fromarray(im)
        if size: im=im.resize(size,Image.LANCZOS)
        im.save(OUT+name+'.webp',quality=q,method=6); print(name,im.size,os.path.getsize(OUT+name+'.webp')//1024,'KB')
def svgmask(el,vb,w,h):
    png=cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" height="{h}">{el}</svg>'.encode(),output_width=w,output_height=h)
    a=np.array(Image.open(io.BytesIO(png)).convert('RGBA'),np.float32)/255
    return a[...,3]
WARM={'#c22f45':'#b0402f','#9c1f35':'#8a2f28','#d3263f':'#b8432f','#e9c46a':'#c99a45','#f4c04e':'#e0a63f','#f7c950':'#e2aa42','#d99a26':'#c07e2c','#dc9f2c':'#c07e2c','#eab23f':'#d79c3c','#cb8d23':'#ad7428','#2f8f6b':'#5d7f55','#1f6b52':'#48694a','#3a6fb0':'#5d7f9b','#2b578e':'#48677f','#4c86cb':'#7596ab','#d9637a':'#c4705f','#fbeedb':'#f3e4c6','#fdfaf3':'#f6ecd8','#fdf6ec':'#f6ecd8','#cfdcec':'#cfcfd0','#2c3357':'#3f3a4a','#dccfc0':'#d3bf9f','#ee8b3a':'#d5793a','#fbd4d4':'#f0c9b0'}
def ornaments():
    for k,mk in json.load(open(HERE/'ornaments.json')).items():
        P=Paper(480,480,2.5)
        mk=re.sub(r'<(\w+)([^>]*)></\1>',r'<\1\2/>',mk)
        for el in re.findall(r'<(?:path|circle|rect|ellipse)[^>]*/>',mk):
            st=re.search(r'stroke="(#\w+)"',el); fi=re.search(r'fill="(#\w+)"',el)
            c=(fi or st).group(1); m=svgmask(el,'-1 -1 50 50',480,480)
            small=m.sum()<2600
            P.crayon(m,hexc(WARM.get(c,c)),ang=-.95+rng.normal(0,.15),ln=22,wob=.8,rough=.55 if small else .9,outline=0 if small else .5,line=.8)
        P.save('o-'+k,(240,240),84)
def tree():
    S=2.5; W,H=1000,1300; P=Paper(W,H,2.0)
    pal=[hexc(c) for c in ('#2f4a3a','#3b5c44','#4c6f4c','#66824f','#8a9a58','#35565a')]
    def sil(top,bot,half):
        ys=np.linspace(0,1,40); L=[(200-half*(t**1.2),top+(bot-top)*t) for t in ys]; R=[(400-x,y) for x,y in L[::-1]]
        n=int(half/9); B=[(200+half-(2*half)*i/n, bot+(7 if i%2 else -3)+rng.normal(0,2)) for i in range(1,n)]
        return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in L[:]+B[::-1]+R[:])+'z'
    trunk=svgmask('<path d="M184 440h32l5 66q-22 6-43 0z" fill="#000"/>','0 0 400 520',W,H)
    P.crayon(trunk,hexc('#7a5238'),ang=1.5,ln=30,wob=1)
    for (top,bot,half) in [(325,464,172),(255,388,148),(185,312,122),(115,236,95),(52,162,64)]:
        P.flat(P.rough(P.wobble(svgmask(f'<path d="{sil(top,bot-4,half*.95)}" fill="#000"/>','0 0 400 520',W,H),1.5)),pal[0]*.92,1.5)
        for band in range(7):
            hi=1-band/7; lo=hi-1/7-.05; L=[]
            for _ in range(int(16+half*1.05)):
                t=np.clip(rng.uniform(lo,hi),0.02,1); hw=half*t**1.2; u=rng.uniform(-1,1); x=200+u*hw*.95; y=top+(bot-top)*t-6
                l=rng.uniform(11,23)*(.6+.4*t); dx=u*.95+rng.normal(0,.12); dy=.8+rng.normal(0,.1); q=math.hypot(dx,dy); dx,dy=dx/q*l,dy/q*l
                lit=.5-u*.38-(t-.45)*.45+rng.normal(0,.2)
                c=pal[0] if lit<.18 else pal[5] if lit<.3 else pal[1] if lit<.48 else pal[2] if lit<.72 else pal[3] if lit<.93 else pal[4]
                pts=((x,y),(x+dx*.45,y+dy*.75),(x+dx*1.05,y+dy*.95))
                L.append((tuple((a*S,b*S) for a,b in pts),rng.uniform(2.2,4.2)*S,c*(1+rng.normal(0,.05))))
            P.strokes(L,None,.78)
        L=[]  # 가지 끝에 얹힌 눈
        for _ in range(int(half/7)):
            u=rng.uniform(-.95,.95); x=200+u*half; y=bot-rng.uniform(4,13); l=rng.uniform(5,11)
            L.append((((x*S,y*S),((x+l*.5)*S,(y+1.5)*S),((x+l*np.sign(u))*S,(y+4)*S)),rng.uniform(2,3.4)*S,hexc('#efe6d2')))
        P.strokes(L,None,.5)
    G=[[(150,150),(205,186),(242,214)],[(128,232),(196,288),(282,304)],[(94,306),(186,390),(316,386)]]
    for i,(a,b,c) in enumerate(G):
        at=lambda t:tuple(((1-t)**2*a[k]+2*t*(1-t)*b[k]+t*t*c[k])*S for k in (0,1))
        P.strokes([([at(t) for t in np.linspace(0,1,30)],1.7*S,hexc('#c9a062'))],None,.8)
        n=6+i*2; L=[]
        for k in range(n+1):
            x,y=at((k+.5)/(n+1)); y+=3*S; col=hexc(['#f0c867','#d9745a','#a9c3c4','#f4e6c4'][(k+i)%4])
            L.append((((x-.5,y-1),(x+.5,y+2)),7.6*S,col))
        P.strokes(L,None,.92)
    for el in ('<path d="M200 14l11 23 25 3-18.500 17.500 4.500 25-22-12-22 12 4.500-25-18.500-17.500 25-3z" fill="#e2aa42"/>',):
        P.crayon(svgmask(el,'0 0 400 520',W,H),hexc('#e2aa42'),ln=26,wob=1.2)
    P.save('tree',q=80)
SKY=dict(dawn=['#4d4c76','#86708f','#cf9a92','#efc6a4'],morning=['#93b8c4','#bfd2cb','#ecdcbb','#f4e0bb'],noon=['#6c9fba','#98bdc9','#c9dad3','#e9e4d0'],afternoon=['#c9794f','#dc9c60','#ecc182','#f4d9a6'],night=['#1f2745','#2c385e','#434e78','#6a6a8c'])
LAND=dict(dawn=('#8b7796','#5f567a','#c4a9b0','#f3e4e0'),morning=('#b3c4ba','#7d9a86','#e3dcc4','#fbf6ea'),noon=('#a9c3c4','#6f9390','#dbe3da','#fbfaf3'),afternoon=('#c98a66','#8d5c49','#ecc79a','#fcefdc'),night=('#3a4467','#232c4a','#8b91b0','#dcdfeb'))
def sky(p):
    W,H=900,1260; P=Paper(W,H,2.2); st=[hexc(c) for c in SKY[p]]; paper=hexc('#f6ead2') if p!='night' else hexc('#7d7a92')
    def at(t): t=np.clip(t,0,.9999)*3; i=int(t); return mix(st[i],st[i+1],t-i)
    P.c[...,:3]=np.array([mix(at(y/H/.78),paper,.12) for y in range(H)],np.float32)[:,None,:]; P.c[...,3]=1
    for r,pr in ((0,.62),(1,.5)):
        L=[]
        for _ in range(3000):
            x,y=rng.uniform(-60,W+60),rng.uniform(-30,H+30); l=rng.uniform(45,120); a=-.42+.16*math.sin(x/260+y/330)+rng.normal(0,.07)
            c=at((y+rng.normal(0,55))/H/.78)*(1+rng.normal(0,.028)); c=mix(c,[hexc('#f3c6a0'),hexc('#8fa3bd')][rng.integers(2)],abs(rng.normal(0,.06)))
            dx,dy=math.cos(a)*l,math.sin(a)*l
            L.append((((x-dx,y-dy),(x+rng.normal(0,5),y-6),(x+dx,y+dy)),rng.uniform(8,17),c))
        P.strokes(L,None,pr)
    if p in('night','dawn'):
        L=[]
        for _ in range(95 if p=='night' else 34):
            x,y=rng.uniform(0,W),H*rng.beta(1,1.7)*.75; r=rng.uniform(.4,2)
            if y<H*.17 and abs(x-W/2)<W*.27: continue  # 제목 자리는 비움
            L.append((((x-r,y),(x+r,y+.6)),rng.uniform(3,6.5),hexc('#f6e7bd')))
        P.strokes(L,None,.86)
    P.save('sky-'+p,q=78)
def land(p):
    W,H=1600,520; P=Paper(W,H,2.2); far,pine,near,snow=[hexc(c) for c in LAND[p]]; V=f'0 0 {W} {H}'
    M=lambda d:svgmask(f'<path d="{d}" fill="#000"/>',V,W,H)
    P.crayon(M('M-20 210C200 90 400 100 620 190S980 240 1160 150s300-50 460 40v400H-20z'),far,under=.12,ang=-.3,ln=70,shade=.7,outline=.4,light=(-.2,-.9))
    def pines(L0,s,c):
        for x,y in L0:
            h=s*rng.uniform(.85,1.2); L=[(((x,y+4),(x,y-h)),5,c*.8)]
            for i in range(46):
                t=rng.uniform(0,1)**.8; sgn=rng.choice([-1,1]); hw=h*.32*t; yy=y-h+h*t*.95
                L.append((((x,yy-6),(x+sgn*hw*.6,yy),(x+sgn*hw,yy+7)),rng.uniform(4,7),c*(1+rng.normal(0,.09))+(.05 if sgn<0 else -.02)))
            P.strokes(L,None,.8)
    pines([(70,215),(125,200),(190,225),(430,185),(1080,215),(1130,195),(1185,220),(1430,190),(1490,200),(1545,215)],95,pine)
    P.crayon(M('M-20 300c260-90 480-50 720-6s480 30 660-14 200-30 260-6v300H-20z'),near,under=.12,ang=-.2,ln=80,shade=.75,outline=.35,light=(-.2,-.9))
    # 언덕 위 작은 집
    hx,hy=548,292; lit=p in('dawn','afternoon','night'); wall=mix(hexc('#c9a27c'),far,.35 if p=='night' else .12)
    P.crayon(M(f'M{hx-38} {hy-44}h76v50h-76z'),wall,ang=1.4,ln=22,outline=.5)
    P.crayon(M(f'M{hx+16} {hy-92}h13v30h-13z'),mix(hexc('#8a4b3a'),pine,.25),ln=14,outline=.5)
    P.crayon(M(f'M{hx-52} {hy-40}L{hx} {hy-84}L{hx+52} {hy-40}z'),mix(hexc('#f4ead6'),near,.35),ln=24,outline=.5)
    P.crayon(M(f'M{hx-24} {hy-28}h17v18h-17z'),hexc('#f3c25a') if lit else hexc('#7b6a5c'),ln=10,outline=.5,shade=.3)
    P.crayon(M(f'M{hx+6} {hy-30}h16v36h-16z'),mix(hexc('#7a4a34'),pine,.2),ang=1.5,ln=14,outline=.5)
    pines([(330,300),(376,312),(1240,300),(1295,312)],120,mix(pine,near,.1))
    m=P.rough(P.wobble(M(f'M-20 440C300 372 520 366 800 366s520 8 820 76v100H-20z'),2)); P.flat(m,snow,1.6)
    fade=m*np.clip((H-30-P.yy)/90,0,1)
    P.hatch(fade,[mix(snow,near,.45),mix(snow,far,.22),mix(snow,hexc('#ffffff'),.6)],-.12,.42,ln=80,w=4,sp=6,jit=.01)
    P.save('land-'+p,q=74)
def bits():
    P=Paper(300,300,2.4); P.crayon(svgmask('<circle cx="150" cy="150" r="112"/>','0 0 300 300',300,300),hexc('#f4d48a'),ln=40,wob=1.1,outline=0,shade=.7); P.save('sun',(220,220))
    P=Paper(300,300,2.4); P.crayon(svgmask('<path d="M186 38A114 114 0 1 0 262 206 96 96 0 0 1 186 38z"/>','0 0 300 300',300,300),hexc('#f1e2b4'),ln=34,wob=1.1,outline=0,shade=.6); P.save('moon',(220,220))
    P=Paper(1000,130,2.2); m=svgmask('<path d="M22 12q470-7 956 0 14 50 0 106-480 7-956 0-13-52 0-106z"/>','0 0 1000 130',1000,130); m=P.rough(P.wobble(m,1.4),1.5)
    b=hexc('#9c3a2c'); P.flat(m,b,1.12); P.hatch(m,[b*.9,b*1.08,mix(b,hexc('#c5603c'),.25)],-.25,.62,ln=70,w=4,jit=.03); P.save('btn')
    for n,c in(('ring','#9c3a2c'),('spot','#fbf1da')):
        P=Paper(260,260,2.2); L=[]
        for k in range(2 if n=='ring' else 3):
            ph=rng.uniform(0,6); r=112+rng.normal(0,3) if n=='ring' else 84+rng.normal(0,7)
            L.append(([(130+(r+3*math.sin(3*a+ph))*math.cos(a+ph),130+(r+3*math.cos(2*a+ph))*math.sin(a+ph)) for a in np.linspace(0,6.6,60)],7 if n=='ring' else 13,hexc(c)))
        P.strokes(L,None,.72); P.save(n,(200,200) if n=='ring' else (96,96))
    P=Paper(64,64,2); P.crayon(svgmask('<circle cx="32" cy="32" r="20"/>','0 0 64 64',64,64),hexc('#fffaf0'),wob=.12,outline=0,shade=.1); P.save('flake',(32,32))
    g=uni(noise(320,320,.8)*.8+noise(320,320,2.4)*.6); a=(np.clip(g-.55,0,1)*46).astype(np.uint8)
    Image.fromarray(np.dstack([np.full_like(a,120),np.full_like(a,92),np.full_like(a,80),a])).save(OUT+'paper.webp',quality=70)
jobs=sys.argv[1:] or ['ornaments','tree','bits','sky','land']
for j in jobs:
    if j in('sky','land'): [globals()[j](p) for p in SKY]
    else: globals()[j]()
