# Kineo als native App – Design (31.12.2026)

Status: Entwurf zur Freigabe. Auftraggeber: Constantin Knopf. Verfasst von BeMind nach
Gremiums-Evaluation (Architektur, Stimme, Medien, Anbindungen, Auslieferung).

## 1. Absicht und Warum

Kineo (React 19 / Vite 7, 61.000 Zeilen, 448 Übungen, 56 QA-Skripte) läuft heute als PWA
(Web-Ausgabe) und im Microsoft-Player (Firmen-Ausgabe). Der Auftraggeber will daraus eine
**vollwertige native App** (Android, iOS) machen, die:

- auf jedem Gerät gleich klingt und **nicht nach Synthese** klingt,
- Übungen detaillierter zeigt als ein Bildpaar,
- Fortschritt **pro Person zentral** speichert und zwischen Geräten synchronisiert,
- Garmin, Strava und Gesundheitsdaten des Geräts anbindet,
- mit **minimalem Aufwand** veröffentlicht und aktualisiert wird: Änderung in BeMind →
  wenige Klicks → bei allen Nutzern.

Randbedingung des Auftraggebers: **keine laufenden Kosten** in dieser Ausbaustufe.
Store-Konten (Apple 99 $/Jahr, Google 25 $) sind bewusst ausgeklammert; die Kette wird so
gebaut, dass sie bei Freigabe der Konten nur noch Secrets braucht.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**

1. Eine Codebasis, drei Ausgaben: Web, Firma, Nativ (Android + iOS). `IS_WEB`/`IS_FIRMA`
   bleiben; es kommt `IS_NATIVE` hinzu (Capacitor-Laufzeit).
2. Android-App baut signiert in GitHub Actions und wird als Release verteilt; iOS wird auf
   macOS-Runner kompiliert (Simulator, ohne Signatur) und ist store-fertig vorbereitet.
3. Web-Anteil (JS/CSS/Assets) wird **over-the-air** aktualisiert, ohne Store-Durchlauf.
4. Vorproduzierte, natürliche deutsche Coach-Stimme (Apache-2.0-Modell, CC0-Referenz),
   ausgeliefert als Audiodateien; Piper bleibt Rückfall für freien Text.
5. Nutzerkonto (E-Mail-Link, Apple, Google, Microsoft) mit serverseitigem Fortschritt je
   Profil; bestehende Konflikt-Merge-Logik bleibt die Wahrheit.
6. Apple Health / Health Connect lesen (Schritte, Workouts, HF) und Kineo-Einheiten
   schreiben; Garmin über Starter-Tier (Push), Strava wie bisher.
7. 3D-Clips für alle 448 Übungen; mehrphasige Bildfolgen für komplexe Übungen.
8. Jede neue Fähigkeit hat ein QA-Skript; `npm run check` + `npm run qa` bleiben grün.

**Nicht-Ziele**

- Neuentwicklung in Swift/Kotlin. Die Hülle bleibt Capacitor.
- Echte Videos je Übung (kein Generator verfügbar, in Runde 55 verworfen).
- Store-Einreichung in dieser Stufe (Konten fehlen).
- Abschaffung der Firmen-Ausgabe oder des Microsoft-Graph-Syncs.

