# 크리스마스 당일 화면의 그림: 크레용 글씨, 별빛, 폭죽, 꼬마전구
# 실행: python tools/christmas.py
import math, numpy as np
import draw as D
PAPER = '#26314f'

def spokes(s, c, n, r0, r1, w, col, turn=0, dot=0):
    for i in range(n):
        a = (i + turn) / n * 2 * math.pi + s.r.normal(0, .035); u = np.array([math.cos(a), math.sin(a)]); e = r1 * s.r.uniform(.93, 1.05)
        s.line([c + u * r0 * s.r.uniform(.92, 1.08), c + u * e], w, col, 1.0, jit=.9)
        if dot: q = c + u * (e + dot * 1.7); s.line([q, q + [2, 1]], dot, col, 1.2, taper=False, jit=.3)

def burst(name, seed, main, sub, tip):
    s = D.Sheet(PAPER, seed, 1, 900, 900); c = np.array([450., 450.])
    spokes(s, c, 14, 96, 372, 13, main, 0, 20); spokes(s, c, 14, 120, 262, 11, sub, .5, 15); spokes(s, c, 14, 292, 330, 9, tip, .5)
    s.save(name, q=80)

# 글씨: 한 칸을 100 x 100 으로 보고 획을 하나씩 긋습니다
S = 2.0  # 글자 한 칸 100 x 100 을 200px 로
ㅡ, ㅣ = [(8, 80), (50, 77), (92, 79)], [(83, 12), (81, 50), (82, 92)]
ㅁ = lambda x, y, w=38, h=42: [[(x, y), (x + 1, y + h)], [(x, y + 1), (x + w, y - 1)], [(x + w, y - 1), (x + w - 1, y + h + 1)], [(x + 1, y + h), (x + w, y + h)]]
ㅅ = [[(51, 12), (42, 36), (17, 58)], [(45, 32), (62, 46), (83, 57)]]
ㄹ = [[(14, 25), (55, 23)], [(55, 23), (54, 47)], [(54, 47), (16, 49)], [(16, 49), (15, 74)], [(15, 74), (60, 70)]]
ㅋ = [[(20, 17), (74, 15)], [(74, 15), (71, 40), (58, 61)], [(22, 38), (70, 36)]]
WORDS = {
    'merry-1': [ㅁ(8, 28) + [[(54, 50), (68, 49)], [(69, 21), (68, 82)], [(87, 12), (86, 92)]], ㄹ + [ㅣ]],
    'merry-2': [ㅋ + [ㅡ], ㄹ + [ㅣ], ㅅ + [ㅡ], ㅁ(12, 29) + [[(72, 12), (71, 92)], [(72, 49), (93, 48)]], ㅅ + [ㅡ]],
}
for name, word in WORDS.items():
    s = D.Sheet('#26314f', 21, 1, int((93 * len(word) + 7) * S), int(100 * S))
    for i, strokes in enumerate(word):
        for p in strokes: s.line([((x * .9 + 5 + i * 93) * S, (y * .9 + 5) * S) for x, y in p], 10.5 * S, '#fbeecb', 1.12, taper=False, jit=1.1)
    s.save(name, q=84)
s = D.Sheet(PAPER, 31, 1, 480, 480); spokes(s, np.array([240., 240.]), 8, 112, 222, 9, '#f7d67a'); spokes(s, np.array([240., 240.]), 8, 112, 172, 9, '#f7d67a', .5); s.save('rays', q=80)
burst('burst-0', 51, '#f7d067', '#ee7a5e', '#fbeecb'); burst('burst-1', 52, '#ee7a5e', '#fbeecb', '#f7d067'); burst('burst-2', 53, '#8fc3a0', '#f7d067', '#fbeecb')
for i, c in enumerate(('#fbe7a8', '#ee7a5e', '#f5b84e')):
    s = D.Sheet(PAPER, 41 + i, 1, 64, 64); s.line([(31, 31), (34, 33)], 34, c, 1.25, taper=False, jit=.4); s.save(f'light-{i}', q=84)
