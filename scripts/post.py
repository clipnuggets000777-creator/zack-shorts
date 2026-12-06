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

def pop(t, g=0.7):
    n = int(0.22 * SR); tt = np.arange(n) / SR
    y = noise(n) * env(n, 0.0004, 0.022) + 0.7 * np.sin(2 * np.pi * (380 * np.exp(-tt * 20) + 90) * tt) * env(n, 0.0004, 0.05); put(t, y / np.abs(y).max(), g)
def squeak(t, d=0.8, g=0.25, f0=520):  # rubber stretching
    n = int(d * SR); tt = np.arange(n) / SR; f = f0 * (1 + 0.9 * tt / d) + 45 * np.sin(2 * np.pi * 17 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(ph) + 0.35 * np.sin(2 * ph)) * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * tt)) * np.sin(np.pi * tt / d); put(t, y / np.abs(y).max(), g)
def whalecall(t, d=1.8, g=0.35, f0=190):
    n = int(d * SR); tt = np.arange(n) / SR; k = tt / d; f = f0 * (1 + 0.55 * np.sin(np.pi * k) - 0.2 * k) + 5 * np.sin(2 * np.pi * 5 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.sin(np.pi * k) ** 1.3
    for dt, a in ((0.17, 0.35), (0.37, 0.18)):
        i = int(dt * SR); y = y + a * np.concatenate([np.zeros(i), y[:-i]])
    put(t, y / np.abs(y).max(), g)

def skitter(t0, t1, g=0.22, rate=38):  # many tiny feet
    t = t0
    while t < t1:
        m = int(0.018 * SR); y = noise(m) * env(m, 0.0004, 0.003); y = y - lp(y, 2800); k = min(1, (t - t0) / 0.2, (t1 - t) / 0.2)
        put(t, y / (np.abs(y).max() + 1e-9), g * max(0, k) * rng.uniform(0.3, 1)); t += rng.exponential(1 / rate)
def horn(t, d=0.45, g=0.35):
    n = int(d * SR); tt = np.arange(n) / SR; y = np.sign(np.sin(2 * np.pi * 392 * tt)) + np.sign(np.sin(2 * np.pi * 494 * tt))
    y = lp(y, 2500) * np.minimum(1, tt / 0.01) * np.minimum(1, (d - tt) / 0.06); put(t, y / np.abs(y).max(), g)
def roll(t0, t1, g=0.3):  # tyres rolling
    n = int((t1 - t0) * SR); tt = np.arange(n) / SR; y = lp(noise(n), 260) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * tt)) * np.minimum(1, tt / 0.3) * np.minimum(1, (t1 - t0 - tt) / 0.25); put(t0, y / (np.abs(y).max() + 1e-9), g)

def beep(t, f=660, d=0.22, g=0.35):
    n = int(d * SR); tt = np.arange(n) / SR; y = np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)
    put(t, y * np.minimum(1, tt / 0.005) * np.exp(-tt / (d * 0.55)) / 1.3, g)
def cheer(t0, t1, g=0.2):  # murmur of a very large crowd
    n = int((t1 - t0) * SR); tt = np.arange(n) / SR; y = lp(noise(n), 1500); y = y - lp(y, 250)
    y *= (0.65 + 0.35 * np.sin(2 * np.pi * 3.1 * tt) * np.sin(2 * np.pi * 1.3 * tt + 1)) * np.minimum(1, tt / 0.25) * np.minimum(1, (t1 - t0 - tt) / 0.25)
    put(t0, y / (np.abs(y).max() + 1e-9), g)

# cuts: a short whoosh at every shot change (the "Tapi" dip to black gets a riser and a hit instead)
TAPI = 25.04
for b in BOUNDS[1:]:
    if abs(b - TAPI) > 0.8: whoosh(b - 0.18, 0.32, 0.22)
T = lambda shot, local: BOUNDS[shot - 1] + local
E = lambda shot: BOUNDS[shot] if shot < len(BOUNDS) else DUR
def pop(t, g=0.35):
    n = int(0.09 * SR); k = np.arange(n) / SR
    put(t, np.sin(2 * np.pi * (260 + 5200 * k) * k) * env(n, 0.004, 0.025), g)
def beep(t, f=660, d=0.22, g=0.35):
    n = int(d * SR); k = np.arange(n) / SR
    put(t, np.sign(np.sin(2 * np.pi * f * k)) * 0.35 * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.3, g)
def whistle(a, b, g=0.2, f0=500.0, f1=1900.0):  # cartoon slide whistle
    n = int((b - a) * SR); u = np.linspace(0, 1, n)
    ph = 2 * np.pi * np.cumsum((f0 + (f1 - f0) * u) * (1 + 0.025 * np.sin(2 * np.pi * 9 * u * (b - a)))) / SR
    put(a, np.sin(ph) * np.sin(np.pi * u) ** 0.5 * 0.5, g)
def air(a, b, g=0.2, f=1100):  # rushing air
    n = int((b - a) * SR); u = np.linspace(0, 1, n)
    put(a, lp(noise(n), f) * 2.2 * np.minimum(1, np.minimum(u, 1 - u) * 5) * (0.75 + 0.25 * np.sin(2 * np.pi * 1.7 * u * (b - a))), g)
