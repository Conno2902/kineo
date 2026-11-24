# 42 · Welle 9: „Erholung & Vergleich“ (23.11.2026)

## 1. Ergebnis auf einen Blick

| Baustein | Was Nutzer sehen | Warum |
|---|---|---|
| **Erholungs-Ampel** (Studio-Start) | Zeile „Schultern erholen sich (~22 h) · Beine fast erholt · Rest frisch“ mit sechs Ampel-Punkten; antippen öffnet die Muskelkarte in Ampelfarben, Prozent und „frisch in …“ je Bereich, einen passenden Vorschlag („Workout: Ziehen“) und „So rechnet Kineo“. Passt das geplante Workout nicht zur Erholung, schlägt Kineo einen Tausch vor. | Fitbod-Prinzip („Recovery“-Karte), aber nachvollziehbar erklärt; ersetzt die bisherige Ja/Nein-Logik „in den letzten 48 h trainiert“. |
| **Live-Vergleich** (Studio-Player) | Während des Satzes: „+2,5 kg vs. letztes Mal“, „Rekord ab 7 Wdh.“ bzw. golden „Rekord in Reichweite!“, darunter die Geist-Leiste „Gegen letztes Mal 0 / 1.800 kg“. In der Satzpause: „Letztes Mal überholt · +29 %“ (plus Ansage und Vibration). | Hevy-„Live PR“ und Peloton/Strava-„Ghost“: gegen sich selbst antreten motiviert ohne Vergleich mit anderen. |
| **Monatsrückblick als Story** | Vollbild-Story mit Fortschrittsbalken: Monats-Mosaik (jeder aktive Tag als eigenes Bewegungs-Bild), Büro, Studio (inkl. „so viel wie 3,3 Linienbusse“), Rhythmus („Vormittags-Beweger“, Tagesuhr), Highlights (Serie, stärkster Tag, Bestleistungen), Abschluss mit Vormonatsvergleich und „Als Bild teilen/sichern“ (1080 × 1920). Antippen blättert, Halten pausiert, Pfeiltasten, Escape. | „Wrapped“-Effekt mit Substanz: jede Folie zeigt eigene Daten. |
| **Hinweis am Monatsanfang** | 1.–7. des Monats: „Dein November ist fertig – Ansehen“ (einmal, ausblendbar) auf Heute und im Studio-Start. | Der Rückblick kommt zum Nutzer, ohne zu drängen. |
| **Planen in Kapiteln + Tageslinie** (Büro) | Kapitel **Heute · Woche · Erinnern · Wege** statt einer langen Seite. „Heute“ zeigt die Tageslinie: erledigte Pausen, geplante Erinnerungen bzw. Kalenderlücken, Termine, Mittag, „Jetzt“ und farbig die Sitzzeit seit der letzten Bewegung; Status „Nächste Pause 13:00 · in 2 Std. 48 Min.“; „Heute im Überblick“ als Liste. | Der Tag auf einen Blick; Einstellungen sind ein Kapitel weiter statt unter dem Wochenplaner. |
| **Klarheit nebenbei** | Heute-Kachel heißt ohne Kalender „Nächste Pause“ (statt „Kalender aus“) und öffnet die Tageslinie; Einstellungssuche führt direkt ins richtige Planen-Kapitel; Büro-Heute und Muskel-Explorer zeigen dieselbe Ampel; der Studio-Start widerspricht dem Wochenplan nicht mehr. | Weniger Sackgassen, eine Sprache für Erholung. |
| **Frag Kineo** | „Wie war mein Monat?“, „Monatsrückblick“, „letzter Monat“ → Zahlen in einem Satz + Knopf „Monatsrückblick ansehen“ (mit „zeig/öffne“ direkt); „Tageslinie“ springt zu Planen › Heute. | Assistent kennt die neuen Bereiche. |

## 2. Fachliche Grundlagen

