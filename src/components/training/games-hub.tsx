// Studio › Start: „Spiele & Challenges“ (Kartenspiel, Würfel, Glücksrad, Death by …, Workouts auf Zeit) und „Schnellstart“-Formate.
// Formate sind nie gesperrt: Fehlt ein Gerät in „Dein Studio heute“, fragt ein Dialog, ob es heute da ist.
import { useState, type ReactNode } from "react";
import { Flame, Layers, Repeat, Shield, Shuffle, Sparkles, Users, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { HScroll } from "@/components/hscroll";
import { CardFace } from "@/components/training/play-card";
import { Die } from "@/components/training/game-visuals";
import { mmss } from "@/components/training/training-shared";
import { eqName } from "@/components/training/equipment-sheet";
import type { GEquip } from "@/data/gym";
import type { GGoal, GymSession } from "@/lib/gym-gen";
import { BENCHMARKS } from "@/lib/gym-bench";
import type { GameKind } from "@/lib/gym-games";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

export interface QuickFormat { goal: GGoal; variant: string; label: string; minutes: number; need?: GEquip[]; hiit?: boolean; icon: typeof Flame; desc: string }
const QUICK_FORMATS: QuickFormat[] = [
  { goal: "hiit", variant: "tabata", label: "Tabata", minutes: 30, hiit: true, icon: Flame, desc: "20 s Vollgas · 10 s Pause" },
  { goal: "hiit", variant: "koerper", label: "Körpergewicht-Zirkel", minutes: 30, hiit: true, icon: Sparkles, desc: "ohne Geräte" },
  { goal: "hiit", variant: "trx", label: "TRX-Zirkel", minutes: 40, need: ["schlinge"], hiit: true, icon: Waves, desc: "Schlingentrainer" },
  { goal: "hiit", variant: "kettlebell", label: "Kettlebell-Zirkel", minutes: 30, need: ["kettlebell"], hiit: true, icon: Flame, desc: "Swings & Co." },
  { goal: "aufbau", variant: "triset", label: "Tri-Sätze", minutes: 45, icon: Layers, desc: "3 Übungen am Stück" },
  { goal: "kraft", variant: "emomkraft", label: "EMOM-Kraft", minutes: 40, icon: Repeat, desc: "jede Minute ein Satz" },
  { goal: "core", variant: "tabata", label: "Bauch-Tabata", minutes: 20, icon: Shield, desc: "auf der Matte" },
  { goal: "mobil", variant: "stretch", label: "Stretching lang", minutes: 30, icon: Waves, desc: "Beweglichkeit" },
  { goal: "mobil", variant: "faszien", label: "Faszienrolle & Dehnen", minutes: 30, need: ["rolle"], icon: Waves, desc: "Rolle + Dehnen" },
];

function GameTile({ title, desc, art, onClick, disabled, meta, tour, wide }: { title: string; desc: string; art: ReactNode; onClick: () => void; disabled?: boolean; meta?: string; tour?: string; wide?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} data-tour={tour}
      className={cn("mv-press mv-glow-card group relative flex items-stretch gap-3 overflow-hidden rounded-3xl border border-line bg-glass p-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
        wide ? "min-h-36 sm:col-span-2" : "min-h-32")}>
      <span className={cn("relative grid shrink-0 place-items-center", wide ? "w-24" : "w-16")} aria-hidden="true">{art}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-base font-semibold leading-tight">{title}</span>
        <span className="text-[13px] leading-snug text-foreground/80">{desc}</span>
        {meta && <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-primary">{meta}</span>}
      </span>
    </button>
  );
}

export function GamesHub({ onDeck, onBench, onGame, onDeathBy, restricted, sessions }: {
  onDeck: () => void; onBench: () => void; onGame: (k: GameKind) => void; onDeathBy: () => void; restricted: boolean; sessions: GymSession[];
}) {
  const count = (k: string) => sessions.filter((s) => s.game?.kind === k).length;
  const lastBench = [...sessions].reverse().find((s) => s.game?.kind === "bench");
  const bestDeath = sessions.filter((s) => s.game?.kind === "deathby").reduce((a, s) => Math.max(a, s.game!.tasks), 0);
  return (
    <section aria-labelledby="games-h" className="space-y-3" data-tour="tr-games">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="games-h" className="mv-section-title">{t("Spiele & Challenges")}</h2>
          <p className="text-sm text-foreground/75">{t("Allein oder mit bis zu drei Mitspielern – Kineo rechnet alles auf deine Zeit hoch.")}</p>
        </div>
        <span className="hidden shrink-0 items-center gap-1 text-xs text-foreground/70 sm:inline-flex"><Users className="size-3.5" aria-hidden="true" />{t("1–4 Personen")}</span>
      </div>
      {restricted && <p className="rounded-xl border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">{t("Laut Gesundheits-Check vorerst keine Spiele und Intervall-Formate – bitte vorher ärztlich abklären.")}</p>}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <GameTile wide tour="tr-deck" onClick={onDeck} disabled={restricted} title={t("Kartenspiel")}
          desc={t("Jeder Kartenwert eine Übung – oder Farbe = Übung, Wert = Wiederholungen. Gemischt aufdecken, bis der Stapel leer ist.")}
          meta={count("deck") ? t("Deck zusammenstellen · {n}× gespielt", { n: count("deck") }) : t("Deck zusammenstellen")}
          art={<span className="relative h-24 w-24">{(["kreuz", "karo", "herz", "pik"] as const).map((s, k) => (
            <span key={s} className="absolute left-2 top-2 w-14" style={{ transform: `rotate(${-18 + k * 12}deg) translateX(${k * 7}px)`, transformOrigin: "30% 95%" }}>
              <CardFace card={{ suit: s, rank: ([14, 7, 10, 13] as const)[k], id: s }} small className="aspect-[5/7] w-14 shadow-md" />
            </span>))}</span>} />
        <GameTile onClick={() => onGame("wuerfel")} disabled={restricted} title={t("Würfel-Workout")} desc={t("Würfel 1 = Übung, Würfel 2 = Menge. Pasch = doppelt.")}
          meta={count("wuerfel") ? t("{n}× gespielt", { n: count("wuerfel") }) : t("Würfeln")}
          art={<span className="relative h-14 w-16"><Die value={5} tone="accent" className="absolute left-0 top-0 w-9 -rotate-12" /><Die value={3} className="absolute bottom-0 right-0 w-9 rotate-12" /></span>} />
        <GameTile onClick={() => onGame("rad")} disabled={restricted} title={t("Glücksrad")} desc={t("Dreh das Rad: 6 Übungen, ein Pause-Feld, ein Joker.")}
          meta={count("rad") ? t("{n}× gespielt", { n: count("rad") }) : t("Rad drehen")}
          art={<span className="block size-14 rounded-full border-2 border-white/30 shadow-[0_10px_24px_-10px_rgb(0_0_0/0.8)]" style={{ background: "conic-gradient(#f2a23a 0 45deg,#38bdf8 0 90deg,#a78bfa 0 135deg,#2b313c 0 180deg,#34d399 0 225deg,#ff5a63 0 270deg,#facc15 0 315deg,#6d28d9 0 360deg)" }} />} />
        <GameTile onClick={onDeathBy} disabled={restricted} title={t("Death by …")} desc={t("Jede Minute eine Wiederholung mehr – bis es nicht mehr geht. Allein oder als Duell.")}
          meta={bestDeath ? t("Bestwert: Minute {m}", { m: bestDeath }) : t("Herausfordern")}
          art={<span className="flex h-14 items-end gap-0.5">{[3, 5, 7, 9, 11, 13].map((h, k) => <span key={k} className="w-1.5 rounded-t-sm bg-primary" style={{ height: `${h * 4}px`, opacity: 0.4 + k * 0.12 }} />)}</span>} />
        <GameTile onClick={onBench} disabled={restricted} title={t("Workouts auf Zeit")} desc={t("{n} Klassiker: Leiter, Countdown 21-15-9, Chipper, Pyramide – mit Bestzeit.", { n: BENCHMARKS.length })}
          meta={lastBench ? t("Zuletzt {t}", { t: mmss(lastBench.game!.sec) }) : t("Workout wählen")}
          art={<span className="relative grid size-14 place-items-center rounded-full border-[3px] border-primary/70 bg-sunken font-mono text-[11px] font-semibold tabular-nums"><span className="absolute -top-1.5 h-2 w-3 rounded-sm bg-primary/70" />{lastBench ? mmss(lastBench.game!.sec) : "0:00"}</span>} />
      </div>
    </section>
  );
}

/** Schnellstart: fertige Formate mit einem Tipp. Fehlt ein Gerät, fragt Kineo nach, statt den Knopf zu sperren. */
export function QuickStart({ onFormat, equipment, restricted }: { onFormat: (f: QuickFormat, add?: GEquip[]) => void; equipment: GEquip[]; restricted: boolean }) {
  const [ask, setAsk] = useState<QuickFormat | null>(null);
  const missing = (f: QuickFormat) => (f.need ?? []).filter((q) => !equipment.includes(q));
  return (
    <section aria-labelledby="qs-h" className="space-y-2">
      <div>
        <h2 id="qs-h" className="mv-section-title">{t("Schnellstart")}</h2>
        <p className="text-sm text-foreground/75">{t("Fertige Formate mit einem Tipp – Kineo stellt die Übungen passend zu deinen Geräten zusammen.")}</p>
      </div>
      <HScroll as="ul" className="-mx-1 gap-2 px-1 pb-1" label={t("Formate")}>
        {QUICK_FORMATS.map((f) => {
          const miss = missing(f);
          const dis = restricted && f.hiit;
          return (
            <li key={`${f.goal}-${f.variant}`} className="shrink-0">
              <button type="button" disabled={dis} onClick={() => (miss.length ? setAsk(f) : onFormat(f))}
                className="mv-press flex h-16 min-w-40 flex-col items-start justify-center gap-0.5 rounded-2xl border border-line bg-sunken px-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-45">
                <span className="flex items-center gap-2 text-sm font-semibold"><f.icon className="size-4 text-primary" aria-hidden="true" />{t(f.label)}</span>
                <span className="text-xs text-foreground/70">{f.minutes} {t("Min")} · {miss.length ? t("braucht {q}", { q: miss.map(eqName).join(", ") }) : t(f.desc)}</span>
              </button>
            </li>
          );
        })}
      </HScroll>
      <Dialog open={!!ask} onOpenChange={(v) => { if (!v) setAsk(null); }}>
        <DialogContent className="mv-train sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{ask ? t(ask.label) : ""}</DialogTitle>
            <DialogDescription>{ask ? t("Dafür brauchst du: {q}. Ist das heute da?", { q: missing(ask).map(eqName).join(", ") }) : ""}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setAsk(null)}>{t("Abbrechen")}</Button>
            <Button onClick={() => { if (!ask) return; const f = ask; const add = missing(f); setAsk(null); onFormat(f, add); }}><Shuffle aria-hidden="true" />{t("Ja – hinzufügen & starten")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
