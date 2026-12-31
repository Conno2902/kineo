# 60 – Ganzheitliche Validierung: Fitness-App, Vermarktung, Lizenzmodell

Stand 27.12.2026. Ergebnis eines simulierten Expertengremiums (Produkt, UX, Technik,
Datenschutz/Recht, Vertrieb) über die Fragen: Ist die App für ihren Zweck als Fitness-App
voll ausgebaut? Wo sind Gaps? Wie lässt sie sich hosten, teilen und mit einem Lizenzmodell
vermarkten?

## 1. Ist-Stand (geprüft im Code/Paket)

| Baustein | Umfang | Bewertung |
|---|---|---|
| Büro-Pausen | 138 Übungen, Fotopaare, Programme, Erinnerungen, Kalender (.ics), Auszeiten, Serie | voll |
| Studio-Training | 310 Übungen mit Fotopaar, Kraftwerte/1RM, Leistungs-Checks, Pausen-Timer, RPE, Spiele, Technik, Deload, Coach | sehr breit |
| Fortschritt | Wochen, Monat, Jahreslandschaft (3D), Analyse je Übung/Muskel, PRs, Trends, Vergleich Vorwoche | voll |
| Motivation | Serie, Meilensteine (ohne Druck), Feiern, Story-Karten zum Teilen | gut |
| Assistent | „Frag Kineo" – regelbasiert, ehrlich, ohne Cloud | gut, bewusst ohne KI |
| Daten | lokal, Schema-Migration, Geräte-Sync (optional, OneDrive), Sicherung/Import, CSV-Export | voll |
| Offline | Service Worker, Hülle + Übungsbilder, Update-Hinweis | voll |
| Zugänge | PWA (Handy/Tablet/Desktop), Launcher-Verknüpfungen, Installationshinweis | voll |
| Anbindungen | Microsoft-Konto (Profil, Sync), Spotify (optional), Kalender (.ics), Wecker/Wake-Lock, Kamera/Barcode | voll (bewusst kein Health-Import) |
| Hosting | `dist/` hochladen, 404-Fallback, Header, Selbsttest | minimal |

## 2. Gaps des Gremiums (und wie sie geschlossen wurden)

### 2.1 Monetarisierung fehlte vollständig – **jetzt umgesetzt**

Bisher war die App erklärt „kostenlos, nicht kommerziell" (LegalDialog). Für Einnahmen fehlte
jede Grundlage. Umgesetzt: **offline-prüfbares Lizenzmodell ohne Server**:

- `src/lib/licence.ts` – Lizenzschlüssel = signierter Text `KINEO-PRO-1.<payload>.<signatur>`,
  ECDSA P-256 (WebCrypto), Payload `{v, tier, sub, exp}`. Prüfung komplett auf dem Gerät.
- `src/lib/use-licence.ts` – lädt den öffentlichen Schlüssel aus `kineo-web.json › licence.publicKey`
  und prüft den gespeicherten Schlüssel. **Ohne eingetragenen publicKey bleibt alles frei.**
- `src/components/licence-panel.tsx` – Profil › **Lizenz**: Zustand (Frei/Freigeschaltet),
  Inhaber, Gültig bis, Schlüsselfeld „Schlüssel prüfen", „Entfernen", Preis-/Kontaktangabe.
- `src/components/pro-gate.tsx` – `ProGate` blendet Pro-Funktionen hinter einen Hinweis;
  eingebaut vorerst bei der **Jahreslandschaft**. Weitere Gates lassen sich mit einer Zeile setzen.
- `tools/licence-keygen.mjs` – Betreiber: `init` (Schlüsselpaar), `key --tier pro --sub … --days N`
  (Lizenzschlüssel), `check --key …`. Der private Schlüssel liegt in `tools/licence-private.json`
  (in `.gitignore`).
- `qa/licence-check.ts` – Signatur, Ablauf, Manipulation, fremder Schlüssel, leerer/ kaputter
  Schlüssel, Speichern/Freischalten/Zurücknehmen, Standard bleibt frei. (43 Prüfungen grün)
- **Im Browser durchgespielt:** publicKey + Preis in `kineo-web.json` → Lizenzbereich zeigt
  „Frei", Schlüssel eingefügt → „Freigeschaltet", Inhaber, Gültig bis 27.12.2027.

Ehrlich: Das ist eine Lizenzprüfung, **kein Kopierschutz** – ein Schlüssel ist weitergebeben
möglich. Bei Offline-Produkten ohne Server ist das der übliche Stand; für „weitergeben
unterbinden" bräuchte es ein Konto-Backend.

### 2.2 Weiterhin offen (Betreiber, nicht Code)

| Gap | Warum | Wer |
|---|---|---|
| Impressum/Adresse (`publisher`) | ohne Angaben keine öffentliche Seite | Betreiber |
| Rechtstexte (Datenschutz, Art. 9, AVV, AGB/Lizenzbedingungen) | gesetzlich | Betreiber/Legal |
| Preis/Bezahlweg | das Modell prüft Schlüssel, nimmt aber **kein Geld** – Bezahlung läuft außerhalb (Rechnung, Paddle/Gumroad, Shop) | Betreiber |
| `KINEO_PUBLIC_URL`, GitHub-Remote, Deployment-Token | CI/Deploy | Betreiber |
| Domain/Hosting | öffentliche Adresse | Betreiber |
| Harter Kopierschutz | siehe 2.1 | nur mit Backend |

### 2.3 Produktliche Lücken (bewusst)

- **Kein Health-/Fitness-Import** (Apple Health, Google Fit, Strava, Garmin): bewusst kein
  Cloud-Datentransfer; wäre als eigener Export-/Import-Weg (Datei) nachrüstbar.
- **Keine Cloud-Konten**: Geräte-Sync über die eigene OneDrive, optional.
- **Erinnerungen bei geschlossenem Browser**: nur mit Push-Server (bewusst nicht).
- **Video-Clips**: bewusst keine; Foto-Paar + Phasen-Hinweise (Konzept in `docs/55`).

### 2.4 Technik (keine Blocker)

- Hauptchunk 1,95 MB (Ursache `src/i18n/ui-en.ts` 294 kB) – i18n-Split wäre die größte
  Ladezeit-Verbesserung.
- `home.tsx` (~4.300 Zeilen) – Wartbarkeit, kein Funktionsmangel.
- Verlauf wächst unbegrenzt (Warnung greift jetzt).

## 3. Empfohlene Vermarktungs-Struktur

1. **Free**: alles, was die App heute kann (Büro-Pausen, Studio-Übungen, Fortschritt, Offline).
2. **Pro (Lizenzschlüssel)**: Jahreslandschaft, Analyse-Modul, eigene Programme, unbegrenzte
   Monatsrückblicke – jeweils per `ProGate`.
3. **Verkauf**: Lizenzschlüssel per E-Mail/Rechnung oder über einen Reseller; Preis und Kontakt
   stehen in `kineo-web.json › licence`.
4. **Teams/Partner** (später): Staffelpreise, gleiche Prüfung.

## 4. Reihenfolge der nächsten Schritte

1. Betreiber: `publisher` + Rechtstexte + `licence.publicKey` in `kineo-web.json`.
2. Pro-Funktionen benennen und mit `ProGate` versehen (eine Zeile je Funktion).
3. Preis/Weg festlegen (Rechnung, Reseller) und `licence.price`/`licence.contact` setzen.
4. `npm run check`, `npm run qa`, Upload von `dist/`.
5. Beta-Kreis, Rückmeldungen (Profil › Meine Rückmeldungen → `publisher.email`).