**Anti-Ziele** (wäre ein Misserfolg, auch wenn es „läuft")

- Eine Stimme aus einem Free-Tier, dessen Nutzungsbedingungen kommerzielle Ausgabe
  verbieten (Azure F0, ElevenLabs Free, edge-tts).
- Ein Sync, der ohne `If-Match`/Versionsvergleich überschreibt.
- Eine Hülle, die per `server.url` eine Website lädt (Apple 2.5.2, kein Offline).
- Gesundheitsdaten, die das Gerät für etwas anderes als den eigenen Fortschritt verlassen.

## 3. Rahmenbedingungen (geprüft 31.12.2026)

| Bereich | Fakt | Quelle |
|---|---|---|
| Rechner | Windows, Node 26, kein JDK/Android-SDK, kein Mac, iGPU 2 GB | Toolcheck |
| Repo | Remote = Power-Platform-Git (keine Actions), 1.359 uncommittete Änderungen, `android/`+`ios/` untracked | git |
| iOS-Vertrieb | ohne Apple-Programm (99 $) **kein** Weg, auch kein TestFlight | developer.apple.com/programs |
| Android-Vertrieb | APK/AAB über GitHub Releases frei; Play 25 $ + 12 Tester/14 Tage | support.google.com/googleplay/android-developer/answer/14151465 |
| GitHub Actions | Free: 12 $/Monat Guthaben ≈ 2.000 Linux-Min, macOS 10,3×; **öffentliches Repo: unbegrenzt** | docs.github.com/billing |
| OTA | `@capawesome/capacitor-live-update` MIT, Cap 9, beliebige URL; Capgo Self-Host braucht POST-Endpunkt | capawesome.io/docs |
| Hosting | GitHub Pages 1 GB; Azure SWA Free 250 MB/App; Cloudflare Pages 25 MiB/Datei (WASM 10,6 MB ok, Modelle nicht) | jeweilige Docs |
| Backend | Supabase Free: 500 MB DB, 1 GB Storage, 50k MAU, Pause nach 7 Tagen Inaktivität | supabase.com/pricing |
| Stimme | ZONOS3-Mini Apache-2.0, Platz 2 Open-TTS-Leaderboard Deutsch, CPU via ggml; Alternative CosyVoice3-Thorsten Apache-2.0 | huggingface.co/Zyphra/ZONOS3-Mini |
| Garmin | Programm seit 21.10.2026 wieder offen; Starter-Tier frei, Push-only, ~1.000 Nutzer | developer.garmin.com |
| Strava | API-App anlegen erfordert Strava-Abo (seit 2026); 10 Athleten ohne Review | developers.strava.com |
| Health | `capacitor-health` 8.4.0 (HealthKit + Health Connect), Cap 9 ungetestet | npm |

## 4. Betrachtete Wege

### 4.1 Native Hülle

| Weg | Vorteil | Nachteil | Entscheidung |
|---|---|---|---|
| **A. Capacitor-Hülle (vorhanden), Cloud-Builds, OTA** | ein Code, Android frei verteilbar, iOS vorbereitet | iOS nur mit Apple-Konto auslieferbar | **gewählt** |
| B. Swift/Kotlin-Neubau | „echter" native Look | 2–3 Codebasen, 61k Zeilen doppelt, Web-Ausgabe stirbt | verworfen |
| C. TWA (Bubblewrap) für Android | sehr dünn | keine nativen Benachrichtigungen/Audio, kein iOS | verworfen |

### 4.2 Stimme

| Weg | Vorteil | Nachteil | Entscheidung |
|---|---|---|---|
| **A. Vorrendern mit ZONOS3-Mini (Apache-2.0), Referenz CC0/eigene Aufnahme** | natürlichste freie Deutsch-Qualität, konsistente Stimme, offline, 0 € | Modell neu (11/2026), CPU-Render dauert Stunden, Halluzinationsprüfung nötig | **gewählt** |
| B. CosyVoice3-Thorsten (Apache-2.0) | reif, fertige CC0-Stimme | ~1 min/Satz CPU, Python-3.10-Zwang | **Rückfall** |
| C. Google TTS Free-Tier | beste Prosodie | braucht Kreditkarte; Kontingent widerrufbar | verworfen (Kostenrisiko) |
| D. Azure F0 / ElevenLabs Free / edge-tts | bequem | kommerziell untersagt bzw. inoffiziell | **Anti-Ziel** |
| E. Piper on-device (heute) | läuft | klingt synthetisch – der Klagepunkt | nur Rückfall für freien Text |

### 4.3 Konto und zentraler Fortschritt

| Weg | Vorteil | Nachteil | Entscheidung |
|---|---|---|---|
| **A. Supabase Free (Auth + Postgres + RLS + Edge Functions)** | echte Konten, Multi-Device, Garmin-Push-Endpunkt gleich mit, 0 € | Pause nach 7 Tagen Inaktivität (Keep-alive nötig), DSGVO-Pflichten | **gewählt** |
| B. Bring-your-own-Cloud (Graph + iCloud + Drive) | kein Server | kein geräteübergreifendes Login, drei Sync-Implementierungen | verworfen |
| C. Eigenes Azure-Backend | volle Kontrolle | nicht kostenfrei | verworfen |

### 4.4 Auslieferung

| Weg | Entscheidung |
|---|---|
| **Öffentliches GitHub-Repo** (unbegrenzte Actions, Pages frei) – Lizenzschlüssel, Secrets, Proxys bleiben außerhalb | **gewählt**; Alternative privates Repo mit 12 $-Guthaben, falls Code nicht öffentlich sein darf (Entscheidung Auftraggeber, siehe §8) |
| Web → GitHub Pages (`kineo.<user>.github.io` oder eigene Domain); Azure SWA bleibt als zweiter Weg im Workflow | gewählt |
| Android → signiertes APK + AAB als GitHub Release, Keystore als Secret | gewählt |
| iOS → Simulator-Build auf `macos-latest` als Compile-Gate; Archive-Job vorbereitet, aktiviert sich bei vorhandenen Signatur-Secrets | gewählt |
| OTA → `@capawesome/capacitor-live-update`, Bundle-Zip + `live-update.json` auf GitHub Pages, Kanäle `beta`/`stable` | gewählt |

## 5. Zielarchitektur

```
Kineo-Code (React, ein Mal)
 ├─ platform.ts: IS_WEB | IS_FIRMA | IS_NATIVE (+ nativeOS: android|ios)
 ├─ lib/native/      Brücken: notifications, audio-session, keep-awake, haptics,
 │                   health (HealthKit/Health Connect), live-update, badge
 ├─ lib/account/     Supabase-Client (dynamic import), Sitzung, Profil, Konto löschen
 ├─ lib/sync/        SyncDoc v3: Ziel = Graph (Firma) | Supabase (Web/Nativ) | Datei
 ├─ lib/voice/       voice-bank.ts (vorgerenderte Clips, Manifest), piper (Rückfall)
 └─ data/            Übungen + media-manifest (Fotopaare, Phasenbilder, 3D-Clips)

Auslieferung (GitHub Actions)
 ├─ verify.yml      check + qa + e2e (alle Branches)
 ├─ web.yml         build:web → GitHub Pages (+ optional Azure SWA)
 ├─ android.yml     build:web → cap sync → gradlew bundleRelease/assembleRelease → signieren → Release
 ├─ ios.yml         cap sync → xcodebuild (Simulator, ohne Signatur); Archive-Job bei Secrets
 ├─ ota.yml         Web-Bundle zippen → live-update.json (Kanal, Version, SHA-256) → Pages
 └─ voice.yml       (manuell) prüft Stimm-Manifest; Rendern selbst läuft lokal (CPU, Stunden)

Backend (Supabase Free)
 ├─ auth            E-Mail-Link, Apple, Google, Microsoft; In-App-Konto-Löschung
 ├─ tabelle profiles / sync_docs (jsonb, version, updated_at, device) mit RLS auth.uid()
 ├─ edge: garmin-push (Starter-Tier Webhook), strava-token (ersetzt Cloudflare-Worker)
 └─ cron keep-alive (wöchentlich) gegen Projekt-Pause
```

**Datenfluss Sync:** Gerät hält weiterhin alles lokal (localStorage + IDB-Spiegel). Beim
Push wird `sync_docs` mit `WHERE version = :gesehen` aktualisiert; 0 Zeilen = Konflikt →
lesen, `mergeStores`/`mergeShared`, erneut. Identisch zum heutigen eTag-Weg, nur das Medium
wechselt. Firmen-Ausgabe behält Graph; ein Profil kann beide Ziele haben.

**Stimme:** Bauzeit-Skript `tools/voice/render.py` rendert alle Sätze aus `coach-style.ts`,
`gym-voice.ts`, `home.tsx`-Speak-Stellen, 448 Übungsnamen (de), Zahlen 1–200, Einheiten,
Zeitansagen → `public/voice-bank/<hash>.opus` + `manifest.json`. Laufzeit `voice-bank.ts`:
Satz → Hash → Clip; fehlt der Clip (freier Text, z. B. Assistent) → Piper → Web Speech.
Qualitätstor: jeder Clip wird per faster-whisper rücktranskribiert; Wortfehler > 0 → erneut
rendern, nach 3 Versuchen Markierung im Manifest und Prüfbericht.

**Medien:** `data/media-manifest.ts` beschreibt je Übung: Fotopaar (vorhanden), optional
Phasenbilder 3–4 (neu, komplexe Übungen: alle `compound`, alle mit `motion`-Bogen), 3D-Clip
(Pflicht, 191 neue). Player zeigt Phasenfolge, wenn vorhanden, sonst A/B-Blende; 3D immer
zuschaltbar. Bildgenerator: `generate_image` im gleichen Stil wie `tools/studio-prompts.json`.

## 6. Reihenfolge (Phasen mit Abnahmekriterium)

| Phase | Inhalt | Abnahme |
|---|---|---|
| 0 Boden | Arbeitsbaum committen, `android/`+`ios/` versionieren, GitHub-Remote, Node-`engines`, `.nvmrc` | `npm run check` + `qa` grün, CI läuft auf GitHub |
| 1 Hülle | `IS_NATIVE`, Brücken (Notifications exakt/inexakt, Audio-Session, Keep-Awake, Haptik, Badge), JDK+SDK lokal, Android-Debug-APK gebaut und im Emulator geprüft | APK startet, Pause läuft, Erinnerung kommt bei geschlossener App |
| 2 Auslieferung | Workflows web/android/ios/ota, Keystore, GitHub Pages, Live-Update-Kanäle, Release-Skript `npm run release` (Version, Changelog, Tag) | ein Tag erzeugt Web, APK, OTA-Bundle; App zieht OTA |
| 3 Stimme | ZONOS3-Setup, Hörprobe (3 Stimmen × 5 Sätze) **zur Entscheidung durch Auftraggeber**, dann Vollrender, Whisper-Gate, `voice-bank.ts`, Piper als Rückfall | Studio- und Büro-Player sprechen ausschließlich aus der Bank; QA `voice-bank-check` |
| 4 Konto + Sync | Supabase-Projekt, Schema + RLS, Auth-Flows (4 Anbieter), Konto löschen, SyncDoc v3, Migration bestehender Profile, Keep-alive | zwei Geräte, Konflikt wird gemerged, QA `account-check`, `sync-check` erweitert |
| 5 Anbindungen | Health (lesen/schreiben), Garmin Starter (Antrag + Edge Function), Strava-Token auf Edge Function | Workouts landen in Health; Garmin-Push wird verarbeitet |
| 6 Medien | 191 fehlende 3D-Clips, Phasenbilder, Manifest, Player-Umbau | QA `visual-check` 448/448, `pose-check` |
| 7 Store-Reife | Data-Safety/Privacy-Texte, Datenschutzerklärung, Screenshots-Skript, Play-/App-Store-Checkliste; Archive-Jobs scharf, sobald Secrets da | Checkliste vollständig, nur Konten fehlen |

Phasen 3, 4, 6 sind voneinander unabhängig und können parallel laufen.

## 7. Vom Auftraggeber entschieden

- Native App statt PWA (Runde 67), Capacitor-Hülle (Runde 68).
- Keine laufenden Kosten; Store-Konten vertagt.
- **Repo öffentlich** auf GitHub (inkl. der KI-generierten Übungsfotos).
- **Identität privat** (Constantin Knopf): Supabase, OAuth-Apps, Keystore, Datenschutzerklärung.
- **Ein Konto = ein Profil.** Weitere lokale Profile bleiben Gastprofile ohne Sync.
- Übrige Wie-Entscheidungen an BeMind delegiert (siehe §4 und §7a).

## 7a. Entscheidungen von BeMind nach Prüfer-Rückfragen

| Frage | Entscheidung | Grund |
|---|---|---|
| Zwei Remotes? | **GitHub wird `origin` und einzige Wahrheit.** Power-Platform-Remote bleibt als `powerplatform`; die Firmen-Ausgabe wird per manuellem Workflow (`firma-sync.yml`, `workflow_dispatch`) dorthin gespiegelt – nur `src/`, `public/`, `generated/`-Verweise, nicht `android/`, `ios/`, `.github/`. | PP-Git kann keine Actions; Spiegelung verhindert Aufblähen des Microsoft-Syncs |
| Graph-Sync in der Web-Ausgabe? | **Bleibt als zweites Ziel.** Sync-Modul bekommt austauschbares Ziel (`SyncTarget`: graph \| supabase \| file). Web/Nativ: Standard Supabase, Graph wählbar; Firma: nur Graph. Einmaliger Import „Aus OneDrive übernehmen" beim ersten Konto-Login. | bestehende Web-Nutzer verlieren nichts; Firma darf nicht nach außen |
| Firma + Supabase? | **Nein.** Firmen-Ausgabe ruft Supabase nie auf (QA `platform-check` erweitert). Wer Firma + Handy will, nutzt Graph auf dem Handy (Web-Konto-Flow existiert). | Microsoft-Player-Policy, Datenhoheit der Firma |
| Gesundheits-/Aktivitätsdaten serverseitig? | **Nur abgeleitete Kennzahlen** (Belastungsfaktor, Minuten, Datum, Quelle) gehen in den SyncDoc; Rohdaten (Herzfrequenz-Streams, GPS, Schlafphasen) bleiben im Gerät und werden aus `SyncDoc v3` ausgeschlossen. Garmin-Push: Edge Function reduziert sofort auf Kennzahlen, speichert nur diese je Nutzer, Rohpayload wird nicht persistiert. | Anti-Ziel „Gesundheitsdaten verlassen das Gerät"; Datenschutztext bleibt einfach |
| Anmeldeanbieter | Phase 4: **E-Mail-Link + Google + Microsoft (privater Tenant „Konten aller Art")**. Apple-Login rückt in Phase 7 (braucht Apple-Programm). Primärweg ist E-Mail-Link, damit Apple 4.8 erfüllt bleibt. | Apple-Konto ist vertagt |
| Stimm-Bank Verteilung | **Nicht im OTA-Bundle, nicht im Binary.** Eigenes Artefakt `voice-bank/<version>/` auf GitHub Pages, per Manifest-Hash adressiert; App lädt beim ersten Start (WLAN, mit Fortschritt, wie heute das Piper-Modell) und cached in Cache Storage/Filesystem. Zielgröße ≤ 60 MB (Opus 24 kbit/s mono, geschätzt ~2.500 Clips × 2,5 s). Bis geladen: Piper/Web Speech. | hält OTA klein (< 15 MB), Azure SWA bleibt als Zweitweg möglich |

## 8. Was der Auftraggeber noch liefern muss

1. **GitHub-Repository** (öffentlich) anlegen und mir die URL geben – oder `gh auth login`
   ausführen, dann lege ich es an. Ohne das gibt es keine Builds und kein Hosting.
2. **Hörprobe** in Phase 3 beurteilen (5 Minuten) – oder 30 s eigene Stimme aufnehmen.
3. **Supabase-Konto** (kostenlos, E-Mail) – ich richte alles ein, du bestätigst die
   Registrierung.
4. Später, optional: Apple/Google-Konten, Garmin-Starter-Antrag (Formular, Firma optional),
   Strava-Abo-Frage.

## 9. Dem Umsetzer überlassen

- Aufteilung von `home.tsx` (4.236 Zeilen) in Module, soweit die Phasen es erzwingen;
  kein Selbstzweck-Refactoring.
- Wahl zwischen `capacitor-health` 8.4 (Peer-Warnung bei Cap 9) und eigenem dünnen Plugin,
  falls 8.4 unter Capacitor 9 nicht baut.
- Opus vs. AAC für die Stimm-Bank (iOS-WebView-Kompatibilität entscheidet).
- Schema-Version: `SCHEMA` auf 3 mit Migration (Konto-Felder, Media-Manifest-Referenzen).

## 10. Risiken

| Risiko | Gegenmaßnahme |
|---|---|
| ZONOS3 läuft nicht stabil auf Windows-CPU | Rückfall CosyVoice3-Thorsten; Rendering in WSL2 oder GitHub-Runner (Linux) |
| Supabase pausiert | wöchentlicher Cron + App-Ping; lokale Daten bleiben immer vollständig |
| `capacitor-health` passt nicht zu Cap 9 | Fork oder Minimal-Plugin (nur Steps/Workouts/HR) |
| Apple lehnt OTA ab | nur JS/CSS/Assets im Bundle, keine Funktionsänderung ohne Store-Build; Richtlinie 2.5.2 im Release-Skript dokumentiert |
| Öffentliches Repo legt Code offen | Lizenz-Privatschlüssel, Proxys und Secrets waren nie im Repo; Entscheidung öffentlich/privat liegt beim Auftraggeber |
