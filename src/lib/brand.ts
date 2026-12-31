// Produktname und Markenzeichen an einer Stelle.
import { IS_WEB, webRoot } from "@/lib/platform";

export const BRAND = "Kineo";
export const BRAND_TAGLINE = "Bewegung, die in deinen Arbeitstag passt";

/** Live-Adresse der Firmen-Ausgabe (Microsoft-Player).
 *  Wird in der Web-Ausgabe nie verwendet und beim Web-Build vollständig
 *  entfernt, damit keine Microsoft-Adresse in einem öffentlichen Paket steht. */
const COMPANY_APP_URL = "https://play.managedapps.cloud.microsoft/apps/3ded19d4-9be5-46b8-b2f3-3aba385b4d79";

/** Zur Bauzeit bekannt (Vite ersetzt den Ausdruck durch den Wert). Nur so kann
 *  der Minifier den Firmen-Zweig als toten Code entfernen. */
const WEB_BUILD = import.meta.env.VITE_KINEO_PLATFORM === "web";

/** Live-Adresse der App (zum Öffnen aus Terminen, Nachrichten und auf dem Smartphone).
 *  Web-Ausgabe: die eigene Adresse der veröffentlichten Seite.
 *  Firmen-Ausgabe: der Microsoft-Player-Link. */
export const APP_URL = WEB_BUILD || IS_WEB ? webRoot() : COMPANY_APP_URL;
