# 51 · Welle 16 – Hosten und Teilen (05.12.2026)

**Ergebnis in einem Satz:** Kineo ist jetzt so aufgesetzt, dass es veröffentlicht, von anderen
genutzt und über Monate weiterentwickelt werden kann – ohne Microsoft-Umgebung und ohne dass
gespeicherte Daten beim Aktualisieren kaputtgehen.

Stand: lokal, **nicht veröffentlicht**. Der Vorgänger war Welle 15 (Facelift, `docs/49`).

---

## 1. Gremium: was fehlte für „hosten, nutzen, teilen"

Neun Perspektiven, jede mit einer konkreten Frage an den Code:

| # | Rolle | Frage | Befund |
|---|---|---|---|
| 1 | Betrieb / Hosting | Läuft ein Build ohne Microsoft-Umgebung? | Ja, seit Welle 15a (`build:web`), aber der erste Eindruck beim Teilen fehlte. |
| 2 | Erstkontakt | Was sieht jemand, dem ich den Link schicke? | Nur ein Titel, keine Vorschau. **Lücke.** |
| 3 | Vertrauen | Sieht man vor dem Veröffentlichen, ob alles eingerichtet ist? | Nein, nur über diese Doku. **Lücke.** |
| 4 | Langlebigkeit | Was passiert mit Daten beim nächsten Update? | Kein Schema, kein Migrationsweg. **Risiko.** |
| 5 | Datenschutz | Sammelt der Betrieb irgendwo Nutzerdaten? | Nein, kein Backend. Bleibt so. |
| 6 | Auffindbarkeit | Sollen Suchmaschinen die Seite finden? | Nicht gesteuert. **Lücke.** |
| 7 | Recht | Sind Impressum/Datenschutz im App-Text schlüssig? | Vorhanden, aber ohne Prüfung, ob Angaben hinterlegt sind. **Lücke.** |
| 8 | Weiterentwicklung | Weiß der nächste Agent/Entwickler, was er darf? | `AGENTS.md` beschrieb die alte Managed-Apps-Welt. **Korrigiert.** |
| 9 | Nutzer ohne Konto | Droht Datenverlust? | Browser darf Speicher löschen; Erinnerung existiert, ist aber versteckt. Sichtbarer gemacht. |

**Beschluss:** drei Wellen – A (Teilen/Auffindbarkeit + Datenhaltung), B (Selbsttest + Doku),
C (Prüfungen + Doku-Abschluss). Kein Backend, keine Konten-Pflicht: das bleibt die bewusste Entscheidung.

---

## 2. Welle A – Teilen und Auffindbarkeit

### 2.1 Link-Vorschau
`index.html` trug nur `<title>` und `description`. Beim Teilen über WhatsApp, Teams, Outlook oder
LinkedIn erschien dadurch kein Bild und kein Text. Ergänzt: Open Graph und Twitter-Card
(`og:type`, `og:title`, `og:description`, `og:image`, `og:locale`, `twitter:card` …).

Absolute Adressen braucht das Protokoll – ein Build kennt seine Domain aber nicht. Deshalb steht im
HTML der Platzhalter `__KINEO_URL__`, den `tools/postbuild-web.ts` beim Web-Build ersetzt:

```bash
KINEO_PUBLIC_URL=https://kineo.example.org/ npm run build:web
```

Ohne die Variable bleibt `kineo.invalid` stehen – absichtlich sichtbar, und der Build gibt einen
Hinweis aus, statt eine falsche Adresse vorzutäuschen.

### 2.2 robots.txt
Neu: `public/robots.txt`. Erlaubt die Startseite, nimmt `kineo-web.json` aus dem Index (die
Client-ID ist kein Geheimnis, muss aber nicht im Suchindex stehen).

### 2.3 Datenschema
Der gespeicherte Stand war unversioniert. Ein Update, das ein Feld ergänzt, hätte bei alten Ständen
entweder ein halb initialisiertes Dokument erzeugt oder – schlimmer – beim Zurückschreiben Daten
verloren. Neu: `src/lib/schema.ts`.

- `SCHEMA` (aktuell 2) und `MIGRATIONS` (rein, idempotent, nur vorwärts).
- `migrateStored()` legt den Standardstand darunter, wendet die Schritte an und meldet, ob sich etwas
  geändert hat.
- Ein Stand aus einer **neueren** Fassung wird gelesen, aber nie zurückgeschrieben (`shouldPersist`).
  Damit kann ein alter Tab keinen neuen Stand überschreiben.
- Die Migration 1 → 2 füllt unvollständige Felder der Erinnerungen und des Mittagsfensters. Diese
  Lücke war real: frühere Stände konnten `reminders` ohne `mode` enthalten.

