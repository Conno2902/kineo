import sys
import numpy as np
from PIL import Image, ImageChops

a, b = sys.argv[1], sys.argv[2]
ia = Image.open(a).convert("RGB")
ib = Image.open(b).convert("RGB")
d = np.asarray(ImageChops.difference(ia, ib).convert("L"), dtype=np.float64)
h, w = d.shape
cells = [d[i * h // 6:(i + 1) * h // 6, j * w // 8:(j + 1) * w // 8].mean()
         for i in range(6) for j in range(8)]
cm = max(cells)
print("%s mean %.2f cellmax %.2f moving %s" % (a, d.mean(), cm, cm >= 14.0))
