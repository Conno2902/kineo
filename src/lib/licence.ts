// Lizenzmodell ohne Server: Ein Lizenzschlüssel ist ein signierter Text (ECDSA P-256).
// Die App prüft die Signatur mit dem öffentlichen Schlüssel aus kineo-web.json –
// kein Backend, keine Nutzerdaten, keine Anmeldung nötig. Ohne `licence.publicKey`
// (oder mit `enforce: false`) ist alles frei: die Gates greifen nur, wenn der
// Betreiber sie einschaltet.
//
// Aufbau des Schlüssels:  KINEO-PRO-1.<payload>.<signatur>
//   payload  = base64url(JSON { v:1, tier:"pro", sub:"…", exp:"JJJJ-MM-TT"|null, iat:"…" })
//   signatur = base64url(ECDSA-P-256/SHA-256 über den Payload-Text, IEEE P1363)
//
// Ehrlich: Das ist eine Lizenzprüfung, kein Kopierschutz. Ein Schlüssel kann
// weitergegeben werden; das ist bei Offline-Produkten ohne Server üblich.

export type Tier = "free" | "pro";
export interface LicencePayload { v: 1; tier: Tier; sub?: string; exp?: string | null; iat?: string }
export interface LicenceState {
  tier: Tier;
  /** Woher der Zustand kommt. */
  source: "none" | "key";
  /** Ablaufdatum (ISO-Tag) oder null = unbefristet. */
  exp: string | null;
  /** Klartext, warum eine Eingabe abgelehnt wurde. */
  reason?: "format" | "signature" | "expired" | "no-key";
  /** Kennung aus dem Schlüssel (z. B. E-Mail), nur zur Anzeige. */
  sub?: string;
}

const KEY_STORAGE = "kineo:licence";
const PREFIX = "KINEO-PRO-1.";

export const FREE: LicenceState = { tier: "free", source: "none", exp: null };

/* ───────── Kodierung ───────── */

const b64urlToBytes = (s: string): Uint8Array | null => {
  try {
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(b, (c) => c.charCodeAt(0));
  } catch { return null; }
};
const bytesToB64url = (b: Uint8Array): string =>
  btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Liest den Payload aus einem Schlüssel, ohne zu prüfen (Formprüfung). */
export function readPayload(key: string): { payload: LicencePayload; payloadText: string; sig: Uint8Array } | null {
  const t = key.trim();
  if (!t.startsWith(PREFIX)) return null;
  const parts = t.slice(PREFIX.length).split(".");
  if (parts.length !== 2) return null;
  const raw = b64urlToBytes(parts[0]);
  const sig = b64urlToBytes(parts[1]);
  if (!raw || !sig || sig.length !== 64) return null;
  try {
    const obj = JSON.parse(new TextDecoder().decode(raw)) as LicencePayload;
    if (!obj || obj.v !== 1 || (obj.tier !== "free" && obj.tier !== "pro")) return null;
    return { payload: obj, payloadText: parts[0], sig };
  } catch { return null; }
}

/** Prüft die Signatur mit dem öffentlichen Schlüssel (SPKI, base64) und liest den Ablauf. */
export async function verifyKey(key: string, publicKeyB64: string, now = new Date()): Promise<LicenceState> {
  const read = readPayload(key);
  if (!read) return { ...FREE, reason: "format" };
  const pub = b64urlToBytes(publicKeyB64) ?? b64urlToBytes(publicKeyB64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
  if (!pub) return { ...FREE, reason: "no-key" };
  try {
    const ck = await crypto.subtle.importKey("spki", pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" }, ck, read.sig,
      new TextEncoder().encode(read.payloadText),
    );
    if (!ok) return { ...FREE, reason: "signature" };
  } catch {
    return { ...FREE, reason: "no-key" };
  }
  const exp = read.payload.exp ?? null;
  if (exp && exp < now.toISOString().slice(0, 10)) {
    return { tier: "free", source: "key", exp, sub: read.payload.sub, reason: "expired" };
  }
  return { tier: read.payload.tier, source: "key", exp, sub: read.payload.sub };
}

/* ───────── Speicherung ───────── */

export function storedKey(): string {
  try { return localStorage.getItem(KEY_STORAGE) ?? ""; } catch { return ""; }
}
export function setStoredKey(key: string): void {
  const k = key.trim();
  try {
    if (k) localStorage.setItem(KEY_STORAGE, k);
    else localStorage.removeItem(KEY_STORAGE);
  } catch { /* gesperrt */ }
  // Ein entfernter Schlüssel nimmt die Freischaltung sofort zurück.
  if (!k) current = FREE;
  bump();
}

let current: LicenceState = FREE;
export const getLicence = (): LicenceState => current;

/* Signale für React */
const listeners = new Set<() => void>();
const bump = () => listeners.forEach((l) => l());
export function subscribeLicence(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Prüft den gespeicherten Schlüssel und setzt den Zustand. Bei fehlendem Schlüssel: frei. */
export async function refreshLicence(publicKeyB64?: string): Promise<LicenceState> {
  const key = storedKey();
  if (!key) { current = FREE; bump(); return current; }
  if (!publicKeyB64) { current = { ...FREE, reason: "no-key" }; bump(); return current; }
  current = await verifyKey(key, publicKeyB64);
  bump();
  return current;
}

/** true = Zusatzfunktionen sind freigeschaltet. */
export const isPro = (): boolean => current.tier === "pro";
/** Ist ein Lizenzmodell überhaupt eingeschaltet? (ohne publicKey in kineo-web.json: nein) */
export const licenceEnabled = (publicKey?: string): boolean => !!publicKey;

/* ───────── Für den Betreiber: Schlüssel erzeugen (Node, nicht im Browser) ───────── */

/** Baut den signierten Schlüsseltext aus einem Payload. Nur für tools/licence-keygen.mjs. */
export function encodeKey(payload: LicencePayload, sign: (data: Uint8Array) => Uint8Array): string {
  const text = bytesToB64url(new TextEncoder().encode(JSON.stringify(payload)));
  return PREFIX + text + "." + bytesToB64url(sign(new TextEncoder().encode(text)));
}

export { b64urlToBytes, bytesToB64url };
