// Wirkung und „Gut bei“ für die Studio-Übungen (Welle 11): abgeleitet aus Bewegungsmuster, Muskeln, Geräten und –
// bei Rumpf und Mobility – aus der Funktion bzw. Art der Übung. Beschreibt, was in der Übung passiert, verspricht keine
// Ergebnisse. Grundlage: funktionelle Anatomie und Trainingslehre (keine Einzelstudien je Übung).
import { CORE_FN, MOB, type CoreFn, type GymEx, type MobRegion, type MobType, type Pattern } from "@/data/gym";
import { getLang, t } from "@/i18n";

export type GCtx = "alltag" | "haltung" | "ruecken" | "rumpf" | "athletik" | "ausdauer" | "beweglich" | "aufbau";
export const GCTX_ORDER: GCtx[] = ["alltag", "haltung", "ruecken", "rumpf", "aufbau", "athletik", "ausdauer", "beweglich"];
export const GCTX_LABEL: Record<GCtx, string> = {
  alltag: "Alltagskraft", haltung: "Haltung", ruecken: "Starker Rücken", rumpf: "Rumpfstabilität",
  aufbau: "Muskelaufbau", athletik: "Athletik", ausdauer: "Ausdauer", beweglich: "Beweglichkeit",
};
/** Einordnung der Grundlage – für alle Studio-Wirkungen gleich */
export const GYM_EFFECT_BASIS = "Anatomie & Trainingslehre";

export interface GymEffect { key: string; label: string; text: string; good: GCtx[]; /** Mobility: Regionen für „{r}“ im Text */ regions?: MobRegion[] }
type Base = Omit<GymEffect, "key">;

const PAT: Partial<Record<Pattern, Base>> = {
  knie: { label: "Beinkraft", text: "Kräftigt vor allem Oberschenkel vorn und Gesäß – dieselbe Bewegung wie beim Aufstehen, Hinsetzen und Treppensteigen.", good: ["alltag", "aufbau", "athletik"] },
  huefte: { label: "Hintere Kette", text: "Kräftigt Gesäß, Oberschenkelrückseite und Rückenstrecker – die Muskeln, die beim Heben vom Boden die Hauptarbeit leisten.", good: ["ruecken", "alltag", "aufbau"] },
  ausfall: { label: "Einbeinige Kraft", text: "Fordert jedes Bein einzeln: Kraft für Oberschenkel und Gesäß plus Stabilität in Hüfte und Knie.", good: ["alltag", "athletik", "aufbau"] },
  druck_h: { label: "Druckkraft", text: "Kräftigt Brust, vordere Schulter und Trizeps – alles, was schiebt und wegdrückt.", good: ["aufbau", "alltag"] },
  druck_v: { label: "Drücken über Kopf", text: "Kräftigt Schultern und Trizeps beim Drücken über Kopf; der Rumpf hält dabei stabil gegen.", good: ["aufbau", "alltag", "rumpf"] },
  zug_v: { label: "Zug von oben", text: "Kräftigt den breiten Rückenmuskel und die Armbeuger – Ziehen von oben, wie beim Klettern oder Hochziehen.", good: ["haltung", "aufbau", "ruecken"] },
  zug_h: { label: "Oberer Rücken", text: "Kräftigt oberen Rücken und hintere Schulter: Die Schulterblätter ziehen nach hinten – ein Gegengewicht zu viel Sitzen und Drücken.", good: ["haltung", "ruecken", "aufbau"] },
  arm_bi: { label: "Armbeuger", text: "Kräftigt gezielt Bizeps und Unterarme – sie arbeiten bei jedem Ziehen und Tragen mit.", good: ["aufbau", "alltag"] },
  arm_tri: { label: "Armstrecker", text: "Kräftigt gezielt den Trizeps – er streckt den Ellbogen bei jeder Druckbewegung.", good: ["aufbau"] },
  schulter: { label: "Schulter gezielt", text: "Kräftigt die Schultermuskeln gezielt – für stabile, belastbare Schultern bei Überkopf- und Seitbewegungen.", good: ["aufbau", "haltung"] },
  wade: { label: "Waden", text: "Kräftigt die Wadenmuskeln – sie federn jeden Schritt und jeden Sprung ab.", good: ["athletik", "alltag"] },
  tragen: { label: "Griff & Rumpf", text: "Tragen fordert Griffkraft, Rumpf und Schultern zugleich – sehr alltagsnah, wie Einkäufe oder Kisten tragen.", good: ["alltag", "rumpf", "haltung"] },
};

