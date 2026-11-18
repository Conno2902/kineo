# Kineo – realistische Raumklänge (physikalisch motivierte Synthese, lizenzfrei selbst erzeugt)
# Büro: Lüftung, zwei Tastaturen mit natürlichem Tipp-Rhythmus, Maus, Tasse + Löffel, Papier, Schritte auf Teppich,
#       Kaffeemühle und Tür in der Ferne – alles in einem kleinen, gedämpften Raum.
# Studio: große Halle mit Lüftung, Musik aus der Anlage (124 BPM, gedämpft, verhallt), Laufband mit Schritten,
#       Rudergerät, Kabelzug-Gewichtsblock, Hantelscheiben, Kurzhanteln, abgesetzte Langhantel – alles in langer Halle.
# Metall klingt nur echt mit unharmonischen Teiltönen, Schwebungen (aufgespaltene Moden), Kontakt-Klick und Prellern.
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import scipy.io.wavfile as wav

SR = 44100
TAU2 = 2 * np.pi


def sos_lp(f, o=2):
    return butter(o, min(f, SR * 0.45), "low", fs=SR, output="sos")


def sos_hp(f, o=2):
    return butter(o, f, "high", fs=SR, output="sos")


def sos_bp(lo, hi, o=2):
    return butter(o, [lo, min(hi, SR * 0.45)], "band", fs=SR, output="sos")


def lp(x, f, o=2):
    return sosfilt(sos_lp(f, o), x)


def hp(x, f, o=2):
    return sosfilt(sos_hp(f, o), x)


def bp(x, lo, hi, o=2):
    return sosfilt(sos_bp(lo, hi, o), x)


def env_ad(n, a, d):
    """Attack (s) + exponential decay time-constant (s)."""
    t = np.arange(n) / SR
    e = np.exp(-t / d)
    na = max(1, int(a * SR))
    e[:na] *= np.linspace(0, 1, na) ** 1.5
    return e


def burst(rng, dur, lo, hi, a=0.0003, d=None):
    n = max(8, int(dur * SR))
    x = rng.standard_normal(n)
    x = bp(x, lo, hi) if hi < SR * 0.45 else hp(x, lo)
    return x * env_ad(n, a, d if d else dur / 3)


