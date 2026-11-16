// Kartenspiel zusammenstellen – geführt in fünf Schritten: Wer & womit (allein oder mit Mitspielern, Geräte) → Zeit & Niveau → Karten → Übungen → Vorschlag.
// Jede Änderung rechnet den Vorschlag (Übungen, Kartenzahl, Wiederholungen pro Punkt) sofort neu.
import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Dumbbell, Repeat, Search, Shuffle, Sparkles, Timer, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eyebrow, Segmented, Toggle, ToggleGroupField } from "@/components/movelet-ui";
import { ExercisePhoto, gName, hasPhoto } from "@/components/training/exercise-visual";
import { MiniCard } from "@/components/training/play-card";
import { GEQUIP_LABEL, GYM, PATTERN_LABEL, gById, type GEquip, type GymEx } from "@/data/gym";
import type { Tag } from "@/data/movelet";
import {
  DECK_FOCUS_LABEL, DECK_LEVEL_LABEL, DECK_TOOLS, RANKS, SUITS, SUIT_SYMBOL, deckOk, deckScience, defaultDeck, estimate, fitMult, fullSet, perDefault, points, proposeDeck,
  partyOf, rankLabel, suggestExtra, suggestPlan, suitName, kgHint, type DeckConfig, type DeckFocus, type DeckLevel, type Rank, type Suit, type SuitPlan,
} from "@/lib/gym-deck";
import type { GymStore } from "@/lib/gym-store";
import { PLAYER_COLORS, type PartyMode, type Player } from "@/lib/gym-play";
import { t, getLang } from "@/i18n";
import { cn } from "@/lib/utils";

const L = () => (getLang() === "en" ? 1 : 0);
const STEPS = ["Wer & womit", "Zeit & Niveau", "Karten", "Übungen", "Vorschlag"] as const;
const num = (v: number) => v.toLocaleString(getLang() === "en" ? "en-GB" : "de-DE", { maximumFractionDigits: 2 });

