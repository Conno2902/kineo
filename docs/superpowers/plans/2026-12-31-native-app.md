# Kineo Native App – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kineo läuft als native Android/iOS-Hülle mit Cloud-Builds, OTA-Updates, vorgerenderter natürlicher Stimme, Nutzerkonto mit zentralem Sync, Gesundheits-/Garmin-Anbindung und vollständigen 3D-Clips – ohne laufende Kosten.

**Architecture:** Capacitor-9-Hülle um den bestehenden React-Code, dritte Plattform-Weiche `IS_NATIVE`. GitHub (öffentlich) wird `origin`; Actions bauen Web (Pages), Android (Release), iOS (Simulator-Gate) und OTA-Bundles. Supabase Free liefert Auth + `sync_docs` mit optimistischem Versions-Lock, austauschbar gegen den bestehenden Graph-Weg. Stimme = Bauzeit-Rendering (ZONOS3-Mini, Apache-2.0) in eine Opus-Bank, zur Laufzeit Hash-Lookup mit Piper/Web-Speech als Rückfall.

**Tech Stack:** React 19, Vite 7, TypeScript 5.8, Capacitor 9 (+ local-notifications, haptics, keep-awake, badge, live-update), Supabase JS v2, GitHub Actions, GitHub Pages, Python 3.11 (ZONOS3/ggml, faster-whisper), Node QA-Skripte (`node --experimental-strip-types`).

**Spec:** `docs/superpowers/specs/2026-12-31-native-app-design.md`

## Global Constraints

- `npm run check` und `npm run qa` müssen nach jeder Task grün sein (AGENTS.md Prüfpflicht).
- Microsoft-Spezifisches nur per dynamic import; **Supabase ebenfalls nur per dynamic import** und nie in der Firmen-Ausgabe (`IS_FIRMA` → kein Supabase-Aufruf).
- `src/App.tsx`, `src/main.tsx` und alle LOCKED-Dateien aus AGENTS.md bleiben unangetastet. `package.json` darf geändert werden.
- Datenschema-Änderung: `SCHEMA` erhöhen + `MIGRATIONS`-Schritt + `qa/schema-check.ts` erweitern.
- Sync schreibt nie blind: Supabase-Update mit `eq("version", seen)`; 0 Zeilen = Konflikt.
- Stimme: nur Apache-2.0/MIT/CC0-Modelle und -Referenzen; kein Azure-F0, ElevenLabs-Free, edge-tts.
- Gesundheits-Rohdaten (HF-Streams, GPS, Schlafphasen) verlassen das Gerät nicht; in den SyncDoc gehen nur `{date, source, minutes, load, kind}`.
- OTA-Bundle enthält nur `dist/` (JS/CSS/HTML/Assets ≤ 15 MB ohne `voice/`); Stimm-Bank ist separates Artefakt.
- Keine laufenden Kosten: GitHub Free (öffentlich), GitHub Pages, Supabase Free, keine Store-Konten.
- Commits einzeln je Task; Nachrichten deutsch wie bisher im Repo-Stil (`docs/`-Runden), Präfix `feat:`/`fix:`/`chore:`/`docs:`.

## Review Focus

1. **Offline-Erststart in der Hülle ohne Stimm-Bank:** Player muss sofort sprechen (Piper/Web Speech), Bank lädt im Hintergrund – Test in Task 14.
2. **Sync-Konflikt bei gleichzeitigem Schreiben zweier Geräte:** kein Verlauf verloren, Tombstones respektiert – Test in Task 18.
3. **Konto löschen** entfernt `sync_docs`-Zeile und Auth-Nutzer; lokale Daten bleiben und die App läuft ohne Konto weiter – Test in Task 19.
4. **Exakte Erinnerung auf Android 14+ ohne `SCHEDULE_EXACT_ALARM`:** fällt auf inexakt zurück, Hinweis statt Absturz – Test in Task 5.
5. **OTA-Bundle mit falscher Prüfsumme** wird verworfen, App bleibt auf dem aktuellen Bundle – Test in Task 11.

---

## Phase 0 – Boden

### Task 1: Arbeitsbaum sichern und committen

**Files:**
- Modify: `.gitignore` (android/ios Build-Ausgaben ergänzen)
- Alle 1.359 geänderten Dateien, `android/`, `ios/`

- [ ] **Step 1: Ignorier-Regeln für Plattformordner**

In `.gitignore` anhängen:
```
# Native Hülle: Build-Ausgaben, nicht die Projekte
android/app/build/
android/build/
android/.gradle/
android/local.properties
android/keystore.properties
android/*.jks
android/app/src/main/assets/public/
ios/App/Pods/
ios/App/build/
ios/App/App/public/
ios/App/output/
ios/DerivedData/
```

- [ ] **Step 2: Prüfen, dass kein Geheimnis im Baum liegt**

Run: `git status --short | Select-String -Pattern "licence-private|keystore|\.env\.local|\.jks"`
Expected: keine Ausgabe.

- [ ] **Step 3: Prüfkette**

