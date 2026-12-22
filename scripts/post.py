#!/usr/bin/env python3
"""Final audio for the short: voiceover + sound effects + quiet music (ducked under the voice) and an .srt file.
usage: python3 scripts/post.py <name>   ->  writes <name>.srt and mix.wav (the video is muxed by ffmpeg afterwards)."""
import json, re, subprocess, sys, wave
import numpy as np

SR = 44100
name = sys.argv[1] if len(sys.argv) > 1 else 'short'
src = open('src/timing.js').read()
DUR = float(re.search(r'DURATION = ([\d.]+)', src).group(1))
ROWS = json.loads(re.search(r'ROWS = (\[.*\]);\n', src).group(1))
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

def whistle(a, b, g=0.2, f0=500.0, f1=1900.0):
    n = int((b - a) * SR); u = np.linspace(0, 1, n)
    ph = 2 * np.pi * np.cumsum((f0 + (f1 - f0) * u) * (1 + 0.025 * np.sin(2 * np.pi * 9 * u * (b - a)))) / SR
    put(a, np.sin(ph) * np.sin(np.pi * u) ** 0.5 * 0.5, g)
def air(a, b, g=0.2, f=1100):
    n = int((b - a) * SR); u = np.linspace(0, 1, n)
    put(a, lp(noise(n), f) * 2.2 * np.minimum(1, np.minimum(u, 1 - u) * 5) * (0.75 + 0.25 * np.sin(2 * np.pi * 1.7 * u * (b - a))), g)
# ---------------- efek suara per adegan (dibaca dari ROWS) ----------------
def giggle(t, g=0.3, f0=900, n_ha=6, gap=0.13):  # tawa kuntilanak
    for k in range(n_ha):
        m = int(0.11 * SR); tt = np.arange(m) / SR; f = f0 * (1 - 0.04 * k) * (1 - 1.4 * tt)
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.11) ** 0.7
        for dt, a in ((0, 1), (0.21, 0.3), (0.43, 0.15)): put(t + k * gap + dt, y, g * a)
def groan(t, g=0.3, f0=95, d=1.1):
    n = int(d * SR); tt = np.arange(n) / SR; f = f0 * (1 + 0.12 * np.sin(2 * np.pi * 3 * tt) - 0.18 * tt / d)
    ph = 2 * np.pi * np.cumsum(f) / SR; y = lp((ph / np.pi % 2) - 1, 700) * np.sin(np.pi * tt / d); put(t, y / np.abs(y).max(), g)
big = next(r for r in ROWS if r['text'].startswith('Tapi... di suatu'))
for i, r in enumerate(ROWS):
    a, place, cast, extra = r['start'], r['env'], r['cast'], r['extra']
    d = r['end'] - a
    if i and abs(a - big['start']) > 0.5: whoosh(a - 0.15, 0.28, 0.14 if i % 3 else 0.2)
    if 'label=' in extra or 'score=' in extra: pop(a + 0.15, 0.3)
    if 'score=' in extra: ping(a + 0.5, 0.25)
    if 'q=' in extra: pop(a + 0.3, 0.25); ping(a + 0.35, 0.18)
    if 'icon=no:' in extra: buzz_down(a + 0.4, 0.45, 0.16)
    if 'icon=subscribe' in extra: click(a + 0.8, 0.5); ping(a + 0.85, 0.3)
    if ':laugh' in cast or 'sound=hihi' in extra.lower() or 'HIHI' in extra:
        far = 'jauh' in extra
        giggle(a + 0.25, 0.14 if far else 0.3, 1100 if far else 880)
        if 'K10' in cast or 'K9' in cast: giggle(a + 0.45, 0.2, 1040); giggle(a + 0.7, 0.18, 760)
    elif cast.startswith('Z') and i % 4 == 0: groan(a + 0.2, 0.2, 85 + 7 * (i % 3), min(1.2, d))
    if ':awake' in cast: boom(a + 0.1, 0.6); groan(a + 0.3, 0.4)
    if ':run' in cast: steps(a, a + d, 0.28, 0.22, 0.22)
    if 'fx=rain' in extra or ' rain' in extra: air(a, a + d, 0.14, 2600)
    if 'fx=tooth' in extra: boom(a + 0.05, 0.8)
    if 'fx=bones' in extra: click(a + 0.3, 0.4); click(a + 0.45, 0.3); click(a + 0.62, 0.25)
    if place.startswith('sea') or place.startswith('beach'): air(a, a + d, 0.04, 700)
    if 'ship=wreck' in extra: creak(a + 0.3); boom(a + 0.1, 0.5)
