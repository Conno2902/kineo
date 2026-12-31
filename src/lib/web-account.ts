// Web-Ausgabe: Anmeldung mit dem eigenen Microsoft-Konto (privat oder Arbeits-/Schulkonto).
//
// Ablauf: OAuth 2.0 Autorisierungscode mit PKCE für Single-Page-Apps – kein Geheimnis im
// Browser, kein eigener Server. Daten liegen NUR im Speicher der Person (OneDrive-App-Ordner
// oder ein selbst gewählter Ordner) – die Herausgeberin/der Herausgeber sieht nichts.
//
// Zugriff ist GESTUFT (siehe lib/access-scopes.ts): Basis (Profil + App-Ordner) wird immer
// erfragt, Kalender und freier Ordner nur, wenn die Person sie nutzt. Kommt eine Stufe hinzu,
// zeigt Microsoft einen kurzen Zustimmungsdialog – kein zweiter Anmeldevorgang.
import { scopesFor, tiersFromScopes, type ScopeTier } from "@/lib/access-scopes";
import { webConfig, webRoot } from "@/lib/platform";

const TOK = "kineo:webToken";
const ACC = "kineo:webAccount";
const PKCE = "kineo:webPkce";
/** Stille Erneuerung ist gescheitert (Microsoft-Sitzung abgelaufen) – bis zur nächsten Anmeldung Hinweis statt Automatik. */
const REAUTH = "kineo:webReauth";
/** Zeitpunkt des letzten stillen Erneuerungsversuchs (Schutz vor Schleifen). */
const SILENT_AT = "kineo:webSilentAt";
/** Microsoft gibt Single-Page-Apps Refresh-Tokens mit fester Laufzeit von 24 Stunden (nicht verlängerbar). */
export const SPA_REFRESH_MS = 24 * 3600_000;
/** So lange vor Ablauf wird beim Start still erneuert – damit eine Sitzung nicht mittendrin abreißt. */
export const RENEW_MARGIN_MS = 3 * 3600_000;
const GRAPH = "https://graph.microsoft.com/v1.0";

/** rtExp: Ablauf des Refresh-Tokens (ms); 0 = unbekannt (Anmeldung aus einer älteren Version). */
interface Tokens {
  access: string;
  refresh?: string;
  exp: number;
  authority: string;
  rtExp?: number;
  /** Erteilte Stufen. Fehlt bei Anmeldungen aus einer älteren Version – dann wird erneut zustimmen lassen. */
  tiers?: ScopeTier[];
}
export interface WebAccount { id: string; name?: string; givenName?: string; mail?: string }

const b64url = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = (n = 48) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const readJson = <T,>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : null; } catch { return null; } };

export class LoginRequired extends Error { constructor() { super("login"); } }

/** Ist die Anmeldung überhaupt eingerichtet (Client-ID in kineo-web.json)? */
export async function webLoginAvailable(): Promise<boolean> { return !!(await webConfig()).clientId; }
export const webAccount = (): WebAccount | null => readJson<WebAccount>(ACC);
export const webSignedIn = (): boolean => !!readJson<Tokens>(TOK);
/** Ist die stille Erneuerung gescheitert (dann bis zur nächsten Anmeldung keine Automatik mehr)? */
export const webReauthNeeded = (): boolean => { try { return !!localStorage.getItem(REAUTH); } catch { return false; } };
/** Kann Kineo noch ohne neue Anmeldung auf den Speicher zugreifen? */
export function webTokenUsable(now = Date.now()): boolean {
  const t = readJson<Tokens>(TOK);
  if (!t) return false;
  return t.exp > now || (!!t.refresh && (!t.rtExp || t.rtExp > now));
}

/** Welche Stufen sind erteilt? Leer, wenn unbekannt (alte Anmeldung) – dann fragt Kineo neu. */
export const webGrantedTiers = (): ScopeTier[] => readJson<Tokens>(TOK)?.tiers ?? [];

/** Reine Regel (testbar): Ist beim Start eine Erneuerung fällig? Ohne Token oder mit unbekannter Laufzeit: ja. */
export function renewalDue(t: { rtExp?: number } | null, now: number, margin = RENEW_MARGIN_MS): boolean {
  if (!t || !t.rtExp) return true;
  return t.rtExp - now < margin;
}

/** Leitet zur Microsoft-Anmeldung um. Nach der Rückkehr erledigt completeWebLogin() den Rest.
 *  silent: ohne Oberfläche (prompt=none) – klappt, solange die Microsoft-Sitzung im Browser noch gilt.
 *  hint: E-Mail des bekannten Kontos, damit keine Kontoauswahl nötig ist.
 *  tiers: gewünschte Zugriffsstufen; fehlende lösen einen Zustimmungsdialog aus. */
