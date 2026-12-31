# Kineo veröffentlichen – die kurze Anleitung

Drei Wege, je nach Aufwand. **Weg A** ist der schnellste (5 Minuten, kein Konto).
**Weg B** ist der dauerhafte (kostenlos, automatisch bei jedem Push).
**Weg C** ist für den App Store (Android zuerst).

Vorher einmal bauen:

```powershell
cd C:\Users\constantin.knopf\Kineo_App
npm install
npm run build:web
```

Danach liegt in `dist/` genau der Ordner, den du hochlädst. Das ist alles.

---

## Weg A – sofort online (5 Minuten, kein Konto)

1. `https://app.netlify.com/drop` öffnen.
2. Den **Inhalt** von `dist/` hineinziehen (nicht den Ordner selbst, sondern `index.html`,
   `assets/`, `manifest.webmanifest`, `sw.js`, `kineo-web.json`, …).
3. Fertig. Du bekommst eine Adresse wie `https://zufall-name.netlify.app`.

Das ist sofort für jeden nutzbar. Daten bleiben auf dem Gerät.

**Nachteil:** die Adresse ist zufällig und bleibt nicht für immer. Für eine feste Adresse
nimm Weg B.

---

## Weg B – dauerhaft hosten (kostenlos, empfohlen)

Braucht: ein GitHub-Konto und ein Azure-Konto (beide kostenlos).

### B1. Code auf GitHub

1. Auf github.com ein **privates** Repository anlegen, z. B. `kineo`.
2. Im Projektordner:
   ```powershell
   git remote add origin https://github.com/<dein-name>/kineo.git
   git push -u origin main
   ```

### B2. Azure Static Web App anlegen

1. Im Azure-Portal: **Create a resource** → **Static Web App**.
2. **Deployment source** → **Other** (nicht GitHub, sonst legt Azure eigene Workflows an).
3. Nach dem Anlegen: **Manage deployment token** → Token kopieren.
4. Auf GitHub: **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `AZURE_STATIC_WEB_APPS_API_TOKEN`
   - Wert: der kopierte Token
5. Optional, für schöne Vorschau beim Teilen:
   **Settings → Secrets and variables → Actions → Variables → New repository variable**
   - Name: `KINEO_PUBLIC_URL`
   - Wert: deine Adresse mit Schrägstrich am Ende, z. B. `https://kineo.example.org/`

### B3. Aktivieren

Ab jetzt läuft bei jedem Push auf `main` automatisch:

Prüfen (Typen, Lint, QA) → Bauen → **Veröffentlichen**.

Die Adresse steht im Azure-Portal unter **Static Web App → URL**.

> Kosten: Static Web Apps ist in der Free-Stufe für eine private Nutzung ausreichend.
> Caching/HTTPS/Header sind schon im Paket (`staticwebapp.config.json`).

---

## Weg C – in den Google Play Store (Android)

Das braucht ein Google-Play-Konto (einmalig 25 USD) und den Bubblewrap-Weg.
Vorlage mit allen Schritten: **`tools/store/README.md`**. Kurzfassung:

1. **Voraussetzung:** Die Seite ist auf einer eigenen **HTTPS-Adresse** erreichbar (Weg B).
2. Bubblewrap installieren (einmalig):
   ```powershell
   npm i -g @bubblewrap/cli
   ```
3. Aus deiner Adresse das Android-Paket erzeugen:
   ```powershell
   bubblewrap init --manifest https://<deine-adresse>/manifest.webmanifest
   ```
   Bei „Application ID" z. B. `org.deinname.kineo` eintragen. Der Signaturschlüssel
   wird erzeugt – **aufbewahren**, ohne ihn kannst du die App nicht aktualisieren.
4. Bauen: `bubblewrap build` → fertige `app-release-signed.aab` + eine Fingerabdruck-Zeile.
5. **Wichtig:** Die Fingerabdrücke in `public/assetlinks.json` eintragen und unter
   `https://<deine-adresse>/.well-known/assetlinks.json` erreichbar machen
   (Vorlage: `tools/store/assetlinks.template.json`).
   Fehlt die Datei, öffnet sich die App nur in einer Browserleiste statt „echt" –
   sie funktioniert, sieht aber weniger nach App aus.
