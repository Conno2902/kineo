// Programm-Abschluss als Story (Welle 11): Geschafft · Vorher/Nachher (Befindens-Radar verwandelt sich) · Wissen ·
// Wie geht's weiter. Gleiche Bedienung wie der Monatsrückblick: antippen blättert, halten pausiert, Pfeiltasten, Escape.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import { createPortal } from "react-dom";
import { ArrowRight, CalendarCheck, Clock3, Lightbulb, Pause, Play, Sparkles, Trophy, X } from "lucide-react";
import { ModalShortcutBoundary, useAppShortcut, useModalShortcutScope } from "@/components/shortcut-provider";
import { Radar, RadarLegend } from "@/components/checkin";
import { useBackClose } from "@/lib/back-close";
import { prefersReduced } from "@/lib/motion";
import { DIMS, DIM_LABEL, DIM_PROGRAM, PROGRAM_DIMS, delta, loadCheckins, pairFor, topGain, weakest } from "@/data/checkin";
import { BITES, BITE_KIND_LABEL, seenBites } from "@/data/knowledge";
import { PROGRAMS, type ProgramRun } from "@/data/programs";
import { locale, t } from "@/i18n";
import { cn } from "@/lib/utils";

const SLIDE_MS = 7000;
interface Slide { key: string; hue: number; eyebrow: string; body: React.ReactNode }
const sign = (x: number) => (x > 0 ? `+${x}` : String(x));
const day = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "long" });

