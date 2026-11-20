"""Kineo-Klangwelt v5 – „Musik statt Kulisse“ (20.11.2026).

Erzeugt die Einzelklänge (One-Shots) für die Begrüßungsmusik und den Bereichswechsel.
Alle drei Instrumente sind Instrumente, die sich physikalisch exakt beschreiben lassen
(Summe gedämpfter Eigenschwingungen = Modalsynthese) – deshalb klingen sie echt, anders
als nachgebaute Raumgeräusche (Rauschen) oder Geschirr-artige Metallklicks:

  • Handpan (Mitte)   – gestimmte Teiltöne f · 2f · 3f, jeweils als Doppel-Mode (langsames Schweben),
                        Hohlraum-Resonanz („Gu“, ~ 96 Hz), Mitschwingen der Nachbartöne, weicher Fingeranschlag.
  • Kalimba (Büro)    – Metallzunge (Biegeschwinger: 1 · 6,27 f), Holzkasten-Resonanzen, Daumen-Anschlag,
                        minimales Anfangs-Verstimmen wie bei der echten Zunge.
  • Rahmentrommel     – Membran-Eigenschwingungen (Bessel-Verhältnisse), Spannungs-Tonhöhenfall,
    (Studio)            „dum“ (Mitte, tief, Herzschlag) und „tek“ (Rand, kurz).

Dazu eine Raum-Impulsantwort (Stereo, frequenzabhängige Nachhallzeit, frühe Reflexionen) für den
Live-Hall im Browser. Alles D-Dur-pentatonisch (D E F♯ A H) – passt zum Kineo-Motiv A–D–E.

Aufruf:  python3 tools/sound/klangwelt.py [--preview events.json out.wav]
Ausgabe: src/assets/sound/kw/*.m4a  (+ /tmp/kw/*.wav und spec.png zur Prüfung)
"""
import json, os, subprocess, sys
import numpy as np
import scipy.io.wavfile as wav
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
RNG = np.random.default_rng(20111)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "src", "assets", "sound", "kw")
TMP = "/tmp/kw"

NOTE = {"d3": 146.832, "a3": 220.0, "b3": 246.942, "d4": 293.665, "e4": 329.628, "fs4": 369.994,
        "a4": 440.0, "b4": 493.883, "d5": 587.330, "e5": 659.255, "fs5": 739.989, "a5": 880.0,
        "b5": 987.767, "d6": 1174.659}
HANDPAN = ["d3", "a3", "b3", "d4", "e4", "fs4", "a4", "b4", "d5"]
KALIMBA = ["a4", "d5", "e5", "fs5", "a5", "b5", "d6"]


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def mode(t, f, amp, tau, phase=0.0, attack=0.0015, glide=None):
    """Gedämpfte Eigenschwingung; glide=(Anteil, Zeitkonstante) für einen kurzen Tonhöhenfall."""
    if glide is None:
        ph = 2 * np.pi * f * t
    else:
        k, tg = glide
        ph = 2 * np.pi * f * (t + k * tg * (1 - np.exp(-t / tg)))
    env = np.exp(-t / tau) * (1 - np.exp(-t / attack))
    return amp * env * np.sin(ph + phase)


def lowpass(x, fc, order=2):
    return sosfilt(butter(order, fc, "low", fs=SR, output="sos"), x)


