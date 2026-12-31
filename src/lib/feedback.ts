// Welle 12 – Integriertes Feedback: in unter 10 Sekunden aus jeder Situation, Kontext automatisch, offline zwischengespeichert,
// zentral als menschenlesbare Tabelle in der eigenen OneDrive (Apps/Kineo/Kineo-Feedback.csv; Web-Ausgabe: App-Ordner der OneDrive).
// Der Status (neu · geplant · umgesetzt) wird in derselben Tabelle gepflegt – jede Verbesserungsrunde setzt ihn, die App liest ihn zurück.
// Körperliche Beschwerden laufen bewusst NICHT hier hinein (Gesundheitsdaten bleiben auf dem Gerät, Sicherheitsablauf im Player).
import { IS_WEB } from "@/lib/platform";
import { graph } from "@/lib/web-account";
import { APP_VERSION, RELEASES, standLabel } from "@/lib/release";

/** App-Stand für Rückmeldungen: Fassung aus release.ts, Datum aus dem jüngsten Protokolleintrag. */
export const APP_STAND = standLabel(undefined, APP_VERSION, RELEASES[0]?.at ?? "");
export const FB_KEY = "kineo:feedback";
export const FB_EVENT = "kineo:feedback-changed";
export const FB_OPEN_EVENT = "kineo:feedback-open";
const FOLDER = "/Apps/Kineo";
const NAME = "Kineo-Feedback.csv";
const ID_KEY = "kineo:feedbackFileId";

export type FbCategory = "bild" | "seite" | "tempo" | "ablauf" | "ui" | "text" | "idee" | "sonst";
export type FbStatus = "neu" | "geplant" | "umgesetzt" | "abgelehnt";

/** Kategorien in Anzeige-Reihenfolge (deutsch/englisch über i18n). */
export const FB_CATEGORIES: { id: FbCategory; de: string; details: string[] }[] = [
  { id: "bild", de: "Bild passt nicht", details: ["Sitzen/Stehen falsch", "Hilfsmittel fehlt oder falsch", "Bewegung anders als im Text", "Andere Seite oder Richtung"] },
  { id: "seite", de: "Seite unklar", details: ["Welche Seite zuerst?", "Seitenwechsel kam zu früh/spät", "Bild zeigt die andere Seite"] },
  { id: "tempo", de: "Zählung/Tempo", details: ["Zu schnell", "Zu langsam", "Zählung stimmt nicht", "Zu viele Wiederholungen", "Zu wenige Wiederholungen"] },
  { id: "ablauf", de: "Ablauf unklar", details: ["Startposition unklar", "Reihenfolge unklar", "Endposition unklar", "Wie lange halten?"] },
  { id: "ui", de: "Bedienung/UI", details: ["Knopf schwer zu treffen", "Etwas ist verdeckt", "Text zu klein", "Zu viele Schritte"] },
  { id: "text", de: "Text", details: ["Fehler im Text", "Unverständlich", "Übersetzung"] },
  { id: "idee", de: "Idee", details: [] },
  { id: "sonst", de: "Sonstiges", details: [] },
];
export const FB_STATUS_LABEL: Record<FbStatus, string> = { neu: "neu", geplant: "geplant", umgesetzt: "umgesetzt", abgelehnt: "verworfen" };

/** Was gerade zu sehen ist – setzt die App beim Navigieren bzw. der Player je Sekunde. */
export interface FbContext {
  screen: string;
  exId?: string; exName?: string;
  phase?: string; side?: string; rep?: string; time?: string;
}
let ctx: FbContext = { screen: "Start" };
export const setFeedbackContext = (c: Partial<FbContext>, replace = false) => { ctx = replace ? { screen: c.screen ?? ctx.screen, ...c } : { ...ctx, ...c }; };
export const feedbackContext = (): FbContext => ({ ...ctx });

export interface FbEntry extends FbContext {
  id: string; at: string; cat: FbCategory; detail?: string; text?: string;
  device: string; lang: string; stand: string;
  status: FbStatus; doneIn?: string;
  /** schon in der zentralen Tabelle */
  synced?: boolean;
}

