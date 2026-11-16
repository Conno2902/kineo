// Kartenspiel zusammenstellen – geführt in sechs Schritten: Spielweise → Wer & womit → Zeit & Niveau → Karten → Übungen → Dein Deck.
// Zwei Spielweisen: „Wert = Übung“ (jeder Kartenwert eine Übung mit fester Menge) und „Farbe = Übung“ (Wert = Wiederholungen).
// Jede Änderung rechnet den Vorschlag (Übungen, Kartenzahl, Mengen) sofort neu; die Fußleiste zeigt immer den aktuellen Stand.
import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Dumbbell, Layers, Repeat, Scale, Search, Shuffle, Spade, Sparkles, Timer, Users, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eyebrow, Segmented } from "@/components/movelet-ui";
import { ExercisePhoto, exThumb, gName, hasPhoto } from "@/components/training/exercise-visual";
import { CardFace, MiniCard } from "@/components/training/play-card";
import { AmountStepper, ChoiceTile, PartyStep, StepHead, StepRail, SummaryChips, TimeLevelStep, ToolsStep, useParty } from "@/components/training/game-setup";
import { GEQUIP_LABEL, GYM, PATTERN_LABEL, gById, type GEquip, type GymEx } from "@/data/gym";
import type { Tag } from "@/data/movelet";
import {
  DECK_TOOLS, RANKS, SUITS, SUIT_SYMBOL, deckOk, deckScience, defaultDeck, estimate, fitMult, fitRankPlan, fullSet, perDefault, points, proposeDeck, rankAmount,
  partyOf, rankLabel, rankName, suggestExtra, suggestPlan, suggestRankPlan, suitName, kgHint, taskFor,
  type Card, type DeckConfig, type DeckMode, type Rank, type RankPlan, type Suit, type SuitPlan,
} from "@/lib/gym-deck";
import type { GymStore } from "@/lib/gym-store";
import { t, getLang } from "@/i18n";
import { cn } from "@/lib/utils";

const L = () => (getLang() === "en" ? 1 : 0);
const STEPS = [
  { label: "Spielweise", short: "Spiel", icon: Spade }, { label: "Wer & womit", short: "Wer", icon: Users }, { label: "Zeit & Niveau", short: "Zeit", icon: Timer },
  { label: "Karten", icon: Layers }, { label: "Übungen", icon: Dumbbell }, { label: "Dein Deck", short: "Deck", icon: Sparkles },
];
const num = (v: number) => v.toLocaleString(getLang() === "en" ? "en-GB" : "de-DE", { maximumFractionDigits: 2 });
const RED = (s: Suit) => s === "herz" || s === "karo";
type PickKey = Suit | "special" | "bonus" | `r${number}`;

/** Kartenwert als kleine Karte (Farbe egal): Wert groß, darunter alle vier Farbsymbole. */
function RankChip({ r, className }: { r: Rank; className?: string }) {
  return (
    <span className={cn("relative grid aspect-[5/7] w-11 shrink-0 place-items-center rounded-lg border border-black/10 bg-[#fbfaf7] text-[#111317] shadow-[0_8px_18px_-10px_rgb(0_0_0/0.7)]", className)} aria-hidden="true">
      <span className="text-xl font-bold leading-none tabular-nums">{rankLabel(r)}</span>
      <span className="absolute inset-x-0 bottom-1 flex justify-center gap-px text-[8px] leading-none"><span>♠</span><span className="text-[#c81d25]">♥</span><span className="text-[#c81d25]">♦</span><span>♣</span></span>
    </span>
  );
}

/** Kartenvorderseite mit Übungsbild und Menge – wie ein gedrucktes Workout-Kartenspiel. */
function ExerciseCard({ card, ex, amount, unit, className, tiny }: { card: Card; ex?: GymEx; amount: number; unit: string; className?: string; tiny?: boolean }) {
  const img = exThumb(ex);
  return (
    <CardFace card={card} small className={cn("aspect-[5/7]", className)}>
      <span className={cn("absolute flex flex-col items-center justify-center gap-1 text-center", tiny ? "inset-x-1.5 bottom-4 top-5" : "inset-x-2 bottom-5 top-6")}>
        {img ? <img src={img} alt="" className="aspect-[4/3] w-full rounded-md object-cover" draggable={false} loading="lazy" />
          : <span className="grid aspect-[4/3] w-full place-items-center rounded-md bg-black/5 text-2xl" style={{ color: card.suit !== "joker" && RED(card.suit) ? "#c81d25" : "#111317" }}>{card.suit === "joker" ? "★" : SUIT_SYMBOL[card.suit]}</span>}
        <span className={cn("whitespace-nowrap font-bold tabular-nums leading-none", tiny ? "text-sm" : "text-base")}>{amount}<span className="ml-0.5 text-[9px] font-semibold">{unit === "s" ? "s" : t("Wdh.")}</span></span>
        <span className={cn("line-clamp-2 font-semibold leading-tight", tiny ? "text-[8.5px]" : "text-[10px]")}>{gName(ex)}</span>
      </span>
    </CardFace>
  );
}

