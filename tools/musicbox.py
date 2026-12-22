# 오르골 소리를 직접 합성해서 만듭니다. 실행: pip install numpy scipy && python tools/musicbox.py (ffmpeg 필요)
# 곡은 모두 저작권이 끝난 옛 캐럴입니다. 요즘 캐럴은 직접 연주해도 작곡가 저작권이 있으니 넣지 마세요.
import pathlib, subprocess, numpy as np
from scipy.signal import fftconvolve
from scipy.io import wavfile
SR = 44100
OUT = pathlib.Path(__file__).resolve().parent.parent / 'src/sound'
rng = np.random.default_rng(24)
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
midi = lambda s: 12 * (int(s[-1]) + 1) + N[s[0]]

# 마디마다 "음 박 음 박 ..." 이고 | 로 나눕니다.
bars = lambda t: [b.strip() for b in t.replace('\n', '|').split('|') if b.strip()]
JOY = '''C6 1 B5 .75 A5 .25|G5 1.5 F5 .5|E5 1 D5 1|C5 1.5 G5 .5|A5 1.5 A5 .5|B5 1.5 B5 .5|C6 1.5 C6 .5
C6 .5 B5 .5 A5 .5 G5 .5|G5 .75 F5 .25 E5 .5 C6 .5|C6 .5 B5 .5 A5 .5 G5 .5|G5 .75 F5 .25 E5 .5 E5 .5
E5 .5 E5 .5 E5 .5 E5 .25 F5 .25|G5 1.5 F5 .25 E5 .25|D5 .5 D5 .5 D5 .5 D5 .25 E5 .25|F5 1.5 E5 .25 D5 .25
C5 .5 C6 1 A5 .5|G5 .75 F5 .25 E5 .5 F5 .5|E5 1 D5 1|C5 2'''
TREE_A = 'C5 .75 C5 .25 C5 1 D5 1|E5 .75 E5 .25 E5 1.5 E5 .5|D5 .5 E5 .5 F5 1 B4 1|D5 1 C5 1.5 {} .5'
NOEL = 'C5 1.5 D5 .5 E5 .5 F5 .5|G5 2 A5 .5 B5 .5|C6 1 B5 1 A5 1|G5 2 A5 .5 B5 .5|C6 1 B5 1 A5 1|G5 1 A5 1 B5 1|C6 1 G5 1 F5 1|E5 2 E5 .5 D5 .5'
# beats 한 마디의 박 수, up 멜로디만 올리는 반음, shift 전체 조옮김, chords 마디별 화음(반 마디씩 나누면 C/G)
SONGS = {
    # Franz Xaver Gruber, 1818
    'silent-night': dict(beats=3, bpm=88, up=0, shift=-2, chords='C C C C G G C C F F C C F F C C G G C C C G C C', tune='''G5 1.5 A5 .5 G5 1|E5 3|G5 1.5 A5 .5 G5 1|E5 3|D6 2 D6 1|B5 3|C6 2 C6 1|G5 3
A5 2 A5 1|C6 1.5 B5 .5 A5 1|G5 1.5 A5 .5 G5 1|E5 3|A5 2 A5 1|C6 1.5 B5 .5 A5 1|G5 1.5 A5 .5 G5 1|E5 3
D6 2 D6 1|F6 1.5 D6 .5 B5 1|C6 3|E6 3|C6 1.5 G5 .5 E5 1|G5 1.5 F5 .5 D5 1|C5 3|C5 3'''),
    # Lowell Mason, 1839
    'joy-to-the-world': dict(beats=2, bpm=98, up=0, shift=0, chords='C C C/G C F G C C C C C C C G G C/F C C/G C ' * 2, tune=JOY + '|' + JOY),
    # James Lord Pierpont, 1857
    'jingle-bells': dict(beats=4, bpm=162, up=12, shift=-5, chords='C C C F F G G C C C C F F G G C C C C C F C G G C C C C F C G C', tune='''G4 1 E5 1 D5 1 C5 1|G4 3 G4 .5 G4 .5|G4 1 E5 1 D5 1 C5 1|A4 4|A4 1 F5 1 E5 1 D5 1|B4 4|G5 1 G5 1 F5 1 D5 1|E5 4
G4 1 E5 1 D5 1 C5 1|G4 4|G4 1 E5 1 D5 1 C5 1|A4 3 A4 1|A4 1 F5 1 E5 1 D5 1|G5 1 G5 1 G5 1 G5 1|A5 1 G5 1 F5 1 D5 1|C5 2 G5 2
E5 1 E5 1 E5 2|E5 1 E5 1 E5 2|E5 1 G5 1 C5 1.5 D5 .5|E5 4|F5 1 F5 1 F5 1.5 F5 .5|F5 1 E5 1 E5 1 E5 .5 E5 .5|E5 1 D5 1 D5 1 E5 1|D5 2 G5 2
E5 1 E5 1 E5 2|E5 1 E5 1 E5 2|E5 1 G5 1 C5 1.5 D5 .5|E5 4|F5 1 F5 1 F5 1.5 F5 .5|F5 1 E5 1 E5 1 E5 .5 E5 .5|G5 1 G5 1 F5 1 D5 1|C5 4'''),
    # O Tannenbaum, 독일 민요 (1824)
    'o-christmas-tree': dict(beats=3, bpm=68, up=12, shift=-7, chords='C C G C C C G C C G G C C C G C', tune='|'.join([TREE_A.format('G4'), TREE_A.format('G5'),
        'G5 .75 E5 .25 A5 1.5 G5 .5|G5 .75 F5 .25 F5 1.5 F5 .5|F5 .75 D5 .25 G5 1.5 F5 .5|F5 .75 E5 .25 E5 1.5 G4 .5', TREE_A.format('G4')])),
    # The First Noel, 영국 민요 (1833)
    'the-first-noel': dict(beats=3, bpm=96, up=0, shift=2, chords='C C F C F G C/G C C C F C F G C/G C C C F C F G C/G C', tune='|'.join([NOEL, NOEL,
        'C5 1.5 D5 .5 E5 .5 F5 .5|G5 2 C6 .5 B5 .5|A5 2 A5 1|G5 3|C6 1 B5 1 A5 1|G5 1 A5 1 B5 1|C6 1 G5 1 F5 1|E5 2 E5 .5 D5 .5'])),
}
ARP = dict(C=('C4', 'G4', 'E5'), G=('G3', 'D4', 'B4'), F=('F3', 'C4', 'A4'))