export function DeckWizard({ open, onOpenChange, gym, exclusions, experience, onStart }: {
  open: boolean; onOpenChange: (v: boolean) => void; gym: GymStore; exclusions: Tag[]; experience: 1 | 2 | 3; onStart: (cfg: DeckConfig) => void;
}) {
  const ctx = useMemo(() => ({ exclusions, sessions: gym.sessions, skip: gym.prefs.skip, photo: hasPhoto, seed: 11 }), [exclusions, gym.sessions, gym.prefs.skip]);
  /** Übungen passend zu Ausrüstung, Niveau und Fokus neu vorschlagen (Spezial-/Bonusübung inklusive). */
  const withPlan = (c: DeckConfig): DeckConfig => {
    const plan = suggestPlan(c, ctx);
    const used = SUITS.map((s) => plan[s].exId);
    const special = suggestExtra(c, ctx, used);
    const bonus = suggestExtra(c, ctx, [...used, special?.exId ?? ""]) ?? special;
    return { ...c, plan, special, bonus };
  };
  const [cfg, setCfg] = useState<DeckConfig>(() => {
    if (gym.deck) {
      const c = { ...defaultDeck(), ...gym.deck };
      const stale = SUITS.some((s) => { const g = gById(c.plan[s]?.exId ?? ""); return !g || !deckOk(g, c, ctx); });
      return stale ? withPlan(c) : c;
    }
    const tools = DECK_TOOLS.filter((q) => gym.prefs.equipment.includes(q));
    return withPlan(defaultDeck({ level: experience, tools: tools.length ? tools : ["kurzhantel"], useTools: false }));
  });
  const [countAuto, setCountAuto] = useState(() => gym.deck?.countAuto ?? true);
  /** Bis zu vier Mitspieler – Namen und Umfang bleiben erhalten, auch wenn man die Zahl kurz ändert. */
  const [roster, setRoster] = useState<Player[]>(() => [0, 1, 2, 3].map((i) => gym.deck?.party?.players[i] ?? { name: "", f: 1 }));
  const nPlayers = cfg.party?.players.length ?? 1;
  const mode: PartyMode = cfg.party?.mode ?? "abwechselnd";
  const setParty = (n: number, m: PartyMode = mode, r: Player[] = roster) => set({ party: { mode: m, players: r.slice(0, n).map((p, i) => (i === 0 ? { name: "", f: 1 } : p)) } });
  const editPlayer = (i: number, p: Partial<Player>) => { const r = roster.map((x, k) => (k === i ? { ...x, ...p } : x)); setRoster(r); setParty(nPlayers, mode, r); };
  const [step, setStep] = useState(0);
  const [pickFor, setPickFor] = useState<Suit | "special" | "bonus" | null>(null);
  const [replanned, setReplanned] = useState(false);

  const set = (p: Partial<DeckConfig>, replan = false) => setCfg((c) => { const n = { ...c, ...p }; if (replan) { setReplanned(true); return withPlan(n); } return n; });
  const eff = useMemo<DeckConfig>(() => {
    if (countAuto) { const p = proposeDeck(cfg); return { ...cfg, count: p.count, mult: cfg.auto ? p.mult : cfg.mult, countAuto }; }
    const c = { ...cfg, count: Math.min(cfg.count, fullSet(cfg)), countAuto };
    return cfg.auto ? { ...c, mult: fitMult(c) } : c;
  }, [cfg, countAuto]);
  const est = useMemo(() => estimate(eff), [eff]);
  const sci = useMemo(() => deckScience(eff, est), [eff, est]);
  const max = fullSet(cfg);
  const hasFace = cfg.ranks.some((r) => r >= 11 && r <= 13), hasAce = cfg.ranks.includes(14);
  const needSpecial = (hasFace && cfg.faceRule === "spezial") || (hasAce && cfg.aceRule === "spezial");
  const toggleSuit = (s: Suit) => set({ suits: cfg.suits.includes(s) ? (cfg.suits.length > 1 ? cfg.suits.filter((x) => x !== s) : cfg.suits) : SUITS.filter((x) => x === s || cfg.suits.includes(x)) });
  const toggleRank = (r: Rank) => set({ ranks: cfg.ranks.includes(r) ? (cfg.ranks.length > 1 ? cfg.ranks.filter((x) => x !== r) : cfg.ranks) : RANKS.filter((x) => x === r || cfg.ranks.includes(x)) });
  const RANK_PRESETS: { label: string; r: Rank[] }[] = [
    { label: t("Alle"), r: [...RANKS] }, { label: "2–10", r: [2, 3, 4, 5, 6, 7, 8, 9, 10] }, { label: "2–6", r: [2, 3, 4, 5, 6] }, { label: t("7 bis Ass"), r: [7, 8, 9, 10, 11, 12, 13, 14] }, { label: t("Bilder & Ass"), r: [11, 12, 13, 14] },
  ];
  const setPlan = (s: Suit, p: Partial<SuitPlan>) => set({ plan: { ...cfg.plan, [s]: { ...cfg.plan[s], ...p } } });
  const choose = (ex: GymEx) => {
    const sp: SuitPlan = { exId: ex.id, per: perDefault(ex), kg: kgHint(ex, gym.sessions) };
    if (pickFor === "special") set({ special: sp }); else if (pickFor === "bonus") set({ bonus: sp }); else if (pickFor) set({ plan: { ...cfg.plan, [pickFor]: sp } });
    setPickFor(null);
  };
  const start = () => { onStart({ ...eff, countAuto }); };
  const amountOf = (sp: SuitPlan, r: Rank) => { const ex = gById(sp.exId); if (!ex) return 0; const pts = points(r, eff).pts; return ex.unit === "sek" ? Math.max(10, Math.round((pts * sp.per * eff.mult) / 5) * 5) : Math.max(1, Math.round(pts * sp.per * eff.mult)); };
  const unitOf = (sp: SuitPlan) => (gById(sp.exId)?.unit === "sek" ? "s" : t("Wdh."));
  const lo = cfg.ranks[0], hi = cfg.ranks[cfg.ranks.length - 1];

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
          {ex.unit === "kg" && (
            <label className="block">
              <span className="mb-1 block"><Eyebrow>{t("Gewicht (kg)")}</Eyebrow></span>
              <Input type="number" inputMode="decimal" min={0} step={ex.step || 1} className="h-9 w-28" value={sp.kg ?? ""} placeholder={t("frei")}
                onChange={(e) => { const v = e.target.value === "" ? null : Number(e.target.value); const n = { ...sp, kg: v != null && Number.isFinite(v) ? v : null }; if (key === "special") set({ special: n }); else if (key === "bonus") set({ bonus: n }); else setPlan(key, n); }} />
            </label>
          )}
        </div>
      </li>
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="no-scrollbar mv-train flex max-h-[94dvh] flex-col gap-0 overflow-hidden rounded-t-3xl p-0 md:mx-auto md:max-w-3xl">
        <SheetHeader className="border-b border-line px-4 pb-3 pt-4">
          <SheetTitle className="flex items-center gap-2 text-xl"><span className="flex gap-0.5 text-lg" aria-hidden="true"><span>♠</span><span className="text-[#ff5a63]">♥</span><span className="text-[#ff5a63]">♦</span><span>♣</span></span>{t("Kartenspiel")}</SheetTitle>
          <SheetDescription>{t("Farbe = Übung, Wert = Wiederholungen. Gemischt, verdeckt, bis der Stapel leer ist.")}</SheetDescription>
          <ol className="mt-2 grid grid-cols-5 gap-1" aria-label={t("Schritte")}>
            {STEPS.map((s, k) => (
              <li key={s}>
                <button type="button" onClick={() => setStep(k)} aria-current={step === k ? "step" : undefined}
                  className={cn("flex w-full flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-ring", step === k ? "bg-primary text-primary-foreground" : k < step ? "text-foreground" : "text-foreground/70")}>
                  <span className={cn("grid size-6 place-items-center rounded-full text-xs", step === k ? "bg-white/20" : k < step ? "bg-primary/20 text-foreground" : "bg-sunken")}>{k < step ? <Check className="size-3.5" aria-hidden="true" /> : k + 1}</span>
                  <span className="hidden truncate sm:block">{t(s)}</span>
                </button>
              </li>
            ))}
          </ol>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {step === 0 && (
            <section aria-labelledby="dk-s1" className="space-y-4">
              <div className="space-y-3">
                <h3 id="dk-s0" className="flex items-center gap-2 text-lg font-semibold"><Users className="size-5 text-primary" aria-hidden="true" />{t("Wer spielt mit?")}</h3>
                <Segmented label={t("Personen")} hideLabel value={nPlayers} onChange={(n: number) => setParty(n)}
                  options={[1, 2, 3, 4].map((n) => ({ value: n, label: t(n === 1 ? "Allein" : n === 2 ? "Zu zweit" : n === 3 ? "Zu dritt" : "Zu viert") }))} />
                {nPlayers > 1 && (
                  <>
                    <Segmented label={t("Spielweise")} value={mode} onChange={(m: PartyMode) => setParty(nPlayers, m)}
                      options={[{ value: "abwechselnd" as PartyMode, label: t("Reihum") }, { value: "gemeinsam" as PartyMode, label: t("Alle gleichzeitig") }]} />
                    <p className="-mt-2 text-xs text-foreground/75">{mode === "abwechselnd"
                      ? t("Ihr deckt reihum auf: Wer dran ist, macht die Karte – die anderen erholen sich. Joker gelten für alle.")
                      : t("Alle machen jede Karte gleichzeitig – jede Person mit ihrem eigenen Umfang.")}</p>
                    <ul className="space-y-2" aria-label={t("Mitspieler")}>
                      {roster.slice(0, nPlayers).map((p, i) => (
                        <li key={i} className="rounded-2xl border border-line bg-sunken/60 p-3">
                          <div className="flex items-center gap-2.5">
                            <span className="size-3 shrink-0 rounded-full" style={{ background: PLAYER_COLORS[i] }} aria-hidden="true" />
                            {i === 0
                              ? <p className="min-w-0 text-sm"><span className="font-semibold">{t("Du")}</span><span className="block text-xs text-foreground/70">{t("Umfang 100 % – das Deck ist auf dich abgestimmt.")}</span></p>
                              : <Input value={p.name} maxLength={16} onChange={(e) => editPlayer(i, { name: e.target.value })} placeholder={t("Person {n}", { n: i + 1 })} aria-label={t("Name von Person {n}", { n: i + 1 })} className="h-10 min-w-0 flex-1" />}
                          </div>
                          {i > 0 && (
                            <div className="mt-2">
                              <Segmented label={t("Umfang im Vergleich zu dir")} value={p.f} onChange={(f: number) => editPlayer(i, { f })}
                                options={[0.5, 0.75, 1, 1.25, 1.5].map((f) => ({ value: f, label: `${Math.round(f * 100)} %` }))} />
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <h3 id="dk-s1" className="text-lg font-semibold">{t("Womit trainierst du?")}</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {[{ v: false, title: t("Ohne Geräte"), desc: t("Nur Körpergewicht – überall spielbar, auch zu Hause oder im Hotel."), icon: Sparkles },
                  { v: true, title: t("Mit Geräten"), desc: t("Kurzhanteln, Kettlebell, TRX, Bänder … – du wählst, was du hast."), icon: Dumbbell }].map((o) => (
                  <button key={String(o.v)} type="button" aria-pressed={cfg.useTools === o.v} onClick={() => set({ useTools: o.v }, true)}
                    className={cn("mv-press flex items-start gap-3 rounded-2xl border p-4 text-left focus-visible:outline-2 focus-visible:outline-ring", cfg.useTools === o.v ? "border-primary bg-primary/10" : "border-line bg-sunken")}>
                    <o.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                    <span><span className="block font-semibold">{o.title}</span><span className="block text-sm text-foreground/80">{o.desc}</span></span>
                  </button>
                ))}
              </div>
              {cfg.useTools && (
                <ToggleGroupField label={t("Welche Geräte liegen bereit?")}>
                  {DECK_TOOLS.map((q) => (
                    <Toggle key={q} pressed={cfg.tools.includes(q)} onClick={() => set({ tools: cfg.tools.includes(q) ? cfg.tools.filter((x) => x !== q) : [...cfg.tools, q] }, true)}>{GEQUIP_LABEL[q][L()]}</Toggle>
                  ))}
                </ToggleGroupField>
              )}
            </section>
          )}

          {step === 1 && (
            <section aria-labelledby="dk-s2" className="space-y-4">
              <h3 id="dk-s2" className="text-lg font-semibold">{t("Wie lange und wie hart?")}</h3>
              <Segmented label={t("Gesamtdauer (Minuten)")} size="lg" value={cfg.minutes} onChange={(v) => set({ minutes: v })} options={[10, 15, 20, 30, 45, 60].map((m) => ({ value: m, label: String(m) }))} />
              <Segmented label={t("Schwierigkeit")} value={cfg.level} onChange={(v: DeckLevel) => set({ level: v }, true)} options={([1, 2, 3] as DeckLevel[]).map((l) => ({ value: l, label: t(DECK_LEVEL_LABEL[l]) }))} />
              <p className="-mt-2 text-xs text-foreground/75">{cfg.level === 1 ? t("Einfache Übungen, längere Übergänge (etwa 25 s je Karte).") : cfg.level === 2 ? t("Fordernde Übungen, zügige Übergänge (etwa 15 s je Karte).") : t("Schwere Varianten, kaum Pausen (etwa 10 s je Karte).")}</p>
              <Segmented label={t("Schwerpunkt")} value={cfg.focus} onChange={(v: DeckFocus) => set({ focus: v }, true)} options={(Object.keys(DECK_FOCUS_LABEL) as DeckFocus[]).map((f) => ({ value: f, label: t(DECK_FOCUS_LABEL[f]) }))} />
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="dk-s3" className="space-y-4">
              <h3 id="dk-s3" className="text-lg font-semibold">{t("Welche Karten spielst du?")}</h3>
              <fieldset>
                <legend className="mb-2"><Eyebrow>{t("Farben")}</Eyebrow></legend>
                <div className="grid grid-cols-4 gap-2">
                  {SUITS.map((s) => (
                    <button key={s} type="button" aria-pressed={cfg.suits.includes(s)} onClick={() => toggleSuit(s)}
                      className={cn("mv-press flex flex-col items-center gap-0.5 rounded-2xl border py-2 focus-visible:outline-2 focus-visible:outline-ring", cfg.suits.includes(s) ? "border-primary bg-primary/10" : "border-line bg-sunken opacity-60")}>
                      <span className="text-3xl leading-none" style={{ color: s === "herz" || s === "karo" ? "#ff5a63" : undefined }} aria-hidden="true">{SUIT_SYMBOL[s]}</span>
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
              {/* Arbeitsfläche: alle Karten im Überblick, nicht gewählte gedimmt */}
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
                  <Label htmlFor="dk-count-auto" className="min-w-0 text-sm">{t("Kartenzahl automatisch passend zur Zeit")}<span className="block text-xs font-normal text-foreground/70">{countAuto ? t("Vorschlag: {n} Karten", { n: eff.count }) : t("{n} von {m} Karten, zufällig gleichmäßig über die Farben gezogen", { n: Math.min(cfg.count, max), m: max })}</span></Label>
                  <Switch id="dk-count-auto" checked={countAuto} onCheckedChange={setCountAuto} />
                </div>
                {!countAuto && (
                  <Slider min={Math.min(4, max)} max={max} step={1} value={[Math.min(cfg.count, max)]} onValueChange={(v) => set({ count: v[0] })} aria-label={t("Anzahl Karten")} />
                )}
              </div>
              <Segmented label={t("Joker")} value={cfg.jokers} onChange={(v) => set({ jokers: v as 0 | 1 | 2 }, cfg.jokerRule === "bonus" && !cfg.bonus)} options={[0, 1, 2].map((n) => ({ value: n, label: String(n) }))} />
              {cfg.jokers > 0 && <Segmented label={t("Joker bedeutet")} value={cfg.jokerRule} onChange={(v) => set({ jokerRule: v })} options={[{ value: "pause", label: t("60 s Pause") }, { value: "bonus", label: t("Bonus-Aufgabe") }, { value: "wahl", label: t("Freie Wahl") }]} />}
              {hasFace && <Segmented label={t("Bildkarten (Bube, Dame, König)")} value={cfg.faceRule} onChange={(v) => set({ faceRule: v })} options={[{ value: "zehn", label: t("zählen 10") }, { value: "aufsteigend", label: t("zählen 11–13") }, { value: "spezial", label: t("Spezialübung") }]} />}
              {hasAce && <Segmented label={t("Ass")} value={cfg.aceRule} onChange={(v) => set({ aceRule: v })} options={[{ value: "elf", label: t("zählt 11") }, { value: "eins", label: t("zählt 1") }, { value: "spezial", label: t("Spezialübung") }]} />}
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

          {step === 3 && (
            <section aria-labelledby="dk-s4" className="space-y-3">
              <div className="flex items-end justify-between gap-2">
                <h3 id="dk-s4" className="text-lg font-semibold">{t("Eine Übung je Farbe")}</h3>
                <Button variant="ghost" size="sm" onClick={() => setCfg((c) => withPlan(c))}><Shuffle aria-hidden="true" />{t("Neu vorschlagen")}</Button>
              </div>
              {replanned && <p className="text-xs text-foreground/75">{t("Passend zu Ausrüstung, Niveau und Schwerpunkt vorgeschlagen – alles tauschbar.")}</p>}
              <ul className="space-y-2">
                {cfg.suits.map((s) => planRow(s, cfg.plan[s], <span style={{ color: s === "herz" || s === "karo" ? "#ff5a63" : undefined }}>{SUIT_SYMBOL[s]}<span className="sr-only">{suitName(s)}</span></span>))}
                {needSpecial && planRow("special", cfg.special, <span className="text-xl font-bold">{t("B·D·K")}</span>)}
                {cfg.jokers > 0 && cfg.jokerRule === "bonus" && planRow("bonus", cfg.bonus, <span className="text-[#a78bfa]">★</span>)}
              </ul>
            </section>
          )}

          {step === 4 && (
            <section aria-labelledby="dk-s5" className="space-y-4">
              <div>
                <Eyebrow>{t("Vorschlag")}</Eyebrow>
                <h3 id="dk-s5" className="text-xl font-semibold tracking-tight">{sci.headline}</h3>
              </div>
              <table className="w-full text-sm">
                <caption className="sr-only">{t("Übungen und Umfang je Farbe")}</caption>
                <thead><tr className="text-left text-xs text-foreground/70"><th scope="col" className="pb-1 font-medium">{t("Farbe")}</th><th scope="col" className="pb-1 font-medium">{t("Übung")}</th><th scope="col" className="pb-1 text-right font-medium">{t("je Karte")}</th><th scope="col" className="pb-1 text-right font-medium">{partyOf(eff) ? t("für dich") : t("gesamt")}</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {eff.suits.map((s) => {
                    const sp = eff.plan[s]; const ex = gById(sp.exId);
                    const share = partyOf(eff)?.mode === "abwechselnd" ? 1 / nPlayers : 1;
                    const tot = (est.perEx.find((x) => x.suit === s && x.exId === sp.exId)?.amount ?? 0) * share;
                    return (
                      <tr key={s}>
                        <td className="py-2 text-xl" style={{ color: s === "herz" || s === "karo" ? "#ff5a63" : undefined }}><span aria-hidden="true">{SUIT_SYMBOL[s]}</span><span className="sr-only">{suitName(s)}</span></td>
                        <td className="py-2 font-medium">{gName(ex)}{sp.kg ? <span className="text-foreground/70"> · {sp.kg} kg</span> : null}</td>
                        <td className="py-2 text-right tabular-nums">{amountOf(sp, lo)}–{amountOf(sp, hi)} {unitOf(sp)}</td>
                        <td className="py-2 text-right font-semibold tabular-nums">{Math.round(tot)} {unitOf(sp)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="space-y-2 rounded-2xl border border-line p-3">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="dk-mult" className="min-w-0 text-sm">{t("Wiederholungen automatisch an die Zeit anpassen")}<span className="block text-xs font-normal text-foreground/70">{t("Faktor ×{f} auf alle Kartenwerte", { f: num(eff.mult) })}</span></Label>
                  <Switch id="dk-mult" checked={cfg.auto} onCheckedChange={(v) => set({ auto: v, mult: eff.mult })} />
                </div>
                {!cfg.auto && <Slider min={0.5} max={3} step={0.25} value={[cfg.mult]} onValueChange={(v) => set({ mult: v[0] })} aria-label={t("Faktor")} />}
                <p className="flex items-center gap-1.5 text-sm"><Timer className="size-4 text-primary" aria-hidden="true" />{t("Geschätzt {m} Min für {c} Karten (Ziel {z} Min)", { m: Math.round(est.sec / 60), c: est.cards, z: cfg.minutes })}</p>
              </div>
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

        <footer className="flex items-center gap-2 border-t border-line bg-background/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          {step > 0 ? <Button variant="outline" className="h-12" onClick={() => setStep(step - 1)}><ArrowLeft aria-hidden="true" />{t("Zurück")}</Button> : <span className="text-xs text-foreground/70">{t("≈ {m} Min · {c} Karten", { m: Math.round(est.sec / 60), c: est.cards })}</span>}
          <span className="flex-1" />
          {step < 4 && <Button variant="ghost" className="h-12" onClick={() => setStep(4)}>{t("Zum Vorschlag")}</Button>}
          {step < 4 ? <Button className="h-12" onClick={() => setStep(step + 1)}>{t("Weiter")}<ArrowRight aria-hidden="true" /></Button>
            : <Button className="mv-cta h-12 px-5 text-base" onClick={start}><span className="mv-shine" aria-hidden="true" /><Shuffle aria-hidden="true" />{t("Mischen & los")}</Button>}
        </footer>
        <ExercisePicker open={!!pickFor} onOpenChange={(v) => { if (!v) setPickFor(null); }} cfg={eff} exclusions={exclusions} skip={gym.prefs.skip} current={pickFor ? (pickFor === "special" ? cfg.special?.exId : pickFor === "bonus" ? cfg.bonus?.exId : cfg.plan[pickFor].exId) : undefined} onPick={choose}
          title={pickFor && pickFor !== "special" && pickFor !== "bonus" ? t("Übung für {s}", { s: suitName(pickFor) }) : pickFor === "special" ? t("Spezialübung") : t("Bonus-Aufgabe")} />
      </SheetContent>
    </Sheet>
  );
}

/** Übung wählen: Suche + Bewegungsmuster, nur was zu Ausrüstung, Niveau und Ausschlüssen passt. */
function ExercisePicker({ open, onOpenChange, cfg, exclusions, skip, current, onPick, title }: {
  open: boolean; onOpenChange: (v: boolean) => void; cfg: DeckConfig; exclusions: Tag[]; skip?: string[]; current?: string; onPick: (ex: GymEx) => void; title: string;
}) {
  const [q, setQ] = useState("");
  const cur = current ? gById(current) : undefined;
  const [pat, setPat] = useState<string>("alle");
  const list = useMemo(() => GYM.filter((g) => deckOk(g, cfg, { exclusions, skip }) && (pat === "alle" || g.pattern === pat) && (!q || `${g.de} ${g.en}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => Number(b.pattern === cur?.pattern) - Number(a.pattern === cur?.pattern) || a.lvl - b.lvl), [cfg, exclusions, skip, pat, q, cur?.pattern]);
  const pats = useMemo(() => [...new Set(GYM.filter((g) => deckOk(g, cfg, { exclusions, skip })).map((g) => g.pattern))], [cfg, exclusions, skip]);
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

