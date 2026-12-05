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
TAPI = 32.23
for b in BOUNDS[1:]:
    if abs(b - TAPI) > 0.8: whoosh(b - 0.18, 0.32, 0.22)
T = lambda shot, local: BOUNDS[shot - 1] + local
E = lambda shot: BOUNDS[shot] if shot < len(BOUNDS) else DUR
def pop(t, g=0.35):
    n = int(0.09 * SR); k = np.arange(n) / SR
    put(t, np.sin(2 * np.pi * (260 + 5200 * k) * k) * env(n, 0.004, 0.025), g)
def peep(t, f=1500.0, g=0.18):  # hamster squeak
    n = int(0.13 * SR); u = np.linspace(0, 1, n); k = u * 0.13
    put(t, np.sin(2 * np.pi * (f * k + f * 1.6 * k * k)) * np.sin(np.pi * u) ** 0.7, g)
def whir(a, b, g=0.12, rate=17.0):  # a spinning exercise wheel: fast soft ticks
    for t in np.arange(a, b, 1.0 / rate): click(float(t), g)
def whistle(a, b, g=0.2, f0=500.0, f1=1900.0):  # cartoon slide whistle
    n = int((b - a) * SR); u = np.linspace(0, 1, n)
    ph = 2 * np.pi * np.cumsum((f0 + (f1 - f0) * u) * (1 + 0.025 * np.sin(2 * np.pi * 9 * u * (b - a)))) / SR
    put(a, np.sin(ph) * np.sin(np.pi * u) ** 0.5 * 0.5, g)
def beep(t, f=660, d=0.22, g=0.35):
    n = int(d * SR); k = np.arange(n) / SR
    put(t, np.sign(np.sin(2 * np.pi * f * k)) * 0.35 * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.3, g)
def plink(t, f=1200.0, g=0.3):
    n = int(0.18 * SR); k = np.arange(n) / SR
    put(t, np.sin(2 * np.pi * (f * k + f * 2.4 * k * k)) * env(n, 0.003, 0.04), g)
def pour(a, b, g=0.2):  # seeds pouring
    for t in np.arange(a, b, 0.028): click(float(t + rng.random() * 0.02), g * (0.35 + 0.65 * rng.random()))
def snore(t, g=0.18):
    n = int(0.75 * SR); u = np.linspace(0, 1, n)
    put(t, lp(noise(n), 320) * 5 * np.sin(np.pi * u) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * u * 0.75)), g)

whir(0.1, E(1), 0.12); peep(T(1, 0.2), 1500, 0.2); skitter(T(1, 0.7), E(1), 0.2); pop(T(1, 0.85), 0.35)   # 1  a million
rise(T(2, 0.1), T(2, 1.15), 0.2); ping(T(2, 1.2), 0.35)                                              # 2  a whole city
whir(T(3, 0.0), E(3), 0.07); pop(T(3, 0.72), 0.35)                                                   # 3  sure it can
skitter(T(4, 0.0), E(4), 0.2); boom(T(4, 0.48), 0.28)                                                # 4  a million
whir(T(5, 0.0), E(5), 0.1); peep(T(5, 0.35), 1350); zap(T(5, 1.2), 0.14); ping(T(5, 1.98), 0.35)     # 5  half a watt
for dt in (0.15, 0.45, 0.62, 0.95, 1.2): zap(T(6, dt), 0.1)
buzz_down(T(6, 1.4), 0.55, 0.22); thud(T(6, 1.58), 0.45, 75, 0.25)                                   # 6  not even a lamp
skitter(T(7, 0.0), E(7), 0.17); whir(T(7, 0.0), E(7), 0.07, 24); rise(T(7, 1.2), T(7, 2.35), 0.2); boom(T(7, 2.38), 0.34)  # 7  500 kW
for k, dt in enumerate((0.2, 0.68, 1.15, 1.62)): peep(T(8, dt), 1400 + 180 * k, 0.17)
pop(T(8, 0.52), 0.4)                                                                                 # 8  big!
buzz_down(T(9, 1.72), 0.5, 0.17); pop(T(9, 1.75), 0.3); pop(T(9, 2.93), 0.22)                        # 9  only 2,700
pop(T(10, 0.78), 0.3)                                                                                # 10 a city of a million
skitter(T(11, 0.1), E(11), 0.28); rise(T(11, 0.2), T(11, 1.85), 0.18); boom(T(11, 1.92), 0.45); peep(T(11, 2.4), 1700); peep(T(11, 3.1), 1450)  # 11 360 million
rise(30.2, TAPI - 0.35, 0.38); boom(TAPI - 0.05, 0.72)                                               # "Tapi"
beep(T(12, 1.22), 620, 0.24, 0.26); beep(T(12, 1.57), 620, 0.24, 0.26)                               # 12 bigger problem
for k in range(6): crack(T(13, 0.12 + 0.22 * k), 0.12)
peep(T(13, 0.5), 1200, 0.14)                                                                         # 13 munch
pour(T(14, 0.05), T(14, 0.95), 0.2); ping(T(14, 0.8), 0.35)                                          # 14 ten grams
skitter(T(15, 0.1), E(15), 0.15); pop(T(15, 0.47), 0.35)                                             # 15 times 360 million
pour(T(16, 0.05), T(16, 1.9), 0.3); thud(T(16, 1.25), 0.75, 55, 0.4)                                 # 16 3,600 tonnes
roll(T(17, 0.0), E(17), 0.24); pop(T(17, 0.12), 0.2); pop(T(17, 0.4), 0.22); pop(T(17, 0.68), 0.24); boom(T(17, 0.97), 0.4)  # 17 every day
whistle(T(18, 0.35), T(18, 2.4), 0.12, 300, 1100); plink(T(18, 2.7), 800, 0.35); ping(T(18, 3.22), 0.38)  # 18 ten times
whir(T(19, 0.0), T(19, 1.2), 0.1); whistle(T(19, 1.2), T(19, 2.0), 0.1, 700, 300); peep(T(19, 1.7), 950, 0.16); snore(T(19, 2.1), 0.16)  # 19 as they please
snore(T(20, 0.1), 0.26); snore(T(20, 0.95), 0.22)                                                    # 20 sleepy
buzz_down(T(21, 0.1), 0.85, 0.28); thud(T(21, 0.92), 0.6, 55, 0.35)                                  # 21 blackout
whir(T(22, 0.0), E(22), 0.08, 13)
for dt in (0.8, 1.7): zap(T(22, dt), 0.09)
pop(T(22, 2.62), 0.35); rise(T(22, 2.5), E(22), 0.14)                                                # 22 question
buzz_down(T(23, 0.06), 0.5, 0.24); thud(T(23, 0.1), 0.65, 60, 0.3)                                   # 23 no
whir(T(24, 0.0), E(24), 0.09); ping(T(24, 0.18), 0.35)                                               # 24 one village
whir(T(25, 0.0), T(25, 0.65), 0.09); buzz_down(T(25, 0.6), 0.45, 0.2); snore(T(25, 1.0), 0.24); peep(T(25, 2.08), 1650, 0.24); whir(T(25, 2.1), DUR - 0.1, 0.13, 22); rise(T(25, 2.05), T(25, 2.4), 0.14); ping(T(25, 2.35), 0.35)  # 25 only if they want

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
