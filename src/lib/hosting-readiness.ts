// „Bereit zum Hosten": prüft zur Laufzeit, ob die Web-Ausgabe vollständig eingerichtet ist.
// Sinn: Wer die App veröffentlicht, soll ohne Entwicklerwerkzeuge sehen können, was noch
// fehlt (Adresse, Impressum, Anmeldung, Sicherheits-Header, dauerhafter Speicher).
// Reine Prüflogik, damit sie ohne Browser testbar ist (qa/hosting-check.ts).
import { IS_WEB, webConfig, webRoot, type WebConfig } from "@/lib/platform";

export type CheckState = "ok" | "warn" | "fail";

export interface HostingCheck {
  id: string;
  /** Kurzlabel für die Anzeige. */
  label: string;
  state: CheckState;
  /** Übersetzbare Vorlage; `{…}`-Platzhalter trägt die Anzeige ein. */
  detail: string;
  /** Werte für die Platzhalter in `detail`. */
  values?: Record<string, string>;
  /** Was zu tun ist (nur bei warn/fail). */
  fix?: string;
}

/** Einzelne Regeln – rein, damit sie ohne Netz und Browser prüfbar sind. */

/** Ist die Adresse eine echte, öffentliche Adresse (kein localhost, keine Platzhalter)? */
export function urlLook(hostname: string): CheckState {
  if (!hostname) return "fail";
  if (/^(localhost|127\.|\[::1\])/i.test(hostname)) return "warn";
  if (/\.invalid$/i.test(hostname)) return "fail";
  if (/\.(localhost)$/i.test(hostname)) return "warn";
  return "ok";
}

/** Sind Impressum/Kontaktangaben hinterlegt? Ohne sie darf eine öffentliche Seite nicht starten. */
export function publisherLook(p: NonNullable<WebConfig["publisher"]> | undefined): HostingCheck["state"] {
  if (!p) return "fail";
  const have = [p.name, p.address, p.email].filter((x) => typeof x === "string" && x.trim().length > 0);
  if (have.length === 3) return "ok";
  if (have.length === 0) return "fail";
  return "warn";
}

/** Ist der Geräte-Sync eingerichtet (Client-ID vorhanden)? Ohne ist die App voll nutzbar, nur ohne Geräteabgleich. */
export function clientLook(clientId: string | undefined, authority: string | undefined): HostingCheck["state"] {
  if (!clientId) return "warn";
  if (authority && !["common", "consumers", "organizations"].includes(authority)) return "warn";
  return "ok";
}

/** Ist die Seite über HTTPS erreichbar? (Mikrofon/Kamera, Zwischenspeicher und Anmeldung brauchen es.) */
export function httpsLook(protocol: string): CheckState {
  return protocol === "https:" ? "ok" : "warn";
}

/** Ist der Speicher als dauerhaft markiert (verhindert, dass der Browser Daten wegwirft)? */
export function storageLook(persisted: boolean | null): CheckState {
  if (persisted === true) return "ok";
  if (persisted === false) return "warn";
  return "warn";
}

/** Liegt die App in einem Unterordner? Dann muss die Basis stimmen, sonst brechen Deep-Links. */
export function baseLook(baseUrl: string, pathname: string): HostingCheck["state"] {
  if (!baseUrl.startsWith("/")) return "ok"; // relative Basis: Ableitung aus dem Pfad greift
  const path = pathname.replace(/index\.html$/, "");
  return path === baseUrl || path.startsWith(baseUrl) || baseUrl === "/" ? "ok" : "warn";
}

export interface HostingEnv {
  hostname: string;
  pathname: string;
  protocol: string;
  baseUrl: string;
  persisted: boolean | null;
  config: WebConfig;
  /** Antwortet kineo-web.json überhaupt? false = Datei fehlt oder ist defekt. */
  configReachable: boolean;
}

/** Alle Prüfungen aus einer Momentaufnahme der Umgebung.
 *  `detail` ist immer eine übersetzbare Vorlage, nie ein eingesetzter Wert. */
