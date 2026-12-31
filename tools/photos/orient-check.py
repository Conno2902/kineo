import sys
import numpy as np
from PIL import Image

src, f = sys.argv[1], int(sys.argv[2])
im = Image.open(src)
a = np.asarray(im).astype(np.float32)
t = Image.fromarray(a[:f].astype(np.uint8)).resize((720, 535))
b = Image.fromarray(a[f:].astype(np.uint8)).resize((720, 535))
t = np.asarray(t).astype(np.float32)
b = np.asarray(b).astype(np.float32)
d = np.abs(t - b).mean(axis=2)
print("mean %.2f max %.1f" % (d.mean(), d.max()))
cells = []
for r in range(6):
    row = []
    for c in range(6):
        row.append(round(float(d[r * 89:(r + 1) * 89, c * 120:(c + 1) * 120].mean()), 1))
    cells.append(row)
print("cells", cells)
print("cellmax %.1f" % max(max(r) for r in cells))
for name, bb in (("plain", b), ("flipx", b[:, ::-1]), ("flipy", b[::-1]), ("rot180", b[::-1, ::-1])):
    print(name, "%.2f" % np.abs(t - bb).mean())
