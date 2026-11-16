// Gemeinsame Bausteine der Spiel-Assistenten (Kartenspiel, Würfel, Glücksrad, „Death by …“):
// Schrittleiste mit Symbolen, Schritt-Kopf, Mitspieler, Geräte, Zeit & Niveau, Mengen-Stepper und Zusammenfassungsleiste.
import { useMemo, useState, type ReactNode } from "react";
import { Check, Dumbbell, Minus, Plus, Sparkles, Users, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Eyebrow, Segmented, Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { GEQUIP_LABEL, type GEquip } from "@/data/gym";
import { DECK_FOCUS_LABEL, DECK_LEVEL_LABEL, DECK_TOOLS, type DeckFocus, type DeckLevel } from "@/lib/gym-deck";
import { PLAYER_COLORS, type Party, type PartyMode, type Player } from "@/lib/gym-play";
import { t, getLang } from "@/i18n";
import { cn } from "@/lib/utils";

const L = () => (getLang() === "en" ? 1 : 0);

/** Schrittleiste: Symbol + Kurzname, erledigte Schritte mit Haken; jeder Schritt direkt anspringbar. */
export function StepRail({ steps, step, onStep }: { steps: { label: string; short?: string; icon: LucideIcon }[]; step: number; onStep: (k: number) => void }) {
  return (
    <ol className="mt-3 flex items-center gap-1" aria-label={t("Schritte")}>
      {steps.map((s, k) => (
        <li key={s.label} className="flex min-w-0 flex-1 items-center gap-1">
          <button type="button" onClick={() => onStep(k)} aria-current={step === k ? "step" : undefined} aria-label={`${k + 1}. ${t(s.label)}`}
            className={cn("mv-press flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-0.5 py-1 text-[10px] font-semibold focus-visible:outline-2 focus-visible:outline-ring sm:text-[11px]",
              step === k ? "text-foreground" : k < step ? "text-foreground/85" : "text-foreground/60")}>
            <span className={cn("grid size-8 place-items-center rounded-full border transition-colors",
              step === k ? "border-primary bg-primary text-primary-foreground shadow-[0_0_18px_-4px_var(--primary)]" : k < step ? "border-primary/50 bg-primary/15 text-foreground" : "border-line bg-sunken")}>
              {k < step ? <Check className="size-4" aria-hidden="true" /> : <s.icon className="size-4" aria-hidden="true" />}
            </span>
            <span className="w-full truncate text-center">{t(s.short ?? s.label)}</span>
          </button>
          {k < steps.length - 1 && <span className={cn("mb-4 h-0.5 w-2 shrink-0 rounded-full sm:w-4", k < step ? "bg-primary/60" : "bg-line")} aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

/** Kopf eines Schritts: Symbol, Frage, ein Satz „warum“. */
export function StepHead({ id, icon: Icon, title, text, tone = "var(--primary)" }: { id: string; icon: LucideIcon; title: string; text?: ReactNode; tone?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl text-white shadow-[0_10px_24px_-12px_rgb(0_0_0/0.8)]" style={{ background: `linear-gradient(135deg, ${tone}, color-mix(in oklab, ${tone} 55%, #000))` }} aria-hidden="true">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <h3 id={id} className="text-lg font-semibold leading-tight">{title}</h3>
        {text && <p className="mt-0.5 text-sm text-foreground/80">{text}</p>}
      </div>
    </div>
  );
}

/** Große Auswahlkachel mit Illustration (Radio-Verhalten über aria-pressed). */
export function ChoiceTile({ on, onClick, title, desc, art, badge }: { on: boolean; onClick: () => void; title: string; desc: ReactNode; art?: ReactNode; badge?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("mv-press relative flex w-full items-stretch gap-3 overflow-hidden rounded-2xl border p-3 text-left focus-visible:outline-2 focus-visible:outline-ring",
        on ? "border-primary bg-primary/10 shadow-[0_0_30px_-14px_var(--primary)]" : "border-line bg-sunken hover:border-line-strong")}>
      {art && <span className="relative grid w-28 shrink-0 place-items-center" aria-hidden="true">{art}</span>}
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        {badge && <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">{badge}</span>}
        <span className="font-semibold leading-tight">{title}</span>
        <span className="text-sm text-foreground/80">{desc}</span>
      </span>
      <span className={cn("absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full border", on ? "border-primary bg-primary text-primary-foreground" : "border-line")} aria-hidden="true">
        {on && <Check className="size-3" />}
      </span>
    </button>
  );
}

/** Mitspieler: Zahl, Spielweise (reihum / alle gleichzeitig), Namen und Umfang – Namen bleiben beim Umschalten erhalten. */
export function useParty(init?: Party) {
  const [n, setN] = useState(() => init?.players.length ?? 1);
  const [mode, setMode] = useState<PartyMode>(() => init?.mode ?? "abwechselnd");
  const [roster, setRoster] = useState<Player[]>(() => [0, 1, 2, 3].map((i) => init?.players[i] ?? { name: "", f: 1 }));
  const party = useMemo<Party | undefined>(() => (n > 1 ? { mode, players: roster.slice(0, n).map((p, i) => (i === 0 ? { name: "", f: 1 } : p)) } : undefined), [n, mode, roster]);
  const edit = (i: number, p: Partial<Player>) => setRoster((r) => r.map((x, k) => (k === i ? { ...x, ...p } : x)));
  return { n, setN, mode, setMode, roster, edit, party };
}
export type PartyCtl = ReturnType<typeof useParty>;

export function PartyStep({ ctl, rotateText, togetherText, noModes }: { ctl: PartyCtl; rotateText?: string; togetherText?: string; noModes?: boolean }) {
  return (
    <div className="space-y-3">
      <StepHead id="gs-who" icon={Users} title={t("Wer spielt mit?")} text={t("Allein oder mit bis zu drei Mitspielern – jede Person mit eigenem Umfang.")} />
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={t("Personen")}>
        {[1, 2, 3, 4].map((k) => (
          <button key={k} type="button" aria-pressed={ctl.n === k} onClick={() => ctl.setN(k)}
            className={cn("mv-press flex flex-col items-center gap-1 rounded-2xl border py-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-ring", ctl.n === k ? "border-primary bg-primary/10" : "border-line bg-sunken")}>
            <span className="flex -space-x-1.5" aria-hidden="true">
              {Array.from({ length: k }, (_, i) => <span key={i} className="size-4 rounded-full border-2 border-background" style={{ background: PLAYER_COLORS[i] }} />)}
            </span>
            {t(k === 1 ? "Allein" : k === 2 ? "Zu zweit" : k === 3 ? "Zu dritt" : "Zu viert")}
          </button>
        ))}
      </div>
      {ctl.n > 1 && (
        <>
          {!noModes && (
            <>
              <Segmented label={t("Spielweise")} value={ctl.mode} onChange={(m: PartyMode) => ctl.setMode(m)}
                options={[{ value: "abwechselnd" as PartyMode, label: t("Reihum") }, { value: "gemeinsam" as PartyMode, label: t("Alle gleichzeitig") }]} />
              <p className="-mt-2 text-xs text-foreground/75">{ctl.mode === "abwechselnd"
                ? (rotateText ?? t("Ihr seid reihum dran: Wer dran ist, macht die Aufgabe – die anderen erholen sich."))
                : (togetherText ?? t("Alle machen jede Aufgabe gleichzeitig – jede Person mit ihrem eigenen Umfang."))}</p>
            </>
          )}
          <ul className="space-y-2" aria-label={t("Mitspieler")}>
            {ctl.roster.slice(0, ctl.n).map((p, i) => (
              <li key={i} className="rounded-2xl border border-line bg-sunken/60 p-3">
                <div className="flex items-center gap-2.5">
                  <span className="size-3 shrink-0 rounded-full" style={{ background: PLAYER_COLORS[i] }} aria-hidden="true" />
                  {i === 0
                    ? <p className="min-w-0 text-sm"><span className="font-semibold">{t("Du")}</span><span className="block text-xs text-foreground/70">{t("Umfang 100 % – das Spiel ist auf dich abgestimmt.")}</span></p>
                    : <Input value={p.name} maxLength={16} onChange={(e) => ctl.edit(i, { name: e.target.value })} placeholder={t("Person {n}", { n: i + 1 })} aria-label={t("Name von Person {n}", { n: i + 1 })} className="h-10 min-w-0 flex-1" />}
                </div>
                {i > 0 && (
                  <div className="mt-2">
                    <Segmented label={t("Umfang im Vergleich zu dir")} value={p.f} onChange={(f: number) => ctl.edit(i, { f })}
                      options={[0.5, 0.75, 1, 1.25, 1.5].map((f) => ({ value: f, label: `${Math.round(f * 100)} %` }))} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Womit? Ohne Geräte oder mit ausgewählten Kleingeräten (vorbelegt aus „Dein Studio“). */
export function ToolsStep({ useTools, tools, onUseTools, onTools, studio }: { useTools: boolean; tools: GEquip[]; onUseTools: (v: boolean) => void; onTools: (q: GEquip[]) => void; studio?: GEquip[] }) {
  return (
    <div className="space-y-3">
      <StepHead id="gs-tools" icon={Dumbbell} title={t("Womit trainierst du?")} text={t("Bestimmt, welche Übungen vorgeschlagen werden.")} tone="#38bdf8" />
      <div className="grid gap-2 sm:grid-cols-2">
        <ChoiceTile on={!useTools} onClick={() => onUseTools(false)} title={t("Ohne Geräte")} desc={t("Nur Körpergewicht – überall spielbar, auch zu Hause oder im Hotel.")}
          art={<Sparkles className="size-9 text-primary" />} />
        <ChoiceTile on={useTools} onClick={() => onUseTools(true)} title={t("Mit Geräten")} desc={t("Kurzhanteln, Kettlebell, TRX, Bänder … – du wählst, was du hast.")}
          art={<Dumbbell className="size-9 text-primary" />} />
      </div>
      {useTools && (
        <>
          <ToggleGroupField label={t("Welche Geräte liegen bereit?")}>
            {DECK_TOOLS.map((q) => (
              <Toggle key={q} pressed={tools.includes(q)} onClick={() => onTools(tools.includes(q) ? tools.filter((x) => x !== q) : [...tools, q])}>{GEQUIP_LABEL[q][L()]}</Toggle>
            ))}
          </ToggleGroupField>
          {studio && <p className="-mt-1 text-xs text-foreground/70">{t("Vorbelegt aus „Dein Studio heute“ – hier nur für dieses Spiel änderbar.")}</p>}
        </>
      )}
    </div>
  );
}

const LEVEL_HINT: Record<DeckLevel, string> = {
  1: "Einfache Übungen, längere Übergänge (etwa 25 s je Aufgabe).",
  2: "Fordernde Übungen, zügige Übergänge (etwa 15 s je Aufgabe).",
  3: "Schwere Varianten, kaum Pausen (etwa 10 s je Aufgabe).",
};
export function TimeLevelStep({ minutes, level, focus, onMinutes, onLevel, onFocus, minuteOptions = [10, 15, 20, 30, 45, 60] }: {
  minutes: number; level: DeckLevel; focus: DeckFocus; onMinutes: (m: number) => void; onLevel: (l: DeckLevel) => void; onFocus: (f: DeckFocus) => void; minuteOptions?: number[];
}) {
  return (
    <div className="space-y-4">
      <StepHead id="gs-time" icon={Sparkles} title={t("Wie lange und wie hart?")} text={t("Daraus rechnet Kineo Kartenzahl bzw. Runden und Mengen.")} tone="#f59e0b" />
      <Segmented label={t("Gesamtdauer (Minuten)")} size="lg" value={minutes} onChange={onMinutes} options={minuteOptions.map((m) => ({ value: m, label: String(m) }))} />
      <div>
        <Segmented label={t("Schwierigkeit")} value={level} onChange={onLevel} options={([1, 2, 3] as DeckLevel[]).map((l) => ({ value: l, label: t(DECK_LEVEL_LABEL[l]) }))} />
        <p className="mt-1.5 text-xs text-foreground/75">{t(LEVEL_HINT[level])}</p>
      </div>
      <fieldset>
        <legend className="mb-1.5"><Eyebrow>{t("Schwerpunkt")}</Eyebrow></legend>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {(Object.keys(DECK_FOCUS_LABEL) as DeckFocus[]).map((f) => (
            <button key={f} type="button" aria-pressed={focus === f} onClick={() => onFocus(f)}
              className={cn("mv-press min-h-11 rounded-xl border px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring", focus === f ? "border-primary bg-primary/10" : "border-line bg-sunken")}>
              {t(DECK_FOCUS_LABEL[f])}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Menge mit −/+ (Sekunden in 5er-Schritten, Wiederholungen in 1er- bzw. ab 20 in 2er-Schritten). */
export function AmountStepper({ value, unit, onChange, label, min }: { value: number; unit: "s" | "Wdh."; onChange: (v: number) => void; label: string; min?: number }) {
  const step = unit === "s" ? 5 : value >= 20 ? 2 : 1;
  const lo = min ?? (unit === "s" ? 10 : 1);
  const hi = unit === "s" ? 180 : 100;
  return (
    <span className="inline-flex items-center rounded-xl border border-line bg-background/60" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(lo, value - step))} disabled={value <= lo} aria-label={t("Weniger")}
        className="grid size-9 place-items-center rounded-l-xl text-foreground/80 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-35"><Minus className="size-4" aria-hidden="true" /></button>
      <span className="min-w-[3.6rem] text-center text-sm font-bold tabular-nums" aria-live="polite">{value}<span className="ml-0.5 text-[11px] font-semibold text-foreground/70">{unit === "s" ? "s" : t("Wdh.")}</span></span>
      <button type="button" onClick={() => onChange(Math.min(hi, value + step))} disabled={value >= hi} aria-label={t("Mehr")}
        className="grid size-9 place-items-center rounded-r-xl text-foreground/80 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-35"><Plus className="size-4" aria-hidden="true" /></button>
    </span>
  );
}

/** Zusammenfassung in der Fußleiste: kleine Chips, immer sichtbar. */
export function SummaryChips({ items }: { items: (string | false | null | undefined)[] }) {
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-1 text-[11px] font-semibold tabular-nums text-foreground/80" aria-live="polite">
      {items.filter(Boolean).map((x) => <span key={String(x)} className="rounded-full border border-line bg-sunken px-2 py-0.5">{x}</span>)}
    </p>
  );
}
