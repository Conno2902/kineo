// Web-Ausgabe für Externe: Begrüßung, Einwilligung für den Geräte-Sync, Rechtliches (Datenschutz, Impressum,
// Gesundheitshinweis) und der Schutz vor vermischten Daten, wenn sich mehrere Personen ein Gerät teilen.
import { useEffect, useState } from "react";
import { Cloud, HeartPulse, Scale, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { t as tr } from "@/i18n";
import { IS_WEB, webConfig, type WebConfig } from "@/lib/platform";
import { startWebLogin, webLoginAvailable } from "@/lib/web-account";
import { BRAND } from "@/lib/brand";

const WELCOME = "kineo:webWelcome";
export const CONSENT = "kineo:consent";
export const SYNC_AFTER_LOGIN = "kineo:syncAfterLogin";
export const OWNER = "kineo:owner";

export function hasConsent(): boolean { try { return !!JSON.parse(localStorage.getItem(CONSENT) ?? "null")?.health; } catch { return false; } }

/** Kurzer Hinweis, dass Kineo keine medizinische Beratung ist. */
export const HEALTH_NOTE = "Kineo ist kein Medizinprodukt und ersetzt keine ärztliche Beratung. Übungen sind Vorschläge für gesunde Erwachsene. Bei Schmerzen, Schwindel oder Atemnot sofort aufhören. Bei Vorerkrankungen, Verletzungen oder in der Schwangerschaft vorher ärztlich abklären. Werte wie Kalorien, Pulszonen oder Fitnessalter sind Schätzungen zur Orientierung.";

function useWebConfig() {
  const [c, setC] = useState<WebConfig>({});
  const [login, setLogin] = useState(false);
  useEffect(() => { void webConfig().then(setC); void webLoginAvailable().then(setLogin); }, []);
  return { cfg: c, loginAvailable: login };
}

/** Rechtliches: Impressum, Datenschutz, Gesundheitshinweis. In beiden Ausgaben erreichbar. */
export function LegalDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { cfg } = useWebConfig();
  const p = cfg.publisher ?? {};
  const who = [p.name, p.address, p.email].filter(Boolean);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tr("Rechtliches")}</DialogTitle>
          <DialogDescription>{tr("Impressum, Datenschutz und Gesundheitshinweis")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 text-sm leading-relaxed text-foreground/90">
          {IS_WEB && (
            <section aria-labelledby="lg-imp">
              <h3 id="lg-imp" className="mb-1 font-semibold">{tr("Impressum")}</h3>
              {who.length
                ? <p className="whitespace-pre-line">{who.join("\n")}</p>
                : <p className="text-foreground/70">{tr("Angaben zur Herausgeberin bzw. zum Herausgeber sind noch nicht hinterlegt (Datei kineo-web.json).")}</p>}
              <p className="mt-1 text-foreground/75">{tr("Privates, nicht kommerzielles Angebot für Bekannte und Partner. Kostenlos und ohne Gewähr.")}</p>
            </section>
          )}
          <section aria-labelledby="lg-ds">
            <h3 id="lg-ds" className="mb-1 font-semibold">{tr("Datenschutz")}</h3>
            {IS_WEB ? (
              <ul className="list-disc space-y-1.5 pl-5">
                <li>{tr("Verantwortlich: die im Impressum genannte Person.")}</li>
                <li>{tr("Ohne Konto bleiben alle Angaben nur in diesem Browser auf deinem Gerät. Es gibt keine Werbung, keine Analyse- oder Tracking-Werkzeuge und keine Cookies zur Wiedererkennung.")}</li>
                <li>{tr("Geräte-Sync (freiwillig): Du meldest dich bei Microsoft an. Kineo legt dann eine Datei „kineo-sync.json“ in deiner eigenen OneDrive unter Apps/Kineo ab – mit Verlauf, Einstellungen, Profil und Körperdaten (z. B. Gewicht, Taille, Ruhepuls). Das sind Gesundheitsdaten; Rechtsgrundlage ist deine ausdrückliche Einwilligung (Art. 6 Abs. 1 a, Art. 9 Abs. 2 a DSGVO). Die Herausgeberin bzw. der Herausgeber hat keinen Zugriff auf deine OneDrive.")}</li>
                <li>{tr("Für Anmeldung und Speicherung ist Microsoft eigenverantwortlich (Datenschutzerklärung von Microsoft). Kineo erhält nur Name, E-Mail und Zugriff auf seinen eigenen App-Ordner.")}</li>
                <li>{tr("Widerruf jederzeit: Geräte-Sync ausschalten und „Alle Daten löschen“ entfernt die Datei. Den Zugriff der App kannst du zusätzlich in deinem Microsoft-Konto unter „Datenschutz › App-Zugriff“ entziehen.")}</li>
                <li>{tr("Beim Aufruf der Seite verarbeitet der Webspace-Anbieter technisch notwendige Zugriffsdaten (z. B. IP-Adresse, Zeitpunkt), um die Seite auszuliefern (Art. 6 Abs. 1 f DSGVO).")}</li>
                <li>{tr("Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit (Export unter Profil › Daten & Datenschutz) und Beschwerde bei einer Datenschutzaufsichtsbehörde.")}</li>
                <li>{tr("Nutzung ab 16 Jahren.")}</li>
              </ul>
            ) : (
              <p>{tr("Deine Angaben liegen in diesem Browser und – wenn du den Geräte-Sync einschaltest – in deiner eigenen OneDrive unter Apps/Kineo. Kalenderdaten werden nur gelesen, nie gespeichert. Andere Personen sehen deine Daten nicht.")}</p>
            )}
          </section>
          <section aria-labelledby="lg-health">
            <h3 id="lg-health" className="mb-1 font-semibold">{tr("Gesundheitshinweis")}</h3>
            <p>{tr(HEALTH_NOTE)}</p>
          </section>
        </div>
        <DialogFooter><Button onClick={() => onOpenChange(false)}>{tr("Schließen")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Einwilligung + Anmeldung für den Geräte-Sync in der Web-Ausgabe. */
export function WebConnectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { loginAvailable } = useWebConfig();
  const [ok, setOk] = useState(hasConsent());
  const [busy, setBusy] = useState(false);
  const [legal, setLegal] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      localStorage.setItem(CONSENT, JSON.stringify({ v: 1, health: true, at: new Date().toISOString() }));
      localStorage.setItem(SYNC_AFTER_LOGIN, "1");
      await startWebLogin();
    } catch { setBusy(false); }
  };
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{tr("Geräte-Sync mit deinem Microsoft-Konto")}</DialogTitle>
            <DialogDescription>{tr("Damit Verlauf, Workouts und Einstellungen auf Laptop, Handy und Tablet gleich sind.")}</DialogDescription>
          </DialogHeader>
          {loginAvailable ? (
            <div className="space-y-3 text-sm">
              <ul className="space-y-2">
                <li className="flex gap-2"><Cloud className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Gespeichert wird eine Datei in DEINER OneDrive (Apps/Kineo). Niemand sonst sieht sie.")}</li>
                <li className="flex gap-2"><Smartphone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Du brauchst ein kostenloses Microsoft-Konto. Hast du keins, kannst du es bei der Anmeldung mit jeder E-Mail-Adresse anlegen.")}</li>
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Jederzeit widerrufbar: Sync aus und „Alle Daten löschen“.")}</li>
              </ul>
              <div className="flex items-start gap-3 rounded-xl border border-line bg-sunken p-3">
                <Checkbox id="wc-consent" checked={ok} onCheckedChange={(v) => setOk(v === true)} className="mt-0.5" />
                <Label htmlFor="wc-consent" className="text-sm font-normal leading-snug">{tr("Ich willige ausdrücklich ein, dass meine Trainings-, Profil- und Körperdaten (z. B. Gewicht, Taille, Ruhepuls – Gesundheitsdaten) in meiner OneDrive gespeichert und zwischen meinen Geräten abgeglichen werden.")}</Label>
              </div>
              <button type="button" className="text-xs underline underline-offset-2 text-foreground/80" onClick={() => setLegal(true)}>{tr("Datenschutz & Impressum lesen")}</button>
            </div>
          ) : (
            <p className="text-sm text-foreground/85">{tr("Auf dieser Seite ist die Anmeldung noch nicht eingerichtet. Deine Daten bleiben vorerst auf diesem Gerät; über Profil › Daten & Datenschutz kannst du eine Sicherung exportieren und auf einem anderen Gerät einspielen.")}</p>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>{tr("Abbrechen")}</Button>
            {loginAvailable && <Button disabled={!ok || busy} onClick={() => void go()}>{busy ? tr("Weiter zu Microsoft …") : tr("Mit Microsoft anmelden")}</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <LegalDialog open={legal} onOpenChange={setLegal} />
    </>
  );
}

/** Begrüßung beim ersten Öffnen der Web-Ausgabe. */
export function WebWelcome({ onConnect }: { onConnect: () => void }) {
  const [open, setOpen] = useState(() => { try { return IS_WEB && !localStorage.getItem(WELCOME) && !new URLSearchParams(window.location.search).get("code"); } catch { return false; } });
  const [legal, setLegal] = useState(false);
  const { loginAvailable } = useWebConfig();
  const close = () => { try { localStorage.setItem(WELCOME, new Date().toISOString()); } catch { /* egal */ } setOpen(false); };
  if (!IS_WEB) return null;
  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { if (!v) close(); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{tr("Willkommen bei {brand}", { brand: BRAND })}</DialogTitle>
            <DialogDescription>{tr("Kurze Bewegungspausen für den Arbeitstag – und Training im Studio.")}</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2.5 text-sm">
            <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Ohne Konto sofort nutzbar. Alles bleibt in diesem Browser auf deinem Gerät.")}</li>
            {loginAvailable && <li className="flex gap-2"><Cloud className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Mehrere Geräte? Melde dich mit deinem Microsoft-Konto an – gespeichert wird nur in deiner eigenen OneDrive.")}</li>}
            <li className="flex gap-2"><HeartPulse className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr(HEALTH_NOTE)}</li>
            <li className="flex gap-2"><Scale className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><button type="button" className="text-left underline underline-offset-2" onClick={() => setLegal(true)}>{tr("Datenschutz & Impressum")}</button></li>
          </ul>
          <DialogFooter className="gap-2 sm:gap-2">
            {loginAvailable && <Button variant="outline" onClick={() => { close(); onConnect(); }}><Cloud aria-hidden="true" />{tr("Mit Microsoft-Konto")}</Button>}
            <Button onClick={close}>{tr("Ohne Konto starten")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <LegalDialog open={legal} onOpenChange={setLegal} />
    </>
  );
}

/** Geteilte Geräte: Gehören die Daten auf diesem Gerät einem anderen Konto, fragen statt mischen. */
export function OwnerGuard({ owner, label, onFresh }: { owner?: string; label?: string; onFresh: () => void }) {
  const [other, setOther] = useState<string | null>(null);
  useEffect(() => {
    if (!owner) return;
    const key = owner.toLowerCase();
    let prev: string | null = null;
    try { prev = localStorage.getItem(OWNER); } catch { return; }
    if (!prev) { try { localStorage.setItem(OWNER, key); } catch { /* egal */ } return; }
    if (prev !== key) setOther(prev);
  }, [owner]);
  if (!other || !owner) return null;
  const keep = () => { try { localStorage.setItem(OWNER, owner.toLowerCase()); } catch { /* egal */ } setOther(null); };
  const fresh = () => {
    try {
      Object.keys(localStorage).filter((k) => (k.startsWith("movelet:") || k.startsWith("kineo:")) && !["kineo:platform", "kineo:webToken", "kineo:webAccount", CONSENT, WELCOME].includes(k)).forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(OWNER, owner.toLowerCase());
    } catch { /* egal */ }
    setOther(null); onFresh();
  };
  return (
    <Dialog open onOpenChange={(v) => { if (!v) keep(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tr("Auf diesem Gerät liegen Daten einer anderen Person")}</DialogTitle>
          <DialogDescription>{tr("Du bist als {me} angemeldet. Die Kineo-Daten in diesem Browser stammen von einem anderen Konto. Damit nichts vermischt wird: für dich neu beginnen?", { me: label || owner })}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-foreground/80">{tr("„Neu beginnen“ entfernt nur die Daten in diesem Browser. Gespeicherte Daten in der OneDrive der anderen Person bleiben unberührt; deine eigenen OneDrive-Daten werden danach geladen.")}</p>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={keep}>{tr("Daten behalten")}</Button>
          <Button onClick={fresh}>{tr("Für mich neu beginnen")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