const CORE: Record<CoreFn, Base> = {
  flex: { label: "Gerader Bauch", text: "Der gerade Bauchmuskel rollt den Oberkörper ein – Kraft fürs Beugen und Aufrichten.", good: ["rumpf", "aufbau"] },
  hip: { label: "Unterer Bauch", text: "Becken einrollen und Beine bewegen fordert unteren Bauch und Hüftbeuger – mit festem Rumpf statt Hohlkreuz.", good: ["rumpf", "aufbau"] },
  ext: { label: "Anti-Streckung", text: "Der Rumpf hält gegen das Durchhängen – das trainiert die tiefe Stabilität rund um die Lendenwirbelsäule.", good: ["rumpf", "ruecken", "haltung"] },
  rot: { label: "Rotation", text: "Die schrägen Bauchmuskeln drehen den Rumpf oder halten gegen eine Drehung – wichtig für Würfe, Schwünge und einseitiges Tragen.", good: ["rumpf", "athletik"] },
  lat: { label: "Seitliche Kette", text: "Die seitliche Rumpfmuskulatur hält Becken und Wirbelsäule stabil – etwa beim Tragen mit einer Hand.", good: ["rumpf", "alltag"] },
};
const CORE_ANY: Base = { label: "Rumpfstabilität", text: "Fordert den ganzen Rumpf als stabile Mitte – sie überträgt die Kraft zwischen Armen und Beinen.", good: ["rumpf", "haltung"] };

export const MOB_REGION_NAME: Record<MobRegion, string> = { huefte: "Hüfte", wirbelsaeule: "Wirbelsäule", schulter: "Schultern", beine: "Beine" };
const MOB_BASE: Record<MobType, { label: string; text: string }> = {
  dyn: { label: "Mobilisieren", text: "Bewegt {r} aktiv durch den Bewegungsumfang – passt gut ins Aufwärmen vor dem Training." },
  stat: { label: "Dehnen", text: "Gehaltene Dehnung für {r} – regelmäßig gemacht verbessert sie die Beweglichkeit. Passt nach dem Training oder an eigenen Tagen." },
  roll: { label: "Faszienrolle", text: "Rollen für {r} fühlt sich oft lockernd an und kann die Beweglichkeit kurzfristig verbessern." },
};

