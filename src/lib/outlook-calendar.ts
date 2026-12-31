// Kalender: belegte Zeiten lesen und Pausen als Termin eintragen.
//
// EIN Interface, ZWEI Backends – die Ansichten müssen nichts von der Ausgabe wissen:
//   • Web-Ausgabe  → Microsoft Graph mit dem Token der Person (lib/calendar-web.ts)
//   • Firmen-Ausgabe → Managed-Apps-Connector (generated/), nur per dynamic import
//
// Datenschutz (beide Wege): nur Beginn, Ende und Frei/Gebucht-Status. Betreff, Teilnehmer
// und Inhalte werden nicht angefordert und nicht gespeichert.
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import type { Busy } from "./slots";
import { IS_WEB } from "@/lib/platform";
import { addBreakToCalendarWeb, removeCalendarEventWeb, useWebBusy } from "@/lib/calendar-web";

const PAGE = 200;

/** Die Felder, die Kineo aus einem Kalendereintrag liest (Ausschnitt des Connector-Modells). */
export interface CalendarEvent {
  start?: string;
  end?: string;
  startWithTimeZone?: string;
  endWithTimeZone?: string;
  timeZone?: string;
  isAllDay?: boolean;
  showAs?: "free" | "tentative" | "busy" | "oof" | "workingElsewhere" | "unknown";
  responseType?: "none" | "organizer" | "tentativelyAccepted" | "accepted" | "declined" | "notResponded";
}

/** Firmen-Ausgabe: Outlook-Client nachladen (wirft in der Web-Ausgabe). */
async function outlook() {
  if (IS_WEB) throw new Error("web");
  const { Office365OutlookService } = await import("../../generated");
  return Office365OutlookService;
}

/** Zeitpunkt eines Termins robust lesen: bevorzugt Angabe mit Zeitzone, sonst UTC laut Feld timeZone. */
function parseTime(withTz?: string, plain?: string, tz?: string): number | null {
  if (withTz) { const t = Date.parse(withTz); if (!Number.isNaN(t)) return t; }
  if (plain) {
    const hasZone = /[zZ]|[+-]\d\d:?\d\d$/.test(plain);
    const t = Date.parse(hasZone || (tz && tz !== "UTC" && !/UTC/i.test(tz)) ? plain : `${plain}Z`);
    if (!Number.isNaN(t)) return t;
  }
  return null;
}

function toBusy(e: CalendarEvent): Busy | null {
  if (e.isAllDay) return null;               // ganztägige Einträge (z. B. Feiertage) blockieren keine Pausen
  if (e.showAs === "free") return null;      // als frei markierte Termine stören nicht
  if (e.responseType === "declined") return null;
  const start = parseTime(e.startWithTimeZone, e.start, e.timeZone);
  const end = parseTime(e.endWithTimeZone, e.end, e.timeZone);
  return start !== null && end !== null ? { start, end } : null;
}

/** Standard-Kalender des Nutzers (für einzelne Einträge außerhalb der Kalender-Ansicht). */
export async function getCalendarId(): Promise<string> {
  if (IS_WEB) return "default"; // Graph spricht /me/events, keine Kalender-ID nötig
  const svc = await outlook();
  const r = await svc.CalendarGetTables();
  if (!r.success) { console.error("connector error", r.error); throw r.error; }
  const list = r.data?.value ?? [];
  const id = list.find((c) => (c.DisplayName ?? "").toLowerCase() === "calendar" || (c.DisplayName ?? "").toLowerCase() === "kalender")?.Name ?? list[0]?.Name;
  if (!id) throw new Error("no calendar");
  return id;
}

export function useCalendarId(enabled: boolean) {
  return useQuery({
    queryKey: ["outlook", "calendarId", IS_WEB],
    // Web-Ausgabe: kein Kalender-Objekt nötig – der Aufruf geht an /me/events.
    enabled: enabled && !IS_WEB,
    staleTime: 60 * 60_000,
    queryFn: async () => {
      const svc = await outlook();
      const r = await svc.CalendarGetTables();
      if (!r.success) { console.error("connector error", r.error); throw r.error; }
      const list = r.data?.value ?? [];
      const id = list.find((c) => (c.DisplayName ?? "").toLowerCase() === "calendar" || (c.DisplayName ?? "").toLowerCase() === "kalender")?.Name ?? list[0]?.Name;
      if (!id) throw new Error("no calendar");
      return id;
    },
  });
}

