# Eigene 3D-Clips für Büro-Übungen EX-100 … EX-138 (Welle 12: vorher geliehene Bewegungen anderer Übungen).
# Ablauf wie floor.py: Clip hier ändern → python3 tools/mannequin/emit_office.py → bun qa/pose-check.ts / bun qa/visual-check.ts
import math
from ik import leg_ik
from fk import fk, merge, neutral, BASES
U1, U2 = 0.29, 0.34
def arm_ik(key, base, side, hand_yz, ground=False):
    """Sagittale Arm-IK: Schulter-Beugung und Ellbogen so, dass die Hand bei (y, z) liegt (Rumpf-Neigung aus der Pose)."""
    b = merge(neutral(), BASES["stand"]) if base == "stand" else merge(neutral(), BASES.get(base, {}))
    P = fk(merge(b, key), ground=ground)
    S = P[side + "Shoulder"]; ch = P["chest"]; nk = P["neck"]
    vz, vy = hand_yz[1] - S[2], hand_yz[0] - S[1]
    d = min(U1 + U2 - 1e-4, math.hypot(vz, vy))
    world = math.degrees(math.atan2(-vz, -vy))  # Winkel von „unten“ nach vorn negativ
    a = math.degrees(math.acos((U1*U1 + d*d - U2*U2) / (2*U1*d)))
    ti = math.degrees(math.acos((U1*U1 + U2*U2 - d*d) / (2*U1*U2)))
    tilt = math.degrees(math.atan2(nk[2] - ch[2], nk[1] - ch[1]))  # Rumpfneigung nach vorn
    sh = world + a - tilt
    return round(sh, 1), round(-(180 - ti), 1)
def A(sh, el):  # symmetrische Arme (links angegeben)
    return {"lShoulder": list(sh), "rShoulder": [sh[0], -sh[1], -sh[2]], "lElbow": list(el), "rElbow": [el[0], -el[1], -el[2]]}
def Hs(h, k):
    return {"lHip": list(h), "rHip": [h[0], -h[1], -h[2]], "lKnee": [k, 0, 0], "rKnee": [k, 0, 0]}
def leg(root, side, ankle_yz, abd=0):
    hx, kx, ax = leg_ik(root, side, ankle_yz)
    s = 1 if side == "l" else -1
    return {side + "Hip": [hx, 0, abd * s], side + "Knee": [kx, 0, 0], side + "Ankle": [ax, 0, 0]}
def K(root=None, **j):
    k = {}
    if root: k["root"] = root
    if j: k["j"] = j
    return k
def M(*ds):
    out = {}
    for d in ds: out.update(d)
    return out

C = {}
# EX-100 Seitschritte mit Mini-Band: halbe Hocke, Schritt zur Seite, Fuß nachziehen (Band über den Knien)
r0 = {"y": 0.86, "x": 0.0, "rx": 8}; r1 = {"y": 0.86, "x": 0.08, "rx": 8}
C["EX-100"] = dict(base="stand", view="front", dur=[0.7, 0.7], ground=True, props=["miniband"], peak=1, keys=[
  K(r0, **M(leg(r0, "l", (0.068, 0.02), 6), leg(r0, "r", (0.068, 0.02), 6), A([-35, 0, 10], [-45, 0, 0]), {"spine": [10, 0, 0]})),
  K(r1, **M(leg(r1, "l", (0.068, 0.02), 22), leg(r1, "r", (0.068, 0.02), 4), A([-35, 0, 10], [-45, 0, 0]), {"spine": [10, 0, 0]})),
])
# EX-103 Bulgarische Kniebeuge: hinterer Fußrücken auf dem Stuhl hinter dir
def bulg(y):
    r = {"y": y, "z": 0.0, "rx": 10}
    return K(r, **M(leg(r, "l", (0.068, 0.16)), leg(r, "r", (0.52, -0.50), 0), {"rAnkle": [60, 0, 0]}, A([12, 0, 38], [0, 0, -100])))
