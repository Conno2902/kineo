// Kalender in der WEB-Ausgabe über Microsoft Graph.
//
// Warum getrennt von outlook-calendar.ts: Die Firmen-Ausgabe spricht den Managed-Apps-Connector,
// die Web-Ausgabe Graph mit dem Token der Person. Beide liefern dieselbe schmale Sicht –
// belegte Zeiten und das Anlegen eines Termins –, damit die Ansichten sie austauschbar nutzen.
//
// Datenschutz: Es werden nur Beginn, Ende und Frei/Gebucht-Status verarbeitet. Betreff,
// Teilnehmer und Inhalte liest Kineo nicht (die Abfrage fordert sie nicht an).
import { useQuery } from "@tanstack/react-query";
import { currentAccessToken } from "@/lib/web-account";
import type { Busy } from "./slots";

const GRAPH = "https://graph.microsoft.com/v1.0";
/** Nur diese Felder anfordern – alles andere kommt gar nicht erst auf das Gerät. */
const SELECT = "start,end,showAs,isAllDay,responseStatus";

interface GraphEvent {
  start?: { dateTime?: string; timeZone?: string };
  end?: { dateTime?: string; timeZone?: string };
  showAs?: string;
  isAllDay?: boolean;
  responseStatus?: { response?: string };
}

/** Zeitzone des Geräts in der Schreibweise, die Microsoft erwartet (IANA, sonst Windows-Name). */
export function localTimeZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; }
}

/**
 * Reine Regel (testbar): Ist dieser Termin für Pausen belegt?
 * Ganztägige Einträge (Feiertage) und als „frei" markierte Termine blockieren nicht.
 */
export function blocksTime(e: { isAllDay?: boolean; showAs?: string; responseStatus?: { response?: string } }): boolean {
  if (e.isAllDay) return false;
  if (e.showAs === "free") return false;
  if (e.responseStatus?.response === "declined") return false;
  return true;
}

/**
 * Reine Regel: Wandelt einen Graph-Termin in eine belegte Zeitspanne.
 * `dateTime` kommt OHNE Zeitzonen-Suffix, die Zone steht in `timeZone`.
 * Ist sie angegeben, wird sie zum Parsen mitgegeben; sonst gilt Ortszeit des Geräts.
 */
export function toBusy(e: GraphEvent): Busy | null {
  if (!blocksTime(e)) return null;
  const s = e.start?.dateTime, en = e.end?.dateTime;
  if (!s || !en) return null;
  const start = parseLocal(s);
  const end = parseLocal(en);
  return start !== null && end !== null && end > start ? { start, end } : null;
}

/**
 * `2026-12-05T09:00:00.0000000` + Zone → Millisekunden.
 * Graph liefert mit `Prefer: outlook.timezone` bereits Lokalzeit des Geräts;
 * deshalb wird bewusst ohne Zonen-Umrechnung geparst (die Zone ist dort schon eingerechnet).
 */
export function parseLocal(dateTime: string): number | null {
  // Siebenstellige Bruchteile kürzen, sonst scheitert Date.parse in manchen Browsern.
  const clean = dateTime.replace(/(\.\d{3})\d+/, "$1").replace(/Z$/, "");
  const t = Date.parse(clean);
  return Number.isNaN(t) ? null : t;
}

/** Kalender der Person auflisten, damit mehrere (privat + Arbeit) wählbar sind. */
export interface CalendarRef { id: string; name: string; default?: boolean }
export async function listCalendars(): Promise<CalendarRef[]> {
  try {
    const r = await fetch(`${GRAPH}/me/calendars?$select=id,name,isDefaultCalendar&$top=100`, {
      headers: { Authorization: `Bearer ${await currentAccessToken()}` },
    });
    if (!r.ok) return [];
    const j = await r.json() as { value?: { id?: string; name?: string; isDefaultCalendar?: boolean }[] };
    return (j.value ?? [])
      .filter((c) => !!c.id)
      .map((c) => ({ id: c.id as string, name: c.name ?? "Kalender", default: c.isDefaultCalendar }))
      .sort((a, b) => Number(!!b.default) - Number(!!a.default) || a.name.localeCompare(b.name));
  } catch { return []; }
}