/** Belegte Zeiten eines Tages. Seitenweise (Offset), weitere Seiten nur auf Anforderung. */
export function useBusyDay(enabled: boolean, day: Date) {
  const cal = useCalendarId(enabled);
  const start = new Date(day); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const key = start.toISOString();
  const [pagesByDay, setPagesByDay] = useState<Record<string, number>>({});
  const pages = pagesByDay[key] ?? 1;
  const qc = useQueryClient();
  const web = useWebBusy(enabled && IS_WEB, start, 1);
  const results = useQueries({
    queries: Array.from({ length: pages }, (_, p) => ({
      queryKey: ["outlook", "busy", cal.data, key, p],
      enabled: enabled && !IS_WEB && !!cal.data,
      staleTime: 5 * 60_000,
      refetchInterval: 10 * 60_000,
      queryFn: async () => {
        const svc = await outlook();
        const r = await svc.GetEventsCalendarViewV3(cal.data as string, start.toISOString(), end.toISOString(), undefined, undefined, PAGE, p * PAGE);
        if (!r.success) { console.error("connector error", r.error); throw r.error; }
        const rows = r.data?.value ?? [];
        return { busy: rows.map(toBusy).filter((b): b is Busy => !!b), full: rows.length === PAGE };
      },
    })),
  });
  const loaded = results.filter((q) => q.data);
  const last = results[results.length - 1];
  // Stabile Referenz, solange sich die belegten Zeiten nicht ändern
  const busyStr = JSON.stringify((IS_WEB ? (web.data?.busy ?? []) : loaded.flatMap((q) => q.data!.busy)).sort((a, b) => a.start - b.start));
  const busy = useMemo(() => JSON.parse(busyStr) as Busy[], [busyStr]);
  const webError = IS_WEB && (web.isError || web.data === undefined);
  return {
    calendar: cal,
    isPending: enabled && (IS_WEB ? web.isPending : cal.isPending || results[0]?.isPending),
    isError: IS_WEB ? web.isError : cal.isError || results.some((q) => q.isError),
    error: IS_WEB ? web.error : cal.error ?? results.find((q) => q.error)?.error,
    /** In der Web-Ausgabe fehlt evtl. die Kalender-Stufe – die Ansicht fragt sie dann an. */
    needsTier: IS_WEB && (web.error as Error | null)?.message === "need-tier",
    busy,
    hasMore: !IS_WEB && !!last?.data?.full,
    isFetching: IS_WEB ? web.isFetching : cal.isFetching || results.some((q) => q.isFetching),
    loadMore: () => { if (last?.data?.full && !last.isFetching) setPagesByDay((s) => ({ ...s, [key]: pages + 1 })); },
    retry: () => { void qc.invalidateQueries({ queryKey: ["outlook"] }); void qc.invalidateQueries({ queryKey: ["webcal"] }); },
    _webError: webError,
  };
}

/** Der angelegte Termin, ausgedrückt in dem, was Kineo braucht: eine ID zum späteren Löschen. */
export interface CreatedEvent { id?: string; webLink?: string }

/** Eine Bewegungspause als freien Termin eintragen (nur auf ausdrücklichen Klick). */
export async function addBreakToOutlook(calendarId: string, startMs: number, endMs: number, subject: string, body?: string, opts?: { showAs?: "free" | "busy"; reminder?: number; location?: string; categories?: string[] }): Promise<CreatedEvent> {
  if (IS_WEB) {
    const r = await addBreakToCalendarWeb(startMs, endMs, subject, { body, showAs: opts?.showAs, reminder: opts?.reminder, location: opts?.location });
    return { id: r.id, webLink: r.webLink };
  }
  const fmt = (ms: number) => new Date(ms).toISOString().slice(0, 19);
  const svc = await outlook();
  const r = await svc.V4CalendarPostItem(calendarId, {
    subject, body, start: fmt(startMs), end: fmt(endMs), timeZone: "(UTC) Coordinated Universal Time",
    location: opts?.location, categories: opts?.categories,
    showAs: opts?.showAs ?? "free", isReminderOn: true, reminderMinutesBeforeStart: opts?.reminder ?? 1, importance: "low", sensitivity: "private",
  });
  if (!r.success) { console.error("connector error", r.error); throw r.error; }
  // Connector liefert `Id` (groß); die App liest `id` – hier vereinheitlichen.
  const d = (r.data ?? {}) as { Id?: string; id?: string; WebLink?: string; webLink?: string };
  return { id: d.id ?? d.Id, webLink: d.webLink ?? d.WebLink };
}

