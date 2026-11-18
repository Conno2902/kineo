// Outlook-Kalender: nur Beginn, Ende und Frei/Gebucht-Status werden verwendet. Betreff und Inhalte werden verworfen.
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Office365OutlookService } from "../../generated";
import type { GraphCalendarEventClientReceive } from "../../generated/models/Office365OutlookModel";
import type { Busy } from "./slots";
import { IS_WEB } from "@/lib/platform";

const PAGE = 200;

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

function toBusy(e: GraphCalendarEventClientReceive): Busy | null {
  if (e.isAllDay) return null;               // ganztägige Einträge (z. B. Feiertage) blockieren keine Pausen
  if (e.showAs === "free") return null;      // als frei markierte Termine stören nicht
  if (e.responseType === "declined") return null;
  const start = parseTime(e.startWithTimeZone, e.start, e.timeZone);
  const end = parseTime(e.endWithTimeZone, e.end, e.timeZone);
  return start !== null && end !== null ? { start, end } : null;
}

/** Standard-Kalender des Nutzers (für einzelne Einträge außerhalb der Kalender-Ansicht). */
export async function getCalendarId(): Promise<string> {
  if (IS_WEB) throw new Error("web");
  const r = await Office365OutlookService.CalendarGetTables();
  if (!r.success) { console.error("connector error", r.error); throw r.error; }
  const list = r.data?.value ?? [];
  const id = list.find((c) => (c.DisplayName ?? "").toLowerCase() === "calendar" || (c.DisplayName ?? "").toLowerCase() === "kalender")?.Name ?? list[0]?.Name;
  if (!id) throw new Error("no calendar");
  return id;
}

export function useCalendarId(enabled: boolean) {
  return useQuery({
    queryKey: ["outlook", "calendarId"],
    enabled: enabled && !IS_WEB,
    staleTime: 60 * 60_000,
    queryFn: async () => {
      const r = await Office365OutlookService.CalendarGetTables();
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
  const results = useQueries({
    queries: Array.from({ length: pages }, (_, p) => ({
      queryKey: ["outlook", "busy", cal.data, key, p],
      enabled: enabled && !!cal.data,
      staleTime: 5 * 60_000,
      refetchInterval: 10 * 60_000,
      queryFn: async () => {
        const r = await Office365OutlookService.GetEventsCalendarViewV3(cal.data as string, start.toISOString(), end.toISOString(), undefined, undefined, PAGE, p * PAGE);
        if (!r.success) { console.error("connector error", r.error); throw r.error; }
        const rows = r.data?.value ?? [];
        return { busy: rows.map(toBusy).filter((b): b is Busy => !!b), full: rows.length === PAGE };
      },
    })),
  });
  const loaded = results.filter((q) => q.data);
  const last = results[results.length - 1];
  // Stabile Referenz, solange sich die belegten Zeiten nicht ändern
  const busyStr = JSON.stringify(loaded.flatMap((q) => q.data!.busy).sort((a, b) => a.start - b.start));
  const busy = useMemo(() => JSON.parse(busyStr) as Busy[], [busyStr]);
  return {
    calendar: cal,
    isPending: enabled && (cal.isPending || results[0]?.isPending),
    isError: cal.isError || results.some((q) => q.isError),
    error: cal.error ?? results.find((q) => q.error)?.error,
    busy,
    hasMore: !!last?.data?.full,
    isFetching: cal.isFetching || results.some((q) => q.isFetching),
    loadMore: () => { if (last?.data?.full && !last.isFetching) setPagesByDay((s) => ({ ...s, [key]: pages + 1 })); },
    retry: () => { void qc.invalidateQueries({ queryKey: ["outlook"] }); },
  };
}

/** Eine Bewegungspause als freien Termin eintragen (nur auf ausdrücklichen Klick). */
export async function addBreakToOutlook(calendarId: string, startMs: number, endMs: number, subject: string, body?: string, opts?: { showAs?: "free" | "busy"; reminder?: number; location?: string; categories?: string[] }) {
  if (IS_WEB) throw new Error("web");
  const fmt = (ms: number) => new Date(ms).toISOString().slice(0, 19);
  const r = await Office365OutlookService.V4CalendarPostItem(calendarId, {
    subject, body, start: fmt(startMs), end: fmt(endMs), timeZone: "(UTC) Coordinated Universal Time",
    location: opts?.location, categories: opts?.categories,
    showAs: opts?.showAs ?? "free", isReminderOn: true, reminderMinutesBeforeStart: opts?.reminder ?? 1, importance: "low", sensitivity: "private",
  });
  if (!r.success) { console.error("connector error", r.error); throw r.error; }
  return r.data;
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
  const results = useQueries({
    queries: Array.from({ length: pages }, (_, p) => ({
      queryKey: ["outlook", "range", cal.data, key, p],
      enabled: enabled && !!cal.data,
      staleTime: 5 * 60_000,
      queryFn: async () => {
        const r = await Office365OutlookService.GetEventsCalendarViewV3(cal.data as string, start.toISOString(), end.toISOString(), undefined, undefined, PAGE, p * PAGE);
        if (!r.success) { console.error("connector error", r.error); throw r.error; }
        const rows = r.data?.value ?? [];
        return { busy: rows.map(toBusy).filter((b): b is Busy => !!b), full: rows.length === PAGE };
      },
    })),
  });
  const loaded = results.filter((q) => q.data);
  const last = results[results.length - 1];
  const busyStr = JSON.stringify(loaded.flatMap((q) => q.data!.busy).sort((a, b) => a.start - b.start));
  const busy = useMemo(() => JSON.parse(busyStr) as Busy[], [busyStr]);
  return {
    calendar: cal,
    isPending: enabled && (cal.isPending || results[0]?.isPending),
    isError: cal.isError || results.some((q) => q.isError),
    error: cal.error ?? results.find((q) => q.error)?.error,
    busy,
    hasMore: !!last?.data?.full,
    isFetching: cal.isFetching || results.some((q) => q.isFetching),
    loadMore: () => { if (last?.data?.full && !last.isFetching) setPagesBy((s) => ({ ...s, [key]: pages + 1 })); },
    retry: () => { void qc.invalidateQueries({ queryKey: ["outlook"] }); },
  };
}

/** Eine eingetragene Pause wieder aus Outlook entfernen. */
export async function removeBreakFromOutlook(calendarId: string, eventId: string) {
  const r = await Office365OutlookService.CalendarDeleteItem_V2(calendarId, eventId);
  if (!r.success) { console.error("connector error", r.error); throw r.error; }
}

/** Merkt sich, welche Pausen (Startzeit) als welcher Outlook-Termin eingetragen wurden. */
const EV = "movelet:outlookEvents";
export function readEvents(): Record<string, string> { try { return JSON.parse(localStorage.getItem(EV) ?? "{}"); } catch { return {}; } }
export function writeEvents(v: Record<string, string>) {
  const cutoff = Date.now() - 2 * 864e5;
  localStorage.setItem(EV, JSON.stringify(Object.fromEntries(Object.entries(v).filter(([k]) => Number(k) > cutoff))));
}
