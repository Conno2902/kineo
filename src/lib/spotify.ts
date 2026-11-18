// Spotify-Anbindung (optional, nur im Browser, ohne Server): Musik bei Ansagen leiser stellen und Grundsteuerung.
// Weg: Spotify Web API mit PKCE (kein Geheimnis im Code). Jede Person meldet sich mit IHREM Spotify-Konto an.
// Voraussetzungen (Spotify-Regeln): Spotify Premium; eine eigene „App“ im Spotify-Entwickler-Dashboard (Client-ID),
// deren Redirect-URI genau der Kineo-Adresse entspricht; im Entwicklungsmodus nur für dort freigeschaltete Nutzer.
// Grenzen: Manche Geräte erlauben keine Lautstärke per Fernsteuerung (v. a. iPhone/Android-App) → dann kurz pausieren
// oder nichts tun (Einstellung). Auf dem iPhone senkt iOS die Musik ohnehin selbst ab (siehe splash-sound systemDuck).
import { webConfig, webRoot } from "@/lib/platform";

const CID_KEY = "kineo:spotifyClientId";
const TOK = "kineo:spotifyToken";
const PREF = "kineo:spotifyDuck";
const CB = "kineo:spotifyCallback";
const PKCE = "kineo:spotifyPkce";
const SCOPES = "user-read-playback-state user-modify-playback-state user-read-currently-playing";
export const SP_STATE_PREFIX = "sp.";

export type DuckMode = "leiser" | "pause" | "aus";
export interface SpotifyPrefs { mode: DuckMode; level: number }
export function spotifyPrefs(): SpotifyPrefs {
  try { return { mode: "leiser", level: 30, ...JSON.parse(localStorage.getItem(PREF) ?? "{}") }; } catch { return { mode: "leiser", level: 30 }; }
}
export function setSpotifyPrefs(p: Partial<SpotifyPrefs>) {
  const n = { ...spotifyPrefs(), ...p }; localStorage.setItem(PREF, JSON.stringify(n)); emit(); return n;
}
const emit = () => window.dispatchEvent(new Event("kineo-spotify"));

export const redirectUri = () => webRoot();
export async function spotifyClientId(): Promise<string> {
  const own = localStorage.getItem(CID_KEY)?.trim();
  if (own) return own;
  const c = (await webConfig()) as { spotifyClientId?: string };
  return c.spotifyClientId?.trim() ?? "";
}
export function setSpotifyClientId(id: string) { if (id.trim()) localStorage.setItem(CID_KEY, id.trim()); else localStorage.removeItem(CID_KEY); emit(); }

interface Tok { access: string; refresh?: string; exp: number }
const readTok = (): Tok | null => { try { return JSON.parse(localStorage.getItem(TOK) ?? "null"); } catch { return null; } };
export const spotifyConnected = () => !!readTok();
export function spotifyDisconnect() { localStorage.removeItem(TOK); emit(); }

const b64url = (a: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(a instanceof Uint8Array ? a : new Uint8Array(a)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function rand(n = 48) { const a = new Uint8Array(n); crypto.getRandomValues(a); return b64url(a); }

/** Anmeldung im eigenen Fenster (funktioniert auch, wenn Kineo eingebettet läuft). */
export async function spotifyConnect(): Promise<void> {
  const cid = await spotifyClientId();
  if (!cid) throw new Error("no-client");
  const verifier = rand();
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const state = SP_STATE_PREFIX + rand(12);
  localStorage.setItem(PKCE, JSON.stringify({ verifier, state, cid, redirect: redirectUri() }));
  const q = new URLSearchParams({ client_id: cid, response_type: "code", redirect_uri: redirectUri(), code_challenge_method: "S256", code_challenge: challenge, scope: SCOPES, state });
  const url = `https://accounts.spotify.com/authorize?${q}`;
  const w = window.open(url, "kineo-spotify", "width=480,height=720");
  if (!w) { window.location.href = url; return; }
  await new Promise<void>((ok, bad) => {
    const t0 = Date.now();
    const done = (code: string | null, st: string | null) => { cleanup(); void finish(code, st).then(ok, bad); };
    const onStore = (e: StorageEvent) => { if (e.key === CB && e.newValue) { const v = JSON.parse(e.newValue); localStorage.removeItem(CB); done(v.code, v.state); } };
    const iv = window.setInterval(() => {
      const v = localStorage.getItem(CB); if (v) { localStorage.removeItem(CB); const p = JSON.parse(v); done(p.code, p.state); return; }
      if (Date.now() - t0 > 5 * 60_000) { cleanup(); bad(new Error("timeout")); }
    }, 800);
    const cleanup = () => { window.removeEventListener("storage", onStore); window.clearInterval(iv); };
    window.addEventListener("storage", onStore);
  });
}
async function finish(code: string | null, state: string | null) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(PKCE) ?? "null"); } catch { return null; } })() as { verifier: string; state: string; cid: string; redirect: string } | null;
  localStorage.removeItem(PKCE);
  if (!code || !saved || saved.state !== state) throw new Error("state");
  await tokenReq(saved.cid, { grant_type: "authorization_code", code, redirect_uri: saved.redirect, code_verifier: saved.verifier });
  emit();
}
/** Läuft Kineo als Rückkehr-Fenster der Spotify-Anmeldung? Dann Code über den gemeinsamen Speicher weiterreichen und schließen. */
export function handleSpotifyCallback(): boolean {
  const u = new URL(window.location.href);
  const st = u.searchParams.get("state");
  if (!st?.startsWith(SP_STATE_PREFIX)) return false;
  const code = u.searchParams.get("code");
  const payload = { kineoSpotify: true, code, state: st };
  localStorage.setItem(CB, JSON.stringify(payload));
  ["code", "state", "error"].forEach((k) => u.searchParams.delete(k));
  window.history.replaceState(null, "", u.pathname + u.search + u.hash);
  if (window.opener) { window.setTimeout(() => window.close(), 300); return true; }
  // Ohne Öffner (Weiterleitung im selben Fenster): selbst abschließen
  void finish(code, st).catch(() => undefined);
  return false;
}
async function tokenReq(cid: string, body: Record<string, string>) {
  const r = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: cid, ...body }).toString() });
  if (!r.ok) throw new Error("token");
  const j = await r.json() as { access_token: string; refresh_token?: string; expires_in: number };
  const old = readTok();
  localStorage.setItem(TOK, JSON.stringify({ access: j.access_token, refresh: j.refresh_token ?? old?.refresh, exp: Date.now() + (j.expires_in - 60) * 1000 }));
}
async function access(): Promise<string | null> {
  const t = readTok(); if (!t) return null;
  if (Date.now() < t.exp) return t.access;
  if (!t.refresh) { spotifyDisconnect(); return null; }
  try { await tokenReq(await spotifyClientId(), { grant_type: "refresh_token", refresh_token: t.refresh }); return readTok()?.access ?? null; } catch { spotifyDisconnect(); return null; }
}
async function api<T = unknown>(path: string, method = "GET"): Promise<T | null> {
  const a = await access(); if (!a) return null;
  const r = await fetch(`https://api.spotify.com/v1${path}`, { method, headers: { Authorization: `Bearer ${a}` } });
  if (r.status === 204 || r.status === 202) return null;
  if (!r.ok) throw Object.assign(new Error(`spotify ${r.status}`), { status: r.status });
  const txt = await r.text(); return txt ? JSON.parse(txt) as T : null;
}

