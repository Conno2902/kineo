// Web-Ausgabe: Anmeldung mit dem eigenen Microsoft-Konto (privat: outlook.com/hotmail/live oder jede E-Mail, die als
// Microsoft-Konto registriert ist; auch Arbeits-/Schulkonten). Ablauf: OAuth 2.0 Autorisierungscode mit PKCE für
// Single-Page-Apps – kein Geheimnis im Browser, kein eigener Server. Daten liegen NUR in der OneDrive der Person
// (App-Ordner „Apps/Kineo“, Recht Files.ReadWrite.AppFolder) – die Herausgeberin/der Herausgeber sieht nichts.
import { webConfig, webRoot } from "@/lib/platform";

const TOK = "kineo:webToken";
const ACC = "kineo:webAccount";
const PKCE = "kineo:webPkce";
const SCOPES = "openid profile offline_access User.Read Files.ReadWrite.AppFolder";
const GRAPH = "https://graph.microsoft.com/v1.0";

interface Tokens { access: string; refresh?: string; exp: number; authority: string }
export interface WebAccount { id: string; name?: string; givenName?: string; mail?: string }

const b64url = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = (n = 48) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const readJson = <T,>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : null; } catch { return null; } };

export class LoginRequired extends Error { constructor() { super("login"); } }

/** Ist die Anmeldung überhaupt eingerichtet (Client-ID in kineo-web.json)? */
export async function webLoginAvailable(): Promise<boolean> { return !!(await webConfig()).clientId; }
export const webAccount = (): WebAccount | null => readJson<WebAccount>(ACC);
export const webSignedIn = (): boolean => !!readJson<Tokens>(TOK);

/** Leitet zur Microsoft-Anmeldung um. Nach der Rückkehr erledigt completeWebLogin() den Rest. */
export async function startWebLogin(): Promise<void> {
  const c = await webConfig();
  if (!c.clientId) throw new Error("no-client");
  const authority = c.authority || "common";
  const verifier = rand(48);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const state = rand(16);
  const redirect = webRoot();
  sessionStorage.setItem(PKCE, JSON.stringify({ verifier, state, redirect, authority }));
  const q = new URLSearchParams({
    client_id: c.clientId, response_type: "code", redirect_uri: redirect, response_mode: "query", scope: SCOPES,
    state, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account",
  });
  window.location.assign(`https://login.microsoftonline.com/${authority}/oauth2/v2.0/authorize?${q.toString()}`);
}

async function tokenRequest(authority: string, body: Record<string, string>): Promise<Tokens> {
  const c = await webConfig();
  const r = await fetch(`https://login.microsoftonline.com/${authority}/oauth2/v2.0/token`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.clientId ?? "", scope: SCOPES, ...body }).toString(),
  });
  const j = await r.json().catch(() => ({})) as { access_token?: string; refresh_token?: string; expires_in?: number };
  if (!r.ok || !j.access_token) throw new LoginRequired();
  const t: Tokens = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + ((j.expires_in ?? 3600) - 120) * 1000, authority };
  localStorage.setItem(TOK, JSON.stringify(t));
  return t;
}

/** Nach der Rückkehr von der Anmeldung: Code gegen Token tauschen, Adresse säubern. Gibt das Konto zurück (oder null). */
export async function completeWebLogin(): Promise<WebAccount | null> {
  const u = new URL(window.location.href);
  const code = u.searchParams.get("code");
  const err = u.searchParams.get("error");
  const state = u.searchParams.get("state");
  if (!code && !err) return null;
  if (state?.startsWith("sp.")) return null; // Rückkehr von der Spotify-Anmeldung (lib/spotify)
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(PKCE) ?? "null") as { verifier: string; state: string; redirect: string; authority: string } | null; } catch { return null; } })();
  ["code", "state", "session_state", "error", "error_description", "client_info"].forEach((k) => u.searchParams.delete(k));
  window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  sessionStorage.removeItem(PKCE);
  if (err || !code || !saved || saved.state !== state) return null;
  await tokenRequest(saved.authority, { grant_type: "authorization_code", code, redirect_uri: saved.redirect, code_verifier: saved.verifier });
  const me = await graph<{ id: string; displayName?: string; givenName?: string; mail?: string; userPrincipalName?: string }>("/me?$select=id,displayName,givenName,mail,userPrincipalName");
  const acc: WebAccount = { id: me.id, name: me.displayName, givenName: me.givenName, mail: me.mail || me.userPrincipalName };
  localStorage.setItem(ACC, JSON.stringify(acc));
  return acc;
}

/** Abmelden: Token und Kontoangaben von diesem Gerät entfernen (Daten in der OneDrive bleiben). */
export function webSignOut() { localStorage.removeItem(TOK); localStorage.removeItem(ACC); }

async function accessToken(): Promise<string> {
  const t = readJson<Tokens>(TOK);
  if (!t) throw new LoginRequired();
  if (t.exp > Date.now()) return t.access;
  if (!t.refresh) throw new LoginRequired();
  return (await tokenRequest(t.authority, { grant_type: "refresh_token", refresh_token: t.refresh })).access;
}

/** Microsoft Graph mit dem Token der Person. Wirft LoginRequired, wenn eine neue Anmeldung nötig ist. */
export async function graph<T>(path: string, init?: RequestInit & { raw?: boolean }): Promise<T> {
  const r = await fetch(`${GRAPH}${path}`, { ...init, headers: { Authorization: `Bearer ${await accessToken()}`, ...(init?.headers ?? {}) } });
  if (r.status === 401) { localStorage.removeItem(TOK); throw new LoginRequired(); }
  if (!r.ok) { const e = new Error(`graph ${r.status}`) as Error & { status: number }; e.status = r.status; throw e; }
  if (init?.raw || r.status === 204) return (init?.raw ? await r.text() : undefined) as T;
  return await r.json() as T;
}

const FILE = "/me/drive/special/approot:/kineo-sync.json:";
/** Sync-Datei lesen: Text oder null, wenn es sie noch nicht gibt. */
export async function webReadSync(): Promise<string | null> {
  try { return await graph<string>(`${FILE}/content`, { raw: true }); }
  catch (e) { if ((e as { status?: number }).status === 404) return null; throw e; }
}
export async function webWriteSync(body: string): Promise<void> {
  await graph(`${FILE}/content`, { method: "PUT", headers: { "Content-Type": "application/json" }, body });
}
export async function webDeleteSync(): Promise<void> {
  try { await graph(FILE, { method: "DELETE" }); }
  catch (e) { if ((e as { status?: number }).status !== 404) throw e; }
}
