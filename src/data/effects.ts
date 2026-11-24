// Wirkung je Büro-Übung (Welle 10). Jede Übung hat genau ein Wirkprinzip: Was tut sie im Körper – beschrieben,
// nicht versprochen. Belegte Effekte (mit Studie) stehen nur in den Wissenshappen und Programmen, mit Quelle.
// Texte sind deutsche Schlüssel; die englische Fassung kommt aus src/i18n/ui-en-w10.ts.

/** Wobei hilft es? – Alltagssituationen im Büro statt Körperregionen */
export type Ctx = "sitzen" | "bildschirm" | "tippen" | "stress" | "muede" | "ruecken" | "kraft" | "balance";
export const CTX_ORDER: Ctx[] = ["sitzen", "bildschirm", "ruecken", "tippen", "stress", "muede", "kraft", "balance"];
export const CTX_LABEL: Record<Ctx, string> = {
  sitzen: "Langes Sitzen", bildschirm: "Bildschirm & Nacken", tippen: "Tippen & Maus", stress: "Stress & Anspannung",
  muede: "Mittagstief", ruecken: "Steifer Rücken", kraft: "Kraft im Alltag", balance: "Sicher stehen",
};
/** Passende Körperregion für einen schnellen Start „Pause dafür“ */
export const CTX_REGION = { sitzen: "beine", bildschirm: "nacken", tippen: "handgelenke", stress: "entspannung", muede: "ganzkoerper", ruecken: "ruecken", kraft: "ganzkoerper", balance: "sprunggelenke" } as const;

export type MechKey =
  | "kreislauf" | "puls" | "wadenpumpe" | "beinkraft" | "gesaess" | "hueftstreck" | "hueftbeuger" | "huefte_mobil" | "gesaess_dehnung"
  | "beinrueckseite" | "oberschenkel_vorn" | "wade_dehnung" | "fuesse" | "balance" | "nacken_dehnung" | "nacken_mobil" | "kopfhaltung"
  | "schulter_kraft" | "oberer_ruecken" | "drueck_kraft" | "arm_kraft" | "brust_oeffnen" | "schulter_mobil" | "bws_rotation"
  | "ruecken_mobil" | "seitneige" | "rumpf" | "hand_mobil" | "unterarm_dehnung" | "atem" | "entspannung" | "augen" | "lat" | "rollen";

export interface Mech { label: string; text: string; ctx: Ctx[] }

