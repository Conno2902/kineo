# Kineo – Klangszene 3D: Vorschau und Pegel-Abstimmung (offline, binaural mit Kugelkopf-Modell)
# Spiegelt src/lib/soundscape.ts (Orte, Pegel, Raum, Ereignis-Takt) und rendert eine Kopfhörer-Vorschau:
#   0–18 s Begrüßung (Büro links, Studio rechts) · 18 s Büro gewählt (Stuhl) · 40 s Studio gewählt (Kettlebell).
# Binaural: interaurale Laufzeit (Woodworth) + Kopfschatten (Brown & Duda 1998) + leichte Höhen-Dämpfung von hinten.
# Aufruf: python3 preview3d.py <stem-Ordner> [--calib]
import sys
import numpy as np
import scipy.io.wavfile as wav
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import scene3d as S  # noqa: E402

SR = S.SR
A_HEAD = 0.0875

SCENES = {  # = SCENES in soundscape.ts (Pegel in dB, Orte in m)
    "buero": dict(db=-9, room=dict(rt=[(125, 0.55), (500, 0.45), (2000, 0.4), (8000, 0.3)], len=1.0, pre=0.004, wet=0.55),
                  beds=[("buero-luft", 24, [(-0.8, 1.7, -1.2), (1.3, 1.6, 0.9)], -3, 0.35),
                        ("buero-stadt", 48, [(-2.4, 0.4, -1.7), (-2.5, 0.5, 0.7)], -2, 0.45),
                        ("buero-stimmen", 44, [(2.3, 0, 2.7)], -13, 0.55)],
                  events=[([f"buero-auto{i}" for i in range(1, 6)], (7, 19), (1.5, 5), (-6, -2), 0.45, "auto"),
                          ([f"buero-schritte{i}" for i in range(1, 4)], (22, 45), (8, 16), (-12, -9), 0.5, "schritte"),
                          (["buero-tuer"], (40, 80), (18, 30), (-13, -9), 0.6, "tuer")],
                  go=("go-buero", (0.75, -0.45, -0.55), 4, 0.25)),
    "studio": dict(db=-5, room=dict(rt=[(125, 1.5), (500, 1.15), (2000, 0.95), (8000, 0.55)], len=2.2, pre=0.012, wet=0.75),
                   beds=[("studio-luft", 24, [(-3, 3.4, -4), (3.2, 3.6, 1.2)], -6, 0.5),
                         ("studio-laufband", 20, [(-4.6, 0.1, -6.4)], -8, 0.6),
                         ("studio-rudern", 24, [(3.9, 0, -2.6)], -11, 0.5)],
                   events=[([f"studio-scheibe{i}" for i in range(1, 6)], (6, 16), (2, 6), (-6, -1), 0.65, "fix")],
                   go=("go-studio", (0.7, -1.2, -1.3), 2, 0.45)),
}
POSE = {"idle": lambda s: (-1.1 if s == "buero" else 1.1, 0.36, 1.5, 0.5), "focus": lambda s: (0.0, 1.0, 1.0, 1.0),
        "back": lambda s: (-2.0 if s == "buero" else 2.0, 0.3, 2.6, 0.08)}


def place(p, q):
    x, y, z = p
    c, sq, d, _ = q
    h = np.hypot(x, z); r = max(1e-3, np.hypot(h, y))
    az = np.arctan2(x, -z) * sq + c; el = np.arctan2(y, h)
    R = r * d
    return np.array([R * np.cos(el) * np.sin(az), R * np.sin(el), -R * np.cos(el) * np.cos(az)])


