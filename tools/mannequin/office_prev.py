import sys, importlib
from PIL import Image, ImageDraw, ImageFont
from fk import fk, merge, neutral, BASES
import office; importlib.reload(office)
PROPS = {"chair": [(0.46,0.05,0.44,0,0.435,-0.02),(0.46,0.5,0.04,0,0.71,-0.25)], "chairBehind": [(0.46,0.05,0.44,0,0.435,-0.62),(0.46,0.5,0.04,0,0.71,-0.85)],
 "chairFront": [(0.46,0.05,0.44,0,0.435,0.62),(0.46,0.5,0.04,0,0.71,0.85)], "desk": [(0.9,0.04,0.5,-0.15,1.02,0.62)], "deskLow": [(1.0,0.04,0.55,0,0.74,0.72)],
 "deskSide": [(0.55,0.04,1.0,0.78,0.74,0)], "wall": [(1.6,2.2,0.06,0,1.1,1.03)], "door": [(0.08,2.05,0.12,0.56,1.02,0),(0.08,2.05,0.12,-0.56,1.02,0)],
 "doorSide": [(0.08,2.05,0.12,0.42,1.02,0)], "step": [(0.7,0.165,0.36,0,0.0825,0.32),(0.7,0.165,0.36,0,0.2475,0.68)], "mat": [(0.62,0.012,1.7,0,0.006,0.05)],
 "pullbar": [(1.0,0.03,0.03,0,1.99,0.1)]}
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
BON = [("root","spine"),("spine","chest"),("chest","neck"),("neck","head"),("head","headTop"),("chest","lShoulder"),("lShoulder","lElbow"),("lElbow","lWrist"),("lWrist","lHand"),("chest","rShoulder"),("rShoulder","rElbow"),("rElbow","rWrist"),("rWrist","rHand"),("root","lHip"),("lHip","lKnee"),("lKnee","lAnkle"),("lAnkle","lToe"),("lAnkle","lHeel"),("root","rHip"),("rHip","rKnee"),("rKnee","rAnkle"),("rAnkle","rToe"),("rAnkle","rHeel")]
def base_pose(b):
    if b == "stand": return merge(neutral(), BASES["stand"])
    if b == "sit": return merge(neutral(), {"root": {"y": 0.52}, "j": {"lHip": [-90,0,5], "rHip": [-90,0,-5], "lKnee": [92,0,0], "rKnee": [92,0,0], "lShoulder": [-28,0,8], "rShoulder": [-28,0,-8], "lElbow": [-42,0,0], "rElbow": [-42,0,0]}})
    return merge(neutral(), BASES[b])
def render(ids, path):
    cells = []
    for cid in ids:
        c = office.C[cid]
        for ki, k in enumerate(c["keys"]):
            P = fk(merge(base_pose(c["base"]), k), ground=c.get("ground", False))
            im = Image.new("RGB", (520, 300), "white"); d = ImageDraw.Draw(im); S = 120
            for v in (0, 1):
                ox = v * 260 + 130; oy = 280
                pr = lambda p: (ox + (p[2] if v == 0 else p[0]) * S, oy - p[1] * S)
                d.line([(v*260, oy), (v*260+260, oy)], fill="#aaa")
                for pn in c.get("props", []):
                    for (w, h, dd, x, y, z) in PROPS.get(pn, []):
                        hw, hc = (dd, z) if v == 0 else (w, x)
                        d.rectangle([ox + (hc-hw/2)*S, oy-(y+h/2)*S, ox+(hc+hw/2)*S, oy-(y-h/2)*S], outline="#c80", width=2)
                for a, b in BON:
                    col = "#d22" if "l" == a[0] or "l" == b[0] else "#22d" if "r" == b[0] and b != "root" else "#222"
                    d.line([pr(P[a]), pr(P[b])], fill=col, width=3)
            mn = min(P[x][1] for x in P)
            d.text((4, 4), f"{cid} k{ki} min{mn:+.2f} hL({P['lHand'][1]:.2f},{P['lHand'][2]:.2f}) aR({P['rAnkle'][1]:.2f},{P['rAnkle'][2]:.2f})", fill="black", font=font)
            cells.append(im)
    cols = 3; rows = (len(cells)+cols-1)//cols
    sh = Image.new("RGB", (cols*524, rows*304), "#777")
    for i, im in enumerate(cells): sh.paste(im, ((i % cols)*524, (i//cols)*304))
    sh.save(path, quality=75)
if __name__ == "__main__": render(sys.argv[1].split(","), sys.argv[2])
