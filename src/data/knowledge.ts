// Wissenshappen (Welle 10): ein Satz Wissen im Übergang zwischen zwei Büro-Übungen – passend zur nächsten Übung,
// mit Quelle und ehrlicher Einordnung (Studie, Übersicht, Leitlinie, Fachmeinung, Grundlagen, Praxis-Tipp).
// Gesehene Happen landen in der Wissensbox. Quellen geprüft am 23.11.2026 (siehe docs/43).
import { EX_MECH, MECH, type Ctx, type MechKey } from "@/data/effects";

export type BiteKind = "studie" | "uebersicht" | "leitlinie" | "fachmeinung" | "grundlagen" | "praxis";
export const BITE_KIND_LABEL: Record<BiteKind, string> = {
  studie: "Studie", uebersicht: "Übersichtsarbeit", leitlinie: "Leitlinie", fachmeinung: "Fachmeinung", grundlagen: "Physiologie", praxis: "Praxis-Tipp",
};
export interface Bite { id: string; text: string; src: string; kind: BiteKind; ctx: Ctx[]; mech?: MechKey[] }

export const BITES: Bite[] = [
  { id: "b01", text: "Alle 20 Minuten 2 Minuten locker gehen senkte in einer Studie den Blutzucker nach dem Essen um rund ein Viertel.", src: "Dunstan et al. 2012, Diabetes Care", kind: "studie", ctx: ["sitzen"], mech: ["kreislauf"] },
  { id: "b02", text: "3 Stunden Sitzen schwächten in einer Studie die Gefäßfunktion der Beine – 5 Minuten Gehen pro Stunde verhinderten das.", src: "Thosar et al. 2015, Med Sci Sports Exerc", kind: "studie", ctx: ["sitzen"], mech: ["kreislauf"] },
  { id: "b03", text: "Stündlich 5 Minuten gehen – am Abend waren Teilnehmende besser gelaunt, weniger müde und hatten weniger Heißhunger.", src: "Bergouignan et al. 2016, Int J Behav Nutr Phys Act", kind: "studie", ctx: ["muede", "sitzen"], mech: ["kreislauf"] },
  { id: "b04", text: "Halbe Kniebeugen, Wadenheben und Kniehub alle 30 Minuten senkten bei Typ-2-Diabetes den Blutzucker – ähnlich wie Gehpausen.", src: "Dempsey et al. 2016, Diabetes Care", kind: "studie", ctx: ["sitzen", "kraft"], mech: ["beinkraft", "wadenpumpe", "gesaess"] },
  { id: "b05", text: "Viele kleine Pausen schlagen eine große: 1 Minute 40 Gehen alle 30 Minuten senkte den Blutzucker stärker als 30 Minuten am Stück.", src: "Peddie et al. 2013, Am J Clin Nutr", kind: "studie", ctx: ["sitzen"], mech: ["kreislauf"] },
  { id: "b06", text: "Nur aufstehen reicht nicht: In einer Studie senkten erst kurze Gehpausen den Blutzucker – reines Stehen nicht.", src: "Bailey & Locke 2015, J Sci Med Sport", kind: "studie", ctx: ["sitzen"], mech: ["kreislauf"] },
  { id: "b07", text: "Die Wade gilt als „zweites Herz“: Jede Anspannung presst Blut aus den Beinvenen zurück nach oben.", src: "Physiologie der Muskelpumpe", kind: "grundlagen", ctx: ["sitzen"], mech: ["wadenpumpe", "fuesse"] },
  { id: "b08", text: "Der tiefe Wadenmuskel (Soleus) kann im Sitzen stundenlang arbeiten, ohne zu ermüden – in einer kleinen Laborstudie sank so der Blutzucker.", src: "Hamilton et al. 2022, iScience", kind: "studie", ctx: ["sitzen"], mech: ["wadenpumpe"] },
  { id: "b09", text: "Die beste Haltung ist die nächste: Für die eine „richtige“ Sitzhaltung gibt es keinen starken Beleg – Abwechslung zählt.", src: "Slater et al. 2019, J Orthop Sports Phys Ther", kind: "fachmeinung", ctx: ["ruecken", "sitzen"], mech: ["ruecken_mobil", "bws_rotation", "seitneige"] },
  { id: "b10", text: "Übungen für Nacken und oberen Rücken verbesserten in Studien die Kopfhaltung deutlich und Nackenschmerzen mäßig.", src: "Sheikhhoseini et al. 2018, J Manipulative Physiol Ther", kind: "uebersicht", ctx: ["bildschirm"], mech: ["kopfhaltung", "oberer_ruecken"] },
  { id: "b11", text: "Schon 2 Minuten Training mit dem Band, 5-mal pro Woche, linderten in einer Studie Nacken- und Schulterschmerzen.", src: "Andersen et al. 2011, Pain", kind: "studie", ctx: ["bildschirm", "kraft"], mech: ["schulter_kraft"] },
  { id: "b12", text: "Bei Nackenbeschwerden im Büro hilft Kräftigen am besten – und je regelmäßiger, desto mehr.", src: "Chen et al. 2018, Phys Ther", kind: "uebersicht", ctx: ["bildschirm", "kraft"], mech: ["schulter_kraft", "oberer_ruecken"] },
  { id: "b13", text: "Beim Blick auf den Bildschirm sank die Blinzelrate in einer Studie auf ein Fünftel – die Augen trocknen leichter aus.", src: "Patel et al. 1991, Optom Vis Sci", kind: "studie", ctx: ["bildschirm"], mech: ["augen"] },
  { id: "b14", text: "20-20-20: Alle 20 Minuten 20 Sekunden in 6 Meter Ferne schauen linderte müde Augen – solange man es beibehielt.", src: "Talens-Estarelles et al. 2023, Cont Lens Anterior Eye", kind: "studie", ctx: ["bildschirm", "stress"], mech: ["augen"] },
  { id: "b15", text: "Unter 10 Atemzüge pro Minute: Langsames Atmen steigerte in Studien die Herzratenvariabilität und das Gefühl von Ruhe.", src: "Zaccaro et al. 2018, Front Hum Neurosci", kind: "uebersicht", ctx: ["stress"], mech: ["atem"] },
  { id: "b16", text: "5 Minuten Seufzer-Atmung am Tag – zweimal ein, lang aus – hoben in einer Studie die Stimmung stärker als Meditation.", src: "Balban et al. 2023, Cell Rep Med", kind: "studie", ctx: ["stress"], mech: ["atem"] },
  { id: "b17", text: "Gehen beflügelt Ideen: Im Gehen fielen 81 % der Teilnehmenden mehr kreative Einfälle ein als im Sitzen.", src: "Oppezzo & Schwartz 2014, J Exp Psychol Learn Mem Cogn", kind: "studie", ctx: ["muede"], mech: ["kreislauf"] },
  { id: "b18", text: "30-Sekunden-Pausen alle 20 Minuten verringerten bei Büroarbeit die Beschwerden – ohne dass weniger geschafft wurde.", src: "McLean et al. 2001, Appl Ergon", kind: "studie", ctx: ["tippen", "bildschirm"], mech: ["hand_mobil", "schulter_mobil"] },
  { id: "b19", text: "Zusätzliche Kurzpausen bei der Dateneingabe senkten Beschwerden und Augenmüdigkeit – die Leistung blieb gleich.", src: "Galinsky et al. 2000, Ergonomics", kind: "studie", ctx: ["tippen", "bildschirm"], mech: ["unterarm_dehnung", "augen"] },
  { id: "b20", text: "Mikropausen bis 10 Minuten machen laut einer Metaanalyse etwas frischer und weniger müde.", src: "Albulescu et al. 2022, PLoS One", kind: "uebersicht", ctx: ["muede", "stress"], mech: ["entspannung"] },
  { id: "b21", text: "Drei zügige Minuten-Einheiten am Tag – etwa die Treppe hoch – gingen in einer Großstudie mit geringerer Sterblichkeit einher.", src: "Stamatakis et al. 2022, Nat Med (Beobachtungsstudie)", kind: "studie", ctx: ["muede", "sitzen"], mech: ["puls"] },
  { id: "b22", text: "Treppen-Snacks: 3-mal am Tag zügig 60 Stufen, 3 Tage pro Woche – nach 6 Wochen war die Ausdauer messbar besser.", src: "Jenkins et al. 2019, Appl Physiol Nutr Metab", kind: "studie", ctx: ["muede"], mech: ["puls"] },
  { id: "b23", text: "Exercise Snacks: wenige Minuten zügige Bewegung, über den Tag verteilt – ein junges Forschungsfeld mit ersten Erfolgen.", src: "Islam, Gibala & Little 2022, Exerc Sport Sci Rev", kind: "uebersicht", ctx: ["muede"], mech: ["puls"] },
  { id: "b24", text: "Jede Bewegung zählt – so lautet die Kernbotschaft der WHO-Leitlinie 2020 zu Bewegung und Sitzen.", src: "WHO 2020 (Bull et al., Br J Sports Med)", kind: "leitlinie", ctx: ["sitzen", "muede"] },
  { id: "b25", text: "Die WHO empfiehlt, an mindestens 2 Tagen pro Woche die großen Muskelgruppen zu kräftigen.", src: "WHO 2020 (Bull et al., Br J Sports Med)", kind: "leitlinie", ctx: ["kraft"], mech: ["beinkraft", "drueck_kraft", "rumpf", "arm_kraft"] },
  { id: "b26", text: "Die WHO rät, lange Sitzzeiten zu begrenzen und durch Bewegung zu ersetzen – auch leichte Bewegung zählt.", src: "WHO 2020 (Bull et al., Br J Sports Med)", kind: "leitlinie", ctx: ["sitzen"] },
  { id: "b27", text: "Gleichgewicht ist trainierbar: Bei Älteren senkten Gleichgewichtsübungen die Zahl der Stürze um rund ein Viertel.", src: "Sherrington et al. 2019, Cochrane", kind: "uebersicht", ctx: ["balance"], mech: ["balance"] },
  { id: "b28", text: "Regelmäßiges Dehnen der Hüftbeuger – aktiv oder gehalten – verbesserte in einer Studie die Hüftstreckung.", src: "Winters et al. 2004, Phys Ther", kind: "studie", ctx: ["sitzen", "ruecken"], mech: ["hueftbeuger", "oberschenkel_vorn"] },
  { id: "b29", text: "Dehnen macht beweglicher – laut einer Metaanalyse von 77 Studien fast unabhängig davon, wie lange oder oft man dehnt.", src: "Konrad et al. 2024, J Sport Health Sci", kind: "uebersicht", ctx: ["ruecken", "sitzen"], mech: ["beinrueckseite", "wade_dehnung", "gesaess_dehnung", "brust_oeffnen", "nacken_dehnung", "lat"] },
  { id: "b30", text: "Sehnengleit-Übungen gehören zur Handtherapie bei Kribbeln in den Fingern – die Studienlage ist allerdings dünn.", src: "Page et al. 2012, Cochrane", kind: "uebersicht", ctx: ["tippen"], mech: ["hand_mobil"] },
  { id: "b31", text: "Sitz-Steh-Tisch plus Begleitung: Büroangestellte saßen nach einem Jahr rund 80 Minuten weniger pro Arbeitstag.", src: "Edwardson et al. 2018, BMJ", kind: "studie", ctx: ["sitzen"] },
  { id: "b32", text: "Bildschirm etwa eine Armlänge entfernt, Oberkante leicht unter Augenhöhe – das entlastet Augen und Nacken.", src: "DGUV Information 215-410 (Bildschirmarbeit)", kind: "leitlinie", ctx: ["bildschirm"], mech: ["nacken_dehnung", "nacken_mobil"] },
  { id: "b33", text: "Progressive Muskelentspannung: erst bewusst anspannen, dann loslassen – so wird Entspannung spürbar.", src: "Methode nach Jacobson", kind: "praxis", ctx: ["stress"], mech: ["entspannung"] },
  { id: "b34", text: "Tastatur und Maus nah an den Körper, Handgelenke gerade, Schultern locker – das spart Haltearbeit.", src: "DGUV Information 215-410 (Bildschirmarbeit)", kind: "leitlinie", ctx: ["tippen"], mech: ["unterarm_dehnung", "schulter_mobil"] },
  { id: "b35", text: "Gleichgewicht trainiert man am besten nebenbei: zum Beispiel beim Zähneputzen auf einem Bein stehen.", src: "Praxis-Tipp", kind: "praxis", ctx: ["balance"], mech: ["balance"] },
  { id: "b36", text: "Arbeitende Muskeln nehmen Zucker aus dem Blut auf – dafür brauchen sie in diesem Moment nicht einmal Insulin.", src: "Physiologie (Muskelkontraktion und Zuckeraufnahme)", kind: "grundlagen", ctx: ["kraft", "sitzen"], mech: ["beinkraft", "gesaess", "rumpf"] },
  { id: "b37", text: "Bei unspezifischem Kreuzschmerz rät die Nationale Versorgungsleitlinie: aktiv bleiben statt schonen.", src: "NVL Nicht-spezifischer Kreuzschmerz", kind: "leitlinie", ctx: ["ruecken"], mech: ["ruecken_mobil", "rumpf", "hueftstreck"] },
];

