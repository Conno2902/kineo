import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Play, Save, Trash2, X, ListPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel, Eyebrow } from "@/components/movelet-ui";
import { EXERCISES, buildCustomRoutine, fmt, type PosMode } from "@/data/movelet";
import { exName, t, tn } from "@/i18n";

export interface SavedRoutine { id: string; name: string; ids: string[] }

/** Baukasten für eigene Routinen: per Griff umsortieren (Finger, Maus, Stift, Pfeiltasten), benennen, speichern, starten. */
export function RoutineBuilder({ draft, setDraft, saved, onSave, onDelete, onStart, onLoad, posMode }: {
  draft: string[]; setDraft: (ids: string[]) => void; saved: SavedRoutine[];
  onSave: (name: string, ids: string[]) => void; onDelete: (id: string) => void; onStart: (ids: string[]) => void; onLoad: (ids: string[]) => void; posMode: PosMode;
}) {
  const [name, setName] = useState("");
  const total = draft.length ? buildCustomRoutine(draft, posMode).totalSecs : 0;
  /** Übung von Position i nach j verschieben (die anderen rücken nach). */
  const moveTo = (i: number, j: number) => {
    if (i === j || j < 0 || j >= draft.length) return;
    const a = [...draft]; const [x] = a.splice(i, 1); a.splice(j, 0, x); setDraft(a);
  };
  /* Ziehen & Ablegen am Griff – wie in der Workout-Vorschau im Studio */
  const rowRefs = useRef<Map<number, HTMLLIElement>>(new Map());
  const [drag, setDrag] = useState<{ k: number; y0: number; dy: number; over: number } | null>(null);
  const [live, setLive] = useState("");
  const vibrate = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* ohne Vibration */ } };
  const onGripDown = (e: React.PointerEvent<HTMLButtonElement>, k: number) => {
    if (draft.length < 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = false;
    setDrag({ k, y0: e.clientY, dy: 0, over: k }); vibrate(10);
  };
  const onGripMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    let over = drag.k;
    rowRefs.current.forEach((el, j) => {
      if (j === drag.k) return;
      const r = el.getBoundingClientRect(); const mid = r.top + r.height / 2;
      if (j > drag.k && e.clientY > mid) over = Math.max(over, j);
      if (j < drag.k && e.clientY < mid) over = Math.min(over, j);
    });
    if (over !== drag.over) vibrate(5);
    if (Math.abs(e.clientY - drag.y0) > 4) moved.current = true;
    setDrag({ ...drag, dy: e.clientY - drag.y0, over });
  };
  const onGripUp = () => {
    if (drag && drag.over !== drag.k) {
      setPicked(null);
      const ex = EXERCISES.find((x) => x.id === draft[drag.k]);
      moveTo(drag.k, drag.over);
      if (ex) setLive(t("{name} jetzt an Position {n}", { name: exName(ex), n: drag.over + 1 }));
    }
    setDrag(null);
  };
  /** Antippen oder Enter auf dem Griff: ↑/↓ für genau diese Übung einblenden (Tastatur & Screenreader). */
  const [picked, setPicked] = useState<number | null>(null);
  const moved = useRef(false);
  const step = (k: number, d: -1 | 1) => {
    const j = k + d; if (j < 0 || j >= draft.length) return;
    const ex = EXERCISES.find((x) => x.id === draft[k]);
    moveTo(k, j); setPicked(j);
    if (ex) setLive(t("{name} jetzt an Position {n}", { name: exName(ex), n: j + 1 }));
  };
  return (
    <Panel className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <div><Eyebrow>{t("Pausen-Baukasten")}</Eyebrow><h2 className="mt-0.5 font-semibold">{t("Meine Pause")}</h2></div>
        {draft.length > 0 && <span className="text-sm tabular-nums text-foreground/80">{tn(draft.length, "{n} Übung", "{n} Übungen")} · {fmt(total)}</span>}
      </div>
      {draft.length === 0 ? (
        <p className="flex gap-2 rounded-xl border border-dashed border-line-strong p-3 text-sm text-foreground/85"><ListPlus className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{t("Wähle links eine Übung und tippe auf „Zur Pause“, um deine eigene Abfolge zusammenzustellen.")}</p>
      ) : (
        <>
        {draft.length > 1 && <p className="text-[11px] text-foreground/65">{t("Am Griff ⠿ ziehen zum Umsortieren – oder Griff antippen für ↑/↓.")}</p>}
        <ol className="space-y-1.5">
          {draft.map((id, i) => {
            const ex = EXERCISES.find((e) => e.id === id);
            if (!ex) return null;
            const dragging = drag?.k === i;
            const target = drag && drag.over === i && drag.k !== i;
            return (
              <li key={`${id}-${i}`} ref={(el) => { if (el) rowRefs.current.set(i, el); else rowRefs.current.delete(i); }}
                style={dragging ? { transform: `translateY(${drag.dy}px)` } : undefined}
                className={cn("relative flex items-center gap-1.5 rounded-lg border border-line bg-sunken py-1 pl-1 pr-2 text-sm transition-shadow",
                  dragging && "z-10 border-primary bg-background shadow-2xl",
                  target && (drag!.over > drag!.k ? "shadow-[0_3px_0_var(--primary)]" : "shadow-[0_-3px_0_var(--primary)]"))}>
                {draft.length > 1 ? (
                  <button type="button"
                    className="grid h-10 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-md text-foreground/50 hover:bg-background/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
                    aria-label={t("{name} verschieben – Position {n} von {m}", { name: exName(ex), n: i + 1, m: draft.length })}
                    aria-roledescription={t("Griff zum Verschieben")}
                    onPointerDown={(e) => onGripDown(e, i)} onPointerMove={onGripMove} onPointerUp={onGripUp} onPointerCancel={() => setDrag(null)}
                    aria-expanded={picked === i}
                    onClick={() => { if (moved.current) { moved.current = false; return; } setPicked(picked === i ? null : i); }}>
                    <GripVertical className="size-4" aria-hidden="true" />
                  </button>
                ) : <span className="w-1 shrink-0" aria-hidden="true" />}
                <span className="w-5 text-center text-xs font-semibold tabular-nums text-foreground/70">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{exName(ex)}</span>
                {picked === i && (<>
                  <Button variant="secondary" size="icon" className="size-10 sm:size-8" onClick={() => step(i, -1)} disabled={i === 0} aria-label={t("{name} nach oben", { name: exName(ex) })}><ArrowUp aria-hidden="true" /></Button>
                  <Button variant="secondary" size="icon" className="size-10 sm:size-8" onClick={() => step(i, 1)} disabled={i === draft.length - 1} aria-label={t("{name} nach unten", { name: exName(ex) })}><ArrowDown aria-hidden="true" /></Button>
                </>)}
                <Button variant="ghost" size="icon" className="size-10 sm:size-8" onClick={() => { setPicked(null); setDraft(draft.filter((_, k) => k !== i)); }} aria-label={t("{name} entfernen", { name: exName(ex) })}><X aria-hidden="true" /></Button>
              </li>
            );
          })}
        </ol>
        <p className="sr-only" aria-live="polite">{live}</p>
        </>
      )}
      {draft.length > 0 && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Button className="mv-cta flex-1" onClick={() => onStart(draft)}><span className="mv-shine" aria-hidden="true" /><Play aria-hidden="true" />{t("Jetzt starten")}</Button>
            <Button variant="outline" onClick={() => setDraft([])}>{t("Leeren")}</Button>
          </div>
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; onSave(name.trim(), draft); setName(""); }}>
            <div className="flex-1 space-y-1"><Label htmlFor="rb-name" className="text-xs">{t("Name")}</Label><Input id="rb-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("z. B. Mein Morgenstart")} className="h-10" maxLength={40} /></div>
            <Button type="submit" variant="outline" className="h-10" disabled={!name.trim()}><Save aria-hidden="true" />{t("Speichern")}</Button>
          </form>
        </div>
      )}
      {saved.length > 0 && (
        <div className="space-y-1.5 border-t border-line pt-3">
          <Eyebrow>{t("Gespeichert")}</Eyebrow>
          <ul className="space-y-1.5">
            {saved.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-sm">
                <button type="button" className="min-w-0 flex-1 truncate rounded text-left hover:text-primary focus-visible:outline-2 focus-visible:outline-ring" onClick={() => onLoad(r.ids)}>{r.name} <span className="text-foreground/70">· {tn(r.ids.length, "{n} Übung", "{n} Übungen")}</span></button>
                <Button variant="ghost" size="icon" className="size-10 sm:size-8" onClick={() => onStart(r.ids)} aria-label={t("{name} starten", { name: r.name })}><Play aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon" className="size-10 sm:size-8" onClick={() => onDelete(r.id)} aria-label={t("{name} löschen", { name: r.name })}><Trash2 aria-hidden="true" /></Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
