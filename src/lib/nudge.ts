// Alltagsintegration: wie Kineo dich erreicht, während du in der Arbeit versunken bist.
// • Direktstart-Link (?pause=3&fokus=nacken&diskret=1): aus Outlook-Termin, Teams-Hinweis oder Lesezeichen direkt in die laufende Pause.
// • Teams-Hinweis: kurze Nachricht vom Workflows-Bot in deinen Teams-Chat – Teams zeigt sie als Benachrichtigung, auch wenn der Browser im Hintergrund ist.
// • Einstellungen und „Später“ (Schlummern) lokal auf dem Gerät.
import { APP_URL } from "@/lib/brand";
import { IS_WEB } from "@/lib/platform";

export interface NudgeCfg { sound: boolean; teams: boolean; companionHint: boolean; vibrate: boolean; autoBook: boolean }
const CFG = "kineo:nudge";
const SNOOZE = "kineo:snoozeUntil";
export const readNudge = (): NudgeCfg => {
  const d: NudgeCfg = { sound: true, teams: false, companionHint: true, vibrate: true, autoBook: false };
  try { return { ...d, ...JSON.parse(localStorage.getItem(CFG) ?? "{}") }; } catch { return d; }
};
export const writeNudge = (c: NudgeCfg) => { try { localStorage.setItem(CFG, JSON.stringify(c)); } catch { /* voll */ } };
export const snoozedUntil = (): number => { try { return Number(localStorage.getItem(SNOOZE)) || 0; } catch { return 0; } };
export const snooze = (ms: number) => { try { localStorage.setItem(SNOOZE, String(ms)); } catch { /* voll */ } };

export interface StartParams { min: number; focus?: string; discreet?: boolean; seed?: number }
/** Link, der Kineo öffnet und sofort eine Pause startet. */
export function pauseLink(p: StartParams = { min: 3 }): string {
  const q = new URLSearchParams({ pause: String(p.min) });
  if (p.focus) q.set("fokus", p.focus);
  if (p.discreet) q.set("diskret", "1");
  if (p.seed != null) q.set("v", String(p.seed));
  return `${APP_URL}?${q.toString()}`;
}
/** Liest einen Direktstart aus Adresse oder Anker (#pause=3) – je nachdem, was der Host durchreicht. */
export function readStartParams(): StartParams | null {
  try {
    const src = new URLSearchParams(window.location.search);
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const v = src.get("pause") ?? h.get("pause");
    if (v == null) return null;
    const min = Math.min(15, Math.max(1, Number(v) || 3));
    const seed = Number(src.get("v") ?? h.get("v"));
    return { min, focus: src.get("fokus") ?? h.get("fokus") ?? undefined, discreet: (src.get("diskret") ?? h.get("diskret")) === "1", seed: Number.isFinite(seed) && seed > 0 ? seed : undefined };
  } catch { return null; }
}
export function clearStartParams() {
  try {
    const u = new URL(window.location.href);
    ["pause", "fokus", "diskret", "v"].forEach((k) => u.searchParams.delete(k));
    if (/pause=/.test(u.hash)) u.hash = "";
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch { /* nicht änderbar */ }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Teams-Hinweis über den Workflows-Bot (erzeugt eine echte Teams-Benachrichtigung, anders als „Notizen an mich“).
 *  Firmen-Ausgabe only: eine Nachricht „als du selbst“ zu senden bräuchte in der Web-Ausgabe Chat.ReadWrite –
 *  ein Recht, das für eine Pausen-App nicht zu rechtfertigen ist. Ersatz dort: Kalender-Termin mit Erinnerung
 *  (lib/outlook-calendar, addBreakToOutlook mit reminder) und der PWA-Hinweis. */
export async function sendTeamsPing(to: string, title: string, text: string, link: { href: string; label: string }) {
  if (IS_WEB) throw new Error("web");
  const html = `<p><b>${esc(title)}</b><br>${esc(text)}</p><p><a href="${esc(link.href)}">▶ ${esc(link.label)}</a></p>`;
  // Dynamischer Import: hält @microsoft/managed-apps aus dem Startpaket der Web-Ausgabe.
  const { MicrosoftTeamsService } = await import("../../generated");
  const r = await MicrosoftTeamsService.PostMessageToConversation({ recipient: to, messageBody: html }, "Flow bot", "Chat with Flow bot");
  if (!r.success) { console.warn("teams ping failed"); throw new Error("teams"); }
}

/** Kann diese Ausgabe Teams-Nachrichten senden? Nur die Firmen-Ausgabe. */
export const canPingTeams = !IS_WEB;

/** Ersatz in der Web-Ausgabe: Erinnerung über den Kalender (1 Minute vorher, in der Outlook-App sichtbar). */
export const reminderVia = IS_WEB ? "kalender" : "teams";

/** Kurzes Vibrationsmuster (Android; iPhone-Browser unterstützen keine Vibration). */
export const buzz = () => { try { navigator.vibrate?.([180, 90, 180, 90, 320]); } catch { /* nicht unterstützt */ } };
