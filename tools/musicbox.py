# 오르골 소리를 직접 합성해서 만듭니다. 실행: pip install numpy scipy && python tools/musicbox.py (ffmpeg 필요)
# 곡: 고요한 밤 거룩한 밤 (Franz Xaver Gruber, 1818, 저작권 만료)
import pathlib, subprocess, numpy as np
from scipy.signal import fftconvolve
from scipy.io import wavfile
SR = 44100
OUT = pathlib.Path(__file__).resolve().parent.parent / 'src/sound'
rng = np.random.default_rng(24)
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
midi = lambda s: 12 * (int(s[-1]) + 1) + N[s[0]]

# (음, 박) 한 마디가 3박
SILENT = '''G5 1.5 A5 .5 G5 1|E5 3|G5 1.5 A5 .5 G5 1|E5 3|D6 2 D6 1|B5 3|C6 2 C6 1|G5 3
A5 2 A5 1|C6 1.5 B5 .5 A5 1|G5 1.5 A5 .5 G5 1|E5 3|A5 2 A5 1|C6 1.5 B5 .5 A5 1|G5 1.5 A5 .5 G5 1|E5 3
D6 2 D6 1|F6 1.5 D6 .5 B5 1|C6 3|E6 3|C6 1.5 G5 .5 E5 1|G5 1.5 F5 .5 D5 1|C5 3|C5 3'''.replace('\n', '|').split('|')
CHORD = 'C C C C G G C C F F C C F F C C G G C C C G C C'.split()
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

def render(tune, chords, bpm=88, shift=-2):
    beat = 60 / bpm; total = int(len(tune) * 3 * beat * SR); tail = SR * 8
    L, R = np.zeros(total + tail), np.zeros(total + tail)
    def play(m, at, vel, pan):
        x = tine(m + shift, vel); i = max(0, int((at + rng.normal(0, .006)) * SR)); x = x[:len(L) - i]
        L[i:i + len(x)] += x * np.cos(pan * np.pi / 2); R[i:i + len(x)] += x * np.sin(pan * np.pi / 2)
    for b, (bar, ch) in enumerate(zip(tune, chords)):
        p = bar.split(); t = b * 3 * beat; beats = [float(v) for v in p[1::2]]; assert sum(beats) == 3, bar
        for note, d in zip(p[::2], beats): m = midi(note); play(m, t, .62 + rng.normal(0, .03), .5 + (m - 76) * .012); t += d * beat
        for k, n in enumerate(ARP[ch]): play(midi(n), (b * 3 + k) * beat, .27 if k else .34, .38 + k * .1)
    # 작은 방 울림
    n = int(SR * 1.5); env = np.exp(-np.arange(n) / SR * 4.2)
    out = []
    for c in (L, R):
        ir = rng.standard_normal(n) * env; ir = np.convolve(ir, np.ones(9) / 9, 'same'); ir /= np.sqrt((ir ** 2).sum())
        w = c + .20 * fftconvolve(c, ir)[:len(c)]
        loop = w[:total].copy(); loop[:tail] += w[total:]  # 끝의 울림을 앞에 겹쳐 이음매를 없앤다
        out.append(np.concatenate([loop, loop[:SR // 2]]))
    y = np.stack(out, 1); return y / np.abs(y).max() * .7, total / SR

y, dur = render(SILENT, CHORD)
wavfile.write('/tmp/silent-night.wav', SR, (y * 32767).astype(np.int16))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/silent-night.wav', '-b:a', '96k', str(OUT / 'silent-night.mp3')], check=True)
print('반복 길이', round(dur, 3), '초')
