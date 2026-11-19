# Web-Ausgabe: Sicherheitsregeln fürs Hosting

Diese Dateien gehören NUR ins Web-Paket (Ordner `kineo-web`), nicht in den Firmen-Build:
die Firmen-Ausgabe läuft eingebettet im Microsoft-Player und darf deshalb kein `frame-ancestors 'none'` bekommen.

- `_headers` – Netlify (Drop oder Git): wird automatisch angewendet.
- `staticwebapp.config.json` – Azure Static Web Apps (ersetzt die Version aus `public/`).

Beim Packen: `dist/` nach `kineo-web/` kopieren, danach den Inhalt dieses Ordners (ohne LIESMICH) darüber kopieren.

Inhalt der Regeln: nur eigene Skripte (`script-src 'self'`), keine Einbettung in fremde Seiten, HTTPS erzwingen,
Mikrofon/Kamera nur für Kineo selbst, Verbindungen nur per HTTPS (Microsoft-Anmeldung, Microsoft Graph/OneDrive, Spotify).
Prüfen nach dem Hochladen: Seite öffnen › F12 › Konsole – es dürfen keine „Content Security Policy“-Fehler stehen.