export const MECH: Record<MechKey, Mech> = {
  kreislauf: { label: "Kreislauf in Gang", text: "Bringt Puls und Durchblutung sanft in Schwung – der direkte Gegenpol zu langem Sitzen.", ctx: ["sitzen", "muede"] },
  puls: { label: "Puls-Snack", text: "Hebt den Puls kurz und deutlich – solche kleinen Dosen summieren sich über den Tag.", ctx: ["muede", "sitzen"] },
  wadenpumpe: { label: "Wadenmuskelpumpe", text: "Die Wadenmuskeln drücken bei jeder Anspannung Blut aus den Beinen zurück Richtung Herz.", ctx: ["sitzen"] },
  beinkraft: { label: "Beinkraft", text: "Kräftigt Oberschenkel und Gesäß – große Muskeln, die im Sitzen kaum arbeiten.", ctx: ["sitzen", "kraft"] },
  gesaess: { label: "Gesäß aktiv", text: "Weckt die Gesäßmuskeln – sie stabilisieren Becken und Hüfte beim Stehen und Gehen.", ctx: ["sitzen", "ruecken"] },
  hueftstreck: { label: "Beugen aus der Hüfte", text: "Übt das Beugen aus der Hüfte mit langem Rücken – die Grundlage für sicheres Heben im Alltag.", ctx: ["ruecken", "kraft"] },
  hueftbeuger: { label: "Hüftbeuger lösen", text: "Dehnt die vordere Hüfte, die im Sitzen stundenlang gebeugt bleibt.", ctx: ["sitzen", "ruecken"] },
  huefte_mobil: { label: "Hüfte beweglich", text: "Führt das Hüftgelenk durch seinen Bewegungsumfang – Gelenke bleiben durch Bewegung geschmeidig.", ctx: ["sitzen"] },
  gesaess_dehnung: { label: "Gesäß & äußere Hüfte", text: "Dehnt Gesäß und äußere Hüfte, die sich nach langem Sitzen oft fest anfühlen.", ctx: ["sitzen", "ruecken"] },
  beinrueckseite: { label: "Beinrückseite", text: "Dehnt die hintere Oberschenkelmuskulatur – Vorbeugen und Bücken fallen leichter.", ctx: ["sitzen", "ruecken"] },
  oberschenkel_vorn: { label: "Oberschenkel vorn", text: "Dehnt die Oberschenkelvorderseite bis in die Hüfte.", ctx: ["sitzen"] },
  wade_dehnung: { label: "Wade & Achillessehne", text: "Dehnt Wade und Achillessehne – angenehm nach Stunden mit angewinkelten Füßen.", ctx: ["sitzen"] },
  fuesse: { label: "Füße & Sprunggelenke", text: "Bewegt die Sprunggelenke und aktiviert die Unterschenkel – unauffällig am Platz.", ctx: ["sitzen"] },
  balance: { label: "Gleichgewicht", text: "Trainiert Fußmuskeln und Reaktion – Gleichgewicht lässt sich in jedem Alter trainieren.", ctx: ["balance"] },
  nacken_dehnung: { label: "Nacken entlasten", text: "Dehnt die seitliche Nackenmuskulatur, die beim Blick auf den Bildschirm dauerhaft hält.", ctx: ["bildschirm"] },
  nacken_mobil: { label: "Nacken beweglich", text: "Bewegt die Halswirbelsäule sanft durch – Abwechslung zum starren Geradeausschauen.", ctx: ["bildschirm"] },
  kopfhaltung: { label: "Kopf über die Schultern", text: "Kräftigt die tiefen Halsbeuger, die den Kopf über der Wirbelsäule tragen.", ctx: ["bildschirm"] },
  schulter_kraft: { label: "Schultern & Nacken stärken", text: "Kräftigt Schulter- und Nackenmuskeln – bei Nackenbeschwerden im Büro ist Kräftigung am besten belegt.", ctx: ["bildschirm", "kraft"] },
  oberer_ruecken: { label: "Oberer Rücken", text: "Stärkt die Muskeln zwischen den Schulterblättern – das Gegengewicht zur nach vorn gerundeten Bildschirmhaltung.", ctx: ["bildschirm", "kraft"] },
  drueck_kraft: { label: "Drückkraft", text: "Kräftigt Brust, Schultern und Arme mit dem eigenen Körpergewicht.", ctx: ["kraft"] },
  arm_kraft: { label: "Arme & Griff", text: "Kräftigt Arme, Unterarme und Griff.", ctx: ["kraft", "tippen"] },
  brust_oeffnen: { label: "Brust öffnen", text: "Öffnet Brust und vordere Schulter, die bei Tastaturarbeit nach vorn ziehen.", ctx: ["bildschirm", "ruecken"] },
  schulter_mobil: { label: "Schultern beweglich", text: "Bewegt die Schultergelenke im ganzen Kreis und löst das unbewusste Hochziehen beim Tippen.", ctx: ["bildschirm", "tippen"] },
  bws_rotation: { label: "Drehung im Oberkörper", text: "Bringt Drehung in die Brustwirbelsäule – im Sitzen bewegt sie sich kaum.", ctx: ["ruecken", "bildschirm"] },
  ruecken_mobil: { label: "Rücken in Bewegung", text: "Rundet und streckt die Wirbelsäule im Wechsel – Abwechslung für einen Rücken, der lange stillhält.", ctx: ["ruecken"] },
  seitneige: { label: "Flanke lang", text: "Dehnt die Körperseite vom Becken bis zur Achsel und schafft Raum zum Atmen.", ctx: ["ruecken"] },
  rumpf: { label: "Rumpf stabil", text: "Kräftigt Bauch und Rücken als Einheit – die Basis für jede Bewegung.", ctx: ["ruecken", "kraft"] },
  hand_mobil: { label: "Hände & Sehnen", text: "Lässt Sehnen und Gelenke in Hand und Unterarm gleiten – Ausgleich zu Tippen und Klicken.", ctx: ["tippen"] },
  unterarm_dehnung: { label: "Unterarme dehnen", text: "Dehnt die Unterarmmuskeln, die beim Tippen und mit der Maus ständig halten.", ctx: ["tippen"] },
  atem: { label: "Ruhiger Atem", text: "Langsames Atmen mit langer Ausatmung beruhigt Herzschlag und Nervensystem.", ctx: ["stress"] },
  entspannung: { label: "Anspannung lösen", text: "Lenkt die Aufmerksamkeit in den Körper – Verspannungen werden spürbar und lassen sich leichter lösen.", ctx: ["stress"] },
  augen: { label: "Augen entspannen", text: "Der Blick in die Ferne entspannt die Naheinstellung der Augen; bewusstes Blinzeln befeuchtet sie.", ctx: ["bildschirm", "stress"] },
  lat: { label: "Lat & Schultern", text: "Dehnt den breiten Rückenmuskel und die Schultern – mehr Platz für die Arme über dem Kopf.", ctx: ["ruecken", "bildschirm"] },
  rollen: { label: "Selbstmassage", text: "Rollen kann sich lockernd anfühlen und die Beweglichkeit kurzzeitig verbessern.", ctx: ["ruecken"] },
};

