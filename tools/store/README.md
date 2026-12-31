# Store-Paket (TWA / Capacitor) – Vorlage und Schritte

Diese Datei beschreibt, wie aus der Web-Ausgabe eine eigenständige Store-App wird.
Der Build selbst braucht Konten/Werkzeuge, die nicht im Repo liegen (Play Console,
Apple Developer). Die Vorlagen hier sind fertig zum Einsetzen.

## A. Android (Google Play) – Trusted Web Activity (empfohlen, ca. ½ Tag)

Voraussetzung: die Seite ist unter HTTPS erreichbar (z. B. `https://kineo.example.org/`).

1. Bubblewrap installieren: `npm i -g @bubblewrap/cli`
2. `bubblewrap init --manifest https://kineo.example.org/manifest.webmanifest`
   – bei „Application ID" z. B. `org.deinname.kineo` (muss mit `assetlinks` unten passen)
   – Signaturschlüssel wird erzeugt (aufbewahren!)
3. `bubblewrap build` → `app-release-signed.apk` + `assetlinks.json`-Fingerabdrücke
4. Fingerabdruck auf der Domain veröffentlichen:
   `https://kineo.example.org/.well-known/assetlinks.json`
   Vorlage: `tools/store/assetlinks.template.json` (Package-Name + SHA-256 eintragen)
5. In der Play Console: App anlegen, AAB hochladen, Datenschutz-URL, Data-Safety-Formular,
   Screenshots (Handy + Tablet), 512er-Icon (`public/icon-maskable-512.png`)

Wichtig für die Prüfung:
- Manifest `id`, `start_url`, `scope`, `display: standalone`, Icons ≥ 192 + 512 maskable
  sind vorhanden; Service Worker für Offline ist vorhanden.
- `?tab=…`/`?pause=3`-Verknüpfungen sind im Manifest als `shortcuts` registriert.
- Falls die Domain im Unterordner liegt: `VITE_KINEO_BASE` setzen und im Manifest anpassen.

## B. iOS (Apple App Store) – nur mit macOS/Xcode

Voraussetzung: Apple Developer Program (99 €/Jahr), macOS mit Xcode.

1. Capacitor-Hülle: `npm i @capacitor/core @capacitor/cli @capacitor/ios`
   `npx cap init Kineo org.deinname.kineo --web-dir=dist`
2. `npx cap add ios` → in Xcode öffnen, Bundle-ID setzen, Signing wählen
3. `npx cap sync ios`, dann Archive/Upload
4. App Store Connect: Privacy Nutrition Labels (Gesundheitsdaten: Gewicht, Taille, Ruhepuls),
   Altersfreigabe, Screenshots (6,7″/5,5″), Datenschutz-URL

Risiko: Guideline 4.2 (Minimum Functionality) – Argumentation: Offline-Betrieb, Erinnerungen,
Fortschritt, Programme, Jahrelandschaft, eigenes Studio-Training.

## C. Was NICHT geht

- Reine PWA direkt einreichen (weder Play noch App Store).
- Store-Einreichung ohne `publisher` in `public/kineo-web.json` (Impressum fehlt).
- TWA ohne `assetlinks.json` auf der Domain (die App zeigt sonst die Browserleiste).