Run: `npm run check; npm run qa`
Expected: beide ohne Fehler (QA 56/56 oder mehr).

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: Stand 31.12.2026 sichern – Runden 55–68, native Hülle (android/, ios/) versioniert"
```

### Task 2: Node-Version festnageln, GitHub-Remote, Workflow-Umbenennung

**Files:**
- Create: `.nvmrc` (`22`)
- Modify: `package.json` (`"engines": { "node": ">=22 <27" }`)
- Modify: `.github/workflows/verify.yml` (Node aus `.nvmrc`)
- Rename: `.github/workflows/deploy-web.yml` → `web.yml` (Inhalt Task 9)

**Interfaces:**
- Produces: Remote `origin` = GitHub, Remote `powerplatform` = alte URL.

- [ ] **Step 1: `.nvmrc` und `engines` setzen; `verify.yml` auf `node-version-file: .nvmrc` umstellen**
- [ ] **Step 2: Remotes umhängen** (Voraussetzung: Auftraggeber hat Repo-URL geliefert oder `gh auth login` ausgeführt)

```bash
git remote rename origin powerplatform
git remote add origin <GITHUB_URL>
git push -u origin main
```
Falls `gh` fehlt: `winget install GitHub.cli`, dann `gh repo create kineo --public --source=. --remote=origin --push`.

- [ ] **Step 3: Verifizieren** – Run: `gh run list --limit 3` Expected: `verify` läuft/grün.
- [ ] **Step 4: Commit** `chore: Node 22 festgelegt, GitHub als origin`

### Task 3: Firmen-Spiegel-Workflow

**Files:**
- Create: `.github/workflows/firma-sync.yml`
- Create: `qa/delivery-check.ts` (prüft Workflows strukturell; wird in späteren Tasks erweitert)
- Modify: `qa/run-all.ts` (neuen Check registrieren)

- [ ] **Step 1: Test** – `qa/delivery-check.ts` liest `.github/workflows/*.yml`, asserts: `firma-sync.yml` hat `on: workflow_dispatch` **ohne** `push`; rsync-/Kopierschritt schließt `android/`, `ios/`, `.github/`, `supabase/`, `tools/voice/` aus; Secret-Name `POWERPLATFORM_GIT_URL` referenziert.
- [ ] **Step 2: Run** `node --experimental-strip-types qa/delivery-check.ts` → FAIL (Datei fehlt).
- [ ] **Step 3: Workflow schreiben:** checkout, `git clone` PP-Repo mit `${{ secrets.POWERPLATFORM_GIT_URL }}` (enthält PAT), `rsync -a --delete --exclude`-Liste, commit „Spiegel von GitHub <sha>“, push.
- [ ] **Step 4: Run** QA → PASS. `npm run qa` grün.
- [ ] **Step 5: Commit** `feat: Firmen-Ausgabe per Workflow nach Power Platform spiegeln`

## Phase 1 – Hülle

### Task 4: `IS_NATIVE` in der Plattform-Weiche

**Files:**
- Modify: `src/lib/platform.ts`
- Modify: `src/lib/reminders.ts` (die drei `navigator.product === "Capacitor"`-Stellen durch `IS_NATIVE` ersetzen)
- Modify: `qa/platform-check.ts`

**Interfaces:**
- Produces: `export const IS_NATIVE: boolean`, `export type NativeOS = "android" | "ios" | null`, `export const NATIVE_OS: NativeOS`, `export function isCapacitorRuntime(nav: { product?: string } | undefined, win: { Capacitor?: { getPlatform?: () => string } } | undefined): NativeOS` (rein, testbar).

- [ ] **Step 1: Test in `qa/platform-check.ts`:** `isCapacitorRuntime({product:"Capacitor"}, {Capacitor:{getPlatform:()=>"android"}}) === "android"`; `isCapacitorRuntime({product:"Gecko"}, undefined) === null`; `isCapacitorRuntime({product:"Capacitor"}, {Capacitor:{getPlatform:()=>"web"}}) === null`. Zusätzlich: Web-Build-`dist/` enthält kein `@supabase` Modul statisch in `index-*.js` (Vorgriff auf Task 16; bis dahin trivially true).
- [ ] **Step 2: Run** → FAIL (Export fehlt).
- [ ] **Step 3: Implementieren.** `IS_NATIVE` ist **orthogonal** zu `PLATFORM` (eine native Hülle ist immer Web-Ausgabe: `IS_WEB && IS_NATIVE`). `reminders.ts` importiert `IS_NATIVE`.
- [ ] **Step 4: Run** QA → PASS; `npm run check` grün.
- [ ] **Step 5: Commit** `feat: IS_NATIVE – dritte Weiche für die Capacitor-Hülle`

### Task 5: Native Brücken (Notifications exakt/inexakt, Keep-Awake, Haptik, Badge)

**Files:**
- Create: `src/lib/native/index.ts` (Fassade, alle Plugins per dynamic import)
- Create: `src/lib/native/notifications.ts` (ersetzt `src/lib/reminders-native.ts`, der gelöscht wird)
- Create: `src/lib/native/keep-awake.ts`, `src/lib/native/haptics.ts`, `src/lib/native/badge.ts`
- Modify: `src/lib/reminders.ts`, `src/lib/nudge.ts` (Haptik/Keep-Awake-Aufrufe aus `home.tsx` auf Fassade umleiten; grep `navigator.vibrate` und `wakeLock`)
- Modify: `package.json` (`@capacitor/haptics@^9`, `@capacitor-community/keep-awake@^9`, `@capawesome/capacitor-badge@^9`)
- Create: `qa/native-bridge-check.ts`

**Interfaces:**
- Produces: `scheduleExact(id: number, at: Date, title: string, body: string): Promise<"exact"|"inexact"|"denied">`, `cancel(id: number)`, `keepAwake(on: boolean): Promise<void>`, `impact(style: "light"|"medium"|"heavy"): Promise<void>`, `setBadge(n: number): Promise<void>`. Alle sind im Browser No-ops, die `Promise.resolve(...)` liefern.

- [ ] **Step 1: Test:** `qa/native-bridge-check.ts` asserts per Quelltext-Analyse: kein statischer Import von `@capacitor/*` außerhalb `src/lib/native/`; `scheduleExact` behandelt `canScheduleExactAlarms`-Ergebnis `false` → `"inexact"` (grep auf `exact: false`-Pfad); `reminders.ts` enthält kein `navigator.product` mehr.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implementieren.** `notifications.ts`: `LocalNotifications.checkExactNotificationSetting()`; bei `denied` → `schedule({ ... , allowWhileIdle: true })` mit `isExactNotification` aus Plugin-Default false → Rückgabe `"inexact"`; Nutzerhinweis-Text über Aufrufer (reminders.ts zeigt `toast` „Erinnerung kann um einige Minuten abweichen“).
- [ ] **Step 4: `npm install`, Run** QA → PASS; `npm run check`.
- [ ] **Step 5: Commit** `feat: native Brücken – Erinnerungen exakt/inexakt, Wachhalten, Haptik, Badge`

### Task 6: Audio-Session für Hintergrund-Ansagen

**Files:**
- Create: `src/lib/native/audio-session.ts`
- Modify: `src/lib/coach.ts` (vor erstem Sprechen `await ensureAudioSession()`), `src/lib/klangwelt.ts` (gleich)
- Modify: `ios/App/App/Info.plist` (`UIBackgroundModes` → `audio`), `android/app/src/main/AndroidManifest.xml` (`FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`)
- Modify: `package.json` (`@capgo/capacitor-native-audio@^9` – MPL-2.0, dokumentiert Hintergrund-Wiedergabe)
- Modify: `qa/native-bridge-check.ts`

**Interfaces:**
- Produces: `ensureAudioSession(): Promise<void>` (idempotent; Browser No-op), `releaseAudioSession(): Promise<void>`.

- [ ] **Step 1: Test:** QA prüft Info.plist enthält `<string>audio</string>` unter `UIBackgroundModes`; Manifest enthält `FOREGROUND_SERVICE_MEDIA_PLAYBACK`; `coach.ts` ruft `ensureAudioSession` vor `startNeural`/`speechSynthesis.speak`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementieren** (Plugin konfiguriert `AVAudioSession` category `playback`, `mixWithOthers`; Android über Plugin-Foreground-Service nur während laufender Einheit – `coach.ts` ruft `releaseAudioSession` in `stopSpeaking` wenn Player endet).
- [ ] **Step 4: Run** → PASS. **Step 5: Commit** `feat: Audio-Session – Ansagen laufen bei gesperrtem Bildschirm weiter`

### Task 7: Lokale Android-Toolchain und erster Debug-Build

**Files:**
- Create: `tools/native/setup-android.ps1` (winget JDK 21 Temurin, Android commandline-tools, `sdkmanager "platform-tools" "platforms;android-35" "build-tools;35.0.0" "emulator" "system-images;android-35;google_apis;x86_64"`, setzt `ANDROID_HOME`, `JAVA_HOME` für User)
- Create: `tools/native/build-android.ps1` (`npm run build:web; npx cap sync android; ./gradlew assembleDebug`)
- Modify: `package.json` scripts: `"cap:sync": "npx cap sync"`, `"android:debug": "pwsh tools/native/build-android.ps1"`, `"android:run": "npx cap run android"`
- Modify: `android/variables.gradle` (`compileSdkVersion 35`, `targetSdkVersion 35`, `minSdkVersion 24`)

- [ ] **Step 1: Setup ausführen** – Run: `pwsh tools/native/setup-android.ps1` Expected: `java -version` → 21.x, `sdkmanager --list_installed` zeigt platform-tools, android-35.
- [ ] **Step 2: Build** – Run: `npm run android:debug` Expected: `android/app/build/outputs/apk/debug/app-debug.apk` existiert, Größe 20–60 MB.
- [ ] **Step 3: Emulator** – `avdmanager create avd -n kineo -k "system-images;android-35;google_apis;x86_64"`, `emulator -avd kineo &`, `adb install -r app-debug.apk`, `adb shell am start -n org.kineo.app/.MainActivity`; Screenshot per `adb exec-out screencap -p > qa/__artifacts__/android-first.png` und mit `screenshot-hygiene` verkleinert lesen. Expected: Startbildschirm sichtbar, keine `chromium`-Fehler in `adb logcat -d | Select-String "Console|Capacitor" | Select-Object -Last 40`.
- [ ] **Step 4: Erinnerung testen:** in App Erinnerung in 2 Minuten setzen, App schließen (`adb shell input keyevent HOME`), nach 2 min `adb shell dumpsys notification | Select-String kineo` → Eintrag vorhanden.
- [ ] **Step 5: Commit** `feat: Android-Toolchain-Skripte, Debug-Build läuft im Emulator`

### Task 8: iOS-Projekt vervollständigen

**Files:**
- Modify/Create: `ios/App/App/Info.plist` (Bundle-Name Kineo, `NSHealthShareUsageDescription`, `NSHealthUpdateUsageDescription`, `NSMicrophoneUsageDescription` (Spracheingabe), `NSCameraUsageDescription`, `UIBackgroundModes audio`, `ITSAppUsesNonExemptEncryption false`)
- Create: `ios/App/Podfile` falls fehlt (von `node_modules/@capacitor/ios/scripts/pods-helpers` abgeleitet, Capacitor 9 Standard)
- Create: `tools/native/ios-complete.sh` (für macOS-Runner: `npx cap add ios` nur, wenn `ios/App/App.xcworkspace` fehlt; `pod install`)

- [ ] **Step 1: QA erweitern** (`qa/native-bridge-check.ts`): Info.plist enthält die fünf Usage-Strings deutsch, `CFBundleDisplayName` = Kineo, kein `NSAppTransportSecurity`-`NSAllowsArbitraryLoads`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Dateien schreiben.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: iOS-Projekt vervollständigt (Info.plist, Podfile, Runner-Skript)`

## Phase 2 – Auslieferung

### Task 9: Web-Workflow → GitHub Pages (+ Azure SWA optional)

**Files:**
- Create: `.github/workflows/web.yml` (ersetzt `deploy-web.yml`)
- Modify: `tools/postbuild-web.ts` (schreibt zusätzlich `dist/.nojekyll`; `KINEO_PUBLIC_URL` Default aus `GITHUB_REPOSITORY` → `https://<owner>.github.io/<repo>/`)
- Modify: `vite.config.ts` darf **nicht** geändert werden → Base kommt per `VITE_BASE=/kineo/` als Env im Workflow
- Modify: `public/sw.js` – prüfen, dass `SHELL`-Liste relative Pfade nutzt (bereits `./`-basiert laut Runde 56; QA `reminder-check` bestätigt)
- Modify: `qa/delivery-check.ts`

- [ ] **Step 1: Test:** `web.yml` hat Jobs `build` (artefakt `dist`) und `pages` (`actions/deploy-pages@v4`, `permissions: pages: write, id-token: write`), optional Job `azure` mit `if: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN != '' }}`-Äquivalent (`vars.DEPLOY_AZURE == 'true'`); `concurrency` gesetzt; Node aus `.nvmrc`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Schreiben.** **Step 4: Run** → PASS; push; `gh run watch`; Pages-URL aufrufen mit `playwright-cli` → Titel „Kineo“.
- [ ] **Step 5: Commit** `feat: Web-Ausgabe auf GitHub Pages, Azure SWA als Zweitweg`

### Task 10: Android-Release-Workflow mit Signatur

**Files:**
- Create: `.github/workflows/android.yml`
- Create: `tools/native/make-keystore.ps1` (`keytool -genkeypair -alias kineo -keyalg RSA -keysize 4096 -validity 10000 -keystore kineo-release.jks`; gibt Base64 + Anleitung für Secrets `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` aus; Datei landet **außerhalb** des Repos in `~/.kineo/`)
- Modify: `android/app/build.gradle` (signingConfig `release` liest `keystore.properties` oder Env `KINEO_KEYSTORE_*`; `versionCode` aus `KINEO_VERSION_CODE` Env, `versionName` aus package.json)
- Create: `tools/native/version-code.mjs` (semver → `major*10000+minor*100+patch`)
- Modify: `qa/delivery-check.ts`

- [ ] **Step 1: Test:** `android.yml` trigger `push: tags: ["v*"]` + `workflow_dispatch`; Schritte: setup-java 21, `gradlew bundleRelease assembleRelease`, Signatur via Env; Upload `*.aab` + `*.apk` an `softprops/action-gh-release@v2`; kein Keystore-Pfad im Repo; `build.gradle` referenziert `KINEO_VERSION_CODE`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Schreiben; Keystore lokal erzeugen; Secrets setzen** (`gh secret set ANDROID_KEYSTORE_B64 < …`).
- [ ] **Step 4: Run** → PASS; `git tag v16.0.0-rc.1 && git push --tags`; `gh run watch`; Release enthält `kineo-16.0.0-rc.1.apk` + `.aab`. APK im Emulator installieren (`adb install`), startet.
- [ ] **Step 5: Commit** `feat: Android-Release signiert aus GitHub Actions`

### Task 11: OTA-Updates (Live Update)

**Files:**
- Modify: `package.json` (`@capawesome/capacitor-live-update@^9`)
- Create: `src/lib/native/live-update.ts`
- Create: `tools/ota/build-bundle.mjs` (zippt `dist/` ohne `voice/`, schreibt `ota/live-update.json` `{ channel, version, bundleId, url, sha256, minNativeVersion, createdAt }`)
- Create: `.github/workflows/ota.yml` (auf Tag `v*`: Bundle bauen, `live-update.json` je Kanal nach `gh-pages`-Branch Pfad `ota/<channel>/` deployen)
- Modify: `capacitor.config.ts` (`plugins.LiveUpdate: { appId: "kineo", autoDeleteBundles: true, readyTimeout: 10000 }`)
- Modify: `src/components/app-shell.tsx`? – nein (LOCKED-nah); Einhängen in `src/pages/home.tsx` Mount-Effekt: `checkForUpdate()`
- Create: `qa/ota-check.ts`

**Interfaces:**
- Produces: `checkForUpdate(channel: "beta"|"stable"): Promise<"none"|"downloaded"|"applied"|"rejected">`, `verifyManifest(json: unknown, nativeVersion: string): { ok: boolean; reason?: string }` (rein).

- [ ] **Step 1: Test `qa/ota-check.ts`:** `verifyManifest` lehnt ab: fehlendes `sha256`, `minNativeVersion > nativeVersion`, `url` nicht https. Bundle-Skript: Zip < 15 MB, enthält `index.html`, enthält **nicht** `voice/`. Workflow deployt nach `ota/<channel>/live-update.json`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementieren** (`LiveUpdate.downloadBundle({ url, bundleId, checksum })`, `setNextBundle`, `reload` nur bei Nutzerbestätigung „Jetzt aktualisieren“ per bestehendem `kineo:apply-update`-Dialog; `ready()` nach Start → Rollback-Schutz des Plugins).
- [ ] **Step 4: Run** → PASS; End-to-End: APK aus Task 10 im Emulator, Tag `v16.0.0-rc.2` pushen, App neu öffnen → Dialog erscheint, nach Bestätigung neue Version sichtbar (`Profil › Fassung`).
- [ ] **Step 5: Commit** `feat: OTA-Updates über GitHub Pages (Kanäle beta/stable, Prüfsumme, Rollback)`

### Task 12: Release-Skript „wenige Klicks“

**Files:**
- Create: `tools/release.mjs` (`npm run release -- [patch|minor|major|rc] [--channel beta|stable]`: prüft sauberen Baum, `npm run check && npm run qa`, bumpt `package.json`, ergänzt `CHANGELOG.md`-Abschnitt aus Commits seit letztem Tag, commit, tag, push; druckt die drei Workflow-URLs)
- Create: `.bemind/commands/release.md` (Slash-Befehl `/release` für BeMind, ruft das Skript)
- Modify: `README.md` Abschnitt „Veröffentlichen“
- Modify: `qa/release-check.ts` (prüft, dass CHANGELOG Kopf = package.json-Version)

- [ ] **Step 1: Test** erweitern → FAIL. **Step 2: Implementieren.** **Step 3: Run** → PASS.
- [ ] **Step 4: Probelauf** `npm run release -- rc --channel beta` → Tag, drei grüne Runs.
- [ ] **Step 5: Commit** `feat: npm run release – ein Befehl erzeugt Web, Android, OTA`

### Task 13: iOS-Compile-Gate und Archive-Vorbereitung

**Files:**
- Create: `.github/workflows/ios.yml` (`macos-latest`; `npm ci`, `build:web`, `tools/native/ios-complete.sh`, `xcodebuild -workspace ios/App/App.xcworkspace -scheme App -sdk iphonesimulator -configuration Debug CODE_SIGNING_ALLOWED=NO build`; zweiter Job `archive` mit `if: vars.IOS_SIGNING == 'true'` – Fastlane-freies `xcodebuild archive` + `exportArchive` mit `ExportOptions.plist`, Secrets `IOS_CERT_P12_B64`, `IOS_CERT_PASSWORD`, `IOS_PROFILE_B64`, `APPSTORE_KEY_*`)
- Create: `ios/App/ExportOptions.plist`
- Modify: `qa/delivery-check.ts`

- [ ] **Step 1: Test:** `ios.yml` Simulator-Job hat `CODE_SIGNING_ALLOWED=NO`; Archive-Job bedingt; kein Secret im Klartext.
- [ ] **Step 2–4:** FAIL → schreiben → PASS; push; `gh run watch` Simulator-Job grün (ggf. Pod-/Xcode-Fehler beheben, bis grün).
- [ ] **Step 5: Commit** `feat: iOS baut auf macOS-Runner; Store-Archiv wartet nur auf Signatur-Secrets`

## Phase 3 – Stimme

### Task 14: Stimm-Bank zur Laufzeit (vor dem Rendern, mit Attrappe)

**Files:**
- Create: `src/lib/voice/voice-bank.ts`
- Create: `src/lib/voice/phrase-key.ts` (`phraseKey(text: string, lang: "de"|"en"): string` = normalisieren (trim, Mehrfachleerzeichen, Satzzeichen am Ende) + SHA-1 hex 16 Zeichen – **synchron** über eigene kleine Hash-Funktion, da Web Crypto async; FNV-1a 64-bit reicht)
- Modify: `src/lib/coach.ts` (`speak()` → erst `voiceBank.lookup(text)`; Treffer → `playClip`; sonst bisheriger Weg)
- Modify: `src/lib/voice-engine.ts` (`VoiceEngine = "bank" | "neural" | "device"`, Standard `"bank"`)
- Create: `public/voice-bank/manifest.json` (Attrappe: `{ version: "0", voice: "", clips: {} }`)
- Create: `qa/voice-bank-check.ts`

**Interfaces:**
- Produces: `lookup(text: string, lang?: "de"|"en"): string | null` (Blob-URL oder null), `ensureBank(onProgress?: (f: number) => void): Promise<"ready"|"partial"|"missing">`, `bankStatus(): { version: string; clips: number; cached: number }`, Manifest-Typ `BankManifest { version: string; voice: string; sampleRate: number; clips: Record<string, { file: string; ms: number }> }`.

- [ ] **Step 1: Test:** `phraseKey("Los geht's!  ", "de") === phraseKey("Los geht's!", "de")`; `lookup` auf leerer Bank → `null`; `speak()`-Pfad nutzt bei `null` weiterhin Piper (Quelltext-Check: `lookup(` vor `startNeural(`); Manifest-URL geht gegen `webRoot() + "voice-bank/"` **oder** `bankBaseUrl()` aus `kineo-web.json` Feld `voiceBank`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementieren** (Cache Storage `kineo-voice-bank-<version>`, alte Versionen löschen; `ensureBank` lädt Manifest, dann Clips in 8er-Parallelität; Datensparmodus → nur Manifest).
- [ ] **Step 4: Run** → PASS; `npm run check`. Offline-Erststart-Test (Review Focus 1): E2E `e2e/voice-bank.spec.ts` blockiert `**/voice-bank/**` per Route und prüft, dass `speak` dennoch `speechSynthesis.speak` oder Piper aufruft (Spy).
- [ ] **Step 5: Commit** `feat: Stimm-Bank – vorgerenderte Ansagen mit Rückfall auf Piper/Gerätestimme`

### Task 15: Satzinventar extrahieren

**Files:**
- Create: `tools/voice/extract-phrases.ts` (liest `coach-style.ts` (alle Strings), `gym-voice.ts` (Templates expandiert mit Platzhalter-Vokabular), `home.tsx` `speak(`-Literale, `data/gym.ts` + `data/movelet.ts` `de`-Namen + `cueDe`, Zahlen 1–200 als Zahlwörter + „Kilo“, „Wiederholungen“, „Sekunden“, Zeitansagen „noch 10 Sekunden“ … → `tools/voice/phrases.de.json` `[{ key, text, source }]`)
- Modify: `qa/voice-bank-check.ts` (Inventar ≥ 1.500 Einträge, keine Duplikate, jeder `coach-style.ts`-String enthalten)

- [ ] **Step 1: Test** → FAIL. **Step 2: Implementieren.** **Step 3: Run** → PASS, Ausgabe: Anzahl Sätze, geschätzte Gesamtdauer.
- [ ] **Step 4: Commit** `feat: Satzinventar für die Stimm-Bank (phrases.de.json)`

### Task 16: ZONOS3-Mini einrichten und Hörprobe

**Files:**
- Create: `tools/voice/setup.ps1` (Python 3.11 venv `venv-tts` unter `~/.config/bemind/`, `pip install torch --index-url https://download.pytorch.org/whl/cpu`, `transformers`, `soundfile`, `faster-whisper`; `huggingface-cli download Zyphra/ZONOS3-Mini`; Alternativ-Pfad `llama.cpp` per `winget install llama.cpp` falls ggml-Server stabiler)
- Create: `tools/voice/render.py` (Argumente: `--phrases`, `--out`, `--ref <wav>`, `--voice-id`, `--limit`, `--resume`; Ausgabe `wav` 24 kHz mono; Protokoll `render.log.jsonl`)
- Create: `tools/voice/refs/README.md` (Thorsten-Voice CC0 Referenz-Clip-Download-Anleitung; Platz für eigene Aufnahme `own.wav`)
- Create: `tools/voice/probe/` (Ausgabe der Hörprobe: 3 Stimmen × 5 Sätze)

- [ ] **Step 1: Setup laufen lassen** – Run: `pwsh tools/voice/setup.ps1` Expected: `python -c "import transformers; print('ok')"` → ok, Modell im HF-Cache.
- [ ] **Step 2: Probe rendern** – Run: `python tools/voice/render.py --phrases tools/voice/probe/sentences.json --out tools/voice/probe --voice-id <3 eingebaute Stimmen bzw. Thorsten-Ref>` Expected: 15 WAVs, jede 1–4 s, `render.log.jsonl` ohne Fehler. Zeit je Satz protokollieren.
- [ ] **Step 3: Rücktranskription** – `python tools/voice/verify.py tools/voice/probe` → Wortfehlerrate je Datei; Erwartung ≤ 1 Fehler in 15.
- [ ] **Step 4: Hörprobe dem Auftraggeber vorlegen** (Pfade nennen, 3 Kandidaten, Empfehlung). **Warten auf Wahl.** Falls ZONOS3 nicht läuft: Rückfall CosyVoice3-Thorsten (`tools/voice/setup-cosy.ps1`) – gleiche Schnittstelle von `render.py`.
- [ ] **Step 5: Commit** `feat: TTS-Werkzeugkette (ZONOS3-Mini, CPU) und Hörprobe`

### Task 17: Vollrender, Qualitätstor, Bank veröffentlichen

**Files:**
- Create: `tools/voice/verify.py` (faster-whisper `small` de; Vergleich normalisiert; Ausgabe `verify.json`)
- Create: `tools/voice/pack.mjs` (WAV → Opus 24 kbit/s mono via `ffmpeg`, schreibt `manifest.json` nach `BankManifest`, Zielordner `voice-bank/<version>/`)
- Create: `.github/workflows/voice-bank.yml` (`workflow_dispatch`: nimmt hochgeladenes Artefakt bzw. Ordner `voice-bank/` im Repo-Branch `voice-bank` und deployt ihn nach Pages `voice-bank/<version>/`)
- Modify: `public/kineo-web.json` (`voiceBank: "https://<owner>.github.io/kineo/voice-bank/1/"`)
- Modify: `src/components/training/neural-voice-panel.tsx` (zeigt Bank-Status, Knopf „Stimme laden (≈ 50 MB)“, Piper nur noch unter „Erweitert“)
- Modify: `qa/voice-bank-check.ts` (Manifest-Clips ≥ Inventar × 0,98; Gesamtgröße ≤ 60 MB; `verify.json` Fehlerquote ≤ 0,5 %)

- [ ] **Step 1: Vollrender** – `python tools/voice/render.py --phrases tools/voice/phrases.de.json --out tools/voice/out --resume` (Stunden; im Hintergrund, Fortschritt aus `render.log.jsonl`).
- [ ] **Step 2: Verify** – fehlerhafte Clips bis 3× neu rendern (`--retry-failed`), Rest im Manifest `issue: true`.
- [ ] **Step 3: Pack + Deploy** – `node tools/voice/pack.mjs`, Branch `voice-bank` pushen, Workflow starten, URL prüfen (`curl -I …/manifest.json` → 200).
- [ ] **Step 4: QA** → PASS; manuell im Browser: Studio-Satz starten, Ansagen kommen aus der Bank (DevTools Network: keine ONNX-Last).
- [ ] **Step 5: Commit** `feat: Stimm-Bank v1 veröffentlicht; Player spricht vorgerendert`

## Phase 4 – Konto und Sync

### Task 18: Supabase-Projekt, Schema, RLS, Sync-Ziel

**Files:**
- Create: `supabase/migrations/0001_sync.sql`:
  ```sql
  create table public.sync_docs (
    user_id uuid primary key references auth.users(id) on delete cascade,
    version bigint not null default 1,
    doc jsonb not null,
    device text,
    updated_at timestamptz not null default now());
  alter table public.sync_docs enable row level security;
  create policy "own" on public.sync_docs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  create table public.activity_summaries (
    id bigserial primary key, user_id uuid not null references auth.users(id) on delete cascade,
    date date not null, source text not null, kind text, minutes int, load real,
    unique (user_id, date, source, kind));
  alter table public.activity_summaries enable row level security;
  create policy "own" on public.activity_summaries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  ```
- Create: `supabase/config.toml`, `supabase/functions/keep-alive/index.ts` (+ `.github/workflows/keep-alive.yml` wöchentlich `select 1` via REST mit anon key)
- Create: `src/lib/sync/target.ts` – `interface SyncTarget { pull(): Promise<{doc: SyncDoc<unknown>; version: string} | null>; push(doc, seenVersion): Promise<PushResult>; remove(): Promise<void>; label: string }`
- Create: `src/lib/sync/target-graph.ts` (wrappt bestehendes `onedrive-sync.ts` pull/push), `src/lib/sync/target-supabase.ts` (dynamic import `@supabase/supabase-js`; `update().eq("version", seen).select()` → 0 Zeilen = conflict; neu: `insert`)
- Modify: `src/lib/onedrive-sync.ts` (`SyncDoc.v: 2 | 3`; v3 ohne Rohdaten-Felder; `stripRawHealth(store)`), `src/lib/schema.ts` (`SCHEMA = 3`, Migration: `account?: { provider, email }` leer, `providers.raw` entfernt), `qa/schema-check.ts`, `qa/sync-check.ts`
- Modify: `package.json` (`@supabase/supabase-js@^2`), `public/kineo-web.json` (`supabase: { url, anonKey }`), `qa/platform-check.ts` (dist der Firmen-Ausgabe: kein `supabase` String)

**Interfaces:**
- Produces: `currentTarget(): SyncTarget | null`, `setTargetPref(t: "supabase"|"graph"|"none")`, `stripRawHealth<T>(store: T): T`.

- [ ] **Step 1: Tests:** `qa/sync-check.ts`: Fake-`SyncTarget` mit Konflikt beim ersten Push → `useOneDriveSync`-Logik (extrahiert in `src/lib/sync/engine.ts` `runSync(target, local, meta)`) merged und pusht erneut, Verlauf beider Geräte vollständig (Review Focus 2). `stripRawHealth` entfernt `providers.streams`, `health.samples`, behält `activity[]` Kennzahlen. `qa/schema-check.ts`: Stand v2 → v3 idempotent.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementieren;** Supabase-Projekt anlegen (Auftraggeber bestätigt E-Mail), `supabase db push`, Keys in `kineo-web.json` (anon key ist öffentlich, ok).
- [ ] **Step 4: Run** QA → PASS; `npm run check`.
- [ ] **Step 5: Commit** `feat: Sync-Ziel austauschbar – Supabase mit Versions-Lock, Graph bleibt`

### Task 19: Anmeldung, Konto, Löschen, Import aus OneDrive

**Files:**
- Create: `src/lib/account/index.ts` (`signInEmail(email)`, `signInOAuth("google"|"azure")`, `signOut()`, `session(): Promise<{ userId, email, provider } | null>`, `deleteAccount(): Promise<void>` → Edge Function `delete-account` mit Service-Role)
- Create: `supabase/functions/delete-account/index.ts`
- Create: `src/components/account-panel.tsx` (Profil › „Konto & Sync“: Status, Anbieter-Knöpfe, Sync-Ziel-Wahl, „Aus OneDrive übernehmen“, „Konto löschen“ mit `useConfirm`)
- Modify: `src/pages/home.tsx` (PROF_SECTIONS Eintrag; `useOneDriveSync` → `useSync` aus `engine.ts`)
- Modify: `capacitor.config.ts` (`server.allowNavigation` leer bleibt; OAuth-Redirect per Deep Link `org.kineo.app://auth`), `android/app/src/main/AndroidManifest.xml` + `Info.plist` (URL-Scheme), `@capacitor/browser@^9` für OAuth im System-Browser
- Modify: `src/lib/access-scopes.ts` (Erklärtext Supabase: Zweck, was gespeichert wird, Löschung)
- Create: `qa/account-check.ts`

- [ ] **Step 1: Test:** `deleteAccount` ruft Edge Function und danach `setTargetPref("none")` ohne lokale `movelet:v1` zu löschen (Review Focus 3); OAuth-Redirect in Hülle ist `org.kineo.app://auth`, im Web `webRoot()`; kein `supabase` statischer Import außerhalb `src/lib/account/` und `src/lib/sync/target-supabase.ts`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementieren;** Google-OAuth-Client (privates Google-Konto) und Microsoft-App-Registrierung („Konten aller Art“, privater Tenant) anlegen, Redirects eintragen, Anbieter in Supabase aktivieren.
- [ ] **Step 4: Run** → PASS; E2E: Browser A und Emulator anmelden (E-Mail-Link), Einheit auf A, erscheint auf B nach Sync.
- [ ] **Step 5: Commit** `feat: Konto (E-Mail, Google, Microsoft), Sync je Person, Konto löschen`

## Phase 5 – Anbindungen

### Task 20: Apple Health / Health Connect

**Files:**
- Modify: `package.json` (`capacitor-health@^8.4` – bei Peer-Konflikt mit Cap 9 `overrides` setzen; falls Build scheitert: Minimal-Plugin `native/health-plugin/` mit `readSteps`, `readWorkouts`, `writeWorkout`)
- Create: `src/lib/native/health.ts` (`healthAvailable()`, `requestHealth(scopes)`, `readDaily(from, to): Promise<{date, steps, activeMin, hrAvg?}[]>`, `writeWorkout(kineoEntry)`), Anbindung an `src/lib/balance.ts` (Load aus activeMin), `src/lib/providers.ts` (Quelle `health`)
- Modify: `src/components/provider-panel.tsx` (Kachel „Gesundheit (Gerät)“), `android/app/src/main/AndroidManifest.xml` (Health-Connect-Permissions + `PrivacyPolicy`-Activity), `ios` Capability HealthKit im `project.pbxproj` + `App.entitlements`
- Modify: `qa/providers-check.ts`

- [ ] **Step 1: Test:** Rohdaten-Samples werden nicht in `movelet:v1` persistiert (nur Tageskennzahlen); Manifest deklariert nur `READ_STEPS`, `READ_EXERCISE`, `READ_HEART_RATE`, `WRITE_EXERCISE`.
- [ ] **Step 2–4:** FAIL → implementieren → PASS; Emulator mit Health Connect: Berechtigungsdialog erscheint, Kineo-Einheit erscheint in Health Connect.
- [ ] **Step 5: Commit** `feat: Gesundheitsdaten des Geräts (Health Connect / HealthKit) lesen und Einheiten schreiben`

### Task 21: Garmin Starter (Push) und Strava-Token auf Edge Functions

**Files:**
- Create: `supabase/functions/garmin-push/index.ts` (verifiziert Garmin-Signatur/Token, reduziert auf `activity_summaries`, speichert; Rohpayload nicht persistiert), `supabase/functions/strava-token/index.ts` (ersetzt `tools/proxy/strava-worker.js`; Secrets `STRAVA_CLIENT_SECRET`)
- Create: `supabase/functions/garmin-oauth/index.ts` (OAuth 2.0 PKCE Starter-Tier, speichert Garmin-Token je `user_id` in Tabelle `provider_tokens` RLS, Migration `0002_providers.sql`)
- Modify: `src/lib/providers.ts` (Garmin: Live-Weg über Edge Functions wenn `providers.garmin.enabled`; liest `activity_summaries` statt Datei; Strava-Proxy-URL = Edge Function), `tools/proxy/README.md` (als veraltet markiert, Cloudflare bleibt optional)
- Modify: `docs/62_Garmin_Strava_Anbindung.md` (Starter-Antrag-Checkliste: Formular-URL, Pflichtfelder, Webhook-URL `https://<proj>.supabase.co/functions/v1/garmin-push`)
- Modify: `qa/providers-check.ts`

- [ ] **Step 1: Test:** Edge-Function-Quelltext speichert keine Felder außer `date, source, kind, minutes, load`; Strava-Secret nur als `Deno.env.get`.
- [ ] **Step 2–4:** FAIL → implementieren → `supabase functions deploy`; lokal `supabase functions serve` + Test-POST mit Beispiel-Payload → Zeile in `activity_summaries`. PASS.
- [ ] **Step 5: Commit** `feat: Garmin-Push und Strava-Token über Supabase Edge Functions`

## Phase 6 – Medien

### Task 22: Media-Manifest und Player-Phasenfolge

**Files:**
- Create: `src/data/media-manifest.ts` (`MediaEntry { id; photos: [a, b]; phases?: string[]; clip: string }` für alle 448 Übungen; `mediaFor(id)`)
- Modify: `src/components/exercise-visual.tsx`, `src/pages/home.tsx` Büro-Player (Phasenfolge mit Takt-Sync, wenn `phases` vorhanden; sonst A/B)
- Modify: `qa/visual-check.ts` (448/448 haben `clip`, jede Phasen-Datei existiert)

- [ ] **Step 1: Test** → FAIL (Manifest fehlt). **Step 2: Manifest generieren** (`tools/media/build-manifest.ts` aus Dateisystem). **Step 3: Player.** **Step 4: Run** → PASS. **Step 5: Commit** `feat: Media-Manifest je Übung; Player zeigt Bildfolgen`

### Task 23: 191 fehlende 3D-Clips

**Files:**
- Modify: `tools/mannequin/*.py` (Generator-Durchlauf für alle Übungen ohne Clip; Zuordnung Muster → Basis-Clip + Parametrisierung aus `pattern`/`pos`/`equip`)
- Modify: `src/components/mannequin/clips-studio.ts`, `clips-office.ts`
- Modify: `qa/pose-check.ts` (Gelenkgrenzen, Dauer, Peak)

- [ ] **Step 1: Test:** `qa/pose-check.ts` erwartet Clip für jede ID aus `gym.ts` + `movelet.ts` → FAIL (191 fehlen). **Step 2: Generieren.** **Step 3: Run** → PASS (448). **Step 4: Sichtprüfung** 20 zufällige Clips per Playwright-Screenshot (verkleinert). **Step 5: Commit** `feat: 3D-Clips für alle 448 Übungen`

### Task 24: Phasenbilder für komplexe Übungen

**Files:**
- Create: `tools/media/phase-prompts.json` (Übungen mit `compound: true` in `gym.ts` und Büro-Übungen mit `motion`-Bogen; je 3–4 Phasenprompts im Stil von `tools/studio-prompts.json`)
- Create: `src/assets/gym/phases/<id>-<n>.webp`, `src/assets/office/phases/…` (via `generate_image`, dann `cwebp`-Konvertierung 800×600 ≤ 25 KB)
- Modify: `src/data/media-manifest.ts`, `qa/visual-check.ts`

- [ ] **Step 1: Liste erzeugen** (Anzahl Übungen × Phasen protokollieren). **Step 2: Bilder generieren** in Chargen, Sichtprüfung je 10 (verkleinert). **Step 3: Manifest aktualisieren, QA** → PASS. **Step 4: Commit** `feat: Phasenbilder für komplexe Übungen`

## Phase 7 – Store-Reife

### Task 25: Datenschutz, Store-Texte, Screenshots, Checkliste

**Files:**
- Create: `public/datenschutz.html` (Verantwortlicher: Constantin Knopf; Supabase-Verarbeitung; Health-Daten; Löschung), `public/impressum.html`
- Create: `store/README.md` (Play Data Safety Antworten, Apple Privacy Nutrition Labels, Altersfreigabe, Kategorien, Pflichtschritte mit Konten), `store/listing.de.md`, `store/listing.en.md`
- Create: `tools/store/screenshots.spec.ts` (Playwright: 6 Screens je 1290×2796 und 1080×2400)
- Modify: `qa/release-check.ts` (Datenschutz-URL in `kineo-web.json.publisher` gesetzt, Store-Dateien vorhanden)
- Modify: `docs/69_Native_App_Ausbau.md` (neu: Ergebnisprotokoll dieser Runde)

- [ ] **Step 1: Test** → FAIL. **Step 2: Schreiben; Screenshots erzeugen.** **Step 3: Run** `npm run check && npm run qa && npm run test:e2e` → alles grün.
- [ ] **Step 4: Commit** `docs: Store-Reife – Datenschutz, Listing, Screenshots, Checkliste`
- [ ] **Step 5: `npm run release -- minor --channel beta`** → v16.0.0; Abschlussbericht an Auftraggeber mit URLs (Pages, Release-APK, OTA-Manifest, Stimm-Bank) und offener Liste (Apple-Konto, Play-Konto, Garmin-Antrag, Strava-Abo).
