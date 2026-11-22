// Spieler für das Kartenspiel und die Workouts auf Zeit: Stoppuhr, eine Aufgabe nach der anderen, Ende mit Auswertung.
// Kartenspiel: Karte verdeckt → antippen/Leertaste deckt auf (Geräusch, Ansage) → Übung machen → „Erledigt“ → nächste Karte.
import { useEffect, useMemo, useRef, useState } from "react";
import { useWakeLock } from "@/lib/wake-lock";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp, Check, ChevronsDown, Dices, FerrisWheel, Info, Pause, Play, RotateCcw, Timer, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Celebration3D } from "@/components/celebration-lazy";
import { CountdownOverlay } from "@/components/countdown-overlay";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { useBackClose } from "@/lib/back-close";
import { useConfirm } from "@/hooks/use-confirm";
import { RpeScale } from "@/components/training/rpe-scale";
import { ExerciseDetail, ExercisePhoto, exThumb } from "@/components/training/exercise-visual";
import { CardBack, FlipCard, MiniCard, cardInk, cardSymbol } from "@/components/training/play-card";
import { gName, mmss, say, soundOn, vibrate } from "@/components/training/training-shared";
import { gById, type GymEx } from "@/data/gym";
import { cardName, hiloFactor, suitName, SUIT_SYMBOL, SUITS } from "@/lib/gym-deck";
import { DicePair, Die, Wheel } from "@/components/training/game-visuals";
import { benchBest, benchById, benchGrade } from "@/lib/gym-bench";
import { amtFor, effTask, elapsedSec, partyKcalFactor, PLAYER_COLORS, playerName, scaled, scoreboard, sessionFor, totals, turnText, whoOf, type PlaySpec, type PlayState, type PlayTask } from "@/lib/gym-play";
import { kcalSession } from "@/lib/energy";
import type { GymSession } from "@/lib/gym-gen";
import { playCard, playSignal, preloadCards } from "@/lib/splash-sound";
import { t, tn, getLang } from "@/i18n";
import { cn } from "@/lib/utils";

const unitText = (task: PlayTask) => (task.unit === "s" ? t("{n} s", { n: task.amount }) : task.unit === "m" ? t("{n} m", { n: task.amount }) : t("{n} Wdh.", { n: task.amount }));
const spoken = (task: PlayTask, ex?: GymEx, n = task.amount) => task.unit === "s" ? t("{n} Sekunden {ex}", { n, ex: gName(ex) }) : task.unit === "m" ? t("{n} Meter {ex}", { n, ex: gName(ex) }) : `${n} ${gName(ex)}`;
/** Wer ist bei Aufgabe k dran, und wie viel macht die Person? */
const turnOf = (spec: PlaySpec, k: number) => whoOf(spec, k);
const amountFor = (spec: PlaySpec, task: PlayTask, p: number) => amtFor(task.amount, task.unit, spec.party?.players[p]?.f ?? 1);

function Keys({ onMain, onClose }: { onMain: () => void; onClose: () => void }) {
  const scope = useShortcutScope("taskplayer");
  useAppShortcut("space", onMain, { scope, description: t("Karte aufdecken / Erledigt") });
  useAppShortcut("enter", onMain, { scope, description: t("Karte aufdecken / Erledigt") });
  useAppShortcut("escape", onClose, { scope, description: t("Spiel beenden") });
  useBackClose(true, onClose);
  return null;
}

