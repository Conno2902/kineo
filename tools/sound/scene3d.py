# Kineo – Klangszene 3D (v4, 18.11.2026)
# Grundlegend neuer Ansatz nach Befund „klingt wie klirrendes Geschirr“:
# • Ursache v1–v3: Einzelgeräusche aus Resonanz-Synthese (Tastatur, Maus, Tasse, Hantelkopf, Gewichtsblock) – deren
#   hohe, schmalbandige Teiltöne mit langem Ausklang hört das Ohr sofort als „Metall/Porzellan“. Synthese kann das nicht echt.
# • Neu: NUR Klangquellen, die sich physikalisch sauber modellieren lassen und in echten Atmo-Aufnahmen tragen:
#   Lüftung (Strömungsrauschen), Straße hinter dem Kippfenster (Reifen-/Motorgeräusch mit Doppler, Bodenreflexion,
#   Luftdämpfung, Straßenschlucht-Hall, Fenster-Dämmung), Blätter im Wind, Stimmen hinter der Tür (Quelle-Filter-
#   Sprachmodell mit Prosodie, durch Tür gedämpft), Schritte im Flur (Kontaktkraft × Bodenantwort, Ferse/Ballen),
#   Tür in der Ferne; Studio: Hallenlüftung, Laufband (Fußaufsatz → Deck-Resonanz, Bandreibung), Luft-Rudergerät
#   (Schwungrad-Physik: Antrieb/Luftwiderstand → Strömungsrauschen ~ Drehzahl), Gummi-Hantelscheiben/Kettlebell auf
#   Gummiboden (lange Kontaktzeit → nur tiefe Anteile, kein Metallklang).
# • Kein einziger Klang mit Teiltönen über 1,5 kHz, die länger als 25 ms nachklingen (Prüfung in qa_ring()).
# • Alle Quellen werden TROCKEN und MONO erzeugt; Raum (Hall) und Richtung (3D/HRTF) entstehen live in der App
#   (src/lib/soundscape.ts). Ausnahme: Geräusche aus Nachbarräumen (Flur, Straße) tragen ihren eigenen Raum schon in sich.
# Ausgabe: working/snd4/*.wav → src/assets/sound/scene/*.m4a (AAC mono 48 kHz).
import sys
import numpy as np
import scipy.io.wavfile as wav
from scipy.signal import butter, sosfilt

SR = 48000
TAU = 2 * np.pi
C = 343.0
PRE = 0.5  # Vor-/Nachlauf bei Schleifen (AAC-Priming), Loop liegt bei [PRE, PRE+L)


def dbg(x):
    return 10 ** (x / 20)


def sos(kind, f, o=2):
    if kind == "band":
        return butter(o, [f[0], min(f[1], SR * 0.45)], "band", fs=SR, output="sos")
    return butter(o, min(f, SR * 0.45), kind, fs=SR, output="sos")


def lp(x, f, o=2):
    return sosfilt(sos("low", f, o), x)


def hp(x, f, o=2):
    return sosfilt(sos("high", f, o), x)


def bp(x, lo, hi, o=2):
    return sosfilt(sos("band", (lo, hi), o), x)


def curve(points):
    """Betragsgang aus Stützstellen (Hz, dB), log-Frequenz-interpoliert."""
    pts = list(points)
    if pts[-1][0] < 23000:  # über dem letzten Stützpunkt nicht flach weiter (sonst Zischen), sondern steil ab
        pts.append((min(24000, pts[-1][0] * 4), pts[-1][1] - 48))
    fs = np.log10([p[0] for p in pts]); gs = np.array([p[1] for p in pts], float)
    return lambda f: dbg(np.interp(np.log10(np.maximum(f, 1.0)), fs, gs))


def fft_filter(x, fn, circular=False):
    """Nullphasiges Filter über die ganze Spur (nur für stationäre Rauschflächen)."""
    n = len(x)
    m = n if circular else int(2 ** np.ceil(np.log2(n + SR)))
    X = np.fft.rfft(x, m)
    X *= fn(np.fft.rfftfreq(m, 1 / SR))
    return np.fft.irfft(X, m)[:n]


def noise(rng, n, fn=None, circular=True):
    x = rng.standard_normal(n)
    if fn is not None:
        x = fft_filter(x, fn, circular)
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-12)


def smooth_rand(rng, n, rate_hz, circular=True, sr=SR):
    """Langsame Zufallsbewegung (Tiefpass-Rauschen) mit Effektivwert 1; sr = Taktrate des Feldes."""
    x = rng.standard_normal(n)
    m = n if circular else int(2 ** np.ceil(np.log2(n + sr)))
    f = np.fft.rfftfreq(m, 1 / sr)
    y = np.fft.irfft(np.fft.rfft(x, m) * (1 / (1 + (f / rate_hz) ** 4)) * (f > 0.01), m)[:n]
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-12)


def add(y, i, x, g=1.0, wrap=False):
    i = int(i)
    if wrap:
        n = len(y)
        idx = (np.arange(len(x)) + i) % n
        np.add.at(y, idx, x * g)
        return
    if i >= len(y):
        return
    a = max(0, i); b = min(len(y), i + len(x))
    if b > a:
        y[a:b] += x[a - i:b - i] * g


def env_ar(n, a, d, sr=SR):
    t = np.arange(n) / sr
    e = np.exp(-t / d)
    na = max(1, int(a * sr))
    e[:na] *= np.sin(np.linspace(0, np.pi / 2, na)) ** 2
    return e


def damped(f, tau, n, phase=0.0):
    t = np.arange(n) / SR
    return np.sin(TAU * f * t + phase) * np.exp(-t / tau)


