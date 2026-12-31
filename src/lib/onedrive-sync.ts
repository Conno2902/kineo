// Geräte-Sync: eine JSON-Datei, die Laptop und Smartphone teilen.
//
// Zwei Ausgaben, zwei Wege (nie vermischt):
//   • Web-Ausgabe  → Microsoft Graph über die Anmeldung der Person (lib/graph-storage.ts),
//                    Speicherort wählbar (App-Ordner oder eigener Ordner).
//   • Firmen-Ausgabe → Managed-Apps-Connector (generated/), fest /Apps/Kineo.
//
// KONFLIKTSCHUTZ: In der Web-Ausgabe wird mit eTag geschrieben. Hat ein anderes Gerät
// zwischenzeitlich geschrieben, kommt 412 zurück. `pushDoc` meldet das als `conflict`,
// damit der Aufrufer neu liest, zusammenführt und erneut schreibt – statt zu überschreiben.
// Das ist der Unterschied zwischen „Fortschritt geht manchmal verloren" und „nie".
import { applyAppearance, readAppearance } from "@/lib/appearance";
import { GraphError, deleteRemoteDoc, readRemoteDoc, writeRemoteDoc, type RemoteDoc } from "@/lib/graph-storage";
import { IS_WEB } from "@/lib/platform";
import { LoginRequired } from "@/lib/web-account";
import { activeProfileId, syncFileName } from "@/lib/profile-id";

/** Firmen-Ausgabe: OneDrive-for-Business-Client nachladen (wirft in der Web-Ausgabe). */
async function oneDrive() {
  if (IS_WEB) throw new Error("web");
  const { OneDriveforBusinessService } = await import("../../generated");
  return OneDriveforBusinessService;
}

const FOLDER = "/Apps/Kineo";
/** Dateiname der Sync-Datei – je Profil eigener Name (Standard behält kineo-sync.json). */
function syncName(): string {
  try { return syncFileName(activeProfileId(localStorage)); } catch { return "kineo-sync.json"; }
}
const syncPath = () => `${FOLDER}/${syncName()}`;
const ID_KEY = "movelet:syncFileId";
const META_KEY = "movelet:syncMeta";

/** Löschmarken und Hinzufügezeiten je Element („f:<id>“ Favorit, „r:<id>“ Routine, „h:<at>“ Verlaufseintrag). */
export interface SyncMeta { tomb: Record<string, number>; added: Record<string, number> }
export interface SyncDoc<T> { app: "kineo"; v: 2; savedAt: string; device: string; store: T; meta?: SyncMeta; settings?: SharedSettings }

/* Einstellungen, die auf allen Geräten gleich sein sollen. Bewusst lokal bleiben: Sprache, Hell/Dunkel, Vibration, Effekte, Sync selbst. */
export const SHARED_KEYS = ["movelet:voice", "movelet:sound", "movelet:countdown", "movelet:gymCoach", "movelet:appearance", "movelet:splash", "movelet:env",
  "movelet:ownSlots", "movelet:slotMode", "movelet:slotLen", "movelet:gymSched", "movelet:calendar", "movelet:retestEvent"] as const;
/** Zuordnungen „Termin → Outlook-Eintrag“: werden vereinigt, damit kein Gerät doppelte Einträge anlegt. */
const MAP_KEYS = ["movelet:outlookEvents", "movelet:gymEvents", "kineo:wissen"] as const;
/** Listen mit einem Eintrag pro Woche (Befinden, Welle 11): Einträge aller Geräte vereinigen, je Woche gewinnt der neuere. */
const WEEK_LIST_KEYS = ["kineo:befinden"] as const;
const weekOf = (iso: string) => { const d = new Date(iso); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const readList = (k: string): { at: string }[] => { try { const v = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.at === "string") : []; } catch { return []; } };
const SNAP_KEY = "movelet:settingsSynced";
export interface SharedSettings { at: string; values: Record<string, string | null>; maps?: Record<string, Record<string, string>>; lists?: Record<string, { at: string }[]> }

