// „Bereit zum Hosten" und Teilen – nur in der Web-Ausgabe sichtbar.
// Der Selbsttest macht sichtbar, was vor einer Veröffentlichung noch fehlt, ohne dass
// jemand Entwicklerwerkzeuge oder diese Doku öffnen muss.
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, RefreshCw, Share2, Link2, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { t as tr, locale } from "@/i18n";
import { IS_WEB } from "@/lib/platform";
import { APP_URL } from "@/lib/brand";
import { collectHostingEnv, evaluateHosting, summarize, type CheckState, type HostingCheck } from "@/lib/hosting-readiness";

const TONE: Record<CheckState, { icon: typeof CheckCircle2; className: string; word: string }> = {
  ok: { icon: CheckCircle2, className: "text-[var(--mv-ok,#16a34a)]", word: "in Ordnung" },
  warn: { icon: AlertTriangle, className: "text-warn", word: "offen" },
  fail: { icon: XCircle, className: "text-danger-fg", word: "zu erledigen" },
};

function Row({ check }: { check: HostingCheck }) {
  const tone = TONE[check.state];
  const Icon = tone.icon;
  return (
    <li className="flex items-start gap-2.5 py-2">
      <Icon className={`mt-0.5 size-4 shrink-0 ${tone.className}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">
          {tr(check.label)}
          <span className="ml-2 font-normal text-foreground/70">{tr(tone.word)}</span>
        </p>
        <p className="text-xs text-foreground/75">{tr(check.detail, check.values)}</p>
        {check.fix && check.state !== "ok" && (
          <p className="mt-1 text-xs leading-snug text-foreground/70">{tr(check.fix)}</p>
        )}
      </div>
    </li>
  );
}

export function HostingReadiness() {
  const [checks, setChecks] = useState<HostingCheck[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState<Date | null>(null);

  const run = useCallback(async () => {
    setBusy(true);
    try {
      const env = await collectHostingEnv();
      setChecks(evaluateHosting(env));
      setAt(new Date());
    } finally { setBusy(false); }
  }, []);

  useEffect(() => { if (IS_WEB) void run(); }, [run]);

  if (!IS_WEB) return null;
  const sum = checks ? summarize(checks) : null;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-line bg-sunken px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="min-w-0 flex-1 text-sm">
            {sum ? (
              <>
                <span className="font-semibold">
                  {sum.fail === 0 && sum.warn === 0 ? tr("Alles bereit")
                    : sum.fail > 0 ? tr("{n} zu erledigen", { n: sum.fail })
                      : tr("{n} offen", { n: sum.warn })}
                </span>
                <span className="text-foreground/70">{` · ${tr("{n} von {total} in Ordnung", { n: sum.ok, total: sum.total })}`}</span>
              </>
            ) : tr("Prüft, ob diese Seite vollständig eingerichtet ist. Nur in der Web-Ausgabe.")}
          </span>
          <Button variant="ghost" size="sm" className="h-9" disabled={busy} onClick={() => void run()}>
            <RefreshCw aria-hidden="true" className={busy ? "animate-spin" : undefined} />{tr("Erneut prüfen")}
          </Button>
        </div>
        {at && <p className="mt-1 text-xs text-foreground/60">{tr("Letzte Prüfung: {time}", { time: at.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) })}</p>}
      </div>
      {checks && (
        <ul className="divide-y divide-line">
          {checks.map((c) => <Row key={c.id} check={c} />)}
        </ul>
      )}
    </div>
  );
}

/** Teilen: Link mit Begleittext – über die Teilen-Funktion des Geräts, sonst kopieren. */
export function ShareApp() {
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const text = tr("{brand} – kurze Bewegungspausen für den Arbeitstag. Ohne Konto nutzbar, alles bleibt auf dem Gerät.", { brand: "Kineo" });

  const share = async () => {
    if (canShare) {
      try { await navigator.share({ title: "Kineo – Bewegungspausen", text, url: APP_URL }); return; }
      catch (e) { if ((e as Error)?.name === "AbortError") return; /* sonst: kopieren */ }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${APP_URL}`);
      toast.success(tr("Link kopiert"));
    } catch { toast.error(tr("Teilen nicht möglich")); }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => void share()}>
        {canShare ? <Share2 aria-hidden="true" /> : <Link2 aria-hidden="true" />}{tr("Link teilen")}
      </Button>
      <Button variant="ghost" onClick={() => { void navigator.clipboard?.writeText(APP_URL).then(() => toast.success(tr("Link kopiert")), () => toast.error(tr("Kopieren nicht möglich"))); }}>
        <Copy aria-hidden="true" />{tr("Link kopieren")}
      </Button>
    </div>
  );
}