const KEY = "kineo:wissen";
/** Entdeckte Happen: id → Zeitpunkt (ISO) */
export function seenBites(): Record<string, string> {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}"); return v && typeof v === "object" ? v as Record<string, string> : {}; } catch { return {}; }
}
/** Als entdeckt merken – gibt true zurück, wenn der Happen neu ist (dann informiert ein Ereignis die Wissensbox). */
export function markBiteSeen(id: string, at = new Date()): boolean {
  const s = seenBites();
  if (s[id]) return false;
  s[id] = at.toISOString();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* Speicher voll – nur nicht merken */ }
  try { window.dispatchEvent(new CustomEvent("kineo:wissen", { detail: id })); } catch { /* ohne Fenster (Tests) */ }
  return true;
}

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Passender Happen für die nächste Übung: gleiches Wirkprinzip vor gleicher Alltagssituation, Neues vor Bekanntem,
 *  in dieser Pause nichts doppelt. `salt` streut die Auswahl (z. B. Pausenbeginn + Position). */
export function pickBite(exId: string, opts: { seen?: Record<string, string>; skip?: Set<string>; salt?: string } = {}): Bite | null {
  const seen = opts.seen ?? seenBites(), skip = opts.skip ?? new Set<string>();
  const k = EX_MECH[exId];
  const ctx = k ? MECH[k].ctx : [];
  let best: Bite | null = null, bestS = -1;
  for (const b of BITES) {
    if (skip.has(b.id)) continue;
    let s = 0;
    if (k && b.mech?.includes(k)) s += 6;
    const ov = b.ctx.filter((c) => ctx.includes(c)).length;
    if (ov) s += 2 + ov + (b.ctx[0] === ctx[0] ? 1 : 0);
    if (s === 0) continue;
    if (!seen[b.id]) s += 5;
    s += (hash(`${opts.salt ?? ""}:${b.id}`) % 1000) / 1000;
    if (s > bestS) { bestS = s; best = b; }
  }
  return best;
}

/** Ein Happen für den Assistenten: bevorzugt noch nicht entdeckt, optional zu einer Alltagssituation. */
export function randomBite(ctx?: Ctx, salt = String(Date.now())): Bite {
  const seen = seenBites();
  const pool = BITES.filter((b) => !ctx || b.ctx.includes(ctx));
  const fresh = pool.filter((b) => !seen[b.id]);
  const list = fresh.length ? fresh : pool.length ? pool : BITES;
  return list[hash(salt) % list.length];
}
