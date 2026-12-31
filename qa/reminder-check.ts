// Erinnerungswege prüfen. Start: npm run qa
// Kernfrage: Sagt die App auf jedem Gerät die Wahrheit darüber, ob sie erinnern kann?
import { bestChannel, explainChannel, type ReminderAbility } from "../src/lib/reminders";
import { readFileSync } from "node:fs";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

const base: ReminderAbility = { serviceWorker: true, notifications: true, permission: "granted", ios: false, standalone: false };

// 1) Normalfall Desktop, Erlaubnis erteilt → Hintergrund-Benachrichtigung.
ok(bestChannel(base) === "benachrichtigung", "Desktop mit Erlaubnis → Benachrichtigung");
ok(/Hintergrund/.test(explainChannel("benachrichtigung", base)), "Erklärung nennt den Hintergrund");

// 2) Erlaubnis nicht erteilt → nur Seite (und das muss gesagt werden).
ok(bestChannel({ ...base, permission: "default" }) === "nur-seite", "ohne Erlaubnis → nur Seite");
ok(bestChannel({ ...base, permission: "denied" }) === "nur-seite", "abgelehnt → nur Seite");
ok(/nur, solange Kineo geöffnet ist/.test(explainChannel("nur-seite", { ...base, permission: "denied" })), "Erklärung ist ehrlich");

// 3) iPhone im Browser (nicht installiert): Safari zeigt keine Benachrichtigungen.
const iosBrowser: ReminderAbility = { serviceWorker: true, notifications: true, permission: "granted", ios: true, standalone: false };
ok(bestChannel(iosBrowser) === "nur-seite", "iOS im Browser → nur Seite");
ok(/Startbildschirm/.test(explainChannel("nur-seite", iosBrowser)), "iOS-Erklärung nennt den Startbildschirm");
ok(/Kalender/.test(explainChannel("nur-seite", iosBrowser)), "iOS-Erklärung nennt den Kalender als zuverlässigen Weg");

// 4) iPhone als installierte PWA → Worker darf benachrichtigen.
ok(bestChannel({ ...iosBrowser, standalone: true }) === "benachrichtigung", "iOS installiert → Benachrichtigung");

// 5) Kein Service Worker, aber Erlaubnis → Seiten-Benachrichtigung, ehrlich benannt.
ok(bestChannel({ ...base, serviceWorker: false }) === "benachrichtigung", "ohne Worker, mit Erlaubnis → Benachrichtigung");
ok(bestChannel({ ...base, notifications: false, permission: "unsupported" }) === "nur-seite", "ohne Notification-API → nur Seite");

// 6) Offline-Cache im Service Worker – update-sicher, nicht „irgendwie cachen".
// Erlaubt und gewollt: Navigation geht ZUERST ins Netz; nur gehashte /assets/* aus dem Cache;
// kineo-web.json und sw.js nie cachen; alter Cache wird beim Aktivieren gelöscht.
const sw = readFileSync("public/sw.js", "utf8");
ok(/addEventListener\("fetch"/.test(sw), "sw.js fängt Abrufe für den Offline-Betrieb ab");
ok(/req\.mode === "navigate"/.test(sw), "Navigation wird gesondert behandelt (online zuerst)");
ok(/await fetch\(req\)/.test(sw), "Navigation holt zuerst die frische Fassung aus dem Netz");
ok(/isAsset\(url\)/.test(sw), "nur /assets/* kommt aus dem Cache");
ok(/isPrivate\(url\)/.test(sw) && /kineo-web/.test(sw), "kineo-web.json und sw.js werden nie gecacht");
ok(/caches\.delete\(n\)/.test(sw), "alte Caches werden beim Aktivieren gelöscht");
ok(/kineo:apply-update/.test(sw), "neuer Worker übernimmt nur auf Bestätigung der Seite");
ok(!/addEventListener\("install"[\s\S]{0,400}skipWaiting\(\)/.test(sw), "install übernimmt NICHT von selbst (laufende Sitzung bleibt sicher)");
ok(/showNotification/.test(sw), "sw.js kann Benachrichtigungen anzeigen");
ok(/notificationclick/.test(sw), "sw.js behandelt Klicks");

// 7) Der Worker ist im Web-Paket vorhanden (sonst schlägt die Registrierung still fehl).
ok(readFileSync("public/sw.js", "utf8").length > 500, "sw.js ist vorhanden und nicht leer");

console.log(fails ? `${fails} Fehler` : "Erinnerungen: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
