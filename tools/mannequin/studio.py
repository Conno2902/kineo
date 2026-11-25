# Eigene 3D-Clips für Studio-Übungen (Welle 13: vorher geliehene Bewegungen, falsches Hilfsmittel oder falsche Haltung).
# Ablauf: Clip hier ändern → python3 tools/mannequin/emit_studio.py → bun qa/pose-check.ts → bun qa/visual-check.ts
# Konventionen: Figur schaut nach +z, +x ist ihre linke Seite; Hüftbeugung negativ, Kniebeugung positiv; root rx positiv = nach vorn geneigt.
import math, copy
from ik import leg_ik
from fk import fk, merge, neutral, BASES
from office import arm_ik, A, leg, K, M
from clipdefs import arms, hips, ank, J

SEAT = {"root": {"y": 0.52}, "j": {"lHip": [-90, 0, 5], "rHip": [-90, 0, -5], "lKnee": [92, 0, 0], "rKnee": [92, 0, 0], "lShoulder": [-28, 0, 8], "rShoulder": [-28, 0, -8], "lElbow": [-42, 0, 0], "rElbow": [-42, 0, 0]}}
def bp(base):
    if base == "stand": return merge(neutral(), BASES["stand"])
    if base == "sit": return merge(neutral(), SEAT)
    return merge(neutral(), BASES[base])
def pos(k, base="stand", ground=False): return fk(merge(bp(base), k), ground=ground)
def place(k, base, joint, y=None, z=None, x=None):
    """Verschiebt die Wurzel so, dass das Gelenk (oder ein Punkt wie lHand/lHeel) an (x, y, z) liegt."""
    k = copy.deepcopy(k); k.setdefault("root", {})
    full = merge(bp(base), k)["root"]
    for a in ("x", "y", "z"): k["root"].setdefault(a, full[a])
    P = pos(k, base)[joint]
    if y is not None: k["root"]["y"] = round(k["root"]["y"] + (y - P[1]), 3)
    if z is not None: k["root"]["z"] = round(k["root"]["z"] + (z - P[2]), 3)
    if x is not None: k["root"]["x"] = round(k["root"]["x"] + (x - P[0]), 3)
    return k
def lowest(k, base="stand", to=0.0):
    """Setzt den tiefsten Punkt der Figur auf die Höhe `to` (Boden oder Matte)."""
    k = copy.deepcopy(k); k.setdefault("root", {})
    full = merge(bp(base), k)["root"]; k["root"].setdefault("y", full["y"])
    P = pos(k, base); mn = min(v[1] for v in P.values())
    k["root"]["y"] = round(k["root"]["y"] + (to - mn), 3); return k
def arm(k, base, side, hand_yz, abd=6, ground=False):
    """Arm-IK in der Seitenebene: setzt Schulter und Ellbogen so, dass die Hand bei (y, z) liegt."""
    sh, el = arm_ik(k, base, side, hand_yz, ground)
    s = 1 if side == "l" else -1
    k = copy.deepcopy(k); k.setdefault("j", {})
    k["j"][side + "Shoulder"] = [sh, 0, abd * s]; k["j"][side + "Elbow"] = [el, 0, 0]; return k
def both_arms(k, base, hand_yz, abd=6, ground=False):
    return arm(arm(k, base, "l", hand_yz, abd, ground), base, "r", hand_yz, abd, ground)
def flat(j, rx=0.0):
    """Füße flach: Sprunggelenk gleicht Oberschenkel- und Unterschenkelwinkel aus."""
    for s in "lr":
        if s + "Hip" in j and s + "Knee" in j: j[s + "Ankle"] = [round(-(rx + j[s + "Hip"][0] + j[s + "Knee"][0]), 1), 0, 0]
    return j
def R(y=None, z=0.0, rx=0.0, **kw):
    r = {"z": z, "rx": rx}
    if y is not None: r["y"] = y
    r.update(kw); return r

C = {}
REACH = arms([-78, 0, 8], [-12, 0, 0])            # Arme nach vorn oben zu den Schlaufen
RACK = arms([-28, 0, 62], [-150, 0, 0])           # Hände vor den Schultern (Band/Hanteln)
PRESS = arms([-176, 0, 16], [-4, 0, 0])           # über Kopf gestreckt
DOWN = arms([-4, 0, 8], [-6, 0, 0])

# ---------------- Schlingentrainer ----------------
def sq(y, z, rx, a=REACH, feet=0.04, base_props=None):
    r = R(y, z, rx)
    return K(r, **M(leg(r, "l", (0.068, feet)), leg(r, "r", (0.068, feet)), a))
# SX-01 TRX-Kniebeuge: an den Schlaufen festhalten, tief nach hinten sitzen
C["SX-01"] = dict(base="stand", view="side", dur=[1.4, 0.4, 1.2, 0.4], props=["strapsHands"], peak=1,
  keys=[sq(0.93, -0.02, -6), sq(0.52, -0.26, 14), sq(0.52, -0.26, 14), sq(0.93, -0.02, -6)])
# SX-02 TRX-Pistol: einbeinig tief, freies Bein gestreckt nach vorn, Hände in den Schlaufen
def pistol(t, a=REACH):
    y = 0.93 - 0.44 * t; rx = -4 + 30 * t
    r = R(y, -0.02 - 0.2 * t, rx)
    free = -25 - 95 * t
    return K(r, **M(leg(r, "l", (0.068, 0.06)), {"rHip": [round(free - rx * 0.2, 1), 0, -4], "rKnee": [round(30 - 26 * t, 1), 0, 0], "rAnkle": [10, 0, 0]}, a))
C["SX-02"] = dict(base="stand", view="side", dur=[1.6, 0.4, 1.3, 0.4], mirror=True, props=["strapsHands"], peak=1, keys=[pistol(0), pistol(1), pistol(1), pistol(0)])
# SX-03 TRX-Ausfallschritt: hinterer Fuß in der Schlaufe, vorderes Knie beugen
def trxlunge(t):
    y = 0.92 - 0.3 * t; r = R(y, 0.02, 6 + 6 * t)
    return K(r, **M(leg(r, "l", (0.068, 0.12 + 0.06 * t)), {"rHip": [round(22 + 30 * t, 1), 0, -3], "rKnee": [round(85 - 40 * t, 1), 0, 0], "rAnkle": [30, 0, 0]}, arms([-40, 0, 12], [-60, 0, 0])))
C["SX-03"] = dict(base="stand", view="side", dur=[1.4, 0.4, 1.2, 0.4], mirror=True, props=["strapsFootR"], peak=1, keys=[trxlunge(0), trxlunge(1), trxlunge(1), trxlunge(0)])
# SX-04 TRX-Beinbeuger-Curl: Rückenlage, Fersen in den Schlaufen, Hüfte oben, Fersen zum Gesäß
def hcurl(t):
    k = K(R(0.3, 0, -100 - 12 * t), **M(hips([round(-8 - 82 * t, 1), 0, 4], round(4 + 106 * t, 1)), ank(20), arms([6, 0, 16], [0, 0, 0]), {"neck": [10, 0, 0]}))
    return place(k, "floor", "lShoulder", y=0.09, z=-0.55)
C["SX-04"] = dict(base="floor", view="side", dur=[1.2, 0.4, 1.2, 0.4], props=["mat", "strapsFeetFront"], peak=1, keys=[hcurl(0), hcurl(1), hcurl(1), hcurl(0)])
# SX-05 TRX-Hüftheben: Rückenlage, Fersen in den Schlaufen, Becken bis zur Linie heben
def hraise(t):
    k = K(R(0.2, 0, -90 - 14 * t), **M(hips([round(-26 + 22 * t, 1), 0, 4], 0), ank(20), arms([6, 0, 16], [0, 0, 0]), {"neck": [10, 0, 0]}))
    return place(k, "floor", "lShoulder", y=0.09, z=-0.55)
C["SX-05"] = dict(base="floor", view="side", dur=[1.0, 0.6, 1.2, 0.4], props=["mat", "strapsFeetFront"], peak=1, keys=[hraise(0), hraise(1), hraise(1), hraise(0)])
# Zurücklehnen an den Schlaufen: Arme in verschiedenen Bahnen (Y, T, Face Pull, Bizeps)
def lean(rx, a): return K(R(None, 0, rx), **M(a, ank(round(rx * 0.85, 1))))
C["SX-06"] = dict(base="stand", view="side", dur=[1.0, 0.5, 1.2, 0.4], ground=True, props=["strapsHands"], peak=1, keys=[
  lean(-28, arms([-112, 0, 8], [0, 0, 0])), lean(-12, arms([-166, 0, 34], [0, 0, 0])), lean(-12, arms([-166, 0, 34], [0, 0, 0])), lean(-28, arms([-112, 0, 8], [0, 0, 0]))])
