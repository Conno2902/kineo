# Schreibt src/components/mannequin/clips-studio.ts aus office.py (Aufruf aus dem App-Ordner).
import sys, json; sys.path.insert(0, "tools/mannequin")
import studio as office
def num(v):
    v = float(v); v = round(v, 3) if abs(v) < 3 else round(v, 1)
    return str(int(v)) if v == int(v) else str(v)
def key_ts(k):
    parts = []
    if k.get("root"): parts.append("root: { " + ", ".join(f"{a}: {num(b)}" for a, b in k["root"].items()) + " }")
    if k.get("j"): parts.append("j: { " + ", ".join(f"{a}: [{', '.join(num(x) for x in b)}]" for a, b in k["j"].items()) + " }")
    return "{ " + ", ".join(parts) + " }" if parts else "{}"
out = ["// Eigene Bewegungs-Clips für Studio-Übungen, die bisher eine fremde Bewegung, ein falsches Hilfsmittel oder eine falsche Haltung zeigten (Welle 13).",
       "// Erzeugt aus tools/mannequin/studio.py (Vorwärts-/Rückwärtskinematik: Hände und Füße auf Tisch, Stuhl, Stufe oder Boden).",
       'import type { Clip } from "./clips";', 'import type { PoseKey } from "./pose";', ""]
body = []
for cid, c in office.C.items():
    names = []
    for i, k in enumerate(c["keys"]):
        nm = f"s{cid[3:]}{'abcdefgh'[i]}"; out.append(f"const {nm}: PoseKey = {key_ts(k)};"); names.append(nm)
    dur = c["dur"]; dur_ts = f"[{', '.join(num(d) for d in dur)}]" if isinstance(dur, list) else num(dur)
    extra = []
    if c.get("mirror"): extra.append("mirror: true")
    if c.get("ground"): extra.append("ground: true")
    if c.get("props"): extra.append("props: [" + ", ".join(json.dumps(p) for p in c["props"]) + "]")
    body.append(f'  "{cid}": {{ base: "{c["base"]}", view: "{c["view"]}", dur: {dur_ts}, peak: {c.get("peak", 1)}{", " + ", ".join(extra) if extra else ""}, keys: [{", ".join(names)}] }},')
out += ["", "export const STUDIO_CLIPS: Record<string, Clip> = {"] + body + ["};", ""]
open("src/components/mannequin/clips-studio.ts", "w").write("\n".join(out))
print(len(body), "Clips")