/** Zahl zählt hoch (ohne Bewegung sofort) */
function Count({ to, ms = 1200 }: { to: number; ms?: number }) {
  const [v, setV] = useState(() => (prefersReduced() ? to : 0));
  useEffect(() => {
    if (prefersReduced()) { setV(to); return; }
    let raf = 0; const t0 = performance.now();
    const step = (now: number) => { const k = Math.min(1, (now - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <span className="tabular-nums">{v.toLocaleString(locale())}</span>;
}

function Keys({ onNext, onPrev, onPause, onClose }: { onNext: () => void; onPrev: () => void; onPause: () => void; onClose: () => void }) {
  const scope = useModalShortcutScope();
  useAppShortcut("arrowright", onNext, { scope, description: t("Nächste Folie") });
  useAppShortcut("arrowleft", onPrev, { scope, description: t("Vorige Folie") });
  useAppShortcut("space", onPause, { scope, preventDefault: true, description: t("Pause oder weiter") });
  useAppShortcut("escape", onClose, { scope, description: t("Schließen") });
  useBackClose(true, onClose);
  return null;
}

export function ProgramStory({ run, history, onClose, onProgram }: {
  run: ProgramRun; history: { at: string; minutes: number; completed: boolean }[]; onClose: () => void; onProgram: (id: string) => void;
}) {
  const pg = PROGRAMS.find((x) => x.id === run.id);
  const reduced = prefersReduced();
  const data = useMemo(() => {
    const s = Date.parse(run.start), e = Date.parse(run.end) + 60_000;
    const inWin = history.filter((h) => h.completed && Date.parse(h.at) >= s && Date.parse(h.at) <= e);
    const minutes = inWin.reduce((a, h) => a + (h.minutes || 0), 0);
    const weeks = Math.max(1, Math.round((e - s) / (7 * 864e5)));
    const list = loadCheckins();
    const pair = pairFor(list, run.start, run.end);
    const seen = seenBites();
    const bites = BITES.filter((b) => seen[b.id] && Date.parse(seen[b.id]) >= s && Date.parse(seen[b.id]) <= e);
    return { pauses: inWin.length, minutes, weeks, pair, bites };
  }, [run, history]);
  const { before, after } = data.pair;
  const focus = PROGRAM_DIMS[run.id] ?? [];
  const gain = before && after ? topGain(before.v, after.v, focus) : null;
  const nextId = after ? DIM_PROGRAM[weakest(after.v)] : undefined;
  const next = PROGRAMS.find((x) => x.id === (nextId && nextId !== run.id ? nextId : PROGRAMS.find((p) => p.id !== run.id)?.id));
  const title = pg ? t(pg.title) : run.id;

  const slides: Slide[] = [
    { key: "geschafft", hue: 38, eyebrow: t("Programm geschafft"), body: (
      <>
        <span className="mv-ps-trophy grid size-20 place-items-center rounded-3xl" style={{ background: pg?.glow }} aria-hidden="true"><Trophy className="size-10 text-white" /></span>
        <p className="mt-5 text-3xl font-semibold tracking-tight">{title}</p>
        <p className="mt-1 text-sm text-white/75">{t("{a} bis {b}", { a: day(run.start), b: day(run.end) })}</p>
        <ul className="mt-6 grid w-full max-w-xs grid-cols-3 gap-2 text-center">
          {[[run.sessions.length, t("Einheiten")], [data.weeks, t("Wochen")], [data.minutes, t("Minuten")]].map(([n, l], k) => (
            <li key={String(l)} className="mv-ms-hl rounded-2xl border border-white/15 bg-white/[.06] px-2 py-3" style={{ animationDelay: `${k * 120}ms` }}>
              <span className="block text-2xl font-semibold"><Count to={Number(n)} /></span><span className="block text-[11px] text-white/75">{l}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-white/65">{t("Minuten: alle Bewegungspausen in diesem Zeitraum")}</p>
      </>
    ) },
    { key: "befinden", hue: 200, eyebrow: t("Vorher · Nachher"), body: before && after ? (
      <>
        <div className="text-white"><Radar now={after.v} before={before.v} morph size={250} label={t("Befindens-Radar: vorher und nachher")} /></div>
        <RadarLegend beforeLabel={day(before.at)} nowLabel={day(after.at)} />
        <p className="mt-3 text-xl font-semibold tracking-tight">{gain ? t("{dim}: {x}", { dim: t(DIM_LABEL[gain.dim]), x: sign(gain.d) }) : t("Stabil geblieben")}</p>
        <ul className="mt-2 w-full max-w-xs space-y-1 text-left text-sm">
          {DIMS.map((d) => { const dd = delta(before.v, after.v)[d]; return (
            <li key={d} className={cn("flex justify-between gap-2 rounded-lg px-2 py-0.5", focus.includes(d) && "bg-white/10")}>
              <span>{t(DIM_LABEL[d])}{focus.includes(d) ? ` · ${t("Fokus")}` : ""}</span><span className="tabular-nums text-white/85">{before.v[d]} → {after.v[d]} <span className={cn("font-semibold", dd > 0 ? "text-[#7cf5b0]" : dd < 0 ? "text-[#ffc27a]" : "text-white/60")}>{dd ? sign(dd) : "±0"}</span></span>
            </li>
          ); })}
        </ul>
        <p className="mt-3 text-[11px] text-white/60">{t("Deine eigene Einschätzung – kein Messwert.")}</p>
      </>
    ) : (
      <>
        <div className="text-white/80"><Radar now={after?.v ?? before?.v} size={210} sweep={!!(after ?? before)} label={t("Befindens-Radar")} /></div>
        <p className="mt-4 max-w-xs text-sm text-white/85">{before ? t("Für den Vergleich fehlt ein Eintrag gegen Ende des Programms.") : t("Ohne Ausgangswert gibt es diesmal kein Vorher/Nachher – beim nächsten Programm fragt Kineo zum Start danach.")}</p>
      </>
    ) },
    ...(data.bites.length ? [{ key: "wissen", hue: 290, eyebrow: t("Dein Wissen"), body: (
      <>
        <Lightbulb className="mx-auto size-12" aria-hidden="true" />
        <p className="mt-3 text-2xl font-semibold tracking-tight">{t("{n} Wissenshappen entdeckt", { n: data.bites.length })}</p>
        <ul className="mt-4 w-full max-w-xs space-y-2 text-left">
          {data.bites.slice(-2).map((b) => (
            <li key={b.id} className="mv-ms-hl rounded-2xl border border-white/15 bg-white/[.06] p-3 text-sm leading-snug">
              {t(b.text)}<span className="mt-1 block text-[11px] text-white/65">{t(BITE_KIND_LABEL[b.kind])} · {t(b.src)}</span>
            </li>
          ))}
        </ul>
      </>
    ) } satisfies Slide] : []),
  ];
  const outro: Slide = { key: "weiter", hue: 150, eyebrow: t("Wie geht's weiter?"), body: (
    <>
      <Sparkles className="mx-auto size-12" aria-hidden="true" />
      <p className="mt-3 text-2xl font-semibold tracking-tight">{t("Dranbleiben lohnt sich – kurze Pausen wirken, wenn sie bleiben.")}</p>
      {next && <p className="mt-2 max-w-xs text-sm text-white/80">{after && nextId === next.id ? t("Am meisten gefordert ist gerade {dim} – dazu passt „{p}“.", { dim: t(DIM_LABEL[weakest(after.v)]), p: t(next.title) }) : t("Als Nächstes passt zum Beispiel „{p}“.", { p: t(next.title) })}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-2" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
        {next && <button type="button" className="mv-cta inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0b0b14]" onClick={() => onProgram(next.id)}><CalendarCheck className="size-4" aria-hidden="true" />{t("„{p}“ ansehen", { p: t(next.title) })}<ArrowRight className="size-4" aria-hidden="true" /></button>}
        <button type="button" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold" onClick={onClose}>{t("Fertig")}</button>
      </div>
    </>
  ) };
  const all = [...slides, outro];
  const last = all.length - 1;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const stopped = paused || hold || reduced;
  const go = useCallback((k: number) => setI(Math.max(0, Math.min(last, k))), [last]);
  const acc = useRef<{ i: number; ms: number }>({ i: -1, ms: 0 });
  useEffect(() => {
    if (acc.current.i !== i) acc.current = { i, ms: 0 };
    if (stopped || i >= last) return;
    const t0 = performance.now();
    const id = window.setTimeout(() => go(i + 1), Math.max(200, SLIDE_MS - acc.current.ms));
    return () => { window.clearTimeout(id); if (acc.current.i === i) acc.current.ms += performance.now() - t0; };
  }, [i, stopped, last, go]);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    return () => { prev?.focus?.({ preventScroll: true }); };
  }, []);
  const down = useRef<{ x: number; t: number } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => { down.current = { x: e.clientX, t: Date.now() }; setHold(true); };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d0 = down.current; down.current = null; setHold(false);
    if (!d0 || Date.now() - d0.t > 280) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? i - 1 : i + 1);
  };
  const s = all[i];
  return createPortal(
    <ModalShortcutBoundary active name="program-story">
      <Keys onNext={() => go(i + 1)} onPrev={() => go(i - 1)} onPause={() => setPaused((p) => !p)} onClose={onClose} />
      <div role="dialog" aria-modal="true" aria-label={t("Programm-Abschluss: {p}", { p: title })} ref={card} tabIndex={-1}
        className="mv-ms mv-ps dark fixed inset-0 z-[100] flex justify-center overflow-hidden bg-[#06070d] text-white outline-none" style={{ ["--ms-hue" as string]: s.hue }}>
        <span className="mv-ms-glow" aria-hidden="true" />
        <div className="relative flex h-full w-full max-w-[440px] flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(.75rem+env(safe-area-inset-top))]">
          <div className="flex gap-1.5" aria-hidden="true">
            {all.map((x, k) => (
              <div key={x.key} className="mv-story-bar h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <span key={`${k}-${i}`} className="block h-full bg-white"
                  style={k === i && i !== last && !reduced ? { animationDuration: `${SLIDE_MS}ms`, animationPlayState: stopped ? "paused" : "running" } : { animation: "none", transform: k <= i ? "scaleX(1)" : "scaleX(0)" }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-1">
            <p className="min-w-0 flex-1 truncate pl-1 text-sm font-semibold">{title}</p>
            {!reduced && <button type="button" className="grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10" onClick={() => setPaused((p) => !p)} aria-label={paused ? t("Weiter abspielen") : t("Anhalten")}>{paused ? <Play className="size-5" aria-hidden="true" /> : <Pause className="size-5" aria-hidden="true" />}</button>}
            <button type="button" className="grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10" onClick={onClose} aria-label={t("Schließen")}><X className="size-5" aria-hidden="true" /></button>
          </div>
          <div className="relative min-h-0 flex-1 select-none" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { down.current = null; setHold(false); }} onPointerLeave={() => { if (down.current) { down.current = null; setHold(false); } }}>
            <div key={s.key} className="mv-story-slide mv-ms-slide flex h-full flex-col items-center justify-center overflow-y-auto py-4 text-center"
              role="group" aria-roledescription={t("Folie")} aria-label={t("{a} von {b}: {e}", { a: i + 1, b: all.length, e: s.eyebrow })}>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.24em] text-white/70">{s.eyebrow}</p>
              {s.body}
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-white/60" aria-hidden="true">
            <span className="flex items-center gap-1"><Clock3 className="size-3.5" />{i + 1}/{all.length}</span>
            <span>{t("Antippen: weiter · halten: anhalten")}</span>
          </div>
        </div>
      </div>
    </ModalShortcutBoundary>,
    document.body,
  );
}
