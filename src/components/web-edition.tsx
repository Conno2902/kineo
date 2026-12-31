// Web-Ausgabe für Externe: Begrüßung, Einwilligung für den Geräte-Sync, Rechtliches (Datenschutz, Impressum,
// Gesundheitshinweis) und der Schutz vor vermischten Daten, wenn sich mehrere Personen ein Gerät teilen.
import { useEffect, useState } from "react";
import { Cloud, Download, HeartPulse, RefreshCw, Scale, Share, ShieldCheck, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { t as tr } from "@/i18n";
import { IS_WEB, webConfig, type WebConfig } from "@/lib/platform";
import { renewWebLogin, startWebLogin, webLoginAvailable } from "@/lib/web-account";
import { normalizePath, setStorageLocation, storageLocation, type StorageLocation } from "@/lib/storage-location";
import { backupReminderDue, canInstall, ensurePersistentStorage, isIos, isStandalone, onInstallChange, promptInstall, snoozeBackup } from "@/lib/web-care";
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
              <p className="mt-1 text-foreground/75">{cfg.licence?.publicKey ? tr("Kostenlose Grundfunktionen; Zusatzfunktionen mit Lizenzschlüssel. Ohne Gewähr.") : tr("Privates, nicht kommerzielles Angebot für Bekannte und Partner. Kostenlos und ohne Gewähr.")}</p>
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
                <li>{tr("Strava und Garmin Connect (freiwillig): Du meldest dich beim Anbieter an. Kineo holt dann deine Aktivitäten (z. B. Laufen, Radfahren) und speichert nur die Zugriffstoken und die Aktivitätsliste auf deinem Gerät. Kineo sendet keine Daten an einen eigenen Server. Rechtsgrundlage ist deine ausdrückliche Einwilligung (Art. 6 Abs. 1 a, Art. 9 Abs. 2 a DSGVO). Trennen löscht Token und Aktivitäten.")}</li>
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
  /** Speicherort: App-Ordner (eng) oder eigener Ordner (braucht die Stufe „ordner“). */
  const [wantCustom, setWantCustom] = useState(() => storageLocation().kind === "custom");
  const [path, setPath] = useState(() => {
    const l = storageLocation();
    return l.kind === "custom" ? l.path : "/Kineo";
  });
  const [pathError, setPathError] = useState<string | null>(null);

  const go = async () => {
    // Ordner prüfen, bevor zur Anmeldung umgeleitet wird – sonst ist die Eingabe weg.
    let loc: StorageLocation = { kind: "appfolder" };
    if (wantCustom) {
      const p = normalizePath(path);
      if (!p) { setPathError(tr("Bitte einen Ordnernamen angeben, z. B. /Kineo.")); return; }
      loc = { kind: "custom", path: p };
    }
    setPathError(null);
    setBusy(true);
    setStorageLocation(loc);
    try {
      localStorage.setItem(CONSENT, JSON.stringify({ v: 1, health: true, at: new Date().toISOString() }));
      localStorage.setItem(SYNC_AFTER_LOGIN, "1");
      // Gewünschte Stufen: Basis immer, Ordner nur wenn nötig. Kalender kommt bei Bedarf später.
      await startWebLogin({ tiers: wantCustom ? ["basis", "ordner"] : ["basis"] });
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
                <li className="flex gap-2"><Cloud className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Gespeichert wird eine Datei in DEINER OneDrive. Niemand sonst sieht sie.")}</li>
                <li className="flex gap-2"><Smartphone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Du brauchst ein kostenloses Microsoft-Konto. Hast du keins, kannst du es bei der Anmeldung mit jeder E-Mail-Adresse anlegen.")}</li>
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Jederzeit widerrufbar: Sync aus und „Alle Daten löschen“.")}</li>
              </ul>

              {/* Speicherort */}
              <fieldset className="space-y-2 rounded-xl border border-line bg-sunken p-3">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-foreground/70">{tr("Wo soll die Datei liegen?")}</legend>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input type="radio" name="loc" checked={!wantCustom} onChange={() => { setWantCustom(false); setPathError(null); }} className="mt-1" />
                  <span className="min-w-0">
                    <span className="block font-medium">{tr("Kineo-Ordner (empfohlen)")}</span>
                    <span className="block text-xs text-foreground/75">{tr("Eigener Ordner „Apps/Kineo“. Kineo darf nur diesen sehen – andere Dateien nicht.")}</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input type="radio" name="loc" checked={wantCustom} onChange={() => setWantCustom(true)} className="mt-1" />
                  <span className="min-w-0">
                    <span className="block font-medium">{tr("Eigener Ordner")}</span>
                    <span className="block text-xs text-foreground/75">{tr("Du wählst den Ordner. Dafür erlaubt Kineo den Zugriff auf deine OneDrive-Dateien – nur wählen, wenn du das willst.")}</span>
                  </span>
                </label>
                {wantCustom && (
                  <div className="pl-6">
                    <Label htmlFor="loc-path" className="text-xs">{tr("Ordner in deiner OneDrive")}</Label>
                    <Input id="loc-path" value={path} onChange={(e) => { setPath(e.target.value); setPathError(null); }} placeholder="/Kineo" className="mt-1 h-10 bg-background" aria-invalid={!!pathError} aria-describedby={pathError ? "loc-path-err" : undefined} />
                    {pathError ? <p id="loc-path-err" className="mt-1 text-xs text-danger-fg">{pathError}</p> : <p className="mt-1 text-xs text-foreground/65">{tr("Zum Beispiel /Kineo. Wird beim ersten Abgleich angelegt, falls er fehlt.")}</p>}
                  </div>
                )}
              </fieldset>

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

/** Erststart (Web-Ausgabe): dieselben Hinweise wie die Begrüßung – direkt im ersten Schritt statt als eigener Dialog. */
export function WebWelcomeInline() {
  const [legal, setLegal] = useState(false);
  const { loginAvailable } = useWebConfig();
  if (!IS_WEB) return null;
  return (
    <>
      <ul className="space-y-2.5 text-sm">
        <li className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Ohne Konto sofort nutzbar. Alles bleibt in diesem Browser auf deinem Gerät.")}</li>
        {loginAvailable && <li className="flex gap-2"><Cloud className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{tr("Mehrere Geräte? Später unter Profil mit deinem Microsoft-Konto verbinden – gespeichert wird nur in deiner eigenen OneDrive.")}</li>}
        <li className="flex gap-2"><Scale className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><button type="button" className="text-left underline underline-offset-2" onClick={() => setLegal(true)}>{tr("Datenschutz & Impressum")}</button></li>
      </ul>
      <LegalDialog open={legal} onOpenChange={setLegal} />
    </>
  );
}
/** Begrüßung gilt als gesehen (Erststart hat sie schon gezeigt). */
export function markWebWelcomed() { try { if (IS_WEB) localStorage.setItem(WELCOME, new Date().toISOString()); } catch { /* egal */ } void ensurePersistentStorage(); }

/** Begrüßung beim ersten Öffnen der Web-Ausgabe. */
export function WebWelcome({ onConnect }: { onConnect: () => void }) {
  const [open, setOpen] = useState(() => { try { return IS_WEB && !localStorage.getItem(WELCOME) && !new URLSearchParams(window.location.search).get("code"); } catch { return false; } });
  const [legal, setLegal] = useState(false);
  const { loginAvailable } = useWebConfig();
  const close = () => { try { localStorage.setItem(WELCOME, new Date().toISOString()); } catch { /* egal */ } setOpen(false); void ensurePersistentStorage(); };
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

const A2HS = "kineo:a2hsDone";

/** Hinweis-Streifen der Web-Ausgabe: höchstens EIN Hinweis zur Zeit, wichtigster zuerst.
 *  1. Geräte-Sync pausiert → Anmeldung erneuern  2. ohne Konto → an Sicherung erinnern  3. iPhone → Zum Home-Bildschirm  4. Android → App installieren */
export function WebCareBanner({ syncOn, needLogin, items, onBackup, onConnect }: {
  syncOn: boolean; needLogin: boolean; items: number; onBackup: () => Promise<boolean>; onConnect: () => void;
}) {
  const { loginAvailable } = useWebConfig();
  const [, force] = useState(0);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState(false);
  const [a2hsDone, setA2hsDone] = useState(() => { try { return !!localStorage.getItem(A2HS); } catch { return true; } });
  useEffect(() => onInstallChange(() => force((n) => n + 1)), []);
  /* Sobald es Daten gibt: den Browser bitten, sie dauerhaft zu behalten */
  useEffect(() => { if (IS_WEB && items > 0) void ensurePersistentStorage(); }, [items]);
  if (!IS_WEB) return null;
  const doneA2hs = () => { try { localStorage.setItem(A2HS, new Date().toISOString()); } catch { /* egal */ } setA2hsDone(true); };
  const backup = async () => { setBusy(true); try { await onBackup(); } finally { setBusy(false); force((n) => n + 1); } };

  let kind: "login" | "backup" | "ios" | "install" | null = null;
  if (needLogin) kind = "login";
  else if (backupReminderDue(syncOn, items)) kind = "backup";
  else if (!a2hsDone && isIos() && !isStandalone()) kind = "ios";
  else if (!a2hsDone && canInstall() && !isStandalone()) kind = "install";
  if (!kind) return null;

  const Icon = kind === "login" ? RefreshCw : kind === "backup" ? ShieldCheck : Smartphone;
  const title = kind === "login" ? tr("Geräte-Sync pausiert")
    : kind === "backup" ? tr("Sichere deine Daten")
    : kind === "ios" ? tr("Tipp: Kineo als App aufs iPhone")
    : tr("Kineo als App installieren");
  /* Kompakt: eine Zeile mit Kurzsatz und Knöpfen – die ausführliche Erklärung auf Wunsch („Warum?“).
     So bleibt der Hauptknopf der Seite auch am kleinen Handy ohne Scrollen sichtbar. */
  const short = kind === "login" ? tr("Kurz bestätigen – danach geht der Abgleich weiter.")
    : kind === "backup" ? tr("Deine Daten liegen nur in diesem Browser.")
    : kind === "ios" ? tr("Teilen › „Zum Home-Bildschirm“")
    : tr("Startet wie eine App, Daten bleiben erhalten.");
  return (
    <section aria-label={title} className="mv-care mb-4 rounded-2xl border border-primary/35 bg-primary/10 px-3 py-2 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="min-w-0 flex-1 basis-48 text-sm leading-snug"><span className="font-semibold">{title}</span> <span className="text-foreground/85">{short}</span></p>
        <div className="flex flex-wrap items-center gap-1.5">
          {kind === "login" && <Button className="h-11" disabled={busy} onClick={() => { setBusy(true); void renewWebLogin().catch(() => setBusy(false)); }}><RefreshCw aria-hidden="true" />{tr("Jetzt erneuern")}</Button>}
          {kind === "backup" && (<>
            <Button className="h-11" disabled={busy} onClick={() => void backup()}><Download aria-hidden="true" />{tr("Sichern")}</Button>
            {loginAvailable && <Button className="h-11" variant="outline" onClick={onConnect}><Cloud aria-hidden="true" /><span className="hidden sm:inline">{tr("Mit Microsoft-Konto")}</span><span className="sm:hidden">{tr("Konto")}</span></Button>}
          </>)}
          {kind === "ios" && items > 0 && <Button className="h-11" variant="outline" disabled={busy} onClick={() => void backup()}><Download aria-hidden="true" />{tr("Sichern")}</Button>}
          {kind === "install" && <Button className="h-11" onClick={() => void promptInstall().then((ok) => { if (ok) doneA2hs(); else force((n) => n + 1); })}><Smartphone aria-hidden="true" />{tr("Installieren")}</Button>}
          <Button variant="ghost" className="h-11 px-3" aria-expanded={why} onClick={() => setWhy((w) => !w)}>{tr("Warum?")}</Button>
          <Button variant="ghost" size="icon" className="size-11" aria-label={kind === "backup" ? tr("Später erinnern") : tr("Hinweis ausblenden")}
            onClick={() => { if (kind === "backup") { snoozeBackup(); force((n) => n + 1); } else if (kind === "login") setWhy(false); else doneA2hs(); }}
            disabled={kind === "login"}><X aria-hidden="true" /></Button>
        </div>
      </div>
      {why && (
        <div className="mt-2 border-t border-primary/25 pt-2 text-sm text-foreground/85">
          {kind === "login" && <p>{tr("Die Microsoft-Anmeldung muss kurz bestätigt werden – meist ohne Passwort. Deine Daten auf diesem Gerät bleiben erhalten und werden danach abgeglichen.")}</p>}
          {kind === "backup" && <p>{tr("Ohne Konto liegen Verlauf, Workouts und Werte nur in diesem Browser. Löscht jemand die Browserdaten oder geht das Gerät verloren, sind sie weg. Speichere eine Sicherung – oder melde dich an, dann sichert Kineo automatisch.")}</p>}
          {kind === "ios" && (
            <p>
              {tr("In Safari auf Teilen tippen")} <Share className="inline size-4 align-text-bottom" aria-label={tr("Teilen-Symbol")} /> {tr("und „Zum Home-Bildschirm“ wählen. Dann startet Kineo wie eine App, und Safari löscht deine Daten nicht nach 7 Tagen ohne Besuch.")}
              {items > 0 && ` ${tr("Die App auf dem Home-Bildschirm hat einen eigenen Speicher: Speichere vorher eine Sicherung und spiele sie dort unter Profil › Daten & Datenschutz ein – oder melde dich mit deinem Microsoft-Konto an.")}`}
            </p>
          )}
          {kind === "install" && <p>{tr("Startet direkt vom Startbildschirm, ohne Browserleiste – und der Browser behält deine Daten dauerhaft.")}</p>}
        </div>
      )}
    </section>
  );
}
