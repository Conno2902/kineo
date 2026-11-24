// Monatsrückblick als Story (Welle 9): Vollbild, Folien mit Fortschrittsbalken, läuft von selbst (antippen blättert,
// gedrückt halten pausiert). Erste Folie: das Monats-Mosaik – jeder aktive Tag als eigenes Bewegungs-Bild.
// Am Ende: als Bild teilen/sichern (1080 × 1920). Bei „Bewegung reduzieren“ kein Auto-Weiter und keine Animation.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Download, Flame, Clock3, Pause, Play, Share2, Sparkles, Trophy, X } from "lucide-react";
import { ModalShortcutBoundary, useAppShortcut, useModalShortcutScope } from "@/components/shortcut-provider";
import { MuscleMap } from "@/components/training/exercise-visual";
import { useBackClose } from "@/lib/back-close";
import { prefersReduced } from "@/lib/motion";
import { activeMonths, daypartOf, daypartType, defaultMonth, markMonthSeen, monthRecap, prevLine, recapText, weekdayName, type DayTile, type MonthRecap, type RecapEntry } from "@/lib/month-recap";
import { buildSignature, drawSignature, REGION_HUE, type SigModel } from "@/lib/signature";
import { volumeLike } from "@/lib/volume-fun";
import { gById, MUSCLE_LABEL } from "@/data/gym";
import type { GymSession } from "@/lib/gym-gen";
import { getLang, locale, regionLabel, t, tn } from "@/i18n";

const SLIDE_MS = 6500;
const num = (n: number) => n.toLocaleString(locale());
const gLabel = (id: string) => { const g = gById(id); return g ? (getLang() === "en" ? g.en : g.de) : id; };

/* ───────── Mosaik: Kalender (Mo–So) mit dem Bild jedes aktiven Tages ───────── */
interface MosaicGeom { cols: number; rows: number; lead: number; cell: number; gap: number }
function geom(r: MonthRecap, width: number): MosaicGeom {
  const lead = (new Date(r.y, r.m, 1).getDay() + 6) % 7;
  const rows = Math.ceil((lead + r.tiles.length) / 7);
  const gap = Math.max(3, Math.round(width * 0.012));
  const cell = Math.floor((width - gap * 6) / 7);
  return { cols: 7, rows, lead, cell, gap };
}
function drawTile(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tile: DayTile, model: SigModel | null, dark: boolean, fontPx: number) {
  ctx.save();
  const rad = Math.max(4, size * 0.16);
  ctx.beginPath(); ctx.roundRect(x, y, size, size, rad); ctx.clip();
  if (model) { ctx.translate(x, y); drawSignature(ctx, size, size, model, 1); ctx.translate(-x, -y); }
  else { ctx.fillStyle = dark ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.06)"; ctx.fillRect(x, y, size, size); }
  ctx.restore();
  ctx.save();
  ctx.font = `600 ${fontPx}px 'Geist Variable', system-ui, sans-serif`;
  ctx.fillStyle = model ? "rgba(255,255,255,.92)" : "rgba(255,255,255,.32)";
  ctx.textBaseline = "top";
  ctx.fillText(String(tile.d), x + size * 0.1, y + size * 0.08);
  ctx.restore();
}