export function evaluateHosting(env: HostingEnv): HostingCheck[] {
  const checks: HostingCheck[] = [];

  const url = urlLook(env.hostname);
  checks.push({
    id: "url",
    label: "Öffentliche Adresse",
    state: url,
    detail: "{host}",
    values: { host: env.hostname || "unbekannt" },
    fix: url === "ok" ? undefined
      : "Die App wird unter einer öffentlichen Adresse geöffnet (nicht localhost). Nach dem Veröffentlichen ist das automatisch der Fall.",
  });

  const https = httpsLook(env.protocol);
  checks.push({
    id: "https",
    label: "Verschlüsselte Verbindung",
    state: https,
    detail: https === "ok" ? "HTTPS aktiv" : "nur {scheme}",
    values: { scheme: env.protocol.replace(":", "") },
    fix: https === "ok" ? undefined : "Für Anmeldung, Mikrofon und Kamera ist HTTPS nötig. Static Web Apps und Netlify liefern HTTPS automatisch.",
  });

  const pub = publisherLook(env.config.publisher);
  checks.push({
    id: "publisher",
    label: "Impressum und Kontakt",
    state: pub,
    detail: pub === "ok" ? "Name, Anschrift und E-Mail hinterlegt" : "Angaben fehlen oder sind unvollständig",
    fix: pub === "ok" ? undefined : "In kineo-web.json unter „publisher“ Name, Anschrift und E-Mail eintragen. Ohne diese Angaben ist eine öffentliche Seite rechtlich nicht sauber.",
  });

  const client = clientLook(env.config.clientId, env.config.authority);
  checks.push({
    id: "client",
    label: "Geräte-Sync (optional)",
    state: client,
    detail: client === "ok" ? "Anmeldung eingerichtet" : "nicht eingerichtet – alles bleibt auf dem Gerät",
    fix: client === "ok" ? undefined
      : "Optional: App-Registrierung anlegen und „clientId“ in kineo-web.json eintragen (docs/31, Schritt 2). Ohne sie funktioniert die App vollständig, nur ohne Abgleich zwischen Geräten.",
  });

  checks.push({
    id: "config",
    label: "Einstellungsdatei",
    state: env.configReachable ? "ok" : "warn",
    detail: env.configReachable ? "kineo-web.json geladen" : "kineo-web.json nicht gefunden",
    fix: env.configReachable ? undefined
      : "Die Datei kineo-web.json muss neben index.html liegen (sie wird beim Bauen aus public/ mitkopiert). Ohne sie nutzt die App Standardwerte.",
  });

  const base = baseLook(env.baseUrl, env.pathname);
  checks.push({
    id: "base",
    label: "Pfad der Veröffentlichung",
    state: base,
    detail: "Basis {base}",
    values: { base: env.baseUrl },
    fix: base === "ok" ? undefined
      : "Die App liegt in einem Unterordner, die Build-Basis passt aber nicht. Beim Bauen VITE_KINEO_BASE=/unterordner/ setzen.",
  });

  const storage = storageLook(env.persisted);
  checks.push({
    id: "storage",
    label: "Dauerhafter Speicher",
    state: storage,
    detail: env.persisted === true ? "vom Browser zugesagt" : env.persisted === false ? "nicht zugesagt" : "noch nicht gefragt",
    fix: storage === "ok" ? undefined
      : "Der Browser fragt beim ersten Speichern automatisch. Wer ohne Konto nutzt, sollte zusätzlich „Sicherung“ verwenden – der Hinweis erscheint selbst.",
  });

  return checks;
}

/** Momentaufnahme der Umgebung im Browser (nicht rein – hier darf DOM/Netz vorkommen). */
export async function collectHostingEnv(): Promise<HostingEnv> {
  let config: WebConfig = {};
  let configReachable = false;
  try {
    const r = await fetch(`${webRoot()}kineo-web.json`, { cache: "no-store" });
    configReachable = r.ok;
    if (r.ok) config = (await r.json()) as WebConfig;
  } catch { /* offline oder Datei fehlt */ }
  if (!configReachable) { try { config = await webConfig(); } catch { config = {}; } }

  let persisted: boolean | null = null;
  try { persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : null; } catch { persisted = null; }

  return {
    hostname: window.location.hostname,
    pathname: window.location.pathname,
    protocol: window.location.protocol,
    baseUrl: import.meta.env.BASE_URL || "./",
    persisted,
    config,
    configReachable,
  };
}

/** Kurzfassung für die Anzeige: „3 von 7 in Ordnung, 1 offen". */
export function summarize(checks: HostingCheck[]): { ok: number; warn: number; fail: number; total: number; ready: boolean } {
  const ok = checks.filter((c) => c.state === "ok").length;
  const warn = checks.filter((c) => c.state === "warn").length;
  const fail = checks.filter((c) => c.state === "fail").length;
  return { ok, warn, fail, total: checks.length, ready: fail === 0 };
}

/** Gilt in der Web-Ausgabe? Im Firmen-Build ist der Selbsttest ohne Bedeutung. */
export const hostingSelfTestAvailable = IS_WEB;
