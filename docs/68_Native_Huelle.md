# Runde 68 – Native Hülle (Capacitor): Gerüst angelegt

Die App läuft jetzt zusätzlich als **native Hülle** um denselben Code – Android und iOS.
Die Web-Ausgabe bleibt unverändert bestehen (`IS_WEB` ist die Weiche).

## Was da ist

| Datei / Ordner | Zweck |
|---|---|
| `capacitor.config.ts` | App-Kennung `org.kineo.app`, Name „Kineo", Web-Ordner `dist/` |
| `android/` | Android-Projekt (Capacitor 9.2.1), synchronisiert mit `dist/` |
| `ios/` | iOS-Projekt (**unvollständig**, siehe unten) |
| `src/lib/reminders-native.ts` | lokale Benachrichtigungen über @capacitor/local-notifications |
| `src/lib/reminders.ts` | nutzt in der Hülle den nativen Weg, sonst den Browser-Weg |

**Der wichtigste Gewinn:** Erinnerungen kommen jetzt auch bei **geschlossener App**.
Im Browser geht das nicht (kein Push-Server, bewusste Entscheidung). In der Hülle plant
das Betriebssystem die Benachrichtigung – die Termine bleiben im Gerät, kein Server.

## Sync

```
npm run build:web        # erzeugt dist/
npx cap sync android     # kopiert dist/ in die Hülle
npx cap open android     # Android Studio (braucht Java/SDK)
```

## Was geht und was nicht (auf diesem Rechner)

| Schritt | Status |
|---|---|
| Capacitor installieren | erledigt (9.2.1) |
| Android-Plattform anlegen | erledigt (`android/`), `npx cap sync` läuft |
| iOS-Plattform anlegen | **abgebrochen**: Windows darf keine Symlinks anlegen (EPERM) |
| Android-Build (Gradle) | **nicht möglich**: `java`/`gradle`/`adb` fehlen |
| iOS-Build (Xcode) | **nicht möglich**: nur macOS |

iOS-Ordner: `npx cap add ios` auf einem Mac oder mit aktiviertem Windows-Developer-Mode
(Admin) erneut ausführen.

## Nächste Schritte (Rechner mit Toolchain)

1. **Android Studio** öffnen, SDK 24+ installieren, `./gradlew assembleDebug` (oder Release mit Keystore).
2. **Signatur:** eigener Keystore, in `android/keystore.properties` (nicht versionieren).
3. **Play Console:** App anlegen, AAB hochladen, Data-Safety (keine Daten an Dritte),
   Datenschutz-URL, Screenshots, 512er-Icon.
4. **iOS:** auf macOS `npx cap add ios`, Xcode, Bundle-ID, Signing, Archive.
5. **Benachrichtigungen prüfen:** `POST_NOTIFICATIONS` + `SCHEDULE_EXACT_ALARM` sind bereits
   im `AndroidManifest.xml` eingetragen.
6. **Audio:** Hintergrund-Audio braucht iOS `UIBackgroundModes: audio` (Info.plist) und
   Android einen Foreground-Service – offener Punkt.

## Prüfungen

- `npm run check` grün, `npm run qa` **54/54**, E2E 11/11
- ESLint prüft `android/` und `ios/` nicht (erzeugte Plattformordner, in `eslint.config.js` ausgetragen)
- `android/` und `ios/` sind vollständig versioniert; `app/src/main/assets/public` (Kopie von dist/)
  wird von `android/.gitignore` ausgenommen