C["EX-103"] = dict(base="stand", view="side", dur=[1.6, 0.5, 1.4, 0.5], mirror=True, props=["chairBehind"], peak=1, keys=[bulg(0.92), bulg(0.66), bulg(0.66), bulg(0.92)])
# EX-104 Einbeinige Kniebeuge zum Stuhl: auf einem Bein bis zur Sitzfläche, freies Bein vorn
def pist(y, z, rx, sh, free):
    r = {"y": y, "z": z, "rx": rx}
    return K(r, **M(leg(r, "l", (0.068, 0.30)), {"rHip": [free - rx, 0, -4], "rKnee": [8, 0, 0], "rAnkle": [10, 0, 0]}, A([sh, 0, 6], [-5, 0, 0])))
C["EX-104"] = dict(base="stand", view="side", dur=[1.8, 0.5, 1.4, 0.5], mirror=True, props=["chair"], peak=1, keys=[pist(0.95, 0.28, 0, -40, -40), pist(0.56, 0.12, 28, -85, -80), pist(0.56, 0.12, 28, -85, -80), pist(0.95, 0.28, 0, -40, -40)])
# EX-105 Liegestütze am Schreibtisch: Hände an der Tischkante, Körper schräg wie ein Brett, Brust zur Kante
def deskpush(rx, z):
    r = {"y": 0.6, "z": z, "rx": rx}
    k = K(r, **M({"lAnkle": [-rx + 8, 0, 0], "rAnkle": [-rx + 8, 0, 0]}, {"neck": [-8, 0, 0]}))
    sh, el = arm_ik(k, "stand", "l", (0.77, 0.47), True)
    k["j"].update(A([sh, 0, 8], [el, 0, 0])); return k
C["EX-105"] = dict(base="stand", view="side", dur=[1.3, 0.3, 1.0, 0.4], ground=True, props=["deskLow"], peak=1, keys=[deskpush(50, -0.58), deskpush(62, -0.43), deskpush(62, -0.43), deskpush(50, -0.58)])
# EX-106 Liegestütze mit Füßen auf dem Stuhl: Hände auf der Matte, Füße auf der Sitzfläche (Drehpunkt Füße)
def decl(t):
    import math as m
    sn = 0.219 * t; ang = m.degrees(m.asin(sn)); rx = 90 + ang
    r = {"y": round(0.55 - 0.88 * sn, 3), "z": round(-0.62 + 0.88 * m.cos(m.radians(ang)), 3), "rx": round(rx, 1)}
    k = K(r, **M(Hs([0, 0, 3], 0), {"lAnkle": [10, 0, 0], "rAnkle": [10, 0, 0], "neck": [-30, 0, 0]}))
    sh, el = arm_ik(k, "stand", "l", (0.03, 0.76))
    k["j"].update(A([sh, 0, 8], [el, 0, 0])); return k
C["EX-106"] = dict(base="stand", view="side", dur=[1.3, 0.3, 1.0, 0.4], props=["chairBehind", "mat"], peak=1, keys=[decl(0), decl(1), decl(1), decl(0)])
# EX-107 Dips am Stuhl: Hände hinter dir an der Sitzkante, Gesäß vor dem Stuhl, Ellbogen nach hinten beugen
def dip(y):
    r = {"y": y, "z": 0.34, "rx": -4}
    k = K(r, **M(leg(r, "l", (0.068, 0.78)), leg(r, "r", (0.068, 0.78))))
    sh, el = arm_ik(k, "stand", "l", (0.47, 0.18))
    k["j"].update(A([sh, 0, 6], [el, 0, 0])); return k
C["EX-107"] = dict(base="stand", view="side", dur=[1.4, 0.3, 1.1, 0.4], props=["chair"], peak=1, keys=[dip(0.62), dip(0.42), dip(0.42), dip(0.62)])
# EX-108 Standwaage: Oberkörper und freies Bein wie eine Wippe
def scale(t):
    rx = 75 * t
    r = {"y": 0.95, "z": 0.0, "rx": rx}
    return K(r, **M(leg(r, "l", (0.068, 0.04)), {"rHip": [-rx + rx * 1.0 + 2, 0, -4], "rKnee": [4, 0, 0], "rAnkle": [10 * t, 0, 0]}, A([-rx * 0.9 - 5, 0, 10], [-5, 0, 0]), {"neck": [-25 * t, 0, 0]}))