/** Belegte Zeiten über mehrere Tage in einer Abfrage (seitenweise, weitere Seiten nur auf Anforderung). */
export function useBusyRange(enabled: boolean, first: Date, days: number) {
  const cal = useCalendarId(enabled);
  const start = new Date(first); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + days);
  const key = `${start.toISOString()}/${days}`;
  const [pagesBy, setPagesBy] = useState<Record<string, number>>({});
  const pages = pagesBy[key] ?? 1;
  const qc = useQueryClient();
  const web = useWebBusy(enabled && IS_WEB, start, days);
  const results = useQueries({
    queries: Array.from({ length: pages }, (_, p) => ({
      queryKey: ["outlook", "range", cal.data, key, p],
      enabled: enabled && !IS_WEB && !!cal.data,
      staleTime: 5 * 60_000,
      queryFn: async () => {
        const svc = await outlook();
        const r = await svc.GetEventsCalendarViewV3(cal.data as string, start.toISOString(), end.toISOString(), undefined, undefined, PAGE, p * PAGE);
        if (!r.success) { console.error("connector error", r.error); throw r.error; }
        const rows = r.data?.value ?? [];
        return { busy: rows.map(toBusy).filter((b): b is Busy => !!b), full: rows.length === PAGE };
      },
    })),
  });
  const loaded = results.filter((q) => q.data);
  const last = results[results.length - 1];
  const busyStr = JSON.stringify((IS_WEB ? (web.data?.busy ?? []) : loaded.flatMap((q) => q.data!.busy)).sort((a, b) => a.start - b.start));
  const busy = useMemo(() => JSON.parse(busyStr) as Busy[], [busyStr]);
  return {
    calendar: cal,
    isPending: enabled && (IS_WEB ? web.isPending : cal.isPending || results[0]?.isPending),
    isError: IS_WEB ? web.isError : cal.isError || results.some((q) => q.isError),
    error: IS_WEB ? web.error : cal.error ?? results.find((q) => q.error)?.error,
    /** In der Web-Ausgabe fehlt evtl. die Kalender-Stufe – die Ansicht fragt sie dann an. */
    needsTier: IS_WEB && (web.error as Error | null)?.message === "need-tier",
    busy,
    hasMore: !IS_WEB && !!last?.data?.full,
    isFetching: IS_WEB ? web.isFetching : cal.isFetching || results.some((q) => q.isFetching),
    loadMore: () => { if (last?.data?.full && !last.isFetching) setPagesBy((s) => ({ ...s, [key]: pages + 1 })); },
    retry: () => { void qc.invalidateQueries({ queryKey: ["outlook"] }); void qc.invalidateQueries({ queryKey: ["webcal"] }); },
  };
}

/** Eine eingetragene Pause wieder entfernen. */
export async function removeBreakFromOutlook(calendarId: string, eventId: string) {
  if (IS_WEB) { await removeCalendarEventWeb(eventId); return; }
  const svc = await outlook();
  const r = await svc.CalendarDeleteItem_V2(calendarId, eventId);
  if (!r.success) { console.error("connector error", r.error); throw r.error; }
}

/** Merkt sich, welche Pausen (Startzeit) als welcher Termin eingetragen wurden. */
const EV = "movelet:outlookEvents";
export function readEvents(): Record<string, string> { try { return JSON.parse(localStorage.getItem(EV) ?? "{}"); } catch { return {}; } }
export function writeEvents(v: Record<string, string>) {
  const cutoff = Date.now() - 2 * 864e5;
  localStorage.setItem(EV, JSON.stringify(Object.fromEntries(Object.entries(v).filter(([k]) => Number(k) > cutoff))));
}