C["SX-07"] = dict(base="stand", view="front", dur=[1.0, 0.5, 1.2, 0.4], ground=True, props=["strapsHands"], peak=1, keys=[
  lean(-28, arms([-112, 0, 6], [0, 0, 0])), lean(-12, arms([-92, 0, 84], [0, 0, 0])), lean(-12, arms([-92, 0, 84], [0, 0, 0])), lean(-28, arms([-112, 0, 6], [0, 0, 0]))])
C["SX-08"] = dict(base="stand", view="three", dur=[1.0, 0.5, 1.2, 0.4], ground=True, props=["strapsHands"], peak=1, keys=[
  lean(-28, arms([-112, 0, 8], [0, 0, 0])), lean(-14, arms([-100, 0, 70], [-110, 0, 0])), lean(-14, arms([-100, 0, 70], [-110, 0, 0])), lean(-28, arms([-112, 0, 8], [0, 0, 0]))])
C["SX-09"] = dict(base="stand", view="side", dur=[1.0, 0.5, 1.2, 0.4], ground=True, props=["strapsHands"], peak=1, keys=[
  lean(-28, arms([-112, 0, 8], [0, 0, 0])), lean(-16, arms([-112, 0, 10], [-128, 0, 0])), lean(-16, arms([-112, 0, 10], [-128, 0, 0])), lean(-28, arms([-112, 0, 8], [0, 0, 0]))])
# SX-10 TRX Atomic Push-up: Liegestütz mit Füßen in den Schlaufen, dann Knie zur Brust
def tplank(drop=0.0, tuck=0.0):
    rx = 83 + 7 * drop; k = K(R(0.56 - 0.16 * drop, 0, rx), **M(hips([round(-100 * tuck, 1), 0, 3], round(110 * tuck, 1)), ank(10 + 10 * tuck)))
    if tuck: k["root"].update({"y": 0.68, "rx": 98})
    k = arm(arm(k, "floor", "l", (0.03, 0.46)), "floor", "r", (0.03, 0.46)); return k
C["SX-10"] = dict(base="floor", view="side", dur=[0.9, 0.6, 0.6, 0.6], props=["mat", "strapsFeet"], peak=1, keys=[tplank(), tplank(drop=1), tplank(), tplank(tuck=1)])
# SX-11 TRX-Fallout: mit dem Rücken zum Anker, Arme über Kopf nach vorn, Körper fällt als Brett nach vorn
C["SX-11"] = dict(base="stand", view="side", dur=[1.4, 0.5, 1.2, 0.4], ground=True, props=["strapsBack"], peak=1, keys=[
  K(R(None, 0, 24), **M(arms([-70, 0, 10], [0, 0, 0]), ank(-20))), K(R(None, 0.02, 46), **M(arms([-162, 0, 10], [0, 0, 0]), ank(-38))),
  K(R(None, 0.02, 46), **M(arms([-162, 0, 10], [0, 0, 0]), ank(-38))), K(R(None, 0, 24), **M(arms([-70, 0, 10], [0, 0, 0]), ank(-20)))])
# SX-13 TRX-Bergsteiger: Knie im Wechsel zur Brust, Füße in den Schlaufen
def tmc(side):
    k = tplank(); j = k["j"]
    a, b = ("l", "r") if side == 0 else ("r", "l")
    j[a + "Hip"] = [-95, 0, 4 if a == "l" else -4]; j[a + "Knee"] = [105, 0, 0]; j[b + "Hip"] = [0, 0, 3 if b == "l" else -3]; j[b + "Knee"] = [0, 0, 0]
    k["root"]["y"] = 0.6; return k
C["SX-13"] = dict(base="floor", view="side", dur=0.45, props=["mat", "strapsFeet"], peak=0, keys=[tmc(0), tmc(1)])
# SX-14 TRX-Sprinter-Start: mit dem Rücken zum Anker nach vorn lehnen, ein Knie kraftvoll nach vorn oben
def sprint(t):
    rx = 38; k = K(R(None, 0, rx), **M(arms([-20, 0, 30], [-125, 0, 0]), {"lHip": [-10, 0, 4], "lKnee": [10, 0, 0], "lAnkle": [round(-rx + 10, 1), 0, 0],
        "rHip": [round(-10 - 95 * t, 1), 0, -4], "rKnee": [round(20 + 85 * t, 1), 0, 0], "rAnkle": [round(-rx + 20 * (1 - t), 1), 0, 0]}))
    return k
C["SX-14"] = dict(base="stand", view="side", dur=[0.5, 0.3, 0.6, 0.3], ground=True, mirror=True, props=["strapsBack"], peak=1, keys=[sprint(0), sprint(1), sprint(1), sprint(0)])
# SX-15 TRX-Sprungkniebeuge: tief, explosiv hoch (Füße verlassen den Boden), weich landen
def stand_k(a=REACH, y=0.955, rx=-4): return K(R(y, 0, rx), **M(a, hips([0, 0, 4], 0), ank(0)))
air15 = K(R(1.1, 0, -6), **M(REACH, hips([0, 0, 4], 0), ank(30)))
C["SX-15"] = dict(base="stand", view="side", dur=[0.7, 0.35, 0.45], props=["strapsHands"], peak=2, keys=[stand_k(), sq(0.56, -0.24, 12), air15])
# SX-16 TRX-Rudern mit erhöhten Füßen: Fersen auf der Box, Körper flacher, Brust zu den Griffen
def rowbox(t):
    rx = -52 + 16 * t
    k = K(R(0.6, 0, rx), **M(arms([-118, 0, 10], [0, 0, 0]) if t == 0 else arms([-40, 0, 30], [-115, 0, 0]), hips([0, 0, 3], 0), ank(-10)))
    return place(k, "stand", "lHeel", y=0.34, z=0.62)
C["SX-16"] = dict(base="stand", view="side", dur=[0.9, 0.4, 1.0, 0.4], props=["strapsHands", "step"], peak=1, keys=[rowbox(0), rowbox(1), rowbox(1), rowbox(0)])
# SX-17 TRX-Schrägcrunch: Knie im Stütz schräg zur Seite ziehen
def obl(t):
    k = tplank(); j = k["j"]
    if t:
        k["root"].update({"y": 0.66, "rx": 97, "ry": 0}); j["lHip"] = [-96, -18, 26]; j["rHip"] = [-96, -18, -6]; j["lKnee"] = [108, 0, 0]; j["rKnee"] = [108, 0, 0]
        j["spine"] = [0, 0, -14]
    return k
C["SX-17"] = dict(base="floor", view="three", dur=[0.7, 0.3, 0.7, 0.3], mirror=True, props=["mat", "strapsFeet"], peak=1, keys=[obl(0), obl(1), obl(1), obl(0)])
# SX-18 TRX Power Pull einarmig: zurückgelehnt, Oberkörper geöffnet, mit Drehung zum Griff ziehen
def ppull(t):
    rx = -30 + 16 * t
    j = M(ank(round(rx * 0.85, 1)), {"lShoulder": [-112 + 70 * t, 0, 8 + 22 * t], "lElbow": [round(-118 * t, 1), 0, 0],
          "rShoulder": [round(-40 - 90 * t, 1), 0, round(-80 + 70 * t, 1)], "rElbow": [-10, 0, 0], "spine": [0, round(-30 + 50 * t, 1), 0], "chest": [0, round(-10 + 20 * t, 1), 0]})
    return K(R(None, 0, rx, ry=0), **j)
C["SX-18"] = dict(base="stand", view="three", dur=[1.0, 0.4, 1.2, 0.4], ground=True, mirror=True, props=["strapHandL"], peak=1, keys=[ppull(0), ppull(1), ppull(1), ppull(0)])

# ---------------- Band ----------------
# SX-19 Kniebeuge mit Band: Band unter den Füßen, Hände vor den Schultern
C["SX-19"] = dict(base="stand", view="three", dur=[1.4, 0.4, 1.2, 0.4], props=["footBand"], peak=1, keys=[sq(0.95, 0, 0, RACK, 0.02), sq(0.56, -0.22, 22, RACK, 0.02), sq(0.56, -0.22, 22, RACK, 0.02), sq(0.95, 0, 0, RACK, 0.02)])
# SX-21 Good Morning mit Band: Band über den Nacken, Hüfte weit nach hinten
def gm(t):
    rx = 70 * t; r = R(0.95 - 0.04 * t, -0.12 * t, rx)
    return K(r, **M(leg(r, "l", (0.068, 0.02)), leg(r, "r", (0.068, 0.02)), arms([-10 - 10 * t, 0, 68], [-150, 0, 0]), {"neck": [round(-25 * t, 1), 0, 0]}))
C["SX-21"] = dict(base="stand", view="side", dur=[1.6, 0.4, 1.4, 0.4], props=["footBand"], peak=1, keys=[gm(0), gm(1), gm(1), gm(0)])
# Knien (aufrecht): Unterschenkel auf der Matte
def kneel(rx=0.0, extra=None):
    k = K(R(0.53, 0, rx), **M({"lHip": [round(-rx, 1), 0, 6], "rHip": [round(-rx, 1), 0, -6], "lKnee": [92, 0, 0], "rKnee": [92, 0, 0], "lAnkle": [60, 0, 0], "rAnkle": [60, 0, 0]}, extra or {}))
    return lowest(k, "stand", 0.012)
