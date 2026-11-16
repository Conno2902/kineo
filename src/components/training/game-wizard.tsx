// Würfel-Workout und Glücksrad zusammenstellen – geführt in vier Schritten: Wer & womit → Zeit & Niveau → Übungen → Los geht’s.
// Würfel: Würfel 1 = Übung (6 Übungen), Würfel 2 = Menge (Augen × Menge je Auge), Pasch-Regel.
// Glücksrad: 6 Übungen mit fester Menge + Pause-Feld + Joker-Feld.
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Dices, Dumbbell, FerrisWheel, Play, Repeat, Shuffle, Timer, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Segmented } from "@/components/movelet-ui";
import { ExercisePhoto, gName, hasPhoto } from "@/components/training/exercise-visual";
import { AmountStepper, PartyStep, StepHead, StepRail, SummaryChips, TimeLevelStep, ToolsStep, useParty } from "@/components/training/game-setup";
import { ExercisePicker } from "@/components/training/deck-wizard";
import { Die, Wheel } from "@/components/training/game-visuals";
import { PATTERN_LABEL, gById, type GymEx } from "@/data/gym";
import type { Tag } from "@/data/movelet";
import { DECK_TOOLS, kgHint } from "@/lib/gym-deck";
import { diePer, estimateGame, gameScience, suggestSlots, wheelAmount, wheelSegments, type GameConfig, type GameKind } from "@/lib/gym-games";
import type { GymStore } from "@/lib/gym-store";
import { t, getLang } from "@/i18n";

const L = () => (getLang() === "en" ? 1 : 0);
const STEPS = [{ label: "Wer & womit", short: "Wer", icon: Users }, { label: "Zeit & Niveau", short: "Zeit", icon: Timer }, { label: "Übungen", icon: Dumbbell }, { label: "Los geht’s", short: "Los", icon: Play }];