# ───────── Raumakustik ─────────
AIR = curve([(63, -0.0001), (125, -0.0004), (250, -0.0011), (500, -0.0019), (1000, -0.0037), (2000, -0.0097),
             (4000, -0.0328), (8000, -0.117), (16000, -0.40), (24000, -0.8)])  # dB je Meter (ISO 9613-1, 20 °C, 50 %)


def air_gain(f, dist):
    return dbg(20 * np.log10(AIR(f)) * dist)


def diffuse_ir(rng, rt, length, predelay=0.0, er=(), seed_mix=0.0):
    """Mono-Nachhall mit frequenzabhängiger Abklingzeit: rt = [(Hz, T60)…]."""
    n = int(length * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    out = np.zeros(n)
    edges = [0] + [np.sqrt(rt[i][0] * rt[i + 1][0]) for i in range(len(rt) - 1)] + [SR / 2 - 1]
    for k, (fc, T) in enumerate(rt):
        lo, hi = edges[k], edges[k + 1]
        if lo <= 0:
            b = lp(x, hi, 4)
        elif hi >= SR / 2 - 1:
            b = hp(x, lo, 4)
        else:
            b = bp(x, lo, hi, 4)
        out += b * np.exp(-6.91 * t / T)
    on = np.clip((t - predelay) / 0.02, 0, 1) ** 2
    out *= on
    for dt, g in er:
        j = int(dt * SR)
        if j < n:
            out[j] += g * (1 if rng.random() > 0.4 else -1)
    return out / np.sqrt(np.sum(out ** 2))


def conv(x, ir):
    m = int(2 ** np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:len(x) + len(ir) - 1]


def conv_circ(x, ir):
    n = len(x)
    h = np.zeros(n); h[:min(n, len(ir))] = ir[:n]
    return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h), n)


# ───────── Straße: Vorbeifahrt mit Doppler, Bodenreflexion, Luftdämpfung ─────────
def tire_noise(rng, n, v):
    fp = 950 * (v / 13.9) ** 0.25
    shape = lambda f: (f / fp) ** 0.9 / (1 + (f / fp) ** 3.2) / (1 + (40 / f) ** 3)
    x = noise(rng, n, shape, circular=False)
    return x * (1 + 0.12 * smooth_rand(rng, n, 6, False))


def engine_noise(rng, n, rpm, cyl=4, diesel=False):
    """Zündimpulse mit Zyklus-Schwankung → Auspuff-Resonanzen (kein Sinus-Synth)."""
    f_fire = rpm / 60 * cyl / 2
    y = np.zeros(n)
    t = 0.0
    while t < n / SR:
        y[int(t * SR)] += rng.uniform(0.75, 1.25)
        t += 1 / f_fire * (1 + rng.normal(0, 0.012))
    h = np.zeros(int(0.08 * SR))
    for f, tau, a in [(rng.uniform(70, 95), 0.025, 1.0), (rng.uniform(150, 190), 0.018, 0.7),
                      (rng.uniform(320, 420), 0.01, 0.35 if not diesel else 0.6), (rng.uniform(700, 900), 0.005, 0.15)]:
        h += a * damped(f, tau, len(h), rng.uniform(0, TAU))
    y = np.convolve(y, h)[:n]
    y += 0.25 * lp(rng.standard_normal(n), 500, 2) * np.std(y)
    y = lp(y, 900 if not diesel else 1400, 2)
    return y / (np.std(y) + 1e-12)


def passby(rng, v=12.0, dist=14.0, h_rx=7.0, dur=9.0, engine=0.5, rpm=2100, diesel=False, tire=1.0, h_src=0.45):
    """Fahrzeug fährt mit v [m/s] am Haus vorbei; Empfänger am Fenster im 2. OG (h_rx), Abstand dist.
    Laufzeit-Interpolation liefert Doppler + Kammfilter der Bodenreflexion; Luftdämpfung zeitvariabel (STFT)."""
    n = int(dur * SR)
    tt = np.arange(n) / SR - dur / 2
    lead = 0.6  # Emissionszeit liegt bis ~0,5 s vor Empfangszeit
    ns = n + int(lead * SR) + 64
    te = np.arange(ns) / SR - dur / 2 - lead
    src = tire * tire_noise(rng, ns, v)
    if engine > 0 and rpm > 0:
        src = src + engine * engine_noise(rng, ns, rpm, diesel=diesel)
    out = np.zeros(n)
    rmid = np.zeros(n)
    for zs, refl in [(h_src, 1.0), (-h_src, 0.7)]:
        tau = tt.copy()
        for _ in range(3):
            x = v * tau
            r = np.sqrt(x ** 2 + dist ** 2 + (h_rx - zs) ** 2)
            tau = tt - r / C
        y = np.interp(tau, te, src) * refl / r
        out += y
        if zs > 0:
            rmid = r
    # zeitvariable Luftdämpfung
    hop, win = 512, 2048
    w = np.hanning(win)
    pad = np.concatenate([np.zeros(win), out, np.zeros(win)])
    res = np.zeros_like(pad)
    norm = np.zeros_like(pad)
    f = np.fft.rfftfreq(win, 1 / SR)
    for s in range(0, len(pad) - win, hop):
        k = min(n - 1, max(0, s - win + win // 2))
        g = air_gain(f, rmid[k])
        res[s:s + win] += np.fft.irfft(np.fft.rfft(pad[s:s + win] * w) * g, win) * w
        norm[s:s + win] += w ** 2
    out = (res / np.maximum(norm, 1e-6))[win:win + n]
    # Straßenschlucht (Fassaden gegenüber): kurzer, diffuser Hall
    ir = diffuse_ir(rng, [(125, 1.3), (500, 1.0), (2000, 0.7), (8000, 0.35)], 1.6, 0.012,
                    er=[(2 * dist / C, 0.5), (4 * dist / C, 0.2)])
    wet = conv(out, ir)[:n]
    y = out + 0.22 * wet * np.std(out) / (np.std(wet) + 1e-12)
    fade = np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.8 * SR))
    return y * fade ** 2


