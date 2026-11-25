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
  "EX-006": m("St", [], false), "EX-007": m("S", ["stuhl"], true, { issue: "Bürostuhl mit Rollen – verlangt ist ein Stuhl ohne Rollen (Sicherheit)" }),
  "EX-008": m("St"), "EX-009": m("S", [], false), "EX-010": m("S", [], true, { side: "links" }), "EX-011": m("S"), "EX-012": m("S", [], false),
  "EX-013": m("S", [], false), "EX-014": m("S", [], false),
  "EX-015": m("St", ["wand"], true, { issue: "Gestreckter Arm am Rahmen – verlangt: Unterarm am Rahmen, Ellbogen auf Schulterhöhe, Oberkörper wegdrehen" }),
  "EX-016": m("S"), "EX-017": m("St", [], true, { side: "links" }), "EX-018": m("S"), "EX-019": m("S"), "EX-020": m("S"),
  "EX-021": m("St", [], true, { side: "rechts" }), "EX-022": m("St", ["wand"]), "EX-023": m("St", ["wand"]), "EX-024": m("S", ["band"]),
  "EX-025": m("St", ["band"]),
  "EX-026": m("St", ["band"], true, { issue: "Endbild: Arm seitlich ausgestreckt, anderer Bildausschnitt – verlangt: Ellbogen bleibt am Körper, nur der Unterarm dreht nach außen" }),
  "EX-027": m("St", ["hantel"]), "EX-028": m("St", ["hantel"]), "EX-029": m("St", ["tisch"]), "EX-030": m("S", ["stuhl"]), "EX-031": m("St"),
  "EX-032": m("S"), "EX-033": m("St", ["tisch"]), "EX-034": m("S", ["stuhl"]), "EX-035": m("St", [], false), "EX-036": m("S"), "EX-037": m("S", [], false),
  "EX-038": m("S"), "EX-039": m("S", [], true, { side: "rechts" }), "EX-040": m("S"), "EX-041": m("St", ["tisch"]), "EX-042": m("S", [], false),
  "EX-043": m("B", ["matte"]),
  "EX-044": m("B", ["rolle", "matte"], true, { issue: "Rolle liegt unter Knie und Schienbein – verlangt: unter dem Oberschenkel" }),
  "EX-045": m("St", ["band"]), "EX-046": m("St", ["band"]), "EX-047": m("St", ["band"]), "EX-048": m("St", ["band"]), "EX-049": m("St", ["band"]),
  "EX-050": m("St", ["band"]), "EX-051": m("St", ["wand"]), "EX-052": m("St", ["tisch"]), "EX-053": m("St", ["tisch"]), "EX-054": m("St", ["wand"], false),
  "EX-055": m("St", ["hantel"]), "EX-056": m("St", ["tisch"]), "EX-057": m("S", [], false), "EX-058": m("S"), "EX-059": m("S", [], false),
  "EX-060": m("S", [], false), "EX-061": m("S"), "EX-062": m("S"), "EX-063": m("S"), "EX-064": m("S", [], false), "EX-065": m("St"),
  "EX-066": m("S", [], true, { side: "rechts" }), "EX-067": m("St", ["tisch"]), "EX-068": m("St", ["tisch"]), "EX-069": m("St", ["wand"]),
  "EX-070": m("St", [], false), "EX-071": m("S"), "EX-072": m("St"), "EX-073": m("St"), "EX-074": m("St", ["tisch"]), "EX-075": m("St", ["tisch"]),
  "EX-076": m("St", ["tisch"], true, { side: "links" }), "EX-077": m("St"), "EX-078": m("St", ["tisch"]), "EX-079": m("St"), "EX-080": m("S"),
  "EX-081": m("S"), "EX-082": m("S"),
  "EX-083": m("S", ["hantel"], true, { issue: "Endbild zeigt Armbeugen (Unterarm hebt ab) – verlangt: Unterarme bleiben auf den Oberschenkeln, nur das Handgelenk bewegt sich" }),
  "EX-084": m("S"), "EX-085": m("St", ["treppe"]),
  "EX-086": m("St", ["treppe"], true, { issue: "Endbild steht wieder neben der Stufe – die Position oben auf der Stufe fehlt" }),
  "EX-087": m("St"), "EX-088": m("St", [], false, { issue: "Start- und Endbild zeigen beide den breiten Stand – die geschlossene Ausgangsposition fehlt" }),
  "EX-089": m("St"), "EX-090": m("St", [], true, { issue: "Startbild zeigt schon die Hocke – die aufrechte Ausgangsposition fehlt" }),
  "EX-091": m("S"), "EX-092": m("S"), "EX-093": m("S", [], false), "EX-094": m("St"), "EX-095": m("St", ["kettlebell"]), "EX-096": m("St", ["kettlebell"]),
  "EX-097": m("St", ["kettlebell"], true, { side: "rechts" }), "EX-098": m("St", ["klimmzug"]), "EX-099": m("St", ["klimmzug"], false),
};

/** Darf das Foto für diese Ausführung gezeigt werden? (kein Bildfehler, Position passt: sitzend ↔ stehend) */
export function photoFits(id: string, seated: boolean): boolean {
  const meta = PHOTO_META[id];
  if (!meta || meta.issue) return false;
  if (meta.pos === "B") return true;
  return seated ? meta.pos === "S" : meta.pos === "St";
}
