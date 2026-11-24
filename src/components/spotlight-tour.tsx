// Geführte Touren mit Spotlight: hebt echte Bedienelemente hervor und erklärt sie Schritt für Schritt.
import type React from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity, BookOpen, CalendarClock, Command, Compass, Dumbbell, Flame, Heart, ListChecks, Navigation, PartyPopper, Rocket, Sparkles, Target, Timer, TrendingUp, UserRound, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppShortcut, useShortcutScope } from "@/components/shortcut-provider";
import { useBackClose } from "@/lib/back-close";
import { BrandMark } from "@/components/brand-logo";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { openChapter } from "@/lib/chapter";

export type TourTab = "heute" | "uebungen" | "planen" | "fortschritt" | "training" | "profil";
export type TourId = "app" | TourTab | "player";
interface Step { target?: string; tab?: TourTab; /** Kapitel öffnen, z. B. "fs:jahr" */ chapter?: string; icon: typeof Zap; title: string; text: string }

/** Ziele über stabile Selektoren (data-tour, ids, aria-labelledby) – unabhängig von der Sprache. */
export const TOURS: Record<TourId, { title: string; steps: Step[] }> = {
  app: { title: "Willkommen", steps: [
    { icon: Sparkles, title: "Willkommen bei {brand}", text: "Bewegungspausen für den Arbeitstag und Workouts fürs Studio – in einer App. In einer Minute zeigen wir dir, wo du was findest." },
    { target: ".mv-mainnav", icon: Navigation, title: "Deine Bereiche", text: "Im Büro: Heute, Übungen, Planen und Fortschritt. Im Studio dieselbe Logik fürs Training. Das Profil teilen sich beide." },
    { target: 'button[aria-describedby="quick-desc"]', tab: "heute", icon: Zap, title: "Sofort los mit „Jetzt“", text: "Ein Tipp startet eine 3-Minuten-Pause – passend zu dem, was du diese Woche noch nicht bewegt hast." },
    { target: '[data-tour="hero"]', tab: "heute", icon: Timer, title: "Deine Sitzzeit", text: "Der Ring zeigt, wie lange du schon ohne Bewegung bist. Ab 45 Minuten wird er orange, ab 60 rot." },
    { target: '[data-tour="rings"]', tab: "heute", icon: Target, title: "Tagesringe", text: "Pausen, Puls-Snacks und aktive Minuten füllen sich über den Tag. Tippe einen Ring an, um mehr zu erfahren." },
    { target: '[data-tour="mode"]', icon: Dumbbell, title: "Büro oder Studio", text: "Ein Tipp wechselt die Welt: Büro für Bewegungspausen am Arbeitstag, Studio für Workouts mit Coach, Satz-Logger und Analyse. Kineo merkt sich, wo du zuletzt warst." },
    { target: '[data-tour="tour-btn"]', icon: Compass, title: "Touren für jeden Bereich", text: "Über diesen Knopf startest du jederzeit eine kurze Tour für den Bereich, in dem du gerade bist." },
    { target: '[data-tour="palette"]', icon: Command, title: "Schneller mit der Tastatur", text: "Strg/⌘ + K öffnet die Befehlspalette – für jede Übung, jeden Bereich und jede Einstellung." },
    { icon: PartyPopper, title: "Bereit!", text: "Starte mit einer kurzen Pause oder schau dich in Ruhe um. Viel Spaß mit {brand}!" },
  ] },
  heute: { title: "Heute", steps: [
    { target: '[data-tour="hero"]', icon: Timer, title: "Sitzzeit und Start", text: "Hier siehst du, wie lange du ohne Bewegung warst. Darunter startest du eine 3-Minuten-Pause oder einen Puls-Snack." },
    { target: '[data-tour="rings"]', icon: Target, title: "Tagesringe", text: "Drei Ringe für Pausen, Puls-Snacks und aktive Minuten. Ringe antippen zeigt, wofür sie stehen." },
    { target: '[data-tour="gym-status"]', icon: Dumbbell, title: "Studio-Woche", text: "Aufklappen zeigt, welche Muskeln sich noch erholen, deine Block-Woche und das nächste Studio-Training. Antippen öffnet den Trainingsbereich." },
    { target: '[data-tour="week-cell"]', icon: Flame, title: "Woche und Serie", text: "Unter den Ringen: Fortschritt zum Wochenziel und wie viele Arbeitstage du in Folge aktiv warst." },
    { target: '[data-tour="gap-cell"]', icon: CalendarClock, title: "Nächste Pause", text: "Wann die nächste Pause dran ist – mit Outlook-Kalender die nächste freie Lücke. Antippen öffnet deine Tageslinie." },
    { target: 'section[aria-labelledby="qs-h"]', icon: Zap, title: "Schnellstart", text: "Fertige Pausen für typische Situationen – aufklappen und zur Seite wischen. Eigene Pausen erscheinen hier auch. Es ist immer nur eine Karte offen, Kineo merkt sich welche." },
    { target: 'section[aria-labelledby="pr-h"]', icon: Rocket, title: "Programme", text: "Mehrwöchige Programme, die sich automatisch steigern – etwa für Nacken oder Rücken. Läuft eins, steht die nächste Pause oben unter Heute." },
    { target: 'section[aria-labelledby="own-h"]', icon: Activity, title: "Eigene Pause", text: "Aufklappen, wenn du selbst wählen willst: 3D-Vorschau, Ablauf und Dauer, Fokus, Position und Intensität. Sonst reicht der große Knopf oben." },
  ] },
  uebungen: { title: "Übungen", steps: [
    { target: 'section[aria-labelledby="lib-h"] > :first-child', icon: ListChecks, title: "Suchen und filtern", text: "Finde Übungen nach Körperbereich, Position oder Hilfsmittel. Mit dem Herz merkst du dir Favoriten." },
    { target: '[data-tour="lib-by"]', icon: Sparkles, title: "Wobei soll es helfen?", text: "Umschalten auf Alltagssituationen – etwa langes Sitzen, Tippen & Maus oder Stress. Jede Karte zeigt, was die Übung bewirkt." },
    { target: 'section[aria-labelledby="lib-h"] > :last-child', icon: BookOpen, title: "Übung im Detail", text: "3D-Ansicht, Schritt-für-Schritt-Anleitung, Atmung und typische Fehler. Leichtere und schwerere Varianten sind verlinkt." },
    { icon: Heart, title: "Eigene Pausen", text: "Stelle aus deinen Lieblingsübungen eine eigene Abfolge zusammen – sie erscheint danach im Schnellstart." },
  ] },
  planen: { title: "Planen", steps: [
    { target: '[data-tour="pl-day"]', chapter: "bp:heute", icon: Timer, title: "Dein Tag als Linie", text: "Erledigte und geplante Pausen, Termine, Mittag und „Jetzt“ – der farbige Abschnitt zeigt, wie lange du schon sitzt." },
    { target: '[data-tour="pl-week"]', chapter: "bp:woche", icon: CalendarClock, title: "Deine Arbeitswoche", text: "Montag bis Freitag mit Terminen und Pausen. Ein Tag antippen zeigt ihn unten im Detail." },
    { target: '[data-tour="pl-agenda"]', chapter: "bp:woche", icon: Target, title: "Tagesansicht", text: "Termine sind schraffiert, freie Lücken gestrichelt. Tippe in eine Lücke, um dort selbst eine Pause zu planen." },
    { target: '[data-tour="pl-controls"]', chapter: "bp:woche", icon: ListChecks, title: "Vorschläge, eigene Pausen, Länge", text: "Wähle, ob Vorschläge, eigene Pausen oder beides gelten – und wie lang eine Pause sein soll." },
    { target: '[data-tour="pl-bulk"]', chapter: "bp:woche", icon: Rocket, title: "Mit Outlook verbinden", text: "Trägt alle Pausen der Woche als private Termine ein – mit Erinnerung, auch auf dem Handy." },
  ] },
  fortschritt: { title: "Fortschritt", steps: [
    { target: '[data-tour="fs-story"]', icon: Sparkles, title: "Wochenrückblick", text: "Deine Woche als animierte Story – auch zum Speichern in Teams oder per Mail." },
    { target: '[data-tour="fs-month"]', icon: Sparkles, title: "Monatsrückblick", text: "Dein Monat als Story: jeder aktive Tag als eigenes Bild, dein Rhythmus, Highlights – zum Teilen als Bild." },
    { target: '[data-tour="fs-insight"]', chapter: "fs:woche", icon: Activity, title: "Wochen-Einblick", text: "Was gut lief und welcher Bereich zu kurz kam – mit passender Pause zum direkten Start." },
    { target: '[data-tour="fs-befinden"]', chapter: "fs:woche", icon: Activity, title: "Dein Befinden", text: "Einmal pro Woche in 10 Sekunden: Nacken, Rücken, Hände, Augen und Energie. Das Radar zeigt, was sich verändert – deine Einschätzung, kein Messwert." },
    { target: '[data-tour="fs-body"]', chapter: "fs:woche", icon: Target, title: "Körperbereiche", text: "Welche Bereiche du diese Woche bewegt hast. Ziel: möglichst alle." },
    { target: '[data-tour="fs-effect"]', chapter: "fs:woche", icon: TrendingUp, title: "Wirkung und Gewohnheit", text: "Wie du dich nach den Pausen fühlst – und wie weit deine neue Gewohnheit schon ist." },
    { target: '[data-tour="fs-series"]', chapter: "fs:jahr", icon: Flame, title: "Serien und Aktivität", text: "Arbeitstage in Folge und deine letzten 12 Wochen auf einen Blick." },
    { target: '[data-tour="fs-wissen"]', chapter: "fs:erfolge", icon: BookOpen, title: "Wissensbox", text: "Jeder Wissenshappen aus den Übergängen deiner Pausen landet hier – mit Quelle und ehrlicher Einordnung." },
    { target: '[data-tour="fs-quiz"]', chapter: "fs:erfolge", icon: Sparkles, title: "Quiz „Stimmt das?“", text: "Fünf Aussagen, du entscheidest. Jede Auflösung kommt mit Quelle und landet in deiner Wissensbox." },
  ] },
  training: { title: "Training", steps: [
    { target: ".mv-mainnav", icon: Compass, title: "Vier Bereiche im Studio", text: "Training zum Starten, Plan mit Wochenplan, Coach-Empfehlungen und Terminen, Übungen mit Bibliothek, Fortschritt mit Analyse und Leistungs-Checks." },
    { target: '[data-tour="tr-reco"]', icon: Sparkles, title: "Heute dran", text: "Das nächste Workout aus deinem Wochenplan – angepasst an deine Tagesform. „Workout starten“ – und los. Der Ring zeigt, wie viele Workouts diese Woche geschafft sind." },
    { target: '[data-tour="tr-recovery"]', icon: Activity, title: "Erholungs-Ampel", text: "Welche Muskeln frisch sind und welche sich noch erholen – mit Prozent und Reststunden. Antippen zeigt die Muskelkarte und ein passendes Workout." },
    { target: '[data-tour="tr-ready"]', icon: Activity, title: "Tagesform", text: "Müde? Dann kürzt Kineo Sätze und lässt mehr Reserve. Richtig fit? Volles Programm." },
    { target: '[data-tour="tr-config"]', icon: Sparkles, title: "Eigenes Workout", text: "Ziel antippen – Zeit, Härte und Geräte auf einer Seite, alles vorbelegt. Oder die letzte Einstellung mit einem Tipp wieder erstellen – oder Übungen in der Bibliothek selbst auswählen." },
    { target: '[data-tour="tr-games"]', icon: Flame, title: "Spiele & Challenges", text: "Kartenspiel, Würfel, Glücksrad, Death by … und Workouts auf Zeit – allein oder mit bis zu drei Mitspielern." },
  ] },
  player: { title: "Workout läuft", steps: [
    { target: '[data-tour="tr-progress"]', icon: ListChecks, title: "Immer im Blick", text: "Oben siehst du den Fortschritt aller Übungen und die Zeit. Rechts: Ton & Stimme (wie viel der Coach spricht, welche Stimme, Sprachsteuerung) und der Ablauf." },
    { target: '[data-tour="tr-photo"]', icon: Activity, title: "So geht die Übung", text: "Groß im Bild: Start- und Endposition im Wechsel. Das i-Symbol öffnet Anleitung, Muskelkarte, Scheibenrechner und Geräte-Notiz. In Zirkeln zeigt die schmale Leiste darüber alle Übungen des Blocks – ‹ und › springen von Übung zu Übung. Bei einseitigen Übungen zeigt ein großes „Links“/„Rechts“, welche Seite dran ist; der Coach sagt den Wechsel an." },
    { target: '[data-tour="tr-busy"]', icon: ListChecks, title: "Gerät belegt?", text: "Übung nach hinten schieben oder eine gleichwertige nehmen – sortiert nach deinen Geräten und deinem Verlauf." },
    { target: '[data-tour="tr-sets"]', icon: Dumbbell, title: "Aktueller Satz", text: "+ und − springen auf die Gewichte, die es in deinem Studio gibt. „Letztes Mal“ übernimmt deinen letzten Satz; weicht das Gewicht ab, rechnet der Coach das Wiederholungsziel um. Erledigte Sätze antippen, um sie zu korrigieren – sie bleiben erledigt." },
    { target: '[data-tour="tr-done"]', icon: Zap, title: "Ein großer Knopf", text: "„Satz geschafft“ – danach läuft die Pause im Vollbild. Dort trägst du ein, wie viele noch gegangen wären; der Coach sagt an, was als Nächstes kommt. Oben links (X) beendest du jederzeit." },
  ] },
  profil: { title: "Profil", steps: [
    { target: '[data-tour="pf-toc"]', icon: UserRound, title: "Einstellung suchen", text: "Ein Stichwort genügt, etwa „Stimme“ oder „Design“ – Kineo öffnet den passenden Abschnitt. Darunter klappt jeder Abschnitt auf und zu, der Kurzstatus zeigt, was eingestellt ist." },
    { target: "#prof-me", icon: UserRound, title: "Über dich", text: "Geschlecht, Alter, Größe, Gewicht und Alltag – damit rechnen Kalorien, Normwerte und Pulszonen in Büro und Studio." },
    { target: "#prof-set", icon: Sparkles, title: "Darstellung", text: "Sprache, Motto und Farben je Bereich, 3D-Umgebung und Barrierefreiheit." },
    { target: "#prof-coach", icon: Sparkles, title: "Coach & Ansagen", text: "Eine Stelle für Stimme, Tempo, Gesprächigkeit, Signaltöne und Vibration – gilt für Büro und Studio." },
    { target: "#prof-day", icon: CalendarClock, title: "Mein Arbeitstag", text: "Arbeitstage, Arbeitszeit, Mittagspause, Wochenziel und Wenn-Dann-Pläne." },
    { target: "#prof-data", icon: ListChecks, title: "Daten & Datenschutz", text: "Export, Sicherung, CSV und Löschen – deine Daten bleiben bei dir." },
    { target: "#prof-mobile", icon: Rocket, title: "Smartphone & Verbindungen", text: "Geräte-Sync über OneDrive und den Link aufs Handy." },
  ] },
};