const readMap = (k: string): Record<string, string> => { try { const v = JSON.parse(localStorage.getItem(k) ?? "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; } };

/** Gleicht die Einstellungen je Schlüssel ab: lokal seit dem letzten Abgleich Geändertes gewinnt, sonst der neuere Stand der anderen Geräte.
 *  Ein neues Gerät (noch nie abgeglichen) übernimmt die Einstellungen aus der OneDrive. Gibt die übernommenen Schlüssel zurück. */
export function mergeShared(remote?: SharedSettings): { out: SharedSettings; applied: string[] } {
  let snap: SharedSettings | null = null;
  try { const v = JSON.parse(localStorage.getItem(SNAP_KEY) ?? "null"); if (v && typeof v === "object" && v.values) snap = v; } catch { /* neu */ }
  const applied: string[] = [];
  const values: Record<string, string | null> = {};
  let localEdit = false;
  for (const k of SHARED_KEYS) {
    const lv = localStorage.getItem(k);
    const rv = remote?.values?.[k];
    const editedHere = !!snap && (snap.values[k] ?? null) !== lv;
    if (editedHere) { values[k] = lv; localEdit = true; continue; }
    const remoteNewer = !!remote && rv !== undefined && (!snap || remote.at > snap.at);
    values[k] = remoteNewer ? rv : lv;
    if (remoteNewer && rv !== lv) {
      try { if (rv == null) localStorage.removeItem(k); else localStorage.setItem(k, rv); applied.push(k); } catch { /* voll */ }
    }
  }
  const maps: Record<string, Record<string, string>> = {};
  for (const k of MAP_KEYS) {
    const m = { ...(remote?.maps?.[k] ?? {}), ...readMap(k) };
    maps[k] = m;
    try { localStorage.setItem(k, JSON.stringify(m)); } catch { /* voll */ }
  }
  const lists: Record<string, { at: string }[]> = {};
  for (const k of WEEK_LIST_KEYS) {
    const mine = readList(k);
    const theirs = Array.isArray(remote?.lists?.[k]) ? remote!.lists![k].filter((x) => x && typeof x.at === "string") : [];
    const byWeek = new Map<string, { at: string }>();
    for (const e of [...theirs, ...mine]) { const w = weekOf(e.at); const cur = byWeek.get(w); if (!cur || cur.at < e.at) byWeek.set(w, e); }
    const merged = [...byWeek.values()].sort((a, b) => a.at.localeCompare(b.at));
    lists[k] = merged;
    if (JSON.stringify(merged) !== JSON.stringify(mine)) {
      try { localStorage.setItem(k, JSON.stringify(merged)); window.dispatchEvent(new Event("kineo:befinden")); } catch { /* voll */ }
    }
  }
  if (theirsChanged(maps, remote)) window.dispatchEvent(new Event("kineo:wissen"));
  if (applied.includes("movelet:appearance")) { applyAppearance(readAppearance()); window.dispatchEvent(new Event("kineo:look")); }
  if (applied.length) window.dispatchEvent(new Event("kineo-settings"));
  const same = !!remote && !localEdit && SHARED_KEYS.every((k) => (remote.values?.[k] ?? null) === (values[k] ?? null));
  const out: SharedSettings = { at: same ? remote!.at : new Date().toISOString(), values, maps, lists };
  try { localStorage.setItem(SNAP_KEY, JSON.stringify({ at: out.at, values })); } catch { /* voll */ }
  return { out, applied };
}

/** Hat der Abgleich neue Wissenshappen von anderen Geräten gebracht? (Dann die Wissensbox auffrischen) */
function theirsChanged(maps: Record<string, Record<string, string>>, remote?: SharedSettings) {
  const r = remote?.maps?.["kineo:wissen"];
  return !!r && Object.keys(r).length > 0 && Object.keys(maps["kineo:wissen"] ?? {}).length > 0;
}

export function readMeta(): SyncMeta {
  try { const m = JSON.parse(localStorage.getItem(META_KEY) ?? "null"); if (m && typeof m === "object" && m.tomb && m.added) return m; } catch { /* neu beginnen */ }
  return { tomb: {}, added: {} };
}
export function writeMeta(m: SyncMeta) { localStorage.setItem(META_KEY, JSON.stringify(m)); }

/** Inhalte kommen je nach Laufzeit als Bytes (Uint8Array/ArrayBuffer), Text, JSON-Objekt oder base64 an. */
export function decode(raw: unknown): unknown {
  if (raw == null) return null;
  const parseText = (txt: string) => JSON.parse(txt.replace(/^\uFEFF/, "").trim());
  const fromB64 = (b: string) => parseText(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0))));
  if (raw instanceof Uint8Array) return parseText(new TextDecoder().decode(raw));
  if (raw instanceof ArrayBuffer) return parseText(new TextDecoder().decode(new Uint8Array(raw)));
  if (ArrayBuffer.isView(raw)) return parseText(new TextDecoder().decode(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)));
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    return typeof o.$content === "string" ? fromB64(o.$content) : raw;
  }
  if (typeof raw === "string") { const s = raw.replace(/^\uFEFF/, "").trim(); return s.startsWith("{") ? parseText(s) : fromB64(s); }
  return null;
}

function isNotFound(err: unknown): boolean {
  const e = err as { status?: number; message?: string } | undefined;
  return e?.status === 404 || /\b404\b|not ?found|itemnotfound|does not exist|nicht gefunden/i.test(e?.message ?? "");
}