export async function startWebLogin(opts: { silent?: boolean; hint?: string; tiers?: readonly ScopeTier[] } = {}): Promise<void> {
  const c = await webConfig();
  if (!c.clientId) throw new Error("no-client");
  const authority = c.authority || "common";
  const verifier = rand(48);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const state = rand(16);
  const redirect = webRoot();
  const tiers = opts.tiers ?? (["basis"] as const);
  sessionStorage.setItem(PKCE, JSON.stringify({ verifier, state, redirect, authority, silent: !!opts.silent }));
  const q = new URLSearchParams({
    client_id: c.clientId, response_type: "code", redirect_uri: redirect, response_mode: "query",
    scope: scopesFor(tiers),
    state, code_challenge: challenge, code_challenge_method: "S256",
  });
  if (opts.silent) q.set("prompt", "none");
  else if (opts.hint) q.set("login_hint", opts.hint);
  // Ohne still/none: Microsoft zeigt die Kontoauswahl nur, wenn keine Sitzung besteht,
  // und den Zustimmungsdialog nur für Scopes, die noch fehlen (inkrementelle Einwilligung).
  // Deshalb hier KEIN prompt=consent: das würde bei jedem Anmelden einen Dialog erzwingen.
  else q.set("prompt", "select_account");
  window.location.assign(`https://login.microsoftonline.com/${authority}/oauth2/v2.0/authorize?${q.toString()}`);
}

/** rtExp: "neu" beim Tausch des Anmelde-Codes (24 h ab jetzt), sonst die Laufzeit des alten Refresh-Tokens (wird nicht verlängert). */
async function tokenRequest(authority: string, body: Record<string, string>, rtExp: number | "neu", scope: string, prevTiers?: ScopeTier[]): Promise<Tokens> {
  const c = await webConfig();
  const r = await fetch(`https://login.microsoftonline.com/${authority}/oauth2/v2.0/token`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.clientId ?? "", ...body }).toString(),
  });
  const j = await r.json().catch(() => ({})) as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string };
  if (!r.ok || !j.access_token) throw new LoginRequired();
  // Erteilte Stufen aus der Antwort lesen; fehlt die Angabe, die angeforderten annehmen.
  const granted = j.scope ? tiersFromScopes(j.scope) : tiersFromScopes(scope);
  const tiers = granted.length ? granted : (prevTiers ?? ["basis"]);
  const t: Tokens = {
    access: j.access_token, refresh: j.refresh_token, exp: Date.now() + ((j.expires_in ?? 3600) - 120) * 1000, authority,
    rtExp: rtExp === "neu" ? Date.now() + SPA_REFRESH_MS - 5 * 60_000 : rtExp,
    tiers,
  };
  localStorage.setItem(TOK, JSON.stringify(t));
  return t;
}

export interface WebLoginResult { account: WebAccount; silent: boolean; tiers: ScopeTier[] }
/** Nach der Rückkehr von der Anmeldung: Code gegen Token tauschen, Adresse säubern. Gibt das Konto zurück (oder null). */
export async function completeWebLogin(): Promise<WebLoginResult | null> {
  const u = new URL(window.location.href);
  const code = u.searchParams.get("code");
  const err = u.searchParams.get("error");
  const state = u.searchParams.get("state");
  if (!code && !err) return null;
  if (state?.startsWith("sp.")) return null; // Rückkehr von der Spotify-Anmeldung (lib/spotify)
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(PKCE) ?? "null") as { verifier: string; state: string; redirect: string; authority: string; silent?: boolean } | null; } catch { return null; } })();
  ["code", "state", "session_state", "error", "error_description", "client_info"].forEach((k) => u.searchParams.delete(k));
  window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  sessionStorage.removeItem(PKCE);
  if (err || !code || !saved || saved.state !== state) {
    // Stille Erneuerung abgelehnt (z. B. login_required): ab jetzt Hinweis „Anmeldung erneuern“ statt weiterer Versuche
    if (saved?.silent && saved.state === state) { try { localStorage.setItem(REAUTH, new Date().toISOString()); } catch { /* egal */ } }
    return null;
  }
  try {
    const prev = readJson<Tokens>(TOK);
    const t = await tokenRequest(saved.authority, { grant_type: "authorization_code", code, redirect_uri: saved.redirect, code_verifier: saved.verifier }, "neu", scopesFor(["basis"]), prev?.tiers);
    const me = await graph<{ id: string; displayName?: string; givenName?: string; mail?: string; userPrincipalName?: string }>("/me?$select=id,displayName,givenName,mail,userPrincipalName");
    const acc: WebAccount = { id: me.id, name: me.displayName, givenName: me.givenName, mail: me.mail || me.userPrincipalName };
    localStorage.setItem(ACC, JSON.stringify(acc));
    localStorage.removeItem(REAUTH);
    return { account: acc, silent: !!saved.silent, tiers: t.tiers ?? ["basis"] };
  } catch (e) {
    if (saved.silent) { try { localStorage.setItem(REAUTH, new Date().toISOString()); } catch { /* egal */ } }
    throw e;
  }
}

