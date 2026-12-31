// Anbindungen an Strava und Garmin Connect – ehrlich gebaut, ohne Betreiber-Server.
//
// Was ohne Server geht (heute):
//   • Strava: OAuth 2.0, aber der Token-Tausch braucht das App-Geheimnis (client_secret).
//     Strava erlaubt den Tausch nur mit Geheimnis – ein Geheimnis im Browser wäre öffentlich.
//     Deshalb läuft der Tausch über einen kleinen Proxy, den der Betreiber einmal aufsetzt
//     (tools/proxy/README.md, 40 Zeilen Cloudflare Worker / Vercel-Funktion).
//   • Garmin Connect: Garmin öffnet die Programmschnittstelle nur nach Freigabe; für die
//     eigenen Daten gibt es den „Personal API"-Weg. Ein Import per Datei (JSON/TCX) geht
//     immer – ohne Konto, ohne Server.
//
// Was der Nutzer sieht: „Verbinden" → Anmeldung bei Strava/Garmin → Daten kommen an.
// Nichts wird verpflichtend: alle drei Wege sind freiwillig.

export type Provider = "strava" | "garmin";

export interface ProviderConfig {
  /** Strava-Anwendungs-ID (öffentlich). */
  clientId?: string;
  /** Adresse des kleinen Token-Proxys des Betreibers (https://…). Leer = direkt nicht möglich. */
  proxy?: string;
  /** Garmin: nur gesetzt, wenn der Betreiber eine Freigabe hat. */
  garmin?: { enabled?: boolean; apiBase?: string };
}

export interface ProviderState {
  connected: boolean;
  /** Anzeigename / Kennung des Kontos, falls bekannt. */
  account?: string;
  /** Ablauf des Zugriffs (nur zur Anzeige). */
  expiresAt?: string;
  /** Letzter Fehler in Klartext-Schlüssel (übersetzbar). */
  error?: "no-config" | "no-proxy" | "denied" | "state" | "network" | "expired";
}

const KEY = "kineo:providers";
const CB = "kineo:provider-cb";
const STATE_PREFIX = "kineo-prov-";

interface Stored {
  strava?: { access: string; refresh: string; exp: number; account?: string };
  garmin?: { token: string; exp?: number; account?: string };
}

function read(): Stored {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Stored; } catch { return {}; }
}
function write(s: Stored) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* voll */ } }

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export function subscribeProviders(fn: () => void): () => void { listeners.add(fn); return () => listeners.delete(fn); }

export function providerState(p: Provider): ProviderState {
  const s = read()[p];
  if (!s) return { connected: false };
  if (s.exp && s.exp < Date.now()) return { connected: false, expiresAt: new Date(s.exp).toISOString(), error: "expired" };
  return { connected: true, account: s.account, expiresAt: s.exp ? new Date(s.exp).toISOString() : undefined };
}

export function disconnect(p: Provider): void {
  const s = read();
  delete s[p];
  write(s);
  emit();
}

const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));

/** Strava-Anmeldung starten (eigenes Fenster, wie bei Spotify). */
export async function stravaConnect(cfg: ProviderConfig): Promise<void> {
  if (!cfg.clientId || !cfg.proxy) throw new Error(!cfg.clientId ? "no-config" : "no-proxy");
  const state = STATE_PREFIX + rand(12);
  const redirect = `${location.origin}${location.pathname}`;
  localStorage.setItem(`${KEY}:pkce`, JSON.stringify({ state, redirect, verifier: rand(48) }));
  const q = new URLSearchParams({
    client_id: cfg.clientId, response_type: "code", redirect_uri: redirect,
    scope: "activity:read_all,profile:read_all", state, approval_prompt: "auto",
  });
  const url = `https://www.strava.com/oauth/authorize?${q}`;
  const w = window.open(url, "kineo-strava", "width=520,height=760");
  if (!w) { window.location.href = url; return; }
  await new Promise<void>((ok, bad) => {
    const t0 = Date.now();
    const done = (code: string | null, st: string | null) => { cleanup(); void stravaFinish(cfg, code, st).then(ok, bad); };
    const onStore = (e: StorageEvent) => { if (e.key === CB && e.newValue) { const v = JSON.parse(e.newValue); localStorage.removeItem(CB); done(v.code, v.state); } };
    const iv = window.setInterval(() => {
      const v = localStorage.getItem(CB); if (v) { localStorage.removeItem(CB); const p = JSON.parse(v); done(p.code, p.state); return; }
      if (Date.now() - t0 > 5 * 60_000) { cleanup(); bad(new Error("timeout")); }
    }, 800);
    const cleanup = () => { window.removeEventListener("storage", onStore); window.clearInterval(iv); };
    window.addEventListener("storage", onStore);
  });
}

