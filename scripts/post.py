#!/usr/bin/env python3
"""Final audio for the short: voiceover + sound effects + quiet music (ducked under the voice) and an .srt file.
usage: python3 scripts/post.py <name>   ->  writes <name>.srt and mix.wav (the video is muxed by ffmpeg afterwards)."""
import json, re, subprocess, sys, wave
import numpy as np

SR = 44100
name = sys.argv[1] if len(sys.argv) > 1 else 'short'
src = open('src/timing.js').read()
DUR = float(re.search(r'DURATION = ([\d.]+)', src).group(1))
BOUNDS = json.loads(re.search(r'BOUNDS = (\[.*?\])', src).group(1))
CAPS = [(float(a), b.replace("\\'", "'"), float(c) if c else None) for a, b, c in re.findall(r"\[([\d.]+), '((?:[^'\\]|\\.)*)'(?:, ([\d.]+))?\]", src)]

# ---------------- subtitles (.srt) ----------------
def ts(t):
    h, r = divmod(t, 3600); m, s = divmod(r, 60)
    return ('%02d:%02d:%06.3f' % (h, m, s)).replace('.', ',')
with open(f'{name}.srt', 'w', encoding='utf-8') as f:
    for i, (s, txt, e) in enumerate(CAPS):
        end = e if e else (CAPS[i + 1][0] if i + 1 < len(CAPS) else DUR)
        f.write(f'{i + 1}\n{ts(s)} --> {ts(min(end, s + 2.5))}\n{txt}\n\n')

# ---------------- sound effects, all made in code ----------------
rng = np.random.default_rng(7)
N = int((DUR + 1) * SR)
sfx = np.zeros(N)
def put(t, x, g=1.0):
    i = int(t * SR); x = x[: max(0, N - i)]
    if i >= 0 and len(x): sfx[i:i + len(x)] += x * g
def env(n, a=0.01, d=0.3):  # fast attack, exponential decay
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)
def lp(x, fc):  # one-pole low-pass, fc may be an array
    fc = np.broadcast_to(fc, x.shape); a = 1 - np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a[i] * (x[i] - s); y[i] = s
    return y
def noise(n): return rng.standard_normal(n)
def whoosh(t, d=0.4, g=0.5, up=True):
    n = int(d * SR); x = noise(n); k = np.linspace(0, 1, n)
    fc = (300 + 4500 * k ** 2) if up else (4800 - 4400 * k)
    y = lp(x, fc); y *= np.sin(np.pi * k) ** 1.5; put(t, y / (np.abs(y).max() + 1e-9), g)
def thud(t, g=0.9, f0=90, d=0.25):
    n = int(0.6 * SR); tt = np.arange(n) / SR
    y = np.sin(2 * np.pi * (f0 * np.exp(-tt * 9) + 35) * tt) * env(n, 0.002, d) + 0.4 * lp(noise(n), 600) * env(n, 0.001, 0.05)
    put(t, y / np.abs(y).max(), g)
def glass(t, g=0.7):
    n = int(1.1 * SR); y = noise(n) * env(n, 0.001, 0.05); y = y - lp(y, 2500)
    for _ in range(40):
        t0 = rng.uniform(0, 0.7); f = rng.uniform(2500, 7500); m = int(0.12 * SR); tt = np.arange(m) / SR
        i = int(t0 * SR); y[i:i + m] += 0.35 * np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.03)
    put(t, y / np.abs(y).max(), g)
def splash(t, d=1.0, g=0.7):
    n = int(d * SR); y = lp(noise(n), 2500) * env(n, 0.01, d / 3); put(t, y / np.abs(y).max(), g)
def click(t, g=0.6):
    n = int(0.05 * SR); tt = np.arange(n) / SR; put(t, np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt / 0.01), g)
def buzz_down(t, d=0.8, g=0.35):
    n = int(d * SR); tt = np.arange(n) / SR; f = 160 * np.exp(-tt * 2.2)
    ph = 2 * np.pi * np.cumsum(f) / SR; y = np.sign(np.sin(ph)) * 0.5 + np.sin(ph) * 0.5; put(t, y * np.exp(-tt / 0.45), g)
def rise(t0, t1, g=0.45):
    n = int((t1 - t0) * SR); k = np.linspace(0, 1, n); f = 200 * (6 ** k)
    ph = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(ph) + 0.4 * np.sin(2 * ph)) * k ** 2; put(t0, y / np.abs(y).max(), g)
def bubbles(t0, t1, g=0.3, rate=9):
    t = t0
    while t < t1:
        m = int(0.09 * SR); tt = np.arange(m) / SR; f = rng.uniform(300, 700) * (1 + 3 * tt / 0.09)
        put(t, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.03), g * rng.uniform(0.4, 1)); t += rng.exponential(1 / rate)
def creak(t, d=0.9, g=0.4):
    n = int(d * SR); tt = np.arange(n) / SR; f = 110 + 25 * np.sin(2 * np.pi * 6 * tt) + 40 * tt
    ph = 2 * np.pi * np.cumsum(f) / SR; y = lp((ph / np.pi % 2) - 1, 900) * np.sin(np.pi * tt / d); put(t, y / np.abs(y).max(), g)

