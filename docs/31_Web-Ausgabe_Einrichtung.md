# Kineo Web-Ausgabe für Externe – Einrichtung (ca. 20 Minuten, kostenlos)

> **Aktueller Weg:** Das Repository ist jetzt eigenständig, gebaut wird mit `npm run build:web`,
> veröffentlicht wird über Azure Static Web Apps. Die vollständige Anleitung steht in
> **[50_Hosting_eigenstaendig.md](50_Hosting_eigenstaendig.md)**. Dieses Dokument beschreibt
> weiterhin die Einrichtung des optionalen Geräte-Syncs (Schritt 2) und den manuellen Netlify-Weg.

Die Web-Ausgabe ist derselbe Build wie die Firmen-App. Läuft sie NICHT im Microsoft-Player, schaltet sie automatisch
in den Web-Modus: kein Outlook/Teams/OneDrive der Firma, Daten im Browser, optional Geräte-Sync über das EIGENE
Microsoft-Konto der Person (Datei in deren OneDrive unter Apps/Kineo). Du als Herausgeber speicherst nichts.

## Schritt 1 – Bauen und Hochladen (5 Min)

```bash
npm run build:web
```

Der Ordner `dist/` ist das fertige Paket: `index.html`, Assets, `kineo-web.json`, `manifest.webmanifest`
und die Sicherheitsregeln (`staticwebapp.config.json`, `_headers`).

Einfachster Weg zum Ausprobieren: https://app.netlify.com/drop öffnen und `dist/` hineinziehen.
Für den dauerhaften Betrieb: Azure Static Web Apps, siehe `50_Hosting_eigenstaendig.md`.

## Schritt 2 – Geräte-Sync mit Microsoft-Konto einschalten (15 Min, optional)
WICHTIG: privat einrichten, NICHT im BearingPoint-Mandanten.
1. Mit einem privaten Microsoft-Konto ein kostenloses Azure-Konto anlegen (https://azure.microsoft.com/free).
   Das legt ein eigenes Entra-Verzeichnis an. Die App-Registrierung selbst kostet nichts.
2. https://entra.microsoft.com › Anwendungen › App-Registrierungen › „Neue Registrierung“:
   - Name: `Kineo`
   - Unterstützte Kontotypen: „Konten in einem beliebigen Organisationsverzeichnis und persönliche Microsoft-Konten“
   - Umleitungs-URI: Plattform **Single-Page-Anwendung (SPA)**, Adresse genau wie in Schritt 1,
     z. B. `https://kineo-pausen.netlify.app/` (mit Schrägstrich am Ende)
   - „Registrieren“.
3. „Anwendungs-ID (Client-ID)“ kopieren.
4. „API-Berechtigungen“ › Microsoft Graph › Delegiert: `User.Read` (vorhanden), `Files.ReadWrite.AppFolder`,
   `offline_access` hinzufügen. Kein Administrator-Consent nötig.
5. Optional „Branding & Eigenschaften“: Logo, Startseite, Link zu Datenschutz (deine Kineo-Adresse).
6. In `public/kineo-web.json` eintragen (landet beim nächsten `npm run build:web` in `dist/`):
   ```json
   { "clientId": "<Anwendungs-ID>", "authority": "common",
     "publisher": { "name": "Vorname Nachname", "address": "Straße Nr, PLZ Ort", "email": "kontakt@…" } }
   ```
   Nur private Microsoft-Konten zulassen? Dann `"authority": "consumers"` und bei Kontotyp „Nur persönliche
   Microsoft-Konten“ wählen.
7. Erneut bauen und veröffentlichen (`npm run build:web`, Push auf `main` bzw. Ordner hochladen).

## Schritt 3 – Teilen
Link an Bekannte/Partner schicken. Beim ersten Öffnen erscheint eine Begrüßung mit Gesundheitshinweis,
„Ohne Konto starten“ oder „Mit Microsoft-Konto“ (Einwilligung für Körperdaten, dann Anmeldung).
Wer kein Microsoft-Konto hat, legt es bei der Anmeldung mit jeder E-Mail-Adresse kostenlos an.

## Gut zu wissen
- Bei der Anmeldung zeigt Microsoft „nicht verifiziert“ – normal für private Apps ohne Herausgeber-Verifizierung.
  Arbeitskonten anderer Firmen können durch deren Richtlinien blockiert sein; private Konten funktionieren.
- Anmeldung hält bis zu 24 Stunden still im Hintergrund; danach fragt Kineo einmal „Erneut anmelden“.
- Ohne Microsoft-Konto: Profil › Daten & Datenschutz › Sicherung exportieren/einspielen für Gerätewechsel.
- Teilen sich mehrere Personen ein Gerät, fragt Kineo beim Kontowechsel, ob es neu beginnen soll.
- Testen ohne Hochladen: `npm run dev` startet die Web-Ausgabe lokal; in der Firmen-Ausgabe lässt sich
  mit `?plattform=web` bzw. `?plattform=firma` umschalten.
- Updates: neu bauen und veröffentlichen; `kineo-web.json` ist eingecheckt und bleibt erhalten.
- Offen und deine Verantwortung als Herausgeber: Freigabe/Rechte BearingPoint (Code im Arbeitskontext
  entstanden), Impressum-Angaben, Fotos nur mit Bildrechten für öffentliche Nutzung.