Angebunden an zwei Stellen: beim Lesen in `useStore()` und beim Zusammenführen im Geräte-Sync
(der Stand aus der OneDrive kommt aus einer anderen App-Version).

---

## 3. Welle B – Selbsttest und Teilen in der App

### 3.1 „Bereit zum Hosten" (Profil)
Sieben Prüfungen, sichtbar ohne Entwicklerwerkzeuge (`src/lib/hosting-readiness.ts`,
`src/components/hosting-readiness.tsx`):

| Prüfung | Was sie beantwortet |
|---|---|
| Öffentliche Adresse | echte Domain oder noch localhost/Platzhalter |
| Verschlüsselte Verbindung | HTTPS aktiv |
| Impressum und Kontakt | Name, Anschrift, E-Mail hinterlegt |
| Geräte-Sync (optional) | Client-ID vorhanden – ausdrücklich **nicht** Pflicht |
| Einstellungsdatei | `kineo-web.json` erreichbar |
| Pfad der Veröffentlichung | Build-Basis passt zum Unterordner |
| Dauerhafter Speicher | Browser hat zugesagt, Daten zu behalten |

Die Prüflogik ist rein und ohne Browser testbar (`qa/hosting-check.ts`). Jeder offene Punkt nennt
den nächsten Schritt im Klartext – dieselben Sätze wie in `docs/50`, damit Doku und App nicht
auseinanderlaufen.

### 3.2 Weitergeben
Neue Karte im Profil (nur Web-Ausgabe): teilt Link **und** Begleittext über die Teilen-Funktion des
Geräts, sonst in die Zwischenablage. Vorher gab es nur „Link kopieren" ohne Erklärung, was die
andere Person erwartet.

---

## 4. Welle C – Prüfungen

Neu:

- `qa/schema-check.ts` (22 Prüfungen): alter Stand wird gehoben, Daten bleiben, Werte gewinnen gegen
  Standardwerte, Idempotenz, neuerer Stand wird nicht überschrieben, leerer Stand ergibt Standard.
- `qa/hosting-check.ts` (37 Prüfungen): jede Regel einzeln, vollständige und unfertige
  Veröffentlichung, jeder offene Punkt hat einen Hinweis.
- `qa/platform-check.ts` (16 Prüfungen): Microsoft-Domänen, `webRoot`, **kein** statischer
  Microsoft-Import in `src/`, Build-Trennung in `package.json`/`.env.web`.
- `qa/i18n-check.ts` erweitert: die Texte des Selbsttests kommen aus dem Modul selbst, damit jede
  angezeigte Zeile geprüft wird.
- `qa/run-all.ts`: führt alle Skripte aus (`npm run qa`).

---

## 5. Was bewusst nicht gemacht wurde

| Nicht gemacht | Grund |
|---|---|
| Eigenes Backend / Konten jenseits von Microsoft | Entscheidung dieser Runde: kein Server, der Nutzerdaten hält. Geräte-Sync läuft über das eigene OneDrive. |
| Analytik, Tracking, Werbung | Datenschutz: keine Einwilligung nötig, weil nichts erhoben wird. Bleibt so. |
| Pflicht-Anmeldung | Die App ist ohne Konto vollständig nutzbar; das ist der Kern der Web-Ausgabe. |
| Automatische Löschung inaktiver Daten | Ohne Server nichts zu löschen. Der Export/Löschen-Weg in der App genügt. |
| Weitere Inhalte/Fotos | Fachlich offen (`docs/37`), nicht Teil dieser Runde. |

---

## 6. Prüfungen

| Prüfung | Stand |
|---|---|
| `npm run typecheck`, `lint`, `build:web` | **offen** – die Shell dieser Umgebung antwortet nicht, `node_modules` fehlt |
| `qa/schema-check.ts` | geschrieben, 22 Prüfungen |
| `qa/hosting-check.ts` | geschrieben, 37 Prüfungen |
| `qa/platform-check.ts` | geschrieben, 16 Prüfungen |
| `qa/i18n-check.ts` | erweitert |

Beim ersten lokalen Start zuerst `npm run typecheck`. Erwartbare Restpunkte sind Typfehler an den
Stellen, an denen die neuen Module an `home.tsx` hängen (Store-Typ, i18n-Schlüssel).

---

## 7. Nächste Schritte

1. `npm install`, `npm run check`, `npm run qa` – Fehler beheben, die sich erst dort zeigen.
2. `docs/50` § 2 abarbeiten (Repo, Azure, Secret) und veröffentlichen.
3. `publisher` und `KINEO_PUBLIC_URL` setzen, dann einmal von einem fremden Gerät aus öffnen und den
   Link in einer Nachricht teilen – das ist der eigentliche Test.
4. Danach zurück zu den Fachthemen aus `docs/37` (Fotos, Assistent).
