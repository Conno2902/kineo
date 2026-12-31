# -*- coding: utf-8 -*-
"""Prueft je Studio-Paar, ob ein adaptiver Fugen-Offset den Kantenrand verbessert.

    python tools/photos/resplit-scan.py [von] [bis]
"""
import glob
import importlib.util
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

spec = importlib.util.spec_from_file_location(
    "splitpanel", os.path.join(ROOT, "tools", "photos", "split-panel.py"))
sp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sp)

SIZE = (720, 535)
RATIO = SIZE[0] / SIZE[1]

lo = int(sys.argv[1]) if len(sys.argv) > 1 else 132
hi = int(sys.argv[2]) if len(sys.argv) > 2 else 310


def cur_metrics(i):
    a = Image.open(os.path.join(ROOT, "src", "assets", "gym", f"g-{i}.webp")).convert("RGB")
    b = Image.open(os.path.join(ROOT, "src", "assets", "gym", f"g-{i}-b.webp")).convert("RGB")
    A = np.asarray(a, dtype=np.float32)
    B = np.asarray(b, dtype=np.float32)
    d = np.abs(A - B).mean(axis=2)
    e = np.concatenate([d[:, :60].ravel(), d[:, -60:].ravel(), d[:50, :].ravel()])
    return float(d.mean()), float(e.mean()), float(A.mean()), float(B.mean())


def sources(i):
    out = []
    for p in sorted(glob.glob(os.path.join(ROOT, "tools", "_gen", f"_tmp{i}_f*.png"))):
        out.append(p)
    for p in sorted(glob.glob(os.path.join(ROOT, "tools", "_gen", f"_pilot-{i}*-2panel.png"))):
        out.append(p)
    return out


print(f"{'id':>4} {'jetzt':>18} {'quelle':>10} {'dy':>4} {'neu':>18}")
rows = []
for i in range(lo, hi + 1):
    if not (os.path.exists(os.path.join(ROOT, "src", "assets", "gym", f"g-{i}-b.webp"))):
        continue
    m0, e0, la0, lb0 = cur_metrics(i)
    best = None
    for p in sources(i):
        a = np.asarray(Image.open(p).convert("RGB"))
        s = sp.seam_row(a)
        dy = sp.best_offset(a, s, RATIO, SIZE)
        top = sp.crop_ratio(a[:s], RATIO)
        bot = sp.crop_ratio(a[s + dy:], RATIO)
        m, e, la, lb = sp.edge(top, bot, SIZE)
        bright_ok = 24.0 <= min(la, lb) and max(la, lb) <= 50.7
        near = abs((la + lb) / 2 - (la0 + lb0) / 2) <= 3.0
        if not (bright_ok and near):
            continue
        key = (e, p)
        if best is None or key < (best[0], best[1]):
            best = (e, p, dy, m, la, lb)
    if best is None:
        print(f"{i:>4} {e0:>6.2f} {la0:>5.1f}/{lb0:<5.1f} {'-':>10}")
        continue
    e, p, dy, m, la, lb = best
    name = os.path.basename(p).replace(".png", "")
    rows.append((i, e0, la0, lb0, e, la, lb, dy, name))
    flag = "  <<" if e < e0 - 0.8 else ""
    print(f"{i:>4} {e0:>6.2f} {la0:>5.1f}/{lb0:<5.1f} {name:>10} {dy:>+4d} {e:>6.2f} {la:>5.1f}/{lb:>5.1f}{flag}")

print()
cand = [r for r in rows if r[4] < r[1] - 0.8]
print(f"Verbesserung > 0.8 EDGE bei {len(cand)} Paaren:")
for r in sorted(cand, key=lambda r: r[4] - r[1]):
    print(f"  g-{r[0]:<3} {r[1]:.2f} -> {r[4]:.2f}  (dy {r[7]:+d}, {r[8]})  {r[2]:.1f}/{r[3]:.1f} -> {r[5]:.1f}/{r[6]:.1f}")