C["EX-108"] = dict(base="stand", view="side", dur=[1.6, 0.6, 1.6, 0.4], ground=True, mirror=True, peak=1, keys=[scale(0), scale(1), scale(1), scale(0)])
# EX-110 Burpees ohne Sprung: Stand → Hocke (Hände am Boden) → Stütz → Hocke → Stand
stand110 = K(None, **A([0, 0, 7], [-10, 0, 0]))
def squat_hands():
    r = {"y": 0.36, "z": -0.16, "rx": 68}
    k = K(r, **M(leg(r, "l", (0.068, 0.02)), leg(r, "r", (0.068, 0.02)), {"neck": [-20, 0, 0]}))
    sh, el = arm_ik(k, "stand", "l", (0.03, 0.40))
    k["j"].update(A([sh, 0, 8], [el, 0, 0])); return k
plank110 = K({"y": 0.45, "rx": 69, "z": 0.0}, **M(A([-69, 0, 6], [0, 0, 0]), Hs([0, 0, 3], 0), {"lAnkle": [40, 0, 0], "rAnkle": [40, 0, 0]}))
C["EX-110"] = dict(base="stand", view="side", dur=[1.0, 1.0, 0.8, 1.0, 1.0], ground=True, peak=2, keys=[stand110, squat_hands(), plank110, squat_hands(), stand110])
# EX-111 Bergsteiger am Schreibtisch: schräger Stütz an der Tischkante, Knie im Wechsel zur Brust
def mc(knee):
    rx = 52
    r = {"y": 0.6, "z": -0.52, "rx": rx}
    k = K(r, **M({"lAnkle": [-rx + 8, 0, 0], "rAnkle": [-rx + 8, 0, 0], "neck": [-8, 0, 0]}))
    if knee: k["j"].update({"lHip": [-62, 0, 3], "lKnee": [95, 0, 0], "lAnkle": [0, 0, 0]})
    sh, el = arm_ik(k, "stand", "l", (0.77, 0.47), True)
    k["j"].update(A([sh, 0, 8], [el, 0, 0])); return k
C["EX-111"] = dict(base="stand", view="side", dur=[0.45, 0.45], ground=True, mirror=True, props=["deskLow"], peak=1, keys=[mc(False), mc(True)])
# EX-115 Seitstütz am Schreibtisch: linker Unterarm auf der Tischplatte (Tisch links), Körper schräg und gerade
def sp(h):
    th = 43.6 + 3 * h
    r = {"y": 0.69, "x": 0.26, "rz": -th}
    return K(r, **{"lShoulder": [0, 0, th], "lElbow": [-90, 0, 0], "rShoulder": [0, 0, -10], "rElbow": [-100, 0, 0], "lHip": [0, 0, 2 * h], "rHip": [0, 0, -2 * h], "lAnkle": [0, 0, th - 10], "rAnkle": [0, 0, th - 10]})
C["EX-115"] = dict(base="stand", view="front", dur=[2.0, 2.0], ground=True, mirror=True, props=["deskSide"], peak=1, keys=[sp(0), sp(1)])
# EX-113 Ausfallschritt mit Knieheben: ohne Tisch (Hände an den Hüften)
def lunge(y, back):
    r = {"y": y, "z": 0.0, "rx": 4}
    return K(r, **M(leg(r, "l", (0.068, 0.22)), leg(r, "r", (0.068, -0.62)) if back else {}, A([12, 0, 38], [0, 0, -100]), {"rAnkle": [-35, 0, 0]} if back else {}))