# ---------------- benturan: tepat di detik kontak (events.json) ----------------
def slash(t):   # desing cakar + robekan + hantaman
    whoosh(t - 0.2, 0.22, 0.55)
    n = int(0.22 * SR); tt = np.arange(n) / SR; y = noise(n); y = y - lp(y, 3200); y *= np.exp(-tt / 0.06) * (0.55 + 0.45 * np.sin(2 * np.pi * 55 * tt)); put(t, y / np.abs(y).max(), 0.75)
    thud(t, 0.75, 120, 0.12); groan(t + 0.08, 0.3, 130, 0.45)
for t, kind in json.load(open('events.json')):
    if kind == 'attack': slash(t)
    elif kind == 'bite': crack(t, 0.55); thud(t, 0.45, 100, 0.1); groan(t - 0.25, 0.3)
    elif kind == 'miss': whoosh(t - 0.12, 0.25, 0.3)
    elif kind == 'strike': clang(t, 0.6, 900); thud(t, 0.8, 110, 0.15)
    elif kind == 'fall': thud(t, 0.85, 80, 0.3)
    elif kind == 'splash': splash(t, 0.7, 0.45)
    elif kind == 'bubbles': bubbles(t, t + 1.4, 0.3, 10)
    elif kind == 'drop': thud(t, 0.5, 140, 0.08); click(t, 0.4)
    elif kind == 'turn': zap(t, 0.25); groan(t + 0.1, 0.35, 80, 0.9)
    elif kind == 'whoosh': whoosh(t, 0.45, 0.45)
    elif kind == 'throwmiss': whoosh(t, 0.55, 0.4)
    elif kind == 'chime': ping(t, 0.3)
    elif kind == 'creak': creak(t, 0.6, 0.35)
    elif kind == 'yawn': groan(t, 0.35, 120, 1.5)
    elif kind == 'groan': groan(t, 0.3)
    elif kind == 'appear': whoosh(t - 0.1, 0.35, 0.35); ping(t + 0.1, 0.2)
    elif kind == 'vanish': whoosh(t, 0.5, 0.3, up=False)
    elif kind == 'snore': groan(t, 0.18, 70, 1.3); groan(t + 1.6, 0.15, 66, 1.2)
    elif kind == 'giggle': giggle(t, 0.3, 880); giggle(t + 0.3, 0.18, 1040)
    elif kind == 'flies': swarm(t, t + 2.2, 0.16)
    elif kind == 'wind': air(t, t + 3.0, 0.3, 900); whoosh(t, 0.8, 0.35)
    elif kind == 'scratch': whoosh(t - 0.08, 0.14, 0.25); crack(t, 0.18)
    elif kind == 'drag': scrape(t, 1.7, 0.45)
    elif kind == 'bones': click(t, 0.5); click(t + 0.13, 0.4); click(t + 0.27, 0.35); crack(t + 0.35, 0.3)
    elif kind == 'party': cheer(t, t + 2.0, 0.22); pop(t, 0.5); pop(t + 0.2, 0.4)
    elif kind == 'monkey': squeak(t, 0.25, 0.3, 700); squeak(t + 0.3, 0.3, 0.3, 850)
    elif kind == 'splat': pop(t, 0.6); thud(t, 0.5, 200, 0.06)
    elif kind == 'tick': click(t, 0.3)
    elif kind == 'crash': boom(t, 0.9); crack(t + 0.02, 0.7); creak(t + 0.2, 0.9, 0.4); splash(t, 1.2, 0.6)
    elif kind == 'gasp': squeak(t, 0.2, 0.15, 500)
    elif kind == 'touch': ping(t, 0.25); thud(t, 0.2, 90, 0.08)
    elif kind == 'sting': rise(t - 0.4, t, 0.25); boom(t, 0.45)
    elif kind == 'scream': squeak(t, 0.6, 0.28, 420); groan(t, 0.3, 150, 0.7)
    elif kind == 'nail': clang(t, 0.55, 900); thud(t, 0.5, 130, 0.1)
    elif kind == 'land': thud(t, 0.55, 90, 0.2)
    elif kind == 'thud': thud(t, 0.6, 90, 0.2)
    elif kind == 'horn': horn(t, 0.6, 0.3); horn(t + 0.8, 0.9, 0.3)
    elif kind == 'hop': thud(t, 0.45, 100, 0.14)
    elif kind == 'tree':  # batang patah, daun berderak, batang menghantam tanah
        crack(t, 1.0); crack(t + 0.07, 0.6); thud(t, 0.9, 130, 0.12); creak(t + 0.05, 0.45, 0.35); scrape(t + 0.15, 0.55, 0.4); thud(t + 0.58, 1.0, 70, 0.3)
