import sys
from PIL import Image

src = sys.argv[1]
fuge = int(sys.argv[2])
im = Image.open(src).convert("RGB")
w, h = im.size
top = im.crop((0, 0, w, fuge))
bot = im.crop((0, fuge, w, h))

sheet = Image.new("RGB", (w * 2 + 20, max(top.height, bot.height)), (30, 30, 30))
sheet.paste(top, (0, 0))
sheet.paste(bot, (w + 20, 0))
sheet.thumbnail((1400, 1000))
sheet.save(src.replace(".png", "-sheet.jpg"), quality=82)

for name, part in (("top", top), ("bot", bot)):
    p = part.copy()
    p.thumbnail((700, 1000))
    p.save(src.replace(".png", f"-{name}.jpg"), quality=82)
    print(name, part.size)