# SX-22 Latziehen mit Band kniend: Band oben verankert, Ellbogen zu den Rippen
C["SX-22"] = dict(base="stand", view="three", dur=[1.0, 0.4, 1.2, 0.4], props=["mat", "anchorHigh"], peak=1, keys=[
  kneel(0, arms([-166, 0, 20], [0, 0, 0])), kneel(0, arms([-40, 0, 52], [-120, 0, 0])), kneel(0, arms([-40, 0, 52], [-120, 0, 0])), kneel(0, arms([-166, 0, 20], [0, 0, 0]))])
# SX-23 Trizepsdrücken mit Band: Band oben verankert, Ellbogen am Körper, Unterarme strecken
def push23(t): return K(R(None, 0, 12), **M(arms([round(-14 + 4 * t, 1), 0, 8], [round(-105 + 100 * t, 1), 0, 0]), {"lHip": [-12, 0, 4], "rHip": [-12, 0, -4], "lKnee": [10, 0, 0], "rKnee": [10, 0, 0], "lAnkle": [-10, 0, 0], "rAnkle": [-10, 0, 0]}))
C["SX-23"] = dict(base="stand", view="side", dur=[0.9, 0.4, 1.2, 0.4], ground=True, props=["anchorHigh"], peak=1, keys=[push23(0), push23(1), push23(1), push23(0)])
# SX-24 Holzhacker mit Band: von oben links diagonal nach unten rechts, Oberkörper dreht mit
def chop(t):
    j = M({"spine": [round(14 * t, 1), round(28 - 60 * t, 1), 0], "chest": [0, round(10 - 20 * t, 1), 0], "lHip": [round(-8 - 22 * t, 1), 0, 10], "rHip": [round(-8 - 22 * t, 1), 0, -10],
           "lKnee": [round(8 + 30 * t, 1), 0, 0], "rKnee": [round(8 + 30 * t, 1), 0, 0], "lAnkle": [round(-8 * t, 1), 0, 0], "rAnkle": [round(-8 * t, 1), 0, 0]},
          {"lShoulder": [round(-150 + 110 * t, 1), 0, round(40 - 50 * t, 1)], "rShoulder": [round(-130 + 100 * t, 1), 0, round(10 - 30 * t, 1)], "lElbow": [-10, 0, 0], "rElbow": [-10, 0, 0]})
    return K(R(None, 0, round(10 * t, 1)), **j)
C["SX-24"] = dict(base="stand", view="front", dur=[0.9, 0.4, 1.3, 0.4], ground=True, mirror=True, props=["anchorHighL"], peak=1, keys=[chop(0), chop(1), chop(1), chop(0)])
# SX-25 Schulter-Durchschwünge mit Band: gestreckte Arme von vorn über den Kopf nach hinten
BW = 40
C["SX-25"] = dict(base="stand", view="side", dur=[1.2, 1.2, 1.2, 1.2], ground=True, props=["band"], peak=2, keys=[
  K(None, **arms([-14, 0, BW], [0, 0, 0])), K(None, **arms([-178, 0, BW], [0, 0, 0])), K(None, **arms([22, 0, BW + 8], [0, 0, 0])), K(None, **arms([-178, 0, BW], [0, 0, 0]))])
# SX-27 Klimmzug mit Band-Unterstützung: Band an der Stange, Knie im Band
def hang(t, band=True):
    k = K(R(1.0, 0.0, -4), **M(arms([round(-176 + 96 * t, 1), 0, round(18 + 26 * t, 1)], [round(-128 * t, 1), 0, 0]), hips([-10, 0, 4], 70 if band else 10), ank(30), {"neck": [round(-10 * t, 1), 0, 0]}))
    return place(k, "stand", "lHand", y=2.27, z=0.1)
C["SX-27"] = dict(base="stand", view="three", dur=[1.2, 0.4, 1.6, 0.4], props=["pullbarHigh", "pullBand"], peak=1, keys=[hang(0), hang(1), hang(1), hang(0)])
# SX-28 Hängen an der Stange: locker hängen, kurz Schulterblätter aktiv
def dhang(t):
    k = K(R(1.0, 0.0, -2), **M(arms([-176, 0, 22], [0, 0, 0]), hips([-12, 0, 4], 78), ank(30), {"lClav": [0, 0, round(10 - 14 * t, 1)], "rClav": [0, 0, round(-10 + 14 * t, 1)]}))
    return place(k, "stand", "lHand", y=2.27, z=0.1)
C["SX-28"] = dict(base="stand", view="three", dur=[2.0, 2.0], props=["pullbarHigh"], peak=1, keys=[dhang(0), dhang(1)])

# ---------------- Mini-Band ----------------
# SX-29 Clamshell: Seitenlage, Knie gebeugt, oberes Knie öffnen
def clam(t):
    k = K(R(0.17, 0, 0, rz=-90), **M({"lHip": [-48, 0, 0], "rHip": [-48, 0, round(-6 - 38 * t, 1)], "lKnee": [92, 0, 0], "rKnee": [92, 0, 0], "lAnkle": [0, 0, 0], "rAnkle": [0, 0, 0]},
          {"lShoulder": [-175, 0, 0], "lElbow": [-120, 0, 0], "rShoulder": [-60, 0, -10], "rElbow": [-40, 0, 0], "neck": [0, 0, -8]}))
    return lowest(k, "floor", 0.012)
C["SX-29"] = dict(base="floor", view="front", dur=[1.0, 0.5, 1.2, 0.4], mirror=True, props=["mat", "miniband"], peak=1, keys=[clam(0), clam(1), clam(1), clam(0)])
# SX-30 Glute Bridge mit Mini-Band: Rückenlage, Füße flach, Becken heben, Knie drücken gegen das Band
def bridge(t, shoulders=(0.09, -0.48), feet=(0.07, 0.42), abd=8):
    rx = -90 - 32 * t
    best = None
    for yi in range(0, 60):
        y = 0.1 + yi * 0.006
        r = R(y, 0.0, rx)
        nk = {"neck": [round(8 + 22 * t, 1), 0, 0], "head": [round(8 * t, 1), 0, 0]}
        k = K(r, **M(leg(r, "l", feet, abd), leg(r, "r", feet, abd), arms([8, 0, 18], [0, 0, 0]), nk))
        k = place(k, "floor", "lShoulder", z=shoulders[1])
        k2 = K(k["root"], **M(leg(k["root"], "l", feet, abd), leg(k["root"], "r", feet, abd), arms([8, 0, 18], [0, 0, 0]), nk))
        d = abs(pos(k2, "floor")["lShoulder"][1] - shoulders[0])
        if best is None or d < best[0]: best = (d, k2)
    return best[1]
C["SX-30"] = dict(base="floor", view="three", dur=[1.0, 0.6, 1.2, 0.4], props=["mat", "miniband"], peak=1, keys=[bridge(0), bridge(1), bridge(1), bridge(0)])
# SX-31 Kickback mit Mini-Band: Band um die Fußgelenke, Bein gestreckt nach hinten
def kick(t): return K(R(None, 0, round(8 + 6 * t, 1)), **M({"lHip": [round(-8 + 36 * t, 1), 0, 4], "lKnee": [round(4 * t, 1), 0, 0], "lAnkle": [10, 0, 0], "rHip": [-14, 0, -4], "rKnee": [8, 0, 0], "rAnkle": [-2, 0, 0]}, arms([-14, 0, 32], [-100, 0, 0])))
C["SX-31"] = dict(base="stand", view="side", dur=[0.9, 0.4, 1.0, 0.4], ground=True, mirror=True, props=["minibandAnkles"], peak=1, keys=[kick(0), kick(1), kick(1), kick(0)])
# SX-32 Hüftbeuger-Marsch mit Mini-Band: Rückenlage, Band um die Füße, ein Knie zur Brust, anderes Bein lang
def march(t):
    k = K(R(0.11, 0, -90), **M({"lHip": [round(-90 - 25 * t, 1), 0, 4], "lKnee": [round(90 + 10 * t, 1), 0, 0], "rHip": [round(-90 + 45 * t, 1), 0, -4], "rKnee": [round(90 - 88 * t, 1), 0, 0]}, ank(10), arms([6, 0, 16], [0, 0, 0])))
    return k
C["SX-32"] = dict(base="floor", view="side", dur=[0.9, 0.5, 0.9, 0.3], mirror=True, props=["mat", "minibandFeet"], peak=1, keys=[march(0), march(1), march(1), march(0)])