/** Rückkehr von Strava: Code sichern und Fenster schließen (wie handleSpotifyCallback). */
export function handleProviderCallback(): boolean {
  const u = new URL(window.location.href);
  const st = u.searchParams.get("state");
  if (!st?.startsWith(STATE_PREFIX)) return false;
  const payload = { code: u.searchParams.get("code"), state: st, error: u.searchParams.get("error") };
  localStorage.setItem(CB, JSON.stringify(payload));
  ["code", "state", "error", "scope"].forEach((k) => u.searchParams.delete(k));
  window.history.replaceState(null, "", u.pathname + u.search + u.hash);
  if (window.opener) { window.setTimeout(() => window.close(), 300); return true; }
  return false;
}

async function stravaFinish(cfg: ProviderConfig, code: string | null, state: string | null): Promise<void> {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(`${KEY}:pkce`) ?? "null"); } catch { return null; } })() as { state: string; redirect: string } | null;
  localStorage.removeItem(`${KEY}:pkce`);
  if (!code || !saved || saved.state !== state) throw new Error("state");
  // Tausch über den Proxy des Betreibers (hält das Geheimnis geheim).
  const r = await fetch(`${cfg.proxy!.replace(/\/$/, "")}/strava/token`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, redirect_uri: saved.redirect }),
  });
  if (!r.ok) throw new Error("token");
  const j = await r.json() as { access_token: string; refresh_token: string; expires_at: number; athlete?: { firstname?: string; lastname?: string } };
  const s = read();
  s.strava = { access: j.access_token, refresh: j.refresh_token, exp: j.expires_at * 1000, account: [j.athlete?.firstname, j.athlete?.lastname].filter(Boolean).join(" ") || undefined };
  write(s);
  emit();
}

/** Frisches Zugriffstoken für Strava (über den Proxy, da der Tausch das Geheimnis braucht). */
export async function stravaAccessToken(cfg: ProviderConfig): Promise<string | null> {
  const s = read().strava;
  if (!s) return null;
  if (s.exp > Date.now() + 60_000) return s.access;
  if (!cfg.proxy) return null;
  try {
    const r = await fetch(`${cfg.proxy.replace(/\/$/, "")}/strava/refresh`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh }),
    });
    if (!r.ok) return null;
    const j = await r.json() as { access_token: string; refresh_token?: string; expires_at: number };
    const cur = read();
    cur.strava = { ...s, access: j.access_token, refresh: j.refresh_token ?? s.refresh, exp: j.expires_at * 1000 };
    write(cur);
    return j.access_token;
  } catch { return null; }
}

export interface StravaActivity {
  id: number; name: string; type: string; start_date: string;
  distance: number; moving_time: number; elapsed_time: number;
  total_elevation_gain?: number; average_heartrate?: number; max_heartrate?: number;
  average_watts?: number; kilojoules?: number; calories?: number; perceived_exertion?: number;
}