def bandpass(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def strike(fk, fc):
    """Anregungsspektrum eines weichen Anschlags (Finger/Daumen/Schlägel): Höhen fallen ab fc ab."""
    return 1.0 / (1.0 + (fk / fc) ** 2)


def fade_tail(x, secs=0.35):
    n = int(secs * SR)
    x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x


def handpan(name):
    f = NOTE[name]
    tau = 2.9 * (220.0 / f) ** 0.42           # tiefe Töne klingen länger (D3 ≈ 3,4 s, D5 ≈ 1,9 s)
    dur = min(4.6, 1.25 * tau + 0.6)
    t = t_axis(dur)
    x = np.zeros_like(t)
    fc = 1500.0                                # weicher Finger, nicht Schlägel
    # gestimmte Teiltöne: Grundton, Oktave, Duodezime – je als Doppel-Mode (Schweben 0,2–0,7 Hz)
    for ratio, amp, tr in ((1.0, 1.0, 1.0), (2.0, 0.42, 0.55), (3.0, 0.17, 0.33)):
        fk = f * ratio
        d = RNG.uniform(0.2, 0.7)
        a = amp * strike(fk, fc)
        x += mode(t, fk - d / 2, a * 0.62, tau * tr, RNG.uniform(0, 6.28))
        x += mode(t, fk + d / 2, a * 0.38, tau * tr * 0.9, RNG.uniform(0, 6.28))
    # leicht unharmonische Schalen-Moden (geben das „Metall“, sehr leise und kurz)
    for ratio, amp, tr in ((1.51, 0.025, 0.25), (2.48, 0.02, 0.18), (4.07, 0.012, 0.1)):
        fk = f * ratio
        if fk < 5000:
            x += mode(t, fk, amp * strike(fk, fc), tau * tr, RNG.uniform(0, 6.28))
    # Hohlraum-Resonanz („Gu“) – das hölzern-weiche Fundament jedes Anschlags
    x += mode(t, 96.0, 0.05, 0.22, 0.0, attack=0.004)
    # Mitschwingen der anderen Töne der Handpan (sanft einschwingend)
    for other in HANDPAN:
        g = NOTE[other]
        if other == name:
            continue
        rel = f / g if f > g else g / f
        near = min(abs(rel - r) for r in (2.0, 1.5, 3.0, 4.0))
        amp = 0.02 if near < 0.01 else 0.006
        x += mode(t, g, amp, 1.6, RNG.uniform(0, 6.28), attack=0.12)
    # Fingeranschlag: ganz kurzer, dumpfer Hautkontakt
    n = int(0.012 * SR)
    tap = bandpass(RNG.standard_normal(n), 250, 1400) * np.exp(-np.arange(n) / (0.0025 * SR))
    x[:n] += 0.035 * tap / (np.abs(tap).max() + 1e-9)
    return fade_tail(lowpass(x, 6000), 0.4)


def kalimba(name):
    f = NOTE[name]
    tau = 1.35 * (587.33 / f) ** 0.45
    dur = min(2.6, 1.3 * tau + 0.45)
    t = t_axis(dur)
    x = np.zeros_like(t)
    fc = 2600.0
    gl = (0.0025, 0.03)                        # Zunge startet minimal zu hoch (wie echt)
    d = RNG.uniform(0.15, 0.4)
    x += mode(t, f - d / 2, 0.65, tau, RNG.uniform(0, 6.28), attack=0.0008, glide=gl)
    x += mode(t, f + d / 2, 0.35, tau * 0.85, RNG.uniform(0, 6.28), attack=0.0008, glide=gl)
    x += mode(t, 2 * f, 0.05 * strike(2 * f, fc), tau * 0.35, RNG.uniform(0, 6.28))   # Kopplung über den Steg
    fk = 6.27 * f                              # 2. Biegemode der Zunge – kurz, leise, gibt das „Pling“
    if fk < 7000:
        x += mode(t, fk, 0.06 * strike(fk, fc * 1.6), 0.045, RNG.uniform(0, 6.28), attack=0.0005)
    # Holzkasten (Resonanzkörper): kurze, warme Resonanzen
    for fb, a, tb in ((236.0, 0.08, 0.06), (472.0, 0.045, 0.04), (905.0, 0.02, 0.025)):
        x += mode(t, fb, a, tb, RNG.uniform(0, 6.28), attack=0.001)
    n = int(0.006 * SR)
    tap = bandpass(RNG.standard_normal(n), 400, 3000) * np.exp(-np.arange(n) / (0.0012 * SR))
    x[:n] += 0.03 * tap / (np.abs(tap).max() + 1e-9)
    return fade_tail(lowpass(x, 7000), 0.3)


MEMB = [1.0, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501]


def drum(kind):
    f0 = 84.0                                 # große Rahmentrommel; Moden 84–300 Hz tragen auch auf Handy-Lautsprechern
    dur = 1.3 if kind == "dum" else 0.6
    t = t_axis(dur)
    x = np.zeros_like(t)
    if kind == "dum":   # Mitte: Grundmode dominiert – tief, rund, wie ein Herzschlag
        amps = [1.0, 0.45, 0.3, 0.52, 0.18, 0.12, 0.07, 0.1]
        taus = [0.42, 0.26, 0.2, 0.22, 0.15, 0.13, 0.1, 0.1]
        glide, fc, skin = (0.09, 0.03), 260.0, 0.018
    else:               # Rand: höhere Moden, kurz – „tek“
        amps = [0.15, 0.5, 0.6, 0.25, 0.55, 0.45, 0.4, 0.3]
        taus = [0.16, 0.12, 0.1, 0.1, 0.08, 0.07, 0.06, 0.06]
        glide, fc, skin = (0.05, 0.02), 700.0, 0.05
    for r, a, ta in zip(MEMB, amps, taus):
        fk = f0 * r
        x += mode(t, fk, a * strike(fk, fc * 3), ta, RNG.uniform(0, 6.28), attack=0.002, glide=glide)
    # Fell-Anteil (Hand auf Haut) – kurz und dunkel
    n = int(0.03 * SR)
    sk = bandpass(RNG.standard_normal(n), 500, 2800) * np.exp(-np.arange(n) / (0.006 * SR))
    x[:n] += skin * sk / (np.abs(sk).max() + 1e-9) * (np.abs(x[:n]).max() + 1e-9) * 3
    return fade_tail(lowpass(x, 4500), 0.2)


def hall_ir():
    """Stereo-Impulsantwort: warmer, mittelgroßer Raum (RT ≈ 1,5 s tief … 0,6 s hoch), sanfte frühe Reflexionen."""
    dur = 2.4
    t = t_axis(dur)
    bands = [(None, 250, 1.7), (250, 1000, 1.4), (1000, 4000, 1.0), (4000, None, 0.55)]
    out = np.zeros((len(t), 2))
    for ch in range(2):
        late = np.zeros_like(t)
        for lo, hi, rt in bands:
            n = RNG.standard_normal(len(t))
            if lo is None:
                n = sosfilt(butter(4, hi, "low", fs=SR, output="sos"), n)
            elif hi is None:
                n = sosfilt(butter(4, lo, "high", fs=SR, output="sos"), n)
            else:
                n = sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), n)
            late += n * np.exp(-6.91 * t / rt)
        late *= np.clip((t - 0.018) / 0.05, 0, 1)        # Nachhall setzt nach ~20 ms ein
        er = np.zeros_like(t)
        for k in range(9):
            d = RNG.uniform(0.006, 0.045)
            er[int(d * SR)] += RNG.choice([-1, 1]) * 0.55 * np.exp(-d / 0.03)
        er = lowpass(er, 5000)
        out[:, ch] = er * 0.8 + late * 0.11
    out = lowpass(out.T, 9000).T
    out /= np.abs(out).max()
    return fade_tail(out[:, 0].copy(), 0.3), fade_tail(out[:, 1].copy(), 0.3)


