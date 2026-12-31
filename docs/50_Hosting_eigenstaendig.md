# 50 · Kineo eigenständig hosten (Azure Static Web Apps)

Stand 05.12.2026 · Ziel: dieselbe App, die bisher nur im Microsoft-Player lief, auf eigener Adresse
veröffentlichen und hier weiterentwickeln – ohne Microsoft-Umgebung.

Die Codebasis bleibt **eine**. Was sich ändert, ist der Host und die Bauart:

| | bisher | ab jetzt |
|---|---|---|
| Quelle der Wahrheit | Power-Platform-Repo | eigenes Git-Repo |
| Veröffentlichen | Microsoft-Player (Managed App) | Azure Static Web Apps |
| Bauen | über den App-Builder | `npm run build:web` (lokal oder CI) |
| Microsoft-Funktionen | Outlook, Teams, OneDrive, Profil | entfallen in der Web-Ausgabe; Geräte-Sync optional über das eigene Microsoft-Konto |

Die Firmen-Ausgabe bleibt erhalten und wird weiter gepflegt. Sie wird mit `npm run build` gebaut.

---

## 1. Was ich im Code geändert habe (und warum)

| Datei | Änderung | Grund |
|---|---|---|
| `src/lib/platform.ts` | Erkennung neu geordnet; `VITE_KINEO_PLATFORM=web` gewinnt immer; `IS_FIRMA`; `webRoot()` nutzt die Build-Basis | Vorher war Dev fest „firma“ – lokal ohne Microsoft-Umgebung nicht startbar. Ein Web-Build darf nie in den Firmen-Modus kippen. |
| `src/App.tsx` | absolute Build-Basis ist für den Router-Basename maßgeblich | Bei eigenem Hosting ist ein Deep-Link wie `/fortschritt` sonst der Basename → leere Seite. |
| `vite.config.ts` | `VITE_KINEO_BASE` als Basis-Quelle ergänzt | Erlaubt `/` am Domain-Root und `/kineo/` im Unterordner, ohne Config-Umbau. |
| `src/lib/m365.ts`, `nudge.ts`, `onedrive-sync.ts`, `outlook-calendar.ts`, `feedback.ts` | `generated/` nur noch per **dynamic import** in der Firmen-Ausgabe | Ein statischer Import initialisiert den Managed-Apps-Client schon beim Laden der Web-Ausgabe – dort gibt es keinen Host. Der Firmen-Code bleibt zudem aus dem Startpaket. |
| `src/lib/brand.ts` | `APP_URL` je Ausgabe | Die Microsoft-Player-URL darf nicht in der öffentlichen Ausgabe landen. |
| `src/lib/connector-policy-monitor.ts` | Telemetrie-SDK per dynamic import, struktureller `MetricLike` | War der letzte statische Microsoft-Import in `main.tsx` – er hätte die Laufzeit in den Web-Build gezogen. |
| `index.html` | `%BASE_URL%` für Icons und Manifest | Sonst brechen Icon und Manifest in einem Unterordner-Deployment. |
| `web-hosting/` | bleibt die **verbindliche** strenge Fassung; `tools/postbuild-web.ts` kopiert sie nach `dist/` | Die Regeln dürfen nicht in `public/` liegen: dort landen sie in **beiden** Builds, und die Firmen-Ausgabe läuft im Microsoft-Player eingebettet – `frame-ancestors 'none'` würde sie dort blockieren. |
| `public/staticwebapp.config.json` | ohne CSP und ohne `frame-ancestors` | Gilt für den Firmen-Build (Azure) und muss einbettbar bleiben. |
| `public/_redirects` | SPA-Fallback | Landet in beiden Builds; harmlos. |
| `package.json` | Name `kineo`, Version 15.0.0, `dev`/`dev:web`, `build:web`, `qa` | Klare Trennung der beiden Ausgaben. |
| `.github/workflows/` | `verify.yml` (jeder Push), `deploy-web.yml` (main) | Prüfung und Veröffentlichung ohne Handarbeit. |
| `qa/platform-check.ts` | neu | Prüft die Ausgabe-Erkennung und dass kein statischer Microsoft-Import zurückkehrt. |
| `eslint.config.js` | Lint-Regel gegen statische `generated/`- und `@microsoft/managed-apps`-Importe | Damit die Trennung nicht schleichend zurückfällt. |
| `.gitignore` | `.build-check/`, `.env*.local`, QA-Artefakte | Keine Zwischenstände und keine Client-IDs im Repo. |

