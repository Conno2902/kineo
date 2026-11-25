// „Frag Kineo“ (Welle 11): Vorschläge beim Tippen – nur Sätze, die Kineo sicher versteht (geprüft in qa/assistant-w11-check.ts).
import { norm } from "@/lib/assistant";
import { t } from "@/i18n";

export const SUGGEST_BUERO = [
  "Was soll ich jetzt machen?", "Starte 3 Minuten", "Plane 5 Minuten Nacken", "Plane 5 Minuten Rücken", "Plane 3 Minuten Handgelenke", "Augenpause 2 Minuten",
  "2 Minuten diskret fürs Meeting", "Ich bin müde", "Ich bin gestresst", "Ich bin verspannt", "Wie war meine Woche?", "Wie war mein Monat?",
  "Befinden eintragen", "Wie geht es mir?", "Wirkt mein Programm?", "Welche Programme gibt es?", "Starte das Quiz", "Erzähl mir was Spannendes",
  "Wissensbox öffnen", "Was hilft gegen langes Sitzen?", "Was hilft bei müden Augen?", "Was hilft gegen Stress?", "Erkläre Kinn-Rückzug",
  "Stimme aus", "Stimme an", "Wochenziel 8", "Dunkles Design", "Wechsel ins Studio", "Öffne die Tageslinie", "Was kannst du?",
  "Ich mag keine Burpees", "Merk dir: ich habe meist 5 Minuten", "Was hast du dir gemerkt?",
  /* Welle 14 */ "Plane meinen Tag", "Plane morgen meinen Tag", "Mein Programm aus Lieblingsübungen", "Ich habe schlecht geschlafen",
];
export const SUGGEST_STUDIO = [
  "Was soll ich jetzt machen?", "Plane ein Studio-Workout", "Plane 45 Minuten Kraft", "Plane 30 Minuten Muskelaufbau", "Plane 45 Minuten Ausdauer",
  "Plane 30 Minuten Mobility", "Was fehlt mir?", "Wie war meine Woche?", "Meine Bestleistungen", "Wie viele Sätze diese Woche?", "Erkläre Kreuzheben",
  "Alternative zu Bankdrücken", "Ich bin müde", "Was ist ein Deload?", "Wechsel ins Büro", "Stimme aus", "Was kannst du?", "Starte das Quiz",
  /* Welle 14 */ "Ich habe Muskelkater in den Beinen", "Ich habe schlecht geschlafen", "Meine Lieblingsübungen als Workout",
];

export function suggestFor(q: string, list: string[]): string[] {
  const n = norm(q);
  if (n.length < 2) return [];
  const toks = n.split(" ").filter(Boolean);
  return list.map((s) => {
    const sn = norm(t(s)), words = sn.split(" ");
    if (sn === n) return { s, sc: -1 };
    let sc = 0;
    for (const tk of toks) {
      const w = words.findIndex((x) => x.startsWith(tk));
      if (w >= 0) sc += 3 - Math.min(2, w * 0.3); else if (sn.includes(tk)) sc += 1; else return { s, sc: -1 };
    }
    return { s, sc: sc - sn.length / 200 };
  }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 4).map((x) => t(x.s));
}