def binaural(x, pos_fn, ref, N=1024):
    """Block-weise (50 % Überlappung) räumlich machen: pos_fn(t) → (x,y,z)."""
    n = len(x); hop = N // 2; M = 4096
    out = np.zeros((2, n + M))
    w = np.hanning(N + 1)[:N]
    f = np.fft.rfftfreq(M, 1 / SR); om = 2 * np.pi * f; w0 = S.C / A_HEAD
    for s in range(-hop, n, hop):
        seg = np.zeros(N); a, b = max(0, s), min(n, s + N)
        if b <= a:
            continue
        seg[a - s:b - s] = x[a:b]
        p = pos_fn((s + N / 2) / SR)
        dist = max(0.3, np.linalg.norm(p))
        g = min(1.0, ref / dist) if dist > ref else 1.0
        az = np.arctan2(p[0], -p[2]); el = np.arcsin(np.clip(p[1] / dist, -1, 1))
        lat = np.arcsin(np.clip(np.sin(az) * np.cos(el), -1, 1))  # Lateralwinkel (+ rechts)
        X = np.fft.rfft(seg * w, M)
        rear = 1.0 if np.cos(az) >= 0 else 1 - 0.5 * (-np.cos(az))
        for ch, side in ((0, -1), (1, 1)):
            th = np.pi / 2 - side * lat  # Winkel zwischen Quelle und Ohrachse
            th_deg = np.degrees(th)
            alpha = (1 + 0.1 / 2) + (1 - 0.1 / 2) * np.cos(np.radians(th_deg / 150 * 180))
            H = (1 + 1j * alpha * om / (2 * w0)) / (1 + 1j * om / (2 * w0))
            tau = A_HEAD / S.C * ((-side * lat) + np.sin(-side * lat)) if side * lat < 0 else -A_HEAD / S.C * (side * lat + np.sin(side * lat)) * 0
            tau = max(0.0, A_HEAD / S.C * (abs(lat) + np.sin(abs(lat)))) if side * lat < 0 else 0.0
            Hr = H * np.exp(-1j * om * tau) * (1 - (1 - rear) * (f > 3000))
            y = np.fft.irfft(X * Hr, M) * g
            i0 = s
            lo = max(0, -i0)
            seg_len = min(M, n + M - i0)
            out[ch, i0 + lo:i0 + seg_len] += y[lo:seg_len]
    return out[:, :n]


def stereo_ir(rng, room):
    return np.vstack([S.diffuse_ir(rng, room["rt"], room["len"], room["pre"]) for _ in range(2)])


def load(d, name):
    sr, x = wav.read(f"{d}/{name}.wav")
    return x.astype(float) / 32768


def render(d, timeline, L=60.0, seed=5, only=None):
    """timeline: Liste (t, {side: pose}) – Posenwechsel mit 1 s Übergang."""
    rng = np.random.default_rng(seed)
    n = int(L * SR)
    out = np.zeros((2, n))
    for side, sc in SCENES.items():
        if only and side != only:
            continue
        dry = np.zeros((2, n)); send = np.zeros(n)

        def pose_at(t, side=side):
            q = None
            for t0, poses in timeline:
                if t >= t0:
                    prev = q; q = POSE[poses[side]](side)
                    if prev is not None and t - t0 < 1.0:
                        k = (t - t0) / 1.0
                        q = tuple(prev[i] + (q[i] - prev[i]) * k for i in range(4))
            return q

        tg = np.arange(n) / SR
        gain_curve = np.array([pose_at(t)[3] for t in tg[::480]])
        gain_curve = np.interp(tg, tg[::480], gain_curve)
        for name, Lb, ats, gdb, snd in sc["beds"]:
            x = load(d, name)
            core = x[int(S.PRE * SR):int((S.PRE + Lb) * SR)]
            for k, at in enumerate(ats):
                off = int(((0.21 + 0.47 * k + (0.33 if side == "studio" else 0)) % 1) * Lb * SR)
                y = np.resize(np.roll(core, -off), n) * S.dbg(gdb + sc["db"]) / np.sqrt(len(ats))
                ref = max(0.6, np.linalg.norm(at))
                dry += binaural(y, lambda t, at=at: place(at, pose_at(t)), ref)
                send += y * snd * min(1, ref / max(0.3, np.linalg.norm(place(at, pose_at(0)))))
        for names, every, first, dbr, snd, kind in sc["events"]:
            t = rng.uniform(*first)
            while t < L - 1:
                x = load(d, names[rng.integers(len(names))])
                rate = rng.uniform(0.97, 1.03)
                x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
                g = S.dbg(rng.uniform(*dbr) + sc["db"])
                q0 = pose_at(t)
                if kind == "auto":
                    a, b = ((-2.6, 0.5, -3.6), (-2.6, 0.5, 3.2)) if rng.random() < 0.5 else ((-2.6, 0.5, 3.2), (-2.6, 0.5, -3.6))
                elif kind == "schritte":
                    a, b = ((4.6, -0.2, 3.3), (-2.2, -0.2, 3.7)) if rng.random() < 0.5 else ((-2.2, -0.2, 3.7), (4.6, -0.2, 3.3))
                elif kind == "tuer":
                    a = b = (rng.uniform(2.5, 5), 0, rng.uniform(4, 6))
                else:
                    a = b = (rng.uniform(-6.5, 6.5), -0.3, rng.uniform(-9.5, -2.5))
                dur = len(x) / SR
                pa, pb = place(a, q0), place(b, q0)
                ref = max(0.6, np.linalg.norm(a))
                y = binaural(x * g, lambda tt, pa=pa, pb=pb, dur=dur: pa + (pb - pa) * min(1, tt / dur), ref)
                i = int(t * SR); m = min(n - i, y.shape[1])
                dry[:, i:i + m] += y[:, :m] * gain_curve[i:i + m] / max(0.05, q0[3]) * q0[3]
                send[i:i + m] += x[:m] * g * snd
                t += rng.uniform(*every)
        dry *= gain_curve
        send *= gain_curve
        ir = stereo_ir(rng, sc["room"])
        wet = np.vstack([S.conv(send, ir[c])[:n] for c in range(2)]) * sc["room"]["wet"]
        out += dry + wet
    return out


