import sys
from PIL import Image

src, f, out_left, out_right = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
im = Image.open(src)
top_h = f
bot_h = im.height - f
h = min(top_h, bot_h) - 300
L = Image.new("RGB", (440, 2 * h), (20, 20, 20))
L.paste(im.crop((0, 0, 220, h)).resize((440, h)), (0, 0))
L.paste(im.crop((0, f, 220, f + h)).resize((440, h)), (0, h))
L.save(out_left, quality=88)
R = Image.new("RGB", (440, 2 * h), (20, 20, 20))
R.paste(im.crop((804, 0, 1024, h)).resize((440, h)), (0, 0))
R.paste(im.crop((804, f, 1024, f + h)).resize((440, h)), (0, h))
R.save(out_right, quality=88)
print("aligned edges ok", h)
