// Zwei Ausgaben aus EINEM Build:
// • Firmen-Ausgabe ("firma"): läuft im Microsoft-Player (play.managedapps.cloud.microsoft) mit den M365-Verbindungen
//   aus generated/ (Office 365 Users, OneDrive for Business, Outlook, Teams).
// • Web-Ausgabe ("web"): derselbe Build auf beliebigem Webspace (Azure Static Web Apps, Netlify).
//   Ohne Firmenkonto; Geräte-Sync optional über das eigene Microsoft-Konto (eigene OneDrive), sonst nur auf dem Gerät.
//
// Erkennung, erste Übereinstimmung gewinnt:
//   1. Web-Build (VITE_KINEO_PLATFORM=web, siehe .env.web) → immer "web".
//      Ein Build für Externe darf nie in den Firmen-Modus kippen, auch wenn jemand
//      ?plattform=firma ausprobiert oder eine alte Wahl im Speicher liegt.
//   2. ?plattform=web|firma in der Adresse – zum Testen beider Ausgaben in der
//      Firmen-Ausgabe/Vorschau; wird auf dem Gerät gemerkt.
//   3. gemerkte Wahl auf diesem Gerät.
//   4. VITE_KINEO_PLATFORM=firma.
//   5. Microsoft-/Power-Apps-Domäne, oder Build-Basis /v1/… (BeMind-Vorschau) → "firma".
//   6. sonst → "web" (lokale Entwicklung, eigenes Hosting).
const KEY = "kineo:platform";
const IS_WEB_BUILD = import.meta.env.VITE_KINEO_PLATFORM === "web";

export type Platform = "web" | "firma";

/** Microsoft-Player und Power-Apps-Domänen. Exportiert für Tests. */
export function isMicrosoftHost(host: string): boolean {
  return /(^|\.)microsoft$|(^|\.)microsoft\.com$|(^|\.)powerapps\.com$/i.test(host);
}

function detect(): Platform {
  // Ein Web-Build ist immer Web-Ausgabe – auch gegen ?plattform=firma und gegen
  // eine gemerkte Wahl. Sonst könnte eine Test-Umschaltung eine veröffentlichte
  // Ausgabe für Externe in den Firmen-Modus kippen.
  if (IS_WEB_BUILD) return "web";
  if (typeof window === "undefined" || !window.location) return "web";
  try {
    const q = new URLSearchParams(window.location.search).get("plattform");
    if (q === "web" || q === "firma") {
      localStorage.setItem(KEY, q);
      return q;
    }
    const forced = localStorage.getItem(KEY);
    if (forced === "web" || forced === "firma") return forced;
  } catch { /* Speicher gesperrt */ }
  // Ohne gespeicherte Wahl entscheiden Build-Flag, Hostname und Vorschau-Basis.
  if (import.meta.env.VITE_KINEO_PLATFORM === "firma") return "firma";
  if (isMicrosoftHost(window.location.hostname)) return "firma";
  // BeMind-Vorschau: der Orchestrator backt /v1/… als Build-Basis ein.
  if ((import.meta.env.BASE_URL ?? "").startsWith("/v1/")) return "firma";
  return "web";
}

export const PLATFORM = detect();
/** true = Web-Ausgabe für Externe (keine Microsoft-365-Verbindungen der Firma). */
export const IS_WEB = PLATFORM === "web";
/** true = Firmen-Ausgabe im Microsoft-Player (Outlook/Teams/OneDrive aus generated/). */
export const IS_FIRMA = PLATFORM === "firma";
/** true = als Web-Build erzeugt (VITE_KINEO_PLATFORM=web) – für Hinweise/Tests. */
export const IS_WEB_BUILD_ARTIFACT = IS_WEB_BUILD;

