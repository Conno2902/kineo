# 53 · Verbindungen vollständig: SSO, Stufen, Ordnerwahl, Konfliktschutz (05.12.2026)

Ziel dieser Runde: Die Web-Ausgabe sollte im **vollen Funktionsumfang** arbeiten – Anmeldung,
Geräte-Sync, Kalender – und zwar bei **jedem** Nutzer, in jeder Umgebung, ohne Einrichtung durch
den Herausgeber.

Stand: **umgesetzt und geprüft.** `npm run check` grün (0 Fehler), `npm run qa` **37/37**,
Web-Paket ohne Microsoft-Reste, Auslieferung intakt.

---

## 1. Gremiumsergebnis: was die Aufgabenstellung korrigiert hat

Vier Befunde, gemessen am Code statt angenommen:

| # | Erwartung | Befund |
|---|---|---|
| 1 | „SharePoint wie im Original" | **SharePoint kommt im Code nicht vor.** Die Original-App nutzte Profil, OneDrive, Outlook-Kalender, Teams. Entschieden: kein SharePoint. |
| 2 | „Outlook, Teams, OneDrive laufen" | In der Web-Ausgabe waren Kalender und Teams **hart abgeschaltet** – nicht eingeschränkt, sondern nicht vorhanden. |
| 3 | „Fortschritt wird getrackt" | Der Sync schrieb per `PUT` **ohne eTag**. Zwei Geräte kurz hintereinander → ein Stand überschrieben. Das war das größte Risiko für Verlauf und Workouts. |
| 4 | „einfach einrichten" | Es gab keinen Weg, den Speicherort zu wählen; „Apps/Kineo" war fest. |

Dazu ein Detailfehler: Termine wurden mit hartem `UTC` geschrieben – außerhalb UTC standen sie
zur falschen Zeit.

### Die eine harte Grenze (recherchiert, nicht vermutet)
Refresh-Tokens für Single-Page-Apps haben bei Microsoft **feste 24 Stunden Laufzeit und sind nicht
verlängerbar** (Microsoft Learn, Stand 11/2025). Kein Code umgeht das. Entschieden (auf deine
Antwort): **SPA behalten** – etwa einmal pro Tag eine stille Erneuerung. Ein Broker (Azure Function,
90 Tage, MFA) bleibt der Weg, falls das im Alltag stört.

---

## 2. Was gebaut wurde

### 2.1 Gestufte Zugriffsrechte (`lib/access-scopes.ts`)
Drei Stufen statt eines Sammelrechts. Jeder willigt nur ein, was er nutzt:

| Stufe | Scopes | Wofür |
|---|---|---|
| `basis` (immer) | `openid profile offline_access User.Read Files.ReadWrite.AppFolder` | Begrüßung + eigener Kineo-Ordner |
| `kalender` | `Calendars.ReadWrite` | Pausen in freie Zeiten, Termin mit Erinnerung |
| `ordner` | `Files.ReadWrite` | **eigener** Speicherordner statt App-Ordner |

Microsoft-Regel, die das trägt: Ein Zustimmungsdialog kommt nur, wenn ein Scope **hinzukommt**.
Wer den Kalender später einschaltet, sieht einen kurzen Dialog – keine zweite Anmeldung.