# ---------------- Liegestütz und Stütz am Boden ----------------
def plank(drop=0.0, hand_z=0.46, hand_x=0.256, el_out=6, knees=False, y0=0.45, rx0=69):
    if knees:
        k = K(R(0.3 - 0.13 * drop, 0, rx0 - 8 + 22 * drop), **M({"lHip": [0, 0, 4], "rHip": [0, 0, -4], "lKnee": [95, 0, 0], "rKnee": [95, 0, 0]}, ank(30)))
    else:
        # Zehen bleiben am Boden (Drehpunkt), der Körper senkt sich als Brett ab
        k = K(R(y0, 0, rx0 + 14 * drop), **M(hips([0, 0, 3], 0), ank(round(40 + 10 * drop, 1))))
        k = place(k, "floor", "lToe", y=0.0, z=-0.94)
    k = arm(arm(k, "floor", "l", (0.006, hand_z), el_out), "floor", "r", (0.006, hand_z), el_out)
    return k
# SX-33 Diamant-Liegestütze: Hände eng unter der Brust
def diamond(d):
    k = plank(d); j = k["j"]
    j["lShoulder"][2] = -6; j["rShoulder"][2] = 6
    return k
C["SX-33"] = dict(base="floor", view="three", dur=[1.2, 0.3, 1.0, 0.4], props=["mat"], peak=1, keys=[diamond(0), diamond(1), diamond(1), diamond(0)])
# SX-34 Liegestütze auf den Knien
C["SX-34"] = dict(base="floor", view="side", dur=[1.2, 0.3, 1.0, 0.4], props=["mat"], peak=1, keys=[plank(0, knees=True), plank(1, knees=True), plank(1, knees=True), plank(0, knees=True)])
# SX-35 Spiderman-Liegestütze: unten ein Knie seitlich zum Ellbogen
def spider(t):
    k = plank(t); j = k["j"]
    if t: j["lHip"] = [-100, 40, 80]; j["lKnee"] = [60, 0, 0]
    return k
C["SX-35"] = dict(base="floor", view="three", dur=[1.0, 0.5, 0.9, 0.4], mirror=True, props=["mat"], peak=1, keys=[spider(0), spider(1), spider(1), spider(0)])
# SX-36 Plank Jacks: im hohen Stütz Füße auseinander und zusammen springen
def pj(w):
    k = plank(0); j = k["j"]; j["lHip"] = [0, 0, 3 + w]; j["rHip"] = [0, 0, -3 - w]; return k
C["SX-36"] = dict(base="floor", view="three", dur=0.4, props=["mat"], peak=1, keys=[pj(0), pj(16)])
# SX-37 Up-Downs: Unterarmstütz → Hände nacheinander hoch in den hohen Stütz → zurück
FARMK = K(R(0.28, 0, 82), **M(arms([-82, 0, 6], [-90, 0, 0]), hips([0, 0, 3], 0), ank(30)))
def updown(ph):
    if ph == 0: return copy.deepcopy(FARMK)
    if ph == 2: return plank(0)
    k = K(R(0.36, 0, 76, rz=-5), **M(hips([0, 0, 3], 0), ank(34), {"lShoulder": [-82, 0, 6], "lElbow": [-90, 0, 0]}))
    return arm(k, "floor", "r", (0.006, 0.42))
C["SX-37"] = dict(base="floor", view="three", dur=[0.7, 0.7, 0.7, 0.7], mirror=True, props=["mat"], peak=2, keys=[updown(0), updown(1), updown(2), updown(1)])
# SX-39 Handstand-Liegestütze an der Wand: kopfüber, Füße an der Wand, Kopf Richtung Boden
def hspu2(t):
    best = None
    for i in range(0, 41):
        rx = 180 + i * 0.5
        k = K(R(1.0, 0, rx), **M(arms([-174, 0, 14], [0, 0, 0]), hips([0, 0, 4], 0), ank(10), {"neck": [-20, 0, 0]}))
        k = place(k, "stand", "lHand", y=0.006, z=0.56)
        if t:
            k["root"]["y"] = round(k["root"]["y"] - 0.22, 3)
            k = arm(arm(k, "stand", "l", (0.006, 0.56), 14), "stand", "r", (0.006, 0.56), 14)
        P = pos(k, "stand"); d = abs(max(P["lToe"][2], P["lHeel"][2]) - 0.97)
        if best is None or d < best[0]: best = (d, k)
    return best[1]
C["SX-39"] = dict(base="stand", view="side", dur=[1.4, 0.3, 1.2, 0.5], props=["wall", "mat"], peak=1, keys=[hspu2(0), hspu2(1), hspu2(1), hspu2(0)])
# SX-45 Stütz mit Hüftdrehen: Unterarmstütz, Becken abwechselnd zur Seite drehen
def hipdip(s):
    k = copy.deepcopy(FARMK); k["root"]["x"] = round(0.05 * s, 3)
    k["j"].update({"spine": [0, round(22 * s, 1), 0], "lHip": [0, round(-14 * s, 1), 3], "rHip": [0, round(-14 * s, 1), -3]})
    return k
C["SX-45"] = dict(base="floor", view="three", dur=[0.9, 0.9], props=["mat"], peak=1, keys=[hipdip(1), hipdip(-1)])
# SX-46 Bärenstütz: Vierfüßler, Knie wenige Zentimeter über dem Boden halten
def bear(t):
    k = K(R(0.5, 0, 74), **M(hips([-74, 0, 4], 90), ank(-10 + 20 * t), arms([-74, 0, 6], [0, 0, 0]), {"neck": [-20, 0, 0], "head": [-15, 0, 0]}))
    k = lowest(k, "floor", 0.012 + 0.05 * t); return k
C["SX-46"] = dict(base="floor", view="side", dur=[1.0, 3.0, 1.0, 1.0], props=["mat"], peak=1, keys=[bear(0), bear(1), bear(1), bear(0)])

# ---------------- Kettlebell und Kurzhantel ----------------
def hinge_k(rx=48, a=None, knees=22, z=-0.14):
    r = R(None, z, rx)
    j = M({"lHip": [round(-rx - 2, 1), 0, 6], "rHip": [round(-rx - 2, 1), 0, -6], "lKnee": [knees, 0, 0], "rKnee": [knees, 0, 0]}, a or arms([round(-rx + 4, 1), 0, -4], [0, 0, 0]), {"neck": [-14, 0, 0]})
    flat(j); return K(r, **j)
def standk(a): return K(None, **M(a, {"lHip": [0, 0, 6], "rHip": [0, 0, -6]}))
ONE_UP = {"lShoulder": [-178, 0, 10], "lElbow": [0, 0, 0], "rShoulder": [-10, 0, -28], "rElbow": [-20, 0, 0]}
ONE_RACK = {"lShoulder": [-30, 0, 20], "lElbow": [-150, 0, 0], "rShoulder": [-10, 0, -28], "rElbow": [-20, 0, 0]}
ONE_PULL = {"lShoulder": [-60, 0, 70], "lElbow": [-110, 0, 0], "rShoulder": [-10, 0, -28], "rElbow": [-20, 0, 0]}
def hinge1(rx=46):
    k = hinge_k(rx); k["j"].update({"lShoulder": [round(-rx + 2, 1), 0, -8], "rShoulder": [-20, 0, -30], "rElbow": [-30, 0, 0]}); return k
# SX-47 Kettlebell-Snatch einarmig: aus dem Schwung zwischen den Beinen in einem Zug über Kopf
C["SX-47"] = dict(base="stand", view="side", dur=[0.45, 0.3, 0.9, 0.7], ground=True, mirror=True, props=["kettlebellL"], peak=2, keys=[hinge1(), standk(ONE_PULL), standk(ONE_UP), hinge1(30)])
# SX-48 Kettlebell Clean & Press: Umsetzen in die Ablage, dann über Kopf drücken
C["SX-48"] = dict(base="stand", view="three", dur=[0.5, 0.6, 0.8, 0.8], ground=True, mirror=True, props=["kettlebellL"], peak=2, keys=[hinge1(), standk(ONE_RACK), standk(ONE_UP), standk(ONE_RACK)])
# SX-49 Kettlebell High Pull: aus der Hüfte, Ellbogen hoch und weit
C["SX-49"] = dict(base="stand", view="three", dur=[0.6, 0.4, 0.8, 0.4], ground=True, props=["kettlebell"], peak=1, keys=[
  hinge_k(44, arms([-40, 0, -4], [0, 0, 0])), standk(arms([-50, 0, 72], [-120, 0, 0])), standk(arms([-50, 0, 72], [-120, 0, 0])), hinge_k(44, arms([-40, 0, -4], [0, 0, 0]))])
# Hantel-Stütz (Hände auf den Kurzhanteln)
def dbplank(drop=0.0, row=None):
    k = plank(drop, hand_x=0.2, y0=0.5)
    if row:
        s = row; k["j"][s + "Shoulder"] = [-20, 0, 10 if s == "l" else -10]; k["j"][s + "Elbow"] = [-110, 0, 0]
        k["root"]["rz"] = 4 if s == "l" else -4
    return k
