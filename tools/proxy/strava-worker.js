/**
 * Kineo – Strava-Token-Proxy (ein kleiner Hoster, hält das App-Geheimnis geheim).
 *
 * Warum: Strava verlangt beim Token-Tausch das `client_secret`. Ein Geheimnis im Browser
 * wäre öffentlich. Dieser Proxy (eine Datei, ~40 Zeilen) tauscht Code und Refresh-Token um
 * und gibt nur Token + Ablauf zurück.
 *
 * Einrichten (Cloudflare Worker):
 *   1. Worker anlegen, diesen Code einfügen
 *   2. Geheimnis setzen:  wrangler secret put STRAVA_CLIENT_SECRET
 *                 Variable:  STRAVA_CLIENT_ID = 12345
 *   3. Adresse in kineo-web.json eintragen:
 *        "providers": { "clientId": "12345", "proxy": "https://kineo-strava.<dein>.workers.dev" }
 *
 * Alternativ Vercel/Netlify-Funktion: derselbe Code mit (req, res).
 */

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return new Response("nur POST", { status: 405, headers: cors });

    const path = new URL(request.url).pathname;
    const body = await request.json().catch(() => ({}));

    // Erlaubte Ziele – kein offener Proxy.
    const params = new URLSearchParams();
    params.set("client_id", env.STRAVA_CLIENT_ID ?? "");
    params.set("client_secret", env.STRAVA_CLIENT_SECRET ?? "");
    if (path.endsWith("/strava/token")) {
      params.set("code", String(body.code ?? ""));
      params.set("grant_type", "authorization_code");
      if (body.redirect_uri) params.set("redirect_uri", String(body.redirect_uri));
    } else if (path.endsWith("/strava/refresh")) {
      params.set("refresh_token", String(body.refresh_token ?? ""));
      params.set("grant_type", "refresh_token");
    } else if (path.endsWith("/garmin/token") || path.endsWith("/garmin/refresh")) {
      // Garmin Connect: nur, wenn der Betreiber die Freigabe hat (GARMIN_TOKEN_URL gesetzt).
      if (!env.GARMIN_TOKEN_URL || !env.GARMIN_CLIENT_SECRET) {
        return new Response(JSON.stringify({ error: "garmin-not-approved" }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });
      }
      params.delete("client_id");
      params.delete("client_secret");
      params.set("client_id", env.GARMIN_CLIENT_ID ?? env.STRAVA_CLIENT_ID ?? "");
      params.set("client_secret", env.GARMIN_CLIENT_SECRET ?? "");
      params.set("grant_type", path.endsWith("/garmin/token") ? "authorization_code" : "refresh_token");
      if (body.code) params.set("code", String(body.code));
      if (body.refresh_token) params.set("refresh_token", String(body.refresh_token));
      if (body.redirect_uri) params.set("redirect_uri", String(body.redirect_uri));
      const r = await fetch(env.GARMIN_TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: params.toString() });
      const text = await r.text();
      return new Response(text, { status: r.status, headers: { ...cors, "Content-Type": "application/json" } });
    } else {
      return new Response("unbekannter Pfad", { status: 404, headers: cors });
    }

    const r = await fetch("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const text = await r.text();
    return new Response(text, {
      status: r.status,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  },
};
