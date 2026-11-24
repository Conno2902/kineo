// Wissensbox-Quiz „Stimmt das?“ (Welle 11): fünf Aussagen je Runde, Karte dreht sich zur Auflösung mit Quelle.
// Jede Auflösung deckt den zugehörigen Wissenshappen in der Wissensbox auf.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Flame, Lightbulb, RotateCcw, Sparkles, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BITE_KIND_LABEL, markBiteSeen } from "@/data/knowledge";
import { biteOf, loadQuiz, pickRound, recordAnswer, recordRound, QUIZ, type QuizItem } from "@/data/quiz";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

type Answer = { pick: boolean; ok: boolean; fresh: boolean };

export function KnowledgeQuiz({ onCollection }: { onCollection?: () => void }) {
  const [salt, setSalt] = useState(() => String(Date.now()));
  const round = useMemo(() => pickRound(5, salt), [salt]);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [streak, setStreak] = useState(0);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const q: QuizItem | undefined = round[i];
  const a = answers[i];
  const done = i >= round.length;
  const score = answers.filter((x) => x.ok).length;
  const fresh = answers.filter((x) => x.fresh).length;
  const known = done ? Object.values(loadQuiz().ans).filter((x) => x.ok).length : 0;
  const recorded = useRef("");
  useEffect(() => { if (a) resultRef.current?.focus({ preventScroll: true }); }, [a]);
  useEffect(() => { if (done && recorded.current !== salt) { recorded.current = salt; recordRound(score); } }, [done, score, salt]);
  const answer = (pick: boolean) => {
    if (!q || a) return;
    const ok = pick === q.truth;
    recordAnswer(q.id, ok);
    const isNew = markBiteSeen(q.bite);
    setAnswers((list) => { const next = [...list]; next[i] = { pick, ok, fresh: isNew }; return next; });
    setStreak((x) => (ok ? x + 1 : 0));
  };
  const next = () => setI((x) => x + 1);
  const again = () => { setSalt(String(Date.now())); setI(0); setAnswers([]); setStreak(0); };

  if (done) {
    const R = 34, C = 2 * Math.PI * R;
    return (
      <div className="mv-qz-sum space-y-4 rounded-3xl border border-line bg-glass p-5 text-center" role="status">
        <div className="relative mx-auto grid size-28 place-items-center">
          <svg viewBox="0 0 80 80" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
            <circle cx="40" cy="40" r={R} fill="none" stroke="var(--mv-track)" strokeWidth="7" />
            <circle className="mv-kb-ring" cx="40" cy="40" r={R} fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(C * score) / round.length} ${C}`} />
          </svg>
          <span><span className="block text-3xl font-bold tabular-nums">{score}<span className="text-lg text-foreground/60">/{round.length}</span></span><span className="text-[11px] text-foreground/70">{t("richtig")}</span></span>
        </div>
        <p className="text-lg font-semibold">{score === round.length ? t("Alles richtig – Wissen mit Quelle!") : score >= 3 ? t("Stark – das sitzt.") : t("Gut, dass du es jetzt weißt.")}</p>
        <p className="text-sm text-foreground/80">
          {fresh > 0 ? t("{n} neue Wissenshappen in deiner Wissensbox.", { n: fresh }) : t("Alle Auflösungen kanntest du schon aus der Wissensbox.")}
          {" "}{t("Insgesamt {k} von {all} Aussagen richtig eingeordnet.", { k: known, all: QUIZ.length })}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button className="mv-cta h-11 rounded-xl" onClick={again}><span className="mv-shine" aria-hidden="true" /><RotateCcw aria-hidden="true" />{t("Noch eine Runde")}</Button>
          {onCollection && <Button variant="outline" className="h-11 rounded-xl" onClick={onCollection}><Lightbulb aria-hidden="true" />{t("Zur Sammlung")}</Button>}
        </div>
      </div>
    );
  }
  if (!q) return null;
  const bite = biteOf(q);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <ol className="flex items-center gap-1.5" aria-label={t("Frage {a} von {b}", { a: i + 1, b: round.length })}>
          {round.map((x, k) => (
            <li key={x.id} className={cn("h-2 w-7 rounded-full transition-colors", k < i || (k === i && a) ? (answers[k]?.ok ? "bg-primary shadow-[0_0_10px_var(--primary)]" : "bg-[var(--mv-warn)]") : k === i ? "bg-foreground/40" : "bg-track")}>
              <span className="sr-only">{k < i || (k === i && a) ? (answers[k]?.ok ? t("richtig") : t("daneben")) : k === i ? t("aktuell") : t("offen")}</span>
            </li>
          ))}
        </ol>
        {streak >= 2 && <span className="mv-qz-streak flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold text-primary"><Flame className="size-3.5" aria-hidden="true" />{t("{n} in Folge", { n: streak })}</span>}
      </div>
      <div className={cn("mv-qz-card relative", a && "mv-qz-flip")} data-ok={a ? String(a.ok) : undefined}>
        <div className="mv-qz-face mv-qz-front rounded-3xl border border-line bg-glass p-5" aria-hidden={!!a}>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary"><Sparkles className="size-3.5" aria-hidden="true" />{t("Stimmt das?")}</p>
          <p className="mt-3 min-h-[5.5rem] text-lg font-semibold leading-snug sm:text-xl">{t(q.claim)}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button className="h-12 rounded-xl text-base" disabled={!!a} onClick={() => answer(true)}><Check aria-hidden="true" />{t("Stimmt")}</Button>
            <Button variant="outline" className="h-12 rounded-xl text-base" disabled={!!a} onClick={() => answer(false)}><X aria-hidden="true" />{t("Stimmt nicht")}</Button>
          </div>
        </div>
        {a && (
          <div className="mv-qz-face mv-qz-back rounded-3xl border p-5" aria-live="polite">
            {a.ok && <span className="mv-qz-burst" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} style={{ ["--k" as string]: k }} />)}</span>}
            <h3 ref={resultRef} tabIndex={-1} className="flex items-center gap-2 text-lg font-bold outline-none">
              <span className={cn("grid size-8 place-items-center rounded-full", a.ok ? "bg-primary text-primary-foreground" : "bg-[var(--mv-warn)] text-black")} aria-hidden="true">{a.ok ? <Check className="size-4.5" /> : <X className="size-4.5" />}</span>
              {a.ok ? t("Richtig!") : t("Knapp daneben")}
            </h3>
            <p className="mt-1 text-sm font-semibold text-foreground/80">{q.truth ? t("Es stimmt.") : t("Es stimmt nicht.")}</p>
            <p className="mt-2 text-xs italic text-foreground/70">„{t(q.claim)}“</p>
            {bite && (
              <>
                <p className="mt-2 text-[15px] leading-snug">{t(bite.text)}</p>
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-foreground/70">
                  <span className="rounded-full bg-glass-strong px-2 py-0.5 font-semibold">{t(BITE_KIND_LABEL[bite.kind])}</span>{t(bite.src)}
                  {a.fresh && <span className="rounded-full bg-primary px-2 py-0.5 font-semibold text-primary-foreground">{t("Neu in deiner Wissensbox")}</span>}
                </p>
              </>
            )}
            <Button className="mt-4 h-11 w-full rounded-xl" onClick={next}>
              {i + 1 < round.length ? <>{t("Weiter")}<ArrowRight aria-hidden="true" /></> : <><Trophy aria-hidden="true" />{t("Auswertung")}</>}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
