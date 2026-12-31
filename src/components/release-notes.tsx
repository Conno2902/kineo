// „Was ist neu?" nach einem Update und die Beta-Kennzeichnung.
// Erscheint einmal je Fassung (nicht bei der ersten Installation) und lässt sich im Profil
// jederzeit wieder öffnen.
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { t as tr } from "@/i18n";
import { APP_VERSION, RELEASES, currentRelease, markWhatsNewSeen, whatsNewDue, type ReleaseChannel } from "@/lib/release";
import { webConfig } from "@/lib/platform";

/** Kanal aus kineo-web.json (leer = stable). */
export function useChannel(): ReleaseChannel {
  const [ch, setCh] = useState<ReleaseChannel>("stable");
  useEffect(() => { void webConfig().then((c) => setCh(c.channel === "beta" ? "beta" : "stable")); }, []);
  return ch;
}

/** Kleines Abzeichen „Beta" für Kopfzeile/Profil – nur im Beta-Kanal. */
export function BetaBadge({ className }: { className?: string }) {
  const ch = useChannel();
  if (ch !== "beta") return null;
  return (
    <span className={className ?? "rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary"}
      title={tr("Beta – du hilfst, Kineo zu verbessern.")}>Beta</span>
  );
}

/** Inhalt des Protokolls (auch im Profil nutzbar). */
export function ReleaseNotes({ limit = 2 }: { limit?: number }) {
  return (
    <div className="space-y-4 text-sm">
      {RELEASES.slice(0, limit).map((r) => (
        <section key={r.version}>
          <h4 className="font-semibold">{r.version} · {tr(r.title)}</h4>
          <p className="text-xs text-foreground/65">{r.at}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-foreground/90">
            {r.items.map((i) => <li key={i}>{tr(i)}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Dialog „Was ist neu?" – automatisch nach einem Update, sonst über das Profil. */
export function WhatsNewDialog({ open, onOpenChange, auto }: { open: boolean; onOpenChange: (v: boolean) => void; auto?: boolean }) {
  const rel = currentRelease();
  const close = () => { markWhatsNewSeen(); onOpenChange(false); };
  if (!rel) return null;
  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(v) : close())}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="size-5 text-primary" aria-hidden="true" />{tr("Was ist neu?")}</DialogTitle>
          <DialogDescription>{auto ? tr("Kineo wurde aktualisiert – das ist neu in {v}.", { v: APP_VERSION }) : tr("Fassung {v}", { v: APP_VERSION })}</DialogDescription>
        </DialogHeader>
        <ReleaseNotes limit={1} />
        <DialogFooter>
          <Button className="h-11" onClick={close}>{tr("Alles klar")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Soll der Hinweis von selbst aufgehen? Nur nach einem Update, nicht beim ersten Start. */
export function whatsNewAutoDue(): boolean {
  try { return whatsNewDue() && localStorage.getItem("movelet:v1") != null; } catch { return false; }
}
