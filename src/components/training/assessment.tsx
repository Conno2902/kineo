// Leistungs-Check: 12 Tests in 6 Fähigkeiten (Maximalkraft, Kraftausdauer, Schnellkraft, Ausdauer, Beweglichkeit, Gleichgewicht),
// Test-Pakete (Schnell-Check, Herz-Kreislauf, Studio komplett oder eigene Auswahl), Fitness-Score 0–100, Fitnessalter aus der VO2max,
// Spinnennetz mit Vorher/Nachher, Verlauf je Test, Nachtest-Erinnerung und Trainingsempfehlung.
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Activity, CalendarPlus, Check, ChevronDown, ChevronLeft, ChevronRight, Dumbbell, Footprints, Gauge, HeartPulse, Minus, Pause, PersonStanding, Play, Plus, Repeat, RotateCcw, SkipForward, Zap, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eyebrow, Panel, Segmented } from "@/components/movelet-ui";
import { mmss, say, sound, vibrate } from "@/components/training/training-shared";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { e1rm, type GGoal, type GymSession } from "@/lib/gym-gen";
import { addBreakToOutlook, getCalendarId } from "@/lib/outlook-calendar";
import {
  DIMS, dimScores, e1rmOf, fitnessAge, fitnessScore, FLEX_LEVELS, LIFTS, PACKS, RETEST_DAYS, scoreTest, SHOULDER_LEVELS, TEST_IDS, TEST_INFO, testAdvice, testDue, vo2FromCooper,
  type Assessment, type Dim, type Profile, type Sex, type TestId, type TestResult,
} from "@/lib/gym-tests";

