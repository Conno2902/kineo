// Leistungs-Check: geführter Test (6 Bereiche) mit Spinnennetz, Verlauf, Nachtest-Erinnerung und Trainingsempfehlung.
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Gauge, Minus, Pause, Play, Plus, RotateCcw, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eyebrow, Panel, Segmented } from "@/components/movelet-ui";
import { mmss, say, sound, vibrate } from "@/components/training/training-shared";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { e1rm, type GGoal, type GymSession } from "@/lib/gym-gen";
import {
  e1rmOf, FLEX_LEVELS, LIFTS, RETEST_DAYS, scoreTest, TEST_IDS, TEST_INFO, testAdvice, testDue, vo2FromCooper,
  type Assessment, type Profile, type Sex, type TestId, type TestResult,
} from "@/lib/gym-tests";

const day = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "2-digit" });
const num = (v: string) => { const n = parseFloat(v.replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : undefined; };
const SCORE = ["", "ausbaufähig", "unterdurchschnittlich", "durchschnittlich", "gut", "sehr gut"];

export function AssessmentPanel({ tests, profile, sessions, weight, restricted, onSave, onGoal }: {
  tests: Assessment[]; profile?: Profile; sessions: GymSession[]; weight?: number; restricted: boolean;
  onSave: (a: Assessment, p: Profile) => void; onGoal: (g: GGoal, variant?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const last = tests[tests.length - 1], prev = tests[tests.length - 2];
  const due = testDue(tests);
  const advice = last ? testAdvice(last) : [];
  return (
    <Panel className="space-y-4 p-5" data-tour="tr-tests">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Leistungs-Check")}</Eyebrow>
          <h3 className="mt-1 flex items-center gap-2 text-lg font-semibold"><Gauge className="size-5 text-primary" aria-hidden="true" />
            {last ? t("Letzter Check am {d}", { d: day(last.at) }) : t("Wo stehst du gerade?")}</h3>
          <p className="mt-1 text-sm text-foreground/75">
            {!last ? t("Sechs kurze Tests: Kraft, Drücken, Ziehen, Rumpf, Ausdauer und Beweglichkeit. Dauert etwa 30 Minuten, jeder Test ist überspringbar.")
              : due.due ? t("Nachtest fällig – alle 6–8 Wochen zeigt, ob dein Training wirkt.") : t("Nächster Check in {n} Tagen.", { n: RETEST_DAYS - (due.days ?? 0) })}
          </p>
        </div>
        <Button onClick={() => setOpen(true)} variant={due.due ? "default" : "outline"}><Play aria-hidden="true" />{last ? t("Neuer Check") : t("Check starten")}</Button>
      </div>
      {last && (
        <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,240px)_1fr]">
          <Radar cur={last} prev={prev} />
          <ul className="space-y-1.5 text-sm">
            {TEST_IDS.map((id) => {
              const r = last.results[id]; const p = prev?.results[id];
              return (
                <li key={id} className="flex items-center gap-2">
                  <span className="w-28 shrink-0 text-foreground/80">{t(TEST_INFO[id].short)}</span>
                  <span className="flex gap-0.5" aria-label={r ? t("{s} von 5", { s: r.score }) : t("nicht getestet")}>
                    {[1, 2, 3, 4, 5].map((k) => <span key={k} className={cn("h-2 w-4 rounded-full", r && k <= r.score ? "bg-primary" : "bg-track")} />)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs text-foreground/70">
                    {r ? `${rawText(id, r)}${p ? ` · ${deltaText(id, r, p)}` : ""}` : t("nicht getestet")}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {advice.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-line bg-sunken p-3">
          <p className="text-sm font-semibold">{t("Empfehlung des Coaches")}</p>
          {advice.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="min-w-0 flex-1">{a.text}</p>
              {a.goal && <Button size="sm" variant="outline" onClick={() => onGoal(a.goal!, a.variant)}>{t("Training dazu")}<ChevronRight aria-hidden="true" /></Button>}
            </div>
          ))}
        </div>
      )}
      <p className="text-[11px] text-foreground/65">{t("Normwerte nach ACSM und gängigen Kraftstandards, nach Alter und Geschlecht – grobe Orientierung, keine Diagnose. Am besten ausgeruht testen: nicht innerhalb von 48 h nach schwerem Training und nicht in einer lockeren Woche.")}</p>
      {open && <Wizard profile={{ ...profile, weight: profile?.weight ?? weight }} sessions={sessions} restricted={restricted} onClose={() => setOpen(false)}
        onSave={(a, p) => { onSave(a, p); setOpen(false); }} />}
    </Panel>
  );
}

function rawText(id: TestId, r: TestResult) {
  if (id === "kraft") return `${String(r.raw).replace(".", ",")} kg · ${r.detail ?? ""}`;
  if (id === "ausdauer") return `${r.raw} m · ${r.detail ?? ""}`;
  if (id === "beweglich") return r.detail ?? "";
  if (id === "core") return mmss(r.raw);
  return `${r.raw} ${t("Wdh.")}`;
}
function deltaText(id: TestId, r: TestResult, p: TestResult) {
  if (id === "beweglich") return r.raw < p.raw ? t("besser") : r.raw > p.raw ? t("schlechter") : t("gleich");
  const d = Math.round((r.raw - p.raw) * 10) / 10;
  return `${d > 0 ? "+" : ""}${String(d).replace(".", ",")}`;
}

function Radar({ cur, prev }: { cur: Assessment; prev?: Assessment }) {
  const S = 220, C = S / 2, R = 78;
  const pt = (k: number, v: number) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / TEST_IDS.length; return [C + Math.cos(a) * (R * v) / 5, C + Math.sin(a) * (R * v) / 5]; };
  const poly = (a: Assessment) => TEST_IDS.map((id, k) => pt(k, a.results[id]?.score ?? 0).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[240px]" role="img"
      aria-label={t("Leistungsprofil: {list}", { list: TEST_IDS.map((id) => `${t(TEST_INFO[id].short)} ${cur.results[id]?.score ?? "–"}`).join(", ") })}>
      {[1, 2, 3, 4, 5].map((l) => <polygon key={l} points={TEST_IDS.map((_, k) => pt(k, l).join(",")).join(" ")} fill="none" stroke="currentColor" strokeOpacity={l === 5 ? 0.25 : 0.1} />)}
      {TEST_IDS.map((id, k) => { const [x, y] = pt(k, 5); const [lx, ly] = pt(k, 6.4); return <g key={id}><line x1={C} y1={C} x2={x} y2={y} stroke="currentColor" strokeOpacity="0.1" /><text x={lx} y={ly + 3} fontSize="9" textAnchor="middle" fill="currentColor" fillOpacity="0.75">{t(TEST_INFO[id].short)}</text></g>; })}
      {prev && <polygon points={poly(prev)} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeDasharray="3 3" />}
      <polygon points={poly(cur)} fill="var(--primary)" fillOpacity="0.25" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/* ───────── Geführter Test ───────── */
type Draft = Partial<Record<TestId, number>>;
function Wizard({ profile, sessions, restricted, onClose, onSave }: { profile: Profile; sessions: GymSession[]; restricted: boolean; onClose: () => void; onSave: (a: Assessment, p: Profile) => void }) {
  const ids = TEST_IDS.filter((id) => !(restricted && (id === "kraft" || id === "ausdauer")));
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(profile);
  const [age, setAge] = useState(profile.age ? String(profile.age) : "");
  const [wt, setWt] = useState(profile.weight ? String(profile.weight).replace(".", ",") : "");
  const [draft, setDraft] = useState<Draft>({});
  const [lift, setLift] = useState("G-01");
  const total = ids.length + 2;
  const id = step >= 1 && step <= ids.length ? ids[step - 1] : null;
  const prof: Profile = { ...p, age: num(age) ? Math.round(num(age)!) : undefined, weight: num(wt) };
  const results = useMemo(() => {
    const out: Partial<Record<TestId, TestResult>> = {};
    (Object.entries(draft) as [TestId, number][]).forEach(([k, v]) => { if (v != null) out[k] = scoreTest(k, v, prof, k === "kraft" ? lift : undefined); });
    return out;
  }, [draft, prof, lift]);
  const set = (k: TestId, v: number | undefined) => setDraft((d) => ({ ...d, [k]: v }));
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="mv-train flex max-h-[94dvh] flex-col gap-3 overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">{t("Schritt {a} von {b}", { a: step + 1, b: total })}</p>
          <DialogTitle>{step === 0 ? t("Leistungs-Check") : id ? t(TEST_INFO[id].label) : t("Dein Ergebnis")}</DialogTitle>
          <DialogDescription>{step === 0 ? t("Kurz zu dir – damit die Einordnung zu Alter und Geschlecht passt. Alles optional.") : id ? t(TEST_INFO[id].tip) : t("So verteilt sich deine Fitness heute.")}</DialogDescription>
        </DialogHeader>
        <div className="h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${((step + 1) / total) * 100}%` }} /></div>

        {step === 0 && (
          <div className="space-y-3">
            <Segmented label={t("Geschlecht (für Normwerte)")} value={p.sex ?? "x"} onChange={(v) => setP({ ...p, sex: v === "x" ? undefined : (v as Sex) })}
              options={[{ value: "w", label: t("Frau") }, { value: "m", label: t("Mann") }, { value: "x", label: t("Keine Angabe") }]} />
            {(profile.sex || profile.age || profile.weight) && <p className="text-xs text-foreground/70">{t("Aus Profil › Über dich übernommen. Änderst du hier etwas, wird das Profil mit aktualisiert.")}</p>}
            <div className="grid grid-cols-2 gap-2">
              <div><Label htmlFor="as-age" className="text-xs">{t("Alter")}</Label><Input id="as-age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} placeholder="35" /></div>
              <div><Label htmlFor="as-wt" className="text-xs">{t("Körpergewicht (kg)")}</Label><Input id="as-wt" inputMode="decimal" value={wt} onChange={(e) => setWt(e.target.value)} placeholder="80" /></div>
            </div>
            <ul className="space-y-1 rounded-xl border border-line bg-sunken p-3 text-sm">
              <li>• {t("Ausgeruht testen – nicht innerhalb von 48 h nach schwerem Training.")}</li>
              <li>• {t("10 Minuten aufwärmen. Reihenfolge wie vorgegeben, 3–5 Min Pause zwischen den Tests.")}</li>
              <li>• {t("Jeden Test kannst du überspringen oder an einem anderen Tag machen.")}</li>
              {restricted && <li className="text-warn">• {t("Laut Gesundheits-Check entfallen der Maximalkraft- und der Ausdauertest.")}</li>}
            </ul>
          </div>
        )}

        {id && (
          <div className="space-y-3">
            <ol className="space-y-1 text-sm">{TEST_INFO[id].how.map((h, k) => <li key={h} className="flex gap-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">{k + 1}</span>{t(h)}</li>)}</ol>
            {id === "kraft" && <StrengthInput sessions={sessions} lift={lift} setLift={setLift} value={draft.kraft} onChange={(v) => set("kraft", v)} />}
            {(id === "push" || id === "pull") && <Counter value={draft[id] ?? 0} onChange={(v) => set(id, v)} />}
            {id === "core" && <Stopwatch value={draft.core} onChange={(v) => set("core", v)} />}
            {id === "ausdauer" && <Cooper value={draft.ausdauer} onChange={(v) => set("ausdauer", v)} />}
            {id === "beweglich" && (
              <div className="grid gap-1.5" role="radiogroup" aria-label={t("Wie weit kommst du?")}>
                {FLEX_LEVELS.map((l, k) => (
                  <button key={l} type="button" role="radio" aria-checked={draft.beweglich === k} onClick={() => set("beweglich", k)}
                    className={cn("mv-press rounded-xl border px-3 py-3 text-left text-sm", draft.beweglich === k ? "border-primary bg-primary/10 font-semibold" : "border-line bg-sunken")}>{t(l)}</button>
                ))}
              </div>
            )}
            {results[id] && <p className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm">{t("Einordnung")}: <b>{t(SCORE[results[id]!.score])}</b> ({results[id]!.score}/5){results[id]!.detail && id !== "beweglich" ? ` · ${results[id]!.detail}` : ""}</p>}
          </div>
        )}

        {step === total - 1 && (
          <div className="space-y-3">
            {Object.keys(results).length ? <Radar cur={{ at: new Date().toISOString(), results }} /> : <p className="text-sm">{t("Noch kein Test eingetragen.")}</p>}
            <ul className="space-y-1 text-sm">{(Object.entries(results) as [TestId, TestResult][]).map(([k, r]) => <li key={k} className="flex justify-between gap-2"><span>{t(TEST_INFO[k].label)}</span><span className="font-semibold">{t(SCORE[r.score])} · {r.score}/5</span></li>)}</ul>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <Button variant="ghost" onClick={() => (step ? setStep(step - 1) : onClose())}><ChevronLeft aria-hidden="true" />{step ? t("Zurück") : t("Abbrechen")}</Button>
          {id && draft[id] == null && <Button variant="ghost" onClick={() => setStep(step + 1)}><SkipForward aria-hidden="true" />{t("Überspringen")}</Button>}
          {step < total - 1
            ? <Button className="h-12 px-6" onClick={() => setStep(step + 1)}>{t("Weiter")}<ChevronRight aria-hidden="true" /></Button>
            : <Button className="h-12 px-6" disabled={!Object.keys(results).length} onClick={() => onSave({ at: new Date().toISOString(), results, profile: prof }, prof)}><Check aria-hidden="true" />{t("Speichern")}</Button>}
        </div>
      </DialogContent>
    </Dialog>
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
