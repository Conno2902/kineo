# Kineo – Welle 14 „Dein Rhythmus“

Stand 25.11.2026 · App-Stand „Welle 14“ · baut auf Welle 13 (live) auf.

## 0. Ergebnis in Kürze

| Baustein | Vorher (gemessen) | Jetzt |
|---|---|---|
| 14.1 Tagesform im Studio | 1 Tipp (3 Stufen) setzte alle vier Werte gleich. Wo der Muskelkater sitzt: nicht erfassbar. Die Erholungs-Ampel berücksichtigte die Tagesform bei 0 von 10 Muskeln. Eine vorhandene 4-Fragen-Leiste wurde nirgends angezeigt. | Unter „Wie fühlst du dich heute?“ optional **Schlaf** (schlecht/okay/gut), **Muskelkater** (stark/leicht/keiner) und **wo** (6 Bereiche). Die Ampel färbt diese Bereiche gelb bzw. rot, der Vorschlag „Heute dran“ wechselt den Schwerpunkt, nach schlechtem Schlaf gibt es weniger Sätze und mehr Reserve. Je Tag ein Eintrag im Verlauf (70 Tage). |
| 14.2 Wochenrückblick mit Befindens-Radar | Das Radar aus Welle 11 verglich mit dem ersten Eintrag bzw. dem Programmstart, nicht mit der Vorwoche. 0 von 6 Folien im Wochenrückblick zum Befinden. Kein Satz, der Befinden und Verhalten verbindet. Schlaf/Stimmung waren nicht auswertbar, weil die Tagesform täglich überschrieben wurde. | **Fortschritt › Woche: „Woche gegen Vorwoche“** im Wochen-Einblick – erst der Satz, auf Wunsch Radar mit 5 Achsen (Energie, Nacken & Rücken, Schlaf, Stimmung, Bewegung), Tabelle als Textfassung, Tendenzpfeile und **ein Satz**, z. B. „Nacken & Rücken besser als letzte Woche – dazu passen 5 Pausen für Nacken und Rücken, 4 davon am Nachmittag.“ Dieselbe Folie im Wochenrückblick, der Satz auch in Teams/Mail-Rückblick und in „Wie war meine Woche?“. |
| 14.3 „Plane meinen Tag“ | Frag Kineo verstand 0 von 6 Tagesplan-Sätzen: „Plane meinen Tag“ startete eine einzelne 3-Minuten-Pause. | **Blatt „Dein Tag mit Bewegung“**: 3–5 Pausen gleichmäßig über den Tag (mit Outlook in freien Lücken, bevorzugt direkt nach Terminblöcken ab 45 Min; ohne Kalender im Raster der Arbeitszeit). Je Pause Zeit, Inhalt, Grund, Übungen; einzeln abwählbar, Anzahl ±. Eingetragen wird **erst nach „Ja, n Pausen in Outlook eintragen“**; ohne Outlook als Erinnerungszeiten bzw. „Nur in Kineo merken“. Erreichbar über Planen (Kopf), Befehlsleiste und Frag Kineo (Text/Sprache, auch „morgen“). |
| 14.4 Eigene Programme aus Lieblingsübungen | Büro: Herz im Übungsdetail und Filter – aber an 0 Stellen nutzbar. Studio: kein Herz an Übungen (nur Stern für gespeicherte Workouts). Frag Kineo: „Zeig meine Favoriten“ nicht verstanden. | **Herz an jeder Übung**: Büro (Detail + neu im Player), Studio (Übungsdetail). **„Mein Programm“** aus den zuletzt gemerkten Lieblingsübungen (höchstens 8 im Büro, 12 im Studio): Büro → starten oder im Baukasten anpassen; Studio → als eigenes Workout öffnen (Sätze, Takt, Seiten aus Welle 13). Eine gemeinsame Liste, Geräte-Sync wie bisher. |
| Frag Kineo | 12 von 17 Sätzen zu diesen Themen falsch verstanden (z. B. „Was hat sich verbessert?“ → Datenschutz). | 3 neue Anliegen (Tag planen, Tagesform, Lieblingsübungen) in Deutsch und Englisch; alle bisherigen Prüfsätze unverändert richtig. |

Offene Rückmeldungen vor Beginn: keine (in OneDrive › Apps › Kineo liegt noch keine Kineo-Feedback.csv).

## 1. Auftrag bewertet und geschärft

