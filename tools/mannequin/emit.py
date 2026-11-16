import sys, json; sys.path.insert(0, "tools/mannequin")
import floor
NAMES = {"GX-10":"Crunch","GX-11":"Beinheben liegend","GX-12":"Flutter Kicks / Scheren","GX-13":"Reverse Crunch","GX-14":"Dead Bug (Seiten im Wechsel)",
 "GX-15":"Crunch mit senkrechten Beinen","GX-16":"Hollow → V-Up","GX-17":"Russian Twist","GX-18":"Knie-Tucks im Sitzen / L-Sitz","GX-19":"Unterarmstütz mit Body Saw",
 "GX-20":"Unterarmstütz mit Armstrecken","GX-21":"Hoher Stütz: Knie zur Brust","GX-22":"Spiderman-Stütz","GX-23":"Hoher Stütz → Pike / Herabschauender Hund",
 "GX-24":"Seitstütz mit Hüftheben","GX-25":"Seitstütz mit Beinheben","GX-26":"Scheibenwischer","GX-27":"Liegende Drehdehnung","GX-28":"Vierfüßler → Kindhaltung",
 "GX-30":"Kniender Ausfallschritt (Hüftbeuger)","GX-31":"Grätsche & Pancake","GX-32":"Schmetterling","GX-33":"Happy Baby","GX-34":"Faszienrolle Oberschenkel",
 "GX-35":"Faszienrolle Waden","GX-36":"Faszienrolle oberer Rücken","GX-37":"Brustwirbelsäule über die Rolle","GX-38":"Faszienrolle Gesäß","GX-39":"TRX-Rudern",
 "GX-40":"TRX-Brustdrücken","GX-41":"TRX: Knie zur Brust (Füße in den Schlaufen)","GX-42":"TRX-Pike","GX-43":"TRX-Unterarmstütz","GX-44":"Liegestütz"}
def num(v):
    v = float(v); v = round(v, 3) if abs(v) < 3 else round(v, 1)
    return str(int(v)) if v == int(v) else str(v)
def key_ts(k):
    parts = []
    if "root" in k and k["root"]:
        parts.append("root: { " + ", ".join(f"{a}: {num(b)}" for a, b in k["root"].items()) + " }")
    if "j" in k and k["j"]:
        parts.append("j: { " + ", ".join(f"{a}: [{', '.join(num(x) for x in b)}]" for a, b in k["j"].items()) + " }")
    return "{ " + ", ".join(parts) + " }" if parts else "{}"
out = ["// Boden-, Matten-, Faszienrollen- und TRX-Clips für die neuen Studio-Übungen (Runde 16.11.).",
       "// Posen per Vorwärtskinematik der Figur geprüft (Hände/Füße am Boden, nichts im Boden); Gelenkwinkel in Grad wie in clips.ts.",
       'import type { Clip } from "./clips";', 'import type { PoseKey } from "./pose";', ""]
body = []
for cid, c in floor.C.items():
    keys = c["keys"]; rep = c.get("rep", list(range(len(keys))))
    consts = []
    for i, k in enumerate(keys):
        nm = f"{cid.replace('-','').lower()}{'abcdefgh'[i]}"
        out.append(f"const {nm}: PoseKey = {key_ts(k)};")
        consts.append(nm)
    dur = c["dur"]; dur_ts = f"[{', '.join(num(d) for d in dur)}]" if isinstance(dur, list) else num(dur)
    extra = []
    if c.get("mirror"): extra.append("mirror: true")
    if c.get("ground"): extra.append("ground: true")
    if c.get("props"): extra.append("props: [" + ", ".join(json.dumps(p) for p in c["props"]) + "]")
    peak = c.get("peak", 1)
    body.append(f'  // {NAMES.get(cid, cid)}\n  "{cid}": {{ base: "{c["base"]}", view: "{c["view"]}", dur: {dur_ts}, peak: {peak}{", " + ", ".join(extra) if extra else ""}, keys: [{", ".join(consts[i] for i in rep)}] }},')
out.append("")
out.append("export const FLOOR_CLIPS: Record<string, Clip> = {")
out += body
out.append("};")
open("src/components/mannequin/clips-floor.ts", "w").write("\n".join(out) + "\n")
print(len(floor.C), "clips")
