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
TAPI = 31.72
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

creak(T(1, 0.3), 1.2, 0.2); creak(T(1, 1.7), 1.2, 0.24); pop(T(1, 2.05), 0.35)                       # 1  to the moon?
cheer(T(2, 0.0), E(2), 0.22); pop(T(2, 0.95), 0.3)                                                   # 2  sure
for k in range(3): creak(T(3, 0.05 + 0.5 * k), 0.7, 0.25 + 0.05 * k)
rise(T(3, 0.2), E(3), 0.16); pop(T(3, 0.5), 0.25)                                                    # 3  pull
boing(T(4, 0.56), 0.55, 120); whoosh(T(4, 0.55), 0.7, 0.5); whistle(T(4, 0.62), E(4), 0.14, 500, 1700); pop(T(4, 0.62), 0.3)  # 4  release
for k in range(6): pop(T(5, 0.12 + 0.17 * k), 0.14)                                                  # 5  the way there
air(T(6, 0.0), E(6), 0.14, 1500); rise(T(6, 0.4), T(6, 1.45), 0.18); boom(T(6, 1.48), 0.32); ping(T(6, 2.32), 0.3)  # 6  40,000
whistle(T(7, 0.2), T(7, 1.35), 0.09, 400, 900); ping(T(7, 1.4), 0.35)                                # 7  one km
for k, dt in enumerate((0.58, 1.13, 1.68)): thud(T(8, dt), 0.7 + 0.1 * k, 60 - 6 * k, 0.35); clang(T(8, dt), 0.2, 300)
creak(T(8, 1.8), 1.0, 0.2); pop(T(8, 0.98), 0.35)                                                    # 8  6,000 times
whistle(T(9, 0.2), T(9, 0.72), 0.14, 1200, 350); splash(T(9, 0.74), 0.5, 0.3); thud(T(9, 0.74), 0.7, 70, 0.25); boing(T(9, 0.85), 0.22, 260, 0.6); pop(T(9, 0.82), 0.35)  # 9  flat
pop(T(10, 0.17), 0.25); ping(T(10, 1.02), 0.4)                                                       # 10 stay alive
whistle(T(11, 0.05), T(11, 1.8), 0.1, 300, 1000); roll(T(11, 0.1), E(11), 0.22); boom(T(11, 0.88), 0.3)  # 11 1,600 km
whistle(T(12, 0.25), T(12, 1.75), 0.1, 500, 1200); pop(T(12, 0.87), 0.3); ping(T(12, 1.75), 0.35)    # 12 Sumatra
rise(29.7, TAPI - 0.35, 0.38); boom(TAPI - 0.05, 0.72)                                               # "Tapi"
beep(T(13, 1.02), 620, 0.24, 0.26); beep(T(13, 1.37), 620, 0.24, 0.26); fireroar(T(13, 1.9), E(13), 0.2)  # 13 hotter problem
air(T(14, 0.0), E(14), 0.3, 900); boom(T(14, 0.05), 0.28)                                            # 14 air
air(T(15, 0.0), E(15), 0.13, 2200); fireroar(T(15, 0.5), E(15), 0.24); rise(T(15, 1.6), T(15, 2.8), 0.15); boom(T(15, 2.78), 0.35)  # 15 thousands of degrees
pop(T(16, 0.17), 0.25); fireroar(T(16, 0.9), E(16), 0.22)                                            # 16 heat shield
air(T(17, 0.0), E(17), 0.07, 500); pop(T(17, 0.72), 0.25); whistle(T(17, 1.9), T(17, 2.9), 0.08, 400, 1100); ping(T(17, 2.65), 0.3)  # 17 high up
air(T(18, 0.0), E(18), 0.11, 1300); ping(T(18, 0.28), 0.35)                                          # 18 made it
for k, dt in enumerate((0.12, 0.77, 1.47)): pop(T(19, dt), 0.25 + 0.05 * k)
ping(T(19, 2.7), 0.3)                                                                                # 19 three days
buzz_down(T(20, 0.5), 1.0, 0.18); pop(T(20, 0.37), 0.22); thud(T(20, 2.42), 0.45, 75, 0.25); buzz_down(T(20, 2.45), 0.55, 0.2)  # 20 useless chute
whistle(T(21, 0.0), T(21, 2.3), 0.15, 1800, 380); boom(T(21, 2.35), 0.85); thud(T(21, 2.36), 0.9, 45, 0.6)
for k in range(10): crack(T(21, 2.5 + 0.13 * k), 0.2 * (1 - k / 12))
pop(T(21, 2.52), 0.3)                                                                                # 21 impact
creak(T(22, 0.3), 1.3, 0.2); creak(T(22, 1.9), 1.3, 0.24); pop(T(22, 2.32), 0.35); rise(T(22, 2.4), E(22), 0.14)  # 22 question
air(T(23, 0.0), E(23), 0.09, 900); ping(T(23, 0.2), 0.28)                                            # 23 maybe
whistle(T(24, 0.55), T(24, 1.22), 0.12, 1300, 500); clang(T(24, 1.25), 0.35, 700); clang(T(24, 1.6), 0.2, 760); boing(T(24, 0.05), 0.2, 240, 0.6); buzz_down(T(24, 1.9), 0.6, 0.2); pop(T(24, 0.87), 0.35)  # 24 not in one piece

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