- **14.1** „Fließt in die Erholungs-Ampel“ ist nur ehrlich, wenn die Ampel dem Körpergefühl Vorrang gibt: Muskelkater deckelt die Erholung (stark ≤ 45 % = rot, leicht ≤ 75 % = gelb, mindestens 36 bzw. 18 Stunden). „Muskeln frisch“ hebt angegebene Bereiche wieder auf.
- **14.2** Fünf Achsen aus dem Konzept, aber **nur aus vorhandenen Quellen**: Energie und Nacken & Rücken aus dem wöchentlichen Befinden, Schlaf aus der Tagesform im Studio, Stimmung aus dem Gefühl nach der Pause (frischer/gleich/müder) und der Tagesform „Kopf“, Bewegung als Minuten (150 Min/Woche = volle Achse, WHO). Fehlt eine Quelle, bleibt die Achse leer („–“) – nicht raten. Der Satz beschreibt einen **Zusammenhang, keine Ursache** („dazu passen …“).
- **14.3** „Trägt erst nach deinem Ja ein“ = eigener, eindeutig beschrifteter Knopf; abgewählte Pausen werden nie eingetragen; schon eingetragene (±10 Min) werden markiert statt doppelt angelegt.
- **14.4** „Favoriten“ meint im Studio weiterhin gespeicherte Workouts (Plan › Favoriten) – das bleibt so; Lieblingsübungen heißen in der Oberfläche „Lieblingsübung“, im Büro bleibt das Herz.

## 2. Messung (Auszug)

- Studio-Start: `ReadinessStrip` (4 Fragen) 0 Aufrufstellen; Schnellwahl setzt `sleep = muscles = mind = energy`.
- `recoveryOf()` hatte keinen Eingang für die Tagesform; `suggestFocus()` (Vorschlag „Heute dran“) ebenfalls nicht.
- Frag Kineo, 17 Probesätze: falsch bei „Plane meinen Tag“, „Plan meinen Tag mit Pausen“, „Verteile Pausen über den Tag“, „Trag Pausen in meinen Kalender ein“, „Wann habe ich heute Zeit für Pausen?“, „Plan my day“, „Ich habe schlecht geschlafen“ (nur Wissen, nichts gespeichert), „Ich habe Muskelkater in den Beinen“ (→ „Pause: Beine“), „Was hat sich verbessert?“ (→ Datenschutz), „Mein Programm aus Lieblingsübungen“, „Zeig meine Favoriten“, „Lieblingsübungen“.
- Lieblingsübungen Büro: Herz + Filter vorhanden, Verwendung in Plänen 0. Studio: 0.

### Weitere grundlegende Befunde (aufgenommen und behoben)

1. **Pause direkt nach der Mittagspause bekam den falschen Inhalt.** Die Mittagspause zählt im Planer als belegt; die Pause danach galt deshalb als „nach 60 Minuten Terminen am Stück“ und bekam „Nacken & Schultern lösen – Du kommst aus 60 Minuten Terminen …“. Betroffen: Wochenplaner, Tageslinie, automatisches Eintragen. Jetzt: nach dem Mittag „Kreislauf ankurbeln – Nach dem Mittag sinkt die Energie …“. Gleiches für den Arbeitsbeginn im Tagesplan.
2. **Tagesform ohne Verlauf.** Sie wurde täglich überschrieben – Schlaf und Stimmung ließen sich nie über Wochen vergleichen. Jetzt ein Eintrag je Tag (70 Tage, mit Geräte-Sync).
3. **Frag Kineo schloss sich bei jeder Aktion** – auch wenn nur etwas gespeichert wurde. Die Tagesform aus dem Gespräch speichert jetzt, ohne das Gespräch zu schließen.

## 3. Umsetzung