def write_wav(path, x):
    x = np.asarray(x, dtype=np.float64)
    peak = np.abs(x).max()
    y = x / peak * 0.89 if peak > 0 else x
    wav.write(path, SR, (y * 32767).astype(np.int16))


def encode(src, dst, stereo=False, kbps=80):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src, "-ac", "2" if stereo else "1",
                    "-c:a", "aac", "-b:a", f"{kbps}k", "-movflags", "+faststart", dst], check=True)


def flatness(x):
    """Spektrale Flachheit (0 = rein tonal, 1 = weißes Rauschen) – Kontrolle gegen „Rauschen“."""
    from scipy.signal import welch
    _, p = welch(x, SR, nperseg=4096)
    p = p[5:] + 1e-20
    return float(np.exp(np.mean(np.log(p))) / np.mean(p))


def build():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    report = []
    items = [(f"hp-{n}", handpan(n)) for n in HANDPAN] + [(f"ka-{n}", kalimba(n)) for n in KALIMBA] + \
            [("dr-dum", drum("dum")), ("dr-tek", drum("tek"))]
    for key, x in items:
        w = f"{TMP}/{key}.wav"
        write_wav(w, x)
        encode(w, f"{OUT}/{key}.m4a", kbps=72)
        report.append((key, len(x) / SR, flatness(x), os.path.getsize(f"{OUT}/{key}.m4a")))
    l, r = hall_ir()
    w = f"{TMP}/ir-raum.wav"
    write_wav(w, np.stack([l, r], 1))
    encode(w, f"{OUT}/ir-raum.m4a", stereo=True, kbps=112)
    report.append(("ir-raum", len(l) / SR, flatness(l), os.path.getsize(f"{OUT}/ir-raum.m4a")))
    tot = 0
    for k, d, fl, sz in report:
        tot += sz
        print(f"{k:10s} {d:4.2f}s  flatness={fl:.4f}  {sz/1024:5.1f} KB")
    print(f"gesamt {tot/1024:.0f} KB")