knee113 = K({"y": 0.95}, **M(A([12, 0, 38], [0, 0, -100]), {"rHip": [-95, 0, -4], "rKnee": [100, 0, 0], "rAnkle": [15, 0, 0]}))
C["EX-113"] = dict(base="stand", view="side", dur=[0.9, 0.9, 0.8, 0.6], ground=True, mirror=True, peak=1, keys=[lunge(0.95, False), lunge(0.62, True), knee113, lunge(0.95, False)])
# EX-116 Kniebeuge mit Drücken (Band unter den Füßen): runter, hoch und Arme über Kopf strecken
def sq(y, arms):
    r = {"y": y, "z": -0.18 if y < 0.8 else 0.0, "rx": 22 if y < 0.8 else 0}
    return K(r, **M(leg(r, "l", (0.068, 0.02)), leg(r, "r", (0.068, 0.02)), arms))
racked = A([-25, 0, 55], [-140, 0, 0]); pressed = A([-172, 0, 12], [0, 0, 0])
C["EX-116"] = dict(base="stand", view="three", dur=[1.2, 1.0, 0.9, 0.6], ground=True, props=["footBand"], peak=2, keys=[sq(0.95, racked), sq(0.6, racked), sq(0.95, pressed), sq(0.95, racked)])
# EX-117 Kreuzheben mit Band: Hüfte nach hinten, Rücken lang, durch Hüftstreckung aufrichten (Band unter den Füßen)
def hinge(t):
    rx = 62 * t
    r = {"y": 0.95, "z": -0.18 * t, "rx": rx}
    k = K(r, **M(leg(r, "l", (0.068, 0.02)), leg(r, "r", (0.068, 0.02)), {"neck": [-15 * t, 0, 0]}))
    sh, el = arm_ik(k, "stand", "l", (0.55 - 0.1 * t, 0.12 + 0.05 * t), True)
    k["j"].update(A([sh, 0, 6], [0, 0, 0])); return k
C["EX-117"] = dict(base="stand", view="side", dur=[1.4, 0.4, 1.2, 0.4], ground=True, props=["footBand"], peak=1, keys=[hinge(0), hinge(1), hinge(1), hinge(0)])
# EX-122 Drücken im Türrahmen: im Rahmen stehen, Hände auf Brusthöhe an beide Seiten, kräftig nach außen drücken
door_a = K(None, **A([0, 0, 36], [-6, 0, 0])); door_b = K(None, **M(A([0, 0, 38], [-4, 0, 0]), {"chest": [-4, 0, 0]}))
C["EX-122"] = dict(base="stand", view="front", dur=[1.0, 8.0, 1.0], ground=True, props=["door"], peak=1, keys=[door_a, door_b, door_a])
# EX-124 Brustwirbelsäule über die Stuhllehne strecken (Sitz, Hände am Hinterkopf)
hh = A([-150, 0, 40], [-120, 0, 0])
C["EX-124"] = dict(base="sit", view="side", dur=[1.6, 1.4, 1.6, 0.6], props=["chair"], peak=1, keys=[K(None, **M(hh, {"spine": [4, 0, 0]})), K(None, **M(hh, {"spine": [-8, 0, 0], "chest": [-24, 0, 0], "neck": [-12, 0, 0]})), K(None, **M(hh, {"spine": [-8, 0, 0], "chest": [-24, 0, 0], "neck": [-12, 0, 0]})), K(None, **M(hh, {"spine": [4, 0, 0]}))])
# EX-125 Faden einfädeln am Schreibtisch: vorgeneigt, eine Hand am Tisch; freier Arm unter dem Stützarm durch, dann zur Decke aufdrehen
def thread(ph):
    r = {"y": 0.95, "z": -0.15, "rx": 55}
    k = K(r, **M(leg(r, "l", (0.068, 0.12)), leg(r, "r", (0.068, 0.12))))
    sh, el = arm_ik(k, "stand", "l", (0.77, 0.47), True)
    k["j"].update({"lShoulder": [sh, 0, 6], "lElbow": [el, 0, 0]})
    if ph == 0: k["j"].update({"rShoulder": [-60, 0, -8], "rElbow": [-10, 0, 0]})
    if ph == 1: k["j"].update({"rShoulder": [-70, 0, 55], "rElbow": [-5, 0, 0], "spine": [0, 18, 0], "chest": [0, 22, 0], "neck": [0, 10, 0]})
    if ph == 2: k["j"].update({"rShoulder": [-20, 0, -95], "rElbow": [0, 0, 0], "spine": [0, -18, 0], "chest": [0, -30, 0], "neck": [0, -25, 0]})
    return k