def boing(t, g=0.35, f=150.0, d=0.8):  # a huge rubber band
    n = int(d * SR); k = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.45 * np.sin(2 * np.pi * 11 * k) * np.exp(-k * 3.5))) / SR
    put(t, (np.sin(ph) + 0.35 * np.sin(2 * ph)) * env(n, 0.004, d * 0.3), g)
def fireroar(a, b, g=0.2):
    n = int((b - a) * SR); u = np.linspace(0, 1, n)
    put(a, lp(noise(n), 520) * 3.5 * np.minimum(1, np.minimum(u * 3, (1 - u) * 6)), g)
    for t in np.arange(a, b, 0.09): crack(float(t + rng.random() * 0.05), g * 0.25)

def squish(a, b, g=0.2):  # thick sambal plopping
    for t in np.arange(a, b, 0.14): splash(float(t + rng.random() * 0.05), 0.16, g * (0.5 + 0.5 * rng.random()))

pop(T(1, 1.35), 0.35); boing(T(1, 0.2), 0.1, 300, 0.4)                                               # 1  hook
cheer(T(2, 0.0), E(2), 0.2); pop(T(2, 0.92), 0.35); click(T(2, 0.95), 0.5)                           # 2  impossible
whistle(T(3, 0.3), T(3, 1.5), 0.05, 500, 250); pop(T(3, 0.97), 0.3)                                  # 3  slow
click(T(4, 1.7), 0.4); pop(T(4, 1.72), 0.35)                                                         # 4  0.6 km/h
air(T(5, 0.0), E(5), 0.2, 1200); whistle(T(5, 0.0), T(5, 1.6), 0.05, 500, 1300)                      # 5  the cheetah
air(T(6, 0.0), E(6), 0.18, 1200); whistle(T(6, 0.2), T(6, 2.1), 0.07, 400, 1500); ping(T(6, 2.1), 0.38)  # 6  114 km/h
pop(T(7, 0.47), 0.35); whoosh(T(7, 0.9), 0.5, 0.5)                                                   # 7  200x faster
air(T(8, 0.0), T(8, 2.8), 0.15, 1200); pop(T(8, 1.97), 0.35); buzz_down(T(8, 3.0), 0.8, 0.18); air(T(8, 2.6), E(8), 0.1, 3000); pop(T(8, 3.32), 0.35)  # 8  overheating
click(T(9, 0.45), 0.5); pop(T(9, 1.72), 0.35)                                                        # 9  far behind
rise(TAPI - 2.0, TAPI - 0.35, 0.34); boom(TAPI - 0.05, 0.72)                                         # "Tapi"
pop(T(10, 0.28), 0.3); ping(T(10, 0.3), 0.3)                                                         # 10 what if
whistle(T(11, 0.3), T(11, 2.7), 0.1, 300, 1100); pop(T(11, 1.32), 0.35); thud(T(11, 2.7), 0.4, 55, 0.3)  # 11 bigger
for k in range(6): thud(T(12, 0.3 + 0.6 * k), 0.12 + 0.05 * k, 70, 0.2)                              # 12 longer strides
click(T(13, 0.2), 0.4); whistle(T(13, 1.2), T(13, 2.3), 0.08, 300, 1200); pop(T(13, 2.37), 0.35)     # 13 calculation
click(T(14, 0.3), 0.5); thud(T(14, 0.5), 0.4, 50, 0.3); pop(T(14, 1.52), 0.35); ping(T(14, 1.5), 0.3)  # 14 47 km
for k in range(4): thud(T(15, 0.1 + 0.5 * k), 0.4, 45, 0.3)
boom(T(15, 0.2), 0.3); pop(T(15, 0.22), 0.35)                                                        # 15 city sized
pop(T(16, 0.32), 0.3); ping(T(16, 0.35), 0.3)                                                        # 16 so can it?
air(T(17, 0.0), E(17), 0.12, 900); ping(T(17, 0.18), 0.4); pop(T(17, 0.17), 0.35)
for k in range(4): thud(T(17, 0.1 + 0.7 * k), 0.4, 45, 0.3)                                          # 17 yes
cheer(T(18, 0.0), E(18), 0.2); ping(T(18, 0.25), 0.3); pop(T(18, 1.47), 0.35); buzz_down(T(18, 1.5), 0.5, 0.18); pop(T(18, 2.52), 0.35)  # 18 loses badly
pop(T(19, 0.22), 0.3)
for i in range(3): pop(T(19, 0.72 + 0.28 * i), 0.25)
pop(T(19, 2.62), 0.35)                                                                               # 19 comment
pop(T(20, 0.75), 0.4); pop(T(20, 1.08), 0.3); click(T(20, 1.5), 0.7); ping(T(20, 1.52), 0.4); pop(T(20, 1.92), 0.3); click(T(20, 2.35), 0.7); ping(T(20, 2.37), 0.35); pop(T(20, 2.52), 0.35)  # 20 like subscribe follow comment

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
