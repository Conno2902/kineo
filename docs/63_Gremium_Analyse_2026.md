# 63 – Gremium: Ganzheitliche Analyse, Gaps und Optimierungen (Stand 29.12.2026)

Fortsetzung von `docs/60`–`62`. Sechs Expertisen (Produkt, UX/UI, Architektur, Plattform/Store,
Datenschutz/Recht, Qualität) über den Stand **15.2.0**. Jede Aussage ist im Repo/Paket geprüft;
Recherche-Stand der Plattformfakten ist 29.12.2026.

## 1. Bestandsaufnahme (gemessen)

| Kennzahl | Wert |
|---|---|
| Umfang | 138 Büro-, 310 Studio-Übungen (alle Fotopaar), 7 Programme, 151 Komponenten, 107 `lib`-Module |
| Hauptchunk | `index-*.js` **2.012 kB / 649 kB gzip**; `training-tab` 553 kB, `three` 542 kB, `assistant-panel` 232 kB |
| CSS | 346 kB (deutlich zu groß für eine App; Ursache: gewachsene Tokens + Utility-Klassen) |
| i18n | 25 Dateien, 568 kB, davon `ui-en.ts` 303 kB; **wird immer geladen** (auch für deutsche Nutzer) |
| `home.tsx` | 4.275 Zeilen, 130+ Importe |
| Speicher | 27 `localStorage`-Schlüssel, **kein IndexedDB**, keine CRDT-Schicht |
| Tests | 46 QA-Skripte, **keine** Unit-/E2E-Tests (kein Vitest/Playwright im Projekt) |
| A11y | 415 `focus-visible:`, 341 `aria-label=`, 258 große Touch-Ziele; **0** Kontrast-/Zielgrößen-Checks in QA |
| Manifest | `id`, `display_override`, `launch_handler`, 3 Shortcuts, maskable Icon; **keine** `screenshots`, kein `share_target`, kein `file_handlers`, kein `protocol_handlers` |
| Browser-Optik | `prefers-reduced-motion` ✓, `prefers-color-scheme` ✓, `forced-colors` ✓; **kein** `prefers-contrast`, kein `prefers-reduced-transparency` |
| Hosting | `404.html`, `_redirects`, `_headers`, `staticwebapp.config.json`, CSP inkl. `frame-ancestors 'none'`, HSTS, Permissions-Policy; `KINEO_PUBLIC_URL` in CI |

## 2. Gaps nach Expertise

### A. Architektur & Datenhaltung (höchste Priorität für „Profile + Sync")

**A1 – Kein Profilbegriff.** „Profil" ist heute ein einzelner anonymer Speicher (`movelet:v1`).
Es gibt keine Mehrfach-Profile, keinen Profilwechsel, keinen profilierten Sync-Namen
(`kineo-sync.json` ist ein Name für alle). Auf einem geteilten Gerät hilft nur `OwnerGuard`
(Fragen statt Mischen). → **Für „Daten pro Profil sauber trennen" braucht es eine
Profil-ID**, die alle Schlüssel domiziliert (`movelet:<profil>:v1`, `kineo:<profil>:…`) und
den Sync-Dateinamen `kineo-sync-<profil>.json` erzeugt.

**A2 – `localStorage` als einziger Speicher.** 27 Schlüssel, ein 5-MB-Budget, synchroner
Zugriff auf dem Hauptthread. Bei 400 importierten Aktivitäten + Verlauf + Gym-Daten wird es
eng. Stand 2026 gilt: **IndexedDB** für strukturierte Daten, **OPFS** nur für große Dateien;
CRDT (Automerge/Yjs) nur, wenn echte Parallelbearbeitung nötig ist. Für Kineo ist ein
IndexedDB-Spiegel mit `localStorage`-Komfortschicht der richtige nächste Schritt – kein
CRDT-Umbau (die App ist Einzelgerät-first, Konflikte entstehen nur beim Geräte-Sync).

**A3 – Kein Sync für Profile/Tokens.** Der Sync kennt Verlauf/Einstellungen, aber nicht die
neuen Provider-Tokens (soll er auch nicht: Tokens gehören nie in die Sync-Datei) und nicht die
Balance-Eingaben. Läuft, ist aber eine bewusste Lücke, die dokumentiert gehört.

