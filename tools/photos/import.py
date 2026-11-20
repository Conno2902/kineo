"""Übungsfotos einbauen (eigene oder erzeugte Bilder) – ein Befehl für den ganzen Ordner.

    python3 tools/photos/import.py <ordner> [--dry]

Erwartet Bildpaare je Übung (PNG/JPG/WebP, Groß-/Kleinschreibung egal):
    g-132.png  + g-132-b.png   → Studio  src/assets/gym/g-132.webp (+ -b)      720 × 535
    ox-100.png + ox-100-b.png  → Büro    src/assets/office/ox-100.webp (+ -b)  800 × 600   (ex-100… wird als ox-100 erkannt)
Ohne „-b“ = Startposition, mit „-b“ = Endposition. Beide Bilder eines Paars bekommen denselben Zuschnitt
(mittig auf das Zielformat, nie verzerrt). Danach wird das passende 3D-Standbild in src/assets/gym3d bzw.
src/assets/office3d gelöscht – echte Fotos haben ohnehin Vorrang. Unvollständige Paare werden nicht eingebaut.
Prüfungen je Paar (Warnung, kein Abbruch): Auflösung, Seitenverhältnis, Start ≈ Ende, Helligkeit passend zum Stil.
"""
import os, re, sys
from PIL import Image, ImageChops, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPEC = {"g": ("gym", "gym3d", (720, 535), "dunkel"), "ox": ("office", "office3d", (800, 600), "hell")}
PAT = re.compile(r"^(g|ox|ex)-(\d{2,3})(-b)?\.(png|jpe?g|webp)$", re.I)


def cover(img, size):
    w, h = img.size
    tw, th = size
    s = max(tw / w, th / h)
    nw, nh = round(w * s), round(h * s)
    img = img.resize((nw, nh), Image.LANCZOS)
    x, y = (nw - tw) // 2, (nh - th) // 2
    return img.crop((x, y, x + tw, y + th))


def lum(img):
    return ImageStat.Stat(img.convert("L")).mean[0] / 255


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    src, dry = sys.argv[1], "--dry" in sys.argv
    pairs = {}
    for f in sorted(os.listdir(src)):
        m = PAT.match(f)
        if not m:
            continue
        kind = "g" if m.group(1).lower() == "g" else "ox"
        key = f"{kind}-{int(m.group(2)):03d}" if kind == "ox" or len(m.group(2)) == 3 else f"{kind}-{m.group(2)}"
        pairs.setdefault((kind, key), {})["b" if m.group(3) else "a"] = os.path.join(src, f)
    done, skipped, warns = 0, [], []
    for (kind, key), p in sorted(pairs.items()):
        if "a" not in p or "b" not in p:
            skipped.append(f"{key}: {'Endbild' if 'a' in p else 'Startbild'} fehlt")
            continue
        folder, still, size, mood = SPEC[kind]
        imgs = [Image.open(p[k]).convert("RGB") for k in ("a", "b")]
        for k, im in zip(("Start", "Ende"), imgs):
            if im.width < size[0] or im.height < size[1]:
                warns.append(f"{key} {k}: nur {im.width}×{im.height} (Ziel {size[0]}×{size[1]}) – wird hochskaliert")
            r = (im.width / im.height) / (size[0] / size[1])
            if r > 1.35 or r < 0.74:
                warns.append(f"{key} {k}: Seitenverhältnis weicht stark ab – Zuschnitt verliert viel Bild")
        out = [cover(im, size) for im in imgs]
        a, b = out[0].convert("L").resize((80, 60)), out[1].convert("L").resize((80, 60))
        change = ImageStat.Stat(ImageChops.difference(a, b)).mean[0] / 255
        if change < 0.015:
            warns.append(f"{key}: Start- und Endbild fast gleich – Bewegung erkennbar?")
        L = lum(out[0])
        if mood == "dunkel" and L > 0.45:
            warns.append(f"{key}: für das Studio recht hell ({L:.2f})")
        if mood == "hell" and L < 0.35:
            warns.append(f"{key}: für das Büro recht dunkel ({L:.2f})")
        if not dry:
            for suf, im in zip(("", "-b"), out):
                im.save(os.path.join(ROOT, "src", "assets", folder, f"{key}{suf}.webp"), "WEBP", quality=82, method=6)
                st = os.path.join(ROOT, "src", "assets", still, f"{key}{suf}.webp")
                if os.path.exists(st):
                    os.remove(st)
        done += 1
    print(f"{'Probelauf – ' if dry else ''}eingebaut: {done} Übungen ({2 * done} Bilder)")
    for s in skipped:
        print("  übersprungen:", s)
    for w in warns:
        print("  Hinweis:", w)


if __name__ == "__main__":
    main()
