// Profil-Bereich „Lizenz": eigenen Schlüssel eintragen, Zustand sehen, Betreiber-Kontakt.
// Ohne eingeschaltetes Lizenzmodell (kein publicKey in kineo-web.json) ist alles frei –
// der Bereich sagt das ehrlich.
import { useState } from "react";
import { BadgeCheck, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/movelet-ui";
import { t as tr, locale } from "@/i18n";
import { getLicence, setStoredKey, storedKey } from "@/lib/licence";
import { licencePublicKey, recheckLicence, useLicence } from "@/lib/use-licence";
import { webConfig } from "@/lib/platform";
import { useEffect } from "react";

const REASON: Record<string, string> = {
  format: "Der Schlüssel hat nicht das richtige Format (KINEO-PRO-1.…).",
  signature: "Die Signatur passt nicht – bitte den Schlüssel unverändert einfügen.",
  expired: "Der Schlüssel ist abgelaufen.",
  "no-key": "Für diese Seite ist kein Lizenzschlüssel hinterlegt (kineo-web.json › licence.publicKey).",
};

export function LicencePanel() {
  const { state, enabled, pro } = useLicence();
  const [text, setText] = useState(storedKey);
  const [busy, setBusy] = useState(false);
  const [contact, setContact] = useState("");
  const [price, setPrice] = useState("");
  useEffect(() => { void webConfig().then((c) => { setContact(c.licence?.contact ?? ""); setPrice(c.licence?.price ?? ""); }); }, []);

  const apply = async () => {
    setBusy(true);
    setStoredKey(text);
    try { await recheckLicence(); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    setText("");
    setStoredKey("");
    try { await recheckLicence(); } finally { setBusy(false); }
  };
  const cur = getLicence();
  const exp = state.exp && state.exp !== cur?.exp ? state.exp : cur?.exp;

  return (
    <Panel className="space-y-4 p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary" aria-hidden="true"><KeyRound className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold">{tr("Lizenz")}</p>
          <p className="text-sm text-foreground/80">
            {!enabled
              ? tr("Für diese Seite ist kein Lizenzmodell eingeschaltet – alle Funktionen sind frei.")
              : pro
                ? tr("Zusatzfunktionen sind freigeschaltet.")
                : tr("Grundfunktionen sind frei. Zusatzfunktionen brauchen einen Lizenzschlüssel.")}
          </p>
        </div>
        {enabled && (
          <span className={pro ? "rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary" : "rounded-full border border-line bg-sunken px-2.5 py-1 text-xs font-semibold text-foreground/80"}>
            {pro ? tr("Freigeschaltet") : tr("Frei")}
          </span>
        )}
      </div>

      {enabled && (
        <>
          {state.source === "key" && (
            <dl className="grid grid-cols-[140px_minmax(0,1fr)] gap-y-1 text-sm">
              {state.sub && (<><dt className="text-foreground/75">{tr("Inhaber")}</dt><dd className="truncate">{state.sub}</dd></>)}
              <dt className="text-foreground/75">{tr("Gültig bis")}</dt>
              <dd>{exp ? new Date(exp).toLocaleDateString(locale(), { day: "2-digit", month: "2-digit", year: "numeric" }) : tr("unbefristet")}</dd>
            </dl>
          )}
          {state.reason && !pro && (
            <p className="flex items-start gap-2 rounded-xl border border-[var(--mv-warn)]/40 bg-[var(--mv-warn)]/10 p-3 text-sm" role="status">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--mv-warn)]" aria-hidden="true" />
              <span>{tr(REASON[state.reason] ?? "Der Schlüssel wird nicht anerkannt.")}</span>
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="lic-key">{tr("Lizenzschlüssel")}</Label>
            <Input id="lic-key" value={text} onChange={(e) => setText(e.target.value)} placeholder="KINEO-PRO-1.…" autoComplete="off" spellCheck={false} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="h-11" disabled={busy || !text.trim()} onClick={() => void apply()}><BadgeCheck aria-hidden="true" />{tr("Schlüssel prüfen")}</Button>
            {storedKey() && <Button variant="outline" className="h-11" disabled={busy} onClick={() => void remove()}>{tr("Entfernen")}</Button>}
          </div>
          <p className="text-xs text-foreground/70">
            {tr("Der Schlüssel wird nur auf diesem Gerät gespeichert und offline geprüft. Es werden keine Daten gesendet.")}
            {licencePublicKey() ? "" : " " + tr("Hinweis: Auf dieser Seite fehlt der öffentliche Schlüssel.")}
          </p>
          {(price || contact) && (
            <p className="text-sm text-foreground/80">
              {price && <span className="mr-2 font-semibold">{price}</span>}
              {contact && <a className="underline underline-offset-2" href={`mailto:${contact}`}>{contact}</a>}
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
