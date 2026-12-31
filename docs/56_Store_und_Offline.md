# 56 – Veröffentlichen, Offline-Betrieb und Store-Verpackung (Stand 26.12.2026)

Diese Datei beantwortet: Was trennt den aktuellen Stand noch von einer öffentlich nutzbaren
App – im Browser, als installierte PWA und in einem App Store? Was ist umgesetzt, was bleibt
bewusst offen?

## 1. Was jetzt fertig ist

| Punkt | Stand |
|---|---|
| Bildpaare | 448 von 448 Übungen (Studio 310, Büro 138); 3D-Standbilder gelöscht (3,9 MB gespart) |
| Build | `npm run build:web` grün; `dist/` 21,3 MB, davon 16,1 MB Bilder |
| Sicherheits-Header | CSP, `frame-ancestors 'none'`, HSTS, Permissions-Policy in `dist/` |
| PWA | Manifest mit `id`, `display_override`, `orientation`, 512er-Maskable-Icon |
| iOS | `viewport-fit=cover`, damit `env(safe-area-inset-*)` im Standalone-Modus greift |
| Offline | Service Worker legt Hülle (73 Dateien) beim Installieren an, lädt danach 896 Übungsbilder still nach; Navigation geht immer zuerst ins Netz |
| Update-Sicherheit | Cache-first nur für gehashte `/assets/*`; `kineo-web.json` und `sw.js` nie im Cache; alter Cache wird beim Aktivieren gelöscht |
| CI | `deploy-web.yml` setzt `KINEO_PUBLIC_URL` aus Repository-Variable `vars.KINEO_PUBLIC_URL` |
| Selbsttest | „Bereit zum Hosten" in der Web-Ausgabe zeigt offene Punkte (Adresse, Impressum, Anmeldung …) |

## 2. Offline-Verhalten (gemessen 26.12.2026)

1. Erster Besuch online: Service Worker installiert, 73 Hüllendateien im Cache, danach füllt
   `kineo:cache-media` die 896 Übungsbilder nach (nicht im Datensparmodus, `saveData`).
2. Server abgeschaltet, Seite neu geladen: App startet vollständig, Bildschirm 1 erscheint,
   Icons und Szenenbilder aus dem Cache. Übungsbilder, die noch nicht geladen waren, fehlen
   erst beim ersten Ansehen.
3. Ohne Netz neu installieren geht nicht (Install braucht die Hülle vom Server) – einmal online
   öffnen genügt.

Grenzen, ehrlich benannt:

- **Erinnerungen** funktionieren nur, solange der Browser offen ist (kein Push-Server).
- **`kineo-web.json`** wird nie gecacht: offline gilt der Standard (keine Anmeldung).
- Der Cache ist kein Ersatz für die Datensicherung (Profil › Daten & Datenschutz).

## 3. Öffentlich hosten – was der Nutzer tun muss

1. **Domain + Hosting:** Azure Static Web App (EU-Region) oder Netlify-Drop; Anleitung
   `docs/50_Hosting_eigenstaendig.md`.
2. **`public/kineo-web.json` ausfüllen** (Impressum: Name, Anschrift, E-Mail). Der eingebaute
   Selbsttest bewertet leere Angaben als „zu erledigen".
3. **`KINEO_PUBLIC_URL`** als GitHub-Repository-Variable setzen (z. B.
   `https://kineo.example.org/`), sonst zeigt die Link-Vorschau `https://kineo.invalid/`.
4. **Optional `clientId`** (Entra-App-Registrierung) für Geräte-Sync – ohne funktioniert die
   App vollständig, nur ohne Abgleich zwischen Geräten.
5. **Rechtliches** (siehe `docs/30`): Datenschutzerklärung, getrennte Einwilligung für
   Körperdaten (Art. 9), AVV mit Hoster, Nutzungsbedingungen, Bildrechte der KI-Fotos.

## 4. App Store / Play Store – Evaluierung

### 4.1 Google Play (Android)

- Eine PWA ist **nicht** direkt einreichbar. Nötig ist eine **TWA** (Trusted Web Activity,
  Bubblewrap) oder **Capacitor**.
- Voraussetzung für TWA: `/.well-known/assetlinks.json` auf der Hosting-Domain mit dem
  SHA-256-Fingerabdruck der Signatur-App, eine installierte PWA (Manifest + Service Worker –
  beides jetzt vorhanden), eine Play-Console-Konto ($25 einmalig), Datenschutz-URL,
  Data-Safety-Formular, Screenshots, 512er-Icon (vorhanden, `icon-maskable-512.png`).
- Aufwand: **ca. ein halber Tag** plus Store-Prüfung (Tage). Keine Apple-Hardware nötig.
- Risiko: TWA zeigt nur die Web-App; Play akzeptiert das („bestehende Website in App-Form"),
  sofern die Inhalte eigen sind. Kein Abzug der 15–30 % Gebühren, da keine In-App-Käufe.

### 4.2 Apple App Store (iOS)

- Eine PWA ist **nicht** einreichbar. Nötig ist eine native Hülle (**Capacitor** oder
  WKWebView-Wrapper) und ein **Apple Developer Program** (99 €/Jahr) plus **macOS mit Xcode**
  für Build und Upload.
- Guideline **4.2** („Minimum Functionality"): Eine reine Website-Hülle wird abgelehnt. Kineo
  bringt App-spezifischen Mehrwert (Offline-Betrieb, Erinnerungen, Fortschritt, Programme,
  Jahrelandschaft) – die Argumentation ist tragfähig, aber nicht garantiert.
- Guideline **1.4.1 / 5.1.3**: Gesundheitsangaben. Die App gibt keine Diagnose und birgt keine
  Therapie; der Gesundheitshinweis ist vorhanden. Privacy Nutrition Labels: Gesundheitsdaten
  (Gewicht, Taille, Ruhepuls) sind anzugeben, auch lokal gespeicherte.
- **Kosten/Aufwand:** 99 €/Jahr, macOS + Xcode, Build-Upload und Prüfung (Tage). Ohne Apple-
  Gerät/Hardware nicht machbar.
- **Empfehlung:** iOS zuerst als installierte PWA („Zum Home-Bildschirm", funktioniert heute),
  native Einreichung nur mit Budget und Hardware.

### 4.3 Was in jedem Fall sauber sein muss

- Bundle-ID / App-Name frei von Fremdmarken („Kineo" prüfen), Screenshots, Store-Icon.
- Datenschutz-URL und Impressum erreichbar (heute fehlen die Inhalte in `kineo-web.json`).
- Keine versteckten Berechtigungen (die App braucht Kamera nur für Barcode/Video – im Web
  nicht aktiv; `Permissions-Policy` setzt sie bereits).

## 5. Was bewusst offen bleibt

- `home.tsx` (≈ 4.170 Zeilen) nicht in Module geteilt.
- Hauptchunk 1,96 MB (652 kB gzip); verzögertes Laden scheitert am LOCKED Lade-Gate.
- Studio-Bewegungsmessung ist nur manuell gelaufen (`qa/photo-motion.json` deckt Büro ab).
- Lokale Auswertung, ICS-/Health-Import, Live-Demo: konzipiert, nicht gebaut.
- Video: keine Clips – Konzept bleibt Bestellvorlage (`docs/55`).
- Vier Studio-Paare über dem Kantenrand-Ziel (siehe `docs/55`).
- Store-Einreichungen selbst: nicht Teil dieses Stands (brauchen Konten, Hardware, Freigaben).
