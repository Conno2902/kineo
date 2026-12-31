# 61 – Gremium: Bevel-Analyse und Übertragung auf Kineo

Stand 27.12.2026. Fortsetzung von `docs/60`. Zwei Teile: (1) ganzheitliche Würdigung der App
aus Sicht eines Expertengremiums, (2) Recherche und Übertragung des Bevel-Konzepts.

## 1. Ist-Stand aus Gremiumssicht

| Achse | Befund | Note |
|---|---|---|
| Funktionsumfang | 138 Büro-Übungen, 310 Studio-Übungen (alle mit Fotopaar), Programme, Leistungs-Checks, 1RM, RPE, Erholungs-Ampel, Analyse, Jahreslandschaft, Spiele, Coach, Assistent, Kalender, Auszeiten, Serie | sehr breit, überschreitet „Fitness-App" deutlich |
| Design | dunkel/hell, Tokens in `index.css`, shadcn/Radix, eigene 3D-Figur, Fotorahmen, Feiern, Story-Karten | stimmig, eigenständig; wirkt dichter als Bevel |
| Usability | fünf Bereiche je Modus (Heute · Planen · Übungen · Fortschritt · Profil), Kapitel-Tabs, Tastenkürzel, Befehlspalette, Onboarding, Tour, Vorlesen | gut; Einstiegshürde: sehr viele Optionen auf einmal |
| Anbindungen | Microsoft-Konto (Profil, optionaler Sync über eigene OneDrive), Spotify, Kalender (.ics), Wake-Lock, Kamera/Barcode, Wecker; **kein** Health-/Wearable-Import | Lücke gegenüber Bevel |
| Architektur | React 19/TS/Vite 7, zwei Ausgaben aus einem Code, offline-fähig, Schema-Migration, 43 QA-Prüfungen, Lizenzen offline prüfbar | solide; Hauptchunk 1,95 MB, `home.tsx` ~4.300 Zeilen |
| Release Cycle | Version, Änderungsprotokoll, „Was ist neu?", wartender Service Worker, Beta-Kanal, CI | vorhanden |
| Vermarktung | Lizenzschlüssel offline, `ProGate`, Betreiber-Werkzeug | vorhanden |

## 2. Bevel – was die App ausmacht (Recherche 27.12.2026)

**Quellen:** bevel.health (Produktseite), help.bevel.health (Geräte-Einbindung), App Store,
screensdesign/gummble (UI-Analysen), Bevel-Feature-Requests.

**Kernidee:** „Your connected health coach" – Bevel führt Wearable-Daten zusammen und macht
daraus **drei Tageszahlen**: *Strain* (Belastung), *Recovery* (Erholung), *Sleep* (Schlaf),
dazu *Stress* und *Energy*. Alles andere (Biologisches Alter, Zyklus, Krafttraining, Journal,
Koffein, Wecker, Wasser, Widgets) hängt daran.

**Design:** sehr schlank – Startseite mit wenigen Karten (Strain · Recovery · Sleep), jede
Karte mit einer Zahl, einem Satz und einem Verlauf; Karten lassen sich anordnen; Erklärungen
als „Learn more"-Überlagerung statt Textwüste; ruhige Farbflächen, große Zahlen.

**Anbindungen (Stand der Recherche):** Apple Watch/Health, Garmin Connect (mit Grenzen: ein
Monat Historie, keine Tages-HRV, keine Garmin-eigenen Kraft-/Ernährungsdaten), Oura, Amazfit,
Google Health 2026. **Strava nur einseitig hinaus** (Bevel sendet Workouts zu Strava, importiert
aber keine). Also: Bevel ist stark bei **passiver** Datensammlung – und schwach bei manueller
Nutzung ohne Wearable.

## 3. Was davon zu Kineo passt – und was nicht

**Passt (und ist jetzt umgesetzt):** die **Balance-Auswertung** – Belastung, Erholung, Schlaf
als drei Ringe mit einem Satz und einem 7-Tage-Verlauf. Sie kommt **ohne Gerät** aus, weil
Kineo die Daten selbst hat: Pausen und Einheiten (Belastung), Muskel-Ampel + Tagesform
(Erholung), Tagesform/Check-in (Schlaf).

**Passt nicht / bewusst nicht:** Apple Health, Garmin, Oura, Google Health, Strava. Kineo hat
keinen Server und keine Anmeldung – eine Garmin-/Strava-Anbindung bräuchte Konten, API-Schlüssel
und Datentransfer zu Microsoft/Strava. Das widerspricht der Grundentscheidung („alles bleibt
auf dem Gerät"). **Das Gremium empfiehlt dagegen einen Datei-Weg** (Export/Import, z. B.
TCX/JSON), der lokal bleibt.

**Bevels „AI Coach"**: Kineo hat bewusst einen regelbasierten Assistenten ohne Cloud-KI –
ehrlich und datenschutzfreundlich.

## 4. Umsetzung (27.12.2026)

- `src/lib/balance.ts` – reine Logik: `balanceDays`, `averageOf`, `balanceVerdict`.
  Belastung = Minuten × RPE-Faktor (einmal) + Pausen; Erholung = Mittel aus Muskel-Ampel und
  Tagesform; Schlaf = Tagesform/Check-in. **Ohne Grundlage `null`** („–"), kein erfundener Wert.
- `src/components/balance-panel.tsx` – drei Ringe (Belastung/Erholung/Schlaf), ein Satz,
  7-Tage-Balken, Mittel über 14 Tage, Fußnote „Orientierung, kein Messwert".
- Neues Kapitel **Balance** im Fortschritt (neben Woche · Jahr · Erfolge · Verlauf).
- `qa/balance-check.ts` – ohne Daten keine Werte, Pause zählt, Tagesform 1 < 5, RPE wirkt,
  Mittel zählt nur Tage mit Werten, Deckel bei 100. **Alle Prüfungen grün.**
- Im Browser geprüft: Kapitel öffnet, Ringe zeigen „Belastung 74 · Erholung 60 · Schlaf –".

## 5. Nächste Runden (Gremium)

1. **Anbindungen per Datei** (lokal, ohne Server): Garmin-Aktivität als TCX/GPX/JSON einlesen
   und in der Balance als Belastung werten. Klein, datenschutzfreundlich.
2. **Bevel-Design übernehmen**: Startseite aufräumen – eine „Heute"-Karte mit drei Zahlen,
   Details erst beim Antippen („Learn more"-Muster).
3. **Stress/Energy**: Kineo hat „Energie" (Check-in) – als vierte Kennzahl in die Balance.
4. **Karten anordenbar**: Reihenfolge der Startkarten merken (wie Bevel).
5. Datenschutz-Text: „kein Wearable-Import, alles lokal" beibehalten.