/** Übung → Wirkprinzip (alle 138 Büro-Übungen; Prüfung in qa/effects-check.ts) */
export const EX_MECH: Record<string, MechKey> = {
  "EX-001": "kreislauf", "EX-002": "kreislauf", "EX-003": "wadenpumpe", "EX-004": "beinkraft", "EX-005": "kreislauf", "EX-006": "gesaess",
  "EX-007": "beinkraft", "EX-008": "kreislauf", "EX-009": "schulter_mobil", "EX-010": "nacken_dehnung", "EX-011": "nacken_mobil", "EX-012": "kopfhaltung",
  "EX-013": "oberer_ruecken", "EX-014": "entspannung", "EX-015": "brust_oeffnen", "EX-016": "brust_oeffnen", "EX-017": "bws_rotation", "EX-018": "bws_rotation",
  "EX-019": "ruecken_mobil", "EX-020": "brust_oeffnen", "EX-021": "seitneige", "EX-022": "oberer_ruecken", "EX-023": "drueck_kraft", "EX-024": "oberer_ruecken",
  "EX-025": "oberer_ruecken", "EX-026": "schulter_kraft", "EX-027": "schulter_kraft", "EX-028": "schulter_kraft", "EX-029": "hueftbeuger", "EX-030": "hueftbeuger",
  "EX-031": "hueftstreck", "EX-032": "beinrueckseite", "EX-033": "oberschenkel_vorn", "EX-034": "gesaess_dehnung", "EX-035": "huefte_mobil", "EX-036": "fuesse",
  "EX-037": "wadenpumpe", "EX-038": "hand_mobil", "EX-039": "unterarm_dehnung", "EX-040": "hand_mobil", "EX-041": "balance", "EX-042": "atem",
  "EX-043": "ruecken_mobil", "EX-044": "rollen", "EX-045": "schulter_kraft", "EX-046": "schulter_kraft", "EX-047": "oberer_ruecken", "EX-048": "drueck_kraft",
  "EX-049": "schulter_kraft", "EX-050": "arm_kraft", "EX-051": "beinkraft", "EX-052": "beinkraft", "EX-053": "gesaess", "EX-054": "rumpf",
  "EX-055": "beinkraft", "EX-056": "wadenpumpe", "EX-057": "drueck_kraft", "EX-058": "beinkraft", "EX-059": "rumpf", "EX-060": "schulter_mobil",
  "EX-061": "augen", "EX-062": "hand_mobil", "EX-063": "kreislauf", "EX-064": "atem", "EX-065": "bws_rotation", "EX-066": "seitneige",
  "EX-067": "huefte_mobil", "EX-068": "huefte_mobil", "EX-069": "wade_dehnung", "EX-070": "schulter_mobil", "EX-071": "nacken_dehnung", "EX-072": "brust_oeffnen",
  "EX-073": "ruecken_mobil", "EX-074": "balance", "EX-075": "balance", "EX-076": "gesaess", "EX-077": "kreislauf", "EX-078": "balance",
  "EX-079": "balance", "EX-080": "unterarm_dehnung", "EX-081": "hand_mobil", "EX-082": "hand_mobil", "EX-083": "arm_kraft", "EX-084": "hand_mobil",
  "EX-085": "puls", "EX-086": "puls", "EX-087": "puls", "EX-088": "puls", "EX-089": "puls", "EX-090": "puls",
  "EX-091": "entspannung", "EX-092": "entspannung", "EX-093": "atem", "EX-094": "entspannung", "EX-095": "beinkraft", "EX-096": "hueftstreck",
  "EX-097": "rumpf", "EX-098": "lat", "EX-099": "oberer_ruecken", "EX-100": "gesaess", "EX-101": "gesaess", "EX-102": "schulter_kraft",
  "EX-103": "beinkraft", "EX-104": "beinkraft", "EX-105": "drueck_kraft", "EX-106": "drueck_kraft", "EX-107": "drueck_kraft", "EX-108": "balance",
  "EX-109": "puls", "EX-110": "puls", "EX-111": "puls", "EX-112": "beinkraft", "EX-113": "beinkraft", "EX-114": "rumpf",
  "EX-115": "rumpf", "EX-116": "beinkraft", "EX-117": "hueftstreck", "EX-118": "hueftstreck", "EX-119": "oberer_ruecken", "EX-120": "puls",
  "EX-121": "puls", "EX-122": "drueck_kraft", "EX-123": "beinkraft", "EX-124": "ruecken_mobil", "EX-125": "bws_rotation", "EX-126": "huefte_mobil",
  "EX-127": "huefte_mobil", "EX-128": "gesaess_dehnung", "EX-129": "beinrueckseite", "EX-130": "lat", "EX-131": "hueftbeuger", "EX-132": "nacken_mobil",
  "EX-133": "unterarm_dehnung", "EX-134": "wade_dehnung", "EX-135": "beinrueckseite", "EX-136": "seitneige", "EX-137": "ruecken_mobil", "EX-138": "schulter_mobil",
};

