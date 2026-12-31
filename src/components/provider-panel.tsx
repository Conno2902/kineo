// Profil › Verbindungen: Strava und Garmin Connect verbinden.
// Ehrlich: Strava braucht einen winzigen Betreiber-Proxy (Geheimnis darf nicht in den Browser),
// Garmin Connect öffnet Garmin nur nach Freigabe; der Datei-Import geht immer.
import { useEffect, useRef, useState } from "react";
import { Link2, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/movelet-ui";
import { t as tr, locale } from "@/i18n";
import { webConfig } from "@/lib/platform";
import {
  activitySummary, disconnect, garminImportFile, providerState, stravaConnect, stravaToBalance, stravaActivities,
  subscribeProviders, type ProviderConfig, type StravaActivity,
} from "@/lib/providers";

const EMPTY: ProviderConfig = {};

function useProviders() {
  const [, force] = useState(0);
  useEffect(() => subscribeProviders(() => force((n) => n + 1)), []);
  return { strava: providerState("strava"), garmin: providerState("garmin") };
}

function fmt(iso?: string) {
  if (!iso) return tr("unbekannt");
  return new Date(iso).toLocaleDateString(locale(), { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function ProviderPanel() {
  const { strava, garmin } = useProviders();
  const [cfg, setCfg] = useState<ProviderConfig>(EMPTY);
  const [acts, setActs] = useState<StravaActivity[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void webConfig().then((c) => {
      const p = (c as { providers?: ProviderConfig }).providers;
      if (p) setCfg(p);
    });
  }, []);

  const connect = async () => {
    setBusy(true); setMsg("");
    try {
      await stravaConnect(cfg);
    } catch (e) {
      setMsg(tr(e instanceof Error && e.message === "no-proxy" ? "Für Strava fehlt die Betreiber-Adresse (providers.proxy in kineo-web.json)." : "Für Strava fehlt die Anwendungs-ID (providers.clientId in kineo-web.json)."));
    } finally { setBusy(false); }
  };

  const load = async () => {
    setBusy(true); setMsg("");
    try {
      const list = await stravaActivities(cfg);
      setActs(list);
      setMsg(list.length ? tr("{n} Aktivitäten geladen.", { n: list.length }) : tr("Keine Aktivitäten gefunden oder kein Zugriff."));
    } finally { setBusy(false); }
  };

  const onFile = async (file: File) => {
    setMsg("");
    try {
      const r = await garminImportFile(await file.text());
      setMsg(tr("{n} Aktivitäten aus der Datei gelesen.", { n: r.imported }));
    } catch { setMsg(tr("Die Datei konnte nicht gelesen werden.")); }
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {/* Strava */}
      <Panel className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#FC4C02]/15 text-[#FC4C02]" aria-hidden="true"><Link2 className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold">Strava</p>
            <p className="text-sm text-foreground/80">
              {strava.connected
                ? tr("Verbunden als {name}.", { name: strava.account || tr("Strava-Konto") })
                : tr("Läufe, Radfahren und andere Aktivitäten in die Balance holen.")}
            </p>
          </div>
          {strava.connected && <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{tr("Verbunden")}</span>}
        </div>
        {strava.connected ? (
          <>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-11" disabled={busy} onClick={() => void load()}><RefreshCw aria-hidden="true" />{tr("Aktivitäten laden")}</Button>
              <Button variant="ghost" className="h-11" onClick={() => { disconnect("strava"); setActs([]); }}>{tr("Trennen")}</Button>
            </div>
            {acts.length > 0 && (
              <ul className="space-y-1 text-sm">
                {acts.slice(0, 8).map((a) => {
                  const s = activitySummary(a);
                  return (
                    <li key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-sunken/60 px-2 py-1">
                      <span className="min-w-0 truncate">{a.type} · {a.name}</span>
                      <span className="shrink-0 tabular-nums text-foreground/75">
                        {s.minutes} min{s.km ? ` · ${s.km} km` : ""}{s.hr ? ` · ${Math.round(s.hr)} bpm` : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            {acts.length > 0 && (
              <p className="text-xs text-foreground/70">
                {tr("Diese Aktivitäten fließen als Belastung in die Balance ein ({n} Einträge).", { n: stravaToBalance(acts).length })}
              </p>
            )}
          </>
        ) : (
          <Button className="h-11" disabled={busy || !cfg.clientId} onClick={() => void connect()}>{tr("Mit Strava verbinden")}</Button>
        )}
        {!cfg.clientId && <p className="text-xs text-foreground/60">{tr("Betreiber: providers.clientId und providers.proxy in kineo-web.json eintragen.")}</p>}
      </Panel>

      {/* Garmin */}
      <Panel className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#007CC3]/15 text-[#007CC3]" aria-hidden="true"><ShieldCheck className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold">Garmin Connect</p>
            <p className="text-sm text-foreground/80">
              {garmin.connected
                ? tr("Verbunden mit {name}.", { name: garmin.account || tr("Garmin") })
                : tr("Garmin öffnet die Schnittstelle nur nach Freigabe. Der Datei-Import geht immer.")}
            </p>
          </div>
          {garmin.connected && <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{tr("Verbunden")}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".json,.csv,.tcx,application/json,text/csv,application/xml,text/xml" className="hidden" aria-hidden="true"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); }} />
          <Button variant="outline" className="h-11" onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden="true" />{tr("Garmin-Datei importieren")}
          </Button>
          {cfg.garmin?.enabled && !garmin.connected && (
            <Button className="h-11" disabled={busy} onClick={() => {
              setBusy(true); setMsg("");
              void import("@/lib/providers").then((m) => m.garminConnect(cfg))
                .catch(() => setMsg(tr("Garmin-Anmeldung derzeit nicht möglich.")))
                .finally(() => setBusy(false));
            }}>{tr("Mit Garmin verbinden")}</Button>
          )}
          {cfg.garmin?.enabled && garmin.connected && garmin.account !== "Garmin-Datei" && (
            <Button variant="outline" className="h-11" disabled={busy} onClick={() => {
              setBusy(true); setMsg("");
              void import("@/lib/providers").then((m) => m.garminActivities(cfg))
                .then((list) => setMsg(list.length ? tr("{n} Garmin-Aktivitäten geladen.", { n: list.length }) : tr("Keine Garmin-Aktivitäten gefunden.")))
                .finally(() => setBusy(false));
            }}><RefreshCw aria-hidden="true" />{tr("Garmin-Aktivitäten laden")}</Button>
          )}
          {garmin.connected && <Button variant="ghost" className="h-11" onClick={() => disconnect("garmin")}>{tr("Trennen")}</Button>}
        </div>
        <p className="text-xs text-foreground/70">
          {tr("Garmin Connect Freigabe: Garmin gibt die Gesundheits- und Aktivitätsdaten nur an freigegebene Programme heraus. Bis dahin bleibt der Datei-Import (Export aus Garmin Connect).")}
        </p>
        <p className="text-xs text-foreground/70">
          {tr("Unterstützt JSON, CSV und TCX aus Garmin Connect. Die Aktivitäten fließen als Belastung in die Balance ein.")}
        </p>
        {garmin.expiresAt && <p className="text-xs text-foreground/60">{tr("Zugriff gültig bis {d}", { d: fmt(garmin.expiresAt) })}</p>}
      </Panel>

      {msg && <p className="md:col-span-2 text-sm text-foreground/80" role="status">{msg}</p>}
    </div>
  );
}
