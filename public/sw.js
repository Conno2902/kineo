// Service Worker für Kineo – Benachrichtigungen und Offline-Betrieb.
//
// Zwei Aufgaben:
//   1. Benachrichtigungen (showNotification, Klick öffnet/fokussiert die App, In-App-Planung).
//   2. Offline-Betrieb: die App-Hülle (index.html, JS, CSS, Schriften, Icons) wird beim
//      Installieren vorab in den Cache gelegt; gehashte Dateien unter assets/ kommen beim
//      ersten Abruf dazu. So startet die App auch ohne Netz.
//
// Update-Sicherheit (wichtigster Punkt bei einem cachenden Worker):
//   • Navigation (jeder Seitenaufruf) geht IMMER zuerst ins Netz. Kommt eine neue Fassung,
//     wird sie sofort geladen und der Cache der Hülle ersetzt. Nur wenn das Netz fehlt,
//     greift die gespeicherte index.html.
//   • Cache-first gilt ausschließlich für /assets/*. Dateinamen unter assets/ enthalten
//     einen Inhalts-Hash (index-abc123.js) – eine geänderte Datei hat immer einen neuen
//     Namen, kann also nie veraltet aus dem Cache kommen.
//   • Die Cache-Version trägt die Build-Kennung (BUILD, von tools/postbuild-web.ts beim
//     Web-Build eingesetzt). Ein neuer Build = neuer Cache; alte Caches werden beim
//     Aktivieren gelöscht.
//   • kineo-web.json (Einstellungen, Impressum) wird NIE gecacht – sie muss sofort wirken.
//
// Was er NICHT kann (ehrlich):
//   • Erinnerungen bei vollständig geschlossenem Browser. Dafür bräuchte es einen
//     Push-Server mit Anmeldung – bewusst nicht Teil von Kineo (keine Nutzerdaten auf Servern).
//   • iOS: Safari erlaubt Benachrichtigungen nur für installierte PWAs, und ohne Push-Server
//     keine Hintergrund-Trigger. Dort bleibt der Kalender-Termin der zuverlässige Weg.

/* BUILD und SHELL setzt tools/postbuild-web.ts in dist/sw.js ein. Im Entwicklungsmodus
   (public/sw.js direkt) bleiben sie leer: dann wird nichts vorab geladen. */
const BUILD = self.__KINEO_BUILD__ || "";
const SHELL = Array.isArray(self.__KINEO_SHELL__) ? self.__KINEO_SHELL__ : [];
/** Alle Übungsbilder (g-*, ox-*) – werden nach der Installation im Hintergrund nachgeladen. */
const MEDIA = Array.isArray(self.__KINEO_MEDIA__) ? self.__KINEO_MEDIA__ : [];
const CACHE = BUILD ? `kineo-${BUILD}` : "";
const SCOPE = self.registration.scope;
const INDEX = new URL("index.html", SCOPE).href;

const PING_AT = new Map(); // id → { at: ms, title, body, url }

self.addEventListener("install", (e) => {
  if (!CACHE || !SHELL.length) return;
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new URL(u, SCOPE).href)))
      .catch(() => undefined),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    if (CACHE) {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith("kineo-") && n !== CACHE).map((n) => caches.delete(n)));
    }
    await self.clients.claim();
  })());
});

/* Update-Ablauf:
   Ein neuer Worker wartet nach dem Installieren (kein automatisches skipWaiting), damit eine
   laufende Sitzung ihre Dateien noch laden kann. Die Seite erkennt den wartenden Worker und
   bietet „Neu laden“ an; erst dann schickt sie `kineo:apply-update`. Der Worker übernimmt,
   der alte Cache wird gelöscht, die Seite lädt neu. */

/** Lädt die Übungsbilder in den Cache (nur was fehlt), in kleinen Blöcken. */
async function fillMedia() {
  try {
    const c = await caches.open(CACHE);
    const queue = MEDIA.map((u) => new URL(u, SCOPE).href);
    let i = 0;
    while (i < queue.length) {
      const block = queue.slice(i, i + 12);
      i += 12;
      const hits = await Promise.all(block.map((u) => c.match(u)));
      const missing = block.filter((_, k) => !hits[k]);
      if (!missing.length) continue;
      await Promise.all(missing.map(async (u) => {
        try {
          const r = await fetch(u);
          if (r.ok) await c.put(u, r);
        } catch { /* offline: beim nächsten Mal */ }
      }));
    }
  } catch { /* Speicher voll oder Cache gesperrt – App bleibt nutzbar */ }
}