def squatk(a, deep=0.58): return sq(deep, -0.2, 24, a, 0.02)
GRAB = arms([-60, 0, 10], [0, 0, 0])
# SX-50 Devil Press: Stütz auf den Hanteln → Brust ab → Füße zu den Händen → Hanteln in einem Zug über Kopf
C["SX-50"] = dict(base="stand", view="side", dur=[0.6, 0.5, 0.5, 0.8, 0.7], props=["dumbbells"], peak=3, keys=[
  lowest(dbplank(0), "stand"), lowest(dbplank(1), "stand"), lowest(squatk(GRAB, 0.5), "stand"), lowest(K(None, **PRESS), "stand"), lowest(squatk(GRAB, 0.5), "stand")])
# SX-51 Kurzhantel-Snatch einarmig: Hantel vom Boden in einem Zug über Kopf
C["SX-51"] = dict(base="stand", view="side", dur=[0.5, 0.3, 0.9, 0.7], ground=True, mirror=True, props=["dumbbellL"], peak=2, keys=[hinge1(60), standk(ONE_PULL), standk(ONE_UP), hinge1(40)])
# SX-52 Man Maker: Liegestütz → Rudern links/rechts → Füße zu den Händen → Umsetzen → Drücken über Kopf
C["SX-52"] = dict(base="stand", view="three", dur=[0.6, 0.5, 0.5, 0.5, 0.6, 0.6, 0.7], props=["dumbbells"], peak=6, keys=[
  lowest(dbplank(0), "stand"), lowest(dbplank(1), "stand"), lowest(dbplank(0, "l"), "stand"), lowest(dbplank(0, "r"), "stand"), lowest(squatk(GRAB, 0.5), "stand"),
  lowest(squatk(RACK, 0.58), "stand"), lowest(K(None, **PRESS), "stand")])
# SX-53 Kettlebell Halo: Glocke eng um den Kopf führen
HALO = [arms([-60, 0, 10], [-120, 0, 0]), {"lShoulder": [-120, 0, 70], "lElbow": [-120, 0, 0], "rShoulder": [-150, 0, -10], "rElbow": [-120, 0, 0]},
        arms([-150, 0, 50], [-150, 0, 0]), {"lShoulder": [-150, 0, 10], "lElbow": [-120, 0, 0], "rShoulder": [-120, 0, -70], "rElbow": [-120, 0, 0]}]
C["SX-53"] = dict(base="stand", view="three", dur=0.8, ground=True, props=["kettlebell"], peak=2, keys=[standk(h) for h in HALO])
# SX-54 Kettlebell-Windmühle: Glocke oben, Blick zur Glocke, freie Hand gleitet am Bein entlang nach unten
def wind(t):
    j = M({"lHip": [round(-10 * t, 1), 0, round(4 + 6 * t, 1)], "rHip": [round(-40 * t, 1), 0, round(-4 - 6 * t, 1)], "lKnee": [0, 0, 0], "rKnee": [round(10 * t, 1), 0, 0], "lAnkle": [0, 0, 0], "rAnkle": [round(-6 * t, 1), 0, 0]},
          {"spine": [round(22 * t, 1), round(18 * t, 1), round(34 * t, 1)], "chest": [round(10 * t, 1), round(10 * t, 1), round(12 * t, 1)], "lShoulder": [-178, 0, round(10 + 50 * t, 1)], "lElbow": [0, 0, 0],
           "rShoulder": [round(-6 - 10 * t, 1), 0, -6], "rElbow": [0, 0, 0], "neck": [round(-6 * t, 1), round(25 * t, 1), round(-10 * t, 1)]})
    return K(R(None, 0, 0, x=round(0.08 * t, 3), rz=round(6 * t, 1)), **j)
C["SX-54"] = dict(base="stand", view="front", dur=[1.6, 0.6, 1.4, 0.6], ground=True, mirror=True, props=["kettlebellL"], peak=1, keys=[wind(0), wind(1), wind(1), wind(0)])

# ---------------- Sprünge und Ausfallschritte ----------------
# SX-55 Pistol Squat: einbeinig tief, Arme nach vorn als Gegengewicht
C["SX-55"] = dict(base="stand", view="side", dur=[1.6, 0.4, 1.3, 0.4], mirror=True, peak=1, keys=[pistol(0, arms([-80, 0, 8], [0, 0, 0])), pistol(1, arms([-90, 0, 8], [0, 0, 0])), pistol(1, arms([-90, 0, 8], [0, 0, 0])), pistol(0, arms([-80, 0, 8], [0, 0, 0]))])
# SX-56 Hocksprünge: aus der Viertelhocke hoch, Knie zur Brust ziehen
quarter = sq(0.78, -0.12, 14, arms([20, 0, 10], [-10, 0, 0]))
tuck = K(R(0.98, 0, -4), **M(hips([-100, 0, 6], 110), ank(20), arms([-60, 0, 10], [-50, 0, 0])))
C["SX-56"] = dict(base="stand", view="side", dur=[0.5, 0.35, 0.45], peak=2, keys=[stand_k(DOWN), quarter, tuck])
# SX-57 Sprungkniebeuge / Froschsprung: tief, explosiv strecken, Arme schwingen mit
deep = sq(0.52, -0.24, 30, arms([20, 0, 10], [0, 0, 0]))
air57 = K(R(1.12, 0, -4), **M(arms([-170, 0, 20], [0, 0, 0]), hips([0, 0, 4], 0), ank(32)))
C["SX-57"] = dict(base="stand", view="side", dur=[0.7, 0.35, 0.5], peak=2, keys=[stand_k(DOWN), deep, air57])
# SX-58 Eisschnellläufer-Sprünge: seitlich von einem Bein aufs andere, hinteres Bein kreuzt
def skate(s):
    r = R(0.8, 0, 20, x=round(0.32 * s, 3))
    a, b = ("l", "r") if s > 0 else ("r", "l")
    sd = 1 if a == "l" else -1
    j = M(leg(r, a, (0.068, 0.05), 0), {b + "Hip": [24, 0, round(-14 * sd, 1)], b + "Knee": [40, 0, 0], b + "Ankle": [10, 0, 0]},
          {"lShoulder": [round(-50 * sd, 1), 0, 10], "rShoulder": [round(50 * sd, 1), 0, -10], "lElbow": [-30, 0, 0], "rElbow": [-30, 0, 0]})
    return K(r, **j)
skate_air = K(R(1.02, 0, 8), **M(hips([-10, 0, 6], 20), ank(20), arms([0, 0, 10], [-20, 0, 0])))
C["SX-58"] = dict(base="stand", view="front", dur=[0.35, 0.35, 0.35, 0.35], peak=0, keys=[skate(1), skate_air, skate(-1), skate_air])
# SX-59 Squat Jacks: in die breite Hocke springen und wieder zusammen
def sjack(t):
    r = R(0.95 - 0.33 * t, -0.12 * t, 12 * t)
    w = 0.068 if not t else 0.068
    j = M(leg(r, "l", (0.068, 0.04), round(4 + 26 * t, 1)), leg(r, "r", (0.068, 0.04), round(4 + 26 * t, 1)), arms([-20 - 50 * t, 0, 10], [-40 - 40 * t, 0, 0]))
    return K(r, **j)
C["SX-59"] = dict(base="stand", view="front", dur=[0.45, 0.45], peak=1, keys=[sjack(0), sjack(1)])
# SX-60 Sprung-Ausfallschritte: Beine in der Luft wechseln
def lng(y, front="l", back_knee=95, arm_sw=1):
    r = R(y, 0, 4)
    f, b = front, ("r" if front == "l" else "l")
    j = M(leg(r, f, (0.068, 0.36)), {b + "Hip": [24, 0, 4 if b == "l" else -4], b + "Knee": [back_knee, 0, 0], b + "Ankle": [30, 0, 0]},
          {"lShoulder": [round(30 * arm_sw, 1), 0, 8], "rShoulder": [round(-30 * arm_sw, 1), 0, -8], "lElbow": [-30, 0, 0], "rElbow": [-30, 0, 0]})
    return lowest(K(r, **j), "stand", 0.0)
lair = K(R(1.05, 0, 2), **M({"lHip": [-30, 0, 4], "rHip": [10, 0, -4], "lKnee": [40, 0, 0], "rKnee": [50, 0, 0]}, ank(20), arms([0, 0, 8], [-30, 0, 0])))
C["SX-60"] = dict(base="stand", view="side", dur=[0.4, 0.4, 0.4, 0.4], peak=0, keys=[lng(0.6, "l"), lair, lng(0.6, "r", arm_sw=-1), lair])
# SX-61 Ausfallschritte im Wechsel (ohne Stütze): Schritt nach vorn, hinteres Knie Richtung Boden, zurück
def lunge_st(t):
    if not t: return stand_k(arms([-6, 0, 20], [-90, 0, 0]))
    return lng(0.58, "l", 90, 0)
C["SX-61"] = dict(base="stand", view="side", dur=[0.9, 0.4, 0.9, 0.4], ground=True, mirror=True, peak=1, keys=[lunge_st(0), lunge_st(1), lunge_st(1), lunge_st(0)])

