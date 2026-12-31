from PIL import Image, ImageChops
import statistics, pathlib, re, sys
import numpy as np

# Büro oder Studio messen: _pairdiff.py [kind] [von] [bis]     kind = ox (Standard) | g
args = [a for a in sys.argv[1:] if not a.startswith("-")]
kind = "ox"
if args and args[0].lower() in ("g", "ox"):
    kind = args.pop(0).lower()

prefix = "ox" if kind == "ox" else "g"
folder = "src/assets/office" if kind == "ox" else "src/assets/gym"
d = pathlib.Path(folder)
pat = re.compile(rf"{prefix}-(\d{{2,3}})(?:-b)?\.webp")

ids = sorted({int(m.group(1)) for p in d.glob(f"{prefix}-*.webp")
              if (m := pat.fullmatch(p.name))})

start = int(args[0]) if len(args) > 0 else 1
end = int(args[1]) if len(args) > 1 else 999

rows = []
missing = []
for i in ids:
    if i < start or i > end:
        continue
    names = sorted(p.name for p in d.glob(f"{prefix}-*.webp")
                   if pat.fullmatch(p.name) and int(pat.fullmatch(p.name).group(1)) == i)
    a = d / f"{prefix}-{i:02d}.webp"
    b = d / f"{prefix}-{i:02d}-b.webp"
    if not (a.exists() and b.exists()):
        a = d / f"{prefix}-{i:03d}.webp"
        b = d / f"{prefix}-{i:03d}-b.webp"
    if not (a.exists() and b.exists()):
        missing.append(names or [f"{prefix}-{i}"])
        continue
    A = np.asarray(Image.open(a).convert("RGB"), dtype=np.float64)
    B = np.asarray(Image.open(b).convert("RGB"), dtype=np.float64)
    diff = np.abs(A - B).mean(axis=2)
    if kind == "ox":
        edge = diff.ravel()
    else:
        edge = np.concatenate([diff[:, :60].ravel(), diff[:, -60:].ravel(), diff[:50, :].ravel()])
    rows.append((i, diff.mean(), diff.max(), (diff > 12).mean() * 100, edge.mean()))

print(f"{kind}  id   mean  max  %px>12  edge")
for r in rows:
    print(f"{r[0]:03d} {r[1]:6.2f} {int(r[2]):4d} {r[3]:5.1f} {r[4]:6.2f}")

if rows:
    vals = [r[1] for r in rows]
    ev = [r[4] for r in rows]
    print(f"\npairs={len(rows)}  median={statistics.median(vals):.2f}  "
          f"min={min(vals):.2f} ({prefix}-{min(rows, key=lambda r: r[1])[0]})  "
          f"max={max(vals):.2f} ({prefix}-{max(rows, key=lambda r: r[1])[0]})")
    print(f"edge  median={statistics.median(ev):.2f}  p90={np.percentile(ev, 90):.2f}  "
          f"max={max(ev):.2f} ({prefix}-{max(rows, key=lambda r: r[4])[0]})")
    low = [(r[0], r[1]) for r in rows if r[1] < 8]
    print("below 8.0:", ", ".join(f"{prefix}-{i} ({v:.2f})" for i, v in low) or "none")
if missing:
    print("unpaired:", ", ".join(str(m) for m in missing))