def modal(rng, modes, dur, attack=0.0004):
    """modes: (freq, amp, tau). Exponentiell abklingende Sinusse mit Zufallsphase."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for f, a, tau in modes:
        if f <= 20 or f >= SR * 0.46 or a == 0:
            continue
        m = int(min(n, tau * SR * 7))
        ph = rng.uniform(0, TAU2)
        y[:m] += a * np.exp(-t[:m] / tau) * np.sin(TAU2 * f * t[:m] + ph)
    na = max(1, int(attack * SR))
    y[:na] *= np.linspace(0, 1, na)
    nf = min(n // 4, int(0.02 * SR))  # weiches Ende: nie hart abschneiden (sonst Klick)
    if nf > 1:
        y[-nf:] *= np.cos(np.linspace(0, np.pi / 2, nf)) ** 2
    return y


def split(rng, f, a, tau, spread=(0.0015, 0.008)):
    """Leicht asymmetrische Körper: entartete Moden spalten auf -> Schwebung."""
    d = rng.uniform(*spread)
    w = rng.uniform(0.35, 0.65)
    return [(f, a * w, tau), (f * (1 + d), a * (1 - w), tau * rng.uniform(0.85, 1.1))]



def addz(a, b, g=1.0, off=0):
    """Summe zweier unterschiedlich langer Signale (b ab Versatz off)."""
    n = max(len(a), off + len(b))
    out = np.zeros(n)
    out[: len(a)] += a
    put(out, off, b, g)
    return out



def put(y, i, x, g=1.0):
    """x ab Index i in y addieren (abgeschnitten, nie negativ)."""
    i = max(0, int(i))
    n = min(len(x), len(y) - i)
    if n > 0:
        y[i:i + n] += x[:n] * g


# ───────────── Klangquellen ─────────────
PLATE_RATIOS = [1.0, 1.73, 2.33, 2.92, 3.91, 4.11, 5.07, 6.30, 6.94, 8.15, 9.06, 10.4, 11.8]


def metal_plate(rng, f0, tau0, bright=1.0, dur=1.6, damp=1.0):
    modes = []
    for k, r in enumerate(PLATE_RATIOS):
        f = f0 * r * rng.uniform(0.97, 1.03)
        a = (1 / (1 + 0.35 * k)) * 10 ** (rng.uniform(-7, 2) / 20) * (bright ** (k / 6))
        tau = tau0 / (1 + 0.9 * (f / 1000) ** 1.25) / damp
        modes += split(rng, f, a, tau)
    # hohe Kontaktmoden: das „Klack“
    for _ in range(6):
        f = rng.uniform(2600, 7800)
        modes.append((f, rng.uniform(0.08, 0.3) * bright, rng.uniform(0.006, 0.03)))
    y = modal(rng, modes, dur)
    return addz(y, burst(rng, 0.004, 1500, 9000, d=0.0012), 0.6 * bright)


def dumbbell_head(rng, f0, tau0, dur=1.0):
    ratios = [1.0, 2.41, 3.37, 4.62, 5.53, 7.84, 9.12]
    modes = []
    for k, r in enumerate(ratios):
        f = f0 * r * rng.uniform(0.98, 1.02)
        modes += split(rng, f, (1 / (1 + 0.5 * k)) * 10 ** (rng.uniform(-6, 1) / 20), tau0 / (1 + 1.1 * (f / 1000) ** 1.3))
    for _ in range(4):
        modes.append((rng.uniform(3000, 8500), rng.uniform(0.1, 0.25), rng.uniform(0.004, 0.02)))
    y = modal(rng, modes, dur)
    return addz(y, burst(rng, 0.003, 1800, 10000, d=0.0008), 0.7)


def thud(rng, f_list, taus, amps, dur=0.6, click=0.25, noise_lp=600):
    y = modal(rng, list(zip(f_list, amps, taus)), dur, attack=0.0015)
    nb = burst(rng, 0.03, 30, noise_lp, a=0.001, d=0.008)
    y[: len(nb)] += click * nb * 3
    return y


def mix_at(buf, t, sig, gain=1.0, pan=0.0):
    """buf: (2, n). Konstante Leistung beim Panorama."""
    i = int(round(t * SR))
    if i >= buf.shape[1]:
        return
    n = min(len(sig), buf.shape[1] - i)
    if n <= 0:
        return
    th = (pan + 1) * np.pi / 4
    buf[0, i:i + n] += sig[:n] * gain * np.cos(th)
    buf[1, i:i + n] += sig[:n] * gain * np.sin(th)


class Scene:
    def __init__(self, length, tail, rng):
        self.L = length
        self.n = int(round(length * SR))
        self.tail = tail
        self.N = self.n + int(tail * SR)
        self.dry = np.zeros((2, self.N))
        self.send = np.zeros(self.N)
        self.rng = rng

    def add(self, t, sig, dist=1.5, pan=0.0, gain=1.0, wet=1.0, occl=None, loop=False):
        """Abstand: 1/r-Pegel, Luft/Möbel schlucken Höhen, Hallanteil bleibt (diffuses Feld)."""
        t = t % self.L
        cut = 17000 / (1 + dist / 5.5)
        f = (lambda v: lp(lp(v, cut, 2), occl, 2)) if occl else (lambda v: lp(v, cut, 2))
        s = circ(sig, f) if loop else f(sig)
        g = gain / max(0.5, dist)
        mix_at(self.dry, t, s, g, pan)
        i = int(round(t * SR))
        n = min(len(s), self.N - i)
        if n > 0:
            self.send[i:i + n] += s[:n] * gain * 0.16 * wet
    def render(self, ir, wet_gain=1.0):
        out = self.dry.copy()
        for ch in range(2):
            r = fftconvolve(self.send, ir[ch])[: self.N]
            out[ch] += r * wet_gain
        # Falten: alles nach L an den Anfang -> nahtloser Loop
        y = out[:, : self.n].copy()
        k = self.N - self.n
        y[:, :k] += out[:, self.n:self.n + k]
        return y


def room_ir(rng, rt_low, rt_mid, rt_high, length, er, predelay=0.006, width=0.85):
    n = int(length * SR)
    t = np.arange(n) / SR
    ir = np.zeros((2, n))
    base = rng.standard_normal(n)
    for ch in range(2):
        nz = width * rng.standard_normal(n) + (1 - width) * base
        lo = lp(nz, 280, 2)
        mi = bp(nz, 280, 3200, 2)
        hi = hp(nz, 3200, 2)
        late = lo * np.exp(-6.91 * t / rt_low) + mi * np.exp(-6.91 * t / rt_mid) + hi * np.exp(-6.91 * t / rt_high)
        on = np.clip((t - predelay) / 0.03, 0, 1) ** 2
        late *= on
        ir[ch] = late
    for dt, g in er:
        for ch in range(2):
            j = int((dt + rng.uniform(-0.0015, 0.0015)) * SR)
            if j < n:
                ir[ch, j] += g * rng.uniform(0.6, 1.0) * (1 if rng.random() > 0.3 else -1)
    ir /= np.sqrt(np.sum(ir ** 2) / 2)
    return ir


def circ_noise(rng, n, shape):
    """Periodisches, gefiltertes Rauschen (nahtlos loopbar): Spektrum per FFT formen."""
    X = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    X *= shape(np.maximum(f, 1.0))
    return np.fft.irfft(X, n)


def circ(x, fn):
    """Filter so anwenden, als liefe das Signal endlos im Kreis (kein Sprung an der Loop-Naht)."""
    n = len(x)
    return fn(np.tile(x, 3))[n:2 * n]


def slow_lfo(rng, n, period, depth_db):
    """Periodische, weiche Schwankung (ganzzahlig im Loop)."""
    t = np.arange(n) / SR
    L = n / SR
    k = max(1, round(L / period))
    k2 = k * 2 + 1
    ph1, ph2 = rng.uniform(0, TAU2, 2)
    v = 0.6 * np.sin(TAU2 * k * t / L + ph1) + 0.4 * np.sin(TAU2 * k2 * t / L + ph2)
    return 10 ** (depth_db * v / 20)


# ───────────── Büro ─────────────
def keystroke(rng, kind="laptop", key="char"):
    """Tastenanschlag: Fingerklick, Aufsetzen (Gehäuse-Resonanz), Loslassen."""
    pos = rng.uniform(0.9, 1.12)
    big = key in ("space", "enter", "back")
    if kind == "laptop":
        click = [(rng.uniform(2200, 3400) * pos, 0.5, 0.0022), (rng.uniform(4200, 6000) * pos, 0.35, 0.0015)]
        body = [(rng.uniform(380, 520) * pos, 0.55, 0.006), (rng.uniform(900, 1250) * pos, 0.45, 0.004), (rng.uniform(1700, 2300) * pos, 0.3, 0.003)]
        rel = [(rng.uniform(2600, 3600) * pos, 0.22, 0.0018), (rng.uniform(4800, 6400), 0.15, 0.0012)]
    else:  # externe Tastatur, tiefer und satter
        click = [(rng.uniform(1700, 2600) * pos, 0.5, 0.003), (rng.uniform(3600, 5200) * pos, 0.3, 0.002)]
        body = [(rng.uniform(240, 340) * pos, 0.8, 0.011), (rng.uniform(620, 820) * pos, 0.55, 0.007), (rng.uniform(1250, 1650) * pos, 0.35, 0.004)]
        rel = [(rng.uniform(1900, 2800) * pos, 0.3, 0.0025), (rng.uniform(3800, 5200), 0.18, 0.0015)]
    if key == "space":
        body = [(f * 0.62, a * 1.3, tau * 1.9) for f, a, tau in body] + [(rng.uniform(150, 210), 0.5, 0.018)]
    if key == "enter":
        body = [(f * 0.82, a * 1.25, tau * 1.5) for f, a, tau in body]
    dur = 0.24
    y = np.zeros(int(dur * SR))
    c = addz(modal(rng, click, 0.03), burst(rng, 0.0012, 2500, 9000, d=0.0004), 0.5)
    y[: len(c)] += c * rng.uniform(0.7, 1.0)
    i = int(rng.uniform(0.0025, 0.007) * SR)
    b = addz(modal(rng, body, 0.06), burst(rng, 0.002, 300, 4000, d=0.0008), 0.25)
    put(y, i, b, (1.35 if big else 1.0))
    if key == "space":  # Stabilisator klappert
        j = i + int(rng.uniform(0.0025, 0.004) * SR)
        y[j:j + len(b)] += 0.35 * b[: len(y) - j]
    k = int(rng.uniform(0.065, 0.13) * SR)
    r = modal(rng, rel, 0.02)
    put(y, k, r, rng.uniform(0.6, 1.0))
    return y * 10 ** (rng.uniform(-3.5, 2) / 20) * (1.25 if big else 1.0)


def typing_schedule(rng, t0, t1, wpm=55):
    """Natürlicher Tipp-Rhythmus: Wörter, Leertaste, Denkpausen, Korrekturen."""
    ev = []
    t = t0
    while t < t1:
        burst_end = min(t1, t + rng.uniform(2.5, 6.5))
        while t < burst_end:
            nchar = int(np.clip(rng.lognormal(1.55, 0.45), 2, 12))
            for c in range(nchar):
                ev.append((t, "char"))
                t += float(np.clip(rng.lognormal(np.log(60 / (wpm * 5) * 0.85), 0.38), 0.055, 0.42))
            if rng.random() < 0.09:  # Tippfehler korrigieren
                for _ in range(int(rng.integers(1, 4))):
                    ev.append((t, "back"))
                    t += rng.uniform(0.08, 0.14)
                t += rng.uniform(0.1, 0.3)
            ev.append((t, "space" if rng.random() > 0.05 else "enter"))
            t += float(np.clip(rng.lognormal(np.log(0.17), 0.4), 0.08, 0.7))
            if rng.random() < 0.12:
                t += rng.uniform(0.4, 1.4)  # kurz nachdenken
        t += rng.uniform(1.6, 4.5)  # lesen, überlegen
    return [(x, k) for x, k in ev if x < t1]


def mouse_click(rng):
    y = np.zeros(int(0.2 * SR))
    for k, (dt, g) in enumerate([(0.0, 1.0), (rng.uniform(0.07, 0.11), 0.55)]):
        m = modal(rng, [(rng.uniform(2700, 3300), 0.6, 0.0016), (rng.uniform(4300, 5200), 0.45, 0.0011), (rng.uniform(950, 1300), 0.3, 0.003)], 0.02)
        m = addz(m, burst(rng, 0.0007, 3000, 12000, d=0.0003), 0.4)
        i = int(dt * SR)
        put(y, i, m, g)
    return y


def scroll(rng, n):
    y = np.zeros(int((n * 0.04 + 0.1) * SR))
    t = 0.0
    for _ in range(n):
        m = modal(rng, [(rng.uniform(3800, 5200), 0.4, 0.0009), (rng.uniform(1800, 2400), 0.15, 0.0015)], 0.01)
        i = int(t * SR)
        put(y, i, m, rng.uniform(0.5, 1))
        t += rng.uniform(0.028, 0.042)
    return y


def mug_down(rng):
    y = np.zeros(int(0.7 * SR))
    desk = [(rng.uniform(88, 104), 0.8, 0.03), (rng.uniform(170, 190), 0.6, 0.022), (rng.uniform(236, 262), 0.45, 0.018), (rng.uniform(400, 440), 0.3, 0.012)]
    f1 = rng.uniform(1080, 1220)
    cer = split(rng, f1, 0.55, 0.075) + split(rng, f1 * 2.47, 0.35, 0.05) + split(rng, f1 * 4.3, 0.2, 0.03) + [(f1 * 6.2, 0.1, 0.018)]
    a = addz(addz(modal(rng, desk, 0.4, 0.001), modal(rng, cer, 0.5)), burst(rng, 0.0015, 800, 8000, d=0.0005), 0.4)
    y[: len(a)] += a
    j = int(0.026 * SR)  # setzt sich kurz nach
    b = 0.25 * addz(modal(rng, cer, 0.3), modal(rng, desk, 0.2), 0.3)
    put(y, j, b)
    return y


def spoon_stir(rng, n=7):
    y = np.zeros(int((n * 0.42 + 0.4) * SR))
    t = 0.0
    f1 = rng.uniform(1100, 1200)
    for _ in range(n):
        m = modal(rng, [(rng.uniform(3300, 3700), 0.5, 0.012), (rng.uniform(5400, 6100), 0.35, 0.008), (rng.uniform(8000, 8900), 0.2, 0.005), (f1, 0.18, 0.035), (f1 * 2.47, 0.1, 0.025)], 0.12)
        i = int(t * SR)
        put(y, i, m, rng.uniform(0.35, 1.0))
        t += rng.uniform(0.34, 0.46)
    # leises Rühren der Flüssigkeit
    sw = bp(rng.standard_normal(len(y)), 250, 1200) * 0.05
    y += sw * np.clip(np.sin(np.linspace(0, np.pi, len(y))), 0, 1)
    return y


def paper(rng, dur=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    envl = np.sin(np.pi * t / dur) ** 0.7 * (1 + 0.6 * np.sin(TAU2 * 2.3 * t + rng.uniform(0, 6)))
    y = np.zeros(n)
    rate = 380.0
    k = 0.0
    while k < dur:
        k += rng.exponential(1 / rate)
        i = int(k * SR)
        if i >= n - 60:
            break
        a = (rng.pareto(2.2) + 0.2) * envl[i]
        L = int(rng.uniform(0.0003, 0.0012) * SR) + 4
        y[i:i + L] += a * rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 3))
    y = bp(y, 1400, 9500)
    swish = bp(rng.standard_normal(n), 700, 5000) * envl * 0.12
    return y * 0.25 + swish


def footsteps_carpet(rng, n=5, period=0.56):
    y = np.zeros(int((n * period + 0.6) * SR))
    for s in range(n):
        h = thud(rng, [rng.uniform(65, 80), rng.uniform(120, 150), rng.uniform(230, 280)], [0.03, 0.022, 0.012], [1.0, 0.5, 0.2], 0.25, click=0.4, noise_lp=900)
        i = int((s * period + rng.uniform(-0.02, 0.02)) * SR)
        put(y, i, h, rng.uniform(0.75, 1.0))
        sc = burst(rng, 0.06, 400, 2600, a=0.008, d=0.02) * 0.12
        j = i + int(0.17 * SR)
        put(y, j, sc)
    return y


def door_far(rng):
    y = np.zeros(int(1.2 * SR))
    latch = addz(modal(rng, [(rng.uniform(2000, 2400), 0.5, 0.006), (rng.uniform(3700, 4200), 0.35, 0.004)], 0.05), burst(rng, 0.001, 1500, 8000), 0.3)
    y[: len(latch)] += latch * 0.4
    tb = thud(rng, [52, 83, 131, 197], [0.12, 0.09, 0.06, 0.04], [1, 0.7, 0.4, 0.25], 0.9, click=0.5, noise_lp=500)
    i = int(0.018 * SR)
    put(y, i, tb)
    return y


def grinder(rng, dur=1.7):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f0 = 292 * (1 - 0.18 * np.clip((t - (dur - 0.3)) / 0.3, 0, 1))
    ph = TAU2 * np.cumsum(f0) / SR
    mot = sum((0.5 / k ** 1.1) * np.sin(k * ph + rng.uniform(0, 6)) for k in range(1, 9))
    grit = bp(rng.standard_normal(n), 700, 3200) * (0.55 + 0.45 * np.sin(TAU2 * 57 * t)) * 1.4
    e = np.clip(t / 0.06, 0, 1) * np.clip((dur - t) / 0.25, 0, 1)
    return (0.35 * mot + grit) * e


def chair_roll(rng, dur=0.6):
    n = int(dur * SR)
    e = np.sin(np.pi * np.arange(n) / n) ** 1.3
    y = lp(rng.standard_normal(n), 520) * e
    for _ in range(14):
        i = int(rng.uniform(0, n - 400))
        y[i:i + 300] += modal(rng, [(rng.uniform(300, 700), 0.3, 0.004)], 300 / SR) * e[i]
    return y


def office(seed=7):
    rng = np.random.default_rng(seed)
    L = 17.0
    sc = Scene(L, 2.0, rng)
    n = sc.n
    # Lüftung + Gebäuderauschen (nahtlos, leicht atmend)
    def hvac(f):
        s = (f / 100) ** -0.55
        s *= 1 + 1.6 * np.exp(-((np.log(f) - np.log(170)) ** 2) / 0.35)
        s *= 1 / (1 + (f / 2600) ** 2.4)
        s *= 1 / (1 + (35 / f) ** 4)
        return s
    bedL = circ_noise(rng, n, hvac)
    bedR = 0.75 * bedL + 0.66 * circ_noise(rng, n, hvac)
    lfo = slow_lfo(rng, n, 4.25, 1.3)
    bed = np.vstack([bedL, bedR]) * lfo
    bed /= np.sqrt(np.mean(bed ** 2))
    bed *= 0.0105
    # Tastatur A (Laptop, nah, links)
    for t, k in typing_schedule(rng, 0.3, L, wpm=58):
        sc.add(t, keystroke(rng, "laptop", k), dist=1.9, pan=-0.42, gain=0.5, wet=0.8)
    # Tastatur B (externe Tastatur, weiter weg, rechts)
    for t, k in typing_schedule(rng, 1.1, L, wpm=46):
        sc.add(t, keystroke(rng, "board", k), dist=5.5, pan=0.55, gain=0.62, wet=1.0)
    # Maus
    for t in [3.15, 7.9, 8.12, 13.4]:
        sc.add(t, mouse_click(rng), dist=1.6, pan=-0.15, gain=0.32)
    sc.add(10.6, scroll(rng, 9), dist=1.6, pan=-0.15, gain=0.16)
    # Tasse abstellen, später umrühren (Kollege rechts vorn)
    sc.add(5.35, mug_down(rng), dist=2.6, pan=0.25, gain=0.5)
    sc.add(14.2, spoon_stir(rng, 6), dist=3.2, pan=0.3, gain=0.22)
    # Papier, Stuhl, Schritte
    sc.add(2.1, paper(rng, 0.8), dist=3.0, pan=0.62, gain=0.4)
    sc.add(11.6, paper(rng, 0.55), dist=2.2, pan=-0.6, gain=0.3)
    sc.add(9.3, chair_roll(rng), dist=4.0, pan=0.75, gain=0.35)
    steps = footsteps_carpet(rng, 6, 0.55)
    for s in range(6):
        pass
    sc.add(6.4, steps, dist=5.0, pan=-0.2, gain=0.55, wet=1.1)
    # Ferne: Kaffeemühle in der Küche, Tür
    sc.add(12.3, grinder(rng), dist=11, pan=0.85, gain=0.33, wet=1.5, occl=2400)
    sc.add(0.9, door_far(rng), dist=12, pan=-0.8, gain=0.7, wet=1.6, occl=1600)
    ir = room_ir(rng, 0.55, 0.42, 0.28, 1.4, [(0.0042, 0.5), (0.0071, 0.4), (0.0113, 0.32), (0.0158, 0.25), (0.0219, 0.2), (0.029, 0.14)])
    y = sc.render(ir, 1.0)
    y += bed
    return y, L


# ───────────── Studio ─────────────
BPM = 124
BEAT = 60 / BPM


def kick(rng):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 46 + 110 * np.exp(-t / 0.035)
    ph = TAU2 * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t / 0.16)
    y[: int(0.004 * SR)] += burst(rng, 0.004, 800, 5000)[: int(0.004 * SR)] * 0.3
    return y


def clap(rng):
    y = np.zeros(int(0.35 * SR))
    for k, dt in enumerate([0, 0.011, 0.021]):
        b = burst(rng, 0.03 if k < 2 else 0.2, 900, 2600, a=0.0005, d=0.006 if k < 2 else 0.05)
        i = int(dt * SR)
        put(y, i, b)
    return y


def hat(rng, open_=False):
    return burst(rng, 0.25 if open_ else 0.06, 6500, SR * 0.45, a=0.0004, d=0.06 if open_ else 0.014) * 0.5


def bass_note(rng, f, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    ph = TAU2 * f * t
    saw = sum(np.sin(k * ph) / k for k in range(1, 14))
    y = lp(saw, 420, 2) * np.exp(-t / 0.18) * np.clip(t / 0.004, 0, 1) * np.clip((dur - t) / 0.01, 0, 1)
    return y + 0.6 * np.sin(ph) * np.exp(-t / 0.22)


def stab(rng, freqs, dur=0.28):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for f in freqs:
        for det in (-0.004, 0.004):
            ph = TAU2 * f * (1 + det) * t + rng.uniform(0, 6)
            y += sum(np.sin(k * ph) / k for k in range(1, 9))
    return lp(y, 1600) * np.exp(-t / 0.09) * np.clip(t / 0.003, 0, 1)


def music(rng, bars):
    L = bars * 4 * BEAT
    n = int(L * SR) + int(1.0 * SR)
    m = np.zeros(n)
    duck = np.ones(n)
    A1, C2, D2, E2, G1 = 55.0, 65.41, 73.42, 82.41, 49.0
    prog = [A1, A1, C2, G1, A1, A1, D2, E2]
    chords = {A1: [220, 261.6, 329.6], C2: [261.6, 329.6, 392], G1: [196, 246.9, 293.7], D2: [293.7, 349.2, 440], E2: [329.6, 415.3, 493.9]}
    def put(t, s, g):
        i = int(t * SR)
        k = min(len(s), n - i)
        m[i:i + k] += s[:k] * g
    for b in range(bars):
        root = prog[b % len(prog)]
        for q in range(4):
            tb = (b * 4 + q) * BEAT
            put(tb, kick(rng), 1.0)
            i = int(tb * SR)
            dk = 1 - 0.55 * np.exp(-np.arange(int(0.2 * SR)) / (0.06 * SR))
            k = min(len(dk), n - i)
            duck[i:i + k] *= dk[:k]
            if q in (1, 3):
                put(tb, clap(rng), 0.42)
            put(tb + BEAT / 2, hat(rng, open_=(q % 2 == 1)), 0.28)
            put(tb + BEAT / 4, hat(rng), 0.12)
            put(tb + 3 * BEAT / 4, hat(rng), 0.14)
            for e in (0.5, 0.75):
                put(tb + e * BEAT, bass_note(rng, root * (2 if (e == 0.75 and q == 3) else 1), BEAT * 0.24), 0.55)
        if b % 2 == 0:
            put(b * 4 * BEAT + 1.5 * BEAT, stab(rng, chords[root]), 0.09)
            put(b * 4 * BEAT + 3.5 * BEAT, stab(rng, chords[root]), 0.07)
    # Bass/Akkorde unter der Bassdrum „pumpen“ (wie im Club-Mix) – grob, aber hörbar
    m *= duck ** 0.6
    # Fold (nahtlos)
    N = int(L * SR)
    y = m[:N].copy()
    y[: n - N] += m[N:]
    return y, L


def treadmill_bed(rng, n, dist=6.5):
    t = np.arange(n) / SR
    L = n / SR
    cut = 17000 / (1 + dist / 5.5)
    belt = circ_noise(rng, n, lambda f: (1 / (1 + (f / 900) ** 2)) * (1 / (1 + (120 / f) ** 4)) * (1 / (1 + (f / 900) ** 4)) * (1 / (1 + (f / cut) ** 4))) * 0.5
    belt /= np.sqrt(np.mean(belt ** 2)) * 4
    rot = 1 + 0.25 * np.sin(TAU2 * round(L * 1.3) / L * t)
    f0 = round(612 * L) / L
    whine = 0.05 * np.sin(TAU2 * f0 * t) + 0.02 * np.sin(TAU2 * 2 * f0 * t + 1) + 0.012 * np.sin(TAU2 * 3 * f0 * t + 2)
    return belt * rot + whine


def footfall_tm(rng, strong):
    y = thud(rng, [rng.uniform(62, 72), rng.uniform(118, 135), rng.uniform(205, 240), rng.uniform(410, 470)], [0.05, 0.035, 0.02, 0.01], [1, 0.6, 0.35, 0.15], 0.3, click=0.5, noise_lp=1400)
    slap = burst(rng, 0.012, 300, 2500, a=0.0006, d=0.003) * 0.6
    y[: len(slap)] += slap
    return y * (1.0 if strong else 0.82) * rng.uniform(0.85, 1.05)


def rower_stroke(rng, period):
    n = int(period * SR)
    t = np.arange(n) / SR
    drive = 0.78
    # Schwungrad: Luftrauschen, Tonhöhe steigt beim Zug und sinkt beim Auslaufen
    fc = np.where(t < drive, 420 + 700 * (t / drive) ** 1.4, 1120 - 380 * np.clip((t - drive) / (period - drive), 0, 1))
    amp = np.where(t < drive, 0.25 + 0.75 * (t / drive) ** 1.2, np.exp(-(t - drive) / 0.75))
    noise = rng.standard_normal(n)
    # zeitvariabler Bandpass: 3 feste Bänder überblenden
    bands = [bp(noise, 300, 650), bp(noise, 600, 1100), bp(noise, 1000, 2000)]
    w1 = np.clip(1 - (fc - 420) / 350, 0, 1)
    w3 = np.clip((fc - 800) / 320, 0, 1)
    w2 = np.clip(1 - np.abs(fc - 800) / 380, 0, 1)
    y = (bands[0] * w1 + bands[1] * w2 + bands[2] * w3) * amp
    seat = lp(rng.standard_normal(n), 260) * np.where(t > drive, 0.25 * np.sin(np.pi * np.clip((t - drive) / (period - drive), 0, 1)), 0)
    catch = np.zeros(n)
    c = modal(rng, [(rng.uniform(900, 1300), 0.2, 0.006), (rng.uniform(2400, 3000), 0.12, 0.004)], 0.05)
    catch[: len(c)] += c
    return y + seat + catch


def scrape(rng, dur, f0, rate=(500, 1400), level=1.0):
    """Metall gleitet über Metall: unregelmäßige Haft-Gleit-Impulse regen hohe Moden an (körnig, metallisch)."""
    n = int(dur * SR)
    y = np.zeros(n)
    modes = [(f0 * r * rng.uniform(0.97, 1.03), 1 / (1 + 0.3 * k), rng.uniform(0.002, 0.006)) for k, r in enumerate([4.11, 5.07, 6.3, 6.94, 8.15, 9.06, 10.4, 11.8, 14.2, 17.5])]
    modes += [(rng.uniform(3000, 7000), 0.4, rng.uniform(0.0015, 0.004)) for _ in range(5)]
    grain = [modal(rng, modes, 0.03) for _ in range(6)]
    t = 0.0
    while t < dur:
        p = t / dur
        r = rate[0] + (rate[1] - rate[0]) * p
        t += rng.exponential(1 / r)
        i = int(t * SR)
        if i >= n:
            break
        a = (0.25 + 0.75 * p ** 1.3) * (rng.pareto(3.0) + 0.3)
        put(y, i, grain[int(rng.integers(0, len(grain)))], a * 0.12)
    y += bp(rng.standard_normal(n), 1800, 6500) * np.linspace(0.1, 1, n) ** 1.5 * 0.05
    return y * level


def plate_load(rng):
    """Hantelscheibe auf die Stange schieben: körniges Kratzen, Klonk, Nachprellen."""
    y = np.zeros(int(2.3 * SR))
    f0 = rng.uniform(205, 265)
    sl = int(0.26 * SR)
    put(y, 0, scrape(rng, 0.26, f0), 0.55)
    hit = metal_plate(rng, f0, 0.42, bright=1.0, dur=1.9, damp=1.0)
    # dumpfer Anteil: dicke Gussscheibe trifft auf die Innenscheibe
    body = thud(rng, [rng.uniform(140, 175), rng.uniform(290, 340)], [0.03, 0.02], [0.5, 0.3], 0.2, click=0.2, noise_lp=1800)
    put(y, sl, hit)
    put(y, sl, body, 0.8)
    for dt, g in [(0.034, 0.3), (0.058, 0.13)]:
        h = metal_plate(rng, f0 * rng.uniform(0.99, 1.01), 0.25, bright=0.8, dur=0.6, damp=1.4)
        put(y, sl + int(dt * SR), h, g)
    return y


def dumbbell_rack(rng):
    y = np.zeros(int(1.3 * SR))
    for dt, g in [(0.0, 1.0), (rng.uniform(0.1, 0.16), 0.85)]:
        h = dumbbell_head(rng, rng.uniform(430, 620), 0.32)
        fr = thud(rng, [rng.uniform(120, 150), rng.uniform(210, 260)], [0.05, 0.035], [0.6, 0.4], 0.3, click=0.2)
        i = int(dt * SR)
        put(y, i, h, g)
        put(y, i, fr, g * 0.7)
    return y


def barbell_drop(rng):
    y = np.zeros(int(2.2 * SR))
    th = thud(rng, [36, 58, 91, 140], [0.17, 0.12, 0.08, 0.05], [1.0, 0.75, 0.45, 0.25], 1.0, click=0.6, noise_lp=420)
    y[: len(th)] += th * 1.6
    t = 0.0
    g = 0.9
    for k in range(6):
        p = metal_plate(rng, rng.uniform(190, 240), 0.2, bright=0.85, dur=0.7, damp=1.8)
        i = int(t * SR)
        put(y, i, p, g)
        t += 0.045 * (0.78 ** k) + rng.uniform(0.004, 0.012)
        g *= 0.62
    ring = modal(rng, split(rng, rng.uniform(1050, 1180), 0.12, 0.28) + split(rng, rng.uniform(1850, 2000), 0.08, 0.2), 1.0)
    y[: len(ring)] += ring
    return y


def stack_clack(rng):
    y = np.zeros(int(0.5 * SR))
    c = modal(rng, [(rng.uniform(1250, 1450), 0.6, 0.03), (rng.uniform(2050, 2350), 0.45, 0.022), (rng.uniform(3300, 3700), 0.3, 0.015), (rng.uniform(5000, 5600), 0.2, 0.008)], 0.3)
    c = addz(c, thud(rng, [rng.uniform(170, 200), rng.uniform(300, 340)], [0.028, 0.02], [0.7, 0.4], 0.3, click=0.2))
    c = addz(c, burst(rng, 0.002, 1500, 9000, d=0.0006), 0.5)
    y[: len(c)] += c
    return y


def pulley(rng, dur=0.9):
    n = int(dur * SR)
    e = np.sin(np.pi * np.arange(n) / n) ** 2
    return bp(rng.standard_normal(n), 650, 1900) * e * 0.35


def kb_down(rng):
    y = thud(rng, [rng.uniform(68, 80), rng.uniform(115, 135), rng.uniform(190, 230)], [0.05, 0.035, 0.02], [1, 0.6, 0.3], 0.5, click=0.6)
    h = modal(rng, split(rng, rng.uniform(1700, 1950), 0.12, 0.05) + [(rng.uniform(3100, 3500), 0.08, 0.025)], 0.3)
    i = int(0.012 * SR)
    put(y, i, h)
    return y


def gym(seed=11):
    rng = np.random.default_rng(seed)
    bars = 8
    L = bars * 4 * BEAT
    sc = Scene(L, 3.0, rng)
    n = sc.n
    def vent(f):
        s = (f / 100) ** -0.7
        s *= 1 + 2.2 * np.exp(-((np.log(f) - np.log(110)) ** 2) / 0.45)
        s *= 1 / (1 + (f / 2200) ** 2.6)
        s *= 1 / (1 + (28 / f) ** 4)
        return s
    bedL = circ_noise(rng, n, vent)
    bedR = 0.7 * bedL + 0.71 * circ_noise(rng, n, vent)
    bed = np.vstack([bedL, bedR]) * slow_lfo(rng, n, 5.2, 1.0)
    bed /= np.sqrt(np.mean(bed ** 2))
    bed *= 0.0095
    # Musik aus der Anlage (zwei Lautsprecher, hoch an der Wand, weit weg)
    mus, _ = music(rng, bars)
    musL = circ(mus, lambda v: lp(hp(v, 58, 2), 3600, 2))
    sc.add(0.0, musL, dist=14, pan=-0.2, gain=0.36, wet=2.2, loop=True)
    # Laufband (läuft durch): Band + Schritte (ganzzahlig im Loop)
    steps = int(round(L / (60 / 167)))
    per = L / steps
    for s in range(steps):
        sc.add(s * per + rng.uniform(-0.006, 0.006), footfall_tm(rng, s % 2 == 0), dist=6.5, pan=-0.35, gain=0.55, wet=1.0)
    tm = treadmill_bed(rng, n)
    # Rudergerät (27 Schläge/min)
    strokes = int(round(L / 2.2))
    rp = L / strokes
    for s in range(strokes):
        sc.add(s * rp + 0.35, rower_stroke(rng, rp), dist=7.5, pan=0.7, gain=0.32, wet=1.1)
    # Kabelzug: Satz mit Wiederholungen, Gewichtsblock setzt auf
    for r in range(5):
        tr = 2.0 + r * 2.35
        sc.add(tr - 0.95, pulley(rng), dist=3.6, pan=0.35, gain=0.18)
        sc.add(tr, stack_clack(rng), dist=3.6, pan=0.35, gain=0.42 * rng.uniform(0.8, 1.0))
    # Hantelscheiben laden, Kurzhanteln ablegen, Kettlebell, Langhantel absetzen
    sc.add(1.2, plate_load(rng), dist=4.2, pan=0.15, gain=0.62)
    sc.add(3.05, plate_load(rng), dist=4.4, pan=0.2, gain=0.5)
    sc.add(7.45, dumbbell_rack(rng), dist=5.0, pan=-0.6, gain=0.6)
    sc.add(13.4, dumbbell_rack(rng), dist=8.0, pan=0.45, gain=0.5)
    sc.add(9.9, kb_down(rng), dist=3.2, pan=-0.25, gain=0.55)
    sc.add(11.15, barbell_drop(rng), dist=9.5, pan=0.05, gain=0.95, wet=1.3)
    ir = room_ir(rng, 1.5, 1.2, 0.75, 3.0, [(0.009, 0.45), (0.017, 0.38), (0.026, 0.32), (0.038, 0.27), (0.052, 0.22), (0.069, 0.17), (0.088, 0.12)])
    y = sc.render(ir, 1.0)
    y += bed
    y[0] += tm * 0.012
    y[1] += tm * 0.009
    return y, L


# ───────────── Wechselklänge ─────────────
def go_buero(seed=21):
    rng = np.random.default_rng(seed)
    L = 1.95
    sc = Scene(L, 0.01, rng)
    sc.L = 99  # kein Loop
    t = 0.05
    for k in ["char"] * 6 + ["space"] + ["char"] * 3:
        sc.add(t, keystroke(rng, "laptop", k), dist=0.9, pan=-0.1 + rng.uniform(-0.08, 0.08), gain=0.55)
        t += rng.uniform(0.072, 0.11)
    t += 0.16
    sc.add(t, keystroke(rng, "laptop", "enter") * 1.5, dist=0.8, pan=0.05, gain=0.65)
    sc.add(t + 0.32, mouse_click(rng), dist=0.9, pan=0.35, gain=0.45)
    ir = room_ir(rng, 0.5, 0.4, 0.26, 1.0, [(0.004, 0.5), (0.0075, 0.35), (0.012, 0.3), (0.018, 0.22)])
    out = sc.dry.copy()
    for ch in range(2):
        out[ch] += fftconvolve(sc.send, ir[ch])[: sc.N] * 0.9
    return out, None


def go_studio(seed=33):
    rng = np.random.default_rng(seed)
    L = 2.4
    sc = Scene(L, 0.01, rng)
    sc.L = 99
    sc.add(0.04, plate_load(rng), dist=1.4, pan=0.1, gain=0.8, wet=0.9)
    # Federverschluss: zweimal klicken
    for dt, g in [(0.62, 0.5), (0.7, 0.35)]:
        c = addz(modal(rng, [(rng.uniform(2300, 2800), 0.5, 0.01), (rng.uniform(4200, 5000), 0.35, 0.006), (rng.uniform(1200, 1500), 0.25, 0.02)], 0.1), burst(rng, 0.001, 2000, 9000), 0.3)
        sc.add(dt, c, dist=1.2, pan=0.2, gain=g)
    ir = room_ir(rng, 1.4, 1.1, 0.7, 2.2, [(0.009, 0.45), (0.017, 0.38), (0.026, 0.32), (0.038, 0.27), (0.052, 0.22)])
    out = sc.dry.copy()
    for ch in range(2):
        out[ch] += fftconvolve(sc.send, ir[ch])[: sc.N] * 0.9
    return out, None


# ───────────── Karten (Kartenspiel-Workout) ─────────────
def card_flip(seed=41):
    rng = np.random.default_rng(seed)
    y = np.zeros((2, int(0.32 * SR)))
    # Karte schnappt vom Stapel (Biegung löst sich), kurzer Luftzug, landet flach auf dem Tisch
    snap = burst(rng, 0.007, 1600, 9000, a=0.0002, d=0.0016) * 0.9
    snap = addz(snap, modal(rng, [(rng.uniform(2200, 2800), 0.25, 0.004), (rng.uniform(4300, 5200), 0.18, 0.003)], 0.02))
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    air = bp(rng.standard_normal(n), 700, 4200) * np.sin(np.pi * t / 0.07) ** 2 * 0.22
    land = thud(rng, [rng.uniform(220, 280), rng.uniform(520, 640), rng.uniform(1100, 1300)], [0.008, 0.006, 0.004], [0.8, 0.5, 0.3], 0.08, click=0.15, noise_lp=2600)
    land = addz(land, burst(rng, 0.004, 900, 6000, a=0.0003, d=0.0012), 0.5)
    mix_at(y, 0.004, snap, 1.0, -0.1)
    mix_at(y, 0.012, air, 1.0, 0.0)
    mix_at(y, 0.078, land, 0.8, 0.12)
    ir = room_ir(rng, 0.45, 0.35, 0.22, 0.6, [(0.003, 0.4), (0.006, 0.3)])
    s = (y[0] + y[1]) * 0.5
    for ch in range(2):
        y[ch] += fftconvolve(s, ir[ch])[: y.shape[1]] * 0.05
    return y, None


def card_tick(rng, g=1.0):
    hi = burst(rng, 0.0025, 2200, 9500, a=0.0001, d=0.0006) * rng.uniform(0.4, 1.0)
    flap = burst(rng, 0.006, 500, 2400, a=0.0004, d=0.0018) * rng.uniform(0.3, 0.8)
    return addz(addz(hi, flap, 0.7), modal(rng, [(rng.uniform(3000, 4200), 0.15, 0.0015)], 0.006)) * g


def card_shuffle(seed=43):
    rng = np.random.default_rng(seed)
    dur = 1.5
    y = np.zeros((2, int(dur * SR)))
    # Riffle: 52 Kartenkanten aus zwei Hälften, erst schneller, dann langsamer
    t0, t1 = 0.06, 0.78
    k = np.linspace(0, 1, 52)
    times = t0 + (t1 - t0) * (k + 0.18 * np.sin(np.pi * k) * (1 - k))
    for j, tt in enumerate(times):
        mix_at(y, tt + rng.uniform(-0.002, 0.002), card_tick(rng), 0.55, -0.25 if j % 2 else 0.25)
    # Brücke: Karten fallen kaskadenartig ineinander (sehr dichte Klicks, leiser werdend)
    tb = np.sort(0.86 + 0.24 * rng.random(52) ** 1.4)
    for j, tt in enumerate(tb):
        mix_at(y, tt, card_tick(rng, 0.9 - 0.6 * j / 52), 0.4, rng.uniform(-0.15, 0.15))
    # Stapel zweimal auf dem Tisch aufstoßen
    for dt, g in [(1.24, 0.8), (1.35, 0.55)]:
        p = thud(rng, [rng.uniform(180, 230), rng.uniform(420, 520), rng.uniform(900, 1100)], [0.012, 0.008, 0.005], [0.9, 0.5, 0.25], 0.1, click=0.25, noise_lp=2200)
        mix_at(y, dt, p, g * 0.6, 0.05)
    ir = room_ir(rng, 0.45, 0.35, 0.22, 0.6, [(0.003, 0.4), (0.006, 0.3)])
    s = (y[0] + y[1]) * 0.5
    for ch in range(2):
        y[ch] += fftconvolve(s, ir[ch])[: y.shape[1]] * 0.06
    return y, None


PRE = 0.5  # Vor-/Nachlauf: Loop liegt bei [PRE, PRE+L) – robust gegen Decoder-Versatz (AAC-Priming/Padding)


def write(name, y, peak_db=-3.0, loop=False):
    y = np.asarray(y, dtype=np.float64)
    if loop:
        k = int(PRE * SR)
        y = np.concatenate([y[:, -k:], y, y[:, :k]], axis=1)
    pk = np.max(np.abs(y))
    y = y / pk * 10 ** (peak_db / 20)
    wav.write(f"{name}.wav", SR, (y.T * 32767).astype(np.int16))



# ═════════════ Raumklänge v3 (18.11.2026) – „hörbar echt statt vorgeführt“ ═════════════
# Befund v2: zu viele, zu nahe, zu trockene Einzelgeräusche (Tastatur, Hantel, Musik im Sekundentakt) über einem
# leisen Grundrauschen; 15–17-s-Schleifen mit markanten Ereignissen (Langhantel alle 15 s) -> wirkt wie ein Hörspiel.
# Regeln v3, wie bei echten Atmo-Aufnahmen:
# • Der Raum trägt: Grundgeräusch (Lüftung, Gebäude, Straße hinter dem Fenster) ist das Hauptsignal.
# • Wenige Ereignisse, weiter weg, mit mehr Hall und Luftdämpfung – nichts direkt am Mikrofon.
# • Keine synthetische Musik, kein Motor-Synth (Kaffeemühle), keine dramatischen Ereignisse (Langhantel-Abwurf).
# • Gummiboden im Studio: Metall klingt gedämpft, der Aufprall ist ein dumpfes Plopp, kein Glockenton.
# • 40-s-Schleifen, Ereignisse unregelmäßig verteilt, Pegel und Klangfarbe je Ereignis leicht variiert.

def traffic_window(rng, n, side_pan=-0.75):
    """Stadt hinter geschlossenem Fenster: tiefes Rauschen + gelegentliche Vorbeifahrten (nur < 900 Hz)."""
    def city(f):
        s = (f / 60) ** -1.1
        s *= 1 / (1 + (f / 420) ** 3)
        s *= 1 / (1 + (25 / f) ** 4)
        return s
    base = circ_noise(rng, n, city)
    base /= np.sqrt(np.mean(base ** 2))
    L = n / SR
    t = np.arange(n) / SR
    env = np.zeros(n)
    for _ in range(int(L / 9)):
        c = rng.uniform(0, L); w = rng.uniform(2.2, 4.5); a = rng.uniform(0.6, 1.4)
        d = np.minimum(np.abs(t - c), L - np.abs(t - c))  # zirkulär -> nahtlos
        env += a * np.exp(-(d / w) ** 2)
    pas = circ_noise(rng, n, lambda f: 1 / (1 + (f / 650) ** 3) / (1 + (60 / f) ** 3))
    pas /= np.sqrt(np.mean(pas ** 2))
    return base * 0.55 + pas * env * 0.9


def bed(rng, n, shape, lfo_period, lfo_db, corr=0.75):
    a = circ_noise(rng, n, shape)
    b = corr * a + np.sqrt(1 - corr ** 2) * circ_noise(rng, n, shape)
    y = np.vstack([a, b]) * slow_lfo(rng, n, lfo_period, lfo_db)
    return y / np.sqrt(np.mean(y ** 2))


def office_v3(seed=307):
    rng = np.random.default_rng(seed)
    L = 40.0
    sc = Scene(L, 2.0, rng)
    n = sc.n
    def hvac(f):
        s = (f / 100) ** -0.6
        s *= 1 + 1.2 * np.exp(-((np.log(f) - np.log(160)) ** 2) / 0.4)
        s *= 1 / (1 + (f / 2200) ** 2.6)
        s *= 1 / (1 + (35 / f) ** 4)
        return s
    room = bed(rng, n, hvac, 6.7, 1.0) * 0.010
    tr = traffic_window(rng, n) * 0.0062
    room[0] += tr * 1.0; room[1] += tr * 0.55        # Fenster links
    # Kollegin am Nachbartisch: tippt in Absätzen, liest dazwischen
    for t, k in typing_schedule(rng, 1.5, 9.5, wpm=52) + typing_schedule(rng, 21.0, 27.5, wpm=52):
        sc.add(t, keystroke(rng, "board", k), dist=4.5, pan=0.45, gain=0.42 * rng.uniform(0.8, 1.0), wet=1.2)
    # weiter weg zweite Tastatur, kaum hörbar
    for t, k in typing_schedule(rng, 13.0, 18.0, wpm=44) + typing_schedule(rng, 31.0, 36.5, wpm=44):
        sc.add(t, keystroke(rng, "laptop", k), dist=8.0, pan=-0.35, gain=0.45, wet=1.4, occl=4500)
    for t in [10.4, 19.2, 19.5, 28.6, 37.8]:
        sc.add(t, mouse_click(rng), dist=4.2, pan=0.4, gain=0.22, wet=1.2)
    sc.add(16.3, mug_down(rng) * 0.6, dist=4.0, pan=0.3, gain=0.4, wet=1.2)
    sc.add(24.8, paper(rng, 0.7), dist=5.0, pan=0.6, gain=0.2, wet=1.3, occl=3500)
    sc.add(33.2, chair_roll(rng, 0.5), dist=6.0, pan=0.7, gain=0.25, wet=1.3)
    # Schritte auf dem Flur, von rechts nach links vorbei (Pegelkurve statt Sprung)
    st = footsteps_carpet(rng, 9, 0.54)
    e = np.sin(np.linspace(0, np.pi, len(st))) ** 1.5
    sc.add(4.0, st * e, dist=7.5, pan=0.1, gain=0.5, wet=1.5)
    sc.add(29.4, door_far(rng) * 0.7, dist=14, pan=-0.6, gain=0.5, wet=1.8, occl=1400)
    ir = room_ir(rng, 0.5, 0.4, 0.25, 1.3, [(0.0045, 0.45), (0.0078, 0.35), (0.0121, 0.28), (0.017, 0.22), (0.024, 0.16)])
    y = sc.render(ir, 1.1)
    return y + room, L


def dumbbell_rubber(rng, heavy=1.0):
    """Kurzhantel auf Gummiboden: dumpfer Aufprall, Metall nur kurz und gedämpft, kleiner Nachpraller."""
    y = np.zeros(int(0.9 * SR))
    h = thud(rng, [rng.uniform(55, 70) / heavy, rng.uniform(105, 130), rng.uniform(190, 240)], [0.06, 0.04, 0.025], [1.0, 0.6, 0.3], 0.5, click=0.35, noise_lp=700)
    m = lp(dumbbell_head(rng, rng.uniform(780, 980), 0.035, 0.3), 5000) * 0.07  # Gummi dämpft: kein Nachklingen
    put(y, 0, h); put(y, 0, m)
    j = int(rng.uniform(0.08, 0.12) * SR)
    put(y, j, h * 0.22); put(y, j, m * 0.25)
    return y


def stack_soft(rng):
    """Kabelzug-Gewichtsblock setzt auf (Gummipuffer): Plopp + kurzes Klacken."""
    h = thud(rng, [rng.uniform(85, 100), rng.uniform(170, 200), rng.uniform(330, 380)], [0.03, 0.02, 0.012], [1, 0.6, 0.3], 0.3, click=0.3, noise_lp=900)
    c = modal(rng, [(rng.uniform(1300, 1600), 0.15, 0.012), (rng.uniform(2600, 3100), 0.08, 0.007)], 0.08)
    return addz(h, c, 1.0)


def gym_v3(seed=411):
    rng = np.random.default_rng(seed)
    L = 40.0
    sc = Scene(L, 3.0, rng)
    n = sc.n
    def vent(f):
        s = (f / 100) ** -0.75
        s *= 1 + 2.0 * np.exp(-((np.log(f) - np.log(105)) ** 2) / 0.5)
        s *= 1 / (1 + (f / 1900) ** 2.6)
        s *= 1 / (1 + (28 / f) ** 4)
        return s
    room = bed(rng, n, vent, 7.3, 0.8, corr=0.6) * 0.011
    # Laufband weit hinten links: Band + gleichmäßige Schritte (ganzzahlig im Loop)
    steps = int(round(L / (60 / 158)))
    per = L / steps
    for s in range(steps):
        sc.add(s * per + rng.uniform(-0.008, 0.008), footfall_tm(rng, s % 2 == 0) * rng.uniform(0.8, 1.0), dist=11, pan=-0.5, gain=0.3, wet=1.5, occl=1800)
    # Band ohne Sinus-Pfeifton (der klang synthetisch): nur gefiltertes, leicht pulsierendes Rauschen
    tt = np.arange(n) / SR
    tm = circ_noise(rng, n, lambda f: (1 / (1 + (f / 700) ** 3)) * (1 / (1 + (110 / f) ** 4)))
    tm *= 1 + 0.2 * np.sin(TAU2 * round(L * 1.3) / L * tt)
    tm /= np.sqrt(np.mean(tm ** 2)) + 1e-12
    room[0] += tm * 0.0022; room[1] += tm * 0.0012
    # Rudergerät rechts hinten: ein Satz von ~15 s, dann Pause
    for k in range(7):
        sc.add(22.0 + k * 2.2, rower_stroke(rng, 2.2), dist=12, pan=0.65, gain=0.28, wet=1.5)
    # Kabelzug: 8 ruhige Wiederholungen
    for r in range(8):
        tr = 3.0 + r * 2.6 + rng.uniform(-0.1, 0.1)
        sc.add(tr, stack_soft(rng), dist=7.0, pan=0.3, gain=0.42 * rng.uniform(0.8, 1.0), wet=1.3)
    # Kurzhanteln auf Gummiboden, Scheibe wird geladen (weit weg)
    sc.add(14.6, dumbbell_rubber(rng, 1.0), dist=8.0, pan=-0.2, gain=0.6, wet=1.4)
    sc.add(14.85, dumbbell_rubber(rng, 1.0), dist=8.0, pan=-0.15, gain=0.45, wet=1.4)
    sc.add(34.1, dumbbell_rubber(rng, 1.2), dist=10.0, pan=0.45, gain=0.55, wet=1.5)
    sc.add(27.3, plate_load(rng) * 0.5, dist=13, pan=0.0, gain=0.4, wet=1.6, occl=3000)
    ir = room_ir(rng, 1.6, 1.25, 0.7, 3.2, [(0.011, 0.4), (0.021, 0.34), (0.033, 0.28), (0.047, 0.22), (0.064, 0.17), (0.085, 0.12)])
    y = sc.render(ir, 1.0)
    return y + room, L


def go_buero_v3(seed=523):
    """Büro gewählt: Stuhl rollt kurz heran, zwei, drei Tasten, ein Mausklick – im Raum, nicht am Ohr."""
    rng = np.random.default_rng(seed)
    sc = Scene(1.6, 0.01, rng); sc.L = 99
    sc.add(0.02, chair_roll(rng, 0.42), dist=2.2, pan=0.0, gain=0.35)
    t = 0.5
    for k in ["char", "char", "char", "space"]:
        sc.add(t, keystroke(rng, "board", k), dist=2.2, pan=-0.05, gain=0.45)
        t += rng.uniform(0.09, 0.14)
    sc.add(t + 0.2, mouse_click(rng), dist=2.0, pan=0.25, gain=0.3)
    ir = room_ir(rng, 0.5, 0.4, 0.25, 1.0, [(0.0045, 0.45), (0.0078, 0.35), (0.012, 0.28)])
    out = sc.dry.copy()
    for ch in range(2):
        out[ch] += fftconvolve(sc.send, ir[ch])[: sc.N] * 1.2
    return out, None


def go_studio_v3(seed=631):
    """Studio gewählt: Kurzhantel wird auf dem Gummiboden abgesetzt – dumpf, kurz, große Halle."""
    rng = np.random.default_rng(seed)
    sc = Scene(1.8, 0.01, rng); sc.L = 99
    sc.add(0.03, dumbbell_rubber(rng, 1.0), dist=2.6, pan=-0.05, gain=0.8, wet=1.2)
    sc.add(0.21, dumbbell_rubber(rng, 1.0), dist=2.6, pan=0.08, gain=0.55, wet=1.2)
    ir = room_ir(rng, 1.5, 1.15, 0.65, 1.8, [(0.011, 0.4), (0.021, 0.34), (0.033, 0.28), (0.047, 0.22)])
    out = sc.dry.copy()
    for ch in range(2):
        out[ch] += fftconvolve(sc.send, ir[ch])[: sc.N] * 1.0
    return out, None


if __name__ == "__main__":
    import sys
    which = sys.argv[1:] or ["office", "gym", "go_buero", "go_studio", "card_flip", "card_shuffle"]
    for w in which:
        y, L = globals()[w]()
        write(w, y, loop=L is not None)
        print(w, y.shape, L)