export function GameWizard({ kind, open, onOpenChange, gym, exclusions, experience, onStart }: {
  kind: GameKind; open: boolean; onOpenChange: (v: boolean) => void; gym: GymStore; exclusions: Tag[]; experience: 1 | 2 | 3; onStart: (cfg: GameConfig) => void;
}) {
  const ctx = useMemo(() => ({ exclusions, sessions: gym.sessions, skip: gym.prefs.skip, photo: hasPhoto, seed: 5 }), [exclusions, gym.sessions, gym.prefs.skip]);
  const dice = kind === "wuerfel";
  const withSlots = (c: GameConfig, seed = 5): GameConfig => ({ ...c, slots: suggestSlots(c, { ...ctx, seed }) });
  const [cfg, setCfg] = useState<GameConfig>(() => {
    const prev = gym.games?.[kind];
    if (prev && prev.slots.length === 6 && prev.slots.every((s) => gById(s.exId))) return prev;
    const tools = DECK_TOOLS.filter((q) => gym.prefs.equipment.includes(q));
    return withSlots({ v: 1, kind, minutes: 20, level: experience, useTools: false, tools: tools.length ? tools : ["kurzhantel"], focus: "ganz", slots: [], pasch: "doppelt" });
  });
  const party = useParty(gym.games?.[kind]?.party);
  const [step, setStep] = useState(0);
  const [seed, setSeed] = useState(5);
  const [pick, setPick] = useState<number | null>(null);
  const set = (p: Partial<GameConfig>, replan = false) => setCfg((c) => { const n = { ...c, ...p }; return replan ? withSlots(n, seed) : n; });
  const eff = useMemo<GameConfig>(() => ({ ...cfg, party: party.party, pasch: !party.party && cfg.pasch === "alle" ? "doppelt" : cfg.pasch }), [cfg, party.party]);
  const est = useMemo(() => estimateGame(eff), [eff]);
  const sci = useMemo(() => gameScience(eff), [eff]);
  const min = Math.round((est.rounds * est.perRound) / 60);
  const setSlot = (k: number, p: Partial<GameConfig["slots"][number]>) => set({ slots: cfg.slots.map((s, i) => (i === k ? { ...s, ...p } : s)) });
  const choose = (ex: GymEx) => { if (pick == null) return; setSlot(pick, { exId: ex.id, per: dice ? diePer(ex, cfg.level) : wheelAmount(ex, cfg.level), kg: kgHint(ex, gym.sessions) }); setPick(null); };
  const title = dice ? t("Würfel-Workout") : t("Glücksrad");
  const Icon = dice ? Dices : FerrisWheel;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:max-w-3xl">
        <SheetHeader className="border-b border-line px-4 pb-2 pt-4">
          <SheetTitle className="flex items-center gap-2 text-xl"><Icon className="size-5 text-primary" aria-hidden="true" />{title}</SheetTitle>
          <SheetDescription>{dice ? t("Würfel 1 bestimmt die Übung, Würfel 2 die Menge. Pasch = Sonderregel.") : t("Dreh das Rad: 6 Übungen, ein Pause-Feld und ein Joker. Jede Drehung eine Überraschung.")}</SheetDescription>
          <StepRail steps={STEPS} step={step} onStep={setStep} />
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {step === 0 && (
            <section aria-label={t("Wer & womit")} className="space-y-6">
              <PartyStep ctl={party} />
              <ToolsStep useTools={cfg.useTools} tools={cfg.tools} onUseTools={(v) => set({ useTools: v }, true)} onTools={(q) => set({ tools: q }, true)} studio={gym.prefs.equipment} />
            </section>
          )}
          {step === 1 && <TimeLevelStep minutes={cfg.minutes} level={cfg.level} focus={cfg.focus} onMinutes={(m) => set({ minutes: m })} onLevel={(l) => set({ level: l }, true)} onFocus={(f) => set({ focus: f }, true)} />}
          {step === 2 && (
            <section aria-labelledby="gs-ex" className="space-y-3">
              <StepHead id="gs-ex" icon={Dumbbell} tone="#34d399" title={dice ? t("Sechs Übungen – eine je Augenzahl") : t("Sechs Übungen fürs Rad")}
                text={dice ? t("Würfel 1 zeigt auf die Übung. Die Menge ergibt sich aus Würfel 2 × Menge je Auge.") : t("Jedes Feld hat eine feste Menge. Dazu kommen ein Pause-Feld und ein Joker.")} />
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => { const s2 = seed + 3; setSeed(s2); setCfg((c) => withSlots(c, s2)); }}><Shuffle aria-hidden="true" />{t("Neu vorschlagen")}</Button>
              <ul className="space-y-2">
                {cfg.slots.map((sl, k) => {
                  const ex = gById(sl.exId); if (!ex) return null;
                  return (
                    <li key={k} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-sunken/60 p-2.5">
                      {dice ? <Die value={k + 1} tone="accent" className="w-10 shrink-0" label={t("Augenzahl {n}", { n: k + 1 })} />
                        : <span className="grid size-10 shrink-0 place-items-center rounded-full text-base font-bold text-[#111317]" style={{ background: ["#f2a23a", "#38bdf8", "#a78bfa", "#34d399", "#ff5a63", "#facc15"][k] }}>{k + 1}</span>}
                      <ExercisePhoto ex={ex} compact className="aspect-[4/3] w-16 shrink-0 rounded-lg" />
                      <div className="min-w-0 flex-1 basis-32">
                        <p className="text-sm font-semibold leading-tight">{gName(ex)}</p>
                        <p className="truncate text-[11px] text-foreground/70">{PATTERN_LABEL[ex.pattern][L()]} · {dice ? t("bei 1–6 Augen: {a}–{b}", { a: sl.per, b: sl.per * 6 }) : t("Stufe {n}", { n: ex.lvl })}</p>
                      </div>
                      <span className="flex items-center gap-1.5">
                        <AmountStepper value={sl.per} unit={ex.unit === "sek" ? "s" : "Wdh."} min={dice ? (ex.unit === "sek" ? 5 : 1) : undefined} onChange={(v) => setSlot(k, { per: v })} label={dice ? t("Menge je Auge") : t("Menge je Feld")} />
                        <Button variant="outline" size="icon" className="size-9 shrink-0" onClick={() => setPick(k)} aria-label={t("Übung {n} tauschen", { n: k + 1 })}><Repeat aria-hidden="true" /></Button>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {dice && (
                <div>
                  <Segmented label={t("Pasch (beide Würfel gleich) bedeutet")} value={eff.pasch} onChange={(v: GameConfig["pasch"]) => set({ pasch: v })}
                    options={[{ value: "doppelt" as const, label: t("Doppelte Menge") }, ...(party.party ? [{ value: "alle" as const, label: t("Alle machen mit") }] : []), { value: "pause" as const, label: t("30 s Pause") }]} />
                </div>
              )}
            </section>
          )}
          {step === 3 && (
            <section aria-labelledby="gw-go" className="space-y-4">
              <h3 id="gw-go" className="text-xl font-semibold tracking-tight">{sci.headline}</h3>
              {dice ? (
                <div className="flex items-center justify-center gap-4 py-2" aria-hidden="true"><Die value={3} tone="accent" className="w-20 -rotate-6" /><Die value={5} className="w-20 rotate-6" /></div>
              ) : <Wheel segs={wheelSegments(eff)} spinning={false} />}
              <dl className="grid grid-cols-3 gap-1.5 text-center">
                {[{ k: dice ? t("Würfe") : t("Drehungen"), v: String(est.rounds) }, { k: t("Minuten"), v: `≈ ${min}` }, { k: t("Personen"), v: String(party.n) }].map((x) => (
                  <div key={x.k} className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[10px] text-foreground/70">{x.k}</dt><dd className="text-lg font-semibold tabular-nums">{x.v}</dd></div>
                ))}
              </dl>
              <ul className="space-y-1.5 text-sm">{sci.facts.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{f}</li>)}</ul>
              <details className="rounded-2xl border border-line" open>
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-ring"><BookOpen className="size-4 text-primary" aria-hidden="true" />{t("Warum das funktioniert")}</summary>
                <ul className="space-y-3 border-t border-line p-3">
                  {sci.principles.map((p) => (
                    <li key={p.title}><p className="text-sm font-semibold">{p.title}</p><p className="text-sm text-foreground/85">{p.text}</p>{p.src && <p className="mt-0.5 text-[11px] text-foreground/65">{p.src}</p>}</li>
                  ))}
                  <li className="rounded-xl bg-sunken px-3 py-2 text-xs text-foreground/85">{sci.honest}</li>
                  <li className="text-xs text-foreground/75">{sci.rpe}</li>
                </ul>
              </details>
            </section>
          )}
        </div>

        <footer className="border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5">
          <SummaryChips items={[t("≈ {m} Min", { m: min }), dice ? t("{r} Würfe", { r: est.rounds }) : t("{r} Drehungen", { r: est.rounds }), party.n > 1 && t("{n} Personen", { n: party.n }), cfg.useTools ? t("mit Geräten") : t("ohne Geräte")]} />
          <div className="mt-2 flex items-center gap-2">
            {step > 0 && <Button variant="outline" className="h-12" onClick={() => setStep(step - 1)}><ArrowLeft aria-hidden="true" />{t("Zurück")}</Button>}
            <span className="flex-1" />
            {step < 3 ? <Button className="h-12" onClick={() => setStep(step + 1)}>{t("Weiter")}<ArrowRight aria-hidden="true" /></Button>
              : <Button className="mv-cta h-12 px-5 text-base" onClick={() => onStart(eff)}><span className="mv-shine" aria-hidden="true" /><Icon aria-hidden="true" />{t("Los geht’s")}</Button>}
          </div>
        </footer>
        <ExercisePicker open={pick != null} onOpenChange={(v) => { if (!v) setPick(null); }} cfg={cfg} exclusions={exclusions} skip={gym.prefs.skip}
          current={pick != null ? cfg.slots[pick]?.exId : undefined} onPick={choose} title={t("Übung {n}", { n: (pick ?? 0) + 1 })} />
      </SheetContent>
    </Sheet>
  );
}
