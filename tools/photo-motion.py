"""Misst je Bildpaar (ox-xxx / ox-xxx-b), ob überhaupt eine sichtbare Bewegung im Bild ist.

Globaler Mittelwert allein täuscht: eine Handgelenk- oder Armbeuge bewegt nur wenige
Prozent der Fläche. Deshalb zusätzlich ein 8x6-Raster und die stärkste Zelle.
Schreibt das Ergebnis nach qa/photo-motion.json (Grundlage für qa/visual-check.ts).

Aufruf: python tools/photo-motion.py
"""
import json
import pathlib
import re

import numpy as np
from PIL import Image, ImageChops

SRC = pathlib.Path("src/assets/office")
OUT = pathlib.Path("qa/photo-motion.json")
GX, GY = 8, 6

# Eine Zelle gilt als sichtbar bewegt, wenn ihre mittlere Helligkeitsdifferenz
# mindestens diesen Wert erreicht (0–255). Median über alle Paare: 74.
CELL_VISIBLE = 14.0

ids = sorted({int(m.group(1)) for p in SRC.glob("ox-*.webp")
              if (m := re.fullmatch(r"ox-(\d{3})(?:-b)?\.webp", p.name))})

out = {}
for i in ids:
    a, b = SRC / f"ox-{i:03d}.webp", SRC / f"ox-{i:03d}-b.webp"
    if not (a.exists() and b.exists()):
        continue
    dif = np.asarray(
        ImageChops.difference(Image.open(a).convert("RGB"), Image.open(b).convert("RGB")).convert("L"),
        dtype=np.float64)
    h, w = dif.shape
    cells = [float(dif[y * h // GY:(y + 1) * h // GY, x * w // GX:(x + 1) * w // GX].mean())
             for y in range(GY) for x in range(GX)]
    out[f"EX-{i:03d}"] = {
        "mean": round(float(dif.mean()), 2),
        "cell": round(max(cells), 2),
        "moving": max(cells) >= CELL_VISIBLE,
    }

OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
silent = [k for k, v in out.items() if not v["moving"]]
print(f"{len(out)} Paare gemessen -> {OUT} ({OUT.stat().st_size} Bytes)")
print(f"ohne sichtbare Bewegung ({len(silent)}): {', '.join(silent) or '-'}")
