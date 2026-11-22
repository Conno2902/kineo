// „Death by …“: Minute 1 = 1 Wiederholung, Minute 2 = 2 … – wer die Menge in einer Minute nicht mehr schafft, ist raus.
// Einrichten (Übung, Start, Steigerung, Mitspieler) im Blatt; das Spiel selbst läuft im Vollbild mit Minutenuhr, Signalen und Ansage.
import { useEffect, useMemo, useRef, useState } from "react";
import { useWakeLock } from "@/lib/wake-lock";
import { createPortal } from "react-dom";
import { BookOpen, Check, Crown, Flag, Play, Skull, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { ExercisePhoto, gName } from "@/components/training/exercise-visual";
import { AmountStepper, PartyStep, StepHead, useParty } from "@/components/training/game-setup";
import { ExercisePicker } from "@/components/training/deck-wizard";
import { RpeScale } from "@/components/training/rpe-scale";
import { mmss, say, soundOn, vibrate } from "@/components/training/training-shared";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { useBackClose } from "@/lib/back-close";
import { useConfirm } from "@/hooks/use-confirm";
import { gById, type GymEx } from "@/data/gym";
import type { Tag } from "@/data/movelet";
import { DECK_TOOLS, kgHint } from "@/lib/gym-deck";
import { DEATH_BY_IDS, deathByOk, deathSig, repsAt, repsUntil, type DeathByConfig } from "@/lib/gym-games";
import { PLAYER_COLORS, playerName, type Party } from "@/lib/gym-play";
import type { GymSession, GymSet } from "@/lib/gym-gen";
import type { GymStore } from "@/lib/gym-store";
import { kcalSession } from "@/lib/energy";
import { playSignal } from "@/lib/splash-sound";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

const MAX_MIN = 40;
/** Bestwert (Minuten, dann Wiederholungen) für diese Einstellung. */
function bestOf(sessions: GymSession[], sig: string) {
  return sessions.filter((s) => s.game?.kind === "deathby" && s.game.id === sig).reduce<{ min: number; reps: number } | null>((a, s) => {
    const v = { min: s.game!.tasks, reps: s.game!.score ?? 0 };
    return !a || v.min > a.min || (v.min === a.min && v.reps > a.reps) ? v : a;
  }, null);
}

export function DeathBy({ open, onOpenChange, gym, exclusions, kgBase, onSave, onRemove, onPatch }: {
  open: boolean; onOpenChange: (v: boolean) => void; gym: GymStore; exclusions: Tag[]; kgBase: number;
  /** Speichert beim Spielende automatisch (ohne zu schließen). */
  onSave: (s: GymSession, cfg: DeathByConfig) => void; onRemove: (at: string) => void; onPatch: (at: string, p: Partial<GymSession>) => void;
}) {
  const tools = useMemo(() => DECK_TOOLS.filter((q) => gym.prefs.equipment.includes(q)), [gym.prefs.equipment]);
  const pickCfg = useMemo(() => ({ useTools: true, tools, level: 3 as const }), [tools]);
  const cands = useMemo(() => {
    const avail = (g: GymEx) => deathByOk(g) && g.equip.every((q) => q === "koerper" || tools.includes(q)) && !g.contra.some((c) => exclusions.includes(c as Tag));
    return DEATH_BY_IDS.map((id) => gById(id)).filter((g): g is GymEx => !!g && avail(g));
  }, [tools, exclusions]);
  const [cfg, setCfg] = useState<DeathByConfig>(() => gym.deathBy && gById(gym.deathBy.exId) ? gym.deathBy : { exId: cands[0]?.id ?? "G-63", step: 1, start: 1, players: [] });
  const party = useParty(gym.deathBy?.players?.length ? { mode: "gemeinsam", players: [{ name: "", f: 1 }, ...gym.deathBy.players.map((name) => ({ name, f: 1 }))] } : undefined);
  const [picker, setPicker] = useState(false);
  const [playing, setPlaying] = useState<null | { cfg: DeathByConfig; party?: Party }>(null);
  const ex = gById(cfg.exId);
  const sig = deathSig(cfg);
  const best = useMemo(() => bestOf(gym.sessions, sig), [gym.sessions, sig]);
  const ladder = Array.from({ length: 12 }, (_, k) => repsAt(cfg, k + 1));
  const top = Math.max(...ladder);
  const set = (p: Partial<DeathByConfig>) => setCfg((c) => ({ ...c, ...p }));

  if (playing) return <DeathByPlayer cfg={playing.cfg} party={playing.party} sessions={gym.sessions} kgBase={kgBase}
    onExit={() => setPlaying(null)} onDone={() => { setPlaying(null); onOpenChange(false); }}
    onSave={(s) => onSave(s, playing.cfg)} onRemove={onRemove} onPatch={onPatch} />;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:max-w-3xl">
        <SheetHeader className="border-b border-line px-4 pb-3 pt-4">
          <SheetTitle className="flex items-center gap-2 text-xl"><Skull className="size-5 text-primary" aria-hidden="true" />{t("Death by …")}</SheetTitle>
          <SheetDescription>{t("Minute 1: eine Wiederholung, Minute 2: zwei … Wer die Menge in einer Minute nicht schafft, ist raus. Wie weit kommst du?")}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-4">
          <section aria-labelledby="db-ex" className="space-y-3">
            <StepHead id="db-ex" icon={Skull} title={t("Welche Übung?")} text={t("Gut geeignet sind schnelle Übungen, die auch müde sicher bleiben – keine schweren Langhantel-Übungen.")} />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {cands.map((g) => (
                <button key={g.id} type="button" aria-pressed={cfg.exId === g.id} onClick={() => set({ exId: g.id, kg: kgHint(g, gym.sessions) })}
                  className={cn("mv-press overflow-hidden rounded-2xl border text-left focus-visible:outline-2 focus-visible:outline-ring", cfg.exId === g.id ? "border-primary bg-primary/10 shadow-[0_0_24px_-12px_var(--primary)]" : "border-line bg-sunken")}>
                  <ExercisePhoto ex={g} compact className="aspect-[16/10] w-full" />
                  <span className="block truncate px-2.5 py-2 text-sm font-semibold">{gName(g)}</span>
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => setPicker(true)}>{t("Andere Übung wählen")}</Button>
            {ex && !cands.some((g) => g.id === ex.id) && <p className="text-sm">{t("Gewählt: {n}", { n: gName(ex) })}</p>}
            {ex?.unit === "kg" && (
              <label className="flex items-center gap-2 text-sm"><span>{t("Gewicht (kg)")}</span>
                <Input type="number" inputMode="decimal" min={0} className="h-9 w-24" value={cfg.kg ?? ""} placeholder={t("frei")} onChange={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); set({ kg: v != null && Number.isFinite(v) ? v : null }); }} />
              </label>
            )}
          </section>
          <section aria-labelledby="db-ladder" className="space-y-3">
            <StepHead id="db-ladder" icon={Flag} tone="#f59e0b" title={t("Start und Steigerung")} text={t("Klassisch: bei 1 starten, jede Minute +1. Fitte Leute starten höher.")} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Segmented label={t("Start bei")} value={cfg.start} onChange={(v: number) => set({ start: v })} options={[1, 2, 3, 5, 10].map((v) => ({ value: v, label: String(v) }))} />
              <Segmented label={t("Plus je Minute")} value={cfg.step} onChange={(v: number) => set({ step: v })} options={[1, 2, 3, 5].map((v) => ({ value: v, label: `+${v}` }))} />
            </div>
            <figure className="rounded-2xl border border-line bg-sunken/60 p-3">
              <div className="flex h-24 items-end gap-1" aria-hidden="true">
                {ladder.map((r, k) => (
                  <span key={k} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5">
                    <span className="text-[10px] font-semibold tabular-nums text-foreground/80">{r}</span>
                    <span className="w-full rounded-t-md bg-primary/80" style={{ height: `${Math.max(6, (r / top) * 64)}px`, opacity: 0.45 + (k / 12) * 0.55 }} />
                  </span>
                ))}
              </div>
              <figcaption className="mt-2 text-xs text-foreground/80">{t("Minute 5: {a} Wdh. · Minute 10: {b} Wdh. · bis Minute 10 insgesamt {c}", { a: repsAt(cfg, 5), b: repsAt(cfg, 10), c: repsUntil(cfg, 10) })}</figcaption>
            </figure>
            {best && <p className="flex items-center gap-2 text-sm"><Trophy className="size-4 text-primary" aria-hidden="true" />{t("Dein Bestwert: Minute {m} geschafft · {r} Wdh.", { m: best.min, r: best.reps })}</p>}
          </section>
          <PartyStep ctl={party} noModes />
          {party.n > 1 && <p className="-mt-4 text-xs text-foreground/75">{t("Alle machen gleichzeitig mit – jede Person mit ihrem eigenen Umfang. Wer zuletzt noch dabei ist, gewinnt.")}</p>}
          <details className="rounded-2xl border border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-ring"><BookOpen className="size-4 text-primary" aria-hidden="true" />{t("Warum das funktioniert")}</summary>
            <ul className="space-y-3 border-t border-line p-3 text-sm">
              <li><p className="font-semibold">{t("Steigende Dichte")}</p><p className="text-foreground/85">{t("Jede Minute mehr Arbeit und weniger Pause – du näherst dich kontrolliert deiner Grenze. Ein klassischer Belastungsaufbau innerhalb einer Einheit.")}</p><p className="mt-0.5 text-[11px] text-foreground/65">Kraemer & Ratamess 2004, Med Sci Sports Exerc 36(4):674–688</p></li>
              <li><p className="font-semibold">{t("Messbarer Fortschritt")}</p><p className="text-foreground/85">{t("Die erreichte Minute ist ein einfacher Leistungswert. Alle 4–6 Wochen mit derselben Einstellung wiederholen – Kineo merkt sich deinen Bestwert.")}</p></li>
              <li><p className="font-semibold">{t("Sicher an die Grenze")}</p><p className="text-foreground/85">{t("Nur Übungen, die auch müde sicher bleiben. Aufhören, sobald die Technik bricht – das zählt als „raus“.")}</p></li>
              <li className="rounded-xl bg-sunken px-3 py-2 text-xs text-foreground/85">{t("Ehrlich: „Death by …“ ist ein Trainingsformat aus dem Functional Training und wurde nicht als eigenes Programm untersucht. Die Wirkung kommt aus Umfang und Intensität.")}</li>
            </ul>
          </details>
        </div>
        <footer className="border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <Button className="mv-cta h-12 w-full text-base" disabled={!ex} onClick={() => { const c = { ...cfg, players: party.party ? party.party.players.slice(1).map((p, i) => p.name || t("Person {n}", { n: i + 2 })) : [] }; setPlaying({ cfg: c, party: party.party ? { ...party.party, mode: "gemeinsam" } : undefined }); }}>
            <span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Los – Start in 5 Sekunden")}
          </Button>
        </footer>
        <ExercisePicker open={picker} onOpenChange={setPicker} cfg={pickCfg} exclusions={exclusions} skip={gym.prefs.skip} current={cfg.exId} filter={deathByOk}
          onPick={(g) => { set({ exId: g.id, kg: kgHint(g, gym.sessions) }); setPicker(false); }} title={t("Übung für Death by …")} />
      </SheetContent>
    </Sheet>
  );
}