# extra sounds for this short
def clang(t, g=0.6, f0=620):
    n = int(1.3 * SR); tt = np.arange(n) / SR
    y = sum(a * np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt / d) for r, a, d in [(1, 1, 0.35), (2.76, 0.6, 0.22), (5.4, 0.4, 0.12), (8.9, 0.25, 0.07)])
    y += 0.5 * noise(n) * env(n, 0.0005, 0.012); put(t, y / np.abs(y).max(), g)
def boom(t, g=1.0):
    n = int(2.2 * SR); tt = np.arange(n) / SR
    y = np.sin(2 * np.pi * (48 * np.exp(-tt * 2.2) + 28) * tt) * env(n, 0.003, 0.7) + 0.8 * lp(noise(n), 900) * env(n, 0.002, 0.35) + 0.3 * noise(n) * env(n, 0.001, 0.04)
    put(t, y / np.abs(y).max(), g)
def crack(t, g=0.6):
    n = int(0.5 * SR); y = noise(n) * env(n, 0.0008, 0.05); y = y - lp(y, 1200)
    for k in range(7):
        i = int(rng.uniform(0, 0.3) * SR); m = int(0.04 * SR); y[i:i + m] += 0.6 * noise(m) * np.exp(-np.arange(m) / SR / 0.008)
    put(t, y / np.abs(y).max(), g)
def scrape(t, d=1.4, g=0.45):
    n = int(d * SR); k = np.linspace(0, 1, n); y = noise(n); y = y - lp(y, 2500); y *= (0.6 + 0.4 * np.sin(2 * np.pi * 38 * k * d)) * np.sin(np.pi * k) ** 0.6
    put(t, y / np.abs(y).max(), g)
def sizzle(t0, t1, g=0.22):
    n = int((t1 - t0) * SR); y = noise(n); y = y - lp(y, 3000); y *= (rng.random(n) > 0.55) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * np.arange(n) / SR) ** 2)
    put(t0, y / (np.abs(y).max() + 1e-9), g)
def flyby(t0, t1, g=0.5):
    n = int((t1 - t0) * SR); k = np.linspace(0, 1, n); y = lp(noise(n), 250 + 2800 * k ** 2) * k ** 1.5; put(t0, y / np.abs(y).max(), g)

def trumpet(t, d=1.1, g=0.5):
    n = int(d * SR); tt = np.arange(n) / SR; f = 330 + 260 * np.minimum(1, tt / 0.25) - 90 * np.maximum(0, tt - 0.7)
    ph = 2 * np.pi * np.cumsum(f) / SR; y = ((ph / np.pi % 2) - 1) * 0.6 + np.sin(ph) * 0.4
    y = lp(y, 2200) * np.minimum(1, tt / 0.06) * np.exp(-np.maximum(0, tt - 0.6) * 5) * (1 + 0.08 * np.sin(2 * np.pi * 28 * tt)); put(t, y / np.abs(y).max(), g)
def ping(t, g=0.4):
    n = int(0.9 * SR); tt = np.arange(n) / SR; put(t, (np.sin(2 * np.pi * 1760 * tt) + 0.4 * np.sin(2 * np.pi * 2637 * tt)) * np.exp(-tt / 0.25), g)
def zap(t, g=0.5):
    n = int(0.5 * SR); tt = np.arange(n) / SR; y = noise(n) * (rng.random(n) > 0.4); y = y - lp(y, 1500); y *= np.exp(-tt / 0.18)
    y += 0.6 * np.sin(2 * np.pi * 120 * tt) * np.exp(-tt / 0.2); put(t, y / np.abs(y).max(), g)