Nicht angefasst (bewusst): `generated/` (wird von Microsoft erzeugt), sämtliche `docs/30`–`docs/49`,
die QA-Skripte und alle Ansichten.

---

## 2. Einmalig: Repository und Azure einrichten

### 2.1 Neues eigenes Git-Repo

Das bisherige `origin` zeigt auf das Power-Platform-Repository. Historie bleibt; nur das Ziel ändert sich.

```bash
git remote rename origin powerplatform      # alten Remote aufheben (nicht löschen)
git remote add origin https://github.com/<konto>/kineo.git
git push -u origin main
```

Das Repo **privat** anlegen. Enthalten ist kein Geheimnis: `kineo-web.json` hat leere Felder,
Client-IDs gehören nicht ins Repo.

### 2.2 Azure Static Web App anlegen

1. Azure-Portal → „Static Web App“ → **Create**.
2. Subscription und Ressourcengruppe wählen (Region z. B. *West Europe* für EU-Datenhaltung).
3. **Deployment source: GitHub** → Repo `kineo`, Branch `main`.
4. Bei „Build presets“ **Custom** wählen:
   - App location: `/`
   - Api location: *leer*
   - Output location: **`dist`**
5. Erstellen. Azure legt automatisch einen Workflow an – **den löschen**, `deploy-web.yml` übernimmt das.
6. Portal → Static Web App → **Manage deployment token** → kopieren.
7. GitHub → Repo → Settings → Secrets and variables → Actions → **New repository secret**
   `AZURE_STATIC_WEB_APPS_API_TOKEN` = der kopierte Wert.

Ab jetzt gilt: Push auf `main` → Typprüfung, Lint, Web-Build, Veröffentlichung.

### 2.3 Kineo-Konfiguration setzen

`public/kineo-web.json` ausfüllen (landet beim nächsten `npm run build:web` in `dist/`):

```json
{
  "clientId": "",
  "authority": "common",
  "spotifyClientId": "",
  "publisher": { "name": "Vorname Nachname", "address": "Straße Nr, PLZ Ort", "email": "kontakt@…" }
}
```

- `clientId` leer → App läuft ohne Konto, alles auf dem Gerät, Sicherung als Datei. Voll funktionsfähig.
- `clientId` gesetzt → zusätzlich Geräte-Sync in die **eigene** OneDrive der Person.
  Einrichtung der App-Registrierung: `docs/31_Web-Ausgabe_Einrichtung.md`, Schritt 2.

> **Hinweis nach dem Deploy:** Static Web Apps zwischenspeichert `kineo-web.json` nicht (`Cache-Control: no-store`),
> sie kann aber auch direkt im Portal geändert werden, ohne neu zu bauen.

---

## 3. Lokal arbeiten

```bash
npm install
npm run dev            # http://localhost:5173 — erkennt die Ausgabe am Hostnamen
npm run dev:web        # Web-Ausgabe erzwungen
```

`npm run dev` ist absichtlich **nicht** auf den Web-Modus festgelegt: die BeMind-Vorschau injiziert eine
eigene `.env.development.local` mit der Vorschau-Basis (`/v1/…`), und der Firmen-Modus muss dort weiter
funktionieren. Auf `localhost` ergibt die Erkennung ohnehin Web-Ausgabe.

Vor jedem Commit:

```bash
npm run check          # Typen + Lint + Web-Build
npm run qa             # Fachprüfungen (Generator, Sicherheit, Sync, Ausgaben-Trennung …)
```

---

## 4. Veröffentlichen

Automatisch über CI (Push auf `main`). Von Hand, falls nötig:

```bash
KINEO_PUBLIC_URL=https://kineo.example.org/ npm run build:web
# dist/ per Static Web Apps CLI oder Portal hochladen
```