/* ───────── Offline: Abrufe ───────── */

const isAsset = (url) => url.pathname.includes("/assets/");
const isIcon = (url) => /\/(?:favicon-32|icon-192|icon-512|icon-maskable-512|apple-touch-icon)\.png$/.test(url.pathname);
const isPrivate = (url) => /\/kineo-web\.json$/.test(url.pathname) || /\/sw\.js$/.test(url.pathname);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (isPrivate(url)) return; // nie aus dem Cache: Einstellungen und Worker selbst

  // Navigation: immer zuerst ins Netz (neue Fassung sofort), offline die gespeicherte Hülle.
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (CACHE && fresh.ok) {
          const c = await caches.open(CACHE);
          void c.put(INDEX, fresh.clone());
        }
        return fresh;
      } catch {
        const hit = CACHE ? await caches.match(INDEX) : undefined;
        return hit || Response.error();
      }
    })());
    return;
  }

  // Gehashte Assets und Icons: Cache-first, was fehlt kommt ins Netz und in den Cache.
  if (isAsset(url) || isIcon(url)) {
    e.respondWith((async () => {
      if (!CACHE) return fetch(req);
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const fresh = await fetch(req);
        if (fresh.ok) void c.put(req, fresh.clone());
        return fresh;
      } catch {
        return hit || Response.error();
      }
    })());
  }
  // Alles andere (Manifest, Seiten außerhalb assets/) bleibt normal beim Browser.
});

/** Plant eine Erinnerung im Worker. Ersetzt eine frühere mit gleicher id. */
function schedule({ id, at, title, body, url }) {
  const prev = PING_AT.get(id);
  if (prev?.timer) clearTimeout(prev.timer);
  const delay = Math.max(0, at - Date.now());
  // Ein Timer über Stunden ist unzuverlässig; bei sehr langer Wartezeit nur merken –
  // die Seite plant beim nächsten Öffnen ohnehin neu.
  if (delay > 6 * 3600_000) { PING_AT.set(id, { at, title, body, url }); return; }
  const timer = setTimeout(() => {
    PING_AT.delete(id);
    void show(title, body, url, id);
  }, delay);
  PING_AT.set(id, { at, title, body, url, timer });
}

async function show(title, body, url, tag) {
  const opts = {
    body,
    tag: tag || "kineo-pause",
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    lang: "de",
    // Ein Klick soll die App öffnen, nicht doppelt klingeln.
    renotify: false,
    requireInteraction: false,
    data: { url: url || "./" },
  };
  try { await self.registration.showNotification(title, opts); } catch { /* Erlaubnis weg */ }
}

self.addEventListener("message", (e) => {
  const m = e.data || {};
  if (m.type === "kineo:schedule") schedule(m);
  if (m.type === "kineo:cancel") {
    const prev = PING_AT.get(m.id);
    if (prev?.timer) clearTimeout(prev.timer);
    PING_AT.delete(m.id);
  }
  if (m.type === "kineo:notify-now") void show(m.title, m.body, m.url, m.id);
  // Übungsbilder offline verfügbar machen (die Seite entscheidet, ob es sich lohnt –
  // z. B. nicht im Datensparmodus). Läuft still im Hintergrund.
  if (m.type === "kineo:cache-media") void fillMedia();
  // Neuer Worker übernimmt auf Bestätigung der Seite (siehe Update-Ablauf oben).
  if (m.type === "kineo:apply-update") void self.skipWaiting();
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = e.notification.data?.url || "./";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if ("focus" in c) { await c.focus(); return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});

self.addEventListener("push", (e) => {
  // Kein Push-Server eingerichtet: falls doch eine Nachricht ankommt, zeigen wir sie an.
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {}; }
  e.waitUntil(show(d.title || "Kineo", d.body || "Zeit für eine Pause.", d.url, d.tag));
});
