// Planungs-Bausteine im Trainingsmodus: Tagesform, Trainingsblock/Hyrox-Countdown, Favoriten, Ergometer-Bestzeiten.
import { useState } from "react";
import { BatteryMedium, CalendarRange, Dumbbell, Eye, Flag, Gauge, Play, Repeat, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eyebrow, Panel, Segmented } from "@/components/movelet-ui";
import { t, tn, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { estItem, GOAL_LABEL, type GGoal, type Workout } from "@/lib/gym-gen";
import {
  blockPhase, mondayOf, READINESS_Q, readinessEffect, todayKey, type Block, type ErgBench, type Level3, type Phase, type Readiness, type SavedWorkout,
} from "@/lib/gym-plan";

const LV: Level3[] = [1, 3, 5];

/** Tagesform in 4 Fragen à 3 Stufen – ein Tipp pro Zeile. */
export function ReadinessStrip({ value, onChange }: { value?: Readiness; onChange: (r: Readiness | undefined) => void }) {
  const cur: Readiness = value ?? { day: todayKey(), sleep: 3, muscles: 3, mind: 3, energy: 3 };
  const eff = readinessEffect(value);
  const tone = eff?.level === "niedrig" ? "text-warn" : eff?.level === "mittel" ? "text-foreground" : "text-primary";
  return (
    <div className="rounded-2xl border border-line bg-sunken/60 p-3" data-tour="tr-ready">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold"><BatteryMedium className="size-4 text-primary" aria-hidden="true" />{t("Wie ist deine Tagesform?")}</p>
        {value ? (
          <span className="flex items-center gap-2">
            <span className={cn("text-xs font-semibold", tone)}>{t("Tagesform")}: {t(eff!.level)}</span>
            <button type="button" className="rounded p-0.5 text-foreground/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={t("Tagesform zurücksetzen")} onClick={() => onChange(undefined)}><X className="size-3.5" /></button>
          </span>
        ) : <span className="text-xs text-foreground/65">{t("optional – passt Umfang und Reserve an")}</span>}
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {READINESS_Q.map((q) => (
          <div key={q.key} role="radiogroup" aria-label={t(q.label)} className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-xs text-foreground/75">{t(q.label)}</span>
            <div className="flex min-w-0 flex-1 gap-1">
              {LV.map((lv, k) => {
                const on = !!value && cur[q.key] === lv;
                return (
                  <button key={lv} type="button" role="radio" aria-checked={on} onClick={() => onChange({ ...cur, day: todayKey(), [q.key]: lv })}
                    className={cn("mv-press min-w-0 flex-1 truncate rounded-lg border px-1.5 py-1 text-[11px] focus-visible:outline-2 focus-visible:outline-ring",
                      on ? (k === 0 ? "border-[var(--mv-warn)] bg-[var(--mv-warn)]/15 font-semibold" : "border-primary bg-primary/15 font-semibold") : "border-line bg-background/40 hover:border-line-strong")}>
                    {t(q.opts[k])}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {eff && eff.level !== "gut" && <p className="mt-2 text-xs text-foreground/80">{eff.text}</p>}
    </div>
  );
}

/** Trainingsblock: 4–6 Wochen mit Entlastungswoche oder Hyrox-Rückwärtsplanung bis zum Wettkampf. */
export function BlockPanel({ block, goal, onChange }: { block?: Block; goal: GGoal; onChange: (b: Block | undefined) => void }) {
  const [setup, setSetup] = useState(false);
  const [weeks, setWeeks] = useState<4 | 5 | 6>(5);
  const [race, setRace] = useState("");
  const ph: Phase | null = blockPhase(block);
  const ended = !!block && !ph;
  const startBlock = () => {
    const m = mondayOf();
    const start = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-${String(m.getDate()).padStart(2, "0")}`;
    onChange({ start, weeks, goal: race ? "hyrox" : goal, race: race || undefined });
    setSetup(false);
  };
  const minDate = todayKey(new Date(Date.now() + 7 * 864e5));
  return (
    <Panel className="p-5" data-tour="tr-block">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>{t("Trainingsblock")}</Eyebrow>
          {ph && block ? (
            <>
              <p className="mt-1 text-lg font-semibold">
                {block.race ? t("Hyrox in {n} Tagen", { n: ph.daysToRace ?? 0 }) : t(GOAL_LABEL[block.goal])} · {t("Woche {a} von {b}", { a: ph.week, b: ph.total })}
              </p>
              <p className="text-sm"><span className={cn("font-semibold", ph.deload ? "text-warn" : "text-primary")}>{ph.label}</span> – {ph.desc}</p>
              {block.race && <p className="mt-0.5 text-xs text-foreground/70"><Flag className="mr-1 inline size-3" aria-hidden="true" />{t("Wettkampf am {d}", { d: new Date(`${block.race}T12:00`).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "long" }) })}</p>}
            </>
          ) : ended ? (
            <p className="mt-1 text-sm">{t("Block abgeschlossen – stark! Starte den nächsten, um weiter planvoll zu steigern.")}</p>
          ) : (
            <p className="mt-1 max-w-xl text-sm text-foreground/80">{t("Plane 4–6 Wochen mit steigender Belastung und einer Entlastungswoche – oder trage einen Hyrox-Termin ein, dann plant Kineo rückwärts bis zum Wettkampf.")}</p>
          )}
        </div>
        <div className="flex gap-2">
          {block && <Button variant="ghost" size="sm" onClick={() => onChange(undefined)}><X aria-hidden="true" />{ended ? t("Ausblenden") : t("Block beenden")}</Button>}
          {(!ph) && <Button size="sm" variant={setup ? "outline" : "default"} onClick={() => setSetup((v) => !v)}><CalendarRange aria-hidden="true" />{setup ? t("Abbrechen") : t("Block planen")}</Button>}
        </div>
      </div>

      {ph && (
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {Array.from({ length: Math.min(ph.total, 26) }, (_, k) => (
            <span key={k} className={cn("h-2 flex-1 rounded-full", k + 1 < ph.week ? "bg-primary/70" : k + 1 === ph.week ? "mv-muscle-pulse bg-primary" : "bg-line")} />
          ))}
        </div>
      )}

      {setup && !ph && (
        <div className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-[1fr_auto_auto] md:items-end">
          <Segmented label={t("Länge")} value={weeks} onChange={(w) => setWeeks(w)} options={([4, 5, 6] as const).map((w) => ({ value: w, label: t("{n} Wochen", { n: w }) }))} />
          <div className="space-y-1.5">
            <Label htmlFor="race-date">{t("Hyrox-Termin (optional)")}</Label>
            <Input id="race-date" type="date" min={minDate} value={race} onChange={(e) => setRace(e.target.value)} className="w-44" />
          </div>
          <Button className="mv-cta" onClick={startBlock}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Block starten")}</Button>
          <p className="text-xs text-foreground/70 md:col-span-3">{race ? t("Mit Termin plant Kineo: Grundlage → Spezifisch → Wettkampfnah → Formaufbau → Wettkampfwoche, alle 4 Wochen entlastet.") : t("Die letzte Woche ist eine Entlastungswoche. Kineo passt Sätze und Reserve jede Woche automatisch an.")}</p>
        </div>
      )}
    </Panel>
  );
}

/** Gespeicherte Workouts und „Letztes wiederholen“. */
export function SavedWorkouts({ saved, last, onStart, onDelete }: { saved: SavedWorkout[]; last?: Workout; onStart: (w: Workout) => void; onDelete: (id: string) => void }) {
  if (!saved.length && !last) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" data-tour="tr-saved">
      {last && (
        <Button variant="outline" size="sm" onClick={() => onStart(last)}><Repeat aria-hidden="true" />{t("Letztes wiederholen")}<span className="max-w-40 truncate text-foreground/60">· {last.title}</span></Button>
      )}
      {saved.map((s) => (
        <span key={s.id} className="inline-flex items-center overflow-hidden rounded-full border border-line bg-sunken">
          <button type="button" onClick={() => onStart(s.w)} className="mv-press flex items-center gap-1.5 py-1 pl-3 pr-2 text-sm hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-ring">
            <Star className="size-3.5 fill-current text-primary" aria-hidden="true" /><span className="max-w-48 truncate">{s.name}</span>
          </button>
          <button type="button" onClick={() => onDelete(s.id)} aria-label={t("{n} löschen", { n: s.name })} className="border-l border-line px-2 py-1 text-foreground/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"><Trash2 className="size-3.5" /></button>
        </span>
      ))}
    </div>
  );
}

/** Kurzbeschreibung eines Workouts: Ziel · Dauer · Übungen. */
const workoutMeta = (w: Workout) => {
  const n = new Set(w.items.flatMap((x) => (x.kind === "timed" ? x.exIds : [x.exId]))).size;
  const min = Math.max(1, Math.round(w.items.reduce((a, x) => a + estItem(x), 0) / 60));
  return `${t(GOAL_LABEL[w.goal])} · ${t("ca. {n} Min", { n: min })} · ${tn(n, "{n} Übung", "{n} Übungen")}`;
};

/** Kapitel „Gespeichert“ im Plan: Favoriten als Karten (ansehen und starten, löschen) und „Letztes wiederholen“. */
export function SavedPanel({ saved, last, onOpen, onDelete, onBuild }: {
  saved: SavedWorkout[]; last?: Workout; onOpen: (w: Workout) => void; onDelete: (id: string) => void; onBuild: () => void;
}) {
  const list = [...saved].reverse();
  return (
    <div className="space-y-4" data-tour="tr-saved-list">
      {last && (
        <Panel className="flex flex-wrap items-center gap-3 p-4 md:p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary" aria-hidden="true"><Repeat className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <Eyebrow>{t("Zuletzt trainiert")}</Eyebrow>
            <span className="block truncate font-semibold">{last.title}</span>
            <span className="block truncate text-xs text-foreground/70">{workoutMeta(last)}</span>
          </span>
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => onOpen(last)}><Repeat aria-hidden="true" />{t("Wiederholen")}</Button>
        </Panel>
      )}
      <Panel className="p-4 md:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Eyebrow className="flex items-center gap-1.5"><Star className="size-3.5" aria-hidden="true" />{t("Favoriten")}</Eyebrow>
          {list.length > 0 && <span className="text-xs text-foreground/65">{tn(list.length, "{n} gespeichert", "{n} gespeichert")}</span>}
        </div>
        {list.length ? (
          <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
            {list.map((s) => (
              <li key={s.id} className="flex min-w-0 items-center gap-2 rounded-2xl border border-line bg-sunken p-2 pl-3">
                <button type="button" onClick={() => onOpen(s.w)} className="mv-press flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-ring">
                  <Star className="size-4 shrink-0 fill-current text-primary" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className="block truncate text-xs text-foreground/70">{workoutMeta(s.w)}</span>
                  </span>
                </button>
                <Button size="sm" className="h-11 shrink-0 rounded-xl" onClick={() => onOpen(s.w)} aria-label={t("{n} ansehen und starten", { n: s.name })}><Eye aria-hidden="true" /><span className="hidden min-[400px]:inline">{t("Ansehen")}</span></Button>
                <Button variant="ghost" size="icon" className="size-11 shrink-0 text-foreground/70" onClick={() => onDelete(s.id)} aria-label={t("{n} löschen", { n: s.name })}><Trash2 aria-hidden="true" /></Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-foreground/80">{t("Noch keine Favoriten. Tippe in der Workout-Vorschau auf den Stern – oder stelle dir unter „Übungen“ ein eigenes Workout zusammen.")}</p>
        )}
        <Button variant="outline" className="mt-3 h-11 rounded-xl" onClick={onBuild}><Dumbbell aria-hidden="true" />{t("Eigenes Workout aus Übungen")}</Button>
      </Panel>
    </div>
  );
}

const toSec = (s: string) => { const m = s.trim().match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) : undefined; };
const fmt = (n?: number) => (n ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : "");

/** Ergometer-Bestzeiten für Zielsplits. */
export function ErgBenchFields({ value, onChange }: { value?: ErgBench; onChange: (b: ErgBench) => void }) {
  const [v, setV] = useState<Record<Key, string>>({ row2k: fmt(value?.row2k), ski1k: fmt(value?.ski1k), bike2k: fmt(value?.bike2k), run5k: fmt(value?.run5k) });
  const commit = (next = v) => onChange({ row2k: toSec(next.row2k), ski1k: toSec(next.ski1k), bike2k: toSec(next.bike2k), run5k: toSec(next.run5k) });
  const bad = (Object.keys(v) as Key[]).some((k) => v[k] && !toSec(v[k]));
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-sm font-semibold"><Gauge className="size-4 text-primary" aria-hidden="true" />{t("Bestzeiten für Cardio-Geräte")}</p>
      <p className="text-xs text-foreground/70">{t("Daraus berechnet Kineo Zielwerte für locker, Schwelle, Intervalle und Renntempo – auch das Lauftempo für Hyrox. Format mm:ss, leere Felder werden ignoriert.")}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ERG_FIELDS.map((f) => (
          <div key={f.k} className="space-y-1">
            <Label htmlFor={`b-${f.k}`}>{t(f.label)}</Label>
            <Input id={`b-${f.k}`} inputMode="numeric" placeholder={f.ph} value={v[f.k]} onChange={(e) => setV((o) => ({ ...o, [f.k]: e.target.value }))} onBlur={() => commit()} className="h-11" />
          </div>
        ))}
      </div>
      {bad && <p className="text-xs text-warn">{t("Bitte als mm:ss eingeben, z. B. 7:30.")}</p>}
      <p className="text-xs text-foreground/65">{t("Air Bike, Crosstrainer und Treppensteiger steuert Kineo über Gefühl (1–10) – deren Anzeigen sind zwischen Geräten nicht vergleichbar.")}</p>
    </div>
  );
}
type Key = "row2k" | "ski1k" | "bike2k" | "run5k";
const ERG_FIELDS: { k: Key; label: string; ph: string }[] = [
  { k: "row2k", label: "Rudern 2000 m", ph: "7:30" }, { k: "ski1k", label: "SkiErg 1000 m", ph: "3:50" },
  { k: "bike2k", label: "BikeErg 2000 m", ph: "3:40" }, { k: "run5k", label: "Laufen 5 km", ph: "24:00" },
];