export interface NowPlaying { playing: boolean; track?: string; artist?: string; volume?: number | null; canVolume: boolean; device?: string; art?: string }
export async function nowPlaying(): Promise<NowPlaying | null> {
  const p = await api<{ is_playing: boolean; device?: { name: string; volume_percent: number | null; supports_volume?: boolean }; item?: { name: string; artists?: { name: string }[]; album?: { images?: { url: string }[] } } }>("/me/player");
  if (!p) return null;
  return { playing: p.is_playing, track: p.item?.name, artist: p.item?.artists?.map((a) => a.name).join(", "), volume: p.device?.volume_percent ?? null, canVolume: p.device?.supports_volume !== false && p.device?.volume_percent != null, device: p.device?.name, art: p.item?.album?.images?.at(-1)?.url };
}
export const spPlay = () => api("/me/player/play", "PUT");
export const spPause = () => api("/me/player/pause", "PUT");
export const spNext = () => api("/me/player/next", "POST");
export const spPrev = () => api("/me/player/previous", "POST");
export const spVolume = (v: number) => api(`/me/player/volume?volume_percent=${Math.round(Math.max(0, Math.min(100, v)))}`, "PUT");
export async function spNudgeVolume(delta: number) { const n = await nowPlaying(); if (n?.volume != null) await spVolume(n.volume + delta); }

/* ── Ducking ── */
let ducked: { mode: DuckMode; prev?: number; set?: number } | null = null;
let chain: Promise<void> = Promise.resolve();
/** Reihenfolge garantiert: ein „wieder lauter“ geht nie verloren, auch wenn das „leiser“ noch läuft. */
export function spotifyDuck(on: boolean): Promise<void> { chain = chain.then(() => doDuck(on)).catch(() => undefined); return chain; }
async function doDuck(on: boolean) {
  const pref = spotifyPrefs();
  if (!spotifyConnected() || (pref.mode === "aus" && !ducked)) return;
  try {
    if (on && !ducked) {
      const n = await nowPlaying();
      if (!n?.playing) return;
      if (pref.mode === "leiser" && n.canVolume && n.volume != null) {
        const set = Math.min(n.volume, Math.round(n.volume * pref.level / 100));
        ducked = { mode: "leiser", prev: n.volume, set }; await spVolume(set);
      } else if (pref.mode === "pause" || !n.canVolume) {
        if (pref.mode === "pause") { ducked = { mode: "pause" }; await spPause(); }
      }
    } else if (!on && ducked) {
      const d = ducked; ducked = null;
      if (d.mode === "leiser" && d.prev != null) {
        const n = await nowPlaying();
        // Nur zurückdrehen, wenn niemand inzwischen selbst die Lautstärke geändert hat
        if (n?.volume == null || n.volume === d.set) await spVolume(d.prev);
      } else if (d.mode === "pause") await spPlay();
    }
  } catch { if (on) ducked = null; }
}

// Beim Laden sofort prüfen (vor allen anderen Anmelde-Rückkehrern)
if (typeof window !== "undefined") { try { handleSpotifyCallback(); } catch { /* egal */ } }