C["EX-125"] = dict(base="stand", view="three", dur=[1.4, 1.2, 1.8, 1.2], ground=True, mirror=True, props=["deskLow"], peak=2, keys=[thread(0), thread(1), thread(2), thread(0)])
# EX-126 Tiefe Hocke mit Stütze: Hände an der Tischkante, tief in die Hocke, Fersen am Boden
def deep(t):
    r = {"y": 0.95 - 0.6 * t, "z": -0.05 - 0.12 * t, "rx": 8 + 20 * t}
    k = K(r, **M(leg(r, "l", (0.068, 0.05), 18 * t), leg(r, "r", (0.068, 0.05), 18 * t)))
    sh, el = arm_ik(k, "stand", "l", (0.77, 0.47))
    k["j"].update(A([sh, 0, 8], [el, 0, 0])); return k
C["EX-126"] = dict(base="stand", view="three", dur=[2.0, 2.5, 2.0, 0.5], props=["deskLow"], peak=1, keys=[deep(0), deep(1), deep(1), deep(0)])
# EX-118 Kettlebell-Swing: Hüfte nach hinten (Kettlebell zwischen den Beinen), explosiv strecken, Arme schwingen bis Brusthöhe
def swing(t):
    rx = 58 * t
    r = {"y": 0.95, "z": -0.16 * t, "rx": rx}
    k = K(r, **M(leg(r, "l", (0.068, 0.02), 8), leg(r, "r", (0.068, 0.02), 8)))
    k["j"].update(A([(-rx + 25) if t > 0 else -85, 0, 4], [0, 0, 0])); return k
C["EX-118"] = dict(base="stand", view="side", dur=[0.7, 0.7], ground=True, props=["kettlebell"], peak=1, keys=[swing(1), swing(0)])
# EX-119 Klimmzug-Negativ: vom Stuhl oben einsteigen (Kinn über der Stange), langsam ablassen
def neg(y, el):
    return K({"y": y}, **M(A([-172, 0, 10], [el, 0, 0]), Hs([-20, 0, 4], 30)))
C["EX-119"] = dict(base="stand", view="three", dur=[0.8, 4.0, 1.2], props=["pullbar", "chair"], peak=1, keys=[neg(1.42, -150), neg(1.0, 0), neg(1.42, -150)])
# EX-127 Kosaken-Verlagerung: breiter Stand, Gewicht zu einer Seite, dieses Knie beugen, anderes Bein gestreckt
def coss(t):
    r = {"y": 0.95 - 0.33 * t, "x": 0.24 * t, "rx": 18 * t}
    k = K(r, **{"lHip": [-35 * t, 0, 24 - 16 * t], "lKnee": [95 * t, 0, 0], "lAnkle": [12 * t, 0, 0], "rHip": [-16 * t, 0, -24 - 22 * t], "rKnee": [0, 0, 0], "rAnkle": [-30 * t, 0, 0]})
    k["j"].update(A([-60, 0, 8], [-30, 0, 0])); return k
C["EX-127"] = dict(base="stand", view="front", dur=[1.6, 0.8, 1.6, 0.6], ground=True, mirror=True, peak=1, keys=[coss(0), coss(1), coss(1), coss(0)])
# EX-128 Taube am Schreibtisch: Unterschenkel quer auf der Tischplatte, Oberkörper lang darüber neigen
def pig(t):
    r = {"y": 0.95, "z": 0.0, "rx": 10}
    k = K(r, **M(leg(r, "r", (0.068, -0.08)), {"lHip": [-150, -60, 75], "lKnee": [100, 0, 0], "lAnkle": [0, 0, 0], "spine": [22 * t, 0, 0], "chest": [16 * t, 0, 0]}))
    sh, el = arm_ik(k, "stand", "l", (0.78, 0.55), True)
    k["j"].update(A([sh, 0, 12], [el, 0, 0])); return k