/**
 * Ausgewählte Kalender (leer = Standardkalender). Wird beim Lesen und beim Eintragen genutzt,
 * damit „privat + Arbeit" gemeinsam berücksichtigt werden.
 */
export const CAL_SEL = "kineo:calendars";
export function readSelectedCalendars(): string[] {
  try { const v = JSON.parse(localStorage.getItem(CAL_SEL) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
}
export function writeSelectedCalendars(ids: string[]): void {
  try { localStorage.setItem(CAL_SEL, JSON.stringify(ids)); } catch { /* egal */ }
}

/** Belegte Zeiten eines Zeitraums über Graph (ein Aufruf, serverseitig gefiltert). */
export function useWebBusy(enabled: boolean, first: Date, days: number) {
  const start = new Date(first); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + days);
  const key = `${start.toISOString()}/${days}`;
  const selected = readSelectedCalendars();
  return useQuery({
    queryKey: ["webcal", "busy", key, selected.join(",")],
    enabled,
    staleTime: 5 * 60_000,
    refetchInterval: 10 * 60_000,
    retry: 0,
    queryFn: async (): Promise<{ busy: Busy[]; htmlLink?: string }> => {
      const q = new URLSearchParams({
        startDateTime: start.toISOString(), endDateTime: end.toISOString(),
        $select: SELECT, $top: "200", $orderby: "start/dateTime",
      });
      const headers = {
        Authorization: `Bearer ${await currentAccessToken()}`,
        // Zeiten in der Zone der Person zurückgeben, damit nichts verschoben wirkt.
        Prefer: `outlook.timezone="${localTimeZone()}"`,
      };
      // Mehrere Kalender: jeden einzeln abfragen und zusammenführen. Sonst der Standard.
      const paths = selected.length
        ? selected.map((id) => `/me/calendars/${encodeURIComponent(id)}/calendarView?${q}`)
        : [`/me/calendarView?${q}`];
      const all: Busy[] = [];
      for (const p of paths) {
        try {
          const r = await fetch(`${GRAPH}${p}`, { headers });
          if (r.status === 401) throw new Error("login");
          if (r.status === 403) throw new Error("need-tier");
          if (!r.ok) continue; // ein nicht lesbarer Kalender soll die anderen nicht blockieren
          const j = await r.json() as { value?: GraphEvent[] };
          for (const e of j.value ?? []) { const b = toBusy(e); if (b) all.push(b); }
        } catch (e) {
          if ((e as Error).message === "login" || (e as Error).message === "need-tier") throw e;
        }
      }
      return { busy: all };
    },
  });
}

/**
 * Eine Pause als Termin eintragen. Zeitzone ausdrücklich mitgeben – vorher wurde hart UTC
 * geschrieben, wodurch der Termin außerhalb UTC zur falschen Zeit stand.
 */
export async function addBreakToCalendarWeb(
  startMs: number, endMs: number, subject: string,
  opts?: { body?: string; showAs?: "free" | "busy"; reminder?: number; location?: string },
): Promise<{ id?: string; webLink?: string }> {
  const tz = localTimeZone();
  // Lokalzeit ohne Suffix, wie Graph sie mit `timeZone` erwartet (kein „Z").
  const local = (ms: number) => {
    const d = new Date(ms);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  };
  const { graph: g } = await import("@/lib/web-account");
  const r = await g<{ id?: string; webLink?: string }>("/me/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subject,
      body: opts?.body ? { contentType: "text", content: opts.body } : undefined,
      start: { dateTime: local(startMs), timeZone: tz },
      end: { dateTime: local(endMs), timeZone: tz },
      location: opts?.location ? { displayName: opts.location } : undefined,
      showAs: opts?.showAs ?? "free",
      isReminderOn: true,
      reminderMinutesBeforeStart: opts?.reminder ?? 1,
      importance: "low",
      sensitivity: "private",
    }),
  });
  return r;
}

/** Einen eingetragenen Termin wieder entfernen. */
export async function removeCalendarEventWeb(id: string): Promise<void> {
  const { graph: g } = await import("@/lib/web-account");
  await g(`/me/events/${encodeURIComponent(id)}`, { method: "DELETE" });
}
