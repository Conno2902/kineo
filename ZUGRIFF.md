# Kineo – Zugriff auf das Ergebnis

Stand 05.12.2026. Diese Datei beschreibt, wie du die App **jetzt** ansiehst und wie du sie
**veröffentlichst**, damit andere sie nutzen können.

---

## 1. Sofort lokal ansehen (1 Minute)

Die Web-Ausgabe ist fertig gebaut. Zwei Befehle, dann läuft sie:

```powershell
cd C:\Users\constantin.knopf\Kineo_App
node tools/serve-dist.mjs 4310
```

Dann im Browser öffnen: **http://127.0.0.1:4310/**

Das ist dieselbe Datei-Ausgabe, die später ins Hosting geht – kein Entwicklungsmodus.
Beenden mit `Strg + C`.

**Zum Ausprobieren auf dem Handy im gleichen WLAN:** `node tools/serve-dist.mjs 4310` bindet nur an
`127.0.0.1`. Für einen Test vom Handy zusätzlich die eigene IP verwenden (siehe § 5).

---

## 2. Das fertige Paket

`kineo-web.zip` (18,7 MB, Stand 26.12.2026) im Projektordner. Das ist die **Web-Ausgabe**, entpackt und einsatzbereit:

```
index.html
assets/                     (Programm, Bilder, Töne)
kineo-web.json              ← hier trägst du Impressum/Anmeldung ein
manifest.webmanifest        (PWA: „Zum Home-Bildschirm“; offline-fähig)
sw.js                       (Service Worker: Benachrichtigungen + Offline-Cache)
robots.txt
staticwebapp.config.json    (Azure: Sicherheits-Header + SPA-Fallback)
_headers, _redirects        (Netlify)
```

**Offline:** Beim ersten Besuch legt der Service Worker die App-Hülle an und lädt danach
die Übungsbilder still nach (nicht im Datensparmodus). Danach startet Kineo auch ohne Netz.

**Kein Microsoft-Code enthalten.** Das ist geprüft: weder das Managed-Apps-SDK noch die
Player-Adresse stecken im Paket.

### Sofort online stellen ohne Konto (2 Minuten)
1. https://app.netlify.com/drop öffnen
2. Den **Inhalt** des entpackten Ordners hineinziehen (nicht den Ordner selbst)
3. Adresse erscheint sofort, z. B. `https://zufall-name.netlify.app`

Damit ist Kineo für jeden mit dem Link nutzbar. Daten bleiben auf dem Gerät.

---

## 3. Dauerhaft hosten (Azure Static Web Apps, empfohlen)

Vollständige Anleitung: **`docs/50_Hosting_eigenstaendig.md`**

Kurzfassung:
1. Privates GitHub-Repo anlegen, `git remote` umhängen, `main` pushen (Schritt 2.1 dort).
2. Azure Static Web App erstellen, **Output location `dist`**, Deployment-Token als Secret
   `AZURE_STATIC_WEB_APPS_API_TOKEN` eintragen.
3. Ab dann: jeder Push auf `main` prüft (Typen, Lint, QA) und veröffentlicht automatisch.
4. `KINEO_PUBLIC_URL` als **Repository-Variable** setzen (`Settings › Secrets and variables › Actions › Variables`,
   z. B. `https://kineo.example.org/`), damit geteilte Links eine Vorschau haben. Der Workflow liest
   `vars.KINEO_PUBLIC_URL` beim Bauen.

---

## 4. Vor dem Teilen mit anderen – drei Dinge

1. **`kineo-web.json` ausfüllen** (liegt im Paket neben `index.html`):
   ```json
   { "clientId": "", "authority": "common", "spotifyClientId": "",
     "publisher": { "name": "Vorname Nachname", "address": "Straße Nr, PLZ Ort", "email": "kontakt@…" } }
   ```
   `clientId` darf leer bleiben – dann läuft alles auf dem Gerät. `publisher` ist für eine
   öffentliche Seite nötig (Impressum).

2. **Prüfen, ob alles bereit ist:** In der App → Profil → **„Bereit zum Hosten"**.
   Zeigt sieben Punkte mit Klartext-Hinweis, was noch fehlt. Im lokalen Test sind es
   erwartungsgemäß „localhost", „kein HTTPS" und „kein Impressum" – nach dem Veröffentlichen
   bleiben nur die echten Lücken.

3. **Rechtliches klären** (deine Entscheidung, nicht die der App): Rechte am Code, Impressum,
   Datenschutzerklärung. Details in `docs/30_Verbreitung_Konzept.md` § 5.

---

## 5. Handy-Test im WLAN

```powershell
# eigene IP ermitteln
(Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.InterfaceAlias -notmatch 'Loopback'}).IPAddress
```

Der mitgelieferte Server bindet absichtlich nur an `127.0.0.1`. Für einen Test vom Handy:

```powershell
npx serve dist -l 4310
```

`npx serve` bindet an alle Schnittstellen. Dann am Handy `http://<deine-IP>:4310/` öffnen –
beide Geräte im selben WLAN.

---

## 6. Was geprüft ist

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | 0 Fehler |
| `npm run lint` | 0 Fehler (37 Hinweise, alle älter) |
| `npm run build:web` | ok, Sicherheits-Header und Link-Vorschau installiert |
| `npm run build` (Firma) | ok, Microsoft-Code bleibt dort enthalten |
| `npm run qa` | **39 von 39 bestanden** |
| Browser (Chromium, gebaute Web-Ausgabe) | Startseite, Erststart, Profil, Selbsttest sichtbar; **0 Konsolenfehler** |
| Browser offline (26.12.2026) | Service Worker aktiv, 969 Einträge im Cache (73 Hülle + 896 Bilder), App startet ohne Server |
| Web-Paket auf Microsoft-Reste | keine (SDK und Player-URL entfernt) |

Details: `docs/52_Blockaden_geloest.md`. Offline, Hosting und Store-Fragen: `docs/56_Store_und_Offline.md`.

---

## 7. Wenn etwas nicht startet

| Symptom | Ursache | Lösung |
|---|---|---|
| `npm install` bricht ab / esbuild fehlt | npm 11 blockiert Install-Skripte | `npm install-scripts approve esbuild core-js` |
| `npm run qa` → `ERR_MODULE_NOT_FOUND` | QA-Skripte sind für `bun` geschrieben | `tools/qa-register.mjs` ist eingebunden; Aufruf immer über `npm run qa` |
| Weiße Seite nach Deploy | Build-Basis falsch | `VITE_KINEO_BASE=/` setzen (oder `/unterordner/`) |
| Link-Vorschau ohne Bild | `KINEO_PUBLIC_URL` fehlt | beim Build setzen |
