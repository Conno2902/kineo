# Kineo für alle – Konzept Verbreitung, externe Nutzer, eigene Konten
Stand 17.11.2026 · Status: **Spur B ist seit 05.12.2026 im Aufbau** – siehe `50_Hosting_eigenstaendig.md`
für den aktuellen Stand (eigenes Repo, Azure Static Web Apps, `npm run build:web`).

> **Was sich gegenüber diesem Entwurf geändert hat:** Die Projektgrenze aus § 2 („Build-Konfiguration gesperrt,
> keine zweite Ausgabe in diesem Projekt möglich") gilt nicht mehr. Das Projekt liegt in einem eigenen
> Git-Repository, `vite.config.ts` und `package.json` sind bearbeitbar. Beide Ausgaben werden aus derselben
> Codebasis gebaut. Ein eigenes EU-Backend (§ 4, Spur B) ist **nicht** eingebaut – der Geräte-Sync läuft
> weiterhin ausschließlich über die eigene OneDrive der nutzenden Person.

## 0 Kurzfassung
- Kineo ist heute schon **mehrnutzerfähig im Unternehmen**: Anmeldung mit dem eigenen Firmenkonto, Daten je Person
  im Browser + in der **eigenen** OneDrive (Apps/Kineo/kineo-sync.json), Outlook/Teams jeweils an sich selbst.
- **Externe** (Partner, Freunde, Privatpersonen) sind mit der verwalteten App nur über B2B-Gastkonten im
  BearingPoint-Mandanten erreichbar: IT-Freigabe, Lizenz je Gast, M365-Funktionen (OneDrive, Outlook, Teams)
  laufen für Gäste nicht sinnvoll. Für „verbreitet nutzbar“ nicht tragfähig.
- **Empfehlung (Gremiumsbeschluss):** zweigleisig mit EINER Codebasis
  1. **Spur A – Firmen-Ausgabe (hier, sofort):** Managed App für Kolleg:innen härten und per Gruppe teilen.
  2. **Spur B – Öffentliche Ausgabe (Web-App/PWA):** eigene Domain, eigene Konten (Microsoft External ID:
     E-Mail-Code, Google, Microsoft), Daten in einem EU-Backend als „ein Dokument je Konto“ (gleiches Format wie
     kineo-sync.json). Outlook/Teams werden zu Kalenderdatei (.ics) und Browser-Benachrichtigung.
- **Harte Vorbedingung vor Spur B:** Klärung mit BearingPoint (Rechte am Code, Veröffentlichung, Herausgeber),
  Datenschutz (Gesundheitsdaten Art. 9 DSGVO) und Impressum/Haftung.

## 1 Gremium (Perspektiven)
| # | Rolle | Fragestellung |
|---|---|---|
| 1 | Produkt & Zielgruppe | Wer soll Kineo nutzen, was ist der Kern ohne Microsoft 365? |
| 2 | Identität & Zugang (IAM) | Wie meldet sich jemand ohne Firmenkonto an? |
| 3 | Lösungsarchitektur | Eine Codebasis, zwei Ausgaben – wie? |
| 4 | Daten & Synchronisation | Wo liegen Daten je Nutzer, Geräte-Abgleich, Export/Löschen |
| 5 | Datenschutz (DSGVO/TDDDG) | Gesundheitsdaten, Einwilligung, AVV, DSFA, Löschkonzept |
| 6 | Recht | Urheber-/Nutzungsrechte (Arbeitgeber), Impressum, Haftung, Medizinprodukt? |
| 7 | Lizenzen & Kosten | Power-Platform-Lizenzen intern/Gäste, Azure-Kosten extern |
| 8 | IT-Sicherheit | Token, Missbrauch, Härtung, Geheimnisse |
| 9 | Unternehmens-Compliance / IT | Gastrichtlinie, Freigaben, Markenauftritt |
| 10 | UX & Onboarding | Erststart, Einwilligung, ohne M365, Sprache |
| 11 | Inhalte & Bildrechte | Fotos (KI), Klänge, 3D, Schriften |
| 12 | Betrieb & Support | Hosting, Überwachung, Updates, Support-Kanal |
| 13 | Barrierefreiheit | Bedienbarkeit, Kontraste, Screenreader |

## 2 Ist-Analyse (aus dem Code, 17.11.)
- Verbindungen: Office 365 Users (Vorname), OneDrive for Business (Abgleich kineo-sync.json, ~7,5 KB je Person),
  Office 365 Outlook (Pausen-Einladungen, Kalenderblick, Mail an sich), Microsoft Teams (Notiz an sich, Erinnerung).
- M365-Zugriffe gebündelt in 5 Dateien: lib/m365.ts, lib/onedrive-sync.ts, lib/outlook-calendar.ts, lib/nudge.ts,
  (Nutzer: home.tsx, calendar-planner.tsx, gym-scheduler.tsx, assessment.tsx).
- Lokale Daten: ~32 Schlüssel „movelet:*“ im Browser – **nicht je Konto getrennt** (Risiko auf geteilten Geräten).
- Keine fest eingebauten Personendaten; Deutsch + Englisch vorhanden; Bereich „Daten & Datenschutz“ mit Export,
  Sicherung, Löschen vorhanden.
- Körperdaten: Geschlecht, Alter/Geburtsjahr, Größe, Gewicht, Taille, Ruhepuls, Zielgewicht → **Gesundheitsdaten**.
- Projektgrenze: Build-Konfiguration war in der verwalteten App gesperrt. **Seit 05.12.2026 aufgehoben:**
  eigenes Repository, `vite.config.ts` und `package.json` bearbeitbar, Web-Ausgabe über `npm run build:web`.

## 3 Optionen und iterative Bewertung
### Runde 1 – Optionen
| Opt. | Weg | Kurz |
|---|---|---|
| O1 | Managed App intern teilen | Kolleg:innen per Person/Gruppe, Abspielrecht |
| O2 | B2B-Gäste im BearingPoint-Mandanten | Externe als Gast einladen, App teilen |
| O3 | Power Pages | Externe Website mit Anmeldung, Daten in Dataverse |
| O4 | Eigene Web-App (PWA) + External ID + EU-Backend | öffentlich, eigene Konten |
| O5 | Eigene Web-App ohne Konto (nur Gerät + Datei-Export) | schnellster öffentlicher Start |

### Runde 2 – Kritik je Perspektive
| Kriterium | O1 | O2 | O3 | O4 | O5 |
|---|---|---|---|---|---|
| Externe erreichbar | – | begrenzt | ja | ja | ja |
| Eigenes Konto je Nutzer | ja (Firma) | ja (Gast) | ja | ja | nein |
| Aufwand | gering | mittel (IT) | hoch (Neubau auf Dataverse) | mittel–hoch | gering–mittel |
| Laufende Kosten | Lizenzen intern | Lizenz je Gast | Kapazität/Nutzerpakete | gering (Free-Tiers) | sehr gering |
| M365-Funktionen | voll | für Gäste kaum | nein | optional per „Microsoft verbinden“ | nein |
| Datenschutzlast | bei BearingPoint | bei BearingPoint, Gäste im Firmenverzeichnis | mittel | hoch (Herausgeber) | gering |
| Skalierung auf viele | Firma | schlecht | gut | sehr gut | sehr gut |
Befunde:
- O2: Gäste brauchen Einladung durch Admin/Gast-Einlader, eine passende Lizenz, eigenes Browserfenster; OneDrive/
  Outlook/Teams würden im BearingPoint-Mandanten verbunden, wo der Gast weder Postfach noch OneDrive hat.
  Privatpersonen ins Firmenverzeichnis aufzunehmen widerspricht i. d. R. der Gastrichtlinie. → nur Einzelfall.
- O3: Neubau der Oberfläche auf Dataverse, Kosten je angemeldetem Nutzer – unverhältnismäßig.
- O5: deckt „eigene Konten“ nicht ab, aber idealer **Zwischenschritt** (Gastmodus ohne Konto in O4).
### Runde 3 – Beschluss
O1 sofort (Spur A) + O4 mit O5 als „Ohne Konto ausprobieren“-Einstieg (Spur B). O2 nur für einzelne Geschäftspartner
nach IT-Freigabe. O3 verworfen.

## 4 Zielarchitektur
```
            ┌───────────── gemeinsamer Kern (src/: Übungen, Training, Spiele, Coach, UI, i18n) ─────────────┐
            │                         lib/platform/ (NEU, eine Schnittstelle)                               │
            │   identity · storage(sync) · calendar · notify · mail                                          │
            └───────────────┬─────────────────────────────────────────────┬────────────────────────────────┘
       Ausgabe A: Managed App (dieses Projekt)                 Ausgabe B: Öffentliche PWA (eigenes Repo)
       platform/m365: Office365Users, OneDrive,                platform/web: MSAL + External ID,
       Outlook, Teams (wie heute)                              REST /api/me/doc, .ics, Web Push
```
Spur B technisch:
- Hosting: statische Web-App (z. B. Azure Static Web Apps, EU-Region), eigene Domain, HTTPS, PWA (offline, installierbar).
- Anmeldung: Microsoft Entra External ID (externer Mandant): E-Mail + Einmalcode, Google, Microsoft-Konto;
  MSAL im Browser, kein Geheimnis im Client. Bis 50.000 aktive Nutzer/Monat ohne Grundgebühr.
- Backend: 4 Endpunkte, Token-Prüfung, Speicherung „ein JSON-Dokument je Konto“ (EU, verschlüsselt):
  `GET /api/me/doc` · `PUT /api/me/doc` (ETag, Konfliktlösung = vorhandenes mergeStores) · `GET /api/me/export` ·
  `DELETE /api/me` (Konto + Daten löschen). Optional später: Partner-/Teamfunktionen.
- Ersatz M365: Outlook-Einladung → „In Kalender übernehmen“ (.ics, auch Serie); Teams-Erinnerung → Browser-Push;
  Vorname → aus Konto/Profil. Optional „Microsoft 365 verbinden“ (Graph, delegiert) für Firmen-Nutzer.
- Ohne Konto: alles lokal, jederzeit „Konto anlegen und Daten übernehmen“.

## 5 Datenschutz & Recht (Pflichtpaket vor Spur B)
1. **Herausgeber & Rechte klären (Blocker):** Code entstand im Arbeitskontext mit Firmenwerkzeugen → Nutzungsrechte
   liegen ggf. beim Arbeitgeber (§ 69b UrhG). Schriftliche Freigabe BearingPoint (Führungskraft + Legal) oder
   BearingPoint als Herausgeber. Ebenso: Darf Copilot/App Builder-Ergebnis privat/öffentlich verwendet werden?
2. Datenschutzerklärung (Art. 13 DSGVO), Impressum (§ 5 DDG, sobald geschäftsmäßig/öffentlich).
3. Gesundheitsdaten (Gewicht, Taille, Ruhepuls …): **ausdrückliche, gesonderte Einwilligung** (Art. 9 Abs. 2 a),
   freiwillig – App funktioniert ohne; Widerruf = Löschen. Standard: Körperdaten bleiben nur auf dem Gerät,
   Cloud-Abgleich nur nach Zustimmung.
4. Auftragsverarbeitung (Art. 28) mit Hosting/Identitätsanbieter; EU-Datenhaltung.
5. DSFA (Art. 35) empfohlen wegen Gesundheitsdaten; Verzeichnis der Verarbeitungen; Löschkonzept
   (inaktive Konten z. B. nach 24 Monaten mit Vorwarnung).
6. Mindestalter 16 (Art. 8) oder Elternzustimmung.
7. TDDDG § 25: nur technisch notwendige Speicherung, **kein Tracking**, keine Werbe-/Analyse-Cookies → kein Banner nötig.
8. Gesundheitshinweis/Haftung: „keine medizinische Beratung“, Warnzeichen, bei Beschwerden Arzt; „Fitnessalter“,
   Kalorien, Puls-Zonen als Orientierung kennzeichnen → kein Medizinprodukt (keine Diagnose-/Therapie-Zweckbestimmung).
9. Nutzungsbedingungen (kostenlos, ohne Gewähr, Missbrauch, Kündigung).
10. Bildrechte: KI-Fotos nur mit Generator, dessen Bedingungen öffentliche Nutzung erlauben; keine echte Person
    nachbilden; Klänge sind selbst erzeugt; Schriften/Icons Lizenzen prüfen (Liste in docs/ führen).

## 6 Sicherheit
Token-Prüfung (Aussteller, Zielgruppe, Ablauf) in jedem Endpunkt · Datenzugriff nur über Konto-ID aus dem Token ·
Ratenbegrenzung, Größenlimit Dokument (z. B. 1 MB) · strikte CSP, keine Fremd-Skripte · Abhängigkeiten prüfen ·
Geheimnisse nur im Schlüsseltresor · Backups mit Ablauf · Protokolle ohne Gesundheitsdaten · Bot-Schutz bei Registrierung.

## 7 Kosten (Größenordnung, vor Bestellung prüfen)
- Spur A: Power-Platform-Lizenz der Nutzer gemäß BearingPoint-Vertrag (Code-Apps: Premium-Berechtigung je Nutzer);
  mit IT klären, ob vorhanden.
- Spur B: External ID bis 50.000 aktive Nutzer/Monat frei; Hosting/Backend/Speicher im Bereich weniger Euro bis
  niedriger zweistelliger Betrag pro Monat bei einigen Tausend Nutzern (Schätzung); Domain ~10–20 €/Jahr.

## 8 Umsetzungsplan
### Spur A – hier im Projekt (Managed App) · nach Ihrem Ja
| Schritt | Inhalt | Wer |
|---|---|---|
| A1 | Daten je Konto trennen: Speicherschlüssel mit Konto-Kennung, einmalige Übernahme der vorhandenen Daten | hier |
| A2 | Plattform-Schnittstelle lib/platform (identity, sync, calendar, notify, mail) – alle M365-Zugriffe dahinter | hier |
| A3 | Robust ohne Verbindungen: fehlt OneDrive/Outlook/Teams (z. B. Gast), Funktionen ausblenden statt Fehler | hier |
| A4 | Erststart für neue Personen: kurze Einführung, Körperdaten freiwillig mit Einwilligung, „was wird wo gespeichert“ | hier |
| A5 | Seite „Rechtliches“: Datenschutzhinweis, Gesundheitshinweis, Kontakt | hier (Texte prüfen Sie/Legal) |
| A6 | Kalender-Datei (.ics) als Alternative zu Outlook (nützt auch Spur B) | hier |
| A7 | Tests, Typprüfung, Lint, Klicktest | hier |
| A8 | Veröffentlichen | nach Ihrem Ja |
| A9 | Teilen mit Personen/Sicherheitsgruppe (Abspielrecht); Hinweis: Teilen gibt keinen Zugriff auf Daten anderer | nach Ihrem Ja |
| A10 | Lizenzfrage + Gruppen-Freigabe mit IT | Sie/IT |

### Spur B – Öffentliche PWA (eigenes Repository, z. B. im Code-Bereich von Copilot)
| Schritt | Inhalt | Wer |
|---|---|---|
| B0 | Freigabe BearingPoint/Herausgeber, Name/Marke, Budget | Sie |
| B1 | Repo aus gemeinsamem Kern + platform/web, Build als PWA | Code-Bereich |
| B2 | Azure: Abo, Ressourcengruppe EU, Static Web App, Funktions-API, Speicher, Schlüsseltresor | Sie (Portal) + Vorlagen |
| B3 | External ID: externer Mandant, App-Registrierung (SPA + API), Benutzerflow E-Mail-Code/Google/Microsoft, Branding | Sie (Portal) |
| B4 | API /me/doc, /me/export, DELETE /me inkl. Tests | Code-Bereich |
| B5 | Rechtstexte final, DSFA, AVV | Sie/Legal |
| B6 | Sicherheitsprüfung, Last-/Klicktest, Barrierefreiheit | Code-Bereich |
| B7 | Geschlossene Beta (20–50 Personen), Feedback | Sie |
| B8 | Öffentlicher Start, Support-Adresse, Überwachung | Sie |

### Spur C (optional) – einzelne Geschäftspartner als B2B-Gäste
Nur nach IT-Freigabe: Gast einladen (Admin/Gast-Einlader), Lizenz prüfen, App teilen, Hinweis „eigenes
Browserfenster“; Gäste nutzen Kineo ohne OneDrive/Outlook/Teams (dank A3).

## 9 Offene Entscheidungen
E1 Herausgeber: BearingPoint oder privat? · E2 Zielgruppe Spur B: nur Partner/Freunde oder wirklich öffentlich? ·
E3 Startfreigabe Spur A (A1–A7 jetzt bauen) · E4 Körperdaten in der Cloud: Standard aus (empfohlen) oder an?
