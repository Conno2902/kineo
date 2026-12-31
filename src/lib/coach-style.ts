// Sprechstile des Coaches: Wie klingt Kineo, wenn er mit dir spricht?
//
// Der Ton ist ein eigenes Feld – unabhängig von Stimme und Tempo. „Klar" ist der
// bisherige Ton, „Motivierend" gibt mehr Gas, „Cool" spricht modern und knapp,
// „Ruhig" ist der Ton für entspannte Einheiten.
//
// Die Sätze sind bewusst kurz und werden vorgelesen – geschriebene Sprache.
// Jeder Stil hat dieselben Rollen (Praise, Push, Pause, Zehn Sekunden …), damit der
// Player jeden Stil gleich einsetzen kann.

export type CoachStyle = "klar" | "motiviert" | "cool" | "ruhig";

export const COACH_STYLES: { id: CoachStyle; label: string; desc: string }[] = [
  { id: "klar", label: "Klar", desc: "Sachlich und freundlich – wie ein guter Trainer, der sagt, was zu tun ist." },
  { id: "motiviert", label: "Motivierend", desc: "Mehr Anfeuerung: Du schaffst das, letzte Wiederholung, alles rein." },
  { id: "cool", label: "Cool", desc: "Modern und knapp: „Let's go“, „sauber“, „easy“ – ohne Anstrengung zu klingen." },
  { id: "ruhig", label: "Ruhig", desc: "Leise und gelassen: Atmung, Technik, Tempo – für lockere Einheiten." },
];

const STYLE_KEY = "kineo:coachStyle";

export function getCoachStyle(): CoachStyle {
  try {
    const v = localStorage.getItem(STYLE_KEY);
    if (v === "klar" || v === "motiviert" || v === "cool" || v === "ruhig") return v;
  } catch { /* kein Speicher */ }
  return "klar";
}

export function setCoachStyle(v: CoachStyle): void {
  try { localStorage.setItem(STYLE_KEY, v); } catch { /* voll */ }
}

export function coachStyleLabel(v: CoachStyle): string {
  return COACH_STYLES.find((x) => x.id === v)?.label ?? "Klar";
}

/** Ein Satz je Rolle und Stil. {n} etc. werden vom Aufrufer ersetzt. */
export interface CoachLines {
  praise: string[];
  push: string[];
  pushLast: string[];
  hold10: string[];
  halfTime: string[];
  lastEx: string[];
  int10: string[];
  intMid: string[];
  blockDone: string[];
  restStart: (sec: number) => string;
  tenSeconds: (name?: string, kg?: string) => string;
}

