# -*- coding: utf-8 -*-
"""Zwei-Panel-Bild in ein Uebungspaar zerlegen.

    python tools/photos/split-panel.py <bild.png> <id> [--check]

Erwartet ein Bild mit zwei uebereinanderliegenden 4:3-Panels (oben Start, unten Ende),
wie es der 2-Panel-Prompt erzeugt. Schreibt tools/_gen/<id>.png und tools/_gen/<id>-b.png
in Zielgroesse (Studio 720x535, Bueros 800x600). Mit --check wird nur gemessen.
"""
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SIZE = {"g": (720, 535), "ox": (800, 600)}


def seam_row(a):
    d = np.abs(a[1:].astype(np.float32) - a[:-1].astype(np.float32)).mean(axis=(1, 2))
    n = a.shape[0]
    lo, hi = int(n * 0.38), int(n * 0.62)
    return lo + int(np.argmax(d[lo - 1:hi]))


def crop_ratio(panel, ratio):
    ph, pw = panel.shape[0], panel.shape[1]
    if pw / ph > ratio:
        nh, nw = ph, int(round(ph * ratio))
    else:
        nw, nh = pw, int(round(pw / ratio))
    x0 = (pw - nw) // 2
    y0 = (ph - nh) // 2
    return panel[y0:y0 + nh, x0:x0 + nw]


def edge(panel_a, panel_b, size):
    A = np.asarray(Image.fromarray(panel_a).resize(size, Image.LANCZOS), dtype=np.float32)
    B = np.asarray(Image.fromarray(panel_b).resize(size, Image.LANCZOS), dtype=np.float32)
    d = np.abs(A - B).mean(axis=2)
    w, h = size
    e = np.concatenate([d[:, :60].ravel(), d[:, -60:].ravel(), d[:50, :].ravel()])
    return float(d.mean()), float(e.mean()), float(A.mean()), float(B.mean())


def best_offset(a, s, ratio, size, span=12, span_max=40):
    top = crop_ratio(a[:s], ratio)

    def scan(span):
        best_dy, best_edge = 0, None
        for dy in range(-span, span + 1):
            seam = s + dy
            if seam <= 0 or seam >= a.shape[0]:
                continue
            bot = crop_ratio(a[seam:], ratio)
            if bot.shape[0] < 400 or bot.shape[0] != top.shape[0]:
                continue
            _, e, _, _ = edge(top, bot, size)
            if best_edge is None or e < best_edge:
                best_dy, best_edge = dy, e
        return best_dy, best_edge

    best_dy, best_edge = scan(span)
    while abs(best_dy) == span and span < span_max:
        span = min(span * 2, span_max)
        best_dy, best_edge = scan(span)
    return best_dy


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    src, ex_id = sys.argv[1], sys.argv[2].lower()
    check = "--check" in sys.argv
    kind = "g" if ex_id.startswith("g-") else "ox"
    size = SIZE[kind]
    a = np.asarray(Image.open(os.path.join(ROOT, src) if not os.path.isabs(src) else src).convert("RGB"))
    s = seam_row(a)
    if "--seam" in sys.argv:
        s = int(sys.argv[sys.argv.index("--seam") + 1])
    ratio = size[0] / size[1]
    dy = best_offset(a, s, ratio, size)
    top = crop_ratio(a[:s], ratio)
    bot = crop_ratio(a[s + dy:], ratio)
    mean, ed, la, lb = edge(top, bot, size)
    print(f"{ex_id}: Fuge Zeile {s} von {a.shape[0]} | Ausgleich {dy:+d} | oben {top.shape} unten {bot.shape}")
    print(f"  mean {mean:.2f}  EDGE {ed:.2f}  Helligkeit {la:.1f} / {lb:.1f}"
          f"   (Ziel EDGE < 6.5, Studio-Median 4.2)")
    if check:
        return
    gen = os.path.join(ROOT, "tools", "_gen")
    for suf, panel in (("", top), ("-b", bot)):
        Image.fromarray(panel).resize(size, Image.LANCZOS).save(
            os.path.join(gen, f"{ex_id}{suf}.png"))
    print("  geschrieben:", f"tools/_gen/{ex_id}.png", f"tools/_gen/{ex_id}-b.png")


if __name__ == "__main__":
    main()
