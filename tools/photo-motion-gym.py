"""Misst je Studio-Bildpaar (g-NNN / g-NNN-b), ob sichtbare Bewegung im Bild ist.

Gleiche Regel wie tools/photo-motion.py (Büro): 8x6-Raster, stärkste Zelle muss
CELL_VISIBLE (14.0) erreichen. Schreibt qa/photo-motion-gym.json.

Aufruf: python tools/photo-motion-gym.py
"""
import json
import pathlib
import re

import numpy as np
from PIL import Image, ImageChops

SRC = pathlib.Path("src/assets/gym")
OUT = pathlib.Path("qa/photo-motion-gym.json")
GX, GY = 8, 6
CELL_VISIBLE = 14.0

ids = sorted({(m.group(1)) for p in SRC.glob("g-*.webp")
              if (m := re.fullmatch(r"g-(\d{2,3})(?:-b)?\.webp", p.name))})

out = {}
for raw in ids:
    a, b = SRC / f"g-{raw}.webp", SRC / f"g-{raw}-b.webp"
    if not (a.exists() and b.exists()):
        continue
    dif = np.asarray(
        ImageChops.difference(Image.open(a).convert("RGB"), Image.open(b).convert("RGB")).convert("L"),
        dtype=np.float64)
    h, w = dif.shape
    cells = [float(dif[y * h // GY:(y + 1) * h // GY, x * w // GX:(x + 1) * w // GX].mean())
             for y in range(GY) for x in range(GX)]
    out[f"G-{int(raw):02d}"] = {
        "mean": round(float(dif.mean()), 2),
        "cell": round(max(cells), 2),
        "moving": max(cells) >= CELL_VISIBLE,
    }

OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
silent = [k for k, v in out.items() if not v["moving"]]
print(f"Studio: {len(out)} Paare gemessen, ohne sichtbare Bewegung: {len(silent)}"
      + (f" ({', '.join(silent)})" if silent else ""))