`KINEO_PUBLIC_URL` setzt die Adresse in der Link-Vorschau (Open Graph). Ohne sie steht dort
`kineo.invalid` – ein sichtbarer Platzhalter, damit geteilte Links nicht versehentlich falsch aussehen.
In CI ist die Adresse aus dem Repository-Secret/der Variablen zu setzen:

```yaml
      - name: Build web edition
        env:
          KINEO_PUBLIC_URL: https://kineo.example.org/
        run: npm run build:web
```

Nach dem Deploy prüfen:

1. Seite öffnen, F12 → Konsole: **keine** „Content Security Policy“-Fehler.
2. Deep-Link testen: Adresse mit einem Unterpfad aufrufen und neu laden – die App muss erscheinen.
3. Auf dem Handy öffnen → „Zum Home-Bildschirm“ → startet als App.
4. Profil → **„Bereit zum Hosten“**: alle Punkte grün oder bewusst akzeptiert.
5. Link in WhatsApp/Teams einfügen: Titel, Beschreibung und Bild müssen erscheinen.

---

## 5. Firmen-Ausgabe weiter pflegen

`npm run build` erzeugt weiterhin den Stand für den Microsoft-Player. `generated/` bleibt unverändert.
Damit die Firmen-Ausgabe nicht versehentlich bricht, gilt:

- Alles Microsoft-Spezifische gehört hinter `IS_FIRMA` / `IS_WEB` und wird **nur** per dynamic import geladen.
- Neue Oberflächen und Inhalte sind für beide Ausgaben gedacht; prüfen mit `?plattform=firma`
  bzw. `?plattform=web`.
- Ein Deploy der Web-Ausgabe enthält keinen Microsoft-Code im Startpaket – das ist Absicht.

---

## 6. Betrieb: Updates, Domain, Was Nutzer merken

### 6.1 Updates ausliefern

Jeder Push auf `main` baut und veröffentlicht neu. Zwei Dinge sind dabei wichtig:

- **`index.html` wird nicht zwischengespeichert** (`Cache-Control: no-cache`), die Dateien unter
  `/assets/` mit Hash im Namen unbegrenzt. Damit sieht jede Person sofort die neue Version, ohne
  dass alte Chunks liegen bleiben.
- **Gespeicherte Daten bleiben heil.** Der Stand im Browser trägt eine Schemaversion
  (`src/lib/schema.ts`). Ältere Stände werden beim Öffnen migriert, neuere werden **nicht**
  überschrieben, wenn jemand mit einer älteren Version im Nachbartab arbeitet.

Wenn eine Änderung das Datenformat betrifft: `SCHEMA` erhöhen **und** einen Schritt in `MIGRATIONS`
ergänzen. Ohne Schritt bleibt der Stand auf seiner Fassung (die Schleife bricht ab) – es geht nichts
verloren, aber neue Felder fehlen.

### 6.2 Eigene Domain verbinden

1. Azure-Portal → Static Web App → **Custom domains** → *Add*.
2. `kineo.example.org` eintragen; Azure zeigt einen `CNAME`-Zielwert.
3. Beim DNS-Anbieter: `CNAME kineo → <ziel>.azurestaticapps.net` (Apex-Domain: `ALIAS`/`A`-Satz
   nach Azure-Anleitung).
4. Azure stellt das Zertifikat automatisch aus (kostenlos).
5. `KINEO_PUBLIC_URL` auf die neue Adresse setzen und neu bauen, damit die Link-Vorschau stimmt.
6. In der App-Registrierung (falls Geräte-Sync eingerichtet) die **Umleitungs-URI** auf die neue
   Adresse ändern – sonst scheitert die Anmeldung.

### 6.3 Was Nutzer speichern – und was sie verlieren können

| Fall | Wo liegen die Daten | Risiko |
|---|---|---|
| Ohne Konto, im Browser | `localStorage` des Geräts | Browser/System darf sie bei Platzmangel löschen; die App erinnert an eine Sicherung |
| Ohne Konto, als App installiert | eigener Speicher des Startbildschirms | stabiler, aber an das Gerät gebunden |
| Mit Microsoft-Konto | eigene OneDrive, `Apps/Kineo/kineo-sync.json` | Gerätewechsel möglich; Anmeldung läuft nach 24 h ab und wird still erneuert |