function condition(ex: GymEx): Base {
  const q = new Set(ex.equip);
  if (q.has("rudergeraet") || q.has("skierg")) return { label: "Ganzkörper-Ausdauer", text: "Bringt Herz und Lunge auf Touren und nutzt Beine, Rumpf und Arme zugleich.", good: ["ausdauer", "ruecken"] };
  if (q.has("bike") || q.has("airbike") || q.has("crosstrainer") || q.has("stepper") || q.has("laufband")) return { label: "Herz-Kreislauf", text: "Trainiert Herz, Kreislauf und Beinmuskeln – gut dosierbar über Tempo und Widerstand.", good: ["ausdauer"] };
  if (q.has("schlitten")) return { label: "Schieben & Ziehen", text: "Schlitten schieben oder ziehen fordert Beine, Gesäß und Rumpf mit viel Kraft und treibt den Puls schnell nach oben.", good: ["athletik", "ausdauer", "alltag"] };
  if (q.has("battlerope")) return { label: "Schulter-Ausdauer", text: "Schnelle Wellen mit den Seilen treiben den Puls hoch und fordern Schultern, Arme und Rumpf.", good: ["ausdauer", "athletik"] };
  if (q.has("springseil")) return { label: "Sprungrhythmus", text: "Seilspringen trainiert Ausdauer, Rhythmus und federnde Waden und Füße.", good: ["ausdauer", "athletik"] };
  if (q.has("box")) return { label: "Schnellkraft", text: "Explosive Sprünge trainieren, Kraft schnell zu entfalten – und weich und sicher zu landen.", good: ["athletik"] };
  if (q.has("medizinball") || q.has("sandsack")) return { label: "Ganzkörper-Power", text: "Werfen, Heben und Tragen verbinden Beine, Rumpf und Arme zu einer schnellen Kraftkette.", good: ["athletik", "ausdauer", "alltag"] };
  if (q.has("kettlebell")) return { label: "Kraftausdauer", text: "Schwungvolle Bewegungen mit der Kettlebell fordern Hüfte, Rumpf und Griff – und bringen den Puls hoch.", good: ["athletik", "ausdauer"] };
  return { label: "Kreislauf-Kick", text: "Bringt mit dem eigenen Körpergewicht Herz und Kreislauf in Schwung und fordert viele Muskeln zugleich.", good: ["ausdauer", "athletik"] };
}

function mobility(ex: GymEx): Base {
  const m = MOB[ex.id];
  if (!m) return { label: "Beweglichkeit", text: "Bewegt die Gelenke durch einen großen Bewegungsumfang – ruhig atmen, ziehen ja, Schmerz nein.", good: ["beweglich"] };
  const good: GCtx[] = ["beweglich"];
  if (m.region.includes("wirbelsaeule")) good.push("ruecken");
  if (m.region.includes("schulter")) good.push("haltung");
  return { label: MOB_BASE[m.type].label, text: MOB_BASE[m.type].text, good, regions: m.region };
}

const cache = new Map<string, GymEffect>();
/** Wirkung einer Studio-Übung (gecacht) */
export function gymEffect(ex: GymEx): GymEffect {
  const hit = cache.get(ex.id);
  if (hit) return hit;
  let base: Base; let key: string;
  if (ex.pattern === "core") { const f = CORE_FN[ex.id]; base = f ? CORE[f] : CORE_ANY; key = f ? `core-${f}` : "core"; }
  else if (ex.pattern === "kondition") { base = condition(ex); key = `kondition-${base.label}`; }
  else if (ex.pattern === "mobil") { base = mobility(ex); key = `mobil-${MOB[ex.id]?.type ?? "x"}`; }
  else { base = PAT[ex.pattern] ?? CORE_ANY; key = ex.pattern; }
  const good = [...base.good];
  /* Feinschliff: Rumpf arbeitet mit, schwere Grundübungen fordern Athletik, Hyrox-Stationen Ausdauer */
  if (ex.muscles.includes("rumpf") && !good.includes("rumpf")) good.push("rumpf");
  if (ex.hyrox && !good.includes("ausdauer")) good.push("ausdauer");
  const out: GymEffect = { key, label: base.label, text: base.text, good: [...new Set(good)].slice(0, 3), ...(base.regions ? { regions: base.regions } : {}) };
  cache.set(ex.id, out);
  return out;
}

/** Text in der aktuellen Sprache – setzt bei Mobility die Regionen ein („Hüfte und Wirbelsäule“) */
export function gymEffectText(eff: GymEffect): string {
  if (!eff.regions?.length) return t(eff.text);
  const en = getLang() === "en";
  const names = eff.regions.map((x) => (en ? t(MOB_REGION_NAME[x]).toLowerCase() : t(MOB_REGION_NAME[x])));
  const r = names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} ${t("und")} ${names[names.length - 1]}`;
  return t(eff.text, { r });
}

/** Passt die Übung zu „Gut bei …“? */
export const gymGoodFor = (ex: GymEx, c: GCtx) => gymEffect(ex).good.includes(c);