def go(d, out, t, side):
    name, at, gdb, snd = SCENES[side]["go"]
    x = load(d, name) * S.dbg(gdb + SCENES[side]["db"])
    y = binaural(x, lambda tt: np.array(at), max(0.6, np.linalg.norm(at)))
    rng = np.random.default_rng(3)
    ir = stereo_ir(rng, SCENES[side]["room"])
    i = int(t * SR); m = min(out.shape[1] - i, y.shape[1])
    out[:, i:i + m] += y[:, :m]
    for c in range(2):
        w = S.conv(x * snd, ir[c]) * SCENES[side]["room"]["wet"]
        mm = min(out.shape[1] - i, len(w)); out[c, i:i + mm] += w[:mm]


def lufs(y):
    from scipy.signal import butter, sosfilt
    k = y.copy()
    for c in range(k.shape[0]):
        k[c] = sosfilt(butter(2, 1500, "high", fs=SR, output="sos"), k[c]) * S.dbg(4) + sosfilt(butter(2, 1500, "low", fs=SR, output="sos"), k[c])
        k[c] = sosfilt(butter(2, 60, "high", fs=SR, output="sos"), k[c])
    return 10 * np.log10(np.sum(np.mean(k ** 2, axis=1)) + 1e-20) - 0.691


if __name__ == "__main__":
    d = sys.argv[1]
    VOL = 0.75  # Lautstärke „Mittel“
    if "--calib" in sys.argv:
        for side in ("buero", "studio"):
            y = render(d, [(0, {"buero": "focus", "studio": "focus"})], L=40, only=side) * VOL
            print(f"{side} fokussiert: {lufs(y):.1f} LUFS")
        y = render(d, [(0, {"buero": "idle", "studio": "idle"})], L=40) * VOL
        print(f"Begrüßung (beide seitlich): {lufs(y):.1f} LUFS")
        sys.exit()
    tl = [(0, {"buero": "idle", "studio": "idle"}), (18, {"buero": "focus", "studio": "back"}), (40, {"buero": "back", "studio": "focus"})]
    y = render(d, tl, L=60) * VOL
    go(d, y, 18.05, "buero"); go(d, y, 40.05, "studio")
    print(f"Vorschau: {lufs(y):.1f} LUFS, Spitze {20 * np.log10(np.max(np.abs(y))):.1f} dBFS")
    wav.write("vorschau-3d.wav", SR, (np.clip(y.T, -1, 1) * 32767).astype(np.int16))
