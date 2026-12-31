# 52 · Blockaden gelöst und erste echte Prüfung (05.12.2026)

Bis hierher war alles geschrieben, aber **nichts ausgeführt**: die Shell der Umgebung antwortete
nicht und `node_modules` fehlte. Diese Runde hat beides gelöst, jeden Fehler behoben, der dabei
auftauchte, und die App erstmals wirklich gebaut und im Browser angesehen.

Stand: **`npm run check` grün · `npm run qa` 36/36 grün · Web- und Firmen-Build laufen · im Browser
angesehen.** Noch nicht veröffentlicht.

---

## 1. Die vier Blockaden (und wie sie dauerhaft weg sind)

| # | Blockade | Ursache | Lösung |
|---|---|---|---|
| 1 | Jeder Befehl lief in einen Timeout | Aufruf ohne `workdir` | Mit `workdir` auf das Projekt funktioniert die Shell. Kein Code-Problem. |
| 2 | `npm install` unvollständig (247 statt 507 Pakete) | npm 11 blockiert Install-Skripte (`allowScripts`) | `npm install-scripts approve esbuild core-js`. Ohne das fehlt die native esbuild-Binary und **jeder** Vite-Build scheitert. |
| 3 | Alle 34 QA-Skripte: `ERR_MODULE_NOT_FOUND` | Skripte sind für `bun` geschrieben (Importe ohne Endung, `@/`-Alias, `import.meta.env`) | `tools/qa-loader.mjs` + `tools/qa-register.mjs`: ergänzen Endung, lösen `@/` auf, stellen `import.meta.env` und eine minimale Browser-Attrappe bereit. **Keine** der 34 Dateien musste geändert werden. |
| 4 | Web-Build enthielt Microsoft-Code | `generated/` und `@microsoft/managed-apps/telemetry` werden dynamisch importiert; Vite legt dafür Chunks an (~270 kB) | Vite-Plugin `kineo-stub-generated` ersetzt beide im Web-Build durch `src/lib/generated-stub.ts`. |

### Warum die esbuild-Blockade die wichtigste war

`vite` braucht `esbuild` als Pflichtabhängigkeit. Dessen `postinstall` lädt die native Binary. Wird
das Skript blockiert, liegt das JS-Paket da, aber `esbuild` wirft beim Laden – und damit **jeder**
Build. Das ist keine Warnung, die man übersehen kann, sondern ein Totalausfall. Nach `approve` läuft
der Build in ~17 s.

**Nachhaltig:** Die Freigabe steht in `.npmrc`-Nähe (npm führt sie in der Lockfile-Metadatenliste).
Wer das Repo neu klont und `npm ci` ausführt, sollte die Freigabe erneut bestätigen. Siehe § 5.

---

## 2. Zwei echte Fehler, die dabei auffielen

### 2.1 Zerstörte Übersetzungsdatei (kritisch)
Beim Ergänzen des Imports für die neuen Texte hatte ich `src/i18n/ui-en.ts` komplett überschrieben –
3.433 Zeilen mit allen englischen Übersetzungen waren weg. `tsc` meldete sofort `TS1005`.
Über `git checkout` wiederhergestellt und **nur die eine Zeile** ergänzt (Import + Spread).
Das ist der Grund, warum die Prüfpflicht vor jedem Commit existiert.

### 2.2 Der Alias hat nicht gegriffen
Der erste Versuch, `generated/` zu ersetzen, nutzte `resolve.alias`. Vite vergleicht String-Aliasse
gegen den **Specifier** (`"../../generated"`), nicht gegen den aufgelösten Pfad – der Alias war
wirkungslos, die Chunks blieben. Ein Plugin mit `resolveId` (bekommt den aufgelösten Pfad) trifft
zuverlässig. Prüfbar über die Chunk-Größe.

---

## 3. Was jetzt nachweislich stimmt

### Builds

| Ausgabe | Größe JS | Microsoft-Code |
|---|---|---|
| Web (`npm run build:web`) | 3.680 kB | **keiner** (SDK-Marker und Player-URL entfernt) |
| Firma (`npm run build`) | +270 kB (`sdkChannel` + Connector-Chunk) | vorhanden, wie nötig |

Die Trennung ist damit nicht nur behauptet, sondern messbar: derselbe Code, zwei Pakete.

### Prüfungen

```
npm run typecheck   → 0 Fehler
npm run lint        → 0 Fehler (37 Hinweise, alle älter)
npm run build:web   → ok, Header installiert
npm run qa          → 36 von 36 bestanden
```

Neu darunter: `schema-check` (22), `hosting-check` (~40), `platform-check` (16) – die drei Prüfungen
dieser Runde laufen echt, nicht nur theoretisch.

### Im Browser (Chromium, gebauter Web-Stand auf `dist/`)

- Startseite lädt im **Web-Modus** (kein Microsoft-Zwang), Willkommens- und Erststart-Dialog wie entworfen.
- **Null Konsolenfehler.**
- Profil › „Bereit zum Hosten" zeigt live: *„1 zu erledigen · 2 von 7 in Ordnung"* – mit den richtigen
  Befunden (127.0.0.1, nur http, Impressum fehlt, Sync optional). Genau die Punkte, die vor einer
  Veröffentlichung zu klären sind.
- Englisch lässt sich umschalten (`Sections`, `Today`, `Progress`, `Good morning`).

---

## 4. Was noch offen ist

| # | Punkt | Wer |
|---|---|---|
| 1 | Englische Fassung der neuen Profil-Karten im Browser durchklicken (Texte sind im Wörterbuch, die Ansicht war nicht mehr geöffnet) | hier, kurz |
| 2 | `publisher` und ggf. `clientId` in `public/kineo-web.json` eintragen | du |
| 3 | Repo + Azure + Secret (docs/50 § 2) | du (Portal) |
| 4 | `KINEO_PUBLIC_URL` beim Build setzen (Link-Vorschau) | du/CI |
| 5 | Fotos für 187 Übungen (`docs/37`) | offen |

---

## 5. Für den nächsten frischen Klon

```bash
npm install
# Falls esbuild/korz-js blockiert werden (npm 11+):
npm install-scripts approve esbuild core-js

npm run check    # Typen + Lint + Web-Build
npm run qa       # 36 Fachprüfungen
```

Für die Abnahme im Browser ohne Deploy:

```bash
npm run build:web
node tools/serve-dist.mjs 4310     # http://127.0.0.1:4310
```

`tools/serve-dist.mjs` ist nur zum Prüfen da: liefert `dist/` aus, mit SPA-Fallback für Deep-Links.
