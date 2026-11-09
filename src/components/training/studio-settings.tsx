// „Mein Studio“: gemeinsame Einstellungen fürs Training (vorhandene Gewichte, Ergometer-Werte, Gesundheits-Check).
// Liegt im Profil, damit Planen und Start im Studio schlank bleiben; der Gesundheits-Check wird auch vor dem ersten Training abgefragt.
import { AreaLook } from "@/components/studio-look-settings";
import { useAppearance } from "@/lib/appearance";
import { useEffect, useState } from "react";
import { Check, EyeOff, HeartPulse, Music, Undo2, Volume2 } from "lucide-react";
import { gById } from "@/data/gym";
import { gName } from "@/components/training/training-shared";
import { Input } from "@/components/ui/input";
import { safeUrl } from "@/lib/safe-url";
import { studioOf } from "@/lib/gym-studio";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel } from "@/components/movelet-ui";
import { StudioProfile } from "@/components/training/studio-profile";
import { ErgBenchFields } from "@/components/training/plan-panels";
import { t, locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { GYM_DEFAULT, type GymStore } from "@/lib/gym-store";

export function StudioSettings({ gym, setGym }: { gym: GymStore; setGym: (fn: (g: GymStore) => GymStore) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <StudioProfile value={gym.studio} onChange={(st) => setGym((g) => ({ ...g, studio: st }))} />
      <MusicField value={gym.studio?.music} onChange={(music) => setGym((g) => ({ ...g, studio: { ...studioOf(g.studio), music } }))} />
      <Panel className="flex flex-wrap items-center gap-3 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><Volume2 className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t("Coach-Stimme & Ansagen")}</p>
          <p className="text-xs text-foreground/70">{t("Stimme, Tempo und wie viel der Coach spricht stellst du an einer Stelle ein – im Profil, gültig für Büro und Studio. Im Workout erreichst du sie zusätzlich über das Zahnrad.")}</p>
        </div>
        <Button variant="outline" className="h-11" onClick={() => window.dispatchEvent(new CustomEvent("kineo:profil", { detail: "prof-coach" }))}>{t("Im Profil einstellen")}</Button>
      </Panel>
      <StudioLookPanel />
      <Panel className="space-y-4 p-5">
        <ErgBenchFields value={gym.prefs.erg} onChange={(erg) => setGym((g) => ({ ...g, prefs: { ...GYM_DEFAULT.prefs, ...g.prefs, erg } }))} />
        <div className="border-t border-line pt-4">
          <p className="text-sm font-semibold">{t("Gesundheits-Check")}</p>
          <p className="mb-2 text-xs text-foreground/70">{gym.health ? t("Zuletzt am {d}.", { d: new Date(gym.health.at).toLocaleDateString(locale()) }) : t("Noch nicht ausgefüllt – dauert etwa eine Minute.")}</p>
          <Button variant="outline" onClick={() => setOpen(true)}><HeartPulse aria-hidden="true" />{gym.health ? t("Gesundheits-Check wiederholen") : t("Gesundheits-Check (1 Min)")}</Button>
        </div>
      </Panel>
      <SkippedList ids={gym.prefs.skip ?? []} onRestore={(id) => setGym((g) => ({ ...g, prefs: { ...GYM_DEFAULT.prefs, ...g.prefs, skip: (g.prefs.skip ?? []).filter((x) => x !== id) } }))} />
      <HealthCheck open={open} onOpenChange={setOpen} health={gym.health} onSave={(flags, cleared) => { setGym((g) => ({ ...g, health: { at: new Date().toISOString(), flags, cleared } })); setOpen(false); }} />
    </div>
  );
}

/** Übungen, die es im eigenen Studio nicht gibt – Kineo schlägt sie nicht mehr vor; hier wieder einblenden. */
function SkippedList({ ids, onRestore }: { ids: string[]; onRestore: (id: string) => void }) {
  const list = ids.map((id) => gById(id)).filter((x) => !!x);
  return (
    <Panel className="space-y-2 p-5">
      <p className="flex items-center gap-1.5 text-sm font-semibold"><EyeOff className="size-4 text-primary" aria-hidden="true" />{t("Gibt es in meinem Studio nicht")}</p>
      {list.length === 0 ? (
        <p className="text-xs text-foreground/70">{t("Fehlt dir ein Gerät, tippe im Training auf „Belegt?“ › „Gibt es in meinem Studio nicht“. Kineo schlägt die Übung dann nicht mehr vor.")}</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((ex) => (
            <li key={ex.id} className="flex items-center gap-2 py-1.5">
              <span className="min-w-0 flex-1 truncate text-sm">{gName(ex)}</span>
              <Button variant="ghost" size="sm" className="min-h-10" onClick={() => onRestore(ex.id)}><Undo2 aria-hidden="true" />{t("Wieder einblenden")}</Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Musik: Link zur eigenen Playlist – im Training ein Tipp, die Musik-App öffnet sich, Signaltöne laufen darüber. */
function MusicField({ value, onChange }: { value?: string; onChange: (v?: string) => void }) {
  const [txt, setTxt] = useState(value ?? "");
  const valid = !txt.trim() || (/^https:\/\//i.test(txt.trim()) && !!safeUrl(txt.trim()));
  const commit = () => { const v = txt.trim(); if (!v) onChange(undefined); else if (valid) onChange(v); };
  return (
    <Panel className="space-y-2 p-5">
      <p className="flex items-center gap-1.5 text-sm font-semibold"><Music className="size-4 text-primary" aria-hidden="true" />{t("Musik im Studio")}</p>
      <p className="text-xs text-foreground/70">{t("Link zu deiner Trainings-Playlist (Spotify, Apple Music, YouTube Music …). Im Training öffnet ein Tipp auf das Noten-Symbol die Musik-App – Kineos Signaltöne laufen über die Musik.")}</p>
      <Label htmlFor="music-url" className="sr-only">{t("Playlist-Link")}</Label>
      <Input id="music-url" type="url" inputMode="url" placeholder="https://open.spotify.com/playlist/…" value={txt} onChange={(e) => setTxt(e.target.value)} onBlur={commit} className="h-11" />
      {!valid && <p className="text-xs text-warn">{t("Bitte einen https-Link einfügen, z. B. über „Teilen › Link kopieren“ in Spotify.")}</p>}
      <p className="text-[11px] text-foreground/60">{t("Steuern (Pause, Weiter) geht direkt in der Musik-App oder am Sperrbildschirm. Eine Fernsteuerung aus Kineo heraus bräuchte ein Spotify-Premium-Konto plus eigene Spotify-Entwickler-Freigabe.")}</p>
    </Panel>
  );
}

const HEALTH_Q = [
  "Hat dir eine Ärztin oder ein Arzt gesagt, dass du eine Herzerkrankung oder Bluthochdruck hast?",
  "Hast du in Ruhe, im Alltag oder beim Sport Schmerzen in der Brust?",
  "Hast du in den letzten 12 Monaten wegen Schwindel das Gleichgewicht oder das Bewusstsein verloren?",
  "Wurde bei dir eine andere chronische Erkrankung festgestellt?",
  "Nimmst du verschreibungspflichtige Medikamente wegen einer chronischen Erkrankung?",
  "Hast du ein Knochen-, Gelenk- oder Weichteilproblem, das durch mehr Training schlimmer werden könnte?",
  "Hat man dir geraten, nur unter ärztlicher Aufsicht zu trainieren?",
];

export function HealthCheck({ open, onOpenChange, health, onSave }: { open: boolean; onOpenChange: (v: boolean) => void; health?: GymStore["health"]; onSave: (flags: boolean, cleared: boolean) => void }) {
  const [ans, setAns] = useState<(boolean | null)[]>(() => HEALTH_Q.map(() => null));
  const [cleared, setCleared] = useState(!!health?.cleared);
  useEffect(() => { if (open) { setAns(HEALTH_Q.map(() => null)); setCleared(!!health?.cleared); } }, [open, health?.cleared]);
  const flags = ans.some((a) => a === true);
  const complete = ans.every((a) => a !== null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mv-train max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Gesundheits-Check vor dem Training")}</DialogTitle>
          <DialogDescription>{t("Angelehnt an den PAR-Q+ Fragebogen. Deine Antworten bleiben auf deinem Gerät.")}</DialogDescription>
        </DialogHeader>
        <ol className="space-y-3">
          {HEALTH_Q.map((q, k) => (
            <li key={q} className="space-y-1.5">
              <p className="text-sm">{k + 1}. {t(q)}</p>
              <div className="flex gap-2">
                {[false, true].map((v) => (
                  <button key={String(v)} type="button" aria-pressed={ans[k] === v} onClick={() => setAns((a) => a.map((x, j) => (j === k ? v : x)))}
                    className={cn("h-9 rounded-lg border px-4 text-sm font-medium", ans[k] === v ? (v ? "border-[var(--mv-warn)] bg-[var(--mv-warn)]/20" : "border-primary bg-primary/15") : "border-line bg-sunken")}>{v ? t("Ja") : t("Nein")}</button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        {flags && (
          <div className="space-y-2 rounded-xl border border-[var(--mv-warn)]/60 bg-[var(--mv-warn)]/10 p-3 text-sm">
            <p>{t("Mindestens eine Antwort ist „Ja“. Bitte kläre vor intensivem Training ärztlich ab, was für dich passt. Bis dahin schlägt Kineo nur lockere Workouts vor.")}</p>
            <div className="flex items-start gap-2"><Switch id="hc-ok" checked={cleared} onCheckedChange={setCleared} /><Label htmlFor="hc-ok">{t("Ich habe eine ärztliche Freigabe für intensives Training.")}</Label></div>
          </div>
        )}
        <DialogFooter><Button disabled={!complete} onClick={() => onSave(flags, flags && cleared)}><Check aria-hidden="true" />{t("Speichern")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Aussehen des Studios direkt hier änderbar (dieselbe Einstellung wie im Profil › Aussehen › Studio). */
function StudioLookPanel() {
  const [look, setLook] = useAppearance();
  return (
    <Panel className="space-y-3 p-5">
      <p className="text-sm font-semibold">{t("Studio-Aussehen")}</p>
      <p className="text-xs text-foreground/70">{t("Motto und Farbe fürs Studio – dieselbe Einstellung wie unter Profil › Aussehen › Studio.")}</p>
      <AreaLook world="studio" value={look} onChange={setLook} />
    </Panel>
  );
}