def tine(m, vel):
    # 빗살을 퉁기는 소리: 기음 + 빨리 사라지는 높은 배음 + 아주 짧은 딸깍
    f = 440 * 2 ** ((m - 69) / 12) * (1 + rng.normal(0, .0006)); d = 2.6 * (440 / f) ** .55
    t = np.arange(int(SR * min(d * 2.2, 6))) / SR
    x = np.exp(-t / d * 2.3) * np.sin(2 * np.pi * f * t)
    for r, a, k in ((2.003, .16, 3.2), (3.01, .07, 5), (6.27, .11 * vel, 16)):
        if f * r < 15000: x += a * np.exp(-t / d * k) * np.sin(2 * np.pi * f * r * t + r)
    n = int(SR * .006); x[:n] += rng.standard_normal(n) * np.linspace(1, 0, n) ** 2 * .05
    a = int(SR * .0015); x[:a] *= np.linspace(0, 1, a); e = int(SR * .05); x[-e:] *= np.linspace(1, 0, e)
    return x * vel

def render(tune, chords, beats, bpm, up, shift):
    tune, chords = bars(tune), chords.split(); assert len(tune) == len(chords), (len(tune), len(chords))
    beat = 60 / bpm; total = int(len(tune) * beats * beat * SR); tail = SR * 8
    L, R = np.zeros(total + tail), np.zeros(total + tail)
    def play(m, at, vel, pan):
        x = tine(m + shift, vel); i = max(0, int((at + rng.normal(0, .006)) * SR)); x = x[:len(L) - i]
        L[i:i + len(x)] += x * np.cos(pan * np.pi / 2); R[i:i + len(x)] += x * np.sin(pan * np.pi / 2)
    step, order = {2: (.5, (0, 1, 2, 1)), 3: (1, (0, 1, 2)), 4: (1, (0, 1, 2, 1))}[beats]  # 반주: 화음을 하나씩 뜯는다
    for b, (bar, ch) in enumerate(zip(tune, chords)):
        p = bar.split(); t = b * beats * beat; ds = [float(v) for v in p[1::2]]; assert abs(sum(ds) - beats) < 1e-9, bar
        for note, d in zip(p[::2], ds): m = midi(note) + up; play(m, t, .62 + rng.normal(0, .03), .5 + (m - 76) * .012); t += d * beat
        parts = ch.split('/')
        for k, n in enumerate(order):
            c = parts[-1] if k >= len(order) / 2 and len(parts) > 1 else parts[0]
            if len(parts) > 1 and k == (len(order) + 1) // 2: n = 0
            play(midi(ARP[c][n]), (b * beats + k * step) * beat, .27 if k else .34, .38 + n * .1)
    # 작은 방 울림
    n = int(SR * 1.5); env = np.exp(-np.arange(n) / SR * 4.2)
    out = []
    for c in (L, R):
        ir = rng.standard_normal(n) * env; ir = np.convolve(ir, np.ones(9) / 9, 'same'); ir /= np.sqrt((ir ** 2).sum())
        w = c + .20 * fftconvolve(c, ir)[:len(c)]
        end = total + int(SR * 2.5); w = w[:end].copy(); f = SR * 2  # 마지막 울림이 자연스럽게 사라진 뒤 처음으로 돌아간다
        w[-f:] *= np.linspace(1, 0, f) ** 1.5
        out.append(w)
    y = np.stack(out, 1); return y / np.abs(y).max() * .8, len(y) / SR

if __name__ == '__main__':
    for name, song in SONGS.items():
        y, dur = render(**song)
        wavfile.write(f'/tmp/{name}.wav', SR, (y * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'/tmp/{name}.wav', '-b:a', '96k', str(OUT / f'{name}.mp3')], check=True)
        print(name, '길이', round(dur, 4), '초')
