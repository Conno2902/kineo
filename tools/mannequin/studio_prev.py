# Strichfiguren-Vorschau für studio.py (Seiten- und Vorderansicht je Schlüsselpose, Requisiten grob).
import sys
from PIL import Image, ImageDraw, ImageFont
from fk import fk
import studio
from office_prev import PROPS as OP, BON
PROPS = dict(OP)
PROPS.update({"bench": [(0.32, 0.45, 1.2, 0, 0.225, -0.1)], "benchSide": [(0.4, 0.45, 0.5, -0.85, 0.225, 0)], "benchBack": [(1.2, 0.42, 0.35, 0, 0.21, -0.55)],
  "benchFront": [(1.2, 0.45, 0.35, 0, 0.225, 0.72)], "wall": [(1.6, 2.2, 0.06, 0, 1.1, 1.03)],
  "bike": [(0.08, 0.04, 0.28, 0, 0.9, -0.02), (0.5, 0.03, 0.03, 0, 1.12, 0.5), (0.06, 0.5, 0.5, 0, 0.3, 0.5)], "crosstrainer": [(0.5, 0.06, 1.2, 0, 0.03, 0), (0.06, 1.2, 0.06, 0, 0.6, 0.6)]})
ANCH = {"strapsHands": (0, 2.35, 1.1), "strapsBack": (0, 2.35, -0.9), "strapsFeet": (0, 2.1, -0.95), "strapsFeetFront": (0, 2.1, 1.0), "strapsFootR": (0, 2.3, -0.8),
        "strapHandL": (0, 2.35, 1.1), "anchorHigh": (0, 2.2, 0.45), "anchorHighL": (0.7, 2.1, 0.35), "strapsFeetSide": (-1.35, 2.1, 0), "anchorBand": (0, 1.3, 1.25)}
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
def render(ids, path, cols=3):
    cells = []
    for cid in ids:
        c = studio.C[cid]
        seen = []
        for ki, k in enumerate(c["keys"]):
            if repr(k) in seen: continue
            seen.append(repr(k))
            P = studio.pos(k, c["base"], c.get("ground", False))
            im = Image.new("RGB", (440, 280), "white"); d = ImageDraw.Draw(im); S = 95
            for v in (0, 1):
                ox = v * 220 + 110; oy = 262
                pr = lambda p: (ox + (p[2] if v == 0 else p[0]) * S, oy - p[1] * S)
                d.line([(v*220, oy), (v*220+220, oy)], fill="#aaa")
                for pn in c.get("props", []):
                    for (w, h, dd, x, y, z) in PROPS.get(pn, []):
                        hw, hc = (dd, z) if v == 0 else (w, x)
                        d.rectangle([ox + (hc-hw/2)*S, oy-(y+h/2)*S, ox+(hc+hw/2)*S, oy-(y-h/2)*S], outline="#c80", width=2)
                    if pn in ANCH:
                        a = ANCH[pn]; ends = ["lHand", "rHand"] if pn in ("strapsHands", "strapsBack", "anchorHigh", "anchorHighL", "anchorBand") else ["lHand"] if pn == "strapHandL" else ["rAnkle"] if pn == "strapsFootR" else ["lAnkle", "rAnkle"]
                        for e in ends: d.line([pr(a), pr(P[e])], fill="#e90", width=1)
                    if pn.startswith("ball"):
                        jz = {"ballArms": (P["lElbow"][2] + P["rElbow"][2]) / 2, "ballShins": (P["lAnkle"][2] + P["lKnee"][2]) / 2, "ballBack": P["root"][2] - 0.05}[pn]
                        cx = jz if v == 0 else 0
                        d.ellipse([ox + (cx - 0.32) * S, oy - 0.64 * S, ox + (cx + 0.32) * S, oy], outline="#e90", width=2)
                for a, b in BON:
                    col = "#d22" if a[0] == "l" or b[0] == "l" else "#22d" if b[0] == "r" and b != "root" else "#222"
                    d.line([pr(P[a]), pr(P[b])], fill=col, width=3)
            mn = min(P[x][1] for x in P)
            d.text((4, 4), f"{cid} k{ki} min{mn:+.2f}", fill="red" if mn < -0.03 else "black", font=font)
            cells.append(im)
    rows = (len(cells)+cols-1)//cols
    sh = Image.new("RGB", (cols*444, rows*284), "#777")
    for i, im in enumerate(cells): sh.paste(im, ((i % cols)*444, (i//cols)*284))
    sh.save(path, quality=70)
if __name__ == "__main__": render(sys.argv[1].split(","), sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 4)
