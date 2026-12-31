// Schaltet eine Zusatzfunktion frei, wenn ein Lizenzmodell eingeschaltet ist.
// Ohne Lizenzmodell (kein publicKey in kineo-web.json) rendert ProGate einfach den Inhalt –
// damit bleibt die App frei, solange der Betreiber kein Lizenzmodell aktiviert.
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/movelet-ui";
import { t as tr } from "@/i18n";
import { useLicence } from "@/lib/use-licence";

export function ProGate({ title, hint, children, onOpenLicence }: { title: string; hint: string; children: React.ReactNode; onOpenLicence?: () => void }) {
  const { enabled, pro } = useLicence();
  if (!enabled || pro) return <>{children}</>;
  return (
    <Panel className="space-y-3 border-primary/30 p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><Lock className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-base font-semibold">
            {title}
            <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">Pro</span>
          </p>
          <p className="text-sm text-foreground/80">{hint}</p>
        </div>
      </div>
      {onOpenLicence && (
        <Button variant="outline" className="h-11" onClick={onOpenLicence}>{tr("Lizenzschlüssel eingeben")}</Button>
      )}
    </Panel>
  );
}