// ---------------------------------------------------------------------------
// Dritte Weiche: native Hülle (Capacitor, Android/iOS).
// Sie ist orthogonal zur Ausgabe – eine Hülle verpackt immer die Web-Ausgabe
// (IS_WEB && IS_NATIVE). Alles Plugin-Spezifische liegt in src/lib/native/ und
// wird nur per dynamic import geladen, damit der Browser-Build schlank bleibt.
// ---------------------------------------------------------------------------
export type NativeOS = "android" | "ios" | null;

type CapacitorGlobal = { Capacitor?: { getPlatform?: () => string; isNativePlatform?: () => boolean } };

/** Erkennt die Capacitor-Laufzeit. Rein und testbar: nimmt window als Parameter.
 *  Gemessen (Capacitor 9, Android-WebView): navigator.product ist "Gecko" – deshalb zählt
 *  ausschließlich window.Capacitor: isNativePlatform() (falls vorhanden) und getPlatform(). */
export function isCapacitorRuntime(win: CapacitorGlobal | undefined): NativeOS {
  const c = win?.Capacitor;
  if (!c?.getPlatform) return null;
  if (typeof c.isNativePlatform === "function" && !c.isNativePlatform()) return null;
  const p = c.getPlatform();
  return p === "android" || p === "ios" ? p : null;
}

export const NATIVE_OS: NativeOS = isCapacitorRuntime(
  typeof window === "undefined" ? undefined : (window as unknown as CapacitorGlobal),
);
/** true = läuft in der nativen Hülle (Android/iOS). Erinnerungen, Audio, Haptik gehen dann nativ. */
export const IS_NATIVE = NATIVE_OS !== null;

/** Wurzeladresse der laufenden Seite (mit Unterordner, ohne index.html).
 *  Nutzt die Build-Basis, damit assets und kineo-web.json auch bei einem
 *  Unterordner-Deployment (/kineo/) gefunden werden. */
export function webRoot(): string {
  const base = import.meta.env.BASE_URL || "./";
  if (base.startsWith("/")) {
    const withSlash = base.endsWith("/") ? base : `${base}/`;
    return `${window.location.origin}${withSlash}`;
  }
  const p = window.location.pathname.replace(/index\.html$/, "");
  const first = p.split("/").filter(Boolean)[0];
  return `${window.location.origin}/${first && !/\./.test(first) && p !== "/" ? `${first}/` : ""}`;
}

/** Einstellungen der Web-Ausgabe aus kineo-web.json (liegt neben index.html und wird nach dem Hochladen angepasst). */
export interface WebConfig {
  /** Anwendungs-ID (Client-ID) der App-Registrierung für die Anmeldung mit Microsoft-Konto. Leer = nur auf dem Gerät. */
  clientId?: string;
  /** Anmelde-Mandant: "common" (privat + Arbeit/Schule), "consumers" (nur private Microsoft-Konten). */
  authority?: string;
  /** Anwendungs-ID einer eigenen Spotify-App (optional); leer = im Profil eintragbar. */
  spotifyClientId?: string;
  /** Veröffentlichungs-Kanal: "beta" zeigt überall „Beta“ und den Hinweis „Was ist neu?“; leer/„stable“ = normal. */
  channel?: "beta" | "stable";
  /** Angaben für Impressum/Kontakt der Herausgeberin bzw. des Herausgebers. */
  publisher?: { name?: string; address?: string; email?: string };
  /** Lizenzmodell (optional): öffentlicher Schlüssel (SPKI, base64) zum Prüfen von Lizenzschlüsseln.
   *  Leer = kein Lizenzmodell, alle Funktionen sind frei. */
  licence?: { publicKey?: string; price?: string; contact?: string };
  /** Verbindungen (optional): Strava-Anwendungs-ID, Token-Proxy des Betreibers, Garmin-Freigabe. */
  providers?: { clientId?: string; proxy?: string; garmin?: { enabled?: boolean; apiBase?: string } };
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

/** Nur für Tests: zwischengespeicherte Konfiguration verwerfen. */
export function resetWebConfigForTests(): void {
  cfg = null;
}