| Datei | Inhalt |
|---|---|
| `src/lib/recovery.ts` | `recoveryOf(sessions, now, felt?)`: Muskelkater-Bereiche deckeln Erholung, Begründung nennt Muskelkater/Schlaf; `feltOf`, `feltSummary`, `REC_AREA_IDS`; Hook rechnet nur bei geänderter Tagesform neu. |
| `src/lib/gym-plan.ts` | `Readiness.sore` (Bereiche), `withReadiness()` (Tagesform + Verlauf), schlechter Schlaf → mindestens „mittel“. |
| `src/lib/gym-store.ts` | `formLog` (Verlauf der Tagesform). |
| `src/components/training/felt-detail.tsx` | Zeile „Schlaf und Muskelkater angeben · optional“ mit Schlaf, Muskelkater, Bereichen. |
| `src/components/training/training-tab.tsx` | Ampel mit Tagesform, Vorschlag folgt bei Muskelkater der Ampel, Hinweis zu Umfang/Reserve; Herz im Übungsdetail; „Mein Programm“ in der Bibliothek; Anfragen aus Frag Kineo (Lieblingsübungen, Erholung). |
| `src/lib/week-review.ts`, `src/components/week-compare.tsx` | Woche gegen Vorwoche (Berechnung, Satz, Vorschlag) und Anzeige (Radar mit 5 Achsen + Tabelle). |
| `src/components/week-story.tsx` | Folie „Woche gegen Vorwoche“. |
| `src/lib/day-plan.ts`, `src/components/day-plan-sheet.tsx` | Tagesplan (gleichmäßig verteilt, Termine bevorzugt, Mittag/Ankommen frei, höchstens 1 Pause/Stunde bei wenig Restzeit, nächster Arbeitstag nach Feierabend) und Blatt mit Ja-Knopf. |
| `src/lib/slots.ts` | `notAfterLunch()` (Befund 1). |
| `src/lib/favorites.ts` | `myProgramIds()`, `toggleFavIn()`. |
| `src/pages/home.tsx` | Woche gegen Vorwoche, Tagesplan (Planen-Kopf, Befehlsleiste, Frag Kineo), „Mein Programm“ in Büro › Übungen, Herz im Player, Tagesform aus Frag Kineo, Mittags-Korrektur. |
| `src/lib/assistant-brain.ts`, `assistant.ts`, `assistant-suggest.ts`, `assistant-bridge.ts` | Anliegen `dayplan`, `readiness`, `favorites`; Wochen-Satz in „Wie war meine Woche?“; 7 neue Vorschläge beim Tippen. |
| `src/i18n/ui-en-w14.ts` | 125 englische Texte. |

## 4. Prüfungen

- **Neu `qa/w14-check.ts`**: 146 Prüfungen (Ampel je Bereich/Stärke, Schlaf, Verlauf, Woche gegen Vorwoche inkl. Satz, leere/erste Woche, Verschlechterung mit Vorschlag, Tagesplan 3/4/5 Pausen ohne Kalender, Lücken mit Kalender, Mittag/Ankommen, wenig Restzeit, nächster Arbeitstag, Mittags-Korrektur, „Mein Programm“, 31 Sätze Frag Kineo DE/EN inkl. Abgrenzung, alle neuen Vorschläge DE/EN).
- `qa/i18n-check.ts` um die neuen Dateien und Achsen erweitert: 0 fehlende Übersetzungen.
- Alle bisherigen Prüfskripte grün (Frag Kineo: 367/367, 545/545, 19/19, 20/20 …).
- **Browser (`w14test.mjs`)**: Handy 390×844 und 360×640, Desktop 1280×800, hell/dunkel, Englisch, „Bewegung reduzieren“ – **113/113**: Tagesform → Ampel/Erholung, Woche gegen Vorwoche (Radar auf Wunsch, Folie), Tagesplan (Anzahl, Abwählen, Übernehmen, aus Frag Kineo, Freitagabend → Montag), Lieblingsübungen Büro/Studio (+ Herz im Player), Tagesform aus Frag Kineo. Screenshots selbst angesehen; daraufhin Schlaf-/Muskelkater-Zeilen am Handy gestapelt (Text war abgeschnitten), Radar-Tabelle am Handy unter das Radar gesetzt, Detailzeile am Desktop schmaler.
- **Regression (Browser)**: Welle 4 23/23, Welle 5 68/68, Welle 6 51/51, Welle 9 81/81, Welle 11 133/133, Welle 12 90/90, Welle 13 69/69. Zwei Funde dabei: (1) Kapitel „Woche“ wurde mit dem neuen Vergleich zu lang (3,7 statt ≤ 3,2 Bildschirmhöhen) → Vergleich in den Wochen-Einblick eingebettet, Radar auf Wunsch (jetzt 3,0). (2) Eine Welle-13-Prüfung (Uhr anhalten unter 3D-Last am Desktop) war unzuverlässig → Prüfung robuster gemacht, App unverändert.

## 5. Grenzen und offene Punkte

- Ein „Plane meinen Tag“ mit Outlook-Eintrag braucht die Firmen-Ausgabe mit verbundenem Kalender; in der Web-Ausgabe werden daraus Erinnerungszeiten.
- Englisch: „sore legs“ wird aus Sicherheitsgründen weiter als möglicher Schmerz behandelt (Hinweis auf ärztliche Abklärung); „DOMS“/„Muskelkater“ wird als Tagesform verstanden.
- Wöchentliche Zusammenfassung per Mail weiter nur auf Knopfdruck (kein Zeitplan-Werkzeug in dieser Umgebung, siehe docs/46).
- Nächste Idee (nicht umgesetzt): Tagesplan direkt aus der Tageslinie verschieben (Ziehen), Lieblingsübungen in der Pausen-Generierung leicht bevorzugen.