export function deviceInfo(): string {
  if (typeof navigator === "undefined") return "unbekannt";
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "anderes";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const w = typeof window !== "undefined" ? `${window.innerWidth}×${window.innerHeight}` : "";
  return `${os} · ${br} · ${w}${IS_WEB ? " · Web-Ausgabe" : ""}`;
}

export function readFeedback(): FbEntry[] {
  try { const v = JSON.parse(localStorage.getItem(FB_KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string") : []; } catch { return []; }
}
function writeFeedback(list: FbEntry[]) {
  try { localStorage.setItem(FB_KEY, JSON.stringify(list.slice(-300))); } catch { /* voll */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FB_EVENT));
}

/** Neue Rückmeldung speichern (sofort lokal, Übertragung im Hintergrund). */
export function addFeedback(e: { cat: FbCategory; detail?: string; text?: string; context?: Partial<FbContext>; lang?: string }, now = new Date()): FbEntry {
  const c = { ...feedbackContext(), ...(e.context ?? {}) };
  const entry: FbEntry = {
    ...c, id: `fb-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, at: now.toISOString(), cat: e.cat,
    detail: e.detail || undefined, text: e.text?.trim().slice(0, 500) || undefined,
    device: deviceInfo(), lang: e.lang ?? "de", stand: APP_STAND, status: "neu", synced: false,
  };
  writeFeedback([...readFeedback(), entry]);
  return entry;
}

/** Kategorie aus freiem Text erraten (Frag Kineo, Sprache). */
export function guessCategory(text: string): FbCategory {
  const n = text.toLowerCase();
  if (/bild|foto|figur|animation|3d|zeigt|picture|image|photo/.test(n)) return "bild";
  if (/seite|links|rechts|side|left|right/.test(n)) return "seite";
  if (/tempo|zähl|zaehl|wiederhol|schnell|langsam|count|reps?|fast|slow/.test(n)) return "tempo";
  if (/ablauf|reihenfolge|position|unklar|wie geht|order|unclear/.test(n)) return "ablauf";
  if (/knopf|button|tippen|verdeckt|klein|scroll|menü|menu|bedien/.test(n)) return "ui";
  if (/text|tippfehler|schreib|übersetz|typo|translation/.test(n)) return "text";
  if (/idee|wäre schön|waere schoen|wünsch|wuensch|vorschlag|idea|would be nice|wish/.test(n)) return "idee";
  return "sonst";
}

// ── Tabelle (CSV, Semikolon, UTF-8 mit BOM – öffnet sich in Excel direkt als Tabelle) ──
export const CSV_HEAD = ["ID", "Datum", "Kategorie", "Detail", "Bereich", "Übung", "Übungs-ID", "Phase/Seite", "Wiederholung", "Zeit in Übung", "Text", "Gerät", "Sprache", "App-Stand", "Status", "Umgesetzt in"];
const catDe = (c: FbCategory) => FB_CATEGORIES.find((x) => x.id === c)?.de ?? c;
const catFromDe = (s: string): FbCategory => FB_CATEGORIES.find((x) => x.de === s || x.id === s)?.id ?? "sonst";
const statusFrom = (s: string): FbStatus => (s === "geplant" || s === "umgesetzt" || s === "abgelehnt" || s === "verworfen" || s === "nicht umgesetzt" ? (s === "verworfen" || s === "nicht umgesetzt" ? "abgelehnt" : s) : "neu");
const esc = (v: string | undefined) => { const x = (v ?? "").replace(/\r?\n/g, " "); return /[;"]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
const fmtDate = (iso: string) => { const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };

export function toCsv(list: FbEntry[]): string {
  const rows = list.map((e) => [e.id, fmtDate(e.at), catDe(e.cat), e.detail, e.screen, e.exName, e.exId, [e.phase, e.side].filter(Boolean).join(" · "), e.rep, e.time, e.text, e.device, e.lang, e.stand, FB_STATUS_LABEL[e.status], e.doneIn].map(esc).join(";"));
  return "\uFEFF" + [CSV_HEAD.join(";"), ...rows].join("\r\n") + "\r\n";
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ";") { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur); return out;
}

/** Liest die Tabelle (auch nach Bearbeitung in Excel: Spalten über die Kopfzeile, Status deutsch). */
export function fromCsv(text: string): FbEntry[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const head = splitCsvLine(lines[0]).map((h) => h.trim());
  const col = (name: string) => head.indexOf(name);
  const out: FbEntry[] = [];
  for (const l of lines.slice(1)) {
    const c = splitCsvLine(l); const g = (n: string) => (col(n) >= 0 ? c[col(n)]?.trim() ?? "" : "");
    const id = g("ID"); if (!id) continue;
    const [phase, side] = g("Phase/Seite").split(" · ");
    const dt = g("Datum").replace(" ", "T");
    out.push({ id, at: Number.isNaN(Date.parse(dt)) ? new Date().toISOString() : new Date(dt).toISOString(), cat: catFromDe(g("Kategorie")), detail: g("Detail") || undefined,
      screen: g("Bereich"), exName: g("Übung") || undefined, exId: g("Übungs-ID") || undefined, phase: phase || undefined, side: side || undefined,
      rep: g("Wiederholung") || undefined, time: g("Zeit in Übung") || undefined, text: g("Text") || undefined, device: g("Gerät"), lang: g("Sprache") || "de",
      stand: g("App-Stand"), status: statusFrom(g("Status")), doneIn: g("Umgesetzt in") || undefined, synced: true });
  }
  return out;
}

/** Zusammenführen: Inhalte von diesem Gerät, Status und „Umgesetzt in“ aus der Tabelle (dort pflegt die Verbesserungsrunde). */
export function mergeFeedback(local: FbEntry[], remote: FbEntry[]): { local: FbEntry[]; table: FbEntry[] } {
  const rm = new Map(remote.map((r) => [r.id, r]));
  const loc = local.map((e) => { const r = rm.get(e.id); return r ? { ...e, status: r.status, doneIn: r.doneIn, synced: true } : { ...e, synced: true }; });
  const table = [...remote.map((r) => { const l = local.find((x) => x.id === r.id); return l ? { ...l, status: r.status, doneIn: r.doneIn } : r; }), ...local.filter((e) => !rm.has(e.id))];
  table.sort((a, b) => a.at.localeCompare(b.at));
  return { local: loc, table };
}

// ── Übertragung ──
/** Dateiinhalt kommt je nach Laufzeit als Text, Bytes, base64 oder { $content } an. */
export function decodeText(raw: unknown): string {
  if (raw == null) return "";
  const b64 = (b: string) => new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
  if (raw instanceof Uint8Array) return new TextDecoder().decode(raw);
  if (raw instanceof ArrayBuffer) return new TextDecoder().decode(new Uint8Array(raw));
  if (typeof raw === "object") { const o = raw as Record<string, unknown>; return typeof o.$content === "string" ? b64(o.$content) : ""; }
  if (typeof raw === "string") {
    const t = raw.replace(/^\uFEFF/, "");
    if (t.startsWith("ID;") || t.includes(";")) return t;
    try { return b64(t.trim()); } catch { return t; }
  }
  return "";
}
const WEB_FILE = `/me/drive/special/approot:/${NAME}:`;
/** Firmen-Ausgabe: OneDrive-for-Business-Client nachladen (siehe lib/m365.ts). */
async function oneDrive() {
  if (IS_WEB) throw new Error("web");
  const { OneDriveforBusinessService } = await import("../../generated");
  return OneDriveforBusinessService;
}
async function readRemote(): Promise<string | null> {
  if (IS_WEB) {
    try { return await graph<string>(`${WEB_FILE}/content`, { raw: true }); } catch (e) { if ((e as { status?: number }).status === 404) return null; throw e; }
  }
  const svc = await oneDrive();
  const meta = await svc.GetFileMetadataByPath(`${FOLDER}/${NAME}`);
  if (!meta.success) { const m = (meta.error as { message?: string } | undefined)?.message ?? ""; if (/404|not ?found|does not exist/i.test(m)) { localStorage.removeItem(ID_KEY); return null; } throw new Error("read-meta"); }
  if (!meta.data?.Id) return null;
  localStorage.setItem(ID_KEY, meta.data.Id);
  const r = await svc.GetFileContent(meta.data.Id, false);
  if (!r.success) throw new Error("read");
  return decodeText(r.data);
}
async function writeRemote(body: string): Promise<void> {
  if (IS_WEB) { await graph(`${WEB_FILE}/content`, { method: "PUT", headers: { "Content-Type": "text/csv; charset=utf-8" }, body }); return; }
  const svc = await oneDrive();
  const id = localStorage.getItem(ID_KEY);
  if (id) { const u = await svc.UpdateFile(id, body); if (u.success) return; localStorage.removeItem(ID_KEY); }
  const c = await svc.CreateFile(FOLDER, NAME, body);
  if (!c.success || !c.data?.Id) throw new Error("write");
  localStorage.setItem(ID_KEY, c.data.Id);
}

let syncing: Promise<"ok" | "offline" | "error"> | null = null;
/** Offene Rückmeldungen übertragen und Status aus der Tabelle holen. Ohne Netz bleibt alles lokal und wird später nachgeholt. */
export function syncFeedback(): Promise<"ok" | "offline" | "error"> {
  if (syncing) return syncing;
  syncing = (async () => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline" as const;
    try {
      const txt = await readRemote();
      const remote = txt ? fromCsv(txt) : [];
      const local = readFeedback();
      const { local: nl, table } = mergeFeedback(local, remote);
      const needWrite = local.some((e) => !e.synced) || !txt;
      if (needWrite && table.length) await writeRemote(toCsv(table));
      writeFeedback(nl);
      return "ok" as const;
    } catch { return "error" as const; } finally { setTimeout(() => { syncing = null; }, 0); }
  })();
  return syncing;
}
export const pendingFeedback = () => readFeedback().filter((e) => !e.synced).length;

/** Öffnet das Feedback-Fenster von überall (z. B. Befehlspalette, Übungsdetail, Frag Kineo). */
export function openFeedback(o: { cat?: FbCategory; text?: string; context?: Partial<FbContext> } = {}) {
  window.dispatchEvent(new CustomEvent(FB_OPEN_EVENT, { detail: o }));
}

/** Welle 13 – Wochenblick: was in den letzten 7 Tagen gemeldet wurde (Status, häufigste Kategorien und Übungen). */
export interface FbWeek { total: number; neu: number; geplant: number; umgesetzt: number; cats: [FbCategory, number][]; exercises: [string, number][]; from: Date; to: Date }
export function weekSummary(list: FbEntry[], now = new Date()): FbWeek {
  const from = new Date(now.getTime() - 7 * 864e5);
  const recent = list.filter((e) => new Date(e.at) >= from && new Date(e.at) <= now);
  const count = <K extends string>(keys: K[]) => { const m = new Map<K, number>(); for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3); };
  return {
    total: recent.length, neu: recent.filter((e) => e.status === "neu").length, geplant: recent.filter((e) => e.status === "geplant").length,
    umgesetzt: list.filter((e) => e.status === "umgesetzt" && new Date(e.at) >= new Date(now.getTime() - 30 * 864e5)).length,
    cats: count(recent.map((e) => e.cat)), exercises: count(recent.map((e) => e.exName).filter((x): x is string => !!x)), from, to: now,
  };
}
/** Zeilen für die Wochen-Mail (menschenlesbar, ohne Technik). */
export function weekLines(w: FbWeek, tr: (s: string, v?: Record<string, string | number>) => string): string[] {
  const label = (c: FbCategory) => tr(FB_CATEGORIES.find((x) => x.id === c)?.de ?? "Sonstiges");
  return [
    tr("{n} Rückmeldungen in den letzten 7 Tagen – {a} neu, {b} geplant.", { n: w.total, a: w.neu, b: w.geplant }),
    tr("{n} Rückmeldungen in den letzten 30 Tagen umgesetzt.", { n: w.umgesetzt }),
    ...(w.cats.length ? [tr("Häufigste Themen: {list}", { list: w.cats.map(([c, n]) => `${label(c)} (${n})`).join(", ") })] : []),
    ...(w.exercises.length ? [tr("Meiste Meldungen: {list}", { list: w.exercises.map(([e, n]) => `${e} (${n})`).join(", ") })] : []),
    tr("Alle Einträge: OneDrive › Apps › Kineo › Kineo-Feedback.csv (öffnet in Excel, Filter „Status = neu“)."),
  ];
}
