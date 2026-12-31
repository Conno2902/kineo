# 57 – Gremium: vollständig autonome App, eigenständiger Launcher, Store-Reife

Stand 26.12.2026. Diese Datei ist die Bewertung eines simulierten Expertengremiums
(Produkt, Frontend-Architektur, PWA/Plattform, Mobile/Store, Security/Privacy, Recht),
geordnet nach Wirkung und Aufwand. Jedes Mitglied hat die gemessenen Fakten des Projekts
gesehen; „Fakt" heißt: im Repo/gebauten Paket nachgeprüft.

## 0. Leitplanken (bindend)

1. **Kein Backend, keine Nutzerdaten auf fremden Servern** – bleiben. Die App läuft autonom.
2. **Keine Microsoft-Abhängigkeit im Web-Build** – `IS_WEB`-Weiche und dynamic import bleiben.
3. **LOCKED-Dateien** (`src/main.tsx`, `src/App.tsx`, `generated/`) bleiben unangetastet.
4. **Pflichtprüfungen** vor jedem Abschluss: `npm run check`, `npm run qa`.
5. **Kosten/Werkzeuge**: kein Apple-Gerät, kein Android-SDK, kein Java auf dieser Maschine
   (geprüft: `xcodebuild`, `adb`, `gradle`, `java` fehlen; `ANDROID_HOME` leer).

## 1. Gremium-Befund: Was „vollständig autonom" heute bedeutet

| Fähigkeit | Stand | Bewertung |
|---|---|---|
| Start ohne Netz | **ja** – Service Worker (Hülle 75 Dateien), Übungsbilder 896 nachgeladen, im Browser getestet | erfüllt |
| Update ohne Neuinstallation | **ja** – neuer Worker wartet, Hinweis „Neue Fassung ist bereit", erst Klick übernimmt (getestet: `waiting:false`, alter Cache gelöscht) | erfüllt |
| Launcher auf dem Gerät | **ja** – installierbare PWA (Manifest + Icons + `display: standalone`), Hinweis „Kineo als App installieren" auch am Desktop, jetzt mit 3 Verknüpfungen (`?pause=3`, `?tab=tr-start`, `?tab=fortschritt`) | erfüllt, s. Risiko R1 |
| Eigener Launcher-Eintrag ohne Browser-Hülle (Store-App) | **nein** – kein TWA/Capacitor-Paket | offen, s. §4 |
| Datenhoheit | ja – alles lokal, optional eigener OneDrive-Ordner | erfüllt |
| Erinnerungen bei geschlossenem Browser | nein – braucht Push-Server; bewusste Entscheidung | Grenze, dokumentiert |
| Offline-Installation ohne vorherigen Online-Besuch | nein – Install braucht Hülle vom Server | Grenze, s. R2 |

## 2. Risiken (nach Schwere geordnet)

- **R1 – Installierbarkeit am Desktop**: Der Installationshinweis war auf `isMobile()`
  begrenzt (behoben). Chrome/Edge zeigen „Installieren" jetzt auch am Rechner; Safari am
  Mac bietet „Zum Dock hinzufügen".
- **R2 – Offline-Installation**: Ohne ersten Online-Besuch gibt es keine Hülle. Akzeptabel
  für eine Web-App; für eine Store-App liefert der Store die Hülle mit.
- **R3 – `publisher` leer**: Impressum fehlt in `public/kineo-web.json` → Selbsttest „zu
  erledigen", öffentliche Seite rechtlich nicht sauber. **Blockiert Veröffentlichung.**
- **R4 – `KINEO_PUBLIC_URL` nicht gesetzt**: `dist/index.html` trägt `https://kineo.invalid/`
  in `og:url`/`og:image` → geteilte Links ohne Vorschau. In CI als Variable vorgesehen.
- **R5 – kein GitHub-Remote / Deployment-Token**: Workflows können nicht laufen; `git remote`
  zeigt noch auf das Power-Platform-Repo.
- **R6 – Update-Worker + alte Sitzung**: Behoben durch „warten statt sofort übernehmen";
  eine laufende Sitzung behält ihre Dateien. Getestet.
- **R7 – Cache-Größe**: 896 Bilder ≈ 16 MB. `cacheMediaForOffline` überspringt den
  Datensparmodus; ein voller Speicher bricht nur das Nachladen ab, nicht die App.
- **R8 – `clientId` leer**: kein Geräte-Sync (nur Komfort, kein Fehler).

## 3. Architektur: „voll und dynamisch ausgebaut"