# ---------------- Pezziball ----------------
BALL_R = 0.32
# SX-40 Stir the Pot: Unterarme auf dem Ball, Brett halten, kleine Kreise
def potk(dx, dz):
    best = None
    for i in range(0, 60):
        rx = 40 + i
        k = K(R(0.62, 0, rx), **M(arms([round(-rx - 10, 1), 0, 8], [-95, 0, 0]), hips([0, 0, 3], 0), ank(round(40 + (rx - 66), 1))))
        k = place(k, "floor", "lElbow", y=0.66, z=0.42)
        P = pos(k, "floor"); mn = min(P[x][1] for x in ("lToe", "rToe"))
        if best is None or abs(mn) < best[0]: best = (abs(mn), k)
    k = best[1]; k["root"]["x"] = round(dx, 3); k["root"]["z"] = round(k["root"]["z"] + dz, 3)
    return k
C["SX-40"] = dict(base="floor", view="three", dur=0.7, props=["mat", "ballArms"], peak=0, keys=[potk(0.05, 0), potk(0, 0.05), potk(-0.05, 0), potk(0, -0.05)])
# SX-41 Crunch auf dem Pezziball: Ball unter dem unteren Rücken, Oberkörper einrollen
def bcrunch(t):
    r = R(0.62, 0, -60 - 10 * t)
    j = M(leg(r, "l", (0.07, 0.45), 6), leg(r, "r", (0.07, 0.45), 6), {"spine": [round(-20 + 45 * t, 1), 0, 0], "chest": [round(-10 + 25 * t, 1), 0, 0]}, arms([-60, 0, 60], [-140, 0, 0]))
    return K(r, **j)
C["SX-41"] = dict(base="stand", view="side", dur=[1.0, 0.4, 1.2, 0.4], props=["mat", "ballBack"], peak=1, keys=[bcrunch(0), bcrunch(1), bcrunch(1), bcrunch(0)])
# SX-42 Jackknife auf dem Pezziball: Schienbeine auf dem Ball, Knie zur Brust rollen
def bjack(t):
    if not t:
        k = K(R(0.62, 0, 90), **M(hips([0, 0, 3], 0), ank(0)))
    else:
        k = K(R(0.78, 0, 112), **M(hips([-108, 0, 3], 118), ank(30)))
    return arm(arm(k, "floor", "l", (0.006, 0.42 if not t else 0.3)), "floor", "r", (0.006, 0.42 if not t else 0.3))
C["SX-42"] = dict(base="floor", view="side", dur=[0.9, 0.4, 0.9, 0.4], props=["mat", "ballShins"], peak=1, keys=[bjack(0), bjack(1), bjack(1), bjack(0)])
# SX-43 Pike auf dem Pezziball: Hüfte nach oben, Ball rollt zu den Fußspitzen
def bpike(t):
    if not t: return bjack(0)
    k = K(R(1.05, 0, 150), **M(hips([-100, 0, 3], 0), ank(30), {"neck": [10, 0, 0]}))
    return arm(arm(k, "floor", "l", (0.006, 0.34)), "floor", "r", (0.006, 0.34))
C["SX-43"] = dict(base="floor", view="side", dur=[1.0, 0.4, 1.0, 0.4], props=["mat", "ballShins"], peak=1, keys=[bpike(0), bpike(1), bpike(1), bpike(0)])
# SX-44 Rollout auf dem Pezziball: kniend, Unterarme auf dem Ball, nach vorn rollen
def broll(t):
    rx = 30 + 38 * t
    k = K(R(0.5, 0, rx), **M({"lHip": [round(-rx + 6, 1), 0, 4], "rHip": [round(-rx + 6, 1), 0, -4], "lKnee": [95, 0, 0], "rKnee": [95, 0, 0]}, ank(30), arms([round(-80 - 60 * t, 1), 0, 8], [round(-95 + 55 * t, 1), 0, 0])))
    k = lowest(k, "floor", 0.012); return k
C["SX-44"] = dict(base="floor", view="side", dur=[1.4, 0.4, 1.2, 0.4], props=["mat", "ballArms"], peak=1, keys=[broll(0), broll(1), broll(1), broll(0)])

# ---------------- Mobility, Dehnen, Rumpf am Boden ----------------
SUP = {"y": 0.11, "rx": -90}
# SX-63 Figur-4 im Liegen: Knöchel aufs Gegenknie, Oberschenkel zur Brust ziehen
def fig4(t):
    r = dict(SUP)
    if t: left = {"lHip": [-105, 0, 4], "lKnee": [92, 0, 0], "lAnkle": [10, 0, 0]}
    else: left = leg(r, "l", (0.07, 0.36), 4)
    hip = left["lHip"][0]
    rh, rk = ([-150, 30, -10], 100) if t else ([-120, 60, -50], 95)
    return K(r, **M(left, {"rHip": rh, "rKnee": [rk, 0, 0], "rAnkle": [0, 0, 0]},
                      arms([round(-60 - 20 * t, 1), 0, 20], [round(-60 - 20 * t, 1), 0, 0]), {"neck": [round(10 * t, 1), 0, 0]}))
C["SX-63"] = dict(base="floor", view="three", dur=[2.0, 4.0, 2.0], mirror=True, props=["mat"], peak=1, keys=[fig4(0), fig4(1), fig4(0)])
# SX-64 Hüft-Flugzeug: Standwaage, Becken öffnen und schließen
def airplane(t):
    r = R(0.9, 0.1, 72, ry=round(-38 * t, 1))
    j = M(leg(r, "l", (0.068, 0.02)), {"rHip": [round(-72 + 80, 1), 0, -4], "rKnee": [10, 0, 0], "rAnkle": [10, 0, 0]}, {"lShoulder": [-72, 0, 10], "rShoulder": [round(-72 + 20 * t, 1), 0, round(-10 - 60 * t, 1)], "lElbow": [0, 0, 0], "rElbow": [0, 0, 0]})
    return K(r, **j)
C["SX-64"] = dict(base="stand", view="three", dur=[1.6, 0.6, 1.6, 0.6], ground=True, mirror=True, peak=1, keys=[airplane(0), airplane(1), airplane(1), airplane(0)])
# SX-65 Echse: tiefer Ausfallschritt, Hände innen neben dem vorderen Fuß, hinteres Knie ab
def lizard(t):
    r = R(0.42 - 0.08 * t, 0, 60)
    j = M(leg(r, "l", (0.068, 0.5), 18), {"rHip": [round(-60 + 70, 1), 0, -4], "rKnee": [round(30 - 20 * t, 1), 0, 0], "rAnkle": [40, 0, 0]})
    k = K(r, **j)
    k = arm(arm(k, "stand", "l", (0.006, 0.42), 2), "stand", "r", (0.006, 0.42), 2)
    if t: k["j"]["lElbow"][0] = -60; k["j"]["rElbow"][0] = -60
    return lowest(k, "stand", 0.0)
C["SX-65"] = dict(base="stand", view="three", dur=[2.0, 4.0, 2.0], mirror=True, props=["mat"], peak=1, keys=[lizard(0), lizard(1), lizard(0)])
# SX-66 Hüft-Kreise im Stand (CARs): Knie vorn hoch, zur Seite öffnen, nach hinten führen, absetzen
CAR = [{"lHip": [-90, 0, 4], "lKnee": [90, 0, 0]}, {"lHip": [-70, -30, 60], "lKnee": [90, 0, 0]}, {"lHip": [-10, -40, 55], "lKnee": [95, 0, 0]}, {"lHip": [5, 0, 10], "lKnee": [80, 0, 0]}]
C["SX-66"] = dict(base="stand", view="three", dur=[1.2, 1.2, 1.2, 1.2], ground=True, mirror=True, peak=1, keys=[K(None, **M(c, {"lAnkle": [10, 0, 0]}, arms([-10, 0, 30], [-90, 0, 0]))) for c in CAR])
# SX-67 Faden einfädeln (Vierfüßler): Arm unter dem Körper durch, dann zur Decke öffnen
def thr(t):
    j = M({"chest": [0, round(-35 + 80 * t, 1), 0], "spine": [0, round(-20 + 45 * t, 1), 0], "neck": [0, round(-20 + 40 * t, 1), 0]},
          {"lShoulder": ([-70, 0, -60] if t == 0 else [-60, 0, 100]), "lElbow": [-6, 0, 0]})
    return K(None, **j)
