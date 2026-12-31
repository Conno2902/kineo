# Runde 67 – Vollnative App: Plan und Stand

Entscheidung des Nutzers: Kineo soll als **vollnative App** laufen, nicht als Web-PWA.
Dieses Dokument hält fest, was das bedeutet, was auf dieser Maschine geht und was nicht.

## Lage

Auf diesem Rechner fehlen die Werkzeuge für native Builds:

| Werkzeug | Zweck | Status |
|---|---|---|
| `java` / `gradle` | Android-Build | fehlen |
| `adb` | Android-Gerät/Emulator | fehlt |
| `xcodebuild` / `pod` | iOS-Build (nur macOS) | fehlen |
| `dotnet` | Windows/MAUI | vorhanden |

Ein nativer Build ist hier also nicht ausführbar und nicht prüfbar. Was möglich ist:
die vollständige Vorbereitung – Projektgerüst, Konfiguration, Brücken, Dokumentation –
damit der Bau auf einem Rechner mit Toolchain in einem Schritt läuft.

## Was „vollnative App" technisch verlangt

Kineo ist heute eine React-Web-App mit 4.300-Zeilen-Seite, 50+ Fachmodulen, eigenem
Service Worker, IndexedDB/OPFS-Speicher, Canvas-Klangwelt, Web-Speech und jetzt einer
neuronalen Sprach-Engine (WASM/ONNX). Das ist **kein** Kandidat für eine Neuentwicklung
in Swift/Kotlin: zwei Codebasen, jede Funktion doppelt, und die Web-Ausgabe müsste
aufgegeben werden.

Der tragfähige Weg zum nativen Paket ist eine **Hülle um denselben Code** (Capacitor 6):

```
Kineo-Code (React, ein Mal)
        │
        ├── Android (Kotlin-Shell)  →  Google Play
        ├── iOS (Swift-Shell)       →  App Store
        └── Web (bestehend)         →  Azure Static Web Apps
```

Was die Hülle nativ beisteuert (und nur sie):

| Funktion | Web heute | Nativ mit Hülle |
|---|---|---|
| Erinnerungen | nur bei offenem Browser | **lokale Benachrichtigungen**, auch zu |
| Hintergrund-Audio | bricht oft ab | **Audio-Session** läuft weiter |
| Sprache | WAV im Speicher | **Audio-Fokus**, CarPlay/Bluetooth |
| Schrittzähler/Health | nein | HealthKit / Health Connect |
| Widgets | nein | Home-/Lock-Screen-Widget (später) |
| Offline | Service Worker | eingebettete Dateien, kein SW nötig |

## Was schon vorbereitet ist

- `tools/store/README.md` – Schritte für TWA (Android) und Capacitor (iOS)
- `tools/store/assetlinks.template.json`
- Web-Manifest mit Icons, Offline-Betrieb, `kineo-web.json`
- Alles, was die Hülle braucht, ist bereits Microsoft-frei hinter `IS_WEB`/`IS_FIRMA`

## Nächste Schritte (auf einem Rechner mit Toolchain)

1. `npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios`
2. `npx cap init Kineo org.deinname.kineo --web-dir=dist`
3. `npx cap add android` / `npx cap add ios`
4. Benachrichtigungen: `@capacitor/local-notifications` – die bestehende
   `reminders.ts` ruft heute Service Worker + `Notification`; ein Adapter
   (`reminders-native.ts`) plant dieselben Zeiten nativ.
5. Audio: `@capacitor-community/native-audio` oder Web-Audio-Session-Konfiguration
6. `npx cap sync`, dann Android Studio / Xcode öffnen und bauen
7. Store-Eintrag: Data-Safety, Privacy-Labels, Screenshots, Altersfreigabe

**Wichtig:** Die native Hülle ist kein Grund, die Web-Ausgabe aufzugeben. Beide
werden aus demselben Code gebaut (`IS_WEB` bleibt die Weiche).

## Was ich hier nicht tun kann

- Kein Android- oder iOS-Build (Toolchain fehlt)
- Kein Test auf einem Gerät
- Kein Store-Upload (Konten, Zertifikate)

Ich kann das Gerüst schreiben, sobald die Entscheidung „Capacitor-Hülle" bestätigt ist –
oder den Web-Anteil weiter verbessern, der in beiden Fällen derselbe ist.
