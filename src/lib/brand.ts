// Produktname und Markenzeichen an einer Stelle.
export const BRAND = "Kineo";
export const BRAND_TAGLINE = "Bewegung, die in deinen Arbeitstag passt";
/** Live-Adresse der App (zum Öffnen aus Outlook-Terminen und auf dem Smartphone). */
import { IS_WEB, webRoot } from "@/lib/platform";
export const APP_URL = IS_WEB ? webRoot() : "https://play.managedapps.cloud.microsoft/apps/3ded19d4-9be5-46b8-b2f3-3aba385b4d79";
