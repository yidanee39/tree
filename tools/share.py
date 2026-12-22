# 카톡 등에 링크를 보냈을 때 나오는 미리보기 그림(og.jpg)과 파비콘을 그립니다. 실행: python tools/share.py
import pathlib, numpy as np
from PIL import Image
import draw as D
PUB = pathlib.Path(__file__).resolve().parent.parent / 'public'

class Zoom:
    # 같은 그림을 확대해서 다시 긋는다 (사진처럼 늘리지 않아 결이 또렷함)
    def __init__(s, sheet, k, dx, dy): s.s, s.k, s.o = sheet, k, np.array([dx, dy]); s.r = sheet.r; s.dark = sheet.dark
    def t(s, p): return np.array(p, float) * s.k + s.o
    def line(s, pts, w, col, p=.8, taper=True, jit=1.2, raw=False):
        s.s.line(s.t(D.curve(pts) if not raw else pts), w * s.k, col, p, taper, jit * s.k, True)
    def fill(s, poly, col, w=9, gap=.8, ang=-.7, p=.72, passes=1, over=2, raw=False):
        s.s.fill(s.t(poly if raw else D.curve(list(poly) + [poly[0]])), col, w * s.k, gap, ang, p, passes, over * s.k, True)

def paper(bg, w, h):
    im = Image.new('RGB', (w, h), bg); t = Image.open(D.ART / 'paper.webp')
    for x in range(0, w, 400):
        for y in range(0, h, 400): im.paste(t, (x, y), t)
    return im
def flat(sheet):
    a = sheet.a[..., None]; rgb = np.where(a > .01, (sheet.c - (1 - a) * sheet.paper) / np.maximum(a, .01), 0)
    return Image.fromarray((np.clip(np.concatenate([rgb, a], -1), 0, 1) * 255 + .5).astype(np.uint8))

OG = '08'  # 해돋이 (palette.json 의 시간대)
HANG = [('bauble', 448, 508), ('snowman', 325, 585), ('sweetpotato', 480, 640), ('fishbread', 285, 705), ('mitten', 545, 745),
        ('heart', 440, 778), ('ginger', 335, 822), ('cane', 208, 812), ('gift', 622, 838)]
def og():
    c = D.PALETTE[OG]; im = paper(c['bg'], 1200, 630)
    g = Image.open(D.ART / (c['sky'] + '.webp')).convert('RGBA'); g = g.resize((int(g.width * 1.5), int(g.height * 1.5)), Image.LANCZOS)
    im.paste(g, ((1200 - g.width) // 2, 660 - g.height), g)
    m = Image.open(D.ART / (c['body'] + '.webp')).convert('RGBA').resize((250, 250)); im.paste(m, (130, 400), m)
    s = D.Sheet(c['bg'], 13, int(c['dark']), 1200, 630); z = Zoom(s, .93, 600 - 392 * .93, 78 - 352 * .93)
    D.C(z)
    for k, x, y in HANG: D.orn(z, k, x, y, 1.22)
    t = flat(s); im.paste(t, (0, 0), t)
    for _ in range(30):
        f = Image.open(D.ART / 'flake.webp').resize((int(s.r.uniform(8, 18)),) * 2); im.paste(f, (int(s.r.uniform(0, 1180)), int(s.r.uniform(0, 610))), f)
    im.save(PUB / 'og.jpg', quality=88)

def icon():
    s = D.Sheet('#d9d8cc', 12, 1, 512, 512)
    s.fill([(226, 420), (288, 420), (290, 496), (224, 496)], '#8a5a3a', 26, .6, 1.5, 1.2, 2, 1)
    for poly, c, a in (([(256, 250), (350, 340), (462, 436), (256, 448), (50, 436), (162, 340)], '#2f6a5c', -.3), ([(256, 160), (340, 250), (418, 330), (256, 342), (94, 330), (172, 250)], '#46814f', .4), ([(256, 70), (310, 150), (362, 222), (256, 232), (150, 222), (202, 150)], '#79a653', -.5)):
        s.fill(poly, c, 34, .6, a, 1.25, 2, 1)
    star = [(256 + r * np.cos(t), 74 + r * np.sin(t)) for r, t in ((70 if i % 2 == 0 else 32, -np.pi / 2 + i * np.pi / 5) for i in range(10))]
    s.fill(np.vstack([D.curve([a, b]) for a, b in zip(star, star[1:] + star[:1])]), '#eab03a', 20, .6, -.5, 1.3, 2, .5, True)
    for x, y, c in ((205, 300, '#c8432f'), (318, 385, '#c8432f'), (300, 205, '#f6ecd6'), (150, 395, '#f6ecd6')): s.line([(x, y), (x + 3, y + 2)], 46, c, 1.4, jit=.5)
    t = flat(s)
    t.resize((96, 96), Image.LANCZOS).save(PUB / 'favicon.png')
    t.resize((48, 48), Image.LANCZOS).save(PUB / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    b = paper('#26314f', 512, 512); u = t.resize((390, 390), Image.LANCZOS); b.paste(u, (61, 56), u); b.resize((180, 180), Image.LANCZOS).save(PUB / 'apple-touch-icon.png')
og(); icon()