export function TaskPlayer({ state, setState, sessions, kgBase, onSave, onRemove, onPatch, onExit }: {
  state: PlayState; setState: (p: PlayState | null) => void; sessions: GymSession[]; kgBase: number;
  /** Speichert (ohne zu schließen) – wird beim Ende automatisch aufgerufen. */
  onSave: (s: GymSession) => void; onRemove: (at: string) => void; onPatch: (at: string, p: Partial<GymSession>) => void; onExit: () => void;
}) {
  const { spec } = state;
  const deck = spec.kind === "deck";
  const dice = spec.kind === "wuerfel", wheel = spec.kind === "rad";
  /** Aufdeck-Spiele: Karte, Würfel bzw. Rad zeigen die Aufgabe erst nach dem Antippen. */
  const hidden = deck || dice || wheel;
  const [rolling, setRolling] = useState(false);
  const confirm = useConfirm();
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState<null | "fertig" | "zeit" | "abbruch">(state.idx >= spec.tasks.length ? "fertig" : null);
  /* Abschluss-Feier vor der Auswertung – nur beim echten Beenden, nicht nach dem Neuladen */
  const [cheer, setCheer] = useState(false);
  const wasFinished = useRef(finished);
  useEffect(() => { if (!wasFinished.current && (finished === "fertig" || finished === "zeit")) setCheer(true); wasFinished.current = finished; }, [finished]);
  const [detail, setDetail] = useState<GymEx | null>(null);
  const buildSessionRef = useRef<(r: number, at: string) => GymSession>(() => { throw new Error("noch nicht bereit"); });
  const [rpe, setRpe] = useState(7);
  /* Beim Ende automatisch speichern – genau einmal, auch nach dem Neuladen nicht doppelt */
  const nDone = Object.keys(state.done).length;
  useEffect(() => {
    if (!finished || state.savedAt || nDone === 0) return;
    const at = new Date().toISOString();
    onSave(buildSessionRef.current(rpe, at));
    setState({ ...state, savedAt: at });
  }, [finished, state, nDone, rpe, onSave, setState]);
  const paused = state.pausedAt != null;
  const task = effTask(state);
  const ex = task?.exId ? gById(task.exId) : undefined;
  const sec = elapsedSec(state, now);
  const left = spec.capSec ? Math.max(0, spec.capSec - sec) : null;
  const timerLeft = state.timerEnd ? Math.max(0, Math.ceil((state.timerEnd - (state.pausedAt ?? now)) / 1000)) : null;
  /** „Höher oder tiefer?“: Faktor der aktuellen Aufgabe (1 = unverändert). */
  const adjF = state.adj?.[state.idx] ?? 1;
  const amt = task ? scaled(task.amount, task.unit, adjF) : 0;
  const prevCard = state.idx > 0 ? spec.tasks[state.idx - 1]?.card : undefined;
  const canGuess = !!spec.hilo && deck && !state.revealed && !!prevCard && prevCard.rank > 0 && !!task?.card && task.card.rank > 0;
  const leadIn = task && timerLeft != null && timerLeft > amt ? timerLeft - amt : 0;
  const picks = useRef<Record<number, PlayTask>>({});
  if (state.pick) picks.current[state.idx] = state.pick;
  const party = spec.party;
  const who = party ? turnOf(spec, state.idx) : -1;
  const shownAmount = task ? (party && who >= 0 ? amountFor(spec, { ...task, amount: amt }, who) : amt) : 0;
  const nextWho = party?.mode === "abwechselnd" ? spec.tasks.slice(state.idx + 1).findIndex((x) => (x.who ?? -1) >= 0) : -1;
  const nextName = nextWho >= 0 && party ? playerName(party, spec.tasks[state.idx + 1 + nextWho].who!) : undefined;

  useEffect(() => {
    preloadCards();
    const fresh = state.idx === 0 && !Object.keys(state.done).length;
    if (deck && fresh && !state.revealed) { window.setTimeout(() => playCard("shuffle"), 250); say(t("Karten sind gemischt. Deck die erste Karte auf.")); }
    if (dice && fresh && !state.revealed) say(t("Würfel bereit. Würfel 1 bestimmt die Übung, Würfel 2 die Menge."));
    if (wheel && fresh && !state.revealed) say(t("Das Glücksrad ist bereit. Dreh es!"));
    if (!hidden && fresh) { const first = spec.tasks[0]; say(t("Die Uhr läuft. {x}.", { x: first ? `${first.round ? `${first.round}: ` : ""}${spoken(first, gById(first.exId ?? ""))}` : "" })); if (soundOn()) playSignal("go"); }
  }, []);
  useEffect(() => { if (finished || paused) return; const id = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(id); }, [finished, paused]);
  /* Bildschirm anlassen (Einstellung im Player-Kopf abschaltbar) */
  useWakeLock(!finished);
  /* Zeitlimit */
  useEffect(() => { if (!finished && left === 0) { setFinished("zeit"); say(t("Zeit ist um!")); if (soundOn()) playSignal("done"); vibrate([120, 60, 120]); } }, [left, finished]);
  /* Zeit-Aufgabe (Halten, Pause): Vorlauf-Signale und automatisches Ende */
  const lastTick = useRef<number | null>(null);
  useEffect(() => {
    if (timerLeft == null || !task || paused) return;
    if (timerLeft !== lastTick.current) {
      lastTick.current = timerLeft;
      if (leadIn > 0 && soundOn()) playSignal("tick");
      if (amt > 0 && timerLeft === amt && soundOn()) playSignal("go");
      if (timerLeft > 0 && timerLeft <= 3 && leadIn === 0 && soundOn()) playSignal("tick");
    }
    if (timerLeft === 0) { lastTick.current = null; complete(amt); }
  }, [timerLeft]);

  const update = (p: Partial<PlayState>) => setState({ ...state, ...p });
  const announce = (tk: PlayTask | undefined) => {
    if (!tk) return;
    const e = tk.exId ? gById(tk.exId) : undefined;
    if (tk.kind === "pause") { say(t("Joker! Eine Minute Pause.")); return; }
    if (tk.kind === "wahl") { say(t("Joker! Du hast die freie Wahl.")); return; }
    if (tk.bonus) { say(t("Joker! Bonus: {x}.", { x: spoken(tk, e) })); return; }
    const w = party ? turnOf(spec, state.idx) : -1;
    if (tk.pasch) say(t("Pasch!"));
    if (tk.card && party && w >= 0) say(`${turnText(party, w)} – ${cardName(tk.card)}: ${spoken(tk, e, amountFor(spec, tk, w))}.`);
    else if (tk.card) say(`${cardName(tk.card)}: ${spoken(tk, e)}.`);
    else if ((tk.dice || tk.seg != null) && party && w >= 0) say(`${turnText(party, w)} – ${spoken(tk, e, amountFor(spec, tk, w))}.`);
    else say(`${tk.round ? `${tk.round}. ` : ""}${spoken(tk, e)}.`);
  };
  const reveal = (guess?: "hoch" | "tief") => {
    if (!task || state.revealed || rolling) return;
    const auto = task.kind === "pause" ? { timerEnd: Date.now() + task.amount * 1000 } : {};
    if (dice || wheel) {
      setRolling(true); vibrate(20); if (soundOn()) playSignal("tick");
      window.setTimeout(() => { setRolling(false); vibrate(30); if (soundOn()) playSignal("switch"); setState({ ...state, revealed: true, ...(task.kind === "pause" ? { timerEnd: Date.now() + task.amount * 1000 } : {}) }); announce(task); }, dice ? 900 : 3050);
      return;
    }
    playCard("flip"); vibrate(25);
    if (guess && prevCard && task.card) {
      const f = hiloFactor(prevCard.rank, task.card.rank, guess);
      update({ revealed: true, ...auto, adj: { ...(state.adj ?? {}), [state.idx]: f } });
      say(f < 1 ? t("Richtig getippt – nur die Hälfte!") : t("Daneben – anderthalbfache Menge!"));
      announce({ ...task, amount: scaled(task.amount, task.unit, f) });
      return;
    }
    update({ revealed: true, ...auto });
    announce(task);
  };
  const startTimer = () => { if (!task || state.timerEnd) return; update({ timerEnd: Date.now() + (amt + 3) * 1000 }); say(t("Bereit – drei, zwei, eins.")); };
  const complete = (amount: number) => {
    if (!task) return;
    const done = task.exId ? { ...state.done, [state.idx]: amount } : { ...state.done, [state.idx]: 0 };
    const next = state.idx + 1;
    vibrate(35); if (soundOn()) playSignal(next >= spec.tasks.length ? "done" : "switch");
    if (next >= spec.tasks.length) {
      setState({ ...state, done, idx: next, pick: undefined, timerEnd: undefined, revealed: false, pausedAt: Date.now() });
      setFinished("fertig"); say(t("Geschafft! Zeit: {t}.", { t: mmss(sec).replace(":", " Minuten ") }));
      return;
    }
    const nt = spec.tasks[next];
    setState({ ...state, done, idx: next, pick: undefined, timerEnd: undefined, revealed: !hidden });
    if (!hidden) announce(nt);
  };
  const main = () => {
    if (finished || !task) return;
    if (paused) { togglePause(); return; }
    if (hidden && !state.revealed) { reveal(); return; }
    if (task.kind === "wahl" && !state.pick) return;
    if (task.unit === "s" && !state.timerEnd) { startTimer(); return; }
    complete(amt);
  };
  const togglePause = () => {
    if (paused) { const d = Date.now() - (state.pausedAt ?? Date.now()); update({ pausedAt: undefined, pausedMs: state.pausedMs + d, timerEnd: state.timerEnd ? state.timerEnd + d : undefined }); setNow(Date.now()); }
    else update({ pausedAt: Date.now() });
  };
  const close = async () => {
    if (finished) { onExit(); return; }
    const any = Object.keys(state.done).length > 0;
    if (!any) { if (await confirm({ title: t("Spiel beenden?"), description: t("Noch nichts erledigt – das Spiel wird verworfen."), confirmLabel: t("Beenden") })) onExit(); return; }
    if (await confirm({ title: t("Vorzeitig beenden?"), description: t("Du kannst das Erledigte trotzdem speichern."), confirmLabel: t("Beenden und auswerten") })) { update({ pausedAt: state.pausedAt ?? Date.now() }); setFinished("abbruch"); }
  };

  const doneCount = Object.keys(state.done).length;
  const total = spec.tasks.length;
  const sums = useMemo(() => totals(spec, state.done, picks.current), [spec, state.done]);
  const board = useMemo(() => scoreboard(spec, state.done, picks.current), [spec, state.done]);
  const nextTasks = hidden ? [] : spec.tasks.slice(state.idx + 1, state.idx + 4);
  const discard = deck ? spec.tasks.slice(Math.max(0, state.idx - 5), state.idx).map((x) => x.card).filter(Boolean).reverse() : [];
  const suitTotals = deck ? SUITS.map((s) => ({ s, n: Object.entries(state.done).reduce((a, [k, v]) => a + (spec.tasks[Number(k)]?.card?.suit === s ? v : 0), 0) })) : [];
  const roundNow = !hidden && task?.round;
  const roundChanged = !hidden && state.idx > 0 && spec.tasks[state.idx - 1]?.round !== task?.round;

  /** Eintrag für den Verlauf (Energie mit Anstrengung gewichtet). */
  const buildSession = (r: number, at: string): GymSession => {
    const minutes = Math.max(1, Math.round(sec / 60));
    const kcal = Math.round(kcalSession({ at: "", title: spec.title, goal: spec.goal, focus: "ganz", minutes, items: [], variant: deck ? "karten" : hidden ? "spiel" : "bench" }, kgBase) * (0.8 + (r - 3) * 0.06) * partyKcalFactor(spec));
    return { ...sessionFor(spec, sec, state.done, picks.current, r, kcal), at };
  };
  buildSessionRef.current = buildSession;
  if (finished) return <><Finish state={state} sec={sec} finished={finished} sums={sums} sessions={sessions.filter((x) => x.at !== state.savedAt)} kgBase={kgBase} rpe={rpe}
    setRpe={(v) => { setRpe(v); if (state.savedAt) { const s2 = buildSession(v, state.savedAt); onPatch(state.savedAt, { rpe: v, kcal: s2.kcal }); } }}
    onDiscard={() => { if (state.savedAt) onRemove(state.savedAt); onExit(); }}
    onExit={onExit} onResume={finished === "abbruch" ? () => { if (state.savedAt) onRemove(state.savedAt); setState({ ...state, savedAt: undefined }); setFinished(null); togglePause(); } : undefined} />
    <Celebration3D open={cheer} onDone={() => setCheer(false)} variant="studio" title={finished === "zeit" ? t("Zeit ist um!") : t("Geschafft!")} subtitle={t("Stark – gleich siehst du deine Auswertung.")} /></>;

  const thumb = exThumb(ex);
  const primary = !task ? null : paused ? { label: t("Weiter"), icon: Play } : rolling ? null : hidden && !state.revealed ? (dice ? { label: t("Würfeln"), icon: Dices } : wheel ? { label: t("Rad drehen"), icon: FerrisWheel } : { label: canGuess ? t("Ohne Tipp aufdecken") : t("Karte aufdecken"), icon: ChevronsDown })
    : task.kind === "wahl" && !state.pick ? null : task.unit === "s" && !state.timerEnd ? { label: task.kind === "pause" ? t("Erholung starten") : t("Start"), icon: Timer }
      : task.unit === "s" ? { label: task.kind === "pause" ? t("Erholung beenden") : t("Fertig"), icon: Check } : { label: deck ? t("Erledigt · nächste Karte") : dice ? t("Erledigt · weiterwürfeln") : wheel ? t("Erledigt · weiterdrehen") : t("Erledigt"), icon: Check };

  const turnPill = party ? (
    <p className="flex items-center gap-2 rounded-full border border-line bg-sunken px-3.5 py-1.5 text-sm font-semibold" aria-live="polite">
      {who >= 0 && <span className="size-2.5 rounded-full" style={{ background: PLAYER_COLORS[who % PLAYER_COLORS.length] }} aria-hidden="true" />}
      {who >= 0 ? turnText(party, who) : t("Alle zusammen")}
    </p>
  ) : null;
  const unitLabel = (u: PlayTask["unit"]) => (u === "Wdh." ? t("Wdh.") : u);
  const legend = spec.segments ?? [];

  return createPortal(
    <section className="mv-train mv-player dark fixed inset-0 z-[60] flex h-[100dvh] flex-col bg-background text-foreground" aria-label={deck ? t("Kartenspiel läuft") : dice ? t("Würfel-Workout läuft") : wheel ? t("Glücksrad läuft") : t("Workout auf Zeit läuft")}>
      <Keys onMain={main} onClose={() => void close()} />
      <header className="flex items-center gap-2 border-b border-line px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <Button variant="ghost" size="icon" className="size-11" onClick={() => void close()} aria-label={t("Spiel beenden")}><X aria-hidden="true" /></Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{spec.title}</p>
          <p className="text-xs tabular-nums text-foreground/75" aria-live="polite">{deck ? t("Karte {a} von {b}", { a: Math.min(total, state.idx + 1), b: total }) : dice ? t("Wurf {a} von {b}", { a: Math.min(total, state.idx + 1), b: total }) : wheel ? t("Drehung {a} von {b}", { a: Math.min(total, state.idx + 1), b: total }) : t("Aufgabe {a} von {b}", { a: Math.min(total, state.idx + 1), b: total })}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-2xl font-semibold tabular-nums" aria-label={t("Zeit {t}", { t: mmss(sec) })}>{mmss(sec)}</p>
          {left != null && <p className={cn("text-[11px] tabular-nums", left < 60 ? "font-semibold text-[var(--mv-warn)]" : "text-foreground/70")}>{t("noch {t}", { t: mmss(left) })}</p>}
        </div>
        <Button variant="outline" size="icon" className="size-11" onClick={togglePause} aria-pressed={paused} aria-label={paused ? t("Weiter") : t("Pause")}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</Button>
      </header>
      <div className="h-1 bg-track" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount} aria-label={t("Fortschritt")}>
        <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${(doneCount / Math.max(1, total)) * 100}%` }} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-4">
        {deck && task?.card ? (
          <div className="flex w-full max-w-md md:max-w-lg flex-col items-center gap-3">
            {turnPill}
            {/* Stapel links, aktuelle Karte groß */}
            <div className="relative w-[min(72vw,19rem)] md:w-[min(44dvh,24rem)]">
              {total - state.idx > 1 && <CardBack className="absolute left-2 top-2 aspect-[5/7] w-full opacity-60" />}
              {total - state.idx > 2 && <CardBack className="absolute left-1 top-1 aspect-[5/7] w-full opacity-80" />}
              <button type="button" onClick={state.revealed ? undefined : () => reveal()} disabled={state.revealed} aria-label={state.revealed ? cardName(task.card) : t("Karte aufdecken")}
                className="relative block w-full rounded-[0.9rem] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:cursor-default">
                <FlipCard key={task.card.id} card={task.card} up={state.revealed} className="aspect-[5/7] w-full" backLabel={t("Verdeckte Karte – antippen zum Aufdecken")}>
                  <span className="absolute inset-x-3 bottom-8 top-9 flex flex-col items-center justify-center gap-1.5 text-center sm:gap-2" aria-live="polite">
                    {task.kind === "pause" ? (
                      <><span className="text-6xl text-[#6d28d9]" aria-hidden="true">★</span><span className="text-2xl font-bold">{t("Joker")}</span><span className="text-base font-semibold">{t("60 s Pause")}</span></>
                    ) : task.kind === "wahl" && !state.pick ? (
                      <><span className="text-6xl text-[#6d28d9]" aria-hidden="true">★</span><span className="text-2xl font-bold">{t("Joker")}</span><span className="text-sm font-semibold">{t("Freie Wahl – such dir unten eine Farbe aus.")}</span></>
                    ) : (
                      <>
                        {thumb ? <img src={thumb} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" draggable={false} />
                          : <span className="text-[4.5rem] leading-none" style={{ color: cardInk(task.card) }} aria-hidden="true">{cardSymbol(task.card)}</span>}
                        <span className="text-4xl font-bold tabular-nums leading-none">{shownAmount}<span className="ml-1 text-base font-semibold">{task.unit === "Wdh." ? t("Wdh.") : task.unit}</span></span>
                        <span className="text-base font-semibold leading-tight">{gName(ex)}</span>
                        {party && who < 0 && party.players.some((p) => p.f !== 1) && (
                          <span className="text-xs font-semibold tabular-nums text-black/70">{party.players.map((_, i) => `${playerName(party, i)} ${amountFor(spec, task, i)}`).join(" · ")}</span>
                        )}
                        {task.kg ? <span className="rounded-full bg-black/8 px-2 py-0.5 text-xs font-semibold">{t("{kg} kg", { kg: String(task.kg).replace(".", getLang() === "en" ? "." : ",") })}</span> : null}
                        {task.bonus && <span className="rounded-full bg-[#6d28d9] px-2 py-0.5 text-[11px] font-semibold text-white">{t("Bonus")}</span>}
                        {adjF !== 1 && <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold text-white", adjF < 1 ? "bg-[#15803d]" : "bg-[#c2410c]")}>{adjF < 1 ? t("Richtig getippt · halbe Menge") : t("Daneben · 1,5-fache Menge")}</span>}
                      </>
                    )}
                  </span>
                </FlipCard>
              </button>
            </div>
            {canGuess && prevCard && (
              <div className="w-full space-y-2" role="group" aria-label={t("Höher oder tiefer?")}>
                <p className="flex items-center justify-center gap-2 text-sm font-semibold">{t("Vorige Karte")} <MiniCard card={prevCard} className="w-7" /> {t("– höher oder tiefer?")}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-12 rounded-2xl text-base" onClick={() => reveal("hoch")}><ArrowUp aria-hidden="true" />{t("Höher")}</Button>
                  <Button variant="outline" className="h-12 rounded-2xl text-base" onClick={() => reveal("tief")}><ArrowDown aria-hidden="true" />{t("Tiefer")}</Button>
                </div>
              </div>
            )}
            {!state.revealed && <p className="text-center text-sm text-foreground/80">{t("Noch {n} Karten im Stapel.", { n: total - state.idx })}</p>}
            {state.revealed && nextName && <p className="text-center text-sm text-foreground/80">{t("Danach: {name}", { name: nextName })}</p>}
          </div>
        ) : (dice || wheel) && task ? (
          <div className="flex w-full max-w-md md:max-w-lg flex-col items-center gap-4">
            {turnPill}
            {dice ? <DicePair a={state.revealed ? task.dice?.[0] : undefined} b={state.revealed ? task.dice?.[1] : undefined} rolling={rolling} />
              : <Wheel segs={legend} target={task.seg} spinning={rolling} hit={state.revealed ? task.seg : undefined} />}
            {state.revealed ? (
              task.kind === "pause" ? (
                <div className="text-center" aria-live="polite"><p className="text-3xl font-bold">{t("Pause")}</p><p className="text-sm text-foreground/80">{dice ? t("Pasch – 30 Sekunden durchatmen.") : t("30 Sekunden durchatmen.")}</p></div>
              ) : task.kind === "wahl" && !state.pick ? (
                <p className="text-center text-lg font-semibold" aria-live="polite">{t("Joker – such dir unten eine Übung aus.")}</p>
              ) : ex ? (
                <div className="w-full rounded-3xl border border-line bg-sunken/70 p-3" aria-live="polite">
                  <div className="flex items-center gap-3">
                    <ExercisePhoto ex={ex} compact className="aspect-[4/3] w-32 shrink-0 rounded-2xl md:w-48" />
                    <div className="min-w-0">
                      <p className="text-4xl font-bold tabular-nums leading-none">{shownAmount}<span className="ml-1 text-base font-semibold">{unitLabel(task.unit)}</span></p>
                      <p className="mt-1 text-lg font-semibold leading-tight">{gName(ex)}</p>
                      {dice && task.dice && legend[task.dice[0] - 1] && <p className="text-xs tabular-nums text-foreground/75">{t("{b} Augen × {p}", { b: task.dice[1], p: legend[task.dice[0] - 1].amount ?? 1 })}{task.pasch && task.bonus ? " × 2" : ""}</p>}
                      <span className="mt-1 flex flex-wrap gap-1">
                        {task.kg ? <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-semibold">{t("{kg} kg", { kg: String(task.kg).replace(".", getLang() === "en" ? "." : ",") })}</span> : null}
                        {task.pasch && <span className="rounded-full bg-[#6d28d9] px-2 py-0.5 text-[11px] font-semibold text-white">{task.bonus ? t("Pasch · doppelt") : t("Pasch · alle machen mit")}</span>}
                      </span>
                    </div>
                  </div>
                  {party && who < 0 && party.players.some((p) => p.f !== 1) && (
                    <p className="mt-2 text-xs font-semibold tabular-nums text-foreground/75">{party.players.map((_, i) => `${playerName(party, i)} ${amountFor(spec, { ...task, amount: amt }, i)}`).join(" · ")}</p>
                  )}
                </div>
              ) : null
            ) : !rolling && (
              <div className="w-full rounded-2xl border border-line bg-sunken/60 p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground/70">{dice ? t("Würfel 1 = Übung · Würfel 2 = Menge") : t("Die Felder")}</p>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {(dice ? legend.map((s, k) => ({ s, k })) : legend.map((s, k) => ({ s, k })).filter(({ s }) => s.kind === "work")).map(({ s, k }, i) => (
                    <li key={k} className="flex items-center gap-2 text-sm">
                      {dice ? <Die value={k + 1} tone="accent" className="w-6 shrink-0" /> : <span className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground/10 text-xs font-bold">{i + 1}</span>}
                      <span className="min-w-0 flex-1 truncate">{gName(gById(s.exId ?? ""))}</span>
                      <span className="shrink-0 text-xs tabular-nums text-foreground/75">{dice ? t("{n} {u} je Auge", { n: s.amount ?? 1, u: unitLabel(s.unit ?? "Wdh.") }) : `${s.amount ?? 10} ${unitLabel(s.unit ?? "Wdh.")}`}</span>
                    </li>
                  ))}
                </ul>
                {wheel && <p className="mt-2 text-xs text-foreground/75">{t("⏸ = 30 s Pause · ★ = Joker: Übung frei wählen")}</p>}
              </div>
            )}
          </div>
        ) : task && ex ? (
          <div className="flex w-full max-w-md md:max-w-lg flex-col gap-3">
            {roundNow && <p className={cn("text-center text-sm font-semibold uppercase tracking-[0.16em]", roundChanged ? "text-primary" : "text-foreground/75")}>{roundNow}</p>}
            <ExercisePhoto ex={ex} motion className="aspect-[4/3] w-full rounded-3xl" />
            <div className="text-center">
              <p className="text-5xl font-bold tabular-nums">{task.amount}<span className="ml-1.5 text-xl font-semibold">{task.unit === "Wdh." ? t("Wdh.") : task.unit}</span></p>
              <p className="mt-1 text-xl font-semibold">{gName(ex)}</p>
            </div>
          </div>
        ) : null}

        {/* Freie Wahl (Joker) */}
        {hidden && task?.kind === "wahl" && state.revealed && !state.pick && (
          <div className="mt-3 grid w-full max-w-md md:max-w-lg grid-cols-2 gap-2" role="group" aria-label={deck ? t("Farbe wählen") : t("Übung wählen")}>
            {(spec.choices ?? []).map((c) => (
              <button key={c.card?.id} type="button" onClick={() => { update({ pick: c }); announce(c); }}
                className="mv-press flex min-h-14 items-center gap-2 rounded-2xl border border-line bg-sunken px-3 text-left focus-visible:outline-2 focus-visible:outline-ring">
                {c.card ? <span className="text-2xl" style={{ color: cardInk(c.card) }} aria-hidden="true">{SUIT_SYMBOL[c.card.suit as keyof typeof SUIT_SYMBOL]}</span>
                  : gById(c.exId ?? "") ? <ExercisePhoto ex={gById(c.exId ?? "")!} compact className="aspect-[4/3] w-12 shrink-0 rounded-lg" /> : null}
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{gName(gById(c.exId ?? ""))}</span><span className="text-xs text-foreground/75">{unitText(c)}</span></span>
              </button>
            ))}
          </div>
        )}

        <CountdownOverlay seconds={timerLeft == null || paused ? null : leadIn > 0 ? leadIn : timerLeft} />
        {/* Zeit-Aufgabe */}
        {task && task.unit === "s" && (state.revealed || !hidden) && (task.kind !== "wahl" || state.pick) && (
          <div className="mt-4 text-center" aria-live="polite">
            {timerLeft != null ? (
              <p className="font-mono text-6xl font-semibold tabular-nums">{leadIn > 0 ? leadIn : mmss(timerLeft)}</p>
            ) : <p className="text-sm text-foreground/80">{task.kind === "pause" ? t("Die Pause läuft gleich los.") : t("Start drücken – nach 3 Sekunden läuft die Zeit.")}</p>}
            {leadIn > 0 && <p className="text-sm text-foreground/80">{t("Gleich geht’s los …")}</p>}
          </div>
        )}

        {/* Als Nächstes (Workouts auf Zeit) */}
        {nextTasks.length > 0 && (
          <ol className="mt-4 w-full max-w-md md:max-w-lg space-y-1.5" aria-label={t("Als Nächstes")}>
            {nextTasks.map((x, k) => (
              <li key={k} className="flex items-center gap-3 rounded-xl border border-line bg-sunken/70 px-3 py-2 text-sm">
                <span className="w-16 shrink-0 font-semibold tabular-nums">{unitText(x)}</span>
                <span className="min-w-0 flex-1 truncate">{gName(gById(x.exId ?? ""))}</span>
                {x.round !== task?.round && <span className="shrink-0 text-[11px] text-foreground/70">{x.round}</span>}
              </li>
            ))}
          </ol>
        )}

        {/* Abgelegte Karten und Summen je Farbe bzw. Punktestand */}
        {hidden && (deck || party) && (
          <div className="mt-4 w-full max-w-md md:max-w-lg space-y-2">
            {discard.length > 0 && (
              <div className="flex items-center gap-2" aria-label={t("Zuletzt aufgedeckt")}>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground/70">{t("Abgelegt")}</span>
                <span className="flex gap-1">{discard.map((c) => c && <MiniCard key={c.id} card={c} />)}</span>
              </div>
            )}
            {party ? (
              <ul className="grid gap-1.5 text-center" style={{ gridTemplateColumns: `repeat(${party.players.length}, minmax(0, 1fr))` }} aria-label={t("Punktestand")}>
                {board.map((b) => (
                  <li key={b.i} className={cn("rounded-xl border px-1.5 py-1.5", who === b.i ? "border-primary bg-primary/10" : "border-line bg-sunken/70")}>
                    <span className="flex items-center justify-center gap-1.5 text-xs font-semibold"><span className="size-2 shrink-0 rounded-full" style={{ background: PLAYER_COLORS[b.i % PLAYER_COLORS.length] }} aria-hidden="true" /><span className="truncate">{b.name}</span></span>
                    <span className="block text-sm font-semibold tabular-nums">{deck ? tn(b.cards, "{n} Karte", "{n} Karten") : tn(b.cards, "{n} Aufgabe", "{n} Aufgaben")}</span>
                    <span className="block text-[11px] tabular-nums text-foreground/75">{t("{n} Wdh.", { n: b.reps })}{b.secs ? ` · ${t("{n} s", { n: b.secs })}` : ""}</span>
                  </li>
                ))}
              </ul>
            ) : (
            <ul className="grid grid-cols-4 gap-1.5 text-center" aria-label={t("Wiederholungen je Farbe")}>
              {suitTotals.map(({ s, n }) => (
                <li key={s} className="rounded-xl border border-line bg-sunken/70 px-1 py-1.5">
                  <span className="block text-lg leading-none" style={{ color: s === "herz" || s === "karo" ? "#ff5a63" : undefined }} aria-hidden="true">{SUIT_SYMBOL[s]}</span>
                  <span className="block text-sm font-semibold tabular-nums">{n}</span>
                  <span className="sr-only">{suitName(s)}</span>
                </li>
              ))}
            </ul>
            )}
          </div>
        )}
      </div>

      <footer className="border-t border-line bg-background/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-md md:max-w-lg gap-2">
          {ex && (state.revealed || !hidden) && (
            <Button variant="outline" className="h-14 shrink-0 rounded-2xl px-3" onClick={() => setDetail(ex)} aria-label={t("Übung erklären")}><Info aria-hidden="true" /></Button>
          )}
          {task?.unit === "Wdh." && ex && (state.revealed || !hidden) && !paused && (
            <Button variant="outline" className="h-14 shrink-0 rounded-2xl px-3 text-sm" onClick={() => complete(Math.max(1, Math.round(amt / 2)))}>
              {t("Halb")}
            </Button>
          )}
          {primary && (
            <Button className="mv-cta h-14 flex-1 rounded-2xl text-lg" onClick={main}><span className="mv-shine" aria-hidden="true" /><primary.icon aria-hidden="true" />{primary.label}</Button>
          )}
        </div>
      </footer>
      <ExerciseDetail ex={detail} open={!!detail} onOpenChange={(v) => { if (!v) setDetail(null); }} />
    </section>,
    document.body,
  );
}

function Finish({ state, sec, finished, sums, sessions, kgBase, rpe, setRpe, onDiscard, onExit, onResume }: {
  state: PlayState; sec: number; finished: "fertig" | "zeit" | "abbruch"; sums: ReturnType<typeof totals>; sessions: GymSession[]; kgBase: number;
  rpe: number; setRpe: (v: number) => void; onDiscard: () => void; onExit: () => void; onResume?: () => void;
}) {
  const confirm = useConfirm();
  const { spec } = state;
  const deck = spec.kind === "deck";
  const done = Object.keys(state.done).length;
  const complete = done >= spec.tasks.length;
  const bench = !deck ? benchById(spec.id) : undefined;
  const best = useMemo(() => (deck
    ? sessions.filter((s) => s.game?.kind === "deck" && s.game.id === spec.id && s.game.complete).reduce<number | null>((a, s) => (a == null || s.game!.sec < a ? s.game!.sec : a), null)
    : benchBest(spec.id, spec.scale ?? 1, sessions)?.sec ?? null), [deck, sessions, spec.id, spec.scale]);
  const pb = complete && (best == null || sec < best);
  const grade = bench && complete ? benchGrade(bench, spec.scale ?? 1, sec) : null;
  const minutes = Math.max(1, Math.round(sec / 60));
  const kcal = Math.round(kcalSession({ at: "", title: spec.title, goal: spec.goal, focus: "ganz", minutes, items: [], variant: deck ? "karten" : spec.kind === "bench" ? "bench" : "spiel" }, kgBase) * (0.8 + (rpe - 3) * 0.06) * partyKcalFactor(spec));
  const saved = !!state.savedAt;
  const party = spec.party;
  const board = useMemo(() => scoreboard(spec, state.done), [spec, state.done]);
  const hardest = party?.mode === "abwechselnd" && board.length ? [...board].sort((a, b) => b.reps + b.secs / 3 - (a.reps + a.secs / 3))[0] : undefined;
  useEffect(() => { if (complete) vibrate([100, 60, 100, 60, 200]); }, [complete]);
  const scope = useShortcutScope("taskend");
  useAppShortcut("escape", onExit, { scope, description: t("Schließen") });
  useBackClose(true, onExit);
  return createPortal(
    <section className="mv-train dark fixed inset-0 z-[60] flex h-[100dvh] flex-col overflow-y-auto bg-background px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] text-foreground" aria-labelledby="tp-end-h">
      <div className="mx-auto w-full max-w-lg space-y-4">
        <div className="text-center">
          <Trophy className="mx-auto size-10 text-primary" aria-hidden="true" />
          <h2 id="tp-end-h" className="mt-2 text-2xl font-semibold tracking-tight">{finished === "zeit" ? t("Zeit ist um!") : complete ? t("Geschafft!") : t("Vorzeitig beendet")}</h2>
          <p className="text-sm text-foreground/80">{spec.title}</p>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Zeit")}</dt><dd className="font-mono text-xl font-semibold tabular-nums">{mmss(sec)}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{deck ? t("Karten") : t("Aufgaben")}</dt><dd className="text-xl font-semibold tabular-nums">{done}/{spec.tasks.length}</dd></div>
          <div className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[11px] text-foreground/75">{t("Energie")}</dt><dd className="text-xl font-semibold tabular-nums">≈ {kcal}<span className="ml-0.5 text-xs font-medium">kcal</span></dd></div>
        </dl>
        {(pb || grade) && (
          <p className="flex items-center justify-center gap-2 rounded-xl border border-primary/50 bg-primary/10 px-3 py-2 text-sm font-semibold">
            <Trophy className="size-4 text-primary" aria-hidden="true" />
            {pb ? (best == null ? t("Erste Zeit gesetzt – die nächste Runde zählt gegen diese.") : t("Neue Bestzeit! Vorher {t}.", { t: mmss(best) })) : null}
            {grade && !pb ? t(grade === "stark" ? "Starke Zeit." : grade === "gut" ? "Gute Zeit." : "Geschafft – nächstes Mal schneller.") : null}
          </p>
        )}
        {!pb && best != null && complete && <p className="text-center text-sm text-foreground/80">{t("Bestzeit: {t}", { t: mmss(best) })}</p>}
        {party && (
          <div>
            <h3 className="mb-1.5 text-sm font-semibold">{t("Punktestand")}</h3>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {board.map((b) => (
                <li key={b.i} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: PLAYER_COLORS[b.i % PLAYER_COLORS.length] }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-medium">{b.name}</span>
                  <span className="shrink-0 tabular-nums text-foreground/80">{deck ? tn(b.cards, "{n} Karte", "{n} Karten") : tn(b.cards, "{n} Aufgabe", "{n} Aufgaben")} · {t("{n} Wdh.", { n: b.reps })}{b.secs ? ` · ${t("{n} s", { n: b.secs })}` : ""}</span>
                </li>
              ))}
            </ul>
            {hardest && hardest.reps > 0 && <p className="mt-1.5 flex items-center gap-1.5 text-sm"><Trophy className="size-4 text-primary" aria-hidden="true" />{deck ? t("Härteste Karten: {name}", { name: hardest.name }) : t("Am meisten geschafft: {name}", { name: hardest.name })}</p>}
          </div>
        )}
        <div>
          <h3 className="mb-1.5 text-sm font-semibold">{party ? t("Dein Anteil") : t("Gesamt")}</h3>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {sums.map((x) => (
              <li key={`${x.exId}${x.unit}`} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 truncate">{gName(gById(x.exId))}</span>
                <span className="shrink-0 font-semibold tabular-nums">{x.unit === "s" ? t("{n} s", { n: x.amount }) : x.unit === "m" ? t("{n} m", { n: x.amount }) : t("{n} Wdh.", { n: x.amount })}{x.kg ? ` · ${x.kg} kg` : ""}</span>
              </li>
            ))}
            {!sums.length && <li className="px-3 py-2 text-sm text-foreground/75">{t("Noch nichts erledigt.")}</li>}
          </ul>
        </div>
        <RpeScale label={t("Wie anstrengend war es? (1–10)")} value={rpe} onChange={setRpe} />
        <p className="text-[11px] text-foreground/65">{t("Energie geschätzt aus Dauer, Trainingsart und Anstrengung (MET-Methode, ±20 %). Im Tagebuch zählen die Karten als Ersatz-Sätze à etwa 15 Wiederholungen.")}{party ? ` ${t("Gespeichert wird nur dein Anteil.")}` : ""}</p>
        <p role="status" className={cn("flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium", saved ? "border-emerald-400/40 bg-emerald-500/10" : "border-line bg-sunken")}>
          {saved ? <><Check className="size-4 text-emerald-300" aria-hidden="true" />{t("Gespeichert – im Fortschritt sichtbar")}</> : t("Noch nichts erledigt – es wird nichts gespeichert.")}
        </p>
        <div className="grid gap-2">
          <Button className="h-12 w-full text-base" onClick={onExit}><Check aria-hidden="true" />{t("Fertig")}</Button>
          <div className="flex gap-2">
            {onResume && <Button variant="outline" className="h-11 flex-1" onClick={onResume}><RotateCcw aria-hidden="true" />{t("Weiterspielen")}</Button>}
            {saved && <Button variant="ghost" className="h-11 flex-1" onClick={() => void (async () => { if (await confirm({ title: t("Ergebnis verwerfen?"), description: t("Erledigte Aufgaben und Werte werden nicht gespeichert."), confirmLabel: t("Verwerfen") })) onDiscard(); })()}>{t("Verwerfen")}</Button>}
          </div>
        </div>
        <p className="text-center text-xs text-foreground/70">{tn(done, "{n} Aufgabe erledigt", "{n} Aufgaben erledigt")}</p>
      </div>
    </section>,
    document.body,
  );
}