WINDOW = curve([(40, -2), (120, 0), (300, -1.5), (700, -5), (1500, -10), (3000, -15), (6000, -21), (12000, -30), (24000, -40)])
"""Gekipptes Fenster: Spalt lässt Tiefen fast ungehindert durch, Höhen deutlich gedämpft."""


def through_window(x, circular=False):
    return fft_filter(x, WINDOW, circular)


# ───────── Stimmen: Quelle-Filter-Modell (Glottis-Harmonische × Vokaltrakt), Prosodie ─────────
VOW = {"a": (730, 1150, 2450), "e": (400, 2000, 2550), "E": (550, 1800, 2500), "i": (280, 2250, 2900),
       "I": (390, 1900, 2550), "o": (400, 750, 2400), "O": (570, 850, 2400), "u": (300, 700, 2300),
       "U": (430, 1000, 2350), "@": (500, 1450, 2450), "Y": (330, 1550, 2200), "9": (450, 1400, 2300)}
VOW_P = np.array([14, 10, 9, 8, 7, 6, 6, 5, 5, 16, 3, 3], float)
CONS = [("n", "nasal"), ("m", "nasal"), ("l", "liquid"), ("r", "liquid"), ("t", "stop"), ("d", "stop"), ("k", "stop"),
        ("g", "stop"), ("b", "stop"), ("p", "stop"), ("s", "fric"), ("S", "fric"), ("f", "fric"), ("x", "fric"),
        ("h", "fric"), ("v", "fric"), ("z", "fric"), ("", "none")]
CONS_P = np.array([10, 6, 6, 8, 9, 7, 5, 4, 4, 2, 7, 3, 4, 3, 3, 3, 3, 14], float)
FRIC_BAND = {"s": (4200, 8500), "S": (2200, 5200), "f": (1200, 9000), "x": (1100, 2600), "h": (400, 3500),
             "v": (1200, 7000), "z": (4000, 8000), "t": (3000, 7000), "d": (2500, 6000), "k": (1400, 3200),
             "g": (1200, 3000), "b": (300, 2000), "p": (400, 2500)}


def formant_mag(f, F, B):
    m = np.ones_like(f)
    for Fi, Bi in zip(F, B):
        m *= (Fi ** 2 + (Bi / 2) ** 2) / np.sqrt(((f - Fi) ** 2 + (Bi / 2) ** 2) * ((f + Fi) ** 2 + (Bi / 2) ** 2))
    return m


