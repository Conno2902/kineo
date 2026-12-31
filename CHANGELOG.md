# Änderungsprotokoll (Changelog)

Kurz und in Klartext: was sich je Fassung geändert hat. Die App zeigt diese Liste unter
Profil › **Fassung & Neuigkeiten** und einmal nach jedem Update als „Was ist neu?".

## 16.0.0 · 2026-12-31 · Beta (rc.1)

- Native App: Capacitor-9-Hülle für Android und iOS um dieselbe Web-Ausgabe; dritte Weiche
  `IS_NATIVE` (`src/lib/platform.ts`), Brücken in `src/lib/native/` (Erinnerungen exakt/inexakt,
  Audio-Session, Wachhalten, Haptik, Badge). Android-Debug-Build im Emulator geprüft: Erinnerung
  kommt bei geschlossener App.
- Auslieferung aus GitHub: `web.yml` (GitHub Pages, Azure optional), `android.yml` (signiertes
  APK + AAB als Release bei Tag `v*`), `firma-sync.yml` (Spiegel nach Power Platform, nur von Hand).
- Werkzeuge: `tools/native/*` (JDK/SDK-Setup, Build, Keystore, WebView-Diagnose), `qa/delivery-check.ts`,
  `qa/native-bridge-check.ts`.

## 15.2.0 · 2026-12-27 · Beta

- Lizenzmodell: signierte Lizenzschlüssel (ECDSA P-256), offline geprüft; Profil › Lizenz;
  ohne `licence.publicKey` in kineo-web.json bleibt alles frei.
- `ProGate` schaltet Zusatzfunktionen frei (zuerst Jahreslandschaft); `tools/licence-keygen.mjs`
  erzeugt Schlüsselpaar und Schlüssel; `qa/licence-check.ts`.
- Robustheit: Notlösung im Arbeitsspeicher bei gesperrtem localStorage; Warnung bei vollem
  Speicher; Zusammenführen statt Überschreiben bei zwei offenen Tabs.
- Hosten: `404.html` im Paket (GitHub Pages, nginx, S3, eigener Webspace).

## 15.1.0 · 2026-12-27 · Beta

- Läuft nach dem ersten Öffnen auch ohne Netz (Übungsbilder werden still nachgeladen).
- Neue Fassungen kommen an: Hinweis „Neue Fassung ist bereit" mit Knopf „Neu laden".
- Verknüpfungen auf dem Startbildschirm: 3 Min Pause, Studio-Training, Fortschritt.
- Installation als App auch am Rechner (Chrome/Edge: App installieren).
- Alle 448 Übungen mit Fotopaar; Studio-Bewegung jetzt auch in der Prüfung (310 Paare).
- Eigener Name ohne Konto (nur für die Begrüßung, bleibt auf dem Gerät).
- Beta-Kennzeichnung im Kanal `beta` (kineo-web.json › `channel`).
- Rückmeldungen ohne Konto gehen an die Adresse im Impressum (`publisher.email`).

## 15.0.0 · 2026-12-25

- 310 Studio-Übungen mit Fotopaar; 3D-Standbilder entfernt (3,9 MB kleiner).
- Bewegungsschwache Paare neu gebaut (G-44, G-52, G-95).
- Datenschema unverändert (SCHEMA 2).
