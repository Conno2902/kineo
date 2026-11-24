// Wissensbox-Quiz „Stimmt das?“ (Welle 11): kurze Aussagen zum Bewegen im Büro – jede gehört zu einem Wissenshappen
// mit Quelle (data/knowledge.ts). Die Auflösung zeigt den Happen; beantwortete Happen gelten als entdeckt.
// Falsche Aussagen widersprechen dem Happen eindeutig – sie stellen keine neuen Behauptungen auf.
import { BITES, type Bite } from "@/data/knowledge";

export interface QuizItem { id: string; bite: string; claim: string; truth: boolean }

export const QUIZ: QuizItem[] = [
  { id: "q01", bite: "b06", claim: "Einfach aufstehen senkt den Blutzucker nach dem Essen schon deutlich.", truth: false },
  { id: "q02", bite: "b05", claim: "Viele kurze Gehpausen über den Tag können mehr bringen als eine lange am Stück.", truth: true },
  { id: "q03", bite: "b13", claim: "Am Bildschirm blinzeln wir ungefähr so oft wie sonst auch.", truth: false },
  { id: "q04", bite: "b07", claim: "Die Wadenmuskeln helfen, Blut aus den Beinen zurück zum Herzen zu pumpen.", truth: true },
  { id: "q05", bite: "b09", claim: "Es gibt die eine richtige Sitzhaltung, die man möglichst den ganzen Tag halten sollte.", truth: false },
  { id: "q06", bite: "b12", claim: "Bei Nackenbeschwerden im Büro hilft Kräftigen am besten.", truth: true },
  { id: "q07", bite: "b11", claim: "Damit Nackenschmerzen nachlassen, braucht es mindestens 20 Minuten Training am Stück.", truth: false },
  { id: "q08", bite: "b14", claim: "20-20-20: Alle 20 Minuten für 20 Sekunden in die Ferne schauen kann müde Augen entlasten.", truth: true },
  { id: "q09", bite: "b15", claim: "Sehr langsames Atmen – unter 10 Atemzüge pro Minute – kann beruhigen.", truth: true },
  { id: "q10", bite: "b17", claim: "Im Gehen fallen vielen Menschen mehr kreative Ideen ein als im Sitzen.", truth: true },
  { id: "q11", bite: "b18", claim: "Kurze Pausen bei der Büroarbeit kosten messbar Arbeitsleistung.", truth: false },
  { id: "q12", bite: "b25", claim: "Die WHO empfiehlt, an mindestens 2 Tagen pro Woche die großen Muskelgruppen zu kräftigen.", truth: true },
  { id: "q13", bite: "b24", claim: "Laut WHO zählt Bewegung erst ab 10 Minuten am Stück.", truth: false },
  { id: "q14", bite: "b27", claim: "Gleichgewicht lässt sich auch im Erwachsenenalter noch trainieren.", truth: true },
  { id: "q15", bite: "b29", claim: "Dehnen bringt nur etwas, wenn man jede Dehnung mindestens 2 Minuten hält.", truth: false },
  { id: "q16", bite: "b37", claim: "Bei unspezifischem Kreuzschmerz ist Schonen das Beste.", truth: false },
  { id: "q17", bite: "b36", claim: "Arbeitende Muskeln nehmen Zucker aus dem Blut auf – dafür brauchen sie in dem Moment nicht einmal Insulin.", truth: true },
  { id: "q18", bite: "b16", claim: "Bewusst zweimal einatmen und lang ausatmen kann die Stimmung heben.", truth: true },
  { id: "q19", bite: "b32", claim: "Der Bildschirm sollte möglichst nah stehen und die Oberkante über Augenhöhe liegen.", truth: false },
  { id: "q20", bite: "b02", claim: "Stundenlanges Sitzen kann die Gefäßfunktion der Beine schwächen – kurze Gehpausen wirken dagegen.", truth: true },
  { id: "q21", bite: "b22", claim: "Ein paarmal am Tag zügig Treppen steigen kann die Ausdauer messbar verbessern.", truth: true },
  { id: "q22", bite: "b20", claim: "Mikropausen von wenigen Minuten machen laut Studien etwas frischer und weniger müde.", truth: true },
  { id: "q23", bite: "b04", claim: "Gegen langes Sitzen helfen nur Gehpausen – Übungen am Platz bringen nichts.", truth: false },
  { id: "q24", bite: "b30", claim: "Sehnengleit-Übungen gegen Kribbeln in den Fingern sind sehr gut belegt.", truth: false },
  { id: "q25", bite: "b21", claim: "Drei zügige Minuten-Einheiten am Tag gingen in einer Großstudie mit geringerer Sterblichkeit einher.", truth: true },
  { id: "q26", bite: "b01", claim: "Alle 20 Minuten 2 Minuten locker gehen senkte in einer Studie den Blutzucker nach dem Essen.", truth: true },
  { id: "q27", bite: "b10", claim: "Übungen für Nacken und oberen Rücken können die Kopfhaltung verbessern.", truth: true },
  { id: "q28", bite: "b34", claim: "Die Maus möglichst weit weg vom Körper zu legen entlastet die Schulter.", truth: false },
  { id: "q29", bite: "b08", claim: "Der tiefe Wadenmuskel ermüdet im Sitzen schon nach wenigen Minuten.", truth: false },
];

export const biteOf = (q: QuizItem): Bite | undefined => BITES.find((b) => b.id === q.bite);

const KEY = "kineo:quiz";
export interface QuizState { ans: Record<string, { ok: boolean; at: string }>; rounds: number; best: number }
export function loadQuiz(): QuizState {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<QuizState> | null;
    return { ans: v?.ans && typeof v.ans === "object" ? v.ans : {}, rounds: typeof v?.rounds === "number" ? v.rounds : 0, best: typeof v?.best === "number" ? v.best : 0 };
  } catch { return { ans: {}, rounds: 0, best: 0 }; }
}
function store(s: QuizState) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* Speicher voll */ } }
export function recordAnswer(id: string, ok: boolean, at = new Date()) {
  const s = loadQuiz();
  s.ans[id] = { ok, at: at.toISOString() };
  store(s);
}
export function recordRound(score: number) {
  const s = loadQuiz();
  s.rounds += 1; s.best = Math.max(s.best, score);
  store(s);
}

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Runde: zuerst nie beantwortete, dann falsch beantwortete, dann der Rest – gemischt, aber reproduzierbar je `salt`. */
export function pickRound(n = 5, salt = String(Date.now()), state = loadQuiz()): QuizItem[] {
  const rank = (q: QuizItem) => (!state.ans[q.id] ? 0 : !state.ans[q.id].ok ? 1 : 2);
  const order = [...QUIZ].sort((a, b) => rank(a) - rank(b) || hash(`${salt}:${a.id}`) - hash(`${salt}:${b.id}`));
  const pick = order.slice(0, n);
  /* Nicht nur „stimmt“ oder nur „stimmt nicht“: mindestens je eine Aussage, wenn möglich */
  if (n >= 3 && (pick.every((q) => q.truth) || pick.every((q) => !q.truth))) {
    const other = order.slice(n).find((q) => q.truth !== pick[0].truth);
    if (other) pick[pick.length - 1] = other;
  }
  return pick.sort((a, b) => hash(`${salt}#${a.id}`) - hash(`${salt}#${b.id}`));
}