def phrase(rng, f0, fem, n_syl, question=False):
    """Eine Äußerung (Mono). Liefert Signal mit natürlicher Satzmelodie, Silbenrhythmus und Konsonanten."""
    k_f = 1.17 if fem else 1.0
    segs = []  # (dur, kind, vowel/cons, stress)
    stress_pos = set(rng.choice(n_syl, size=max(1, n_syl // 3), replace=False).tolist())
    for s in range(n_syl):
        c = CONS[rng.choice(len(CONS), p=CONS_P / CONS_P.sum())]
        v = list(VOW)[rng.choice(len(VOW), p=VOW_P / VOW_P.sum())]
        st = s in stress_pos
        last = s == n_syl - 1
        if c[1] != "none":
            segs.append((rng.uniform(0.045, 0.09) if c[1] != "fric" else rng.uniform(0.07, 0.11), c[1], c[0], st))
        vd = rng.lognormal(np.log(0.11 if not st else 0.15), 0.25) * (1.5 if last else 1.0)
        segs.append((vd, "vowel", v, st))
        if rng.random() < 0.3:
            cc = CONS[rng.choice(len(CONS) - 1, p=CONS_P[:-1] / CONS_P[:-1].sum())]
            segs.append((rng.uniform(0.04, 0.08), cc[1], cc[0], False))
    hop = 120  # 2,5 ms
    total = sum(s[0] for s in segs) + 0.12
    nf = int(total * SR / hop) + 2
    F = np.zeros((nf, 4)); Av = np.zeros(nf); An = np.zeros(nf); fb = np.zeros((nf, 2))
    stressed = np.zeros(nf)
    i = int(0.03 * SR / hop)
    prevF = np.array(VOW["@"]) * k_f
    for dur, kind, ph, st in segs:
        m = max(2, int(dur * SR / hop))
        sl = slice(i, min(nf, i + m))
        if kind == "vowel":
            tgt = np.array(VOW[ph]) * k_f
            ramp = np.clip(np.arange(m) / max(1, int(0.045 * SR / hop)), 0, 1)[:, None]
            F[sl, :3] = (prevF + (tgt - prevF) * ramp)[: sl.stop - sl.start]
            a = np.sin(np.linspace(0.2, np.pi - 0.2, m)) ** 0.8
            Av[sl] = (a * (dbg(4) if st else 1.0))[: sl.stop - sl.start]
            stressed[sl] = 1.0 if st else 0.0
            prevF = tgt
        else:
            F[sl, :3] = prevF
            if kind == "nasal":
                F[sl, :3] = np.array([260, 1100 if ph == "m" else 1700, 2500]) * k_f
                Av[sl] = 0.12
            elif kind == "liquid":
                F[sl, :3] = np.array([360, 1200, 2300 if ph == "l" else 1900]) * k_f
                Av[sl] = 0.3
            elif kind == "stop":
                cl = int(m * 0.65)
                Av[i:i + cl] = 0.04 if ph in "dgb" else 0.0
                An[i + cl:i + m] = np.linspace(0.5, 0.05, m - cl)
                fb[sl] = FRIC_BAND[ph]
            elif kind == "fric":
                An[sl] = (np.sin(np.linspace(0, np.pi, m)) * (0.35 if ph in "sSz" else 0.18))[: sl.stop - sl.start]
                fb[sl] = FRIC_BAND[ph]
                if ph in "vz":
                    Av[sl] = 0.18
        i += m
    F[:, 3] = 3400 * k_f
    F[F[:, 0] == 0, :3] = prevF
    # Satzmelodie: Deklination, Akzente, Schluss fällt (Aussage) oder steigt (Frage)
    tf = np.arange(nf) * hop / SR
    T = tf[-1]
    f0c = f0 * (1.10 - 0.22 * tf / T)
    for k in np.flatnonzero(np.diff(stressed) > 0):
        f0c *= 1 + rng.uniform(0.12, 0.28) * np.exp(-((tf - tf[k] - 0.07) / 0.11) ** 2)
    end = np.clip((tf - (T - 0.35)) / 0.35, 0, 1)
    f0c *= (1 + 0.28 * end ** 1.5) if question else (1 - 0.18 * end)
    f0c *= 1 + 0.015 * smooth_rand(rng, nf, 3.0, False, SR / hop)
    # Synthese: Harmonische aus gemeinsamer Phase (puls-artig wie die Stimmlippen) mit Formant-Hüllkurve
    n = nf * hop
    ts = np.arange(n)
    f0s = np.interp(ts, np.arange(nf) * hop, f0c)
    f0s *= 1 + 0.005 * smooth_rand(rng, n, 40, False)  # leichter Jitter
    phi = np.cumsum(TAU * f0s / SR)
    avs = np.interp(ts, np.arange(nf) * hop, Av)
    avs = sosfilt(butter(2, 25, fs=SR, output="sos"), avs)
    edge = np.minimum(1, np.minimum(ts / (0.015 * SR), (n - ts) / (0.08 * SR)))
    avs *= np.clip(edge, 0, 1)
    shimmer = 1 + 0.05 * smooth_rand(rng, n, 25, False)
    K = int(3800 / (f0 * 0.8))
    y = np.zeros(n)
    B = np.array([75, 95, 140, 200]) * (1.15 if fem else 1.0)
    tilt_f = 1.25 if fem else 1.0
    fr = np.arange(nf)
    for k in range(1, K + 1):
        fk = k * f0c
        m = np.ones(nf)
        for j in range(4):
            Fi, Bi = F[:, j], B[j]
            m *= (Fi ** 2 + (Bi / 2) ** 2) / np.sqrt(((fk - Fi) ** 2 + (Bi / 2) ** 2) * ((fk + Fi) ** 2 + (Bi / 2) ** 2))
        m *= k ** (-1.0 * tilt_f) * (fk < 4200)
        y += np.interp(ts, fr * hop, m) * np.sin(k * phi + rng.uniform(0, 0.4))
    y *= avs * shimmer
    # Hauch (Aspiration) + Frikative/Plosiv-Lösungen
    asp = lp(rng.standard_normal(n), 2500 * k_f, 2) * avs * (0.10 if fem else 0.06)
    ans = np.interp(ts, fr * hop, An)
    fric = np.zeros(n)
    wn = rng.standard_normal(n)
    for lo_hi in {tuple(b) for b in fb if b[0] > 0}:
        mask = np.interp(ts, fr * hop, ((fb[:, 0] == lo_hi[0]) & (fb[:, 1] == lo_hi[1])).astype(float))
        fric += bp(wn, lo_hi[0], lo_hi[1], 2) * mask
    y = y / (np.std(y) + 1e-9) + asp * 3 + fric * ans * 2.2
    return y


def conversation(rng, length, voices, density=0.62, circular=True):
    """Unterhaltung mit Sprecherwechsel, Pausen, kurzen Rückmeldungen („mhm“)."""
    n = int(length * SR)
    y = np.zeros(n)
    t = rng.uniform(0.3, 1.5)
    who = 0
    talk_until = t + rng.uniform(7, 14)
    while t < length - (0 if circular else 2.5):
        f0, fem, g = voices[who]
        for _ in range(int(rng.integers(1, 4))):
            ph = phrase(rng, f0 * rng.uniform(0.95, 1.06), fem, int(rng.integers(3, 12)), question=rng.random() < 0.18)
            add(y, t * SR, ph * g * dbg(rng.uniform(-2.5, 1.5)), wrap=circular)
            t += len(ph) / SR + rng.uniform(0.12, 0.45)
        if rng.random() < 0.25:  # Rückmeldung des anderen
            f1, fe1, g1 = voices[1 - who]
            ph = phrase(rng, f1, fe1, 1)
            add(y, (t - rng.uniform(0.0, 0.3)) * SR, ph * g1 * 0.6, wrap=circular)
        who = 1 - who
        t += rng.uniform(0.15, 0.7)
        if t > talk_until:
            t += rng.uniform(5.0, 11.0) * (1 - density) / 0.38  # Gesprächspause
            talk_until = t + rng.uniform(7, 14)
    return y


def through_door(x, ajar=0.15):
    """Geschlossene/angelehnte Bürotür: Masse dämpft Höhen stark, Spalt lässt etwas Zischlaut durch."""
    y = lp(lp(x, 650, 2), 1400, 2)
    return y + ajar * lp(hp(x, 1800, 2), 5000, 2) * 0.25


# ───────── Schritte (Kraftimpuls × Bodenantwort) ─────────
def step_hit(rng, contact, floor, level=1.0):
    """contact = Kontaktzeit [s]: lang = weich (Sneaker), kurz = hart (Lederschuh). Ohne lange Teiltöne."""
    nc = max(3, int(contact * SR))
    force = np.sin(np.linspace(0, np.pi, nc)) ** 2
    n = int(0.35 * SR)
    h = np.zeros(n)
    if floor == "parkett":
        modes = [(rng.uniform(55, 80), 0.045, 0.45), (rng.uniform(110, 160), 0.025, 0.6),
                 (rng.uniform(380, 520), 0.009, 0.85), (rng.uniform(800, 1100), 0.005, 0.45)]
    elif floor == "gummi":
        modes = [(rng.uniform(45, 65), 0.05, 1.0), (rng.uniform(95, 130), 0.03, 0.55), (rng.uniform(220, 300), 0.012, 0.25)]
    else:  # Laufband-Deck
        modes = [(rng.uniform(38, 52), 0.06, 1.0), (rng.uniform(85, 110), 0.03, 0.7), (rng.uniform(180, 240), 0.014, 0.35)]
    for f, tau, a in modes:
        h += a * damped(f, tau * rng.uniform(0.85, 1.15), n, rng.uniform(0, TAU))
    h += 0.3 * lp(rng.standard_normal(n), 1800, 2) * np.exp(-np.arange(n) / SR / 0.004)
    y = np.convolve(force, h)[:n]
    return y / (np.max(np.abs(y)) + 1e-12) * level


def footsteps(rng, n_steps, cadence=1.85, shoe="leder", floor="parkett"):
    period = 1 / cadence
    L = n_steps * period + 0.6
    y = np.zeros(int(L * SR))
    t = 0.15
    for s in range(n_steps):
        side = 1.0 if s % 2 == 0 else dbg(-1.2)
        lvl = side * dbg(rng.normal(0, 1.3))
        if shoe == "leder":
            heel = step_hit(rng, rng.uniform(0.0016, 0.0026), floor, lvl)
            toe = step_hit(rng, rng.uniform(0.003, 0.005), floor, lvl * 0.4)
        else:
            heel = step_hit(rng, rng.uniform(0.0035, 0.005), floor, lvl * 0.8)
            toe = step_hit(rng, rng.uniform(0.005, 0.007), floor, lvl * 0.35)
        add(y, t * SR, heel)
        add(y, (t + rng.uniform(0.07, 0.11)) * SR, toe)
        sc = bp(rng.standard_normal(int(0.07 * SR)), 900, 4500, 2) * np.hanning(int(0.07 * SR)) * 0.05 * lvl
        add(y, (t + 0.13) * SR, sc)  # leises Abrollen
        t += period * (1 + rng.normal(0, 0.025))
    return y


def door_close(rng):
    n = int(1.2 * SR)
    y = np.zeros(n)
    force = np.sin(np.linspace(0, np.pi, int(0.0018 * SR))) ** 2
    h = np.zeros(int(0.6 * SR))
    for f, tau, a in [(rng.uniform(55, 70), 0.09, 0.6), (rng.uniform(95, 120), 0.06, 0.8), (rng.uniform(170, 210), 0.035, 0.9),
                      (rng.uniform(330, 420), 0.015, 0.7), (rng.uniform(650, 800), 0.006, 0.35)]:
        h += a * damped(f, tau, len(h), rng.uniform(0, TAU))
    add(y, 0.08 * SR, np.convolve(force, h)[:len(h)])
    add(y, 0, lp(rng.standard_normal(int(0.12 * SR)), 120, 2) * np.hanning(int(0.12 * SR)) * 0.6)  # Luftstoß
    latch = lp(rng.standard_normal(int(0.01 * SR)) * np.exp(-np.arange(int(0.01 * SR)) / SR / 0.0015), 2200, 2)
    add(y, 0.083 * SR, latch / np.max(np.abs(latch)) * 0.12)
    return y


# ───────── Lüftung, Wind/Blätter ─────────
def hvac(rng, n, big=False):
    if big:
        sh = curve([(20, -14), (40, 0), (63, 3), (125, -1), (250, -8), (500, -16), (1000, -23), (2000, -30), (4000, -37), (8000, -46), (16000, -60)])
    else:
        sh = curve([(20, -18), (40, -4), (63, 1), (125, 0), (250, -9), (500, -18), (1000, -25), (2000, -31), (4000, -37), (8000, -44), (16000, -55)])
    x = noise(rng, n, sh)
    turb = 1 + 0.06 * smooth_rand(rng, n, 0.25) + 0.03 * smooth_rand(rng, n, 2.0)
    return x * turb


def leaves(rng, n):
    """Blätter im Wind vor dem Fenster: Böen-Hüllkurve × vielfach überlagerte kleine Reibimpulse."""
    gust = np.clip(0.55 + 0.45 * smooth_rand(rng, n, 0.08), 0.05, None) ** 2
    rust = noise(rng, n, curve([(200, -24), (600, -10), (1500, -2), (3000, 0), (6000, -4), (12000, -14), (20000, -30)]))
    grain = np.abs(smooth_rand(rng, n, 40)) ** 1.5
    return rust * (0.6 + 0.4 * grain) * gust


# ───────── Studio ─────────
def treadmill(rng, length, cadence):
    """Läufer auf dem Laufband (ca. 10 km/h): Fußaufsatz → Deck-Resonanz, Sohle klatscht aufs Band,
    Band schleift beim Abdruck; dazu Bandreibung + Rollenrumpeln (ohne Motor-Pfeifton)."""
    n = int(length * SR)
    y = np.zeros(n)
    steps = int(round(length * cadence))
    per = length / steps
    for s in range(steps):
        t = s * per + rng.normal(0, 0.006)
        lvl = (1.0 if s % 2 == 0 else dbg(-1.5)) * dbg(rng.normal(0, 0.8))
        add(y, t * SR, step_hit(rng, rng.uniform(0.012, 0.018), "deck", lvl), wrap=True)
        slap = lp(rng.standard_normal(int(0.025 * SR)), 2600, 2) * np.exp(-np.arange(int(0.025 * SR)) / SR / 0.005)
        add(y, (t + 0.004) * SR, slap * 0.35 * lvl, wrap=True)
        scuff = bp(rng.standard_normal(int(0.06 * SR)), 700, 3000, 2) * np.hanning(int(0.06 * SR))
        add(y, (t + 0.17) * SR, scuff * 0.06 * lvl, wrap=True)
    belt = noise(rng, n, curve([(30, -16), (60, -2), (125, 0), (250, -5), (500, -11), (1000, -18), (2000, -26), (4000, -35), (8000, -46), (16000, -61)]))
    belt_rev = 1 + 0.08 * np.sin(TAU * np.arange(n) / SR * round(0.9 * length) / length)
    # Band verlangsamt kurz unter jedem Fußaufsatz → Rumpeln im Schritt-Takt
    pulse = 1 + 0.25 * np.maximum(0, np.cos(TAU * np.arange(n) / SR / per)) ** 4
    y = y / np.max(np.abs(y)) + 0.11 * belt * belt_rev * pulse
    return y


def rower(rng, length, spm=25):
    """Luft-Rudergerät: Schwungrad dω/dt = M(t)/I − k·ω²; Strömungsrauschen mit Pegel ~ ω^2.5 und
    Klangfarbe ~ ω; leises Schaufelrad-Brummen, Sitzrollen auf der Schiene, weicher Anschlag vorn."""
    n = int(length * SR)
    strokes = int(round(length * spm / 60))
    P = length / strokes
    cr = 1000  # Regeltakt der Physik
    m = int(length * cr)
    I, c_drag, Mpk = 0.1, 1.2e-4, 8.0  # Trägheit [kg m²], Luftwiderstand [N m s²], Spitzenmoment [N m]
    drive = 0.36 * P
    jit = rng.normal(0, 0.04, strokes + 1)
    om = 119.0
    wc = np.zeros(m)
    for rep in range(3):  # mehrfach durchlaufen → periodischer Zustand (nahtlose Schleife)
        for i in range(m):
            ph = (i / cr) % P
            s_ = int((i / cr) // P)
            M = Mpk * (1 + jit[s_]) * np.sin(np.pi * ph / drive) if ph < drive else 0.0
            om += (M - c_drag * om * om) / I / cr
            wc[i] = om
    w = np.interp(np.arange(n) / SR, np.arange(m) / cr, wc, period=length)
    dt = 1 / SR
    wn = w / np.mean(w)
    # Strömungsrauschen: zwei Bänder, deren Mitte mit der Drehzahl wandert
    base = rng.standard_normal(n)
    lo = noise(rng, n, curve([(40, -20), (90, -6), (180, 0), (400, -5), (900, -14), (2000, -24), (4000, -33), (8000, -44), (16000, -60)]))
    hi = noise(rng, n, curve([(100, -24), (300, -8), (600, 0), (1200, -7), (2400, -16), (4800, -26), (9600, -38), (19000, -54)]))
    mix = np.clip((wn - 0.8) / 0.5, 0, 1)
    air_ = (lo * (1 - 0.6 * mix) + hi * mix) * wn ** 2.5
    # Schaufelrad: Blattfolge-Frequenz (10 Schaufeln) als rauer, schwankender Brumm – tief und leise
    rev = w / TAU
    bpf = np.cumsum(TAU * rev * 10 / SR)
    whir = (np.sin(bpf) + 0.4 * np.sin(2 * bpf + 0.5)) * (1 + 0.5 * smooth_rand(rng, n, 30)) * wn ** 2.5
    whir = lp(whir, 700, 2)
    # Sitz: rollt beim Durchzug nach hinten, in der Erholung nach vorn
    t = np.arange(n) * dt
    ph = t % P
    seat_v = np.where(ph < drive, np.sin(np.pi * ph / drive), 0.6 * np.sin(np.pi * (ph - drive) / (P - drive)))
    roll = noise(rng, n, curve([(60, -14), (150, -2), (300, 0), (700, -7), (1500, -17), (3000, -27), (6000, -38)])) * seat_v ** 1.5
    y = air_ / np.std(air_) + 0.10 * whir / (np.std(whir) + 1e-9) + 0.22 * roll / (np.std(roll) + 1e-9)
    # weicher Anschlag (Füße/Sitz vorn) am Beginn jedes Zuges
    for s in range(strokes):
        add(y, (s * P - 0.02) * SR, step_hit(rng, 0.02, "gummi", 1.2), wrap=True)
    return y


def plate_drop(rng, kind="set"):
    """Gummi-Hantelscheiben/Kettlebell auf Gummiboden. Lange Kontaktzeit (5–25 ms) → nur Tiefen;
    der Hallen-Nachhall entsteht live in der App."""
    n = int(1.6 * SR)
    y = np.zeros(n)
    if kind == "drop":   # Langhantel aus Hüfthöhe abgelegt: zwei Scheiben fast gleichzeitig + Nachpraller
        hits = [(0.0, 1.0, 0.004), (rng.uniform(0.004, 0.012), 0.8, 0.0045), (rng.uniform(0.16, 0.22), 0.3, 0.006),
                (rng.uniform(0.30, 0.36), 0.1, 0.008)]
        body = (rng.uniform(180, 230), rng.uniform(330, 420))
    elif kind == "kb":   # Kettlebell abgesetzt (Gusseisen auf Gummimatte)
        hits = [(0.0, 0.8, 0.005), (rng.uniform(0.05, 0.08), 0.12, 0.01)]
        body = (rng.uniform(260, 320), rng.uniform(480, 600))
    elif kind == "db":   # Kurzhanteln (gummiert) abgelegt: zwei Köpfe
        hits = [(0.0, 0.7, 0.005), (rng.uniform(0.03, 0.07), 0.55, 0.005)]
        body = (rng.uniform(240, 300), rng.uniform(450, 560))
    else:                # kontrolliert abgesetzt
        hits = [(0.0, 0.75, 0.007), (rng.uniform(0.006, 0.014), 0.6, 0.008)]
        body = (rng.uniform(170, 220), rng.uniform(320, 400))
    for t0, a, tc in hits:
        nc = max(3, int(tc * rng.uniform(0.8, 1.25) * SR))
        ns_ = max(3, int(rng.uniform(0.0009, 0.0015) * SR))
        force = np.sin(np.linspace(0, np.pi, nc)) ** 2 * 0.6
        force[:ns_] += np.sin(np.linspace(0, np.pi, ns_)) ** 2 * 0.8
        h = np.zeros(int(0.5 * SR))
        for f, tau, g in [(rng.uniform(42, 55), 0.07, 0.35), (rng.uniform(75, 95), 0.05, 0.6), (body[0], 0.025, 1.0),
                          (body[1], 0.012, 0.7), (rng.uniform(700, 900), 0.004, 0.35)]:
            h += g * damped(f, tau, len(h), rng.uniform(0, TAU))
        hit = np.convolve(force, h)[:len(h)]
        hit /= np.max(np.abs(hit))
        slap = lp(rng.standard_normal(int(0.03 * SR)), 2400, 2) * np.exp(-np.arange(int(0.03 * SR)) / SR / 0.004)
        add(y, t0 * SR, hit * a)
        add(y, t0 * SR, slap / np.max(np.abs(slap)) * a * 0.3)
    rub = lp(rng.standard_normal(int(0.05 * SR)), 900, 2) * np.hanning(int(0.05 * SR)) * 0.06
    add(y, 0.002 * SR, rub)
    return y


def chair_roll(rng, dur=0.9):
    """Bürostuhl rollt auf Parkett heran: Rollgeräusch der Lenkrollen (viele Mikro-Stöße, Pegel ~ Geschwindigkeit)
    + Polster setzt sich (Luft entweicht)."""
    n = int((dur + 0.8) * SR)
    y = np.zeros(n)
    m = int(dur * SR)
    v = np.sin(np.linspace(0, np.pi, m)) ** 1.2
    imp = (rng.random(m) < 0.02 + 0.1 * v) * rng.standard_normal(m) * v
    h = np.zeros(int(0.03 * SR))
    for f, tau, a in [(rng.uniform(180, 240), 0.006, 1.0), (rng.uniform(420, 520), 0.003, 0.5), (rng.uniform(90, 120), 0.012, 0.8)]:
        h += a * damped(f, tau, len(h))
    roll = np.convolve(imp, h)[:m] + 0.4 * lp(rng.standard_normal(m), 400, 2) * v
    add(y, 0, roll / np.max(np.abs(roll)))
    whoosh = lp(rng.standard_normal(int(0.35 * SR)), 700, 2) * np.hanning(int(0.35 * SR)) ** 2 * 0.18
    add(y, (dur - 0.1) * SR, whoosh)
    add(y, (dur - 0.05) * SR, step_hit(rng, 0.03, "gummi", 0.45))
    return y


# ───────── Ausgabe ─────────
def loud(x):
    """Grobe K-gewichtete Lautheit (LUFS-ähnlich) für die Pegelabstimmung."""
    k = sosfilt(butter(2, 1500, "high", fs=SR, output="sos"), x) * dbg(4) + sosfilt(butter(2, 1500, "low", fs=SR, output="sos"), x)
    k = hp(k, 60, 2)
    return 10 * np.log10(np.mean(k ** 2) + 1e-20) - 0.691


def loud_max(x, win=0.4):
    m = int(win * SR)
    k = hp(x, 60, 2)
    p = np.convolve(k ** 2, np.ones(m) / m, "valid")
    return 10 * np.log10(np.max(p) + 1e-20) - 0.691


def qa_ring(x, name):
    """Prüft auf „Geschirr“: schmalbandige Teiltöne > 1,5 kHz (≥ 15 dB über ihrer spektralen Umgebung),
    die nach 64 ms noch nicht um 12 dB abgeklungen sind."""
    from scipy.signal import stft as _stft
    f, t, Z = _stft(x, SR, nperseg=2048, noverlap=1536)
    P = 20 * np.log10(np.abs(Z) + 1e-12)
    G = np.max(P)
    lo = np.searchsorted(f, 1500)
    worst = 0.0
    for j in range(P.shape[1] - 6):
        col = P[:, j]
        if col[lo:].max() < G - 45:
            continue
        k = lo + int(np.argmax(col[lo:]))
        nb = np.concatenate([col[max(0, k - 12):k - 2], col[k + 3:k + 13]])
        prom = col[k] - np.median(nb)
        if prom > 15 and col[k] - P[k, j + 6] < 12:
            worst = max(worst, prom)
    print(f"  qa_ring {name}: {'OK' if worst == 0 else f'Ton-Spitze {worst:.0f} dB'}")
    return worst


def write(name, y, loop=False, target=None, peak=-1.0):
    y = np.asarray(y, float)
    if loop:
        k = int(PRE * SR)
        y = np.concatenate([y[-k:], y, y[:k]])
    if target is not None:
        y = y * dbg(target - (loud(y) if loop else loud_max(y)))
    pk = np.max(np.abs(y))
    if pk > dbg(peak):
        y = y * dbg(peak) / pk
    wav.write(f"{name}.wav", SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))
    print(f"{name}: {len(y) / SR:.1f}s  loud={loud(y):.1f}  max400={loud_max(y):.1f}  peak={20 * np.log10(np.max(np.abs(y))):.1f}")


def build(only=None):
    want = lambda k: only is None or k in only
    if want("hvac"):
        r = np.random.default_rng(101)
        write("buero-luft", hvac(r, 24 * SR), loop=True, target=-20)
        write("studio-luft", hvac(np.random.default_rng(102), 24 * SR, big=True), loop=True, target=-20)
    if want("stadt"):
        r = np.random.default_rng(201)
        L = 48.0; n = int(L * SR)
        y = np.zeros(n)
        # ferne Straßen (60–350 m): viele überlappende Vorbeifahrten, ergibt das „Rauschen der Stadt“
        for _ in range(70):
            d = r.uniform(60, 350)
            pb = passby(r, v=r.uniform(9, 15), dist=d, h_rx=7, dur=r.uniform(10, 16), engine=r.uniform(0.2, 0.9),
                        rpm=r.uniform(1700, 2600), diesel=r.random() < 0.2)
            add(y, r.uniform(0, L) * SR, pb, wrap=True)
        y = y / np.std(y)
        y += 0.35 * noise(r, n, curve([(20, -20), (50, -3), (100, 0), (250, -5), (600, -14), (1500, -26), (5000, -45)]))
        y += 0.12 * leaves(r, n)
        write("buero-stadt", through_window(y, True), loop=True, target=-20)
    if want("autos"):
        r = np.random.default_rng(301)
        specs = [dict(v=12.5, dist=13, engine=0.45, rpm=2000), dict(v=10.5, dist=16, engine=0.8, rpm=1800, diesel=True),
                 dict(v=13.5, dist=12, engine=0.05, rpm=0), dict(v=8.5, dist=15, engine=1.4, rpm=1500, diesel=True, tire=0.8, dur=12),
                 dict(v=11.5, dist=19, engine=0.6, rpm=2300)]
        for i, s in enumerate(specs):
            s = dict(s); s.setdefault("dur", 9.0)
            y = passby(r, h_rx=7, **s)
            qa_ring(y, f"auto{i + 1}")
            write(f"buero-auto{i + 1}", through_window(y), target=-18)
    if want("stimmen"):
        r = np.random.default_rng(401)
        L = 44.0
        y = conversation(r, L, [(112, False, 1.0), (205, True, 0.85)])
        corridor = diffuse_ir(r, [(125, 0.9), (500, 0.8), (2000, 0.6), (8000, 0.35)], 1.3, 0.01,
                              er=[(0.006, 0.4), (0.011, 0.3), (0.019, 0.2)])
        wet = conv_circ(y, corridor)
        y = through_door(0.55 * y + 0.45 * wet / np.std(wet) * np.std(y))
        write("buero-stimmen", y, loop=True, target=-20)
    if want("schritte"):
        r = np.random.default_rng(501)
        corridor = diffuse_ir(r, [(125, 0.9), (500, 0.75), (2000, 0.55), (8000, 0.3)], 1.2, 0.008,
                              er=[(0.005, 0.5), (0.012, 0.3)])
        for i, (shoe, k) in enumerate([("leder", 9), ("sneaker", 8), ("leder", 7)]):
            st = footsteps(r, k, cadence=r.uniform(1.75, 1.95), shoe=shoe)
            st = st + 0.35 * conv(st, corridor)[:len(st)] * np.std(st) / (np.std(conv(st, corridor)) + 1e-9)
            st = through_door(st, 0.3)
            qa_ring(st, f"schritte{i + 1}")
            write(f"buero-schritte{i + 1}", hp(st, 90, 2), target=-18)
    if want("tuer"):
        r = np.random.default_rng(601)
        corridor = diffuse_ir(r, [(125, 1.0), (500, 0.85), (2000, 0.6), (8000, 0.3)], 1.4, 0.01)
        d = door_close(r)
        d = d + 0.5 * conv(d, corridor)[:len(d)] * np.std(d) / np.std(conv(d, corridor))
        write("buero-tuer", hp(lp(d, 1600, 2) + 0.05 * hp(d, 1600, 2), 60, 2), target=-18)
    if want("laufband"):
        r = np.random.default_rng(701)
        L = 20.0
        y = treadmill(r, L, 2.8)
        qa_ring(y, "laufband")
        write("studio-laufband", y, loop=True, target=-20)
    if want("rudern"):
        r = np.random.default_rng(801)
        L = 24.0
        y = rower(r, L, 25)
        qa_ring(y, "rudern")
        write("studio-rudern", y, loop=True, target=-20)
    if want("scheiben"):
        r = np.random.default_rng(901)
        for i, k in enumerate(["set", "drop", "kb", "db", "set"]):
            y = plate_drop(r, k)
            qa_ring(y, f"scheibe{i + 1}")
            write(f"studio-scheibe{i + 1}", hp(y, 75, 2), target=-18)
    if want("go"):
        r = np.random.default_rng(1001)
        y = chair_roll(r, 0.85)
        qa_ring(y, "go-buero")
        write("go-buero", y, target=-18)
        y = plate_drop(r, "kb")
        write("go-studio", hp(y, 75, 2), target=-18)


if __name__ == "__main__":
    build(set(sys.argv[1:]) or None)
