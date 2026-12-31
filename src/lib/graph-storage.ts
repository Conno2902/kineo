// Sync-Speicher über Microsoft Graph (Web-Ausgabe).
//
// Zwei Speicherorte, von der Person gewählt:
//   • App-Ordner   – Spezialordner „Apps/Kineo“ in der eigenen OneDrive. Engstes Recht
//                    (Files.ReadWrite.AppFolder): andere Dateien sind unsichtbar.
//   • Eigener Ordner – ein selbst gewählter Pfad in OneDrive (Files.ReadWrite nötig).
//
// KONFLIKTSCHUTZ (wichtig für Verlauf und Workouts): Jedes Schreiben prüft den eTag der
// gelesenen Fassung. Hat ein anderes Gerät in der Zwischenzeit geschrieben, antwortet Graph
// mit 412 – dann liest der Aufrufer neu und führt zusammen, statt zu überschreiben.
// Ohne diese Prüfung gingen Einträge verloren, die zwischen Lesen und Schreiben entstanden.
import { LoginRequired, graph, graphTagged } from "@/lib/web-account";
import { storageLocation, type StorageLocation } from "@/lib/storage-location";
import { activeProfileId, syncFileName } from "@/lib/profile-id";

/** Dateiname der Sync-Datei – je Profil eigener Name (Standard behält kineo-sync.json). */
function fileName(): string {
  try { return syncFileName(activeProfileId(localStorage)); } catch { return "kineo-sync.json"; }
}

/** Ein Graph-Fehler mit Status, damit der Aufrufer 412 (Konflikt) von 404 (nicht da) trennen kann.
 *  Bewusst ohne Parameter-Property: die QA-Skripte laufen mit Nodes TypeScript-Strip-Modus,
 *  der diese Kurzform nicht kennt. */
export class GraphError extends Error {
  status: number;
  constructor(status: number, what: string) {
    super(`${what} ${status}`);
    this.status = status;
    this.name = "GraphError";
  }
}

function isStatus(e: unknown, ...codes: number[]): boolean {
  const s = (e as { status?: number } | undefined)?.status;
  return s !== undefined && codes.includes(s);
}

/** Pfad zur Sync-Datei im gewählten Speicherort. */
export function filePath(loc: StorageLocation = storageLocation()): string {
  const FILE = fileName();
  if (loc.kind === "appfolder") return `/me/drive/special/approot:/${FILE}:`;
  const clean = loc.path.replace(/^\/+|\/+$/g, "");
  return `/me/drive/root:/${encodeURI(clean)}/${FILE}:`;
}

/** Ordner-Pfad (ohne Datei) – zum Anlegen des Ordners. */
function folderPath(loc: StorageLocation): string | null {
  if (loc.kind === "appfolder") return null; // App-Ordner existiert oder entsteht automatisch
  return `/me/drive/root:/${encodeURI(loc.path.replace(/^\/+|\/+$/g, ""))}`;
}

/** Stellt sicher, dass der gewählte Ordner existiert (nur beim eigenen Ordner nötig). */
export async function ensureFolder(loc: StorageLocation = storageLocation()): Promise<void> {
  if (loc.kind !== "custom") return; // App-Ordner entsteht automatisch
  const p = folderPath(loc);
  if (!p) return;
  try {
    await graph(p);
    return; // vorhanden
  } catch (e) {
    if (!isStatus(e, 404)) throw e;
  }
  // Anlegen: Elternpfad + Name
  const clean = loc.path.replace(/^\/+|\/+$/g, "");
  const cut = clean.lastIndexOf("/");
  const parent = cut < 0 ? "/me/drive/root" : `/me/drive/root:/${encodeURI(clean.slice(0, cut))}:`;
  const name = cut < 0 ? clean : clean.slice(cut + 1);
  try {
    await graph(`${parent}/children`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, folder: {}, "@microsoft.graph.conflictBehavior": "fail" }),
    });
  } catch (e) {
    // 409 = hat ein anderes Gerät parallel angelegt. Kein Fehler.
    if (!isStatus(e, 409)) throw e;
  }
}

export interface RemoteDoc { text: string; etag?: string }

/** Liest die Sync-Datei. `null` nur, wenn sie sicher nicht existiert. */
export async function readRemoteDoc(loc: StorageLocation = storageLocation()): Promise<RemoteDoc | null> {
  const path = filePath(loc);
  try {
    // Metadaten zuerst: liefert den eTag für den späteren Konfliktschutz.
    const meta = await graphTagged<{ id?: string; size?: number }>(path);
    const token = await graph<string>(`${path}/content`, { raw: true });
    return { text: typeof token === "string" ? token : String(token), etag: meta.etag };
  } catch (e) {
    if (isStatus(e, 404)) return null;
    if (e instanceof LoginRequired) throw e;
    throw e;
  }
}

/**
 * Schreibt die Sync-Datei. Mit `etag` wird ein Konflikt erkannt (412) statt überschrieben.
 * Ohne `etag` entsteht die Datei neu (oder wird erzwungen überschrieben).
 * Gibt den neuen eTag zurück, damit der nächste Schreibvorgang wieder geschützt ist.
 */
export async function writeRemoteDoc(body: string, etag?: string, loc: StorageLocation = storageLocation()): Promise<string | undefined> {
  const path = filePath(loc);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  // If-Match nur setzen, wenn ein eTag bekannt ist. „*“ würde jede Fassung treffen.
  if (etag) headers["If-Match"] = etag;
  try {
    await graph(`${path}/content`, { method: "PUT", headers, body });
  } catch (e) {
    if (isStatus(e, 412)) throw new GraphError(412, "conflict");
    if (isStatus(e, 404)) {
      // Ordner fehlt (z. B. auf einem neuen Gerät): anlegen und einmal wiederholen.
      await ensureFolder(loc);
      await graph(`${path}/content`, { method: "PUT", headers, body });
    } else throw e;
  }
  // Neuen eTag holen, damit der nächste Schreibvorgang geschützt ist.
  try {
    const meta = await graphTagged<{ id?: string }>(path);
    return meta.etag;
  } catch { return undefined; }
}

export async function deleteRemoteDoc(loc: StorageLocation = storageLocation()): Promise<void> {
  try { await graph(filePath(loc), { method: "DELETE" }); }
  catch (e) { if (!isStatus(e, 404)) throw e; }
}

/** Kandidaten für die Ordnerwahl: der eigene OneDrive-Stamm und die Standardordner. */
export async function listRootFolders(): Promise<{ name: string; path: string }[]> {
  try {
    const r = await graph<{ value: { name: string; folder?: unknown }[] }>("/me/drive/root/children?$select=name,folder&$top=200");
    return (r.value ?? [])
      .filter((x) => x.folder)
      .map((x) => ({ name: x.name, path: `/${x.name}` }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (e) {
    if (e instanceof LoginRequired) throw e;
    return [];
  }
}
