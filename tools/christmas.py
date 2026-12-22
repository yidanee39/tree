# 크리스마스 당일 화면의 그림: 크레용 글씨, 별빛, 폭죽, 꼬마전구
# 글씨는 나눔손글씨 붓(SIL Open Font License)을 크레용 결로 다시 칠한 그림입니다.
# 실행: pip install fonttools brotli && npm i --no-save @fontsource/nanum-brush-script && python tools/christmas.py
import math, pathlib, tempfile, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from scipy.ndimage import gaussian_filter
import draw as D
PAPER = '#26314f'
FONT = pathlib.Path(__file__).resolve().parent.parent / 'node_modules/@fontsource/nanum-brush-script/files/nanum-brush-script-korean-400-normal.woff2'

def write(name, text, font, seed, col='#fbeecb', bold=4, pad=26):
    b = font.getbbox(text, stroke_width=bold); w, h = b[2] - b[0] + pad * 2, b[3] - b[1] + pad * 2
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).text((pad - b[0], pad - b[1]), text, font=font, fill=255, stroke_width=bold, stroke_fill=255)
    r = np.random.default_rng(seed); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = [(gaussian_filter(r.standard_normal((h, w)), 5) * 17).astype(np.float32) for _ in range(2)]
    a = cv2.GaussianBlur(cv2.remap(np.array(m, np.float32) / 255, xx + dx, yy + dy, cv2.INTER_LINEAR), (0, 0), 2.6)
    s = D.Sheet(PAPER, seed, 1, w, h)
    press = np.clip(a * 1.5 - .25, 0, 1) * 1.02 * (1 + 2.24 * gaussian_filter(r.standard_normal((h, w)), 14))
    s.a = (np.clip((press - s.g * 1.02) / .16 + .5, 0, 1) * np.clip(a * 3 - .6, 0, 1) * .96).astype(np.float32); s.c[:] = D.hexc(col)
    s.save(name, q=84)

def spokes(s, c, n, r0, r1, w, col, turn=0, dot=0):
    for i in range(n):
        a = (i + turn) / n * 2 * math.pi + s.r.normal(0, .035); u = np.array([math.cos(a), math.sin(a)]); e = r1 * s.r.uniform(.93, 1.05)
        s.line([c + u * r0 * s.r.uniform(.92, 1.08), c + u * e], w, col, 1.0, jit=.9)
        if dot: q = c + u * (e + dot * 1.7); s.line([q, q + [2, 1]], dot, col, 1.2, taper=False, jit=.3)

def burst(name, seed, main, sub, tip):
    s = D.Sheet(PAPER, seed, 1, 900, 900); c = np.array([450., 450.])
    spokes(s, c, 14, 96, 372, 13, main, 0, 20); spokes(s, c, 14, 120, 262, 11, sub, .5, 15); spokes(s, c, 14, 292, 330, 9, tip, .5)
    s.save(name, q=80)

with tempfile.TemporaryDirectory() as d:
    t = TTFont(FONT); t.flavor = None; t.save(d + '/f.ttf'); f = ImageFont.truetype(d + '/f.ttf', 470)
    write('merry-1', '메리', f, 5); write('merry-2', '크리스마스', f, 6)
s = D.Sheet(PAPER, 31, 1, 480, 480); spokes(s, np.array([240., 240.]), 8, 112, 222, 9, '#f7d67a'); spokes(s, np.array([240., 240.]), 8, 112, 172, 9, '#f7d67a', .5); s.save('rays', q=80)
burst('burst-0', 51, '#f7d067', '#ee7a5e', '#fbeecb'); burst('burst-1', 52, '#ee7a5e', '#fbeecb', '#f7d067'); burst('burst-2', 53, '#8fc3a0', '#f7d067', '#fbeecb')
for i, c in enumerate(('#fbe7a8', '#ee7a5e', '#f5b84e')):
    s = D.Sheet(PAPER, 41 + i, 1, 64, 64); s.line([(31, 31), (34, 33)], 34, c, 1.25, taper=False, jit=.4); s.save(f'light-{i}', q=84)