| Punkt | Befund | Empfehlung | Aufwand |
|---|---|---|---|
| Hauptchunk 1,95 MB (652 kB gzip) | Ursache: `src/i18n/ui-en.ts` (294 kB, 3.389 Einträge) + `home.tsx` mit 124 Importen | `ui-en` in eine **dynamisch geladene** Tabelle auslagern (nur bei Sprache „en" laden); `t()` bleibt synchron, indem die Tabelle beim Sprachwechsel vorab geladen wird | mittel (Lade-Gate in LOCKED `main.tsx` beachten) |
| `home.tsx` ≈ 4.170 Zeilen | monolithisch; 124 Importe | in Bereiche schneiden (Büro-Player, Studio, Profil, Fortschritt) – **risikoreich** ohne Browser-Tests | hoch |
| studio-check Test-Bewegung | `qa/photo-motion.json` deckt nur Büro ab | Studio-Bewegungsgate als QA übernehmen (Werte liegen vor) | klein |
| Offline-Cache-Abdeckung | 896 Bilder + 75 Hülle | zusätzlich `kineo-web.json` offline mit Standardwerten – bereits so | erledigt |
| `manifest.screenshots` | leer | Screenshots erst mit echtem Inhalt (Store braucht sie) | klein, nachlaunig |

Der Gremium-Beschluss: **zuerst Store-Reife und Rechtssicherheit**, danach der i18n-Split,
zuletzt der `home.tsx`-Schnitt. Grund: Der Schnitt bringt Bytes, die Rechtstexte bringen
Zulässigkeit; ohne sie darf die App nicht öffentlich laufen.

## 4. Store-Reife (Android zuerst, iOS danach)

**Google Play (Android) – realistischer erster Weg:**
1. TWA-Hülle (Bubblewrap) um die gehostete PWA, `/.well-known/assetlinks.json` mit dem
   SHA-256-Fingerabdruck auf der Domain.
2. Play-Console-Konto (25 USD einmalig), Datenschutz-URL, Data-Safety-Formular, Screenshots,
   512er-Icon (vorhanden: `icon-maskable-512.png`).
3. Kein Java/SDK auf dieser Maschine → Bubblewrap läuft nur mit Node (vorhanden), Build im
   CI oder auf einem Rechner mit Android-Werkzeugen.
4. Aufwand: ca. halber Tag + Prüfung; keine Apple-Hardware nötig.

**Apple App Store (iOS) – nur mit Hardware:**
1. Capacitor-Hülle + `ios/`-Projekt, Build mit macOS/Xcode, Apple Developer Program 99 €/Jahr.
2. Guideline 4.2 („Minimum Functionality") bleibt ein Risiko; Argumentation: Offline-Betrieb,
   Erinnerungen, Fortschritt, Programme, Jahrelandschaft.
3. Privacy Nutrition Labels: Gesundheitsdaten (Gewicht, Taille, Ruhepuls) angeben.
4. Ohne Apple-Gerät nicht machbar – iOS bleibt bis dahin installierte PWA.

## 5. Was das Gremium ausdrücklich NICHT empfiehlt

- Eigenen Push-Server nur für Erinnerungen (bricht die Grundentscheidung).
- `home.tsx`-Schnitt „auf Vorrat" ohne Browser-Regressionstest.
- Store-Einreichung, bevor `publisher` und Rechtstexte stehen.
- Screenshots/Fake-Daten für den Store (die App zeigt echte Inhalte).

## 6. Umsetzungsstand (iterativ, 26.12.2026)

- erledigt: Offline-Cache, Update-Hinweis (wartender Worker + „Neu laden"), Launcher-Verknüpfungen,
  Tab-Deeplink, Desktop-Installationshinweis, iOS-Meta, Manifest-Felder, `launch_handler`,
  Launcher-QA, Update-QA-Regel, **Studio-Bewegungsgate in QA** (`qa/photo-motion-gym.json`,
  310 Paare, 0 ohne Bewegung), Store-Vorlagen unter `tools/store/`.
- offen (Blockaden): `publisher`, `KINEO_PUBLIC_URL`, GitHub-Remote/Token, Rechtstexte.
- offen (Architektur): i18n-Split, `home.tsx`-Schnitt.
- offen (Store): TWA/Capacitor-Paket, Store-Konten – brauchen Konten/Hardware/Freigaben.

## 7. Nächste Schritte in Reihenfolge

1. `publisher` in `public/kineo-web.json` eintragen (Impressum) – Blockade für alles Öffentliche.
2. GitHub-Repo + `AZURE_STATIC_WEB_APPS_API_TOKEN` + `vars.KINEO_PUBLIC_URL` setzen, `main` pushen.
3. Rechtstexte finalisieren (docs/30 §5), Datenschutz-URL aufsetzen.
4. TWA-Hülle nach `tools/store/README.md` (Android zuerst) – halber Tag + Prüfung.
5. i18n-Split: `ui-en.ts` nur bei Sprache „en" laden (Chunk 1,95 MB → deutlich kleiner).
6. `home.tsx` schrittweise in Bereiche schneiden, jeweils mit Browser-Gegenprobe.
7. iOS-Capacitor nur mit Apple-Hardware/Budget.