**A4 – Hauptchunk 2 MB.** Ursache: i18n wird immer geladen (auch deutsch), `home.tsx` zieht
alles. Stand 2026 messbar: 649 kB gzip ist für Mobilfunk zu viel (Ziel < 250 kB gzip für den
ersten Aufruf). Der **i18n-Split** (englische Tabelle nur bei Sprache „en") allein spart ~300 kB.

**A5 – Keine Testpyramide.** 46 Fachprüfungen (gut!), aber **keine** Unit- und E2E-Tests.
Für „App Store" ist eine kleine E2E-Suite (Playwright: Erststart, Pause, Studio-Satz,
Update, Offline) Pflicht, sonst bricht jede Umbaustufe unbemerkt.

**A6 – `home.tsx` monolithisch.** 4.275 Zeilen sind wartbar, aber ein Schnitt in Bereiche
(Büro-Player, Studio, Fortschritt, Profil) würde Testbarkeit und Ladezeit verbessern.

### B. Store-Fähigkeit (Android zuerst, iOS danach)

**B1 – Kein Store-Paket.** Bubblewrap **v1.28.1**, `minSdkVersion` 24, Capacitor **v9**
(iOS Xcode 26, Android Studio 2025.2.1, SDK 24+). Beides braucht Konten/Hardware (Play
Console 25 USD; Apple 99 €/Jahr + macOS). Vorlage liegt in `tools/store/`.

**B2 – `assetlinks.json` fehlt auf der Domain.** Ohne Digital Asset Links fällt die TWA auf
einen Custom Tab zurück (Browserleiste sichtbar). Vorlage liegt (`tools/store/assetlinks.template.json`),
muss aber vom Betreiber mit Fingerabdruck und Package-Namen veröffentlicht werden.

**B3 – Store-Pflichtfelder:** Screenshots (Handy + Tablet), Datenschutz-URL, Data-Safety-Formular,
Altersfreigabe, 512er-Icon (vorhanden). **`screenshots` im Manifest fehlen** (Play zeigt dann
keine Installationsvorschau).

**B4 – Guideline 4.2 (Apple).** Bare Website-Wrapper wird abgelehnt; Kineos Mehrwert
(Offline, Erinnerungen, Fortschritt, Programme, Jahrelandschaft) ist tragfähig, aber nicht
garantiert. Google Play: „meaningful content / no WebView spam" – Kineo erfüllt das (eigene
Inhalte, keine Affiliate-Weiterleitung), `assetlinks` ist der Gate.

**B5 – Web Push ist seit iOS 16.4 (Home-Screen-PWA) möglich, 18.4 brachte Declarative Web Push.**
Kineo nutzt bewusst keinen Push-Server – die volle Erinnerungsfähigkeit auf dem iPhone
braucht aber genau das. **Empfehlung:** optionaler VAPID-Push-Weg (Worker + 20 Zeilen im
Betreiber-Proxy) für „Erinnerung auch bei geschlossenem Browser", sonst bleibt der
Kalender-Termin der Weg. Das ist eine Produktentscheidung, kein Muss.

### C. UX/UI & Design

**C1 – Informationsdichte.** Bevel zeigt drei Zahlen; Kineo zeigt auf „Heute" sehr viel.
Richtung 2026: **progressive disclosure** – Leitsatz „antworten, nicht beschreiben".
Empfehlung: „Heute" auf eine Hauptkarte (3 Zahlen + ein Satz) fokussieren, Details beim
Antippen. (Das Balance-Kapitel ist bereits so gebaut.)

**C2 – Kein `prefers-contrast`/`prefers-reduced-transparency`.** Bei aktivem Transparenz-Schutz
(Windows/Android) bleiben die Glasflächen (`bg-glass`, `blur(18px)`) unscharf bzw. teuer.
Zwei CSS-Blöcke schaffen Abhilfe – kleine, sichere Verbesserung.

