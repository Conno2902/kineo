// Welle 15b – Hosting & Teilen. Schlüssel = deutscher Quelltext.
export const UI_EN_W15: Record<string, string> = {
  // Selbsttest „Bereit zum Hosten“
  "Bereit zum Hosten": "Ready to publish",
  "Prüft, ob diese Seite vollständig eingerichtet ist. Nur in der Web-Ausgabe.": "Checks whether this deployment is set up completely. Web edition only.",
  "Alles bereit": "All set",
  "{n} von {total} in Ordnung": "{n} of {total} fine",
  "{n} offen": "{n} open",
  "{n} zu erledigen": "{n} to do",
  "in Ordnung": "fine",
  "offen": "open",
  "zu erledigen": "to do",
  "{host}": "{host}",
  "Erneut prüfen": "Check again",
  "Öffentliche Adresse": "Public address",
  "Verschlüsselte Verbindung": "Encrypted connection",
  "Impressum und Kontakt": "Imprint and contact",
  "Geräte-Sync (optional)": "Device sync (optional)",
  "Einstellungsdatei": "Settings file",
  "Pfad der Veröffentlichung": "Publish path",
  "Dauerhafter Speicher": "Persistent storage",
  "HTTPS aktiv": "HTTPS active",
  "nur {scheme}": "{scheme} only",
  "Name, Anschrift und E-Mail hinterlegt": "Name, address and email set",
  "Angaben fehlen oder sind unvollständig": "Details missing or incomplete",
  "Anmeldung eingerichtet": "Sign-in configured",
  "nicht eingerichtet – alles bleibt auf dem Gerät": "not configured – everything stays on this device",
  "kineo-web.json geladen": "kineo-web.json loaded",
  "kineo-web.json nicht gefunden": "kineo-web.json not found",
  "Basis {base}": "Base {base}",
  "vom Browser zugesagt": "granted by the browser",
  "nicht zugesagt": "not granted",
  "noch nicht gefragt": "not asked yet",
  "Die App wird unter einer öffentlichen Adresse geöffnet (nicht localhost). Nach dem Veröffentlichen ist das automatisch der Fall.":
    "The app is opened on a public address (not localhost). After publishing this is automatic.",
  "Für Anmeldung, Mikrofon und Kamera ist HTTPS nötig. Static Web Apps und Netlify liefern HTTPS automatisch.":
    "Sign-in, microphone and camera need HTTPS. Static Web Apps and Netlify provide HTTPS automatically.",
  "In kineo-web.json unter „publisher“ Name, Anschrift und E-Mail eintragen. Ohne diese Angaben ist eine öffentliche Seite rechtlich nicht sauber.":
    "Enter name, address and email under “publisher” in kineo-web.json. A public page is not legally clean without them.",
  "Optional: App-Registrierung anlegen und „clientId“ in kineo-web.json eintragen (docs/31, Schritt 2). Ohne sie funktioniert die App vollständig, nur ohne Abgleich zwischen Geräten.":
    "Optional: create an app registration and put its clientId into kineo-web.json (docs/31, step 2). Without it the app works fully, just without syncing between devices.",
  "Die Datei kineo-web.json muss neben index.html liegen (sie wird beim Bauen aus public/ mitkopiert). Ohne sie nutzt die App Standardwerte.":
    "kineo-web.json must sit next to index.html (it is copied from public/ at build time). Without it the app uses defaults.",
  "Die App liegt in einem Unterordner, die Build-Basis passt aber nicht. Beim Bauen VITE_KINEO_BASE=/unterordner/ setzen.":
    "The app lives in a subfolder but the build base does not match. Set VITE_KINEO_BASE=/subfolder/ when building.",
  "Der Browser fragt beim ersten Speichern automatisch. Wer ohne Konto nutzt, sollte zusätzlich „Sicherung“ verwenden – der Hinweis erscheint selbst.":
    "The browser asks on first save. Anyone using it without an account should also use “Backup” – that reminder appears by itself.",

  // Teilen
  "Weitergeben": "Pass it on",
  "Schick den Link an jemanden, der auch kurze Pausen braucht.": "Send the link to someone who also needs short breaks.",
  "Link teilen": "Share link",
  "{brand} – kurze Bewegungspausen für den Arbeitstag. Ohne Konto nutzbar, alles bleibt auf dem Gerät.":
    "{brand} – short movement breaks for the workday. Works without an account, everything stays on this device.",
  "Teilen nicht möglich": "Sharing not possible",
  "Letzte Prüfung: {time}": "Last check: {time}",
};