function MonthMosaic({ r, models, width }: { r: MonthRecap; models: (SigModel | null)[]; width: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const g = geom(r, width);
  const height = g.rows * g.cell + (g.rows - 1) * g.gap;
  useEffect(() => {
    /* reine Anzeige-Fläche (als „non-drawing“ markiert): hier werden nur die Tagesbilder gemalt */
    const all = document.querySelectorAll<HTMLCanvasElement>('canvas[data-aether-canvas-purpose="non-drawing"]');
    let at = -1; all.forEach((c, k) => { if (box.current?.contains(c)) at = k; });
    const cv = all.item(at); if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(width * dpr); cv.height = Math.round(height * dpr);
    const ctx = cv.getContext("2d"); if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const pos = (k: number) => { const c = (g.lead + k) % 7, row = Math.floor((g.lead + k) / 7); return [c * (g.cell + g.gap), row * (g.cell + g.gap)] as const; };
    const font = Math.max(8, Math.round(g.cell * 0.2));
    if (prefersReduced()) { r.tiles.forEach((tile, k) => { const [x, y] = pos(k); drawTile(ctx, x, y, g.cell, tile, models[k], true, font); }); return; }
    /* Tag für Tag erscheinen lassen – jedes Bild wird nur einmal gemalt */
    let raf = 0, k = 0; const t0 = performance.now();
    const step = (now: number) => {
      const upto = Math.min(r.tiles.length, Math.floor((now - t0) / 55) + 1);
      for (; k < upto; k++) { const [x, y] = pos(k); drawTile(ctx, x, y, g.cell, r.tiles[k], models[k], true, font); }
      if (k < r.tiles.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [r, models, width, height, g.cell, g.gap, g.lead]);
  const active = r.tiles.filter((x) => x.n > 0).length;
  return (
    <span ref={box} className="mv-ms-mosaic block" style={{ width, height }}>
      <canvas data-aether-canvas-purpose="non-drawing" role="img" style={{ width, height }} className="block size-full"
        aria-label={t("Monats-Mosaik: {n} aktive Tage, jedes Bild steht für einen Tag", { n: active })} />
    </span>
  );
}

/* ───────── Tagesuhr: 24 Strahlen, Länge = Aktivität zu dieser Stunde ───────── */
const DP_HUE: Record<string, number> = { frueh: 45, vormittag: 190, mittag: 150, nachmittag: 265, abend: 330 };
function DayClock({ hours, size = 220 }: { hours: number[]; size?: number }) {
  const max = Math.max(1, ...hours), c = size / 2, r0 = size * 0.17, r1 = size * 0.46;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="mv-ms-clock" aria-hidden="true">
      <circle cx={c} cy={c} r={r0 - 6} fill="none" stroke="rgba(255,255,255,.18)" />
      {hours.map((n, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2, len = n ? r0 + (r1 - r0) * (0.18 + 0.82 * (n / max)) : r0 + 3;
        return <line key={h} x1={c + Math.cos(a) * r0} y1={c + Math.sin(a) * r0} x2={c + Math.cos(a) * len} y2={c + Math.sin(a) * len}
          stroke={n ? `hsl(${DP_HUE[daypartOf(h)]} 90% 66%)` : "rgba(255,255,255,.16)"} strokeWidth={size * 0.028} strokeLinecap="round" style={{ ["--k" as string]: h }} />;
      })}
      {[0, 6, 12, 18].map((h) => { const a = (h / 24) * Math.PI * 2 - Math.PI / 2; return <text key={h} x={c + Math.cos(a) * (r0 - 16)} y={c + Math.sin(a) * (r0 - 16) + 4} textAnchor="middle" fontSize={size * 0.05} fill="rgba(255,255,255,.6)">{h}</text>; })}
    </svg>
  );
}

/* ───────── Export als Story-Bild (1080 × 1920) ───────── */
async function storyPng(box: HTMLElement, r: MonthRecap, models: (SigModel | null)[]): Promise<Blob> {
  const all = document.querySelectorAll<HTMLCanvasElement>('canvas[data-aether-canvas-purpose="non-drawing"]');
  let at = -1; all.forEach((c, k) => { if (box.contains(c) && c.hidden) at = k; });
  const cv = all.item(at); if (!cv) throw new Error("Export canvas missing");
  const W = 1080, Hh = 1920; cv.width = W; cv.height = Hh;
  const ctx = cv.getContext("2d"); if (!ctx) throw new Error("Canvas 2D unavailable");
  const bg = ctx.createLinearGradient(0, 0, 0, Hh); bg.addColorStop(0, "#14102a"); bg.addColorStop(0.55, "#090a14"); bg.addColorStop(1, "#05060b");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, Hh);
  const glow = ctx.createRadialGradient(W * 0.8, 260, 0, W * 0.8, 260, 640); glow.addColorStop(0, "rgba(124,108,255,.35)"); glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, Hh);
  ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "600 38px 'Geist Variable', system-ui, sans-serif"; ctx.fillText(t("MEIN MONAT").toUpperCase(), 80, 170);
  ctx.fillStyle = "#fff"; ctx.font = "700 104px 'Geist Variable', system-ui, sans-serif"; ctx.fillText(r.label, 80, 290, W - 160);
  const g = geom(r, W - 160);
  const pos = (k: number) => { const c = (g.lead + k) % 7, row = Math.floor((g.lead + k) / 7); return [80 + c * (g.cell + g.gap), 380 + row * (g.cell + g.gap)] as const; };
  r.tiles.forEach((tile, k) => { const [x, y] = pos(k); drawTile(ctx, x, y, g.cell, tile, models[k], true, Math.round(g.cell * 0.18)); });
  let y = 380 + g.rows * (g.cell + g.gap) + 90;
  const stat = (big: string, small: string) => {
    ctx.fillStyle = "#fff"; ctx.font = "700 88px 'Geist Variable', system-ui, sans-serif"; ctx.fillText(big, 80, y);
    const w = ctx.measureText(big).width;
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = "500 40px 'Geist Variable', system-ui, sans-serif"; ctx.fillText(small, 80 + w + 24, y - 6, W - 200 - w);
    y += 120;
  };
  stat(num(r.activeDays), t("aktive Tage"));
  stat(num(r.totalMinutes), t("Minuten Bewegung"));
  if (r.buero.count) stat(num(r.buero.count), t("Bewegungspausen"));
  if (r.studio.count) stat(num(r.studio.count), r.studio.prs.length ? t("Workouts · {n} Bestleistungen", { n: r.studio.prs.length }) : t("Workouts"));
  ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.font = "600 44px 'Geist Variable', system-ui, sans-serif"; ctx.fillText("KINEO", 80, Hh - 110);
  ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.font = "400 32px 'Geist Variable', system-ui, sans-serif"; ctx.fillText(t("Bewegung, die bleibt."), 80, Hh - 62);
  const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
  cv.width = 1; cv.height = 1;
  if (!blob) throw new Error("PNG export failed");
  return blob;
}

/* ───────── Folien ───────── */
interface Slide { key: string; hue: number; eyebrow: string; body: React.ReactNode }

function slidesOf(r: MonthRecap, models: (SigModel | null)[], width: number): Slide[] {
  const out: Slide[] = [];
  out.push({ key: "intro", hue: 265, eyebrow: r.partial ? t("{m} bis heute", { m: r.monthName }) : t("Dein {m}", { m: r.monthName }), body: (
    <>
      <MonthMosaic r={r} models={models} width={width} />
      <p className="mt-5 text-6xl font-semibold tracking-tight tabular-nums">{num(r.activeDays)}</p>
      <p className="text-lg font-medium">{tn(r.activeDays, "aktiver Tag", "aktive Tage")}</p>
      <p className="mt-1 text-sm text-white/75">{t("{n} Minuten Bewegung – jedes Bild ist ein Tag.", { n: num(r.totalMinutes) })}</p>
    </>
  ) });
  if (r.buero.count) {
    const top = r.buero.regions.slice(0, 4), max = Math.max(1, ...top.map((x) => x.secs));
    out.push({ key: "buero", hue: 190, eyebrow: t("Im Büro"), body: (
      <>
        <p className="text-7xl font-semibold tracking-tight tabular-nums">{num(r.buero.count)}</p>
        <p className="text-lg font-medium">{tn(r.buero.count, "Bewegungspause", "Bewegungspausen")}</p>
        <p className="mt-1 text-sm text-white/75">{t("{min} Minuten · an {a} von {w} Arbeitstagen", { min: num(r.buero.minutes), a: r.buero.workdaysActive, w: r.buero.workdays })}</p>
        <ul className="mt-6 w-full max-w-xs space-y-2 text-left" aria-label={t("Am meisten bewegt")}>
          {top.map((x, k) => (
            <li key={x.r} className="text-sm">
              <span className="flex justify-between"><span className="font-medium">{regionLabel(x.r)}</span><span className="tabular-nums text-white/70">{Math.round(x.secs / 60)} {t("Min")}</span></span>
              <span className="mt-1 block h-2 overflow-hidden rounded-full bg-white/10"><span className="mv-ms-bar block h-full rounded-full" style={{ width: `${(x.secs / max) * 100}%`, background: `hsl(${REGION_HUE[x.r]} 85% 62%)`, ["--k" as string]: k }} /></span>
            </li>
          ))}
        </ul>
      </>
    ) });
  }
  if (r.studio.count) {
    const maxM = Math.max(1, ...r.studio.muscles.map((x) => x.sets));
    const like = volumeLike(r.studio.volume);
    out.push({ key: "studio", hue: 20, eyebrow: t("Im Studio"), body: (
      <>
        <p className="text-7xl font-semibold tracking-tight tabular-nums">{num(r.studio.count)}</p>
        <p className="text-lg font-medium">{tn(r.studio.count, "Workout", "Workouts")}</p>
        <p className="mt-1 text-sm text-white/75">{t("{s} Arbeitssätze · {min} Minuten", { s: num(r.studio.sets), min: num(r.studio.minutes) })}</p>
        {r.studio.volume > 0 && <p className="mt-3 text-base font-semibold">{t("{kg} kg bewegt", { kg: num(r.studio.volume) })}{like ? <span className="block text-sm font-normal text-white/75">{like}</span> : null}</p>}
        {r.studio.muscles.length > 0 && <div className="mt-4 w-full max-w-[260px]"><MuscleMap muscles={[]} className="w-full text-white" heat={Object.fromEntries(r.studio.muscles.map((x) => [x.m, x.sets / maxM]))}
          label={t("Muskelkarte des Monats: am meisten {m}", { m: MUSCLE_LABEL[r.studio.muscles[0].m][getLang() === "en" ? 1 : 0] })} /></div>}
      </>
    ) });
  }
  if (r.daypart) {
    out.push({ key: "rhythmus", hue: DP_HUE[r.daypart], eyebrow: t("Dein Rhythmus"), body: (
      <>
        <DayClock hours={r.hours} size={Math.min(240, width)} />
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.18em] text-white/70">{t("Du bist")}</p>
        <p className="text-3xl font-semibold tracking-tight">{daypartType(r.daypart)}</p>
        {r.bestWeekday != null && <p className="mt-2 text-sm text-white/80">{t("Lieblingstag: {d}", { d: weekdayName(r.bestWeekday) })}</p>}
      </>
    ) });
  }
  const hl: { icon: typeof Flame; big: string; line: string }[] = [];
  if (r.streak >= 2) hl.push({ icon: Flame, big: num(r.streak), line: t("Arbeitstage in Folge – deine längste Serie") });
  if (r.bestDay && r.bestDay.minutes > 0) hl.push({ icon: CalendarDays, big: r.bestDay.date.toLocaleDateString(locale(), { day: "numeric", month: "numeric" }), line: t("Dein stärkster Tag: {n} Minuten", { n: r.bestDay.minutes }) });
  if (r.newEx > 0) hl.push({ icon: Sparkles, big: num(r.newEx), line: tn(r.newEx, "Übung zum ersten Mal gemacht", "Übungen zum ersten Mal gemacht") });
  if (hl.length || r.studio.prs.length) {
    out.push({ key: "highlights", hue: 45, eyebrow: t("Highlights"), body: (
      <>
        <ul className="w-full max-w-xs space-y-3 text-left">
          {hl.map((h) => (
            <li key={h.line} className="mv-ms-hl flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[.06] px-3 py-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10" aria-hidden="true"><h.icon className="size-5" /></span>
              <span className="min-w-0"><span className="block text-2xl font-semibold tabular-nums leading-tight">{h.big}</span><span className="block text-xs text-white/75">{h.line}</span></span>
            </li>
          ))}
        </ul>
        {r.studio.prs.length > 0 && (
          <div className="mt-4 w-full max-w-xs text-left">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#ffd36b]"><Trophy className="size-3.5" aria-hidden="true" />{tn(r.studio.prs.length, "{n} neue Bestleistung", "{n} neue Bestleistungen")}</p>
            <ul className="mt-1.5 space-y-1 text-sm">
              {r.studio.prs.slice(0, 3).map((p) => <li key={p.exId} className="flex justify-between gap-2"><span className="truncate">{gLabel(p.exId)}</span><span className="shrink-0 tabular-nums text-white/80">{String(p.kg).replace(".", ",")} kg × {p.reps} · +{Math.max(1, Math.round(p.gain * 100))} %</span></li>)}
            </ul>
          </div>
        )}
      </>
    ) });
  }
  return out;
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

export function MonthStory({ history, sessions, onClose, start }: { history: RecapEntry[]; sessions: GymSession[]; onClose: () => void; start?: [number, number] }) {
  const months = useMemo(() => activeMonths(history, sessions), [history, sessions]);
  const [ym, setYm] = useState<[number, number]>(() => start ?? defaultMonth(history, sessions));
  const r = useMemo(() => monthRecap(history, sessions, ym[0], ym[1]), [history, sessions, ym]);
  const models = useMemo(() => r.tiles.map((x) => (x.sig ? buildSignature(x.sig) : null)), [r]);
  const reduced = prefersReduced();
  const [vw, setVw] = useState(() => (typeof window === "undefined" ? 360 : window.innerWidth));
  useEffect(() => { const h = () => setVw(window.innerWidth); window.addEventListener("resize", h); return () => window.removeEventListener("resize", h); }, []);
  const width = Math.max(220, Math.min(340, vw - 64));
  const body = useMemo(() => slidesOf(r, models, width), [r, models, width]);
  const card = useRef<HTMLDivElement>(null);
  /* Fokus in den Rückblick, beim Schließen zurück zum Auslöser; angesehenen Monat merken (Hinweis verschwindet) */
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    return () => { prev?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (!r.partial) markMonthSeen(r.y, r.m); }, [r.partial, r.y, r.m]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [paused, setPaused] = useState(false);
  const save = async () => {
    const box = card.current; if (!box) return;
    setBusy(true); setMsg(""); setPaused(true);
    try {
      const blob = await storyPng(box, r, models);
      const file = `kineo-monat-${r.y}-${String(r.m + 1).padStart(2, "0")}.png`;
      const f = new File([blob], file, { type: "image/png" });
      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [f] })) {
        try { await navigator.share({ files: [f], title: t("Mein Monat mit Kineo"), text: recapText(r) }); setMsg(t("Geteilt.")); return; }
        catch (err) { if (err instanceof DOMException && err.name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setMsg(t("Bild gespeichert."));
    } catch { setMsg(t("Das Bild konnte nicht erstellt werden.")); }
    finally { setBusy(false); }
  };
  const outro: Slide = { key: "outro", hue: 150, eyebrow: t("Das war dein {m}", { m: r.monthName }), body: (
    <>
      <Sparkles className="mx-auto size-14" aria-hidden="true" />
      <p className="mt-3 text-2xl font-semibold tracking-tight">{r.total ? t("Jede Pause zählt – weiter so.") : t("Noch ruhig in diesem Monat – die erste Pause wartet.")}</p>
      {prevLine(r) && <p className="mt-2 text-sm text-white/80">{prevLine(r)}</p>}
      {r.total > 0 && (
        <div className="mt-6 flex flex-wrap justify-center gap-2" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <button type="button" className="mv-cta inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0b0b14] disabled:opacity-60" disabled={busy} onClick={() => void save()}>
            {typeof navigator !== "undefined" && typeof navigator.share === "function" ? <Share2 className="size-4" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
            {typeof navigator !== "undefined" && typeof navigator.share === "function" ? t("Als Bild teilen") : t("Als Bild sichern")}
          </button>
          <button type="button" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold" onClick={onClose}>{t("Fertig")}</button>
        </div>
      )}
      {msg && <p className="mt-2 text-xs text-white/75" role="status">{msg}</p>}
    </>
  ) };
  const slides = [...body, outro];
  const last = slides.length - 1;
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const stopped = paused || hold || reduced;
  const go = useCallback((k: number) => setI(Math.max(0, Math.min(last, k))), [last]);
  /* Auto-Weiter mit Restzeit, damit Pausieren nicht von vorn beginnt */
  const acc = useRef<{ i: number; ms: number }>({ i: -1, ms: 0 });
  useEffect(() => {
    if (acc.current.i !== i) acc.current = { i, ms: 0 };
    if (stopped || i >= last) return;
    const t0 = performance.now();
    const id = window.setTimeout(() => go(i + 1), Math.max(200, SLIDE_MS - acc.current.ms));
    return () => { window.clearTimeout(id); if (acc.current.i === i) acc.current.ms += performance.now() - t0; };
  }, [i, stopped, last, go]);
  useEffect(() => {
    const h = () => { if (document.hidden) setPaused(true); };
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, []);
  const down = useRef<{ x: number; t: number } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => { down.current = { x: e.clientX, t: Date.now() }; setHold(true); };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d0 = down.current; down.current = null; setHold(false);
    if (!d0 || Date.now() - d0.t > 280) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? i - 1 : i + 1);
  };
  const s = slides[i];
  const mIdx = months.findIndex(([y, m]) => y === ym[0] && m === ym[1]);
  const older = mIdx >= 0 && mIdx < months.length - 1 ? months[mIdx + 1] : null;
  const newer = mIdx > 0 ? months[mIdx - 1] : null;
  return createPortal(
    <ModalShortcutBoundary active name="month-story">
      <Keys onNext={() => go(i + 1)} onPrev={() => go(i - 1)} onPause={() => setPaused((p) => !p)} onClose={onClose} />
      <div role="dialog" aria-modal="true" aria-label={t("Monatsrückblick {m}", { m: r.label })} ref={card} tabIndex={-1}
        className="mv-ms fixed inset-0 z-[100] flex justify-center overflow-hidden bg-[#06070d] text-white outline-none" style={{ ["--ms-hue" as string]: s.hue }}>
        <span className="mv-ms-glow" aria-hidden="true" />
        <div className="relative flex h-full w-full max-w-[440px] flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(.75rem+env(safe-area-inset-top))]">
          <div className="flex gap-1.5" aria-hidden="true">
            {slides.map((x, k) => (
              <div key={x.key} className="mv-story-bar h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <span key={`${k}-${i}-${ym.join("-")}`} className="block h-full bg-white"
                  style={k === i && i !== last && !reduced ? { animationDuration: `${SLIDE_MS}ms`, animationPlayState: stopped ? "paused" : "running" } : { animation: "none", transform: k <= i ? "scaleX(1)" : "scaleX(0)" }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-1">
            <button type="button" className="grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10 disabled:opacity-30" disabled={!older} onClick={() => { if (older) { setYm(older); setI(0); } }} aria-label={t("Vorheriger Monat")}><ChevronLeft className="size-5" aria-hidden="true" /></button>
            <p className="min-w-0 flex-1 truncate text-center text-sm font-semibold">{r.label}</p>
            <button type="button" className="grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10 disabled:opacity-30" disabled={!newer} onClick={() => { if (newer) { setYm(newer); setI(0); } }} aria-label={t("Nächster Monat")}><ChevronRight className="size-5" aria-hidden="true" /></button>
            {!reduced && <button type="button" className="grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10" onClick={() => setPaused((p) => !p)} aria-label={paused ? t("Weiter abspielen") : t("Anhalten")}>{paused ? <Play className="size-5" aria-hidden="true" /> : <Pause className="size-5" aria-hidden="true" />}</button>}
            <button type="button" className="grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10" onClick={onClose} aria-label={t("Schließen")}><X className="size-5" aria-hidden="true" /></button>
          </div>
          <div className="relative min-h-0 flex-1 select-none" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { down.current = null; setHold(false); }} onPointerLeave={() => { if (down.current) { down.current = null; setHold(false); } }}>
            <div key={`${s.key}-${ym.join("-")}`} className="mv-story-slide mv-ms-slide flex h-full flex-col items-center justify-center overflow-y-auto py-4 text-center"
              role="group" aria-roledescription={t("Folie")} aria-label={t("{a} von {b}: {e}", { a: i + 1, b: slides.length, e: s.eyebrow })}>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.24em] text-white/70">{s.eyebrow}</p>
              {s.body}
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-white/60" aria-hidden="true">
            <span className="flex items-center gap-1"><Clock3 className="size-3.5" />{i + 1}/{slides.length}</span>
            <span>{t("Antippen: weiter · halten: anhalten")}</span>
          </div>
        </div>
        <canvas data-aether-canvas-purpose="non-drawing" width={1} height={1} hidden aria-hidden="true" />
      </div>
    </ModalShortcutBoundary>,
    document.body,
  );
}
