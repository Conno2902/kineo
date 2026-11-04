// Geräte-Sync über die eigene OneDrive: eine JSON-Datei, die Laptop und Smartphone teilen.
import { OneDriveforBusinessService } from "../../generated";

const FOLDER = "/Apps/Kineo";
const NAME = "kineo-sync.json";
const PATH = `${FOLDER}/${NAME}`;
const ID_KEY = "movelet:syncFileId";

export interface SyncDoc<T> { app: "kineo"; v: 1; savedAt: string; device: string; store: T }

/** Inhalte kommen je nach Laufzeit als Text, als JSON-Objekt oder base64-kodiert an. */
function decode(raw: unknown): unknown {
  if (raw == null) return null;
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (typeof o.$content === "string") {
      const bin = atob(o.$content);
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    }
    return raw;
  }
  if (typeof raw === "string") {
    const s = raw.trim();
    if (s.startsWith("{")) return JSON.parse(s);
    const bin = atob(s);
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  }
  return null;
}

export async function pullDoc<T>(): Promise<SyncDoc<T> | null> {
  const meta = await OneDriveforBusinessService.GetFileMetadataByPath(PATH);
  if (!meta.success || !meta.data?.Id) return null; // noch keine Datei
  localStorage.setItem(ID_KEY, meta.data.Id);
  const r = await OneDriveforBusinessService.GetFileContent(meta.data.Id, false);
  if (!r.success) throw new Error("read");
  const doc = decode(r.data) as SyncDoc<T> | null;
  if (!doc || doc.app !== "kineo" || !doc.store) throw new Error("format");
  return doc;
}

export async function pushDoc<T>(store: T): Promise<string> {
  const doc: SyncDoc<T> = { app: "kineo", v: 1, savedAt: new Date().toISOString(), device: deviceLabel(), store };
  const body = JSON.stringify(doc);
  const id = localStorage.getItem(ID_KEY);
  if (id) {
    const u = await OneDriveforBusinessService.UpdateFile(id, body);
    if (u.success) return doc.savedAt;
    localStorage.removeItem(ID_KEY);
  }
  let c = await OneDriveforBusinessService.CreateFile(FOLDER, NAME, body);
  if (!c.success) {
    // Existiert die Datei schon (anderes Gerät), über ihre Id aktualisieren
    const meta = await OneDriveforBusinessService.GetFileMetadataByPath(PATH);
    if (meta.success && meta.data?.Id) {
      localStorage.setItem(ID_KEY, meta.data.Id);
      const u = await OneDriveforBusinessService.UpdateFile(meta.data.Id, body);
      if (u.success) return doc.savedAt;
    }
    c = await OneDriveforBusinessService.CreateFile("/", NAME, body);
    if (!c.success) throw new Error("write");
  }
  if (c.data?.Id) localStorage.setItem(ID_KEY, c.data.Id);
  return doc.savedAt;
}

export function deviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPhone|Android.+Mobile/i.test(ua)) return "Smartphone";
  if (/iPad|Android/i.test(ua)) return "Tablet";
  return "Computer";
}

interface Mergeable { history: { at: string }[]; favorites: string[]; customRoutines: { id: string }[] }

/** Führt zwei Stände zusammen: Verläufe/Favoriten/Routinen vereinigen, sonstige Einstellungen vom neueren Stand. */
export function mergeStores<T extends Mergeable>(local: T, remote: T, remoteNewer: boolean): T {
  const base = remoteNewer ? { ...local, ...remote } : { ...remote, ...local };
  const hist = new Map<string, T["history"][number]>();
  [...remote.history, ...local.history].forEach((h) => hist.set(h.at, h));
  const routines = new Map<string, T["customRoutines"][number]>();
  [...(remote.customRoutines ?? []), ...(local.customRoutines ?? [])].forEach((r) => routines.set(r.id, r));
  return {
    ...base,
    history: [...hist.values()].sort((a, b) => a.at.localeCompare(b.at)),
    favorites: [...new Set([...(remote.favorites ?? []), ...(local.favorites ?? [])])],
    customRoutines: [...routines.values()],
  };
}
