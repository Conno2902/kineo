// Welle 12 – Was die Büro-Fotos tatsächlich zeigen (Bildprüfung 24.11.2026, je Übung Start- und Endbild angesehen).
// Grundlage für qa/visual-check.ts (findet falsche Zuordnungen) und für die Bühne: Ein Foto wird nur gezeigt, wenn es zur
// verlangten Position passt und keinen Fehler hat – sonst übernimmt die 3D-Figur (die sich auch hinsetzen kann).
import type { Equip, Pos } from "./movelet";

export interface PhotoMeta {
  /** Position auf dem Foto */
  pos: Pos;
  /** sichtbare Hilfsmittel/Stützen */
  props: Equip[];
  /** Start- und Endbild unterscheiden sich sichtbar (sonst ist die Bewegung auf dem Foto nicht erkennbar) */
  distinct: boolean;
  /** Welche Körperseite das Foto zeigt (einseitige Übungen); fehlt = nicht eindeutig erkennbar */
  side?: "links" | "rechts";
  /** Fehler im Bild – solange gesetzt, zeigt die App die 3D-Figur und das Foto steht auf der Neuaufnahme-Liste */
  issue?: string;
}

const m = (pos: Pos, props: Equip[] = [], distinct = true, extra: Partial<PhotoMeta> = {}): PhotoMeta => ({ pos, props, distinct, ...extra });