/** Beim Start: Läuft die Anmeldung bald ab, still erneuern (kurzes Neuladen, keine Eingabe nötig).
 *  Gibt true zurück, wenn zur Microsoft-Anmeldung umgeleitet wird. Nie in einer Schleife, nie ohne Netz. */
export async function renewWebLoginIfDue(): Promise<boolean> {
  try {
    const acc = webAccount();
    if (!acc || localStorage.getItem(REAUTH) || !navigator.onLine) return false;
    const cur = readJson<Tokens>(TOK);
    if (!renewalDue(cur, Date.now())) return false;
    if (Date.now() - Number(localStorage.getItem(SILENT_AT) ?? 0) < 10 * 60_000) return false;
    if (!(await webLoginAvailable())) return false;
    localStorage.setItem(SILENT_AT, String(Date.now()));
    // Bereits erteilte Stufen beibehalten, damit eine stille Erneuerung nichts verliert.
    await startWebLogin({ silent: true, hint: acc.mail, tiers: cur?.tiers ?? ["basis"] });
    return true;
  } catch { return false; }
}

/** „Anmeldung erneuern“ per Klick: bekanntes Konto vorgeben – ist die Microsoft-Sitzung noch aktiv, ohne Eingabe. */
export async function renewWebLogin(): Promise<void> {
  const acc = webAccount();
  await startWebLogin({ hint: acc?.mail, tiers: webGrantedTiers() });
}

/** Eine Stufe zusätzlich erteilen lassen (nur wenn noch nicht vorhanden). */
export async function requestTier(tier: ScopeTier): Promise<void> {
  const have = webGrantedTiers();
  const want = [...have, tier];
  await startWebLogin({ hint: webAccount()?.mail, tiers: want });
}

/** Abmelden: Token und Kontoangaben von diesem Gerät entfernen (Daten im Speicher bleiben). */
export function webSignOut() { [TOK, ACC, REAUTH, SILENT_AT].forEach((k) => localStorage.removeItem(k)); }

async function accessToken(): Promise<string> {
  const t = readJson<Tokens>(TOK);
  if (!t) throw new LoginRequired();
  if (t.exp > Date.now()) return t.access;
  // Refresh-Token abgelaufen (24 h bei Web-Apps): gar nicht erst versuchen
  if (!t.refresh || (t.rtExp && t.rtExp <= Date.now())) throw new LoginRequired();
  return (await tokenRequest(t.authority, { grant_type: "refresh_token", refresh_token: t.refresh }, t.rtExp ?? 0, scopesFor(t.tiers ?? ["basis"]), t.tiers)).access;
}

/** Microsoft Graph mit dem Token der Person. Wirft LoginRequired, wenn eine neue Anmeldung nötig ist. */
export async function graph<T>(path: string, init?: RequestInit & { raw?: boolean }): Promise<T> {
  const r = await fetch(`${GRAPH}${path}`, { ...init, headers: { Authorization: `Bearer ${await accessToken()}`, ...(init?.headers ?? {}) } });
  if (r.status === 401) { localStorage.removeItem(TOK); throw new LoginRequired(); }
  if (!r.ok) { const e = new Error(`graph ${r.status}`) as Error & { status: number }; e.status = r.status; throw e; }
  if (init?.raw || r.status === 204) return (init?.raw ? await r.text() : undefined) as T;
  return await r.json() as T;
}

/** Graph-Antwort mit eTag – für Konfliktschutz beim Schreiben. */
export interface Tagged<T> { value: T; etag?: string }
export async function graphTagged<T>(path: string): Promise<Tagged<T>> {
  const token = await accessToken();
  const r = await fetch(`${GRAPH}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 401) { localStorage.removeItem(TOK); throw new LoginRequired(); }
  if (!r.ok) { const e = new Error(`graph ${r.status}`) as Error & { status: number }; e.status = r.status; throw e; }
  return { value: (await r.json()) as T, etag: r.headers.get("etag") ?? undefined };
}

/** Prüft, ob ein Graph-Pfad den Bereich betrifft, für den eine Stufe nötig ist. Rein, damit testbar. */
export function tierForPath(path: string): ScopeTier | null {
  if (/^\/me\/calendar|^\/me\/events/.test(path)) return "kalender";
  if (/^\/me\/drive\/(?!special\/approot)/.test(path)) return "ordner";
  return null;
}

/** Das aktuelle Zugriffstoken (erneuert es bei Bedarf). Für Aufrufer, die fetch selbst bauen. */
export async function currentAccessToken(): Promise<string> {
  return accessToken();
}
