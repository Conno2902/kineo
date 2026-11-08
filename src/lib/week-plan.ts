// Gemeinsamer Wochenplan Büro & Studio: was war, was ist geplant, was empfiehlt der Coach für die restlichen Tage.
// Grundsätze: ≥ 48 h zwischen harten Studio-Einheiten (Erholung), an Studio-freien Arbeitstagen Bewegungspausen
// als aktive Erholung und gegen langes Sitzen (WHO 2020: Sitzzeit unterbrechen), nach dem Studio sanfte Mobilität statt Zusatzlast.
import type { GymSession } from "@/lib/gym-gen";
import { gById } from "@/data/gym";

export type DayKind = "studio" | "studio-plan" | "studio-tipp" | "buero" | "buero-mobil" | "frei";
export interface WeekDay {
  date: Date; key: string; past: boolean; today: boolean; workday: boolean;
  breaks: number; breakMin: number; studio: number; studioMin: number; planned: boolean;
  kind: DayKind; region?: "huefte" | "schultern";
}
export interface WeekPlan { days: WeekDay[]; breaksDone: number; breaksGoal: number; studioDone: number; studioGoal: number; today: WeekDay }

const DAY = 864e5;
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const LOWER = new Set(["quadrizeps", "beinbeuger", "gesaess", "waden"]);

/** Hat die Einheit eher Beine oder Oberkörper belastet? (für die passende Pause am Folgetag) */
function regionOf(s: GymSession): "huefte" | "schultern" {
  let lo = 0, up = 0;
  s.items.forEach((it) => gById(it.exId)?.muscles.forEach((m) => { if (LOWER.has(m)) lo++; else up++; }));
  return lo >= up ? "huefte" : "schultern";
}

export function weekPlan({ history, weeklyGoal, workdays, sessions, events, studioGoal, now = new Date() }: {
  history: { at: string; minutes: number; completed?: boolean }[]; weeklyGoal: number; workdays: number[];
  sessions: GymSession[]; events?: Record<string, string>; studioGoal: number; now?: Date;
}): WeekPlan {
  const mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const todayKey = dayKey(now);
  const evDays = new Set(Object.keys(events ?? {}).map((ms) => dayKey(new Date(Number(ms)))));
  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(mon.getTime() + i * DAY + 12 * 36e5); date.setHours(0, 0, 0, 0);
    const key = dayKey(date);
    const br = history.filter((h) => dayKey(new Date(h.at)) === key);
    const st = sessions.filter((s) => dayKey(new Date(s.at)) === key);
    const today = key === todayKey;
    return { date, key, today, past: !today && date.getTime() < now.getTime(), workday: workdays.includes(date.getDay()),
      breaks: br.length, breakMin: br.reduce((a, h) => a + h.minutes, 0), studio: st.length, studioMin: st.reduce((a, s) => a + s.minutes, 0),
      planned: evDays.has(key), kind: "frei" };
  });
  const studioDone = days.reduce((a, d) => a + d.studio, 0);
  // Erst feste Termine und erledigte Einheiten, dann fehlende Einheiten mit Abstand auf freie Tage verteilen
  days.forEach((d) => { if (d.studio) d.kind = "studio"; else if (d.planned && !d.past) d.kind = "studio-plan"; });
  let open = Math.max(0, studioGoal - studioDone - days.filter((d) => d.kind === "studio-plan").length);
  const isStudio = (i: number) => i >= 0 && i < 7 && (days[i].kind === "studio" || days[i].kind === "studio-plan" || days[i].kind === "studio-tipp");
  const lastSession = sessions.length ? new Date(sessions[sessions.length - 1].at).getTime() : 0;
  // Erst Arbeitstage füllen, das Wochenende nur, wenn unter der Woche kein Platz mit Erholungsabstand ist
  for (const weekend of [false, true]) {
    for (let i = 0; i < 7 && open > 0; i++) {
      const d = days[i];
      if (d.past || d.kind !== "frei" || d.workday === weekend) continue;
      if (isStudio(i - 1) || isStudio(i + 1)) continue;
      if (d.today && now.getTime() - lastSession < 40 * 36e5) continue;
      d.kind = "studio-tipp"; open--;
    }
  }
  // Übrige Tage: Arbeitstage = Bewegungspausen, nach Studio sanfte Mobilität
  days.forEach((d, i) => {
    if (d.kind !== "frei") return;
    const prev = i > 0 ? days[i - 1] : null;
    const prevSession = prev?.studio ? sessions.filter((s) => dayKey(new Date(s.at)) === prev.key).pop() : null;
    if (d.workday) { d.kind = prev && (prev.kind === "studio" || prev.kind === "studio-plan") ? "buero-mobil" : "buero"; if (d.kind === "buero-mobil") d.region = prevSession ? regionOf(prevSession) : "huefte"; }
  });
  return { days, breaksDone: days.reduce((a, d) => a + d.breaks, 0), breaksGoal: weeklyGoal, studioDone, studioGoal, today: days.find((d) => d.today) ?? days[0] };
}
