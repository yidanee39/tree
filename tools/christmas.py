# 크리스마스 당일 화면의 그림: 크레용 글씨, 꼭대기 별빛, 꼬마전구. 실행: python tools/christmas.py
import math, draw as D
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
    s = D.Sheet('#26314f', 21, 1, int(100 * S * len(word)), int(100 * S))
    for i, strokes in enumerate(word):
        for p in strokes: s.line([((x * .9 + 5 + i * 100) * S, (y * .9 + 5) * S) for x, y in p], 10.5 * S, '#fbeecb', 1.12, taper=False, jit=1.1)
    s.save(name, q=84)
s = D.Sheet('#26314f', 31, 1, 480, 480)
for i in range(16):
    a = i / 16 * 2 * math.pi + s.r.normal(0, .04); r0, r1 = 112, (222 if i % 2 == 0 else 172) + s.r.normal(0, 6)
    s.line([(240 + r0 * math.cos(a), 240 + r0 * math.sin(a)), (240 + r1 * math.cos(a), 240 + r1 * math.sin(a))], 9, '#f7d67a', .95, jit=.8)
s.save('rays', q=80)
for i, c in enumerate(('#fbe7a8', '#ee7a5e', '#f5b84e')):
    s = D.Sheet('#26314f', 41 + i, 1, 64, 64); s.line([(31, 31), (34, 33)], 34, c, 1.25, taper=False, jit=.4); s.save(f'light-{i}', q=84)