# ───────── Vorschau: Ereignisliste (aus der App-Logik, qa/klangwelt-events.ts) offline mischen ─────────
def preview(events_path, out_wav):
    ev = json.load(open(events_path))
    smp = {}
    for n in HANDPAN:
        smp[f"hp-{n}"] = wav.read(f"{TMP}/hp-{n}.wav")[1].astype(float) / 32767
    for n in KALIMBA:
        smp[f"ka-{n}"] = wav.read(f"{TMP}/ka-{n}.wav")[1].astype(float) / 32767
    for k in ("dum", "tek"):
        smp[f"dr-{k}"] = wav.read(f"{TMP}/dr-{k}.wav")[1].astype(float) / 32767
    ir = wav.read(f"{TMP}/ir-raum.wav")[1].astype(float) / 32767
    ir /= np.sqrt((ir ** 2).sum(0)).max()
    end = max(e["t"] for e in ev["events"]) + 5
    dry = np.zeros((int(end * SR), 2))
    for e in ev["events"]:
        x = smp[e["s"]] * e["g"]
        if e.get("lp"):
            x = lowpass(x, e["lp"], 1)
        az = np.radians(e["az"])
        p = np.sin(az)                         # einfaches Stereo-Panning + Laufzeit (ITD) für die Vorschau
        gl, gr = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)
        itd = int(abs(p) * 0.00055 * SR)
        i0 = int(e["t"] * SR)
        n = min(len(x), len(dry) - i0 - itd - 1)
        if n <= 0:
            continue
        li = i0 + (itd if p > 0 else 0)
        ri = i0 + (itd if p < 0 else 0)
        dry[li:li + n, 0] += x[:n] * gl / max(e["d"], 0.6)
        dry[ri:ri + n, 1] += x[:n] * gr / max(e["d"], 0.6)
    wet = np.stack([fftconvolve(dry.mean(1), ir[:, 0])[:len(dry)], fftconvolve(dry.mean(1), ir[:, 1])[:len(dry)]], 1)
    mix = dry + wet * ev.get("wet", 0.3)
    for f in ev.get("fades", []):              # Ausblenden (z. B. Ende der Begrüßung)
        a, b = int(f[0] * SR), int(f[1] * SR)
        mix[a:b] *= np.linspace(1, 0, b - a)[:, None]
        mix[b:] = 0
    mix /= np.abs(mix).max() / 0.89
    wav.write(out_wav, SR, (mix * 32767).astype(np.int16))
    print("Vorschau", out_wav, f"{len(mix)/SR:.1f}s")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--preview":
        preview(sys.argv[2], sys.argv[3])
    else:
        build()