Die App erklärt jede Stufe in Klartext, inklusive dessen, was sie **nicht** tut
(„Liest nur Beginn, Ende, Frei/Gebucht – Betreff und Inhalte werden verworfen").

### 2.2 Speicherort wählbar (`lib/storage-location.ts`)
Im Verbindungsdialog: **Kineo-Ordner** (eng, empfohlen) oder **eigener Ordner** mit Pfadeingabe.
Die Wahl liegt auf dem Gerät und bleibt. `normalizePath` weist ab: leere Angabe, Wurzel,
`..`-Ausbrüche, Windows-Pfade, URLs, Dateinamen. Wird der Ordner gewechselt, gilt das als neuer
Ort – es wird nicht gemischt.

### 2.3 Konfliktschutz beim Sync (`lib/graph-storage.ts`)
Lesen holt den **eTag** mit. Schreiben setzt `If-Match`. Antwortet Graph mit **412**, hat ein anderes
Gerät zwischenzeitlich geschrieben: `pushDoc` meldet `conflict: true`, **nichts wird
überschrieben**. `home.tsx` liest dann neu, führt zusammen und schreibt erneut (bis zu drei
Anläufe, mit kurzer Pause).

Das ist der Unterschied zwischen „Fortschritt geht manchmal verloren" und „nie".

### 2.4 Kalender in der Web-Ausgabe (`lib/calendar-web.ts`)
Graph `/me/calendarView` mit `Prefer: outlook.timezone` → Zeiten kommen in der Zone der Person.
Angefordert werden nur `start,end,showAs,isAllDay,responseStatus`. Termine werden mit
**echter Zeitzone** geschrieben statt UTC.

`outlook-calendar.ts` ist jetzt ein **Interface mit zwei Backends**: Die Ansichten
(Planer, Tagesplan, Studio-Termin) blieben unverändert, weil die Weiche innen liegt.

### 2.5 Teams ersetzt, ehrlich statt breit
Eine Nachricht „als du selbst" zu senden bräuchte `Chat.ReadWrite`. Für eine Pausen-App ist das
nicht zu rechtfertigen. In der Web-Ausgabe übernimmt stattdessen der **Kalender-Termin mit
Erinnerung** (in der Outlook-App sichtbar) plus PWA-Hinweis. Die Firmen-Ausgabe behält Teams.

---

## 3. Geprüft

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | 0 Fehler |
| `npm run lint` | 0 Fehler (37 ältere Hinweise) |
| `npm run build:web` | grün, Header + Link-Vorschau installiert |
| `npm run qa` | **37 von 37** (neu: `access-check.ts`) |
| Web-Paket auf Microsoft-Reste | keine (SDK, Player-URL) |
| Auslieferung (`dist/`) | index.html + Einstiegs-Bundle 1967 kB, HTTP 200 |

`qa/access-check.ts` prüft 60+ Fälle: Scope-Bau ohne Dubletten, stabile Reihenfolge,
Erkennung erteilter Stufen, Dialogbedarf, Pfad-Normalisierung inklusive aller Ablehnungen,
Stufen-Zuordnung des Speicherorts, Ortszeit-Parsing (Regression gegen den UTC-Fehler),
Blockier-Regeln für Termine.

---

## 4. Was du einmalig einrichten musst

Damit Anmeldung und Kalender funktionieren, braucht es **eine** App-Registrierung (kostenlos):

1. Entra-Portal → App-Registrierungen → **Neue Registrierung**
   - Kontotyp: **Konten in einem beliebigen Organisationsverzeichnis und persönliche Microsoft-Konten**
     (damit „jeder" sich anmelden kann)
   - Plattform: **Single-Page-Anwendung**, Umleitungs-URI = deine Adresse **mit** abschließendem `/`
2. **API-Berechtigungen** (delegiert): `User.Read`, `Files.ReadWrite.AppFolder`, `Calendars.ReadWrite`,
   `Files.ReadWrite` — die letzten beiden nur, wenn du Kalender bzw. freie Ordnerwahl willst.
3. Client-ID in `public/kineo-web.json` eintragen (`clientId`), neu bauen, veröffentlichen.

Ohne `clientId` läuft die App vollständig – nur ohne Abgleich und Kalender.

**Wichtig für fremde Firmen:** Wenn ein Arbeitskonto „Zustimmung erforderlich" meldet, ist das eine
Richtlinie des jeweiligen Tenants, keine Fehlfunktion. Private Microsoft-Konten funktionieren immer.

---

## 5. Offen (bewusst)

| Punkt | Grund |
|---|---|
| Broker für 90-Tage-Anmeldung | Deine Entscheidung: erst SPA, nach echtem Test neu bewerten |
| SharePoint | Laut Code nicht Teil der App |
| Teams-Nachricht in der Web-Ausgabe | Bräuchte `Chat.ReadWrite` – Ersatz ist der Kalender-Termin |
| Echtes Durchklicken des neuen Dialogs im Browser | playwright-cli lief in Timeout; Rendering und Auslieferung sind geprüft, der Dialog braucht einen Klick-Test bei dir |

**Erster Test bei dir:** `npm run dev:web`, dann Profil → „Smartphone & Verbindungen" → verbinden.
Der Dialog zeigt jetzt beide Speicherorte. Nach der Anmeldung prüfen, ob `Apps/Kineo/kineo-sync.json`
in deiner OneDrive erscheint.
