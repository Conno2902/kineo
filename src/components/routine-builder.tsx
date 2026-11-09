import { useState } from "react";
import { ArrowDown, ArrowUp, Play, Save, Trash2, X, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel, Eyebrow } from "@/components/movelet-ui";
import { EXERCISES, buildCustomRoutine, fmt, type PosMode } from "@/data/movelet";
import { exName, t, tn } from "@/i18n";

export interface SavedRoutine { id: string; name: string; ids: string[] }

/** Baukasten für eigene Routinen: Reihenfolge ändern, benennen, speichern, starten. */
export function RoutineBuilder({ draft, setDraft, saved, onSave, onDelete, onStart, onLoad, posMode }: {
  draft: string[]; setDraft: (ids: string[]) => void; saved: SavedRoutine[];
  onSave: (name: string, ids: string[]) => void; onDelete: (id: string) => void; onStart: (ids: string[]) => void; onLoad: (ids: string[]) => void; posMode: PosMode;
}) {
  const [name, setName] = useState("");
  const total = draft.length ? buildCustomRoutine(draft, posMode).totalSecs : 0;
  const move = (i: number, d: -1 | 1) => { const a = [...draft]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setDraft(a); };
  return (
    <Panel className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <div><Eyebrow>{t("Pausen-Baukasten")}</Eyebrow><h2 className="mt-0.5 font-semibold">{t("Meine Pause")}</h2></div>
        {draft.length > 0 && <span className="text-sm tabular-nums text-foreground/80">{tn(draft.length, "{n} Übung", "{n} Übungen")} · {fmt(total)}</span>}
      </div>
      {draft.length === 0 ? (
        <p className="flex gap-2 rounded-xl border border-dashed border-line-strong p-3 text-sm text-foreground/85"><ListPlus className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{t("Wähle links eine Übung und tippe auf „Zur Pause“, um deine eigene Abfolge zusammenzustellen.")}</p>
      ) : (
        <ol className="space-y-1.5">
          {draft.map((id, i) => {
            const ex = EXERCISES.find((e) => e.id === id);
            if (!ex) return null;
            return (
              <li key={`${id}-${i}`} className="flex items-center gap-2 rounded-lg border border-line bg-sunken px-2 py-1.5 text-sm">
                <span className="w-5 text-center text-xs font-semibold tabular-nums text-foreground/70">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{exName(ex)}</span>
                <Button variant="ghost" size="icon" className="size-10 sm:size-8" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t("{name} nach oben", { name: exName(ex) })}><ArrowUp aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon" className="size-10 sm:size-8" onClick={() => move(i, 1)} disabled={i === draft.length - 1} aria-label={t("{name} nach unten", { name: exName(ex) })}><ArrowDown aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon" className="size-10 sm:size-8" onClick={() => setDraft(draft.filter((_, k) => k !== i))} aria-label={t("{name} entfernen", { name: exName(ex) })}><X aria-hidden="true" /></Button>
              </li>
            );
          })}
        </ol>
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