export interface Effect extends Mech { key: MechKey }
export function effectOf(id: string): Effect | null {
  const k = EX_MECH[id];
  return k ? { key: k, ...MECH[k] } : null;
}

/** Was hat diese Pause bewirkt? – Wirkprinzipien nach Anteil, dazu die abgedeckten Alltagssituationen. */
export function routineEffects(ids: string[]): { mechs: Effect[]; ctx: Ctx[] } {
  const count = new Map<MechKey, number>();
  for (const id of ids) { const k = EX_MECH[id]; if (k) count.set(k, (count.get(k) ?? 0) + 1); }
  const mechs = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => ({ key: k, ...MECH[k] }));
  const cs = new Map<Ctx, number>();
  for (const m of mechs) m.ctx.forEach((c, i) => cs.set(c, (cs.get(c) ?? 0) + (i === 0 ? 2 : 1)));
  const ctx = [...cs.entries()].sort((a, b) => b[1] - a[1] || CTX_ORDER.indexOf(a[0]) - CTX_ORDER.indexOf(b[0])).map(([c]) => c);
  return { mechs, ctx };
}

/** Übungen, die bei einer Alltagssituation helfen (Hauptwirkung zuerst) */
export function exercisesFor(ctx: Ctx): string[] {
  const first: string[] = [], second: string[] = [];
  for (const [id, k] of Object.entries(EX_MECH)) {
    const c = MECH[k].ctx;
    if (c[0] === ctx) first.push(id); else if (c.includes(ctx)) second.push(id);
  }
  return [...first, ...second];
}

/** Evidenzgrad in Alltagssprache (E1 direkt untersucht · E2 aus Leitlinien/Prinzipien · E3 Erfahrungswert) */
export const EV_PLAIN = { E1: "Studienbeleg", E2: "Leitlinie & Prinzip", E3: "Erfahrungswert" } as const;