type Rect = { x: number; y: number; w: number; h: number };

export function SpotlightTour({ id, onClose, onShowTab, brand }: { id: TourId | null; onClose: () => void; onShowTab: (tab: TourTab) => void; brand: string }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);
  const [cardH, setCardH] = useState(220);
  const [dock, setDock] = useState<"top" | "bottom">("bottom");
  const cardRef = useRef<HTMLDivElement>(null);
  const tour = id ? TOURS[id] : null;
  const steps = tour?.steps ?? [];
  const step = steps[i];
  useEffect(() => { setI(0); }, [id]);
  /* Bereich wechseln, Ziel suchen, ins Bild scrollen */
  useEffect(() => {
    if (!step) return;
    if (step.tab) onShowTab(step.tab);
    if (step.chapter) { const [n, id] = step.chapter.split(":"); openChapter(n, id); }
    setRect(null);
    let raf = 0; let alive = true;
    let resetMargin: number | undefined;
    let t0 = 0;
    // Ziel suchen – nach einem Bereichswechsel kann es einen Moment dauern, bis der Bereich sichtbar ist
    const visibleTarget = () => {
      if (!step.target) return null;
      for (const e of document.querySelectorAll<HTMLElement>(step.target)) if (e.getBoundingClientRect().width > 0) return e;
      return null;
    };
    const begin = (attempt: number) => {
      const el = visibleTarget();
      if (step.target && !el && attempt < 25) { t0 = window.setTimeout(() => begin(attempt + 1), 80); return; }
      const W = window.innerWidth, H = window.innerHeight;
      if (el) {
        const r = el.getBoundingClientRect();
        if (W < 640) {
          // Mobil: Karte liegt unten – außer das Ziel klebt fest im unteren Bildschirmteil (z. B. Navigationsleiste)
          let fixed = false;
          for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === "fixed") { fixed = true; break; }
          const d = fixed && r.top + r.height / 2 > H / 2 ? "top" : "bottom";
          setDock(d);
          if (!fixed) {
            // Ziel in den Bereich scrollen, den die Karte frei lässt; zu große Bereiche ab ihrem Anfang zeigen
            const ch = cardRef.current?.offsetHeight ?? 220;
            const region = H - ch - 40;
            const top = d === "top" ? ch + 28 : 16;
            el.style.scrollMarginTop = `${r.height < region ? top + (region - r.height) / 2 : top}px`;
            el.scrollIntoView({ block: "start", behavior: "smooth" });
            resetMargin = window.setTimeout(() => { el.style.scrollMarginTop = ""; }, 900);
          }
        } else el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      // Position laufend nachführen – aber nur bei echter Änderung neu zeichnen (sonst 60 Neuberechnungen pro Sekunde → Flimmern auf Tablets)
      let prev = "";
      const track = () => {
        if (!alive) return;
        const r = visibleTarget()?.getBoundingClientRect();
        const next = r && r.width > 0 ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null;
        const ch = cardRef.current?.offsetHeight ?? 0;
        const sig = `${next ? `${next.x},${next.y},${next.w},${next.h}` : "-"}|${window.innerWidth}x${window.innerHeight}|${ch}`;
        if (sig !== prev) {
          prev = sig;
          setRect(next);
          setVw(window.innerWidth);
          setVh(window.innerHeight);
          if (cardRef.current) setCardH(ch);
        }
        raf = window.requestAnimationFrame(track);
      };
      track();
    };
    t0 = window.setTimeout(() => begin(0), step.tab ? 120 : 40);
    return () => { alive = false; window.clearTimeout(t0); window.clearTimeout(resetMargin); window.cancelAnimationFrame(raf); };
  }, [step, onShowTab]);
  useLayoutEffect(() => { cardRef.current?.focus(); }, [i, id]);
  const close = () => { onClose(); setI(0); };
  const next = () => (i < steps.length - 1 ? setI(i + 1) : close());
  const prev = () => setI(Math.max(0, i - 1));
  if (!id || !step) return null;

  const mobile = vw < 640;
  const pad = mobile ? 6 : 8;
  // Sichtbarer Bereich neben der Karte (mobil): das Spotlight wird darauf begrenzt, damit es nie unter der Karte oder außerhalb liegt
  const regTop = mobile && dock === "top" ? cardH + 24 : 4;
  const regBottom = mobile && dock === "bottom" ? vh - cardH - 20 : vh - 4;
  let hole: Rect | null = null;
  let clipped = false;
  if (rect) {
    const x = Math.max(4, rect.x - pad), w = Math.min(rect.w + pad * 2, vw - 8);
    const y0 = rect.y - pad, y1 = rect.y + rect.h + pad;
    const y = Math.max(regTop, y0), yEnd = Math.min(regBottom, y1);
    clipped = y0 < regTop - 2 || y1 > regBottom + 2;
    hole = yEnd - y > 16 ? { x, y, w, h: yEnd - y } : null;
  }
  const cardW = Math.min(360, vw - 24);
  let style: React.CSSProperties;
  if (!hole || mobile) style = mobile
    ? { left: 10, right: 10, maxHeight: "46vh", ...(dock === "top" ? { top: 10 } : { bottom: "calc(10px + env(safe-area-inset-bottom))" }) }
    : { left: `calc(50% - ${cardW / 2}px)`, top: "calc(50% - 140px)", width: cardW };
  else {
    const below = hole.y + hole.h + 14, spaceBelow = vh - below, aboveTop = hole.y - 14;
    const left = Math.min(Math.max(12, hole.x + hole.w / 2 - cardW / 2), vw - cardW - 12);
    if (hole.h > vh * 0.6) style = { left: Math.min(Math.max(12, hole.x + hole.w + 14), vw - cardW - 12), top: Math.max(12, Math.min(vh - 280, hole.y + 20)), width: cardW };
    else style = spaceBelow > 240 ? { left, top: below, width: cardW } : { left, top: Math.max(12, aboveTop - 250), width: cardW };
  }
  const Icon = step.icon;
  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <TourKeys onClose={close} onNext={next} onPrev={prev} />
      {hole ? (
        <div className="mv-spot pointer-events-none fixed rounded-2xl" style={{ left: hole.x, top: hole.y, width: hole.w, height: hole.h }}>
          <span className="mv-spot-ring absolute inset-0 rounded-2xl" />
        </div>
      ) : <div className="fixed inset-0 bg-[oklch(0.12_0.02_260/0.62)] backdrop-blur-[2px]" />}
      <div className="fixed inset-0" onClick={(e) => e.stopPropagation()} />
      <div ref={cardRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" key={`${id}-${i}`}
        className={cn("mv-tour-card fixed z-[71] overflow-y-auto overscroll-contain rounded-3xl border border-line bg-background shadow-2xl outline-none", mobile ? "p-4" : "p-5")} style={style}>
        <span className="pointer-events-none absolute -right-14 -top-16 size-44 rounded-full bg-primary opacity-25 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          {id === "app" && i === 0 ? <BrandMark className="size-11" /> : (
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl sm:size-11 bg-gradient-to-br from-primary to-[var(--mv-accent3)] text-white shadow-lg" aria-hidden="true"><Icon className="size-5" /></span>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground/70">{t(tour!.title)} · {t("Schritt {a} von {b}", { a: i + 1, b: steps.length })}</p>
            <h2 id="tour-title" className="text-lg font-semibold leading-tight tracking-tight">{t(step.title, { brand })}</h2>
          </div>
        </div>
        <p id="tour-text" className="relative mt-2.5 text-sm leading-relaxed text-foreground/85 sm:mt-3 sm:text-[15px]">{t(step.text, { brand })}</p>
        {clipped && hole && <p className="relative mt-2 text-xs font-medium text-primary">{t("Der Bereich ist größer als der Bildschirm – wische, um ihn ganz zu sehen.")}</p>}
        <div className="relative mt-3 h-1 overflow-hidden rounded-full bg-track sm:mt-4" aria-hidden="true">
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${((i + 1) / steps.length) * 100}%` }} />
        </div>
        <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2 sm:mt-4">
          <Button variant="ghost" size="sm" onClick={close}>{t("Überspringen")}</Button>
          <div className="flex gap-2">
            {i > 0 && <Button variant="outline" size="sm" onClick={prev}>{t("Zurück")}</Button>}
            <Button size="sm" className={cn(i === steps.length - 1 && "mv-cta")} onClick={next}>{i === steps.length - 1 ? <><span className="mv-shine" aria-hidden="true" />{t("Los geht’s")}</> : t("Weiter")}</Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Welche Tour passt zum aktuellen Bereich? Im laufenden Training die Player-Tour. */
export function tourForTab(tab: TourTab): TourId {
  if (tab === "training" && document.querySelector('[data-tour="tr-sets"], [data-tour="tr-photo"]')) return "player";
  return tab;
}

function TourKeys({ onClose, onNext, onPrev }: { onClose: () => void; onNext: () => void; onPrev: () => void }) {
  const scope = useShortcutScope("tour");
  useAppShortcut("escape", onClose, { scope, description: t("Tour beenden") });
  useBackClose(true, onClose);
  useAppShortcut("arrowright", onNext, { scope, description: t("Nächster Schritt") });
  useAppShortcut("arrowleft", onPrev, { scope, description: t("Voriger Schritt") });
  return null;
}