const LINES: Record<CoachStyle, CoachLines> = {
  klar: {
    praise: ["Sauber.", "Gut gemacht.", "Stark.", "Starker Satz.", "Richtig gut."],
    push: ["Jetzt wird's schwer – genau diese Wiederholungen bringen dich weiter.", "Noch zwei, drei saubere. Du schaffst das!", "Bleib dran. Technik sauber, Kopf ruhig.", "Das ist der Teil, der zählt. Weiter!"],
    pushLast: ["Letzter Satz – hol dir die letzten sauberen Wiederholungen.", "Letzter Satz. Alles rein, was sauber geht!", "Das ist der letzte. Jetzt nochmal alles!"],
    hold10: ["Noch zehn Sekunden halten!", "Zehn Sekunden noch – durchhalten!"],
    halfTime: ["Halbzeit im Workout – läuft richtig gut.", "Die Hälfte ist geschafft."],
    lastEx: ["Letzte Übung. Nochmal alles geben.", "Endspurt – die letzte Übung."],
    int10: ["Noch zehn Sekunden!", "Letzte zehn – alles raus!", "Zehn Sekunden, durchziehen!"],
    intMid: ["Halbzeit. Atmung kontrollieren.", "Gut so, Rhythmus halten.", "Weiter so – gleichmäßig bleiben."],
    blockDone: ["Block geschafft. Stark!"],
    restStart: (sec) => `${sec} Sekunden Pause.`,
    tenSeconds: (name, kg) => (name ? `Noch zehn Sekunden. Mach dich bereit für ${name}.` : kg ? `Noch zehn Sekunden. Gleich ${kg} Kilo.` : "Noch zehn Sekunden."),
  },
  motiviert: {
    praise: ["Läuft bei dir!", "Stark, weiter so!", "Das war sauber.", "Genau so. Mach weiter.", "Richtig gut unterwegs."],
    push: ["Komm, noch zwei – die zählen doppelt!", "Das ist der Punkt, an dem du wächst. Weiter!", "Du schaffst das. Sauber und stark!", "Nicht nachlassen – du bist näher dran, als du denkst!", "Alles rein, was geht!"],
    pushLast: ["Letzter Satz – hol dir alles!", "Jetzt zeigt sich, was du drauf hast. Alles rein!", "Der letzte Satz. Gib ihm alles!"],
    hold10: ["Zehn Sekunden noch – durchhalten, du bist stark!", "Noch zehn! Bleib dran!"],
    halfTime: ["Halbzeit – du rockst das!", "Die Hälfte geschafft. Weiter, du bist auf Kurs!"],
    lastEx: ["Letzte Übung – jetzt nochmal alles geben!", "Endspurt! Zeig, was du drauf hast."],
    int10: ["Zehn Sekunden – alles raus!", "Letzte zehn! Gib alles!", "Durchziehen! Du bist stark!"],
    intMid: ["Halbzeit – bleib dran!", "Sieht gut aus. Rhythmus halten!", "Weiter so, du machst das stark!"],
    blockDone: ["Block durch! Richtig stark!", "Geschafft – sauber gearbeitet!"],
    restStart: (sec) => `Geschafft! ${sec} Sekunden Pause – du hast sie dir verdient.`,
    tenSeconds: (name, kg) => (name ? `Zehn Sekunden! Mach dich bereit für ${name}.` : kg ? `Zehn Sekunden! Gleich ${kg} Kilo – los!` : "Zehn Sekunden! Jetzt los!"),
  },
  cool: {
    praise: ["Sauber.", "Easy.", "Läuft.", "Stark.", "Genau so.", "Nice."],
    push: ["Noch zwei. Easy.", "Kopf ruhig, weiter.", "Bleib dran. Sauber.", "Jetzt zählt's. Los.", "Nicht nachlassen.", "Noch zwei – dann bist du durch."],
    pushLast: ["Letzter. Alles rein.", "Last set. Jetzt echt alles.", "Nochmal alles – dann bist du durch."],
    hold10: ["Zehn Sekunden. Halten.", "Zehn noch – bleib locker."],
    halfTime: ["Halbzeit. Läuft.", "Halfway. Weiter."],
    lastEx: ["Letzte Übung. Endspurt.", "Last one. Gib Gas."],
    int10: ["Zehn Sekunden. Go.", "Letzte zehn – raus damit.", "Zehn noch – durchziehen."],
    intMid: ["Halbzeit. Läuft.", "Sauber. Rhythmus halten.", "Weiter, gleichmäßig bleiben."],
    blockDone: ["Block durch. Stark.", "Geschafft. Läuft."],
    restStart: (sec) => `${sec} Sekunden Pause. Kurz durchatmen.`,
    tenSeconds: (name, kg) => (name ? `Zehn Sekunden. Bereit für ${name}.` : kg ? `Zehn Sekunden. ${kg} Kilo – go.` : "Zehn Sekunden."),
  },
  ruhig: {
    praise: ["Sehr schön.", "Ruhig und sauber.", "Gut gemacht.", "Das fühlt sich stimmig an."],
    push: ["Bleib ruhig. Die Technik ist wichtiger als das Tempo.", "Langsam und kontrolliert.", "Atme weiter, bleib im Rhythmus.", "Noch zwei – in deinem Tempo."],
    pushLast: ["Letzter Satz – ruhig und sauber zu Ende bringen.", "Letzter Satz. Nimm dir Zeit."],
    hold10: ["Noch zehn Sekunden. Ruhig halten.", "Zehn Sekunden – ruhig weiteratmen."],
    halfTime: ["Halbzeit. Schöne Arbeit bisher.", "Die Hälfte ist geschafft. Bleib im Rhythmus."],
    lastEx: ["Letzte Übung. Ruhig zu Ende bringen.", "Endspurt – bleib dabei."],
    int10: ["Noch zehn Sekunden. Ruhig bleiben.", "Zehn Sekunden – weiteratmen."],
    intMid: ["Halbzeit. Atmung kontrollieren.", "Schön gleichmäßig.", "Weiter so – ruhig bleiben."],
    blockDone: ["Block geschafft. Sehr schön."],
    restStart: (sec) => `${sec} Sekunden Pause. Atme aus.`,
    tenSeconds: (name, kg) => (name ? `Noch zehn Sekunden. Gleich ${name}.` : kg ? `Noch zehn Sekunden. Gleich ${kg} Kilo.` : "Noch zehn Sekunden."),
  },
};

/** Alle Sätze eines Stils (für QA und Übersetzungsprüfung). */
export function styleLines(style: CoachStyle): CoachLines {
  return LINES[style] ?? LINES.klar;
}