rise(big['start'] - 2.2, big['start'] - 0.2, 0.34); boom(big['start'], 0.8)
final = next(r for r in ROWS if r['text'] == 'Kuntilanak!')
rise(final['start'] - 1.8, final['start'] - 0.1, 0.25); boom(final['start'], 0.55)

# ---------------- musik latar: akor berbeda tiap babak ----------------
starts = ['Sepuluh zombi', 'Hari pertama', 'Tapi sebelum', 'Tahun kedua.', 'Eh, tapi', 'Tahun keenam puluh tiga', 'Tapi seorang', 'dan membiarkan']
marks = [next(r['start'] for r in ROWS if r['text'].startswith(k)) for k in starts] + [DUR + 1]
chords = [(55, 82.4, 110, 130.8), (49, 73.4, 98, 116.5), (65.4, 98, 130.8, 164.8), (43.7, 65.4, 87.3, 103.8),
          (58.3, 87.3, 116.5, 146.8), (46.2, 69.3, 92.5, 110), (41.2, 61.7, 82.4, 98), (55, 82.4, 110, 138.6)]
pad = np.zeros(N)
for k, ch in enumerate(chords):
    i0, i1 = int(marks[k] * SR), min(N, int((marks[k + 1] + 1.5) * SR)); u = np.arange(i1 - i0) / SR
    y = sum(a * np.sin(2 * np.pi * f * u + j) for j, (f, a) in enumerate(zip(ch, (1, 0.6, 0.5, 0.3))))
    y *= 0.65 + 0.35 * np.sin(2 * np.pi * (0.09 + 0.03 * (k % 3)) * u)
    y *= np.minimum(1, u / 1.5) * np.minimum(1, (len(u) / SR - u) / 1.5)
    if k in (2, 5, 6):  # denyut pelan untuk babak yang tegang
        y *= 0.75 + 0.25 * np.exp(-((u % 0.75) / 0.18))
    pad[i0:i1] += y
def wr(path, x):
    x = np.clip(x / max(1e-9, np.abs(x).max()) * 0.9, -1, 1)
    with wave.open(path, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
wr('sfx.wav', sfx); wr('music.wav', pad)

# ---------------- mix: voice + sfx + music ducked under the voice ----------------
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/vo.wav', '-i', 'sfx.wav', '-i', 'music.wav', '-filter_complex',
  '[0:a]aresample=44100,asplit=2[v1][v2];[2:a]volume=0.22[m];[m][v1]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=400[md];'
  '[1:a]volume=0.75[s];[v2][s][md]amix=inputs=3:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5[out]', '-map', '[out]', '-ar', '44100', 'mix.wav'], check=True)
print('ok', name, 'srt lines', len(CAPS))