C["SX-67"] = dict(base="quad", view="three", dur=[2.0, 2.0, 2.0, 1.0], mirror=True, props=["mat"], peak=1, keys=[thr(0), thr(1), thr(1), thr(0)])
# SX-68 Jefferson Curl (leicht): Wirbel für Wirbel abrollen, Gewicht hängt nah an den Beinen
def jeff(t): return K(R(None, -0.06 * t, round(35 * t, 1)), **M({"neck": [round(35 * t, 1), 0, 0], "chest": [round(40 * t, 1), 0, 0], "spine": [round(35 * t, 1), 0, 0], "lHip": [round(-35 * t, 1), 0, 4], "rHip": [round(-35 * t, 1), 0, -4], "lAnkle": [0, 0, 0], "rAnkle": [0, 0, 0]}, arms([round(-6 - 105 * t, 1), 0, -4], [0, 0, 0])))
C["SX-68"] = dict(base="stand", view="side", dur=[3.0, 1.0, 3.0, 1.0], ground=True, props=["dumbbells"], peak=1, keys=[jeff(0), jeff(1), jeff(1), jeff(0)])
# SX-69 Copenhagen-Seitstütz: Unterarmstütz seitlich, oberes Bein auf der Bank, Becken heben
def cph(t):
    best = None
    for i in range(0, 81):
        rz = -110 + i * 0.5
        k = K(R(0.4, 0, 0, rz=rz), **M({"lHip": [0, 0, round(-14 + 20 * t, 1)], "rHip": [0, 0, 2], "lKnee": [0, 0, 0], "rKnee": [0, 0, 0], "spine": [0, 0, round(6 * t, 1)]},
            {"lShoulder": [0, 0, round(-rz, 1)], "lElbow": [-90, 0, 0], "rShoulder": [12, 0, -38], "rElbow": [0, 0, 100]}))
        k = place(k, "floor", "lElbow", y=0.03)
        P = pos(k, "floor"); target = 0.53 if t else 0.5
        d = abs(P["rAnkle"][1] - target)
        if best is None or d < best[0]: best = (d, k)
    k = best[1]; P = pos(k, "floor")
    return place(k, "floor", "rAnkle", x=-0.82)
C["SX-69"] = dict(base="floor", view="front", dur=[1.2, 2.0, 1.2, 0.6], mirror=True, props=["benchSide", "mat"], peak=1, keys=[cph(0), cph(1), cph(1), cph(0)])
# SX-70 Dragon-Flag-Negativ: auf der Bank, Körper senkrecht hoch, langsam als Brett absenken
def dragon(t):
    rx = -172 + 70 * t
    k = K(R(0.9, 0, rx), **M(arms([-150, 0, 30], [-30, 0, 0]), hips([0, 0, 3], 0), ank(20), {"neck": [20, 0, 0]}))
    return place(k, "floor", "lShoulder", y=0.53, z=-0.42)
C["SX-70"] = dict(base="floor", view="side", dur=[3.5, 0.6, 1.4, 0.6], props=["bench"], peak=1, keys=[dragon(0), dragon(1), dragon(1), dragon(0)])
# SX-71 L-Sitz: Hände neben der Hüfte, Gesäß und Beine vom Boden heben
def lsit(t):
    k = K(R(0.13 + 0.1 * t, 0, -6), **M(hips([-90, 0, 4], 0), ank(20), arms([0, 0, 12], [0, 0, 0]), {"lClav": [0, 0, round(-8 * t, 1)], "rClav": [0, 0, round(8 * t, 1)], "spine": [12, 0, 0]}))
    return place(k, "stand", "lHand", y=0.012)
C["SX-71"] = dict(base="stand", view="side", dur=[1.0, 3.0, 1.0, 1.0], props=["mat"], peak=1, keys=[lsit(0), lsit(1), lsit(1), lsit(0)])
# SX-72 Hollow-Superman-Rolle: Hohlkörper → über die Seite → Superman → zurück
hollow = K(R(0.14, 0, -90), **M(hips([-22, 0, 3], 0), ank(20), arms([-170, 0, 6], [0, 0, 0]), {"spine": [12, 0, 0], "neck": [14, 0, 0]}))
sideroll = K(R(0.27, 0, 0, ry=-90, rz=90), **M(hips([-10, 0, 3], 0), ank(20), arms([-170, 0, 6], [0, 0, 0])))
superman = K(R(0.14, 0, 90, ry=180), **M(hips([18, 0, 3], 0), ank(20), arms([-170, 0, 6], [0, 0, 0]), {"spine": [-14, 0, 0], "neck": [-14, 0, 0]}))
C["SX-72"] = dict(base="floor", view="three", dur=[1.2, 0.9, 1.2, 0.9], props=["mat"], peak=2, keys=[hollow, sideroll, superman, sideroll])
# SX-73 Kniender Crunch mit Band: Band oben verankert, Hände am Kopf, Oberkörper einrollen
C["SX-73"] = dict(base="stand", view="side", dur=[1.0, 0.5, 1.2, 0.4], props=["mat", "anchorHigh"], peak=1, keys=[
  kneel(4, arms([-150, 0, 30], [-120, 0, 0])), kneel(42, M(arms([-110, 0, 30], [-120, 0, 0]), {"spine": [30, 0, 0], "chest": [20, 0, 0]})),
  kneel(42, M(arms([-110, 0, 30], [-120, 0, 0]), {"spine": [30, 0, 0], "chest": [20, 0, 0]})), kneel(4, arms([-150, 0, 30], [-120, 0, 0]))])
# SX-74 Taubenhaltung: vorderes Bein quer gebeugt, hinteres lang, Oberkörper sinkt nach vorn
def pigeon(t):
    rx = 10 + 50 * t
    lh, lk, y = ([-70, -15, 90], 135, 0.18) if t else ([-40, -15, 70], 150, 0.26)
    k = K(R(y, 0, rx), **M({"lHip": lh, "lKnee": [lk, 0, 0], "lAnkle": [0, 0, 0], "rHip": [round(85 - rx, 1), 0, -4], "rKnee": [0, 0, 0], "rAnkle": [70, 0, 0]},
          arms([round(-20 - 50 * t, 1), 0, 14], [round(-10 - 60 * t, 1), 0, 0])))
    return k
C["SX-74"] = dict(base="floor", view="three", dur=[2.0, 4.0, 2.0], mirror=True, props=["mat"], peak=1, keys=[pigeon(0), pigeon(1), pigeon(0)])
# SX-75 Beinrückseite mit Band (Rückenlage): Band um den Fuß, gestrecktes Bein nach oben ziehen
def hamband(t): return K(SUP, **M({"lHip": [round(-55 - 30 * t, 1), 0, 4], "lKnee": [0, 0, 0], "lAnkle": [10, 0, 0], "rHip": [0, 0, -4], "rKnee": [0, 0, 0], "rAnkle": [10, 0, 0]}, arms([round(-60 - 10 * t, 1), 0, 14], [-50, 0, 0])))
C["SX-75"] = dict(base="floor", view="side", dur=[2.0, 4.0, 2.0], mirror=True, props=["mat", "bandFootL"], peak=1, keys=[hamband(0), hamband(1), hamband(0)])
# SX-76 Lat-Dehnung an der Bank: kniend, Ellbogen auf der Bank, Hüfte zu den Fersen, Brust sinkt
def latb(t):
    k = K(R(0.42, -0.1 * t, round(70 + 25 * t, 1)), **M({"lHip": [round(-80 - 40 * t, 1), 0, 6], "rHip": [round(-80 - 40 * t, 1), 0, -6], "lKnee": [round(100 + 25 * t, 1), 0, 0], "rKnee": [round(100 + 25 * t, 1), 0, 0]}, ank(60), {"neck": [-10, 0, 0]}))
    k = lowest(k, "floor", 0.012)
    k = arm(arm(k, "floor", "l", (0.48, 0.6), 14), "floor", "r", (0.48, 0.6), 14)
    return k
C["SX-76"] = dict(base="floor", view="side", dur=[2.0, 4.0, 2.0], props=["mat", "benchFront"], peak=1, keys=[latb(0), latb(1), latb(0)])
# SX-77 Fahrrad-Crunch: Ellbogen zum Gegenknie, anderes Bein lang
def bike_c(s):
    a, b = ("l", "r") if s > 0 else ("r", "l")
    j = M({a + "Hip": [-100, 0, 4 if a == "l" else -4], a + "Knee": [100, 0, 0], b + "Hip": [-28, 0, 4 if b == "l" else -4], b + "Knee": [4, 0, 0]}, ank(20),
          arms([-150, 0, 70], [-150, 0, 0]), {"spine": [26, round(-24 * s, 1), 0], "chest": [10, round(-10 * s, 1), 0], "neck": [14, 0, 0]})
    return K(SUP, **j)
C["SX-77"] = dict(base="floor", view="three", dur=[0.9, 0.9], props=["mat"], peak=0, keys=[bike_c(1), bike_c(-1)])
# SX-78 Hip Thrust (Maschine/Bank): Schulterblätter an der Lehne, Becken bis zur Linie heben
def thrust(t):
    best = None
    for i in range(0, 50):
        rx = -55 - i * 1.0
        r = R(0.3 + 0.2 * t, 0.0, rx)
        k = K(r, **M(leg(r, "l", (0.07, 0.42), 6), leg(r, "r", (0.07, 0.42), 6), arms([-20, 0, 40], [-90, 0, 0]), {"neck": [10, 0, 0]}))
        P = pos(k, "floor"); d = abs(P["lShoulder"][1] - 0.5) + abs(P["lShoulder"][2] + 0.38)
        if best is None or d < best[0]: best = (d, k)
    return best[1]
