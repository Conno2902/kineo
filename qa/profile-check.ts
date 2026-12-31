// Profile auf einem Gerät: Kennungen, Sync-Dateinamen, Wechsel ohne Datenverlust.
// Start: npm run qa
import {
  activeProfileId, cleanProfileId, DEVICE_KEYS, isProfileKey, loadProfileData, PROFILES_KEY, readProfiles,
  saveProfileData, switchProfile, syncFileName, ACTIVE_KEY,
} from "../src/lib/profile-id";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

function memStorage() {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: (k: string) => { m.delete(k); },
    clear: () => m.clear(),
    dump: () => Object.fromEntries(m),
  };
}

/* 1) Kennungen: sauber, kurz, keine Pfade */
ok(cleanProfileId("anna") === "anna", "einfache Kennung");
ok(cleanProfileId("Anna-2") === "anna-2", "Grossschreibung wird klein");
ok(cleanProfileId("../../etc") === null, "Pfad ist keine Kennung");
ok(cleanProfileId("") === null, "leer ist keine Kennung");
ok(cleanProfileId("mit leerzeichen") === null, "Leerzeichen unzulaessig");
ok(cleanProfileId("x".repeat(30)) === null, "zu lang");

/* 2) Sync-Dateiname: Standard behaelt den alten Namen (bestehende Sicherungen) */
ok(syncFileName("default") === "kineo-sync.json", "Standard = alte Datei");
ok(syncFileName("anna") === "kineo-sync-anna.json", "Profil = eigener Dateiname");
ok(syncFileName("../x") === "kineo-sync.json", "unsaubere Kennung faellt auf Standard");

/* 3) Ohne Profilliste gibt es genau ein Profil „Standard“ */
const s0 = memStorage();
ok(readProfiles(s0).length === 1 && readProfiles(s0)[0].id === "default", "Vorgabe: ein Profil");
ok(activeProfileId(s0) === "default", "Vorgabe: Standard ist aktiv");

/* 4) Wechsel sichert und laedt – nichts geht verloren */
const s = memStorage();
s.setItem("movelet:v1", JSON.stringify({ history: [1, 2, 3] }));
s.setItem("movelet:theme", "dunkel");
s.setItem("kineo:owner", "a@b.de");
s.setItem(PROFILES_KEY, JSON.stringify([
  { id: "default", name: "Standard", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "anna", name: "Anna", createdAt: "2026-01-02T00:00:00.000Z" },
]));

ok(switchProfile(s, "anna") === true, "Wechsel auf ein vorhandenes Profil");
ok(activeProfileId(s) === "anna", "Anna ist jetzt aktiv");
// Neues Profil ist leer, aber Geraete-Schluessel bleiben
ok(s.getItem("movelet:v1") === null, "neues Profil startet leer");
ok(s.getItem("kineo:owner") === "a@b.de", "Anmeldung bleibt am Geraet");
ok(s.getItem("movelet:theme") === "dunkel", "Design bleibt am Geraet");

// Anna legt eigene Daten an
s.setItem("movelet:v1", JSON.stringify({ history: [9] }));
ok(switchProfile(s, "default") === true, "zurueck auf Standard");
ok(JSON.parse(s.getItem("movelet:v1") ?? "{}").history.length === 3, "Standard-Daten sind wieder da");
ok(s.getItem("movelet:v1") !== null, "Standard hat Daten");
ok(switchProfile(s, "anna") === true, "wieder auf Anna");
ok(JSON.parse(s.getItem("movelet:v1") ?? "{}").history[0] === 9, "Annas Daten sind erhalten");

/* 5) Unbekanntes Profil: kein Absturz, Daten bleiben einem selbst */
const before = s.getItem("movelet:v1");
ok(switchProfile(s, "gibtsnicht") === true, "Wechsel auf ein leeres Profil ist erlaubt");
ok(s.getItem("movelet:v1") === null, "unbekanntes Profil startet leer");
ok(switchProfile(s, "anna") === true && s.getItem("movelet:v1") === before, "Annas Daten kommen zurueck");

/* 6) Kaputte Profilliste -> Standard, kein Absturz */
const s2 = memStorage();
s2.setItem(PROFILES_KEY, "{kaputt");
ok(readProfiles(s2)[0].id === "default", "kaputte Liste faellt auf Standard");
s2.setItem(PROFILES_KEY, "[]");
ok(readProfiles(s2)[0].id === "default", "leere Liste faellt auf Standard");
s2.setItem(ACTIVE_KEY, "gibtsnicht");
s2.setItem(PROFILES_KEY, JSON.stringify([{ id: "default", name: "Standard", createdAt: "x" }]));
ok(activeProfileId(s2) === "default", "unbekanntes aktives Profil faellt zurueck");

/* 7) Geraete-Schluessel gehoeren nie zum Profil */
for (const k of DEVICE_KEYS) ok(!isProfileKey(k), `Geraeteschluessel gehoert nicht zum Profil: ${k}`);
ok(isProfileKey("movelet:v1"), "Daten gehoeren zum Profil");
ok(isProfileKey("kineo:providers"), "Verbindungen gehoeren zum Profil");
ok(!isProfileKey("kineo:webAccount"), "Konto bleibt am Geraet");
ok(!isProfileKey("kineo:profileData:anna"), "Profilstand selbst ist kein Inhalts-Schluessel");

/* 8) Sicherung/Laden direkt */
const s3 = memStorage();
s3.setItem("movelet:v1", "A");
saveProfileData(s3, "default");
s3.setItem("movelet:v1", "B");
ok(loadProfileData(s3, "default") === true && s3.getItem("movelet:v1") === "A", "Sicherung wird geladen");
ok(loadProfileData(s3, "nix") === false && s3.getItem("movelet:v1") === null, "fehlende Sicherung leert das Profil");

console.log(fails ? `${fails} Fehler` : "Profile auf einem Gerät: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
