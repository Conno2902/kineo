# Vorwärtskinematik der Kineo-Figur (rig.ts) – Strichfiguren zur schnellen Prüfung neuer Clips.
import math, numpy as np
from PIL import Image, ImageDraw, ImageFont
JOINTS = ["spine","chest","neck","head","lClav","rClav","lShoulder","rShoulder","lElbow","rElbow","lWrist","rWrist","lHip","rHip","lKnee","rKnee","lAnkle","rAnkle"]
def neutral(): return {"root": dict(x=0,y=0.955,z=0,rx=0,ry=0,rz=0), "j": {k:[0,0,0] for k in JOINTS}}
def merge(base, key):
    p = {"root": dict(base["root"]), "j": dict(base["j"])}
    p["root"].update(key.get("root", {})); p["j"].update(key.get("j", {})); return p
BASES = {
 "stand": {"j": {"lShoulder":[0,0,7],"rShoulder":[0,0,-7],"lElbow":[-10,0,0],"rElbow":[-10,0,0]}},
 "quad": {"root": {"y":0.48,"rx":74,"z":0}, "j": {"lHip":[-74,0,4],"rHip":[-74,0,-4],"lKnee":[90,0,0],"rKnee":[90,0,0],"lAnkle":[62,0,0],"rAnkle":[62,0,0],"lShoulder":[-74,0,6],"rShoulder":[-74,0,-6],"neck":[-20,0,0],"head":[-25,0,0]}},
 "longsit": {"root": {"y":0.13,"rx":-20}, "j": {"lHip":[-70,0,4],"rHip":[-70,0,-4],"lAnkle":[20,0,0],"rAnkle":[20,0,0],"spine":[10,0,0],"lShoulder":[35,0,15],"rShoulder":[35,0,-15]}},
 "floor": {"root": {"y":0.11,"rx":-90}, "j": {"lShoulder":[0,0,8],"rShoulder":[0,0,-8],"lElbow":[-8,0,0],"rElbow":[-8,0,0]}},
}
def R(e):
    x,y,z = [math.radians(v) for v in e]
    Rx = np.array([[1,0,0],[0,math.cos(x),-math.sin(x)],[0,math.sin(x),math.cos(x)]])
    Ry = np.array([[math.cos(y),0,math.sin(y)],[0,1,0],[-math.sin(y),0,math.cos(y)]])
    Rz = np.array([[math.cos(z),-math.sin(z),0],[math.sin(z),math.cos(z),0],[0,0,1]])
    return Ry @ Rx @ Rz
def M(pos, e):
    m = np.eye(4); m[:3,:3] = R(e); m[:3,3] = pos; return m
def fk(p, ground=False):
    r = p["root"]; j = p["j"]; W = {}
    W["root"] = M([r["x"],r["y"],r["z"]],[r["rx"],r["ry"],r["rz"]])
    def ch(name, parent, off): W[name] = W[parent] @ M(off, j.get(name,[0,0,0]))
    ch("spine","root",[0,0.07,0]); ch("chest","spine",[0,0.19,0]); ch("neck","chest",[0,0.28,0]); ch("head","neck",[0,0.075,0])
    for s,sd in (("l",1),("r",-1)):
        ch(s+"Clav","chest",[0.035*sd,0.235,-0.005]); ch(s+"Shoulder",s+"Clav",[0.155*sd,0,0]); ch(s+"Elbow",s+"Shoulder",[0,-0.29,0]); ch(s+"Wrist",s+"Elbow",[0,-0.255,0])
        ch(s+"Hip","root",[0.092*sd,-0.035,0]); ch(s+"Knee",s+"Hip",[0,-0.43,0]); ch(s+"Ankle",s+"Knee",[0,-0.42,0])
    P = {k:(v@np.array([0,0,0,1]))[:3] for k,v in W.items()}
    P["headTop"] = (W["head"]@np.array([0,0.2,0,1]))[:3]
    for s in "lr":
        P[s+"Hand"] = (W[s+"Wrist"]@np.array([0,-0.085,0,1]))[:3]
        P[s+"Heel"] = (W[s+"Ankle"]@np.array([0,-0.068,-0.055,1]))[:3]; P[s+"Toe"] = (W[s+"Ankle"]@np.array([0,-0.068,0.165,1]))[:3]
    if ground:
        mn = min(P[k][1] for k in ("lHeel","lToe","rHeel","rToe"))
        for k in P: P[k] = P[k] - np.array([0,mn,0])
    return P
BONES = [("root","spine","c"),("spine","chest","c"),("chest","neck","c"),("neck","head","c"),("head","headTop","c"),
 ("chest","lClav","l"),("lClav","lShoulder","l"),("lShoulder","lElbow","l"),("lElbow","lWrist","l"),("lWrist","lHand","l"),
 ("chest","rClav","r"),("rClav","rShoulder","r"),("rShoulder","rElbow","r"),("rElbow","rWrist","r"),("rWrist","rHand","r"),
 ("root","lHip","l"),("lHip","lKnee","l"),("lKnee","lAnkle","l"),("lAnkle","lToe","l"),("lAnkle","lHeel","l"),
 ("root","rHip","r"),("rHip","rKnee","r"),("rKnee","rAnkle","r"),("rAnkle","rToe","r"),("rAnkle","rHeel","r")]
COL = {"c":(235,235,235),"l":(255,140,60),"r":(80,170,255)}
def draw(P, view, size=(230,190), title="", lowest=True):
    W,H = size; im = Image.new("RGB", size, (24,26,32)); d = ImageDraw.Draw(im)
    s = 95; cx = W/2; fy = H-22
    def pr(v):
        h = v[2] if view=="side" else (-v[0] if view=="front" else v[2])
        if view=="top": return (cx + v[2]*s*0.8, H/2 - v[0]*s*0.8)
        return (cx + h*s, fy - v[1]*s)
    if view!="top": d.line([(0,fy),(W,fy)], fill=(90,90,90))
    order = sorted(BONES, key=lambda b: (P[b[0]][0] if view=="side" else P[b[0]][2]) * (1 if view=="side" else 1))
    for a,b,c in order: d.line([pr(P[a]),pr(P[b])], fill=COL[c], width=3)
    hx,hy = pr((P["head"]+P["headTop"])/2); d.ellipse([hx-7,hy-7,hx+7,hy+7], outline=(235,235,235), width=2)
    mn = min(v[1] for k,v in P.items())
    d.text((4,3), f"{title}", fill=(255,255,255)); d.text((4,H-14), f"min y {mn:+.2f}", fill=(255,90,90) if mn < -0.02 else (150,150,150))
    return im
def sheet(items, cols=4, path="/tmp/fk.png"):
    ims = [draw(*it) for it in items]; W,H = ims[0].size
    rows = (len(ims)+cols-1)//cols; sh = Image.new("RGB",(cols*(W+4), rows*(H+4)), (60,60,60))
    for i,im in enumerate(ims): sh.paste(im, ((i%cols)*(W+4), (i//cols)*(H+4)))
    sh.save(path); return path
