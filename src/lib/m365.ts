// Microsoft-365-Anbindungen: Profil (Begrüßung), Teams-Notiz und Mail an mich selbst.
//
// WICHTIG (Web-Ausgabe): `generated/` und `@microsoft/managed-apps` werden hier
// ausschließlich per dynamic import geladen, und nur wenn IS_FIRMA gilt. Ein
// statischer Import würde den Managed-Apps-Client schon beim Laden der
// Web-Ausgabe initialisieren – dort gibt es keinen Host, der ihn bedient.
// Der dynamische Import hält den Firmen-Code aus dem Startpaket der Web-Ausgabe.
import { useQuery } from "@tanstack/react-query";
import { IS_WEB } from "@/lib/platform";
import { webAccount } from "@/lib/web-account";

export interface MyProfile { givenName?: string; displayName?: string; mail?: string }

/** Lädt Vor- und Anzeigename. Fehler sind unkritisch – die App begrüßt dann neutral. */
export function useMyProfile() {
  return useQuery({
    queryKey: ["m365", "me"],
    staleTime: 6 * 60 * 60 * 1000,
    retry: 0,
    queryFn: async (): Promise<MyProfile> => {
      if (IS_WEB) {
        const a = webAccount();
        return a ? { givenName: a.givenName, displayName: a.name, mail: a.mail } : {};
      }
      try {
        const { Office365UsersService } = await import("../../generated");
        const r = await Office365UsersService.MyProfile_V2("givenName,displayName,mail,userPrincipalName");
        if (!r.success || !r.data) { console.warn("profile unavailable"); return {}; }
        return { givenName: r.data.givenName, displayName: r.data.displayName, mail: r.data.mail || r.data.userPrincipalName };
      } catch {
        // Kein Managed-Apps-Host (z. B. lokal ohne Microsoft-Umgebung): neutral begrüßen.
        console.warn("profile unavailable");
        return {};
      }
    },
  });
}

export function firstName(p?: MyProfile): string | undefined {
  if (!p) return undefined;
  if (p.givenName) return p.givenName;
  const d = p.displayName?.trim();
  if (!d) return undefined;
  return d.includes(",") ? d.split(",")[1]?.trim().split(" ")[0] : d.split(" ")[0];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Schreibt eine Nachricht in den eigenen Teams-Chat („Notizen an mich“). */
export async function sendTeamsSelfNote(title: string, lines: string[], link?: { href: string; label: string }) {
  if (IS_WEB) throw new Error("web");
  const html = `<p><b>${esc(title)}</b></p><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` +
    (link ? `<p><a href="${esc(link.href)}">${esc(link.label)}</a></p>` : "");
  const { MicrosoftTeamsService } = await import("../../generated");
  const r = await MicrosoftTeamsService.PostMessageToSelf({ body: { contentType: "html", content: html } });
  if (!r.success) { console.warn("teams post failed"); throw new Error("teams"); }
}

/** Schickt eine E-Mail an die eigene Adresse (z. B. Wochenrückblick, App-Link fürs Smartphone). */
export async function sendMailToSelf(to: string, subject: string, lines: string[], link?: { href: string; label: string }) {
  if (IS_WEB) throw new Error("web");
  const html = `<p>${lines.map(esc).join("<br>")}</p>` + (link ? `<p><a href="${esc(link.href)}">${esc(link.label)}</a></p>` : "");
  const { Office365OutlookService } = await import("../../generated");
  const r = await Office365OutlookService.SendEmailV2({ To: to, Subject: subject, Body: html, Importance: "Low" });
  if (!r.success) { console.warn("mail failed"); throw new Error("mail"); }
}
