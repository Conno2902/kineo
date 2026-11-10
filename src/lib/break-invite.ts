// Outlook-Terminblocker für Bewegungspausen: Betreff, Ort und eine gestaltete Einladung (Outlook-taugliches HTML:
// Tabellen und Inline-Stile, keine externen Bilder). Der Startknopf öffnet Kineo und startet GENAU die beschriebene Pause.
import { pauseLink } from "@/lib/nudge";
import { t } from "@/i18n";

export interface InviteItem { name: string; secs: number; cue: string }
export interface InvitePlan {
  min: number; focus: string; seed: number;
  /** z. B. „Nacken & Schultern lösen“ */
  title: string;
  /** Warum gerade jetzt (Kontext aus dem Kalender) */
  why: string;
  /** Sitzen/Stehen, Ausrüstung */
  setting: string;
  items: InviteItem[];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ACC = "#1f6feb", INK = "#16202c", MUTED = "#5b6675", SOFT = "#eef4fe", LINE = "#dde3ea";
const FONT = "font-family:'Segoe UI',Segoe,Helvetica,Arial,sans-serif;";

export const inviteSubject = (p: InvitePlan, brand: string) => `▶ ${t("Bewegungspause")} · ${p.title} · ${t("{n} Min", { n: p.min })} (${brand})`;
export const inviteLocation = () => t("Am Platz – Startknopf im Termin");

/** Knopf, der auch in Outlook (Word-Darstellung) als Fläche erscheint. */
const button = (href: string, label: string, primary: boolean) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr>`
  + `<td bgcolor="${primary ? ACC : "#ffffff"}" style="border-radius:10px;${primary ? "" : `border:1px solid ${ACC};`}">`
  + `<a href="${esc(href)}" style="display:inline-block;padding:${primary ? "13px 26px" : "10px 18px"};${FONT}font-size:${primary ? 16 : 14}px;font-weight:600;color:${primary ? "#ffffff" : ACC};text-decoration:none;border-radius:10px">${esc(label)}</a>`
  + `</td></tr></table>`;

export function inviteHtml(p: InvitePlan, brand: string): string {
  const go = pauseLink({ min: p.min, focus: p.focus, seed: p.seed });
  const quiet = pauseLink({ min: 2, discreet: true });
  const rows = p.items.slice(0, 6).map((it, i) =>
    `<tr><td valign="top" style="padding:8px 10px 8px 0;${FONT}font-size:13px;font-weight:700;color:${ACC};width:22px">${i + 1}</td>`
    + `<td valign="top" style="padding:8px 0;border-bottom:1px solid ${LINE};${FONT}"><div style="font-size:14px;font-weight:600;color:${INK}">${esc(it.name)} <span style="font-weight:400;color:${MUTED}">· ${it.secs} s</span></div>`
    + `<div style="font-size:13px;color:${MUTED};padding-top:2px">${esc(it.cue)}</div></td></tr>`).join("");
  return `<div style="background:#f5f7fa;padding:18px 0">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid ${LINE};border-radius:14px;border-collapse:separate">`
    // Kopf
    + `<tr><td bgcolor="${ACC}" style="padding:20px 24px;border-radius:14px 14px 0 0;${FONT}">`
    + `<div style="font-size:11px;letter-spacing:2px;font-weight:700;color:#cfe0ff;text-transform:uppercase">${esc(brand)} · ${esc(t("Bewegungspause"))}</div>`
    + `<div style="font-size:24px;line-height:30px;font-weight:700;color:#ffffff;padding-top:6px">${esc(p.title)}</div>`
    + `<div style="font-size:14px;color:#e6efff;padding-top:4px">${esc(t("{n} Minuten", { n: p.min }))} · ${esc(p.setting)}</div></td></tr>`
    // Warum jetzt
    + `<tr><td style="padding:18px 24px 6px;${FONT}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>`
    + `<td bgcolor="${SOFT}" style="padding:12px 14px;border-radius:10px;${FONT}font-size:14px;color:${INK}"><b>${esc(t("Warum jetzt?"))}</b> ${esc(p.why)}</td></tr></table></td></tr>`
    // Startknopf
    + `<tr><td style="padding:14px 24px 4px">${button(go, `▶  ${t("Jetzt starten – {n} Min", { n: p.min })}`, true)}</td></tr>`
    + `<tr><td style="padding:2px 24px 10px;${FONT}font-size:12px;color:${MUTED}">${esc(t("Ein Klick öffnet {brand} und die Pause läuft sofort – Ansagen und Timer inklusive.", { brand }))}</td></tr>`
    // Ablauf
    + `<tr><td style="padding:8px 24px 4px;${FONT}font-size:12px;letter-spacing:1.5px;font-weight:700;color:${MUTED};text-transform:uppercase">${esc(t("Das erwartet dich"))}</td></tr>`
    + `<tr><td style="padding:0 24px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table></td></tr>`
    // Alternativen
    + `<tr><td style="padding:6px 24px 4px;${FONT}font-size:14px;color:${INK}"><b>${esc(t("Gerade im Meeting?"))}</b> ${esc(t("Dann die unauffällige Variante im Sitzen – sieht in der Kamera niemand."))}</td></tr>`
    + `<tr><td style="padding:6px 24px 16px">${button(quiet, t("2 Min diskret starten"), false)}</td></tr>`
    // Fuß
    + `<tr><td style="padding:14px 24px 18px;border-top:1px solid ${LINE};${FONT}font-size:12px;line-height:18px;color:${MUTED}">`
    + `${esc(t("Keine Zeit? Termin einfach verschieben – die Erinnerung wandert mit."))}<br>`
    + `${esc(t("Kurze, regelmäßige Bewegungspausen unterbrechen langes Sitzen, entlasten Nacken und Rücken und helfen der Konzentration."))}<br>`
    + `<span style="color:#8a94a3">${esc(t("Privat · als frei markiert · von dir in {brand} eingetragen", { brand }))}</span></td></tr>`
    + `</table></div>`;
}