C["EX-128"] = dict(base="stand", view="three", dur=[2.0, 4.0, 2.0], ground=True, mirror=True, props=["deskLow"], peak=1, keys=[pig(0), pig(1), pig(0)])
# EX-129 Beinrückseite am Stuhl: Ferse auf der Sitzfläche (Stuhl vor dir), aus der Hüfte nach vorn neigen
def ham(t):
    r = {"y": 0.95, "z": -0.04, "rx": 8 + 32 * t}
    k = K(r, **M(leg(r, "r", (0.068, -0.02)), leg(r, "l", (0.53, 0.76))))
    k["j"].update({"lAnkle": [-20, 0, 0]}); k["j"].update(A([-40 - 30 * t, 0, 8], [-10, 0, 0])); return k
C["EX-129"] = dict(base="stand", view="side", dur=[2.0, 4.0, 2.0], ground=True, mirror=True, props=["chairFront"], peak=1, keys=[ham(0), ham(1), ham(0)])
# EX-130 Lat-Dehnung am Schreibtisch: Hände auf der Platte, Hüfte zurück, Brust sinkt
def lat(t):
    r = {"y": 0.95, "z": -0.2 - 0.28 * t, "rx": 30 + 52 * t}
    k = K(r, **M(leg(r, "l", (0.068, 0.0)), leg(r, "r", (0.068, 0.0)), {"neck": [-10 * t, 0, 0]}))
    sh, el = arm_ik(k, "stand", "l", (0.77, 0.6), True)
    k["j"].update(A([sh, 0, 6], [el, 0, 0])); return k
C["EX-130"] = dict(base="stand", view="side", dur=[2.0, 4.0, 2.0], ground=True, props=["deskLow"], peak=1, keys=[lat(0), lat(1), lat(0)])
# EX-131 Hüftbeuger-Dehnung kniend am Stuhl: hinteres Knie auf der Matte, Fußrücken auf der Sitzfläche, Oberkörper aufrichten
def couch(t):
    r = {"y": 0.48, "z": -0.08, "rx": 18 - 18 * t}
    k = K(r, **M(leg(r, "l", (0.068, 0.36)), A([12, 0, 38], [0, 0, -100])))
    hx = 27.5 - r["rx"]
    k["j"].update({"rHip": [hx, 0, -4], "rKnee": [134.5, 0, 0], "rAnkle": [45, 0, 0]})
    return k
C["EX-131"] = dict(base="stand", view="side", dur=[2.0, 4.0, 2.0], mirror=True, props=["chairBehind", "mat"], peak=1, keys=[couch(0), couch(1), couch(0)])
# EX-133 Unterarme am Schreibtisch dehnen: Handflächen auf der Platte, Finger zu dir, Gewicht nach hinten
def wr(t):
    r = {"y": 0.95, "z": -0.05 - 0.12 * t, "rx": 14 + 8 * t}
    k = K(r, **M(leg(r, "l", (0.068, 0.0)), leg(r, "r", (0.068, 0.0))))
    sh, el = arm_ik(k, "stand", "l", (0.77, 0.5), True)
    k["j"].update(A([sh, 0, 6], [el, 0, 0])); k["j"].update({"lWrist": [-60 * t, 180, 0], "rWrist": [-60 * t, 180, 0]}); return k
C["EX-133"] = dict(base="stand", view="side", dur=[2.0, 4.0, 2.0], ground=True, props=["deskLow"], peak=1, keys=[wr(0), wr(1), wr(0)])
# EX-134 Wadendehnung an der Stufe: Fußballen auf der Stufenkante, Fersen langsam absinken lassen
def calfstep(t):
    return K({"y": 0.955 + 0.165 + 0.02 - 0.07 * t, "z": 0.08}, **{"lAnkle": [-14 * t + 8, 0, 0], "rAnkle": [-14 * t + 8, 0, 0], "rShoulder": [-35, 0, -14], "rElbow": [-20, 0, 0]})