/** Liest die Sync-Datei. `null` nur, wenn sie sicher noch nicht existiert – jeder andere Fehler bricht ab.
 *  In der Web-Ausgabe wird zusätzlich der eTag mitgegeben, damit ein Schreibvorgang ihn prüfen kann. */
export async function pullDoc<T>(): Promise<SyncDoc<T> | null> {
  if (IS_WEB) {
    let doc: RemoteDoc | null;
    try { doc = await readRemoteDoc(); } catch (e) { throw new Error(e instanceof LoginRequired ? "login" : "read"); }
    if (doc == null) { lastEtag = undefined; return null; }
    lastEtag = doc.etag;
    const parsed = decode(doc.text) as SyncDoc<T> | null;
    if (!parsed || parsed.app !== "kineo" || !parsed.store) throw new Error("format");
    return parsed;
  }
  const svc = await oneDrive();
  const meta = await svc.GetFileMetadataByPath(syncPath());
  if (!meta.success) { if (isNotFound(meta.error)) { localStorage.removeItem(ID_KEY); return null; } throw new Error("read-meta"); }
  if (!meta.data?.Id) throw new Error("read-meta");
  localStorage.setItem(ID_KEY, meta.data.Id);
  const r = await svc.GetFileContent(meta.data.Id, false);
  if (!r.success) throw new Error("read");
  const doc = decode(r.data) as SyncDoc<T> | null;
  if (!doc || doc.app !== "kineo" || !doc.store) throw new Error("format");
  return doc;
}

/** eTag der zuletzt gelesenen Fassung (nur Web-Ausgabe). Konfliktschutz über mehrere Schritte. */
let lastEtag: string | undefined;

export interface PushResult { savedAt: string; conflict: boolean }

/**
 * Schreibt die Sync-Datei.
 * `conflict: true` bedeutet: ein anderes Gerät hat zwischenzeitlich geschrieben. Der Aufrufer
 * muss neu lesen (pullDoc), zusammenführen und erneut schreiben. Es wurde NICHTS überschrieben.
 */
export async function pushDoc<T>(store: T, meta: SyncMeta, settings?: SharedSettings): Promise<PushResult> {
  const doc: SyncDoc<T> = { app: "kineo", v: 2, savedAt: new Date().toISOString(), device: deviceLabel(), store, meta, settings };
  const body = JSON.stringify(doc);
  if (IS_WEB) {
    try {
      lastEtag = await writeRemoteDoc(body, lastEtag);
      return { savedAt: doc.savedAt, conflict: false };
    } catch (e) {
      if (e instanceof GraphError && e.status === 412) return { savedAt: doc.savedAt, conflict: true };
      throw new Error(e instanceof LoginRequired ? "login" : "write");
    }
  }
  const svc = await oneDrive();
  const id = localStorage.getItem(ID_KEY);
  if (id) {
    const u = await svc.UpdateFile(id, body);
    if (u.success) return { savedAt: doc.savedAt, conflict: false };
    if (!isNotFound(u.error)) throw new Error("write");
    localStorage.removeItem(ID_KEY);
  }
  const c = await svc.CreateFile(FOLDER, syncName(), body);
  if (!c.success || !c.data?.Id) throw new Error("write");
  localStorage.setItem(ID_KEY, c.data.Id);
  return { savedAt: doc.savedAt, conflict: false };
}

/** Entfernt die Sync-Datei (für „Alles löschen“). */
export async function deleteRemote(): Promise<void> {
  if (IS_WEB) { try { await deleteRemoteDoc(); lastEtag = undefined; } catch (e) { throw new Error(e instanceof LoginRequired ? "login" : "delete"); } return; }
  const svc = await oneDrive();
  let id = localStorage.getItem(ID_KEY);
  if (!id) {
    const meta = await svc.GetFileMetadataByPath(syncPath());
    if (!meta.success) { if (isNotFound(meta.error)) return; throw new Error("read-meta"); }
    id = meta.data?.Id ?? null;
  }
  if (!id) return;
  const d = await svc.DeleteFile(id);
  if (!d.success && !isNotFound(d.error)) throw new Error("delete");
  localStorage.removeItem(ID_KEY);
}

export function deviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPhone|Android.+Mobile/i.test(ua)) return "Smartphone";
  if (/iPad|Android/i.test(ua)) return "Tablet";
  return "Computer";
}

interface GymPart {
  sessions: { at: string }[]; tests?: { at: string }[]; body?: { d: string }[]; saved?: { id: string }[];
  coachLog?: { week: string }[]; exNotes?: Record<string, string>; events?: Record<string, string>;
}
interface Mergeable { history: { at: string }[]; favorites: string[]; customRoutines: { id: string }[]; gym?: GymPart }

