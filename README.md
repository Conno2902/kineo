# Kineo

Kurze Bewegungspausen für den Arbeitstag und Workouts fürs Studio.

> **Schnellstart:** **[ANLEITUNG.md](ANLEITUNG.md)** – hosten und in den Store (dummy-freundlich).
> **Mehr Details:** **[ZUGRIFF.md](ZUGRIFF.md)** – lokal ansehen, Paket veröffentlichen, an andere geben.

React 19 + TypeScript + Vite 7, als PWA installierbar, ohne Backend. Alle Daten bleiben auf dem Gerät;
wer will, gleicht sie über das **eigene** Microsoft-Konto zwischen Geräten ab (Datei `kineo-sync.json`
im eigenen OneDrive-App-Ordner). Es gibt keinen Server, der Nutzerdaten speichert.

## Zwei Ausgaben aus einem Code

| Ausgabe | Bauen mit | Plattform | Microsoft-Funktionen |
|---|---|---|---|
| **Web** (öffentlich) | `npm run build:web` | Azure Static Web Apps, Netlify, eigener Webspace | keine – Geräte-Sync über das eigene Microsoft-Konto (optional) |
| **Firma** (intern) | `npm run build` | Microsoft-Player / Power Platform | Outlook, Teams, OneDrive for Business, Profilname |

Die Ausgabe wird zur **Build-Zeit** entschieden (`VITE_KINEO_PLATFORM`, siehe `.env.web`) und lässt sich
in der Firmen-Ausgabe zum Testen mit `?plattform=web` bzw. `?plattform=firma` umschalten
(siehe `src/lib/platform.ts`).

## Entwicklung

```bash
npm install          # einmalig
npm run dev          # Dev-Server (erkennt die Ausgabe am Hostnamen)
npm run dev:web      # Dev-Server, Web-Ausgabe erzwungen
```

| Script | Zweck |
|---|---|
| `npm run dev` | Dev-Server; lokal → Web-Ausgabe, in der BeMind-Vorschau → Firmen-Ausgabe |
| `npm run dev:web` | Dev-Server im Web-Modus (`--mode web`, lädt `.env.web`) |
| `npm run typecheck` | TypeScript prüfen |
| `npm run lint` | ESLint |
| `npm run build:web` | Typprüfung + Web-Build nach `dist/` (inkl. Sicherheits-Header) |
| `npm run build` | Firmen-Build (für den Microsoft-Player) |
| `npm run check` | Typen + Lint + Web-Build – die Prüfung vor jedem Commit |
| `npm run qa` | alle Fachprüfungen aus `qa/` |
| `npm run test:e2e` | Browser-Tests (Playwright) gegen die gebaute Web-Ausgabe |
| `npm run preview` | gebauten Stand lokal ansehen |

## Struktur

```
src/
  App.tsx        Provider + Router (Basename aus der Build-Basis)
  main.tsx       Einstieg
  routes.tsx     Routen + Navigationsangaben
  index.css      Tailwind v4 + Design-Tokens
  pages/         Seiten (home = der gesamte Ablauf)
  components/    Bausteine; components/ui = shadcn
  lib/           Fachlogik, Plattform-Schicht, Sync, M365
  data/          Übungen, Programme, Wissen
  i18n/          Deutsch im Quelltext, Englisch als Wörterbuch
generated/       typisierter M365-Connector-Client (nur Firmen-Ausgabe, nicht bearbeiten)
public/          statische Dateien + Hosting-Konfiguration
docs/            Konzept- und Rundenprotokolle
qa/              automatisierte Prüfskripte
.github/         CI: verify.yml (jeder Push), deploy-web.yml (main)
```

## Hosting

Anleitung Schritt für Schritt: **[docs/50_Hosting_eigenstaendig.md](docs/50_Hosting_eigenstaendig.md)**

Kurz: `npm run build:web` erzeugt `dist/`. Diesen Ordner veröffentlichen. `dist/staticwebapp.config.json`
setzt die Sicherheits-Header (strenge CSP, kein Einbetten in fremde Seiten) und leitet unbekannte Pfade
auf `index.html` um. CI macht genau das automatisch, sobald `AZURE_STATIC_WEB_APPS_API_TOKEN` als
Repository-Secret gesetzt ist.

## Vor einer Veröffentlichung

In der App gibt es dafür einen Selbsttest, ohne Entwicklerwerkzeuge: **Profil › Bereit zum Hosten**
(nur in der Web-Ausgabe). Er prüft Adresse, HTTPS, Impressum, Anmeldung, Einstellungsdatei,
Pfad und dauerhaften Speicher – und sagt zu jedem offenen Punkt, was zu tun ist.

Zusätzlich vorab prüfen:

- `public/kineo-web.json` ausfüllen: `clientId` (App-Registrierung für den optionalen Geräte-Sync),
  `authority` (`common` oder `consumers`) und `publisher` (Impressum/Kontakt).
  Ohne `clientId` läuft die App vollständig ohne Konto, nur auf dem Gerät.
- `KINEO_PUBLIC_URL` beim Bauen setzen, damit geteilte Links eine korrekte Vorschau zeigen.
- Rechtliche Punkte sind im App-Bereich „Rechtliches" beschrieben und in
  `docs/30_Verbreitung_Konzept.md` § 5 aufgeführt – vor einem öffentlichen Start zu klären.

## Dokumentation

- `AGENTS.md` – verbindliche Arbeitsanweisung für KI-Agenten in diesem Repo
- `docs/50_Hosting_eigenstaendig.md` – Veröffentlichen, Domain, Betrieb, Updates
- `docs/51_Welle16_Hosten_und_Teilen.md` – was in dieser Runde gebaut wurde
- `docs/37_Alle_offenen_Punkte.md` – offene fachliche Punkte
- `docs/49_Facelift_Ruhige_Energie.md` – der Gestaltungsstand (Welle 15)