/** Aufgefächertes Blatt: zeigt auf einen Blick, wie das Deck aussieht. */
function DeckFan({ cards }: { cards: { card: Card; ex?: GymEx; amount: number; unit: string }[] }) {
  const n = cards.length; const mid = (n - 1) / 2;
  return (
    <div className="relative mx-auto h-48 w-full max-w-md" aria-hidden="true">
      {cards.map((c, i) => (
        <span key={c.card.id} className="absolute bottom-0 left-1/2 w-[5.9rem] origin-bottom transition-transform duration-500 motion-reduce:transition-none sm:w-[6.6rem]"
          style={{ transform: `translateX(calc(-50% + ${(i - mid) * 46}px)) translateY(${Math.abs(i - mid) * 8}px) rotate(${(i - mid) * 8}deg)`, zIndex: i }}>
          <ExerciseCard {...c} className="w-full" />
        </span>
      ))}
    </div>
  );
}

export function DeckWizard({ open, onOpenChange, gym, exclusions, experience, onStart }: {
  open: boolean; onOpenChange: (v: boolean) => void; gym: GymStore; exclusions: Tag[]; experience: 1 | 2 | 3; onStart: (cfg: DeckConfig) => void;
}) {
  const ctx = useMemo(() => ({ exclusions, sessions: gym.sessions, skip: gym.prefs.skip, photo: hasPhoto, seed: 11 }), [exclusions, gym.sessions, gym.prefs.skip]);
  /** Übungen passend zu Ausrüstung, Niveau und Fokus neu vorschlagen – beide Spielweisen, Mengen passend zur Zeit. */
  const withPlan = (c: DeckConfig, seed = ctx.seed): DeckConfig => {
    const cx = { ...ctx, seed };
    const plan = suggestPlan(c, cx);
    const used = SUITS.map((s) => plan[s].exId);
    const special = suggestExtra(c, cx, used);
    const bonus = suggestExtra(c, cx, [...used, special?.exId ?? ""]) ?? special;
    const n: DeckConfig = { ...c, plan, special, bonus, rankPlan: suggestRankPlan(c, cx) };
    return { ...n, rankPlan: fitRankPlan({ ...n, mode: "wert" }) };
  };
  const [cfg, setCfg] = useState<DeckConfig>(() => {
    if (gym.deck) {
      const c: DeckConfig = { ...defaultDeck(), ...gym.deck, mode: gym.deck.mode ?? "wert" };
      const bad = (id?: string) => { const g = gById(id ?? ""); return !g || !deckOk(g, c, ctx); };
      const stale = SUITS.some((s) => bad(c.plan[s]?.exId)) || RANKS.some((r) => bad(c.rankPlan?.[r]?.exId));
      return stale ? withPlan(c) : c;
    }
    const tools = DECK_TOOLS.filter((q) => gym.prefs.equipment.includes(q));
    return withPlan(defaultDeck({ level: experience, tools: tools.length ? tools : ["kurzhantel"], useTools: false, mode: "wert" }));
  });
  const party = useParty(gym.deck?.party);
  const [countAuto, setCountAuto] = useState(() => gym.deck?.countAuto ?? true);
  const [step, setStep] = useState(0);
  const [pickFor, setPickFor] = useState<PickKey | null>(null);
  const [seed, setSeed] = useState(11);
  /** Mengen passen sich automatisch an Zeit, Kartenzahl und Mitspieler an – bis man selbst eine Menge ändert. */
  const [touched, setTouched] = useState(() => !!gym.deck?.rankPlan && gym.deck.mode === "wert");
  const wert = cfg.mode === "wert";

  const set = (p: Partial<DeckConfig>, replan = false) => setCfg((c) => { const n = { ...c, ...p }; return replan ? withPlan(n, seed) : n; });
  const eff = useMemo<DeckConfig>(() => {
    const base0: DeckConfig = { ...cfg, party: party.party };
    const base: DeckConfig = wert && !touched ? { ...base0, rankPlan: fitRankPlan(base0, countAuto ? fullSet(base0) : Math.min(base0.count, fullSet(base0))) } : base0;
    if (countAuto) { const p = proposeDeck(base); return { ...base, count: p.count, mult: wert ? 1 : base.auto ? p.mult : base.mult, countAuto }; }
    const c = { ...base, count: Math.min(base.count, fullSet(base)), countAuto };
    return !wert && base.auto ? { ...c, mult: fitMult(c) } : c;
  }, [cfg, countAuto, party.party, wert, touched]);
  const est = useMemo(() => estimate(eff), [eff]);
  const sci = useMemo(() => deckScience(eff, est), [eff, est]);
  const max = fullSet(cfg);
  const min = Math.round(est.sec / 60);
  const off = Math.abs(est.sec - cfg.minutes * 60) / (cfg.minutes * 60);
  const hasFace = cfg.ranks.some((r) => r >= 11 && r <= 13), hasAce = cfg.ranks.includes(14);
  const needSpecial = !wert && ((hasFace && cfg.faceRule === "spezial") || (hasAce && cfg.aceRule === "spezial"));
  const toggleSuit = (s: Suit) => set({ suits: cfg.suits.includes(s) ? (cfg.suits.length > 1 ? cfg.suits.filter((x) => x !== s) : cfg.suits) : SUITS.filter((x) => x === s || cfg.suits.includes(x)) });
  const toggleRank = (r: Rank) => set({ ranks: cfg.ranks.includes(r) ? (cfg.ranks.length > 1 ? cfg.ranks.filter((x) => x !== r) : cfg.ranks) : RANKS.filter((x) => x === r || cfg.ranks.includes(x)) });
  const RANK_PRESETS: { label: string; r: Rank[] }[] = [
    { label: t("Alle"), r: [...RANKS] }, { label: "2–10", r: [2, 3, 4, 5, 6, 7, 8, 9, 10] }, { label: "2–6", r: [2, 3, 4, 5, 6] }, { label: t("7 bis Ass"), r: [7, 8, 9, 10, 11, 12, 13, 14] }, { label: t("Bilder & Ass"), r: [11, 12, 13, 14] },
  ];
  const setPlan = (s: Suit, p: Partial<SuitPlan>) => set({ plan: { ...cfg.plan, [s]: { ...cfg.plan[s], ...p } } });
  const setRank = (r: Rank, p: Partial<RankPlan>) => set({ rankPlan: { ...cfg.rankPlan, [r]: { ...(cfg.rankPlan?.[r] ?? { exId: "G-309", amount: 10 }), ...p } } });
  const fitAmounts = () => setTouched(false);
  /** Menge eines Werts ändern: aktuelle (ggf. automatisch angepasste) Mengen übernehmen und ab jetzt fest lassen. */
  const setRankAmount = (r: Rank, v: number) => { setCfg((c) => ({ ...c, rankPlan: { ...eff.rankPlan, [r]: { ...(eff.rankPlan?.[r] ?? c.rankPlan?.[r] ?? { exId: "G-309", amount: v }), amount: v } } })); setTouched(true); };
  const choose = (ex: GymEx) => {
    if (pickFor?.startsWith("r")) {
      const r = Number(pickFor.slice(1)) as Rank; const prev = gById(cfg.rankPlan?.[r]?.exId ?? "");
      const same = prev && (prev.unit === "sek") === (ex.unit === "sek");
      setRank(r, { exId: ex.id, amount: same ? cfg.rankPlan![r]!.amount : rankAmount(ex, cfg.level, RANKS.indexOf(r)), kg: kgHint(ex, gym.sessions) });
    } else {
      const sp: SuitPlan = { exId: ex.id, per: perDefault(ex), kg: kgHint(ex, gym.sessions) };
      if (pickFor === "special") set({ special: sp }); else if (pickFor === "bonus") set({ bonus: sp }); else if (pickFor) set({ plan: { ...cfg.plan, [pickFor]: sp } });
    }
    setPickFor(null);
  };
  const replan = () => { const s2 = seed + 7; setSeed(s2); setTouched(false); setCfg((c) => withPlan(c, s2)); };
  const start = () => { onStart({ ...eff, countAuto }); };
  const amountOf = (sp: SuitPlan, r: Rank) => { const ex = gById(sp.exId); if (!ex) return 0; const pts = points(r, eff).pts; return ex.unit === "sek" ? Math.max(10, Math.round((pts * sp.per * eff.mult) / 5) * 5) : Math.max(1, Math.round(pts * sp.per * eff.mult)); };
  const unitOf = (sp: SuitPlan) => (gById(sp.exId)?.unit === "sek" ? "s" : t("Wdh."));
  const lo = cfg.ranks[0], hi = cfg.ranks[cfg.ranks.length - 1];
  /** Beispielkarten fürs aufgefächerte Blatt (5 Karten quer durch die gewählten Werte bzw. je Farbe eine). */
  const fan = useMemo(() => {
    const ranks = eff.ranks; const k = Math.min(5, ranks.length);
    const pickR = Array.from({ length: k }, (_, i) => ranks[Math.round((i * (ranks.length - 1)) / Math.max(1, k - 1))]);
    const cards: Card[] = wert ? pickR.map((r, i) => ({ suit: eff.suits[i % eff.suits.length], rank: r, id: `fan-${r}-${i}` }))
      : eff.suits.map((s, i) => ({ suit: s, rank: ranks[Math.min(ranks.length - 1, Math.round(((i + 1) * ranks.length) / (eff.suits.length + 1)))], id: `fan-${s}` }));
    return cards.map((c) => { const task = taskFor(c, eff); return { card: c, ex: gById(task.exId ?? ""), amount: task.amount, unit: task.unit }; });
  }, [eff, wert]);
  const totalReps = est.perEx.filter((x) => x.unit === "Wdh.").reduce((a, x) => a + x.amount, 0);
  const share = partyOf(eff)?.mode === "abwechselnd" ? 1 / party.n : 1;

  const planRow = (key: Suit | "special" | "bonus", sp: SuitPlan | undefined, label: ReactNode) => {
    const ex = sp ? gById(sp.exId) : undefined;
    if (!sp || !ex) return null;
    const time = ex.unit === "sek";
    const opts = time ? [3, 4, 5, 6, 8] : [0.5, 1, 1.5, 2, 3];
    return (
      <li key={key} className="rounded-2xl border border-line bg-sunken/60 p-3">
        <div className="flex items-start gap-3">
          <span className="grid w-9 shrink-0 place-items-center pt-1 text-3xl leading-none" aria-hidden="true">{label}</span>
          <ExercisePhoto ex={ex} compact className="aspect-[4/3] w-20 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight">{gName(ex)}</p>
            <p className="text-xs text-foreground/75">{PATTERN_LABEL[ex.pattern][L()]} · {ex.equip.map((q) => GEQUIP_LABEL[q][L()]).join(", ")}</p>
            {key !== "special" && key !== "bonus" && <p className="mt-0.5 text-xs tabular-nums text-foreground/80">{t("Karte {lo}: {a} {u} · Karte {hi}: {b} {u}", { lo: rankLabel(lo), hi: rankLabel(hi), a: amountOf(sp, lo), b: amountOf(sp, hi), u: unitOf(sp) })}</p>}
          </div>
          <Button variant="outline" size="sm" className="shrink-0 max-sm:size-9 max-sm:p-0" onClick={() => setPickFor(key)}><Repeat aria-hidden="true" /><span className="max-sm:sr-only">{t("Tauschen")}</span><span className="sr-only">: {gName(ex)}</span></Button>
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
          <Segmented label={time ? t("Sekunden pro Kartenpunkt") : t("Wiederholungen pro Kartenpunkt")} value={sp.per}
            onChange={(v) => (key === "special" ? set({ special: { ...sp, per: v } }) : key === "bonus" ? set({ bonus: { ...sp, per: v } }) : setPlan(key, { per: v }))}
            options={opts.map((v) => ({ value: v, label: v === 0.5 ? "½" : num(v) }))} />
          {ex.unit === "kg" && <KgField value={sp.kg} step={ex.step} onChange={(kg) => { const n = { ...sp, kg }; if (key === "special") set({ special: n }); else if (key === "bonus") set({ bonus: n }); else setPlan(key, n); }} />}
        </div>
      </li>
    );
  };

  const rankRow = (r: Rank) => {
    const rp = eff.rankPlan?.[r] ?? cfg.rankPlan?.[r]; const ex = gById(rp?.exId ?? "");
    if (!rp || !ex) return null;
    return (
      <li key={r} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-sunken/60 p-2.5">
        <RankChip r={r} />
        <ExercisePhoto ex={ex} compact className="aspect-[4/3] w-16 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1 basis-32">
          <p className="text-sm font-semibold leading-tight">{gName(ex)}</p>
          <p className="truncate text-[11px] text-foreground/70">{rankName(r)} · {PATTERN_LABEL[ex.pattern][L()]} · {t("Stufe {n}", { n: ex.lvl })}</p>
        </div>
        <span className="flex items-center gap-1.5">
          <AmountStepper value={rp.amount} unit={ex.unit === "sek" ? "s" : "Wdh."} onChange={(v) => setRankAmount(r, v)} label={t("Menge für {r}", { r: rankName(r) })} />
          {ex.unit === "kg" && <KgField compact value={rp.kg} step={ex.step} onChange={(kg) => setRank(r, { kg })} />}
          <Button variant="outline" size="icon" className="size-9 shrink-0" onClick={() => setPickFor(`r${r}`)} aria-label={t("Übung für {r} tauschen", { r: rankName(r) })}><Repeat aria-hidden="true" /></Button>
        </span>
      </li>
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:max-w-3xl">
        <SheetHeader className="border-b border-line px-4 pb-2 pt-4">
          <SheetTitle className="flex items-center gap-2 text-xl"><span className="flex gap-0.5 text-lg" aria-hidden="true"><span>♠</span><span className="text-[#ff5a63]">♥</span><span className="text-[#ff5a63]">♦</span><span>♣</span></span>{t("Kartenspiel")}</SheetTitle>
          <SheetDescription>{wert ? t("Jeder Kartenwert ist eine Übung mit fester Menge. Gemischt, verdeckt, bis der Stapel leer ist.") : t("Farbe = Übung, Wert = Wiederholungen. Gemischt, verdeckt, bis der Stapel leer ist.")}</SheetDescription>
          <StepRail steps={STEPS} step={step} onStep={setStep} />
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {step === 0 && (
            <section aria-labelledby="gs-mode" className="space-y-4">
              <StepHead id="gs-mode" icon={Spade} title={t("Wie wird gespielt?")} text={t("Zwei bewährte Spielweisen – beide rechnet Kineo auf deine Zeit und dein Niveau hoch.")} />
              <div className="grid gap-2.5">
                {([
                  { v: "wert" as DeckMode, title: t("Wert = Übung"), badge: t("Klassisch"), desc: t("Jeder Kartenwert hat seine eigene Übung mit fester Menge – z. B. 7 = 12 Kniebeugen, König = 8 Burpees. Die Farbe spielt keine Rolle."),
                    art: <span className="relative h-24 w-24">{([2, 7, 13] as Rank[]).map((r, i) => <span key={r} className="absolute left-5 top-1" style={{ transform: `rotate(${-14 + i * 14}deg) translateX(${(i - 1) * 14}px)`, transformOrigin: "50% 100%" }}><RankChip r={r} className="w-12" /></span>)}</span> },
                  { v: "farbe" as DeckMode, title: t("Farbe = Übung"), badge: t("Deck of Cards"), desc: t("Jede Farbe steht für eine Übung, der Kartenwert für die Wiederholungen – ♠ 7 = 7 Liegestütze, ♥ 7 = 7 Kniebeugen."),
                    art: <span className="grid grid-cols-2 gap-1">{SUITS.map((s) => <MiniCard key={s} card={{ suit: s, rank: 7, id: `art-${s}` }} className="w-9" />)}</span> },
                ]).map((o) => <ChoiceTile key={o.v} on={cfg.mode === o.v} onClick={() => set({ mode: o.v })} title={o.title} badge={o.badge} desc={o.desc} art={o.art} />)}
              </div>
              <div className="rounded-2xl border border-line p-3">
                <p className="mb-2 text-sm font-semibold">{t("So läuft’s")}</p>
                <ol className="grid grid-cols-3 gap-2 text-center text-xs">
                  {[{ i: Shuffle, x: t("Kineo mischt den Stapel") }, { i: Layers, x: t("Du deckst Karte für Karte auf") }, { i: Dumbbell, x: t("Übung machen – nächste Karte, bis der Stapel leer ist") }].map((s, k) => (
                    <li key={k} className="flex flex-col items-center gap-1.5 rounded-xl bg-sunken p-2"><span className="grid size-8 place-items-center rounded-full bg-primary/15 text-primary" aria-hidden="true"><s.i className="size-4" /></span><span className="text-foreground/85">{s.x}</span></li>
                  ))}
                </ol>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-sunken px-3 py-3">
                <Label htmlFor="dk-hilo" className="min-w-0 text-sm">{t("Zusatzregel „Höher oder tiefer?“")}<span className="block text-xs font-normal text-foreground/70">{t("Vor jeder Karte tippen: richtig = halbe Menge, daneben = 1,5-fache Menge. Spannend allein und in der Gruppe.")}</span></Label>
                <Switch id="dk-hilo" checked={!!cfg.hilo} onCheckedChange={(v) => set({ hilo: v })} />
              </div>
            </section>
          )}

          {step === 1 && (
            <section aria-label={t("Wer & womit")} className="space-y-6">
              <PartyStep ctl={party} rotateText={t("Ihr deckt reihum auf: Wer dran ist, macht die Karte – die anderen erholen sich. Joker gelten für alle.")} togetherText={t("Alle machen jede Karte gleichzeitig – jede Person mit ihrem eigenen Umfang.")} />
              <ToolsStep useTools={cfg.useTools} tools={cfg.tools} onUseTools={(v) => set({ useTools: v }, true)} onTools={(q) => set({ tools: q }, true)} studio={gym.prefs.equipment} />
            </section>
          )}

          {step === 2 && (
            <section aria-label={t("Zeit & Niveau")}>
              <TimeLevelStep minutes={cfg.minutes} level={cfg.level} focus={cfg.focus} onMinutes={(m) => set({ minutes: m }, wert)} onLevel={(l) => set({ level: l }, true)} onFocus={(f) => set({ focus: f }, true)} />
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="gs-cards" className="space-y-4">
              <StepHead id="gs-cards" icon={Layers} title={t("Welche Karten spielst du?")} text={t("Weniger Werte = kürzeres Spiel. Die Kartenzahl passt Kineo automatisch an deine Zeit an.")} tone="#a78bfa" />
              <fieldset>
                <legend className="mb-2"><Eyebrow>{t("Farben")}</Eyebrow></legend>
                <div className="grid grid-cols-4 gap-2">
                  {SUITS.map((s) => (
                    <button key={s} type="button" aria-pressed={cfg.suits.includes(s)} onClick={() => toggleSuit(s)}
                      className={cn("mv-press flex flex-col items-center gap-0.5 rounded-2xl border py-2 focus-visible:outline-2 focus-visible:outline-ring", cfg.suits.includes(s) ? "border-primary bg-primary/10" : "border-line bg-sunken opacity-60")}>
                      <span className="text-3xl leading-none" style={{ color: RED(s) ? "#ff5a63" : undefined }} aria-hidden="true">{SUIT_SYMBOL[s]}</span>
                      <span className="text-xs font-semibold">{suitName(s)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2"><Eyebrow>{t("Werte")}</Eyebrow></legend>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {RANK_PRESETS.map((p) => <Button key={p.label} type="button" variant="outline" size="sm" className="rounded-full" aria-pressed={p.r.length === cfg.ranks.length && p.r.every((x) => cfg.ranks.includes(x))} onClick={() => set({ ranks: p.r })}>{p.label}</Button>)}
                </div>
                <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-13">
                  {RANKS.map((r) => (
                    <button key={r} type="button" aria-pressed={cfg.ranks.includes(r)} aria-label={t("Wert {r}", { r: rankLabel(r) })} onClick={() => toggleRank(r)}
                      className={cn("h-10 rounded-lg border text-sm font-bold tabular-nums focus-visible:outline-2 focus-visible:outline-ring", cfg.ranks.includes(r) ? "border-primary bg-primary text-primary-foreground" : "border-line bg-sunken text-foreground/70")}>{rankLabel(r)}</button>
                  ))}
                </div>
              </fieldset>
              <figure className="rounded-2xl border border-line bg-sunken/50 p-2">
                <div className="grid gap-1" role="img" aria-label={t("{n} von 52 Karten ausgewählt", { n: max })}>
                  {SUITS.map((s) => (
                    <div key={s} className="flex gap-0.5 overflow-hidden">
                      {RANKS.map((r) => <MiniCard key={r} card={{ suit: s, rank: r, id: `${s}${r}` }} dim={!cfg.suits.includes(s) || !cfg.ranks.includes(r)} className="w-auto min-w-0 max-w-9 flex-1 shrink" />)}
                    </div>
                  ))}
                </div>
                <figcaption className="mt-1.5 text-xs text-foreground/75">{t("{n} von 52 Karten ausgewählt", { n: max })}</figcaption>
              </figure>
              <div className="space-y-2 rounded-2xl border border-line p-3">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="dk-count-auto" className="min-w-0 text-sm">{t("Kartenzahl automatisch passend zur Zeit")}<span className="block text-xs font-normal text-foreground/70">{countAuto ? t("Vorschlag: {n} Karten", { n: eff.count }) : t("{n} von {m} Karten, zufällig gezogen", { n: Math.min(cfg.count, max), m: max })}</span></Label>
                  <Switch id="dk-count-auto" checked={countAuto} onCheckedChange={setCountAuto} />
                </div>
                {!countAuto && <Slider min={Math.min(4, max)} max={max} step={1} value={[Math.min(cfg.count, max)]} onValueChange={(v) => set({ count: v[0] })} aria-label={t("Anzahl Karten")} />}
              </div>
              <Segmented label={t("Joker")} value={cfg.jokers} onChange={(v) => set({ jokers: v as 0 | 1 | 2 }, cfg.jokerRule === "bonus" && !cfg.bonus)} options={[0, 1, 2].map((n) => ({ value: n, label: String(n) }))} />
              {cfg.jokers > 0 && <Segmented label={t("Joker bedeutet")} value={cfg.jokerRule} onChange={(v) => set({ jokerRule: v })} options={[{ value: "pause", label: t("60 s Pause") }, { value: "bonus", label: t("Bonus-Aufgabe") }, { value: "wahl", label: t("Freie Wahl") }]} />}
              {!wert && hasFace && <Segmented label={t("Bildkarten (Bube, Dame, König)")} value={cfg.faceRule} onChange={(v) => set({ faceRule: v })} options={[{ value: "zehn", label: t("zählen 10") }, { value: "aufsteigend", label: t("zählen 11–13") }, { value: "spezial", label: t("Spezialübung") }]} />}
              {!wert && hasAce && <Segmented label={t("Ass")} value={cfg.aceRule} onChange={(v) => set({ aceRule: v })} options={[{ value: "elf", label: t("zählt 11") }, { value: "eins", label: t("zählt 1") }, { value: "spezial", label: t("Spezialübung") }]} />}
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
                  <Label htmlFor="dk-fair" className="min-w-0 text-sm">{t("Faire Mischung")}<span className="block text-xs font-normal text-foreground/70">{t("Nie mehr als 2 gleiche Farben hintereinander")}</span></Label>
                  <Switch id="dk-fair" checked={cfg.fair} onCheckedChange={(v) => set({ fair: v })} />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
                  <Label htmlFor="dk-cap" className="min-w-0 text-sm">{t("Zeitlimit")}<span className="block text-xs font-normal text-foreground/70">{t("Nach {m} Min ist Schluss – egal wie viele Karten übrig sind", { m: cfg.minutes })}</span></Label>
                  <Switch id="dk-cap" checked={cfg.cap} onCheckedChange={(v) => set({ cap: v })} />
                </div>
              </div>
            </section>
          )}

          {step === 4 && (
            <section aria-labelledby="gs-ex" className="space-y-3">
              <StepHead id="gs-ex" icon={Dumbbell} tone="#34d399" title={wert ? t("Eine Übung je Kartenwert") : t("Eine Übung je Farbe")}
                text={wert ? t("Leichtere Übungen liegen auf den kleinen Werten, die härtesten auf Bildern und Ass. Menge mit − / + anpassen, Übung mit ⟲ tauschen.") : t("Vier Farben = vier Bewegungsmuster im Wechsel. Der Kartenwert bestimmt die Wiederholungen.")} />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="rounded-full" onClick={replan}><Shuffle aria-hidden="true" />{t("Neu vorschlagen")}</Button>
                {wert && (touched
                  ? <Button variant="outline" size="sm" className="rounded-full" onClick={fitAmounts}><Wand2 aria-hidden="true" />{t("Mengen an {m} Min anpassen", { m: cfg.minutes })}</Button>
                  : <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold"><Wand2 className="size-3.5 text-primary" aria-hidden="true" />{t("Mengen passen sich automatisch an {m} Min an", { m: cfg.minutes })}</span>)}
              </div>
              <ul className="space-y-2">
                {wert ? cfg.ranks.map(rankRow) : cfg.suits.map((s) => planRow(s, cfg.plan[s], <span style={{ color: RED(s) ? "#ff5a63" : undefined }}>{SUIT_SYMBOL[s]}<span className="sr-only">{suitName(s)}</span></span>))}
                {needSpecial && planRow("special", cfg.special, <span className="text-xl font-bold">{t("B·D·K")}</span>)}
                {cfg.jokers > 0 && cfg.jokerRule === "bonus" && planRow("bonus", cfg.bonus, <span className="text-[#a78bfa]">★</span>)}
              </ul>
            </section>
          )}

          {step === 5 && (
            <section aria-labelledby="dk-s5" className="space-y-4">
              <div>
                <Eyebrow>{t("Dein Deck")}</Eyebrow>
                <h3 id="dk-s5" className="text-xl font-semibold tracking-tight">{sci.headline}</h3>
              </div>
              <DeckFan cards={fan} />
              <dl className="grid grid-cols-4 gap-1.5 text-center">
                {[{ k: t("Karten"), v: String(est.cards) }, { k: t("Minuten"), v: `≈ ${min}` }, { k: t("Wdh. gesamt"), v: String(Math.round(totalReps * share)) }, { k: t("Personen"), v: String(party.n) }].map((x) => (
                  <div key={x.k} className="rounded-xl border border-line bg-sunken p-2"><dt className="text-[10px] text-foreground/70">{x.k}</dt><dd className="text-lg font-semibold tabular-nums">{x.v}</dd></div>
                ))}
              </dl>
              {wert && off > 0.2 && (
                <p className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--mv-warn)]/50 bg-[var(--mv-warn)]/10 px-3 py-2 text-xs">
                  {t("Das Deck dauert etwa {m} statt {z} Minuten.", { m: min, z: cfg.minutes })}
                  <Button variant="outline" size="sm" className="h-8 rounded-full" onClick={fitAmounts}><Wand2 aria-hidden="true" />{t("Mengen anpassen")}</Button>
                </p>
              )}
              {wert ? (
                <div>
                  <p className="mb-2 text-sm font-semibold">{t("Spickzettel: welcher Wert, welche Übung")}</p>
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label={t("Übungen je Kartenwert")}>
                    {eff.ranks.map((r, i) => { const task = taskFor({ suit: eff.suits[i % eff.suits.length], rank: r, id: `cs-${r}` }, eff); const ex = gById(task.exId ?? "");
                      return (
                        <li key={r}>
                          <ExerciseCard card={{ suit: eff.suits[i % eff.suits.length], rank: r, id: `cs-${r}` }} ex={ex} amount={task.amount} unit={task.unit} tiny className="w-full" />
                          <span className="sr-only">{rankName(r)}: {task.amount} {task.unit === "s" ? t("Sekunden") : t("Wdh.")} {gName(ex)}</span>
                        </li>
                      ); })}
                  </ul>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <caption className="sr-only">{t("Übungen und Umfang je Farbe")}</caption>
                  <thead><tr className="text-left text-xs text-foreground/70"><th scope="col" className="pb-1 font-medium">{t("Farbe")}</th><th scope="col" className="pb-1 font-medium">{t("Übung")}</th><th scope="col" className="pb-1 text-right font-medium">{t("je Karte")}</th><th scope="col" className="pb-1 text-right font-medium">{t("gesamt")}</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {eff.suits.map((s) => {
                      const sp = eff.plan[s]; const ex = gById(sp.exId);
                      const tot = (est.perEx.find((x) => x.suit === s && x.exId === sp.exId)?.amount ?? 0) * share;
                      return (
                        <tr key={s}>
                          <td className="py-2 text-xl" style={{ color: RED(s) ? "#ff5a63" : undefined }}><span aria-hidden="true">{SUIT_SYMBOL[s]}</span><span className="sr-only">{suitName(s)}</span></td>
                          <td className="py-2 font-medium">{gName(ex)}{sp.kg ? <span className="text-foreground/70"> · {sp.kg} kg</span> : null}</td>
                          <td className="py-2 text-right tabular-nums">{amountOf(sp, lo)}–{amountOf(sp, hi)} {unitOf(sp)}</td>
                          <td className="py-2 text-right font-semibold tabular-nums">{Math.round(tot)} {unitOf(sp)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              {!wert && (
                <div className="space-y-2 rounded-2xl border border-line p-3">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="dk-mult" className="min-w-0 text-sm">{t("Wiederholungen automatisch an die Zeit anpassen")}<span className="block text-xs font-normal text-foreground/70">{t("Faktor ×{f} auf alle Kartenwerte", { f: num(eff.mult) })}</span></Label>
                    <Switch id="dk-mult" checked={cfg.auto} onCheckedChange={(v) => set({ auto: v, mult: eff.mult })} />
                  </div>
                  {!cfg.auto && <Slider min={0.5} max={3} step={0.25} value={[cfg.mult]} onValueChange={(v) => set({ mult: v[0] })} aria-label={t("Faktor")} />}
                </div>
              )}
              <ul className="space-y-1.5 text-sm">{sci.facts.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{f}</li>)}</ul>
              <details className="group rounded-2xl border border-line" open>
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-ring"><BookOpen className="size-4 text-primary" aria-hidden="true" />{t("Warum das funktioniert")}</summary>
                <ul className="space-y-3 border-t border-line p-3">
                  {sci.principles.map((p) => (
                    <li key={p.title}>
                      <p className="text-sm font-semibold">{p.title}</p>
                      <p className="text-sm text-foreground/85">{p.text}</p>
                      {p.src && <p className="mt-0.5 text-[11px] text-foreground/65">{p.src}</p>}
                    </li>
                  ))}
                  <li className="rounded-xl bg-sunken px-3 py-2 text-xs text-foreground/85">{sci.honest}</li>
                  <li className="text-xs text-foreground/75">{sci.rpe}</li>
                </ul>
              </details>
            </section>
          )}
        </div>

        <footer className="border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5">
          <SummaryChips items={[wert ? t("Wert = Übung") : t("Farbe = Übung"), t("≈ {m} Min", { m: min }), t("{c} Karten", { c: est.cards }), party.n > 1 && t("{n} Personen", { n: party.n }), cfg.hilo && t("Höher/Tiefer")]} />
          <div className="mt-2 flex items-center gap-2">
            {step > 0 && <Button variant="outline" className="h-12" onClick={() => setStep(step - 1)}><ArrowLeft aria-hidden="true" />{t("Zurück")}</Button>}
            <span className="flex-1" />
            {step < 5 && <Button variant="ghost" className="h-12 max-sm:px-2" onClick={() => setStep(5)}>{t("Zum Deck")}</Button>}
            {step < 5 ? <Button className="h-12" onClick={() => setStep(step + 1)}>{t("Weiter")}<ArrowRight aria-hidden="true" /></Button>
              : <Button className="mv-cta h-12 px-5 text-base" onClick={start}><span className="mv-shine" aria-hidden="true" /><Shuffle aria-hidden="true" />{t("Mischen & los")}</Button>}
          </div>
        </footer>
        <ExercisePicker open={!!pickFor} onOpenChange={(v) => { if (!v) setPickFor(null); }} cfg={eff} exclusions={exclusions} skip={gym.prefs.skip}
          current={!pickFor ? undefined : pickFor.startsWith("r") ? cfg.rankPlan?.[Number(pickFor.slice(1))]?.exId : pickFor === "special" ? cfg.special?.exId : pickFor === "bonus" ? cfg.bonus?.exId : cfg.plan[pickFor as Suit].exId}
          onPick={choose}
          title={!pickFor ? "" : pickFor.startsWith("r") ? t("Übung für {r}", { r: rankName(Number(pickFor.slice(1)) as Rank) }) : pickFor === "special" ? t("Spezialübung") : pickFor === "bonus" ? t("Bonus-Aufgabe") : t("Übung für {s}", { s: suitName(pickFor as Suit) })} />
      </SheetContent>
    </Sheet>
  );
}

/** Gewicht je Übung (frei lassen = nach Gefühl). */
function KgField({ value, step, onChange, compact }: { value?: number | null; step?: number; onChange: (v: number | null) => void; compact?: boolean }) {
  return (
    <label className={cn("block", compact && "flex items-center gap-1")}>
      <span className={compact ? "sr-only" : "mb-1 block"}>{compact ? t("Gewicht (kg)") : <Eyebrow>{t("Gewicht (kg)")}</Eyebrow>}</span>
      <span className="relative block">
        <Input type="number" inputMode="decimal" min={0} step={step || 1} className={cn("h-9 pr-7", compact ? "w-20" : "w-28")} value={value ?? ""} placeholder={t("frei")}
          onChange={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); onChange(v != null && Number.isFinite(v) ? v : null); }} />
        <Scale className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-foreground/45" aria-hidden="true" />
      </span>
    </label>
  );
}

/** Übung wählen: Suche + Bewegungsmuster, nur was zu Ausrüstung, Niveau und Ausschlüssen passt. */
export function ExercisePicker({ open, onOpenChange, cfg, exclusions, skip, current, onPick, title, filter }: {
  open: boolean; onOpenChange: (v: boolean) => void; cfg: Pick<DeckConfig, "useTools" | "tools" | "level">; exclusions: Tag[]; skip?: string[]; current?: string; onPick: (ex: GymEx) => void; title: string; filter?: (g: GymEx) => boolean;
}) {
  const [q, setQ] = useState("");
  const cur = current ? gById(current) : undefined;
  const [pat, setPat] = useState<string>("alle");
  const pool = useMemo(() => GYM.filter((g) => deckOk(g, cfg, { exclusions, skip }) && (!filter || filter(g))), [cfg, exclusions, skip, filter]);
  const list = useMemo(() => pool.filter((g) => (pat === "alle" || g.pattern === pat) && (!q || `${g.de} ${g.en}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => Number(b.pattern === cur?.pattern) - Number(a.pattern === cur?.pattern) || a.lvl - b.lvl), [pool, pat, q, cur?.pattern]);
  const pats = useMemo(() => [...new Set(pool.map((g) => g.pattern))], [pool]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mv-train flex max-h-[88dvh] flex-col sm:max-w-xl">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{t("{n} passende Übungen", { n: list.length })}</DialogDescription></DialogHeader>
        <label className="relative block">
          <span className="sr-only">{t("Übung suchen")}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/50" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Übung suchen …")} className="h-10 pl-9" />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Bewegungsmuster")}>
          {["alle", ...pats].map((p) => (
            <button key={p} type="button" aria-pressed={pat === p} onClick={() => setPat(p)} className={cn("rounded-full border px-3 py-1 text-xs font-medium", pat === p ? "border-primary bg-primary/15" : "border-line bg-sunken")}>
              {p === "alle" ? t("Alle") : PATTERN_LABEL[p as keyof typeof PATTERN_LABEL][L()]}
            </button>
          ))}
        </div>
        <ul className="-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1">
          {list.map((g) => (
            <li key={g.id}>
              <button type="button" onClick={() => onPick(g)} aria-current={g.id === current ? "true" : undefined}
                className={cn("flex w-full items-center gap-3 rounded-xl border px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring", g.id === current ? "border-primary bg-primary/10" : "border-transparent hover:bg-sunken")}>
                <ExercisePhoto ex={g} compact className="aspect-[4/3] w-14 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{gName(g)}</span>
                  <span className="block truncate text-[11px] text-foreground/70">{PATTERN_LABEL[g.pattern][L()]} · {t("Stufe {n}", { n: g.lvl })} · {g.equip.map((x) => GEQUIP_LABEL[x as GEquip][L()]).join(", ")}</span>
                </span>
                {g.unit === "sek" && <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px]">{t("auf Zeit")}</span>}
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