C["SX-78"] = dict(base="floor", view="side", dur=[1.0, 0.6, 1.2, 0.4], props=["benchBack"], peak=1, keys=[thrust(0), thrust(1), thrust(1), thrust(0)])
# SX-79 Wadenheben einbeinig auf der Stufe: Ballen auf der Kante, ganz hoch, unten dehnen
def calf1(t):
    r = R(1.0 + 0.09 * t, 0.42, 2)
    j = M({"lHip": [0, 0, 4], "lKnee": [2, 0, 0], "lAnkle": [round(20 - 45 * t, 1), 0, 0], "rHip": [10, 0, -4], "rKnee": [70, 0, 0], "rAnkle": [20, 0, 0]}, arms([-10, 0, 30], [-90, 0, 0]))
    k = K(r, **j)
    return place(k, "stand", "lToe", y=0.335, z=0.6)
C["SX-79"] = dict(base="stand", view="side", dur=[1.0, 0.6, 1.4, 0.6], mirror=True, props=["step"], peak=1, keys=[calf1(0), calf1(1), calf1(1), calf1(0)])
# SX-80 BikeErg: aufrecht treten, Hände am Lenker
def pedal(a):
    ang = math.radians(a); cz, cy, rad = 0.36, 0.3, 0.17
    r = R(0.98, 0.0, 14)
    ja = (cy + rad * math.sin(ang), cz + rad * math.cos(ang)); jb = (cy - rad * math.sin(ang), cz - rad * math.cos(ang))
    k = K(r, **M(leg(r, "l", ja, 4), leg(r, "r", jb, 4)))
    return arm(arm(k, "stand", "l", (1.12, 0.48), 12), "stand", "r", (1.12, 0.48), 12)
C["SX-80"] = dict(base="stand", view="side", dur=0.22, props=["bike"], peak=0, keys=[pedal(a) for a in (90, 0, -90, 180)])
# SX-81 Crosstrainer: gleitende Schritte, Arme schieben und ziehen im Wechsel
def ell(s):
    r = R(1.08, 0, 4)
    j = M(leg(r, "l", (0.3 + 0.06 * s, 0.22 * s)), leg(r, "r", (0.3 - 0.06 * s, -0.22 * s)),
          {"lShoulder": [round(-40 + 25 * s, 1), 0, 10], "rShoulder": [round(-40 - 25 * s, 1), 0, -10], "lElbow": [round(-70 - 20 * s, 1), 0, 0], "rElbow": [round(-70 + 20 * s, 1), 0, 0]})
    return K(r, **j)
C["SX-81"] = dict(base="stand", view="three", dur=[0.55, 0.55], props=["crosstrainer"], peak=0, keys=[ell(1), ell(-1)])
# SX-82 Kobra: Becken am Boden, Brust mit gestreckten Armen heben
def cobra(t):
    k = K(R(0.11, 0, 90), **M(hips([0, 0, 4], 0), ank(80), {"spine": [round(-8 - 30 * t, 1), 0, 0], "chest": [round(-6 - 22 * t, 1), 0, 0], "neck": [round(-8 * t, 1), 0, 0]}))
    hz = pos(k, "floor")["lShoulder"][2] - 0.05
    return arm(arm(k, "floor", "l", (0.006, hz), 14), "floor", "r", (0.006, hz), 14)
C["SX-82"] = dict(base="floor", view="side", dur=[2.0, 4.0, 2.0], props=["mat"], peak=1, keys=[cobra(0), cobra(1), cobra(0)])
# SX-83 Froschhaltung: Knie weit auseinander, Hüfte langsam nach hinten
def frog(t):
    k = K(R(0.36, round(-0.08 * t, 3), round(80 + 10 * t, 1)), **M({"lHip": [round(-80 - 12 * t, 1), -60, 62], "rHip": [round(-80 - 12 * t, 1), 60, -62], "lKnee": [90, 0, 0], "rKnee": [90, 0, 0]}, ank(0), arms([-80, 0, 8], [-80, 0, 0]), {"neck": [-15, 0, 0]}))
    return lowest(k, "floor", 0.012)
C["SX-83"] = dict(base="floor", view="three", dur=[2.0, 4.0, 2.0], props=["mat"], peak=1, keys=[frog(0), frog(1), frog(0)])
# SX-84 Seitstütz mit Füßen in den Schlaufen, Becken heben
def tside(t):
    best = None
    for i in range(0, 81):
        rz = -110 + i * 0.5
        k = K(R(0.4, 0, 0, rz=rz), **M({"lHip": [0, 0, 0], "rHip": [0, 0, 0], "lKnee": [0, 0, 0], "rKnee": [0, 0, 0], "spine": [0, 0, round(6 * t, 1)]},
            {"lShoulder": [0, 0, round(-rz, 1)], "lElbow": [-90, 0, 0], "rShoulder": [12, 0, -38], "rElbow": [0, 0, 100]}))
        k = place(k, "floor", "lElbow", y=0.03)
        P = pos(k, "floor"); target = 0.5 if t else 0.42
        d = abs((P["rAnkle"][1] + P["lAnkle"][1]) / 2 - target) + (1 if min(v[1] for v in P.values()) < -0.01 else 0)
        if best is None or d < best[0]: best = (d, k)
    return place(best[1], "floor", "rAnkle", x=-1.05)
C["SX-84"] = dict(base="floor", view="front", dur=[1.0, 0.4, 1.0, 0.4], mirror=True, props=["mat", "strapsFeetSide"], peak=1, keys=[tside(0), tside(1), tside(1), tside(0)])
# SX-85 Dead Bug mit Kurzhantel: wie GX-14, aber mit Hanteln in den Händen
import floor as _floor
_g14 = _floor.C["GX-14"]
C["SX-85"] = dict(base=_g14["base"], view=_g14["view"], dur=_g14["dur"], mirror=True, props=["mat", "dumbbells"], peak=_g14["peak"], keys=[copy.deepcopy(_g14["keys"][i]) for i in _g14["rep"]])
# SX-86 Pallof Press: Band seitlich auf Brusthöhe verankert, Hände vor der Brust nach vorn drücken, nicht mitdrehen
def pallof(t):
    j = M({"lHip": [-14, 0, 8], "rHip": [-14, 0, -8], "lKnee": [14, 0, 0], "rKnee": [14, 0, 0], "lAnkle": [0, 0, 0], "rAnkle": [0, 0, 0]},
          arms([round(-40 - 45 * t, 1), 0, round(-12 + 4 * t, 1)], [round(-110 + 105 * t, 1), 0, 0]))
    return K(R(None, 0, 4), **j)
C["SX-86"] = dict(base="stand", view="three", dur=[1.0, 2.0, 1.0, 0.6], ground=True, mirror=True, props=["anchorSide"], peak=1, keys=[pallof(0), pallof(1), pallof(1), pallof(0)])
# SX-87 Reverse Crunch auf der Bank: Rückenlage auf der Bank, Hände am Bankende, Knie zur Brust und Becken einrollen
_g13 = _floor.C["GX-13"]
def _onbench(k):
    k = copy.deepcopy(k); k.setdefault("root", {}); y = k["root"].get("y", 0.11); k["root"]["y"] = round(y + 0.45, 3); k["root"]["z"] = 0.22
    k["j"]["lShoulder"] = [-170, 0, 14]; k["j"]["rShoulder"] = [-170, 0, -14]; k["j"]["lElbow"] = [-20, 0, 0]; k["j"]["rElbow"] = [-20, 0, 0]
    return k
C["SX-87"] = dict(base="floor", view="side", dur=_g13["dur"], props=["bench"], peak=_g13["peak"], keys=[_onbench(_g13["keys"][i]) for i in _g13["rep"]])

# SX-88 Seitlicher Crunch: wie Crunch (GX-10), oben mit Drehung zur Seite
_g10 = _floor.C["GX-10"]
def _twist(k, deg):
    k = copy.deepcopy(k); k.setdefault("j", {}); sp = k["j"].get("spine", [0, 0, 0]); k["j"]["spine"] = [sp[0], deg, sp[2]]; return k
C["SX-88"] = dict(base="floor", view="three", dur=_g10["dur"], mirror=True, props=["mat"], peak=_g10["peak"], keys=[_twist(_g10["keys"][i], 28 if i == 1 else 0) for i in _g10["rep"]])
# SX-89/90/91 Faszienrolle einbeinig: wie GX-34/35/38, das freie Bein liegt nicht auf der Rolle
def _oneleg(cid, rh, rk):
    g = _floor.C[cid]
    def f(k):
        k = copy.deepcopy(k); k.setdefault("j", {}); k["j"]["rHip"] = list(rh); k["j"]["rKnee"] = [rk, 0, 0]; return k
    return dict(base=g["base"], view=g["view"], dur=g["dur"], mirror=True, props=g["props"], peak=g["peak"], keys=[f(g["keys"][i]) for i in g["rep"]])
C["SX-89"] = _oneleg("GX-34", [-30, 0, -14], 70)
C["SX-90"] = _oneleg("GX-35", [-105, 0, -6], 110)
C["SX-91"] = _oneleg("GX-38", [-95, 50, -45], 95)