def swarm(t0, t1, g=0.3):
    n = int((t1 - t0) * SR); tt = np.arange(n) / SR; f = 210 + 20 * np.sin(2 * np.pi * 5 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; y = (np.sign(np.sin(ph)) * 0.4 + lp(noise(n), 1800) * 0.6) * (0.7 + 0.3 * np.sin(2 * np.pi * 13 * tt))
    y *= np.minimum(1, tt / 0.3) * np.minimum(1, (t1 - t0 - tt) / 0.4); put(t0, y / np.abs(y).max(), g)
def steps(t0, t1, every, g0, g1):
    t = t0
    while t < t1:
        k = (t - t0) / max(1e-9, t1 - t0); thud(t, g0 + (g1 - g0) * k, 60, 0.18); t += every

# cuts: a short whoosh at every shot change (the "Tapi" dip to black gets a riser and a hit instead)
TAPI = 7.14
for b in BOUNDS[1:]:
    if abs(b - TAPI) > 0.2: whoosh(b - 0.18, 0.32, 0.3)
T = lambda shot, local: BOUNDS[shot - 1] + local
E = lambda shot: BOUNDS[shot] if shot < len(BOUNDS) else DUR
flyby(T(1, 0.2), E(1) - 0.1, 0.35); ping(T(1, 2.3), 0.2)                                  # 1  incoming marble
for dt in (0.14, 0.71, 1.28): clang(T(2, dt), 0.22, 760)                                  # 2  knocking on the helmet
ping(T(3, 0.5), 0.22)                                                                     # 3  1.6 cm
rise(5.5, TAPI, 0.45); boom(TAPI + 0.06, 0.85)                                            # "Tapi"
click(T(4, 1.05), 0.5); clang(T(4, 1.05), 0.2, 900); thud(T(4, 2.15), 0.6, 80, 0.2)       # 4  pebble, red cross
flyby(T(5, 0.0), T(5, 2.2), 0.45); ping(T(5, 1.6), 0.35)                                  # 5  20 km/s
flyby(T(6, 0.1), E(6), 0.4); rise(T(6, 0.1), T(6, 1.7), 0.2)                              # 6  car speeds up
boom(T(7, 0.8), 0.9); crack(T(7, 0.8), 0.7); clang(T(7, 0.8), 0.5, 330); glass(T(7, 0.85), 0.35)  # 7  crash
rise(T(8, 0.0), E(8) - 0.1, 0.35); steps(T(8, 0.2), E(8) - 0.3, 0.55, 0.25, 0.6)          # 8  energy gathers
rise(T(9, 0.2), E(9), 0.3); ping(T(9, 0.6), 0.3)                                          # 9  marble sized
whoosh(T(10, 0.5), 0.5, 0.3); flyby(T(10, 1.4), E(10) + 0.2, 0.4)                         # 10 grain fired
zap(T(11, 0.25), 0.6); clang(T(11, 0.25), 0.65, 900); crack(T(11, 0.25), 0.7); sizzle(T(11, 0.3), T(11, 2.0), 0.18)  # 11 plate holed
ping(T(12, 1.35), 0.3)                                                                    # 12 almost no air
flyby(T(13, 0.0), T(13, 0.7), 0.4); boom(T(13, 0.7), 0.8); clang(T(13, 0.7), 0.7, 520); crack(T(13, 0.7), 0.6)  # 13 helmet holed
thud(T(14, 0.5), 0.35, 55, 0.6)                                                           # 14 Earth
ping(T(15, 0.5), 0.3)                                                                     # 15 100 km
sizzle(T(16, 0.3), E(16), 0.25); rise(T(16, 0.2), E(16), 0.3); flyby(T(16, 0.5), E(16), 0.3)  # 16 heating
flyby(T(17, 0.0), T(17, 1.1), 0.45); boom(T(17, 1.1), 0.4); sizzle(T(17, 0.2), E(17), 0.2)  # 17 blazing
whoosh(T(18, 0.15), 1.3, 0.3, up=False); ping(T(18, 0.9), 0.3)                            # 18 shooting star
sizzle(T(19, 0.1), T(19, 2.2), 0.2); ping(T(19, 2.2), 0.25)                               # 19 burnt away
flyby(T(20, 0.0), T(20, 1.2), 0.3); whoosh(T(20, 1.2), 1.4, 0.2, up=False)                # 20 slowing
buzz_down(T(21, 0.2), 1.6, 0.2); ping(T(21, 2.0), 0.3)                                    # 21 gauge drops
clang(T(22, 0.75), 0.7, 640); thud(T(22, 0.75), 0.45, 90, 0.15)                           # 22 TING
whoosh(T(23, 0.35), 0.9, 0.18); rise(T(23, 2.0), E(23), 0.25)                             # 23 helmet off
flyby(T(24, 0.2), T(24, 1.25), 0.35); boom(T(24, 1.25), 0.6); sizzle(T(24, 1.25), T(24, 2.1), 0.2); ping(T(24, 1.5), 0.3)  # 24 air shield

# ---------------- quiet music: a slow tense pad ----------------
tt = np.arange(N) / SR
pad = sum(a * np.sin(2 * np.pi * f * tt + p) for f, a, p in [(55, 1, 0), (82.4, 0.6, 1), (110, 0.5, 2), (130.8, 0.3, 3), (164.8, 0.2, 4)])
pad *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * tt)
pad *= np.minimum(1, tt / 3) * np.minimum(1, np.maximum(0, (DUR + 0.5 - tt) / 2))
def wr(path, x):
    x = np.clip(x / max(1e-9, np.abs(x).max()) * 0.9, -1, 1)
    with wave.open(path, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
wr('sfx.wav', sfx); wr('music.wav', pad)

# ---------------- mix: voice + sfx + music ducked under the voice ----------------
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/vo.wav', '-i', 'sfx.wav', '-i', 'music.wav', '-filter_complex',
  '[0:a]aresample=44100,asplit=2[v1][v2];[2:a]volume=0.22[m];[m][v1]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=400[md];'
  '[1:a]volume=0.55[s];[v2][s][md]amix=inputs=3:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5[out]', '-map', '[out]', '-ar', '44100', 'mix.wav'], check=True)
print('ok', name, 'srt lines', len(CAPS))
