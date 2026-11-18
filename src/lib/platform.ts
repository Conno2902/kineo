// Zwei Ausgaben aus EINEM Build:
// • Firmen-Ausgabe: läuft im Microsoft-Player (play.managedapps.cloud.microsoft) bzw. in der Vorschau – mit Outlook, Teams, OneDrive for Business.
// • Web-Ausgabe: derselbe Build auf einem beliebigen Webspace (z. B. Azure Static Web Apps, Netlify) für Externe.
//   Ohne Firmenkonto; Geräte-Sync optional über das eigene Microsoft-Konto (eigene OneDrive), sonst nur auf dem Gerät.
// Zum Testen erzwingbar mit ?plattform=web bzw. ?plattform=firma (wird auf dem Gerät gemerkt).
const KEY = "kineo:platform";

function detect(): "web" | "firma" {
  if (typeof window === "undefined" || !window.location) return "firma";
  try {
    const q = new URLSearchParams(window.location.search).get("plattform");
    if (q === "web" || q === "firma") localStorage.setItem(KEY, q);
    const forced = localStorage.getItem(KEY);
    if (forced === "web" || forced === "firma") return forced;
  } catch { /* Speicher gesperrt */ }
  if (import.meta.env?.DEV) return "firma";
  return /(^|\.)microsoft$|(^|\.)microsoft\.com$|(^|\.)powerapps\.com$/i.test(window.location.hostname) ? "firma" : "web";
}

export const PLATFORM = detect();
/** true = Web-Ausgabe für Externe (keine Microsoft-365-Verbindungen der Firma). */
export const IS_WEB = PLATFORM === "web";

/** Wurzeladresse der laufenden Web-Ausgabe (mit Unterordner, ohne index.html). */
export function webRoot(): string {
  const p = window.location.pathname.replace(/index\.html$/, "");
  const first = p.split("/").filter(Boolean)[0];
  // Liegt die App in einem Unterordner (z. B. GitHub Pages /kineo/), diesen behalten
  return `${window.location.origin}/${first && !/\./.test(first) && p !== "/" ? `${first}/` : ""}`;
}

/** Einstellungen der Web-Ausgabe aus kineo-web.json (liegt neben index.html und wird nach dem Hochladen angepasst). */
export interface WebConfig {
  /** Anwendungs-ID (Client-ID) der App-Registrierung für die Anmeldung mit Microsoft-Konto. Leer = nur auf dem Gerät. */
  clientId?: string;
  /** Anmelde-Mandant: "common" (privat + Arbeit/Schule), "consumers" (nur private Microsoft-Konten). */
  authority?: string;
  /** Angaben für Impressum/Kontakt der Herausgeberin bzw. des Herausgebers. */
  publisher?: { name?: string; address?: string; email?: string };
}
let cfg: Promise<WebConfig> | null = null;
export function webConfig(): Promise<WebConfig> {
  if (!cfg) {
    cfg = fetch(`${webRoot()}kineo-web.json`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() as Promise<WebConfig> : {}))
      .catch(() => ({}));
  }
  return cfg;
}