C["EX-134"] = dict(base="stand", view="side", dur=[2.0, 4.0, 2.0], props=["step"], peak=1, keys=[calfstep(0), calfstep(1), calfstep(0)])
# EX-136 Seitdehnung am Türrahmen: äußerer Arm über Kopf am Rahmen, Hüfte sanft wegschieben
def sidedoor(t):
    return K({"x": -0.08 * t}, **{"lShoulder": [0, 0, 165], "lElbow": [-10, 0, 0], "spine": [0, 0, 8 * t], "chest": [0, 0, 12 * t], "rShoulder": [12, 0, -38], "rElbow": [0, 0, 100], "lHip": [0, 0, -6 * t], "rHip": [0, 0, -6 * t]})
C["EX-136"] = dict(base="stand", view="front", dur=[2.0, 4.0, 2.0], ground=True, mirror=True, props=["doorSide"], peak=1, keys=[sidedoor(0), sidedoor(1), sidedoor(0)])
# EX-137 Wirbelsäulen-Welle im Stand: Kinn zur Brust, Wirbel für Wirbel einrollen, vom Becken aus aufrollen, Brust öffnen
w0 = K(None, **{})
w1 = K(None, **{"neck": [30, 0, 0], "head": [10, 0, 0], "chest": [25, 0, 0], "lKnee": [10, 0, 0], "rKnee": [10, 0, 0]})
w2 = K({"rx": 40}, **{"neck": [30, 0, 0], "chest": [30, 0, 0], "spine": [20, 0, 0], "lHip": [-40, 0, 3], "rHip": [-40, 0, -3], "lKnee": [18, 0, 0], "rKnee": [18, 0, 0], "lShoulder": [-60, 0, 4], "rShoulder": [-60, 0, -4]})
w3 = K({"rx": 15}, **{"neck": [20, 0, 0], "chest": [28, 0, 0], "spine": [6, 0, 0], "lHip": [-15, 0, 3], "rHip": [-15, 0, -3], "lKnee": [8, 0, 0], "rKnee": [8, 0, 0], "lShoulder": [-25, 0, 6], "rShoulder": [-25, 0, -6]})
w4 = K(None, **{"chest": [-10, 0, 0], "neck": [-6, 0, 0], "lShoulder": [10, 0, 14], "rShoulder": [10, 0, -14]})
C["EX-137"] = dict(base="stand", view="side", dur=[1.2, 1.6, 1.4, 1.2, 1.0], ground=True, peak=2, keys=[w0, w1, w2, w3, w4])
# EX-138 Schulterkreise mit gestrecktem Arm: ein Arm, großer Kreis vorn – oben – hinten – unten; andere Seite nach der Hälfte
C["EX-138"] = dict(base="stand", view="three", dur=0.8, ground=True, mirror=True, peak=1, keys=[
  K(None, lShoulder=[-90, 0, 8], lElbow=[0, 0, 0]), K(None, lShoulder=[-178, 0, 10], lElbow=[0, 0, 0]), K(None, lShoulder=[-200, 0, 40], lElbow=[0, 0, 0]), K(None, lShoulder=[30, 0, 10], lElbow=[0, 0, 0])])
# EX-086 Step-ups an der Stufe: Fuß auf die Stufe, ganz aufrichten (oben stehen), kontrolliert zurück
def stepup(ph):
    if ph == 0: r = {"y": 0.955, "z": -0.05}; return K(r, **M(A([-20, 0, 8], [-25, 0, 0])))
    if ph == 1:
        r = {"y": 0.94, "z": -0.02, "rx": 6}
        return K(r, **M(leg(r, "l", (0.233, 0.28)), leg(r, "r", (0.068, -0.05)), A([-20, 0, 8], [-25, 0, 0])))
    r = {"y": 0.955 + 0.165, "z": 0.26}
    return K(r, **M(leg(r, "l", (0.233, 0.28)), {"rHip": [-10, 0, -4], "rKnee": [55, 0, 0], "rAnkle": [20, 0, 0]}, A([-20, 0, 8], [-25, 0, 0])))
C["EX-086"] = dict(base="stand", view="side", dur=[1.0, 1.0, 0.6, 1.0], mirror=True, props=["step"], peak=2, keys=[stepup(0), stepup(1), stepup(2), stepup(1)])