* **Erholung:** Jeder erledigte Arbeitssatz ermüdet den Hauptmuskel voll, mitarbeitende Muskeln halb (wie die Wochenanalyse); 0–1 Wdh. in Reserve zählen 15 % mehr, ≥ 4 Wdh. 20 % weniger. Die Ermüdung klingt linear ab: Basis bei 6 harten Sätzen 60–66 h (Beine, Rücken, Brust, Gesäß), 44–48 h (Schultern, Arme), 36–40 h (Rumpf, Waden); mehr Sätze → länger (bis × 1,27), weniger → kürzer. Ab 90 % „frisch“, 60–89 % „fast erholt“, darunter „erholt sich“. Workouts ohne Satzdaten (HIIT, Spiele) werden grob nach Schwerpunkt und Dauer berücksichtigt; Mobility nicht. Orientierung: ACSM-Empfehlung (dieselbe Muskelgruppe frühestens nach ~48 h wieder fordernd), Schoenfeld 2016/2019 (Frequenz, Volumen). Die App sagt ausdrücklich: Schätzung, Körpergefühl hat Vorrang.
* **Vorschlag:** Ganzkörper, wenn alles frisch ist; sonst der Schwerpunkt mit den frischesten Hauptmuskeln (Unterkörper, Oberkörper, Ziehen, Drücken); ist alles müde, „locker oder Mobility“. Derselbe Vorschlag steuert die Automatik „Schwerpunkt: auto“.
* **Rekord-Schwelle:** geschätztes Maximum (Epley, bis 15 Wdh.) wie bei der bestehenden Bestleistungs-Erkennung; angezeigt nur, wenn es eine frühere Leistung gibt.

## 3. Geprüft (23.11., lokal)

| Prüfung | Ergebnis |
|---|---|
| Erholungs-Modell (qa/recovery-check.ts) | 2.033 Prüfungen, 0 Fehler (Monotonie, Grenzen, Grammatik DE/EN, 2.000 Zufallsprofile) |
| Monatsrückblick + Live-Vergleich (qa/month-check.ts) | 699 Prüfungen, 0 Fehler (Zahlen, Bestleistungen, Serie mit Auszeit, Hinweis, Rekord-Schwelle für 2.000 Kombinationen) |
| Frag Kineo Monat/Tageslinie (qa/assistant-w9-check.ts) | 20/20, Vorschläge 59/59 verstanden |
| Bestehende Assistenten-Suiten | 367/367, 1.633 Prüfungen, 100/100, 19/19, 30/30 – unverändert grün |
| Weitere QA (Studio, Technik, Signatur, Auszeit, Entwurf, Abläufe, Sync, Web, Posen) | alle grün |
| Übersetzungen | 3.492 Schlüssel, 0 fehlend |
| Typprüfung / Lint | 0 Fehler / 0 Fehler (37 Hinweise wie zuvor) |
| Browser (w9test.mjs) | Ampel 390/1280, Player 390/360×640/844×390/1280 ohne Scrollen, Bestleistung + „Letztes Mal überholt“, Story (Mosaik, 6 Folien, Auto-Weiter, Pause, Monatswechsel, PNG 1080×1920), Hinweis 2.12., Planen-Kapitel + Tageslinie, Einstellungssuche, Frag Kineo, Büro-Heute-Ampel |
| Stichproben | helles Design, „Bewegung reduzieren“ (kein Auto-Weiter, Mosaik sofort), Englisch ohne deutsche Reste |
| Bisherige Browser-Prüfungen | Wellen 4 (23/23), 5 (68/68), 6–8 (51/51) weiterhin grün; Welle 9: 81/81 |

## 4. Grenzen

* Die Erholungs-Ampel ist eine Schätzung aus Sätzen und Zeit; Schlaf, Stress und Muskelkater fließen nur über die Tagesform-Frage ein.
* Termine auf der Tageslinie gibt es nur mit Outlook-Kalender (Firmen-Ausgabe); in der Web-Ausgabe zeigt sie Erinnerungen, Mittag, erledigte Pausen und Sitzzeit.
* „Als Bild teilen“ nutzt das Teilen-Menü des Geräts, wo vorhanden; sonst wird das Bild gespeichert.

## 5. Vorschlag Welle 10 „Inhalt Büro“

„Wirkung“ je Büro-Übung · 3 neue Programme mit Studienbezug (z. B. „Hüfte & Beine gegen langes Sitzen“) · Wissenshappen in Übergängen · Studio „Training“ als Karten.