Deshalb gibt es in der App drei Sicherungen: Export als Datei, Erinnerung an die Sicherung
(`lib/web-care.ts`) und die Anmeldung als dauerhafte Variante. **Der Herausgeber sieht keine
Nutzerdaten** – es gibt keinen Server, der sie sammelt.

### 6.4 Wenn etwas nicht geht

| Symptom | Ursache | Abhilfe |
|---|---|---|
| Weiße Seite nach dem Deploy | Build-Basis falsch (Unterordner) | `VITE_KINEO_BASE=/unterordner/` setzen, neu bauen |
| „Content Security Policy“ in der Konsole | externe Ressource eingebunden | nur eigene Dateien verwenden; die CSP erlaubt kein Fremd-Skript |
| Anmeldung scheitert | Umleitungs-URI passt nicht | Adresse exakt (mit Schrägstrich) in der App-Registrierung eintragen |
| Deep-Link zeigt 404 | SPA-Fallback fehlt | `staticwebapp.config.json` muss in `dist/` liegen (macht `build:web`) |
| Link-Vorschau leer | `KINEO_PUBLIC_URL` nicht gesetzt | siehe § 4 |

## 7. Offene Punkte

| # | Punkt | Wer |
|---|---|---|
| 1 | Repo privat anlegen, Remote umhängen, Secret setzen | du (Portal) |
| 2 | `publisher` und ggf. `clientId` in `kineo-web.json` eintragen | du |
| 3 | Rechte am Code / Herausgeber mit BearingPoint klären (`docs/30` § 5, Punkt 1) | du / Legal |
| 4 | Datenschutzerklärung und Impressum final prüfen (`docs/30` § 5) | du / Legal |
| 5 | Domain: eigene Domain statt `*.azurestaticapps.net` – DNS im Portal verbinden | du |
| 6 | Fotos für 187 Übungen fehlen weiterhin (`docs/37`) | offen |

---

## 8. Grenzen dieses Umbaus

- **Nicht gebaut/getestet in dieser Sitzung:** Die Shell dieser Umgebung antwortet nicht
  (auch `echo` läuft in einen Timeout), `node_modules` fehlt. `npm run check` und `npm run qa`
  müssen beim ersten Start lokal laufen. Erwartbare Restpunkte sind Typfehler an den Stellen, an denen
  statische `generated/`-Importe auf dynamic import umgestellt wurden – die Signaturen sind unverändert.
- **`dist/` ist nicht enthalten.** Der erste Build passiert bei dir oder in CI.
- **Kein Backend.** Geräte-Sync läuft ausschließlich über das Microsoft-Konto der nutzenden Person.
  Ein eigenes EU-Backend ist bewusst nicht eingebaut (Entscheidung dieser Sitzung).
- **`public/_headers` ließ sich nicht löschen** (Shell blockiert). Die Datei wird nur von Netlify gelesen;
  der Microsoft-Player wertet sie nicht aus. `qa/web-care-check.ts` prüft deshalb die Wirkung, nicht die
  Existenz. Wenn du sie loswerden willst: `del public\_headers` – der Web-Build holt sich die Fassung
  ohnehin aus `web-hosting/`.
- **`generated/` bleibt im Repo.** Für die Firmen-Ausgabe unverändert nötig. Der Web-Build enthält
  davon nichts, weil kein statischer Import mehr existiert (per Lint und QA erzwungen).

## 9. Reihenfolge beim ersten lokalen Start

```bash
npm install
npm run typecheck     # hier zeigt sich jeder Typfehler des Umbaus
npm run lint
npm run qa
npm run dev           # im Browser prüfen: Erststart, Pause starten, Profil, Fortschritt
npm run build:web
```

Wenn `npm run typecheck` durchläuft, ist der Umbau inhaltlich abgeschlossen. Alles danach ist
Veröffentlichen (§ 2) bzw. Facharbeit an der App.
