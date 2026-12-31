# Web-Ausgabe: Sicherheitsregeln fürs Hosting

Diese Dateien gehören NUR ins Web-Paket (`dist/` der Web-Ausgabe), nicht in die Firmen-Ausgabe:
die Firmen-Ausgabe läuft eingebettet im Microsoft-Player und darf deshalb kein `frame-ancestors 'none'`
bekommen. Aus demselben Grund liegen sie **nicht** in `public/` – das würde in beide Builds wandern.

`npm run build:web` kopiert sie automatisch nach `dist/` (siehe `tools/postbuild-web.ts`):

- `_headers` – Netlify (Drop oder Git): wird automatisch angewendet.
- `staticwebapp.config.json` – Azure Static Web Apps.

Inhalt der Regeln: nur eigene Skripte (`script-src 'self'`), keine Einbettung in fremde Seiten, HTTPS erzwingen,
Mikrofon/Kamera nur für Kineo selbst, Verbindungen nur per HTTPS (Microsoft-Anmeldung, Microsoft Graph/OneDrive, Spotify).

Prüfen nach dem Hochladen: Seite öffnen › F12 › Konsole – es dürfen keine „Content Security Policy“-Fehler stehen.

Von Hand bauen und prüfen:

```bash
npm run build:web
ls dist/staticwebapp.config.json dist/_headers dist/_redirects
```