type Out = { minute: number; partial: number };
function DeathByPlayer({ cfg, party, sessions, kgBase, onExit, onDone, onSave, onRemove, onPatch }: { cfg: DeathByConfig; party?: Party; sessions: GymSession[]; kgBase: number; onExit: () => void; onDone: () => void; onSave: (s: GymSession) => void; onRemove: (at: string) => void; onPatch: (at: string, p: Partial<GymSession>) => void }) {
  const ex = gById(cfg.exId)!;
  const n = party?.players.length ?? 1;
  const [startAt] = useState(() => Date.now() + 5000);
  const [now, setNow] = useState(Date.now());
  const [out, setOut] = useState<Record<number, Out>>({});
  const [ask, setAsk] = useState<number | null>(null);
  const [partial, setPartial] = useState(0);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [rpe, setRpe] = useState(8);
  /** Beim Spielende automatisch gespeichert (Zeitstempel des Eintrags). */
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const confirm = useConfirm();
  const pre = now < startAt;
  const el = Math.max(0, (endAt ?? now) - startAt);
  const minute = Math.min(MAX_MIN, Math.floor(el / 60000) + 1);
  const secLeft = pre ? Math.ceil((startAt - now) / 1000) : 60 - Math.floor((el % 60000) / 1000);
  const reps = repsAt(cfg, minute);
  const name = (i: number) => (party ? playerName(party, i) : t("Du"));
  const amtFor = (i: number, r: number) => Math.max(1, Math.round(r * (party?.players[i]?.f ?? 1)));
  const alive = Array.from({ length: n }, (_, i) => i).filter((i) => !out[i]);
  const done = endAt != null;

  useEffect(() => { if (done) return; const id = window.setInterval(() => setNow(Date.now()), 200); return () => window.clearInterval(id); }, [done]);
  /* Signale: Countdown, Minutenwechsel, letzte 3 Sekunden */
  const last = useRef<string>("");
  useEffect(() => {
    if (done) return;
    const key = `${pre ? "p" : "r"}${minute}:${secLeft}`;
    if (key === last.current) return;
    last.current = key;
    if (pre) { if (secLeft <= 3 && soundOn()) playSignal("tick"); if (secLeft === 5) say(t("Death by {e}. Gleich geht’s los.", { e: gName(ex) })); return; }
    if (secLeft === 60) { if (soundOn()) playSignal("go"); vibrate(60); say(t("Minute {m}: {r}.", { m: minute, r: reps })); }
    else if (secLeft <= 3 && soundOn()) playSignal("tick");
  }, [pre, minute, secLeft, done, ex, reps]);
  useEffect(() => { if (!done && minute >= MAX_MIN && secLeft <= 1) setEndAt(Date.now()); }, [minute, secLeft, done]);
  /* Bildschirm anlassen (Einstellung im Player-Kopf abschaltbar) */
  useWakeLock(!done);

  const knockOut = (i: number) => {
    const o = { ...out, [i]: { minute, partial: Math.min(partial, amtFor(i, reps) - 1) } };
    setOut(o); setAsk(null); setPartial(0); vibrate([80, 40, 80]);
    if (Object.keys(o).length >= n) { setEndAt(Date.now()); if (soundOn()) playSignal("done"); say(t("Vorbei! Minute {m}.", { m: minute })); }
    else say(t("{n} ist raus.", { n: name(i) }));
  };
  const score = (i: number) => { const o = out[i]; if (!o) return { min: minute - 1, reps: Math.round(repsUntil(cfg, minute - 1) * (party?.players[i]?.f ?? 1)) }; return { min: o.minute - 1, reps: Math.round(repsUntil(cfg, o.minute - 1) * (party?.players[i]?.f ?? 1)) + o.partial }; };
  const ranking = Array.from({ length: n }, (_, i) => ({ i, ...score(i) })).sort((a, b) => b.min - a.min || b.reps - a.reps);
  const best = useMemo(() => bestOf(sessions.filter((x) => x.at !== savedAt), deathSig(cfg)), [sessions, cfg, savedAt]);
  const mine = score(0);
  const pb = done && (!best || mine.min > best.min || (mine.min === best.min && mine.reps > best.reps));
  const sec = Math.round(el / 1000);
  const close = async () => {
    if (done) { onDone(); return; }
    if (pre) { onExit(); return; }
    if (await confirm({ title: t("Spiel beenden?"), description: t("Alle, die noch dabei sind, werden mit der aktuellen Minute gewertet."), confirmLabel: t("Beenden und auswerten") })) {
      const o = { ...out }; alive.forEach((i) => { o[i] = { minute, partial: 0 }; }); setOut(o); setEndAt(Date.now());
    }
  };
  const build = (r: number, at: string): GymSession => {
    const minutes = Math.max(1, Math.round(sec / 60));
    const total = mine.reps; const per = 15; const k = Math.max(1, Math.round(total / per));
    const sets: GymSet[] = Array.from({ length: k }, () => ({ kg: ex.unit === "kg" ? cfg.kg ?? null : null, reps: Math.max(1, Math.round(total / k)), rir: null, done: true }));
    const kcal = Math.round(kcalSession({ at: "", title: "", goal: "fitness", focus: "ganz", minutes, items: [], variant: "spiel" }, kgBase) * (0.8 + (r - 3) * 0.06));
    return { at, title: t("Death by {e}", { e: gName(ex) }), goal: "fitness", focus: "ganz", minutes, items: total > 0 ? [{ exId: ex.id, sets }] : [], rpe: r, variant: "spiel", kcal,
      game: { kind: "deathby", id: deathSig(cfg), sec, tasks: mine.min, complete: true, score: total, ...(n > 1 ? { players: n } : {}) } };
  };
  const buildRef = useRef(build); buildRef.current = build;
  /* Spielende: sofort speichern (wie bei Workouts) – Anstrengung und Verwerfen ändern danach nur noch den Eintrag */
  useEffect(() => {
    if (!done || savedAt || mine.reps <= 0) return;
    const at = new Date().toISOString();
    onSave(buildRef.current(rpe, at)); setSavedAt(at);
  }, [done, savedAt, mine.reps, rpe, onSave]);
  const scope = useShortcutScope("deathby");
  useAppShortcut("escape", () => void close(), { scope, description: t("Spiel beenden") });
  useBackClose(true, () => void close());

  return createPortal(
    <section className="mv-train mv-player dark fixed inset-0 z-[60] flex h-[100dvh] flex-col bg-background text-foreground" aria-label={t("Death by … läuft")}>
      <header className="flex items-center gap-2 border-b border-line px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <Button variant="ghost" size="icon" className="size-11" onClick={() => void close()} aria-label={t("Spiel beenden")}><X aria-hidden="true" /></Button>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{t("Death by {e}", { e: gName(ex) })}</p><p className="text-xs text-foreground/75">{t("Start {s} · +{p} je Minute", { s: cfg.start, p: cfg.step })}</p></div>
        <p className="font-mono text-2xl font-semibold tabular-nums">{mmss(sec)}</p>
      </header>
      {!done ? (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-4 py-5">
          <div className="relative grid size-[min(64vw,16rem)] place-items-center md:size-[min(40dvh,20rem)]">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r="45" fill="none" stroke="var(--track, rgb(255 255 255/0.1))" strokeWidth="7" />
              <circle cx="50" cy="50" r="45" fill="none" stroke={secLeft <= 10 && !pre ? "var(--mv-warn)" : "var(--primary)"} strokeWidth="7" strokeLinecap="round"
                strokeDasharray={`${(pre ? secLeft / 5 : secLeft / 60) * 283} 283`} style={{ transition: "stroke-dasharray .2s linear" }} />
            </svg>
            <div className="text-center" aria-live="polite">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground/70">{pre ? t("Gleich geht’s los") : t("Minute {m}", { m: minute })}</p>
              <p className="font-mono text-6xl font-semibold tabular-nums">{pre ? secLeft : secLeft}</p>
              {!pre && <p className="text-sm text-foreground/80">{t("Sekunden übrig")}</p>}
            </div>
          </div>
          <div className="w-full max-w-md md:max-w-lg rounded-3xl border border-line bg-sunken/70 p-3">
            <div className="flex items-center gap-3">
              <ExercisePhoto ex={ex} compact className="aspect-[4/3] w-28 shrink-0 rounded-2xl" />
              <div className="min-w-0">
                <p className="text-5xl font-bold tabular-nums leading-none">{reps}<span className="ml-1 text-base font-semibold">{t("Wdh.")}</span></p>
                <p className="mt-1 text-lg font-semibold leading-tight">{gName(ex)}</p>
                {cfg.kg ? <p className="text-xs text-foreground/75">{t("{kg} kg", { kg: cfg.kg })}</p> : null}
                {!pre && <p className="text-xs text-foreground/75">{t("Nächste Minute: {r}", { r: repsAt(cfg, minute + 1) })}</p>}
              </div>
            </div>
          </div>
          <ul className="grid w-full max-w-md md:max-w-lg gap-2" aria-label={t("Mitspieler")}>
            {Array.from({ length: n }, (_, i) => (
              <li key={i} className={cn("flex items-center gap-3 rounded-2xl border px-3 py-2", out[i] ? "border-line opacity-60" : "border-line bg-sunken/60")}>
                <span className="size-3 shrink-0 rounded-full" style={{ background: PLAYER_COLORS[i] }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{name(i)}</span>
                  <span className="block text-xs text-foreground/75">{out[i] ? t("raus in Minute {m}", { m: out[i].minute }) : n > 1 ? t("{r} Wdh. diese Minute", { r: amtFor(i, reps) }) : t("dabei")}</span>
                </span>
                {!out[i] && !pre && (ask === i ? null : <Button variant="outline" size="sm" className="h-10 shrink-0 rounded-xl" onClick={() => { setAsk(i); setPartial(0); }}><Skull aria-hidden="true" />{n > 1 ? t("Raus") : t("Ich bin raus")}</Button>)}
              </li>
            ))}
          </ul>
          {ask != null && (
            <div className="w-full max-w-md md:max-w-lg space-y-2 rounded-2xl border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 p-3" role="group" aria-label={t("Wertung")}>
              <p className="text-sm font-semibold">{t("{n}: Wie viele Wiederholungen hast du in Minute {m} noch geschafft?", { n: name(ask), m: minute })}</p>
              <div className="flex flex-wrap items-center gap-2">
                <AmountStepper value={partial} unit="Wdh." min={0} onChange={(v) => setPartial(Math.min(v, amtFor(ask, reps) - 1))} label={t("Wiederholungen")} />
                <span className="flex-1" />
                <Button variant="ghost" onClick={() => setAsk(null)}>{t("Doch weiter")}</Button>
                <Button onClick={() => knockOut(ask)}><Check aria-hidden="true" />{t("Werten")}</Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
          <div className="mx-auto w-full max-w-lg space-y-4">
            <div className="text-center">
              <Trophy className="mx-auto size-10 text-primary" aria-hidden="true" />
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">{n > 1 ? t("{n} gewinnt!", { n: ranking[0] ? name(ranking[0].i) : "" }) : t("Minute {m} geschafft", { m: mine.min })}</h2>
              <p className="text-sm text-foreground/80">{t("{r} Wdh. {e} in {t}", { r: mine.reps, e: gName(ex), t: mmss(sec) })}</p>
            </div>
            {pb && <p className="flex items-center justify-center gap-2 rounded-xl border border-primary/50 bg-primary/10 px-3 py-2 text-sm font-semibold"><Trophy className="size-4 text-primary" aria-hidden="true" />{best ? t("Neuer Bestwert! Vorher Minute {m}.", { m: best.min }) : t("Erster Wert gesetzt – nächstes Mal zählt es gegen diesen.")}</p>}
            {n > 1 && (
              <ol className="divide-y divide-line rounded-xl border border-line">
                {ranking.map((r, k) => (
                  <li key={r.i} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="w-5 text-center font-bold tabular-nums">{k === 0 ? <Crown className="mx-auto size-4 text-primary" aria-label={t("Platz 1")} /> : k + 1}</span>
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: PLAYER_COLORS[r.i] }} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-medium">{name(r.i)}</span>
                    <span className="shrink-0 tabular-nums text-foreground/80">{t("Minute {m}", { m: r.min })} · {t("{n} Wdh.", { n: r.reps })}</span>
                  </li>
                ))}
              </ol>
            )}
            <RpeScale label={t("Wie anstrengend war es? (1–10)")} value={rpe} onChange={(v) => { setRpe(v); if (savedAt) onPatch(savedAt, { rpe: v, kcal: build(v, savedAt).kcal }); }} />
            <p role="status" className={cn("flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium", savedAt ? "border-emerald-400/40 bg-emerald-500/10" : "border-line bg-sunken")}>
              {savedAt ? <><Check className="size-4 text-emerald-300" aria-hidden="true" />{t("Gespeichert – im Fortschritt sichtbar")}</> : t("Noch nichts erledigt – es wird nichts gespeichert.")}
            </p>
            <div className="grid gap-2">
              <Button className="h-12 w-full text-base" onClick={onDone}><Check aria-hidden="true" />{t("Fertig")}</Button>
              {savedAt && <Button variant="ghost" className="h-11" onClick={() => void (async () => { if (await confirm({ title: t("Ergebnis verwerfen?"), description: t("Erledigte Aufgaben und Werte werden nicht gespeichert."), confirmLabel: t("Verwerfen") })) { onRemove(savedAt); onExit(); } })()}>{t("Verwerfen")}</Button>}
            </div>
            <p className="text-[11px] text-foreground/65"><Eyebrow>{t("Hinweis")}</Eyebrow> {t("Gespeichert wird nur dein eigener Teil; im Tagebuch zählen die Wiederholungen als Ersatz-Sätze à etwa 15.")}</p>
          </div>
        </div>
      )}
    </section>,
    document.body,
  );
}