**C3 – Kontraste nicht gemessen.** Die Tokens sind OKLCH (gut), aber niemand prüft WCAG 2.2
(4,5:1 Text, 3:1 große Schrift, Zielgröße 24×24 px). Ein QA-Check auf Token-Paare fehlt.
→ WCAG 2.2 nennt Zielgröße **24 px** als Minimum (nicht 44 – das ist Apple's Empfehlung).

**C4 – Screenshots/Optik im Manifest** (siehe B3). Zusätzlich: `theme_color` ist dunkel
(`#07090e`), die Light-Variante hat `#ffffff` – der Browserrahmen wirkt im hellen Modus
„hart". Zwei `theme-color`-Medienabfragen lösen das.

**C5 – `share_target` fehlt.** Kineo ist teilbar; „Link an Kineo schicken" (Web Share Target)
würde die Installation wertvoller machen. Klein, aber es ändert das Manifest.

### D. Bedienbarkeit

**D1 – Onboarding-Länge.** Erststart hat zwei Bildschirme plus Tour-Angebot – gut. Nach
einem Update kommt jetzt „Was ist neu?" (einmal) – gut. Kein Gap, aber beobachten.

**D2 – Keine Offline-Fehlerführung.** Offline fehlt `kineo-web.json` (bewusst nicht gecacht)
– die App läuft, aber Einstellungen (Lizenz/Provider) sind offline nicht lesbar. Kleiner
Hinweis wäre gut; kein Blocker.

**D3 – Tastatur/Fokus** vorhanden (415 `focus-visible`), aber es gibt keinen sichtbaren
Skip-Link im Hauptbereich? (Prüfen – der Onboarding-Text zeigt „Zum Inhalt springen", also
vorhanden.)

### E. Funktionalität

**E1 – Balance ohne Stress/Energy.** Bevels fünfte Kennzahl „Stress" fehlt; Kineo hat
„Energie" (Check-in). Vorschlag: vierte Kennzahl nur, wenn Daten vorhanden.
**E2 – Keine „Wochenrückblick automatisch"-Zusammenfassung** – vorhanden als Monatsrückblick.
**E3 – Health-Import** (Apple Health/Google Health) bewusst nicht; Datei-Weg (TCX/CSV/JSON)
gebaut.

### F. Datenschutz/Recht

**F1 – Impressum leer** (`publisher`). Blockade für Öffentlichkeit, kein Code.
**F2 – Datenschutztext** um Strava/Garmin ergänzt (Runde 62). Es fehlen rechtlich:
Löschkonzept für Provider-Daten (vorhanden: Trennen), Auftragsverarbeitung mit Hoster, DSFA
(bei Gesundheitsdaten indiziert), Nutzungsbedingungen/AGB für das Lizenzmodell.
**F3 – Minderjährige** – „Nutzung ab 16 Jahren" im Text (bereits gesetzt).

## 3. Priorisierte Roadmap (Aufwand × Wirkung)

| # | Maßnahme | Wirkung | Aufwand |
|---|---|---|---|
| 1 | **i18n-Split** (englische Tabelle nur bei „en" laden) | −300 kB gzip, schnellerer Start | mittel |
| 2 | **CSS aufräumen / Tokens teilen** | 346 kB → deutlich weniger | mittel |
| 3 | **Profil-ID** + profilierter Sync-Name (`kineo-sync-<profil>.json`) | „Daten pro Profil" + Mehrfachprofile | mittel |
| 4 | **IndexedDB-Spiegel** als zweite Speicherschicht (Fallback auf localStorage) | 5-MB-Grenze weg | hoch |
| 5 | **E2E-Suite** (Playwright, 6 Flows) | Regressionsschutz für jede UmbauStufe | mittel |
| 6 | Manifest: `screenshots`, `theme-color` hell/dunkel, `share_target` | Installationsvorschau + Stores | klein |
| 7 | CSS: `prefers-contrast`, `prefers-reduced-transparency` | Zugänglichkeit | klein |
| 8 | QA: Kontrast-, Zielgrößen-, Manifest-Check | WCAG 2.2 belegt | klein |
| 9 | `home.tsx` in Bereiche schneiden | Wartbarkeit, Ladezeit | hoch |
| 10 | Store-Hülle (TWA) + `assetlinks` | Play Store | Betreiber |
| 11 | Optionaler VAPID-Push | Erinnerung bei geschlossenem Browser (iOS) | mittel |

## 4. Was am 29.12.2026 sofort umgesetzt wurde (Risiko-arm, messbar)

Siehe §5 (Umsetzungsstand) – ergänzt nach der Umsetzung.

## 5. Umsetzungsstand Runde 63

### Sofort umgesetzt (analysiert, gemessen, geprüft)

- **`docs/63`** (diese Analyse).
- Manifest: `screenshots` (2 echte Aufnahmen, 390×844 Hochformat + 1280×720 Querformat),
  `theme-color` mit Media-Abfragen (hell `#ffffff` / dunkel `#07090e`) in `index.html`,
  **`share_target`** mit echter Annahme-Route (geteilter Text → „Frag Kineo“).
  Doppeltes `shortcuts`-Feld entfernt.
- CSS: `prefers-contrast: more` (kräftigere Linien/Ränder) und `prefers-reduced-transparency: reduce`
  (Glasflächen ohne Blur, deckend) ergänzt.
- QA: `qa/a11y-check.ts` rechnet die OKLCH-Token in sRGB um und prüft den Kontrast
  (hell 16,95:1 · dunkel 18,96:1; Primär auf Grund 4,82:1 / 8,97:1), dazu Zielgrößen,
  Fokus-Sichtbarkeit und die drei Präferenzen. `qa/manifest-check.ts` prüft
  Pflichtfelder, Icons (Dateien vorhanden), `screenshots`, Shortcuts, `theme-color` hell/dunkel,
  OG-Tags, `viewport-fit=cover` und die Service-Worker-Grundlagen.
- Screenshots erzeugt (`public/screenshot-wide.png`, `public/screenshot-mobile.png`) aus dem
  gebauten Paket (echte App, keine Mockups).

### In dieser Runde nachgezogen (alle offenen Punkte)

- **1 · i18n-Split.** Die englische Tabelle (568 kB) wird nur noch geladen, wenn die Sprache
  auf „en“ steht – per dynamic import (`src/i18n/ui-en-lazy.ts`). `t()` bleibt synchron;
  fehlt die Tabelle, bleibt der deutsche Text. `useUiEnLoaded()` rendert neu, sobald sie da ist.
  **Gemessen:** Hauptchunk 2.012 kB → **1.538 kB** (gzip 649 kB → **481 kB**); die Tabelle
  ist ein eigener Chunk (474 kB), der bei deutschen Nutzern **nicht** geladen wird
  (im Browser geprüft: 0 Requests).
- **2 · CSS.** Bewusst **nicht** angefasst: 34 „unbenutzte“ Klassen sind in Wahrheit
  dynamisch gebaut (`mv-mt-${m.id}`, `mv-sp-${s.id}`, `mv-scope-${k}`) – ein Entfernen
  würde Layouts brechen. Die Datei bleibt 355 kB (gzip 58 kB, brotli 46 kB); das ist für einen
  einmaligen Cache-Load vertretbar. Ein echter Split bräuchte erst eine Inventarisierung der
  Templates.
- **3 · Profil-ID.** `src/lib/profile-id.ts` + `src/components/profile-panel.tsx`
  (Profilbereich „Profile auf diesem Gerät“): mehrere Personen/Testprofil getrennt, Wechsel
  sichert den Stand und lädt den Zielstand, Sync-Datei **je Profil** (`kineo-sync-<profil>.json`,
  Standard bleibt `kineo-sync.json`, damit bestehende Sicherungen gefunden werden).
  Geräteweite Schlüssel (Anmeldung, Einwilligung, Theme, Sprache) bleiben beim Gerät.
  `qa/profile-check.ts` (21 Prüfungen) + E2E-Test.
- **4 · IndexedDB-Spiegel.** `src/lib/idb-mirror.ts`: jeder Stand wird zusätzlich in IndexedDB
  gespiegelt; ist localStorage leer (Browser hat aufgeräumt), kommt er aus dem Spiegel zurück.
  Ohne IndexedDB (Privatmodus, Webview) stiller No-Op. `qa/idb-check.ts`.
- **5 · E2E-Suite.** Playwright (`@playwright/test` 1.65.2), `playwright.config.ts`, `e2e/`:
  **8 Tests, alle grün** – Erststart, Pause starten/beenden, Studio, Fortschritt-Deeplink,
  Sprache, Offline aus dem Cache, Profilwechsel, geteilter Inhalt. `npm run test:e2e`.
- **6 · Manifest** siehe oben (screenshots, theme-color, share_target).
- **7/8 · CSS-Präferenzen + A11y-QA** siehe oben.
- **9 · `home.tsx`-Schnitt.** Bewusst offen: die Datei hat 4.300 Zeilen und 130+ Importe;
  ein Schnitt ohne E2E-Absicherung wäre fahrlässig. Jetzt ist die Suite da – der Schnitt
  ist der nächste sinnvolle Schritt.
- **10 · Store-Hülle.** Vorlagen liegen in `tools/store/`; die Schritt-für-Schritt-Anleitung
  (Netlify Drop, Azure, Bubblewrap/TWA, Capacitor/iOS) steht in **`ANLEITUNG.md`**.
- **11 · VAPID-Push.** Bewusst offen (Produktentscheidung): braucht einen Betreiber-Proxy
  und einen Push-Dienst. Der Kalender-Termin bleibt der Weg; die Anleitung nennt beides.
- **Hosting-/Store-Anleitung:** `ANLEITUNG.md` (Wege A–D, Impressum, Fehlerbilder).

**Stand der Prüfungen:** `npm run check` grün · `npm run qa` **49 von 49** ·
`npm run test:e2e` **8 von 8**.

**Offen (bewusst, mit Grund):** `home.tsx`-Schnitt, VAPID-Push, CSS-Split,
Store-Einreichung (braucht Konten/Hardware beim Betreiber), `assetlinks.json` auf der Domain.