/** Merkt sich Löschungen und Neuzugänge zwischen zwei lokalen Ständen. */
export function trackChanges<T extends Mergeable>(prev: T, next: T, meta: SyncMeta): SyncMeta {
  const now = Date.now();
  const keys = (x: T) => new Set([...x.favorites.map((f) => `f:${f}`), ...x.customRoutines.map((r) => `r:${r.id}`), ...x.history.map((h) => `h:${h.at}`),
    ...(x.gym?.sessions ?? []).map((g) => `g:${g.at}`), ...(x.gym?.tests ?? []).map((q) => `t:${q.at}`), ...(x.gym?.body ?? []).map((b) => `b:${b.d}`), ...(x.gym?.saved ?? []).map((q) => `s:${q.id}`)]);
  const a = keys(prev), b = keys(next);
  const m: SyncMeta = { tomb: { ...meta.tomb }, added: { ...meta.added } };
  let changed = false;
  a.forEach((k) => { if (!b.has(k)) { m.tomb[k] = now; changed = true; } });
  b.forEach((k) => { if (!a.has(k)) { m.added[k] = now; changed = true; } });
  return changed ? m : meta;
}

/** Führt zwei Stände zusammen: Elemente vereinigen, Löschungen respektieren, übrige Einstellungen vom neueren Stand. */
export function mergeStores<T extends Mergeable>(local: T, remote: T, remoteNewer: boolean, lm: SyncMeta, rm: SyncMeta | undefined): { store: T; meta: SyncMeta } {
  const meta: SyncMeta = { tomb: { ...(rm?.tomb ?? {}) }, added: { ...(rm?.added ?? {}) } };
  for (const [k, v] of Object.entries(lm.tomb)) meta.tomb[k] = Math.max(meta.tomb[k] ?? 0, v);
  for (const [k, v] of Object.entries(lm.added)) meta.added[k] = Math.max(meta.added[k] ?? 0, v);
  const alive = (k: string) => !(k in meta.tomb) || (meta.added[k] ?? 0) > meta.tomb[k];
  const base = remoteNewer ? { ...local, ...remote } : { ...remote, ...local };
  const hist = new Map<string, T["history"][number]>();
  [...remote.history, ...local.history].forEach((h) => { if (alive(`h:${h.at}`)) hist.set(h.at, h); });
  const routines = new Map<string, T["customRoutines"][number]>();
  [...(remote.customRoutines ?? []), ...(local.customRoutines ?? [])].forEach((r) => { if (alive(`r:${r.id}`)) routines.set(r.id, r); });
  // Trainings (Fitnessstudio) wie den Verlauf zusammenführen
  const gyms = new Map<string, { at: string }>();
  [...(remote.gym?.sessions ?? []), ...(local.gym?.sessions ?? [])].forEach((g) => { if (alive(`g:${g.at}`)) gyms.set(g.at, g); });
  const gymBase = remoteNewer ? (remote.gym ?? local.gym) : (local.gym ?? remote.gym);
  /* Studio-Daten verlustfrei zusammenführen: Leistungs-Checks, Körpermaße, gespeicherte Workouts, Coach-Rückblick, Notizen, Termine.
     Bei gleichem Schlüssel gewinnt der neuere Stand. */
  const [older, newer] = remoteNewer ? [local.gym, remote.gym] : [remote.gym, local.gym];
  const byKey = <X,>(a: X[] | undefined, b: X[] | undefined, key: (x: X) => string, prefix?: string) => {
    const m = new Map<string, X>();
    [...(a ?? []), ...(b ?? [])].forEach((x) => { const k = key(x); if (!prefix || alive(`${prefix}:${k}`)) m.set(k, x); });
    return [...m.values()];
  };
  const gymExtra = gymBase ? {
    tests: byKey(older?.tests, newer?.tests, (x) => x.at, "t").sort((a, b) => a.at.localeCompare(b.at)),
    body: byKey(older?.body, newer?.body, (x) => x.d, "b").sort((a, b) => a.d.localeCompare(b.d)),
    saved: byKey(older?.saved, newer?.saved, (x) => x.id, "s"),
    coachLog: byKey(older?.coachLog, newer?.coachLog, (x) => x.week).sort((a, b) => a.week.localeCompare(b.week)),
    exNotes: { ...(older?.exNotes ?? {}), ...(newer?.exNotes ?? {}) },
    events: { ...(older?.events ?? {}), ...(newer?.events ?? {}) },
  } : null;
  return {
    store: {
      ...base,
      ...(gymBase && gymExtra ? { gym: { ...gymBase, ...gymExtra, sessions: [...gyms.values()].sort((a, b) => a.at.localeCompare(b.at)) } } : {}),
      history: [...hist.values()].sort((a, b) => a.at.localeCompare(b.at)),
      favorites: [...new Set([...(remote.favorites ?? []), ...(local.favorites ?? [])])].filter((f) => alive(`f:${f}`)),
      customRoutines: [...routines.values()],
    },
    meta,
  };
}