export const PHOTO_META: Record<string, PhotoMeta> = {
  "EX-001": m("St"), "EX-002": m("St"), "EX-003": m("St", ["tisch"]), "EX-004": m("St"), "EX-005": m("St"),
  /* Welle 15: gemessen (tools/photo-motion.py) – bei diesen Übungen ist die Bewegung im Bild nicht sichtbar,
     die Bühne zeigt deshalb ein ruhiges Bild statt einer Blendung ohne Unterschied. */
  "EX-006": m("St", [], false),
  "EX-007": m("S", ["stuhl"]),
  "EX-008": m("St"), "EX-009": m("S", [], false), "EX-010": m("S", [], true, { side: "links" }), "EX-011": m("S"), "EX-012": m("S", [], false),
  "EX-013": m("S", [], false), "EX-014": m("S", [], false),
  "EX-015": m("St", ["wand"]),
  "EX-016": m("S"), "EX-017": m("St", [], true, { side: "links" }), "EX-018": m("S"), "EX-019": m("S"), "EX-020": m("S"),
  "EX-021": m("St", [], true, { side: "rechts" }), "EX-022": m("St", ["wand"]), "EX-023": m("St", ["wand"]), "EX-024": m("S", ["band"]),
  "EX-025": m("St", ["band"]),
  "EX-026": m("St", ["band"]),
  "EX-027": m("St", ["hantel"]), "EX-028": m("St", ["hantel"]), "EX-029": m("St", ["tisch"]), "EX-030": m("S", ["stuhl"]), "EX-031": m("St"),
  "EX-032": m("S"), "EX-033": m("St", ["tisch"]), "EX-034": m("S", ["stuhl"]), "EX-035": m("St"), "EX-036": m("S"), "EX-037": m("S", [], false),
  "EX-038": m("S"), "EX-039": m("S", [], true, { side: "rechts" }), "EX-040": m("S"), "EX-041": m("St", ["tisch"]), "EX-042": m("S", [], false),
  "EX-043": m("B", ["matte"]),
  "EX-044": m("B", ["rolle", "matte"]),
  "EX-045": m("St", ["band"]), "EX-046": m("St", ["band"]), "EX-047": m("St", ["band"]), "EX-048": m("St", ["band"]), "EX-049": m("St", ["band"]),
  "EX-050": m("St", ["band"]), "EX-051": m("St", ["wand"]), "EX-052": m("St", ["tisch"]), "EX-053": m("St", ["tisch"]),
  "EX-054": m("St", ["wand"]), "EX-055": m("St", ["hantel"]), "EX-056": m("St", ["tisch"]),   "EX-057": m("S"), "EX-058": m("S"), "EX-059": m("S", [], false),
  "EX-060": m("S"), "EX-061": m("S"), "EX-062": m("S"), "EX-063": m("S"), "EX-064": m("S", [], false), "EX-065": m("St"),
  "EX-066": m("S", [], true, { side: "rechts" }), "EX-067": m("St", ["tisch"]), "EX-068": m("St", ["tisch"]), "EX-069": m("St", ["wand"]),
  "EX-070": m("St", [], false), "EX-071": m("S"), "EX-072": m("St"), "EX-073": m("St"), "EX-074": m("St", ["tisch"]), "EX-075": m("St", ["tisch"]),
  "EX-076": m("St", ["tisch"], true, { side: "links" }), "EX-077": m("St"), "EX-078": m("St", ["tisch"]), "EX-079": m("St"), "EX-080": m("S"),
  "EX-081": m("S", [], false), "EX-082": m("S"),
  "EX-083": m("S", ["hantel"]),
  "EX-084": m("S"), "EX-085": m("St", ["treppe"]),
  "EX-086": m("St", ["treppe"]),
  "EX-087": m("St"), "EX-088": m("St"), "EX-089": m("St"), "EX-090": m("St"),
  "EX-091": m("S"), "EX-092": m("S"), "EX-093": m("S", [], false), "EX-094": m("St"), "EX-095": m("St", ["kettlebell"]), "EX-096": m("St", ["kettlebell"]),
  "EX-097": m("St", ["kettlebell"], true, { side: "rechts" }), "EX-098": m("St", ["klimmzug"]), "EX-099": m("St", ["klimmzug"], false),
  // Welle 15 (Bildwelle 7, 23.12.2026) – die 39 Übungen EX-100…EX-138 im eingefrorenen Serienbild-Stil erzeugt.
  "EX-100": m("St", ["miniband"]), "EX-101": m("S", ["stuhl", "miniband"]), "EX-102": m("St", ["miniband"]),
  "EX-103": m("St", ["stuhl"]), "EX-104": m("St", ["stuhl"]), "EX-105": m("St", ["tisch"]), "EX-106": m("B", ["stuhl", "matte"]),
  "EX-107": m("S", ["stuhl"]), "EX-108": m("St"), "EX-109": m("St"), "EX-110": m("St"), "EX-111": m("St", ["tisch"]),
  "EX-112": m("St", ["wand"]), "EX-113": m("St"), "EX-114": m("B", ["matte"]), "EX-115": m("St", ["matte", "tisch"]),
  "EX-116": m("St", ["band"]), "EX-117": m("St", ["band"]), "EX-118": m("St", ["kettlebell"]), "EX-119": m("St", ["klimmzug", "stuhl"]),
  "EX-120": m("St", ["treppe"]), "EX-121": m("St"), "EX-122": m("St", ["wand"]), "EX-123": m("St"), "EX-124": m("S", ["stuhl"]),
  "EX-125": m("St", ["tisch"]), "EX-126": m("St", ["tisch"]), "EX-127": m("St"), "EX-128": m("St", ["tisch"]), "EX-129": m("St", ["stuhl"]),
  "EX-130": m("St", ["tisch"]), "EX-131": m("B", ["stuhl", "matte"]), "EX-132": m("S"), "EX-133": m("St", ["tisch"]),
  "EX-134": m("St", ["treppe"]), "EX-135": m("St"), "EX-136": m("St", ["wand"]), "EX-137": m("St"), "EX-138": m("St"),
};

/** Darf das Foto für diese Ausführung gezeigt werden? (kein Bildfehler, Position passt: sitzend ↔ stehend) */
export function photoFits(id: string, seated: boolean): boolean {
  const meta = PHOTO_META[id];
  if (!meta || meta.issue) return false;
  if (meta.pos === "B") return true;
  return seated ? meta.pos === "S" : meta.pos === "St";
}