/** Die letzten Aktivitäten laden (bis zu `max` Stück, seitenweise) und für die Balance merken. */
export async function stravaActivities(cfg: ProviderConfig, perPage = 60, max = 200): Promise<StravaActivity[]> {
  const tok = await stravaAccessToken(cfg);
  if (!tok) return [];
  const all: StravaActivity[] = [];
  let page = 1;
  try {
    while (all.length < max) {
      const r = await fetch(`https://www.strava.com/api/v3/athlete/activities?per_page=${perPage}&page=${page}`, {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (!r.ok) break;
      const list = await r.json() as StravaActivity[];
      if (!Array.isArray(list) || !list.length) break;
      all.push(...list);
      if (list.length < perPage) break;
      page += 1;
      if (page > 6) break; // höchstens 6 Seiten: schont das Strava-Ratenlimit
    }
    try { localStorage.setItem(`${KEY}:activities`, JSON.stringify(all.slice(0, max))); } catch { /* voll */ }
    emit();
    return all.slice(0, max);
  } catch { return all; }
}

/** Strava-Streams einer Aktivität (Herzfrequenz, Zeit, Distanz) – für Kurven. */
export interface StravaStreams {
  time?: number[];
  heartrate?: number[];
  distance?: number[];
  altitude?: number[];
  cadence?: number[];
  watts?: number[];
}

export async function stravaStreams(cfg: ProviderConfig, id: number): Promise<StravaStreams | null> {
  const tok = await stravaAccessToken(cfg);
  if (!tok) return null;
  try {
    const r = await fetch(`https://www.strava.com/api/v3/activities/${id}/streams?keys=time,heartrate,distance,altitude,cadence,watts&key_by_type=true`, {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (!r.ok) return null;
    const j = await r.json() as Record<string, { data?: number[] }>;
    const out: StravaStreams = {};
    for (const k of ["time", "heartrate", "distance", "altitude", "cadence", "watts"] as const) {
      if (Array.isArray(j[k]?.data)) out[k] = j[k]!.data as number[];
    }
    return out;
  } catch { return null; }
}

/** Kennzahlen einer Aktivität für die Anzeige (Pace, Höhenmeter, Puls). */
export function activitySummary(a: StravaActivity): { minutes: number; km: number; pace: string; hr?: number; gain?: number; kcal?: number } {
  const minutes = Math.round((a.moving_time ?? 0) / 60);
  const km = Math.round((a.distance ?? 0) / 100) / 10;
  const paceMin = km > 0 ? (a.moving_time ?? 0) / 60 / km : 0;
  const pace = paceMin > 0 ? `${Math.floor(paceMin)}:${String(Math.round((paceMin % 1) * 60)).padStart(2, "0")} /km` : "–";
  return { minutes, km, pace, hr: a.average_heartrate, gain: a.total_elevation_gain ? Math.round(a.total_elevation_gain) : undefined, kcal: a.calories };
}

/** Gemerkte externe Aktivitäten (Strava) für die Balance. */
export function cachedStravaActivities(): StravaActivity[] {
  try {
    const raw = JSON.parse(localStorage.getItem(`${KEY}:activities`) ?? "[]") as unknown;
    return Array.isArray(raw) ? (raw as StravaActivity[]) : [];
  } catch { return []; }
}

/** Garmin Connect: Anmeldung nur mit Freigabe des Betreibers; der Import per Datei geht immer. */
export async function garminConnect(cfg: ProviderConfig): Promise<void> {
  if (!cfg.garmin?.enabled || !cfg.garmin.apiBase) throw new Error("no-config");
  const state = STATE_PREFIX + rand(12);
  const redirect = `${location.origin}${location.pathname}`;
  localStorage.setItem(`${KEY}:pkce`, JSON.stringify({ state, redirect }));
  const q = new URLSearchParams({ response_type: "code", client_id: cfg.clientId ?? "kineo", redirect_uri: redirect, state });
  window.location.href = `${cfg.garmin.apiBase.replace(/\/$/, "")}/oauth2/authorize?${q}`;
}

/**
 * Garmin-Aktivitäten live holen – nur möglich, wenn der Betreiber die Freigabe hat
 * (`providers.garmin.enabled`). Der Token-Tausch läuft wie bei Strava über den Proxy
 * (`/garmin/token`, `/garmin/refresh`), damit kein Geheimnis im Browser liegt.
 * Ist die Freigabe nicht da, liefert die Funktion eine leere Liste – kein Fehler.
 */
export async function garminActivities(cfg: ProviderConfig, max = 200): Promise<ImportedActivity[]> {
  const g = read().garmin;
  if (!cfg.garmin?.enabled || !cfg.garmin.apiBase || !cfg.proxy || !g || g.token === "file") return [];
  const base = cfg.garmin.apiBase.replace(/\/$/, "");
  const proxy = cfg.proxy.replace(/\/$/, "");
  try {
    let token = g.token;
    if (g.exp && g.exp < Date.now() + 60_000) {
      const r = await fetch(`${proxy}/garmin/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: token }) });
      if (!r.ok) return [];
      const j = await r.json() as { access_token?: string; refresh_token?: string; expires_in?: number };
      if (!j.access_token) return [];
      token = j.access_token;
      const cur = read();
      cur.garmin = { ...g, token: j.refresh_token ?? token, exp: j.expires_in ? Date.now() + j.expires_in * 1000 : undefined };
      write(cur);
    }
    const r = await fetch(`${base}/activities?limit=${max}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return [];
    const data = await r.json() as unknown;
    const list = Array.isArray(data) ? data : (data as { activities?: unknown[] }).activities ?? [];
    const out: ImportedActivity[] = [];
    for (const raw of list) {
      const a = raw as Record<string, unknown>;
      const at = parseFlexibleDate(String(a.startTimeLocal ?? a.startTimeGMT ?? a.startTime ?? a.at ?? ""));
      const sec = Number(a.duration ?? a.moving_time ?? a.seconds ?? 0);
      const minutes = Number(a.minutes ?? (sec > 0 ? Math.round(sec / 60) : 0));
      if (Number.isNaN(at) || !Number.isFinite(minutes) || minutes <= 0) continue;
      out.push({ at: new Date(at).toISOString(), minutes: Math.round(minutes), intensity: stravaIntensity({ average_heartrate: Number(a.averageHR ?? a.average_heartrate ?? 0), type: String(a.activityType ?? a.type ?? "") }), name: `Garmin · ${String(a.activityName ?? a.name ?? a.activityType ?? "Aktivität")}`, source: "garmin" });
    }
    try { localStorage.setItem(`${KEY}:garminActivities`, JSON.stringify([...out, ...cachedGarminActivities()].slice(0, 400))); } catch { /* voll */ }
    emit();
    return out;
  } catch { return []; }
}

/* ───────── Garmin: Datei-Import (JSON, CSV, TCX) ───────── */

export interface ImportedActivity {
  at: string;
  minutes: number;
  intensity: number;
  name: string;
  source: "garmin";
}

/** Liest eine Zahl aus einem XML-Tag (TCX). */
function xmlTag(xml: string, tag: string): string | null {
  const m = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, "i").exec(xml);
  return m ? m[1].trim() : null;
}

/** Liest eine Zahl aus einem verschachtelten TCX-Tag (z. B. AverageHeartRateBpm/Value). */
function xmlNumber(xml: string, tag: string): number {
  const m = new RegExp(`<${tag}[^>]*>\\s*(?:<Value>)?\\s*([0-9.]+)`, "i").exec(xml);
  return m ? Number(m[1]) : 0;
}

/** Datum aus Garmin-CSV: ISO, „27.12.2026 07:00" (deutsch) oder „12/27/2026 07:00". */
export function parseFlexibleDate(s: string): number {
  const t = s.trim();
  if (!t) return NaN;
  const iso = Date.parse(t);
  if (!Number.isNaN(iso)) return iso;
  const de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
  if (de) return new Date(Number(de[3]), Number(de[2]) - 1, Number(de[1]), Number(de[4] ?? 0), Number(de[5] ?? 0), Number(de[6] ?? 0)).getTime();
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
  if (us) return new Date(Number(us[3]), Number(us[1]) - 1, Number(us[2]), Number(us[4] ?? 0), Number(us[5] ?? 0), Number(us[6] ?? 0)).getTime();
  return NaN;
}

/** TCX-Datei (Garmin-Export „Training Center Database"): Aktivitäten mit Start, Dauer, Sportart. */
export function parseTcx(text: string): ImportedActivity[] {
  const out: ImportedActivity[] = [];
  // Die Sportart steht im öffnenden <Activity …>-Tag – den Tag mitnehmen, nicht nur den Inhalt.
  const parts = text.split(/(?=<Activity\b)/i).slice(1);
  for (const chunk of parts) {
    const sport = /<Activity\b[^>]*Sport="([^"]*)"/i.exec(chunk)?.[1] ?? "Aktivität";
    const id = xmlTag(chunk, "Id");
    // Dauer: Summe der Laps
    const laps = chunk.split(/<Lap\b/i).slice(1);
    let minutes = 0;
    if (laps.length) {
      minutes = laps.reduce((a, l) => a + (xmlNumber(l, "TotalTimeSeconds") || 0), 0) / 60;
    }
    if (!minutes) {
      const times = [...chunk.matchAll(/<Time>([^<]+)<\/Time>/gi)].map((m) => Date.parse(m[1]));
      const valid = times.filter((n) => !Number.isNaN(n));
      if (valid.length > 1) minutes = (Math.max(...valid) - Math.min(...valid)) / 60000;
    }
    if (!id || !minutes) continue;
    const hr = xmlNumber(chunk, "AverageHeartRateBpm");
    out.push({ at: new Date(id).toISOString(), minutes: Math.round(minutes), intensity: stravaIntensity({ average_heartrate: hr, type: String(sport) }), name: `Garmin · ${sport}`, source: "garmin" });
  }
  return out;
}

/** CSV aus Garmin Connect (Spalten variieren je Sprache – tolerant über Kopfzeile). */
export function parseGarminCsv(text: string): ImportedActivity[] {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const sep = lines[0].includes(";") ? ";" : ",";
  const head = lines[0].split(sep).map((h) => h.trim().toLowerCase());
  const idx = (names: string[]) => head.findIndex((h) => names.some((n) => h.includes(n)));
  const iDate = idx(["date", "datum", "start"]);
  const iDur = idx(["time", "dauer", "duration", "zeit"]);
  const iName = idx(["activity", "aktivität", "titel", "title", "name"]);
  if (iDate < 0 || iDur < 0) return [];
  const out: ImportedActivity[] = [];
  for (const l of lines.slice(1)) {
    const c = l.split(sep).map((x) => x.replace(/^"|"$/g, "").trim());
    // Kopfzeile kann Datum und Uhrzeit in eigenen Spalten führen: dann zusammensetzen.
    let atRaw = c[iDate] ?? "";
    if (!parseFlexibleDate(atRaw) && iDate + 1 < c.length) atRaw = `${atRaw} ${c[iDate + 1]}`;
    const at = parseFlexibleDate(atRaw);
    if (Number.isNaN(at)) continue;
    const dur = c[iDur] ?? "";
    let minutes = NaN;
    if (/^\d+:\d{2}:\d{2}$/.test(dur)) {
      const [h, m, s] = dur.split(":").map(Number);
      minutes = h * 60 + m + s / 60;
    } else if (/^\d+:\d{2}$/.test(dur)) {
      const [m, s] = dur.split(":").map(Number);
      minutes = m + s / 60;
    } else minutes = Number(dur);
    if (!Number.isFinite(minutes) || minutes <= 0) continue;
    const name = (iName >= 0 ? c[iName] : "") || "Garmin";
    out.push({ at: new Date(at).toISOString(), minutes: Math.round(minutes), intensity: 1, name: `Garmin · ${name}`, source: "garmin" });
  }
  return out;
}

/** JSON (Garmin-Export, Strava-Liste oder eigene Liste). */
export function parseGarminJson(text: string): ImportedActivity[] {
  const data = JSON.parse(text) as unknown;
  const list = Array.isArray(data) ? data : (data as { activities?: unknown[] }).activities ?? [];
  const out: ImportedActivity[] = [];
  for (const raw of list) {
    const a = raw as Record<string, unknown>;
    const at = String(a.start_date ?? a.startTime ?? a.date ?? a.at ?? "");
    const t = parseFlexibleDate(at);
    if (Number.isNaN(t)) continue;
    const sec = Number(a.moving_time ?? a.duration ?? a.seconds ?? 0);
    const minutes = Number(a.minutes ?? (sec > 0 ? Math.round(sec / 60) : 0));
    if (!Number.isFinite(minutes) || minutes <= 0) continue;
    out.push({ at: new Date(t).toISOString(), minutes: Math.round(minutes), intensity: stravaIntensity({ average_heartrate: Number(a.average_heartrate ?? 0), type: String(a.type ?? "") }), name: `Garmin · ${String(a.name ?? a.activityName ?? a.type ?? "Aktivität")}`, source: "garmin" });
  }
  return out;
}

/** Garmin-Datei importieren: prüft am Inhalt, welches Format es ist (TCX, CSV, JSON). */
export async function garminImportFile(text: string): Promise<{ imported: number }> {
  const t = text.trim();
  let list: ImportedActivity[] = [];
  if (t.startsWith("<")) list = parseTcx(t);
  else if (t.startsWith("[") || t.startsWith("{")) list = parseGarminJson(t);
  else list = parseGarminCsv(t);
  if (!list.length) throw new Error("format");
  const s = read();
  s.garmin = { token: "file", account: "Garmin-Datei" };
  write(s);
  try { localStorage.setItem(`${KEY}:garminActivities`, JSON.stringify([...list, ...cachedGarminActivities()].slice(0, 400))); } catch { /* voll */ }
  emit();
  return { imported: list.length };
}

/** Gemerkte Garmin-Aktivitäten für die Balance. */
export function cachedGarminActivities(): ImportedActivity[] {
  try {
    const raw = JSON.parse(localStorage.getItem(`${KEY}:garminActivities`) ?? "[]") as unknown;
    return Array.isArray(raw) ? (raw as ImportedActivity[]) : [];
  } catch { return []; }
}

/* ───────── Verarbeitung: Aktivitäten → Balance ───────── */

/** Intensitätsfaktor aus Sportart und Herzfrequenz (1 = normal). */
export function stravaIntensity(a: { type?: string; average_heartrate?: number; perceived_exertion?: number }): number {
  if (a.perceived_exertion && a.perceived_exertion > 0) return Math.max(0.85, Math.min(1.25, 0.75 + a.perceived_exertion * 0.05));
  const hr = a.average_heartrate ?? 0;
  if (hr >= 160) return 1.25;
  if (hr >= 145) return 1.15;
  if (hr >= 125) return 1.0;
  if (hr > 0) return 0.9;
  const t = (a.type ?? "").toLowerCase();
  if (t.includes("run") || t.includes("ride") || t.includes("swim")) return 1.05;
  if (t.includes("walk") || t.includes("hike") || t.includes("yoga")) return 0.85;
  return 1;
}

/** Strava-Aktivitäten in Balance-Einträge umwandeln (Minuten = Bewegungszeit). */
export function stravaToBalance(list: StravaActivity[]): { at: string; minutes: number; intensity: number; name: string; source: string }[] {
  return list.map((a) => ({
    at: a.start_date,
    minutes: Math.round((a.moving_time ?? 0) / 60),
    intensity: stravaIntensity(a),
    name: `${a.type || "Aktivität"} · ${a.name || ""}`.trim(),
    source: "strava",
  }));
}

/** Alle gemerkten externen Aktivitäten (Strava + Garmin) für die Balance. */
export function allExternalActivities(): { at: string; minutes: number; intensity: number; name: string; source: string }[] {
  return [...stravaToBalance(cachedStravaActivities()), ...cachedGarminActivities()];
}

// Beim Laden sofort prüfen: Läuft die App als Rückkehr-Fenster der Strava-Anmeldung?
if (typeof window !== "undefined") {
  try { handleProviderCallback(); } catch { /* egal */ }
}