const day = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "2-digit" });
const num = (v: string) => { const n = parseFloat(v.replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : undefined; };
const dec = (v: number) => String(v).replace(".", locale().startsWith("en") ? "." : ",");
const SCORE = ["", "ausbaufähig", "unterdurchschnittlich", "durchschnittlich", "gut", "sehr gut"];
const DIM_ICON: Record<Dim, LucideIcon> = { kraft: Dumbbell, kraftausdauer: Repeat, schnellkraft: Zap, ausdauer: HeartPulse, beweglichkeit: PersonStanding, gleichgewicht: Footprints };
const DIM_SHORT: Record<Dim, string> = { kraft: "Kraft", kraftausdauer: "Kraftausdauer", schnellkraft: "Schnellkraft", ausdauer: "Ausdauer", beweglichkeit: "Beweglichkeit", gleichgewicht: "Balance" };
/** Bei Puls-Tests und den Stufen-Tests (Beweglichkeit, Schulter) ist ein kleinerer Wert besser. */
const LOWER_BETTER = new Set<TestId>(["step", "ruhepuls", "beweglich", "schulter"]);
/** Gesundheits-Check mit Einschränkung: keine Maximal- und Sprungbelastung, kein Ausdauer-Maximaltest. */
const RESTRICTED_OUT = new Set<TestId>(["kraft", "ausdauer", "sprung"]);
const scoreWord = (v: number) => t(v >= 80 ? "sehr gut" : v >= 60 ? "gut" : v >= 40 ? "durchschnittlich" : v >= 20 ? "ausbaufähig" : "Einstieg");

export function AssessmentPanel({ tests, profile, sessions, weight, restricted, onSave, onGoal }: {
  tests: Assessment[]; profile?: Profile; sessions: GymSession[]; weight?: number; restricted: boolean;
  onSave: (a: Assessment, p: Profile) => void; onGoal: (g: GGoal, variant?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [openDim, setOpenDim] = useState<Dim | null>(null);
  const last = tests[tests.length - 1], prev = tests[tests.length - 2];
  const due = testDue(tests);
  const advice = last ? testAdvice(last) : [];
  const score = last ? fitnessScore(last) : null, prevScore = prev ? fitnessScore(prev) : null;
  const age = profile?.age ?? last?.profile?.age;
  const fAge = last ? fitnessAge(last, last.profile?.sex ?? profile?.sex) : null;
  const dims = last ? dimScores(last) : {}, pdims = prev ? dimScores(prev) : {};
  return (
    <Panel className="space-y-4 p-5" data-tour="tr-tests">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Leistungs-Check")}</Eyebrow>
          <h3 className="mt-1 flex items-center gap-2 text-lg font-semibold"><Gauge className="size-5 text-primary" aria-hidden="true" />
            {last ? t("Letzter Check am {d}", { d: day(last.at) }) : t("Wo stehst du gerade?")}</h3>
          <p className="mt-1 text-sm text-foreground/75">
            {!last ? t("Bis zu 12 Tests in 6 Fähigkeiten – vom 15-Minuten-Schnell-Check ohne Geräte bis zum kompletten Studio-Check. Jeder Test ist überspringbar.")
              : due.due ? t("Nachtest fällig – alle 6–8 Wochen zeigt, ob dein Training wirkt.") : t("Nächster Check in {n} Tagen.", { n: RETEST_DAYS - (due.days ?? 0) })}
          </p>
        </div>
        <Button onClick={() => setOpen(true)} variant={due.due ? "default" : "outline"}><Play aria-hidden="true" />{last ? t("Neuer Check") : t("Check starten")}</Button>
      </div>
      {!last && (
        <ul className="grid gap-2 sm:grid-cols-3">
          {PACKS.map((pk) => (
            <li key={pk.id} className="rounded-2xl border border-line bg-sunken/70 p-3">
              <p className="text-sm font-semibold">{t(pk.label)}</p>
              <p className="text-xs text-foreground/75">{t(pk.desc)}</p>
              <p className="mt-1 text-[11px] text-foreground/65">{pk.tests.map((id) => t(TEST_INFO[id].short)).join(" · ")}</p>
            </li>
          ))}
        </ul>
      )}
      {last && <RetestCalendar lastAt={last.at} />}
      {last && (
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,250px)_1fr]">
          <div className="space-y-2">
            <DimRadar cur={dims} prev={prev ? pdims : undefined} />
            {prev && <p className="text-center text-[11px] text-foreground/70">{t("Gestrichelt: Check vom {d}", { d: day(prev.at) })}</p>}
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-line bg-sunken/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/70">{t("Fitness-Score")}</p>
                <p className="text-3xl font-semibold tabular-nums">{score ?? "–"}<span className="text-sm font-medium text-foreground/70"> / 100</span></p>
                <p className="text-xs text-foreground/75">{score != null ? scoreWord(score) : ""}{score != null && prevScore != null && score !== prevScore ? ` · ${score > prevScore ? "+" : ""}${score - prevScore} ${t("seit dem letzten Check")}` : ""}</p>
                <p className="text-[11px] text-foreground/65">{t("aus {n} von 6 Fähigkeiten", { n: Object.keys(dims).length })}</p>
              </div>
              <div className="rounded-2xl border border-line bg-sunken/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/70">{t("Fitnessalter")}</p>
                <p className="text-3xl font-semibold tabular-nums">{fAge != null ? fAge : "–"}<span className="text-sm font-medium text-foreground/70"> {t("Jahre")}</span></p>
                <p className="text-xs text-foreground/75">{fAge == null ? t("Braucht den Cooper-Test oder die VO2max deiner Uhr.") : age ? (fAge < age ? t("{n} Jahre jünger als dein Alter", { n: age - fAge }) : fAge > age ? t("{n} Jahre älter als dein Alter", { n: fAge - age }) : t("entspricht deinem Alter")) : t("aus deiner VO2max geschätzt")}</p>
              </div>
            </div>
            <ul className="space-y-1.5">
              {DIMS.map((d) => {
                const v = dims[d.id]; const pv = pdims[d.id]; const Icon = DIM_ICON[d.id]; const isOpen = openDim === d.id;
                return (
                  <li key={d.id} className="rounded-xl border border-line">
                    <button type="button" onClick={() => setOpenDim(isOpen ? null : d.id)} aria-expanded={isOpen}
                      className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring">
                      <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="w-28 shrink-0 font-medium">{t(d.label)}</span>
                      <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-track" aria-hidden="true"><span className="block h-full rounded-full bg-primary" style={{ width: `${((v ?? 0) / 5) * 100}%` }} /></span>
                      <span className="w-24 shrink-0 text-right text-xs tabular-nums text-foreground/80">{v != null ? `${dec(v)} / 5` : t("nicht getestet")}{v != null && pv != null && v !== pv ? <span className={v > pv ? " text-[var(--mv-ok,#16a34a)]" : " text-[var(--mv-warn)]"}> {v > pv ? "▲" : "▼"}</span> : null}</span>
                      <ChevronDown className={cn("size-4 shrink-0 text-foreground/60 transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                    </button>
                    {isOpen && (
                      <ul className="space-y-1 border-t border-line px-3 py-2 text-xs">
                        {d.tests.map((id) => { const r = last.results[id]; const p = prev?.results[id]; const dt = r && p ? delta(id, r, p) : null;
                          return (
                            <li key={id} className="flex items-center gap-2">
                              <span className="w-36 shrink-0 text-foreground/85">{t(TEST_INFO[id].label)}</span>
                              <span className="min-w-0 flex-1 truncate text-foreground/75">{r ? `${rawText(id, r)} · ${t(SCORE[r.score])}` : t("nicht getestet")}</span>
                              {dt && <span className={cn("shrink-0 tabular-nums", dt.better ? "text-[var(--mv-ok,#16a34a)]" : dt.same ? "text-foreground/60" : "text-[var(--mv-warn)]")}>{dt.text}</span>}
                            </li>
                          ); })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
      {advice.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-line bg-sunken p-3">
          <p className="text-sm font-semibold">{t("Empfehlung des Coaches")}</p>
          {advice.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="min-w-0 flex-1">{a.text}</p>
              {a.goal && <Button size="sm" variant="outline" onClick={() => onGoal(a.goal!, a.variant)}>{t("Workout dazu")}<ChevronRight aria-hidden="true" /></Button>}
            </div>
          ))}
        </div>
      )}
      <p className="text-[11px] text-foreground/65">{t("Normwerte nach ACSM, YMCA-Stufentest, Einbeinstand-Normen (Springer et al. 2007) und gängigen Kraftstandards, nach Alter und Geschlecht – grobe Orientierung, keine Diagnose. Fitnessalter nach dem HUNT-Konzept (Nes et al. 2014, Med Sci Sports Exerc 46:1159–1165; Referenzwerte Loe et al. 2013, PLoS One 8:e64319) mit großer Unschärfe: Die Richtung zählt, nicht die Kommastelle.")}</p>
      {open && <Wizard profile={{ ...profile, weight: profile?.weight ?? weight }} sessions={sessions} restricted={restricted} onClose={() => setOpen(false)}
        onSave={(a, p) => { onSave(a, p); setOpen(false); }} />}
    </Panel>
  );
}

function rawText(id: TestId, r: TestResult) {
  if (id === "kraft") return `${dec(r.raw)} kg · ${r.detail ?? ""}`;
  if (id === "ausdauer") return r.raw < 100 ? (r.detail ?? "") : `${r.raw} m · ${r.detail ?? ""}`;
  if (id === "beweglich" || id === "schulter") return r.detail ?? "";
  if (id === "core" || id === "wandsitz" || id === "balance") return mmss(r.raw);
  if (id === "sprung") return `${r.raw} cm`;
  if (id === "step" || id === "ruhepuls") return t("{n} Schläge/Min", { n: r.raw });
  return `${r.raw} ${t("Wdh.")}`;
}
const RETEST_KEY = "movelet:retestEvent";
/** Nachtest als Outlook-Termin (6 Wochen nach dem letzten Check, 18 Uhr) – Outlook erinnert dann auch aufs Handy. */
function RetestCalendar({ lastAt }: { lastAt: string }) {
  const [saved, setSaved] = useState<{ for: string; when: string } | null>(() => { try { return JSON.parse(localStorage.getItem(RETEST_KEY) ?? "null"); } catch { return null; } });
  const [busy, setBusy] = useState(false);
  const when = useMemo(() => {
    const d = new Date(new Date(lastAt).getTime() + RETEST_DAYS * 864e5);
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const x = d.getTime() < tomorrow.getTime() ? tomorrow : d;
    x.setHours(18, 0, 0, 0);
    return x;
  }, [lastAt]);
  const fmt = (dt: Date) => dt.toLocaleString(locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const done = saved?.for === lastAt;
  const add = async () => {
    setBusy(true);
    try {
      const cal = await getCalendarId();
      await addBreakToOutlook(cal, when.getTime(), when.getTime() + 45 * 60_000, t("Kineo: Leistungs-Check (Nachtest)"),
        t("6 Wochen nach deinem letzten Check: dieselben Tests wiederholen und den Fortschritt sehen. In Kineo unter Studio › Fortschritt › Leistungs-Check starten."), { showAs: "busy", reminder: 24 * 60, categories: ["Kineo"] });
      const v = { for: lastAt, when: when.toISOString() };
      localStorage.setItem(RETEST_KEY, JSON.stringify(v)); setSaved(v);
      toast.success(t("Nachtest am {d} in Outlook eingetragen", { d: fmt(when) }));
    } catch { toast.error(t("Der Outlook-Eintrag hat nicht geklappt – bitte später noch einmal versuchen.")); }
    finally { setBusy(false); }
  };
  return done ? (
    <p className="flex items-center gap-2 rounded-xl bg-sunken px-3 py-2 text-sm"><Check className="size-4 shrink-0 text-primary" aria-hidden="true" />{t("Nachtest am {d} steht in deinem Outlook-Kalender.", { d: fmt(new Date(saved!.when)) })}</p>
  ) : (
    <Button variant="outline" className="h-auto min-h-11 w-full justify-start whitespace-normal py-2 text-left sm:w-auto" disabled={busy} onClick={() => void add()}><CalendarPlus aria-hidden="true" />{t("Nachtest am {d} in Outlook eintragen", { d: fmt(when) })}</Button>
  );
}

function delta(id: TestId, r: TestResult, p: TestResult) {
  const a = id === "ausdauer" ? (r.vo2 ?? r.raw) : r.raw, b = id === "ausdauer" ? (p.vo2 ?? p.raw) : p.raw;
  const d = Math.round((a - b) * 10) / 10;
  const better = LOWER_BETTER.has(id) ? d < 0 : d > 0;
  if (id === "beweglich" || id === "schulter") return { text: d === 0 ? t("gleich") : better ? t("besser") : t("schlechter"), better, same: d === 0 };
  return { text: `${d > 0 ? "+" : ""}${dec(d)}`, better, same: d === 0 };
}

/** Spinnennetz über die 6 Fähigkeiten (1–5), optional mit dem vorigen Check gestrichelt. */
function DimRadar({ cur, prev }: { cur: Partial<Record<Dim, number>>; prev?: Partial<Record<Dim, number>> }) {
  const S = 240, C = S / 2, R = 78, n = DIMS.length;
  const pt = (k: number, v: number) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / n; return [C + Math.cos(a) * (R * v) / 5, C + Math.sin(a) * (R * v) / 5]; };
  const poly = (d: Partial<Record<Dim, number>>) => DIMS.map((x, k) => pt(k, d[x.id] ?? 0).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[250px]" role="img"
      aria-label={t("Leistungsprofil: {list}", { list: DIMS.map((d) => `${t(d.label)} ${cur[d.id] != null ? dec(cur[d.id]!) : "–"}`).join(", ") })}>
      {[1, 2, 3, 4, 5].map((l) => <polygon key={l} points={DIMS.map((_, k) => pt(k, l).join(",")).join(" ")} fill="none" stroke="currentColor" strokeOpacity={l === 5 ? 0.25 : 0.1} />)}
      {DIMS.map((d, k) => { const [x, y] = pt(k, 5); const [lx, ly] = pt(k, 6.5); return <g key={d.id}><line x1={C} y1={C} x2={x} y2={y} stroke="currentColor" strokeOpacity="0.1" /><text x={lx} y={ly + 3} fontSize="9.5" fontWeight="600" textAnchor="middle" fill="currentColor" fillOpacity="0.8">{t(DIM_SHORT[d.id])}</text></g>; })}
      {prev && <polygon points={poly(prev)} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeDasharray="3 3" />}
      <polygon points={poly(cur)} fill="var(--primary)" fillOpacity="0.25" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
      {DIMS.map((d, k) => cur[d.id] != null ? <circle key={d.id} cx={pt(k, cur[d.id]!)[0]} cy={pt(k, cur[d.id]!)[1]} r="3" fill="var(--primary)" /> : null)}
    </svg>
  );
}

/* ───────── Geführter Test ───────── */
type Draft = Partial<Record<TestId, number>>;
type PackId = (typeof PACKS)[number]["id"] | "eigene";
function Wizard({ profile, sessions, restricted, onClose, onSave }: { profile: Profile; sessions: GymSession[]; restricted: boolean; onClose: () => void; onSave: (a: Assessment, p: Profile) => void }) {
  const [pack, setPack] = useState<PackId>("schnell");
  const [own, setOwn] = useState<TestId[]>(["push", "core", "ruhepuls"]);
  const ids = useMemo(() => (pack === "eigene" ? TEST_IDS.filter((x) => own.includes(x)) : PACKS.find((x) => x.id === pack)!.tests).filter((id) => !(restricted && RESTRICTED_OUT.has(id))), [pack, own, restricted]);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(profile);
  const [age, setAge] = useState(profile.age ? String(profile.age) : "");
  const [wt, setWt] = useState(profile.weight ? String(profile.weight).replace(".", ",") : "");
  const [draft, setDraft] = useState<Draft>({});
  const [lift, setLift] = useState("G-01");
  const [aus, setAus] = useState<"cooper" | "uhr">("cooper");
  const total = ids.length + 2;
  const id = step >= 1 && step <= ids.length ? ids[step - 1] : null;
  const prof = useMemo<Profile>(() => ({ ...p, age: num(age) ? Math.round(num(age)!) : undefined, weight: num(wt) }), [p, age, wt]);
  const results = useMemo(() => {
    const out: Partial<Record<TestId, TestResult>> = {};
    (Object.entries(draft) as [TestId, number][]).forEach(([k, v]) => { if (v != null && ids.includes(k)) out[k] = scoreTest(k, v, prof, k === "kraft" ? lift : k === "ausdauer" && aus === "uhr" ? "vo2" : undefined); });
    return out;
  }, [draft, prof, lift, aus, ids]);
  const set = (k: TestId, v: number | undefined) => setDraft((d) => ({ ...d, [k]: v }));
  const final: Assessment = { at: new Date().toISOString(), results, profile: prof };
  const fScore = fitnessScore(final), fAge = fitnessAge(final, prof.sex);
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="mv-train flex max-h-[94dvh] flex-col gap-3 overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">{t("Schritt {a} von {b}", { a: step + 1, b: total })}{id ? ` · ${t(DIMS.find((d) => d.tests.includes(id))?.label ?? "")}` : ""}</p>
          <DialogTitle>{step === 0 ? t("Leistungs-Check") : id ? t(TEST_INFO[id].label) : t("Dein Ergebnis")}</DialogTitle>
          <DialogDescription>{step === 0 ? t("Paket wählen und kurz zu dir – damit die Einordnung zu Alter und Geschlecht passt.") : id ? t(TEST_INFO[id].tip) : t("So verteilt sich deine Fitness heute.")}</DialogDescription>
        </DialogHeader>
        <div className="h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${((step + 1) / total) * 100}%` }} /></div>

        {step === 0 && (
          <div className="space-y-4">
            <fieldset>
              <legend className="mb-2"><Eyebrow>{t("Welcher Check?")}</Eyebrow></legend>
              <div className="grid gap-2" role="radiogroup" aria-label={t("Welcher Check?")}>
                {[...PACKS.map((pk) => ({ id: pk.id as PackId, label: pk.label, desc: pk.desc, tests: pk.tests })), { id: "eigene" as PackId, label: "Eigene Auswahl", desc: "Nur die Tests, die du heute machen willst.", tests: own }].map((pk) => {
                  const list = pk.tests.filter((x) => !(restricted && RESTRICTED_OUT.has(x)));
                  return (
                    <button key={pk.id} type="button" role="radio" aria-checked={pack === pk.id} onClick={() => setPack(pk.id)}
                      className={cn("mv-press rounded-2xl border px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring", pack === pk.id ? "border-primary bg-primary/10" : "border-line bg-sunken")}>
                      <span className="flex items-center justify-between gap-2"><span className="font-semibold">{t(pk.label)}</span><span className="shrink-0 text-xs tabular-nums text-foreground/70">{t("{n} Tests", { n: list.length })}</span></span>
                      <span className="block text-xs text-foreground/75">{t(pk.desc)}</span>
                      {pack === pk.id && pk.id !== "eigene" && <span className="mt-1 block text-[11px] text-foreground/70">{list.map((x) => t(TEST_INFO[x].short)).join(" · ")}</span>}
                    </button>
                  );
                })}
              </div>
              {pack === "eigene" && (
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={t("Tests wählen")}>
                  {TEST_IDS.filter((x) => !(restricted && RESTRICTED_OUT.has(x))).map((x) => (
                    <button key={x} type="button" aria-pressed={own.includes(x)} onClick={() => setOwn(own.includes(x) ? own.filter((y) => y !== x) : [...own, x])}
                      className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-ring", own.includes(x) ? "border-primary bg-primary/15" : "border-line bg-sunken")}>{t(TEST_INFO[x].label)}</button>
                  ))}
                </div>
              )}
            </fieldset>
            <Segmented label={t("Geschlecht (für Normwerte)")} value={p.sex ?? "x"} onChange={(v) => setP({ ...p, sex: v === "x" ? undefined : (v as Sex) })}
              options={[{ value: "w", label: t("Frau") }, { value: "m", label: t("Mann") }, { value: "x", label: t("Keine Angabe") }]} />
            {(profile.sex || profile.age || profile.weight) && <p className="-mt-2 text-xs text-foreground/70">{t("Aus Profil › Über dich übernommen. Änderst du hier etwas, wird das Profil mit aktualisiert.")}</p>}
            <div className="grid grid-cols-2 gap-2">
              <div><Label htmlFor="as-age" className="text-xs">{t("Alter")}</Label><Input id="as-age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} placeholder="35" /></div>
              <div><Label htmlFor="as-wt" className="text-xs">{t("Körpergewicht (kg)")}</Label><Input id="as-wt" inputMode="decimal" value={wt} onChange={(e) => setWt(e.target.value)} placeholder="80" /></div>
            </div>
            <ul className="space-y-1 rounded-xl border border-line bg-sunken p-3 text-sm">
              <li>• {t("Ausgeruht testen – nicht innerhalb von 48 h nach schwerem Training.")}</li>
              <li>• {t("10 Minuten aufwärmen. Reihenfolge wie vorgegeben, 3–5 Min Pause zwischen den Tests.")}</li>
              <li>• {t("Jeden Test kannst du überspringen oder an einem anderen Tag machen.")}</li>
              {restricted && <li className="text-warn">• {t("Laut Gesundheits-Check entfallen Maximalkraft-, Sprung- und Ausdauer-Maximaltest.")}</li>}
            </ul>
          </div>
        )}

        {id && (
          <div className="space-y-3">
            <ol className="space-y-1 text-sm">{TEST_INFO[id].how.map((h, k) => <li key={h} className="flex gap-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">{k + 1}</span>{t(h)}</li>)}</ol>
            {id === "kraft" && <StrengthInput sessions={sessions} lift={lift} setLift={setLift} value={draft.kraft} onChange={(v) => set("kraft", v)} />}
            {(id === "push" || id === "pull") && <Counter value={draft[id] ?? 0} onChange={(v) => set(id, v)} />}
            {(id === "core" || id === "wandsitz" || id === "balance") && <Stopwatch key={id} value={draft[id]} onChange={(v) => set(id, v)} />}
            {id === "ausdauer" && (
              <div className="space-y-3">
                <Segmented label={t("Wie misst du?")} value={aus} onChange={(v) => { setAus(v); set("ausdauer", undefined); }} options={[{ value: "cooper", label: t("Cooper-Test laufen") }, { value: "uhr", label: t("VO2max von der Uhr") }]} />
                {aus === "cooper" ? <Cooper value={draft.ausdauer} onChange={(v) => set("ausdauer", v)} />
                  : <NumberField id="as-vo2" label={t("VO2max laut Uhr (ml/kg/min)")} placeholder="45" value={draft.ausdauer} min={15} max={90} onChange={(v) => set("ausdauer", v)} hint={t("Viele Sportuhren schätzen die VO2max aus Lauf- oder Radeinheiten mit Puls – gut genug für den Verlauf.")} />}
              </div>
            )}
            {id === "sprung" && <NumberField id="as-jump" label={t("Bester von 3 Versuchen (cm)")} placeholder="200" value={draft.sprung} min={30} max={400} onChange={(v) => set("sprung", v)} />}
            {id === "step" && <StepTest value={draft.step} onChange={(v) => set("step", v)} />}
            {id === "ruhepuls" && (
              <div className="space-y-2">
                <NumberField id="as-rhr" label={t("Ruhepuls (Schläge/Min)")} placeholder="62" value={draft.ruhepuls} min={30} max={120} onChange={(v) => set("ruhepuls", v)} />
                {profile.restHr && draft.ruhepuls == null && <Button variant="outline" size="sm" onClick={() => set("ruhepuls", profile.restHr)}>{t("Aus dem Profil übernehmen: {n}", { n: profile.restHr })}</Button>}
              </div>
            )}
            {(id === "beweglich" || id === "schulter") && (
              <div className="grid gap-1.5" role="radiogroup" aria-label={t("Wie weit kommst du?")}>
                {(id === "beweglich" ? FLEX_LEVELS : SHOULDER_LEVELS).map((l, k) => (
                  <button key={l} type="button" role="radio" aria-checked={draft[id] === k} onClick={() => set(id, k)}
                    className={cn("mv-press rounded-xl border px-3 py-3 text-left text-sm", draft[id] === k ? "border-primary bg-primary/10 font-semibold" : "border-line bg-sunken")}>{t(l)}</button>
                ))}
              </div>
            )}
            {results[id] && <p className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm">{t("Einordnung")}: <b>{t(SCORE[results[id]!.score])}</b> ({results[id]!.score}/5){results[id]!.detail && id !== "beweglich" && id !== "schulter" ? ` · ${results[id]!.detail}` : ""}</p>}
          </div>
        )}

        {step === total - 1 && (
          <div className="space-y-3">
            {Object.keys(results).length ? (
              <>
                <DimRadar cur={dimScores(final)} />
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl border border-line bg-sunken p-2"><p className="text-[11px] text-foreground/70">{t("Fitness-Score")}</p><p className="text-2xl font-semibold tabular-nums">{fScore ?? "–"}</p><p className="text-[11px] text-foreground/70">{fScore != null ? `${scoreWord(fScore)} · ${t("aus {n} von 6 Fähigkeiten", { n: Object.keys(dimScores(final)).length })}` : ""}</p></div>
                  <div className="rounded-xl border border-line bg-sunken p-2"><p className="text-[11px] text-foreground/70">{t("Fitnessalter")}</p><p className="text-2xl font-semibold tabular-nums">{fAge ?? "–"}</p><p className="text-[11px] text-foreground/70">{fAge != null && prof.age ? (fAge <= prof.age ? t("{n} Jahre jünger", { n: prof.age - fAge }) : t("{n} Jahre älter", { n: fAge - prof.age })) : t("nur mit Ausdauertest")}</p></div>
                </div>
              </>
            ) : <p className="text-sm">{t("Noch kein Test eingetragen.")}</p>}
            <ul className="space-y-1 text-sm">{(Object.entries(results) as [TestId, TestResult][]).map(([k, r]) => <li key={k} className="flex justify-between gap-2"><span>{t(TEST_INFO[k].label)}</span><span className="font-semibold">{t(SCORE[r.score])} · {rawText(k, r)}</span></li>)}</ul>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <Button variant="ghost" onClick={() => (step ? setStep(step - 1) : onClose())}><ChevronLeft aria-hidden="true" />{step ? t("Zurück") : t("Abbrechen")}</Button>
          {id && draft[id] == null && <Button variant="ghost" onClick={() => setStep(step + 1)}><SkipForward aria-hidden="true" />{t("Überspringen")}</Button>}
          {step < total - 1
            ? <Button className="h-12 px-6" disabled={step === 0 && !ids.length} onClick={() => setStep(step + 1)}>{t("Weiter")}<ChevronRight aria-hidden="true" /></Button>
            : <Button className="h-12 px-6" disabled={!Object.keys(results).length} onClick={() => onSave(final, { ...prof, ...(draft.ruhepuls != null && results.ruhepuls ? { restHr: draft.ruhepuls } : {}) })}><Check aria-hidden="true" />{t("Speichern")}</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NumberField({ id, label, value, onChange, placeholder, min, max, hint }: { id: string; label: string; value?: number; onChange: (v: number | undefined) => void; placeholder?: string; min: number; max: number; hint?: string }) {
  const [v, setV] = useState(value != null ? String(value) : "");
  return (
    <div>
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Input id={id} inputMode="decimal" value={v} placeholder={placeholder} className="h-12 text-lg tabular-nums"
        onChange={(e) => { setV(e.target.value); const n = num(e.target.value); onChange(n != null && n >= min && n <= max ? Math.round(n * 10) / 10 : undefined); }} />
      {hint && <p className="mt-1 text-xs text-foreground/70">{hint}</p>}
    </div>
  );
}

/** YMCA-3-Minuten-Stufentest: Takt 96/Min (auf – auf – ab – ab), danach 1 Minute Puls zählen und eintragen. */
function StepTest({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const [phase, setPhase] = useState<"idle" | "step" | "count">("idle");
  const [t0, setT0] = useState(0);
  const now = useTicker(phase !== "idle");
  const beat = useRef(0);
  const el = phase === "idle" ? 0 : (now - t0) / 1000;
  const left = phase === "step" ? Math.max(0, Math.ceil(180 - el)) : phase === "count" ? Math.max(0, Math.ceil(60 - el)) : 180;
  useEffect(() => {
    if (phase !== "step") return;
    beat.current = 0;
    const h = window.setInterval(() => { const k = beat.current++; sound(k % 4 === 0 ? 990 : 740, 45); }, 625);
    return () => window.clearInterval(h);
  }, [phase]);
  useEffect(() => {
    if (phase === "step" && left === 0) { setPhase("count"); setT0(Date.now()); sound(990, 500); vibrate([150, 60, 150]); say(t("Stopp! Hinsetzen und sofort eine Minute Puls zählen.")); }
    else if (phase === "step" && left > 0 && left % 60 === 0 && left < 180) say(t("Noch {n} Minuten", { n: left / 60 }));
    if (phase === "count" && left === 0) { setPhase("idle"); sound(620, 400); say(t("Zeit! Trag deinen Puls ein.")); }
  }, [left, phase]);
  return (
    <div className="space-y-3">
      <div className="flex flex-col items-center gap-2">
        <button type="button" onClick={() => { if (phase === "idle") { setPhase("step"); setT0(Date.now()); say(t("Los! Auf, auf, ab, ab.")); } else setPhase("idle"); }}
          className={cn("mv-press grid size-44 place-items-center rounded-full border-4 focus-visible:outline-2 focus-visible:outline-ring", phase === "count" ? "border-[var(--mv-warn)] bg-[var(--mv-warn)]/10" : "border-primary bg-primary/10")}>
          <span>
            <span className="block text-5xl font-semibold tabular-nums">{mmss(left)}</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">{phase === "idle" ? t("Takt starten") : phase === "step" ? t("Steigen · 96 Takt") : t("Puls zählen")}</span>
          </span>
        </button>
        {phase === "step" && <p className="flex items-center gap-1.5 text-sm"><Activity className="size-4 text-primary" aria-hidden="true" />{t("Auf – auf – ab – ab, im Takt der Signale")}</p>}
      </div>
      <NumberField id="as-step" label={t("Puls in der Minute nach dem Test (Schläge/Min)")} placeholder="100" value={value} min={40} max={200} onChange={onChange} />
    </div>
  );
}

function StrengthInput({ sessions, lift, setLift, value, onChange }: { sessions: GymSession[]; lift: string; setLift: (l: string) => void; value?: number; onChange: (v: number | undefined) => void }) {
  const [kg, setKg] = useState(""); const [reps, setReps] = useState("");
  const fromTraining = useMemo(() => {
    const cut = Date.now() - 56 * 864e5;
    let best = 0;
    sessions.filter((s) => new Date(s.at).getTime() >= cut).forEach((s) => s.items.filter((x) => x.exId === lift).forEach((x) => x.sets.forEach((q) => {
      if (q.done && !q.warm && q.kg && q.reps && q.reps <= 10) best = Math.max(best, e1rm(q.kg, q.reps));
    })));
    return Math.round(best * 10) / 10;
  }, [sessions, lift]);
  const calc = (k: string, r: string) => { const a = num(k), b = num(r); onChange(a && b && b <= 10 ? e1rmOf(a, Math.round(b)) : undefined); };
  return (
    <div className="space-y-2">
      <Segmented label={t("Übung")} value={lift} onChange={(l) => { setLift(l); onChange(undefined); }} options={LIFTS.map((l) => ({ value: l.id, label: t(l.name) }))} />
      <div className="grid grid-cols-2 gap-2">
        <div><Label htmlFor="as-kg" className="text-xs">{t("Last (kg)")}</Label><Input id="as-kg" inputMode="decimal" value={kg} onChange={(e) => { setKg(e.target.value); calc(e.target.value, reps); }} /></div>
        <div><Label htmlFor="as-reps" className="text-xs">{t("Wiederholungen (1–10)")}</Label><Input id="as-reps" inputMode="numeric" value={reps} onChange={(e) => { setReps(e.target.value); calc(kg, e.target.value); }} /></div>
      </div>
      {fromTraining > 0 && <Button variant="outline" size="sm" onClick={() => onChange(fromTraining)}>{t("Aus deinem Training übernehmen: {v} kg", { v: String(fromTraining).replace(".", ",") })}</Button>}
      {value != null && <p className="text-sm">{t("Geschätztes Maximum")}: <b className="tabular-nums">{String(value).replace(".", ",")} kg</b></p>}
    </div>
  );
}

function Counter({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const inc = () => { const n = value + 1; onChange(n); sound(880, 60); vibrate(15); if (n % 5 === 0) say(String(n)); };
  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" onClick={inc} aria-label={t("Eine Wiederholung zählen")} className="mv-press grid size-44 place-items-center rounded-full border-4 border-primary bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring">
        <span><span className="block text-6xl font-semibold tabular-nums">{value}</span><span className="text-xs font-semibold uppercase tracking-wider text-primary">{t("Tippen = +1")}</span></span>
      </button>
      <div className="flex gap-2">
        <Button variant="outline" size="icon" className="size-11" aria-label={t("Eins weniger")} onClick={() => onChange(Math.max(0, value - 1))}><Minus aria-hidden="true" /></Button>
        <Button variant="outline" size="icon" className="size-11" aria-label={t("Eins mehr")} onClick={inc}><Plus aria-hidden="true" /></Button>
      </div>
    </div>
  );
}

function useTicker(on: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!on) return; const h = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(h); }, [on]);
  return now;
}

function Stopwatch({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const now = useTicker(start != null);
  const sec = start != null ? Math.floor((now - start) / 1000) : value ?? 0;
  useEffect(() => { if (start != null && sec > 0 && sec % 30 === 0) say(t("{n} Sekunden", { n: sec })); }, [sec, start]);
  const toggle = () => {
    if (start == null) { setStart(Date.now()); sound(990, 200); say(t("Los!")); }
    else { onChange(Math.floor((Date.now() - start) / 1000)); setStart(null); sound(620, 300); vibrate([100, 50, 100]); say(t("Stopp.")); }
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" onClick={toggle} className={cn("mv-press grid size-44 place-items-center rounded-full border-4 focus-visible:outline-2 focus-visible:outline-ring", start != null ? "border-[var(--mv-warn)] bg-[var(--mv-warn)]/10" : "border-primary bg-primary/10")}>
        <span><span className="block text-5xl font-semibold tabular-nums">{mmss(sec)}</span><span className="flex items-center justify-center gap-1 text-xs font-semibold uppercase tracking-wider">{start != null ? <><Pause className="size-3.5" aria-hidden="true" />{t("Stopp")}</> : <><Play className="size-3.5" aria-hidden="true" />{t("Start")}</>}</span></span>
      </button>
      {value != null && start == null && <Button variant="ghost" size="sm" onClick={() => onChange(undefined)}><RotateCcw aria-hidden="true" />{t("Neu messen")}</Button>}
    </div>
  );
}

function Cooper({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  const [end, setEnd] = useState<number | null>(null);
  const now = useTicker(end != null);
  const left = end != null ? Math.max(0, Math.ceil((end - now) / 1000)) : 720;
  useEffect(() => {
    if (end == null) return;
    if (left === 0) { setEnd(null); sound(990, 600); vibrate([200, 80, 200]); say(t("Zeit! Trag deine Meter ein.")); return; }
    if (left % 60 === 0 && left < 720) { sound(740, 120); if ([360, 120, 60].includes(left)) say(t("Noch {n} Minuten", { n: left / 60 })); }
  }, [left, end]);
  const [m, setM] = useState(value ? String(value) : "");
  return (
    <div className="space-y-3">
      <div className="flex flex-col items-center gap-2">
        <button type="button" onClick={() => { if (end == null) { setEnd(Date.now() + 720_000); sound(990, 200); say(t("Los! 12 Minuten.")); } else setEnd(null); }}
          className="mv-press grid size-44 place-items-center rounded-full border-4 border-primary bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring">
          <span><span className="block text-5xl font-semibold tabular-nums">{mmss(left)}</span><span className="text-xs font-semibold uppercase tracking-wider text-primary">{end != null ? t("Abbrechen") : t("12-Min-Timer starten")}</span></span>
        </button>
      </div>
      <div><Label htmlFor="as-m" className="text-xs">{t("Gelaufene Meter")}</Label>
        <Input id="as-m" inputMode="numeric" value={m} onChange={(e) => { setM(e.target.value); const v = num(e.target.value); onChange(v && v > 600 ? Math.round(v) : undefined); }} placeholder="2400" /></div>
      {value != null && <p className="text-sm">{t("Geschätzte VO2max")}: <b>{String(vo2FromCooper(value)).replace(".", ",")}</b> ml/kg/min</p>}
    </div>
  );
}