6. In der Play Console: App anlegen, `.aab` hochladen, Datenschutz-URL nennen,
   Data-Safety-Formular ausfüllen, Screenshots (Handy + Tablet) und das 512er-Icon
   (`public/icon-maskable-512.png`) hochladen.

**Was die Prüfung erleichtert:** Kineo ist eine echte App (eigene Inhalte, offline,
Fortschritt, Programme, Erinnerungen) – kein Website-Klon. Genau das im
Store-Text erwähnen.

---

## Weg D – iPhone / App Store

Braucht **macOS mit Xcode** und das Apple Developer Program (99 €/Jahr).

Kurz: Capacitor-Hülle bauen (`npx cap init …`), in Xcode signieren, hochladen.
Schritt für Schritt: **`tools/store/README.md`**, Abschnitt B.

**Ehrliche Warnung:** Apple lehnt reine Website-Hüllen ab (Guideline 4.2). Kineos
Offline-Funktion, Erinnerungen und Verlauf sind die Argumente – eine Garantie ist es nicht.
Der einfachste Weg auf dem iPhone ist: Seite im Safari öffnen → **Teilen → Zum Home-Bildschirm**.
Das ist dieselbe App, ohne Store.

---

## Vorher ausfüllen (10 Minuten, einmalig)

Datei `public/kineo-web.json` – dann neu bauen (`npm run build:web`):

```json
{
  "publisher": {
    "name": "Vorname Nachname",
    "address": "Straße Nr, PLZ Ort",
    "email": "kontakt@example.org"
  }
}
```

- `publisher` ist Pflicht für eine öffentliche Seite (Impressum). Leer = der Bereich
  „Bereit zum Hosten" meldet es.
- `clientId` darf leer bleiben (dann läuft alles lokal auf dem Gerät, ohne Anmeldung).
- `providers` (Strava) und `licence` nur, wenn du sie brauchst.

**Selbst prüfen:** In der App → **Profil → „Bereit zum Hosten"**. Es zeigt dir in
Klartext, was noch fehlt (Impressum, HTTPS, Adresse …).

---

## Was du nicht brauchst

- keinen Server, keine Datenbank, keine Domain (für Weg A).
- keine Nutzerverwaltung – Kineo speichert alles auf dem Gerät.
- kein Backend für den Sync – der läuft über die eigene OneDrive der Person (optional).

---

## Wenn etwas nicht geht

| Symptom | Lösung |
|---|---|
| Weiße Seite nach dem Hochladen | Du hast den Ordner statt seines Inhalts hochgeladen. `index.html` muss direkt in der obersten Ebene liegen. |
| „Bereit zum Hosten" sagt: Adresse fehlt | `KINEO_PUBLIC_URL` als Repository-Variable setzen und neu pushen. |
| Link-Vorschau ohne Bild | dasselbe – `KINEO_PUBLIC_URL` fehlt. |
| App startet, aber ohne Offline | Beim ersten Besuch muss der Service Worker laden – einmal neu laden. |
| Play Store zeigt Browserleiste | `assetlinks.json` fehlt oder hat den falschen Fingerabdruck. |
| `npm install` bricht ab | `npm install-scripts approve esbuild core-js` |

---

## Stand der Prüfungen (30.12.2026)

- `npm run check` (Typen, Lint, Web-Build): grün
- `npm run qa` (Fachprüfungen): **54 von 54 bestanden** (neu: Design-Tokens/Kontraste,
  Lesbarkeit/Breite, Sprach-Engine)
- `npm run test:e2e` (Playwright, echter Browser): **11 von 11** (Erststart, Pause, Studio,
  Fortschritt, Sprache, Offline, Profilwechsel, geteilter Inhalt, Workout-Layout auf
  Handy-Bildschirmen 390×844 und 360×640, Abschluss-Knopf sichtbar)

## Stimme (Runde 66)

Die Sprachansagen laufen standardmäßig über eine **neuronale Stimme im Gerät** (Piper,
60 MB Download auf Knopfdruck, danach offline). Die Gerätestimme bleibt als Rückfall.
Die Laufzeitdateien (28 MB) liegen mit im Paket (`/voice/`), die Stimm-Modelle nicht –
sie lädt der Browser beim Aktivieren. Wer sie selbst hosten will:
`node tools/voice-fetch-models.mjs` und `KINEO_VOICE_MODELS=1 npm run build:web`.
Details: `docs/66_Stimme.md`, native Hülle: `docs/67_Native_App_Plan.md`.
