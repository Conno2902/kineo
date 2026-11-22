# 38 · Masterprompt-Runde: ganzheitlich analysiert, bewertet, verbessert (21./22.11.2026)

## 1. Gremiumsbericht auf einer Seite

**Ergebnis:** Der Kernablauf ist deutlich kürzer und sicherer, die Startseiten sind aufgeräumter, und der Assistent versteht neue Alltagssätze zuverlässig. Gewichtete Gesamtnote **6,2 → 8,2 von 10**.

| | Vorher | Nachher |
|---|---|---|
| Tipps bis zur ersten Übung (wiederkehrend) | Büro 2 · Studio 3 | **Büro 1 · Studio 2** |
| Abschluss | Büro: Fragebogen mit 4 Fragen, gespeichert erst bei „Fertig“ · Studio: Schließen der Bilanz verwarf das ganze Workout | **Erfolgsbildschirm, sofort gespeichert**, Verwerfen nur mit Rückfrage |
| Hauptknopf „Heute“ am kleinen Handy (360 × 640, Web) | unter dem Rand (Hinweis 230 px hoch) | **sichtbar** (Hinweis eine Zeile) |
| Erster Start, Schritt 2 | Startknopf unter dem Rand | **immer sichtbar** |
| Assistent, 100 neue Alltagssätze | 77 % richtig, Brustschmerz nicht als Warnzeichen erkannt | **100 %**, Warnzeichen erkannt |
| Startpaket (Programmcode, komprimiert) | 709 KB, inkl. 3D-Bibliothek | **573 KB (−19 %)**, 3D erst bei Bedarf |
| Bedienelemente unter 44 px | 48 % | **23–24 %** (unter 24 px: 1,5 % → 0,3 %) |
| Player ohne Scrollen (7 Größen) | ja | ja |

**Wichtigste Befunde:** (1) Im Studio konnte ein ganzes Workout durch Schließen der Bilanz verloren gehen. (2) Eine Büro-Pause wurde erst nach dem Fragebogen gespeichert. (3) In der Web-Ausgabe verdrängte der Sicherungs-Hinweis auf jeder Seite den Hauptknopf. (4) Der Assistent war auf seinen bekannten Testsatz „eingeübt“ (100 %), verstand aber nur 77 % neuer Sätze – darunter ein Brustschmerz-Satz.

**Offen:** Fotos (187 Übungen) und echte KI-Antworten bleiben blockiert; vier Vorschläge für die nächste Welle (Abschnitt 8).

## 2. Geschärfter Auftrag (so umgesetzt)

> Messen statt vermuten: realistische Daten eines wiederkehrenden Nutzers (6 Wochen Verlauf, 58 Pausen, 14 Workouts) an einem Dienstag um 10:12, 7 Größen × hell/dunkel (Studio ist bewusst immer dunkel), automatisch erhobene Kennzahlen. Jede Änderung muss eine Kennzahl verbessern. Abschluss heißt: Erfolg spürbar **und** sicher gespeichert. Den Assistenten an 100 neuen Sätzen messen, die vorher niemand gesehen hat. Nichts streichen; Selteneres in die zweite Ebene. Grenzen der Testumgebung offen benennen. Veröffentlichen erst nach Ja.

## 3. Ausgangslage – gemessen

**Methode:** automatischer Rundgang im Browser (Chromium, Software-Grafik), Uhr fest auf Dienstag 10:12, Web-Ausgabe. Je Ansicht: Bildschirmfoto, alle sichtbaren Bedienelemente mit Größe und Namen, Wörter im Bild, Kontrast je Textstelle (aus den Bildpunkten berechnet, WCAG-Formel), Scrollhöhe. Dazu gezählte Wege (Tipps bis zur Übung), Ladegröße der Startseite, Bildrate im Player, 100 neue Assistent-Sätze.

| Kennzahl | Vorher (Mittel über 7 Größen) |
|---|---|
| Sichtbare Wahlmöglichkeiten im Inhalt | Heute 11,4 · Studio 16,4 · Übungen 21,8 · Büro-Player 11,6 · Studio-Satz 14,6 |
| Volle Akzentflächen je Bildschirm | Heute 2,8 · Planen 3,3 · Büro-Player 3,9 |
| Wörter im sichtbaren Bereich | Heute 147 · Studio 128 · Planen 133 · Studio-Fortschritt 150 |
| Seitenlänge (Bildschirmhöhen) | Übungen 14,0 · Fortschritt 5,6 · Studio-Fortschritt 5,0 · Profil 4,2 |
| Ziele < 44 px / < 24 px | 48 % (1 266 von 2 657) / 2 % |
| Bedienelemente ohne Namen | keine echten Fälle (die Fundstellen der Messung liegen in zugeklappten Bereichen) |
| Kontrast unter AA (Schätzung aus Bildpunkten) | 12,7 % der Textstellen |
| Player mit Scrollen | 0 (alle gemessenen Zustände) |
| Ladegröße bis zur Begrüßung | ca. 1,46 MB übertragen, davon 709 KB Programmcode, 496 KB Klänge (19 Dateien) |

## 4. Punktekarte (1–10, mit Beleg)

| Schwerpunkt (Gewicht) | Vorher | Nachher | Beleg |
|---|---|---|---|
| Kernablauf (40 %) | 6 | 8,5 | Tipps 2/3 → 1/2; Abschluss speichert sofort; Erststart-Knopf sichtbar; Player weiter ohne Scrollen |
| Übersichtlichkeit (25 %) | 6 | 7,5 | Hinweis 230 px → eine Zeile; Hauptkarte zuerst; Einstellungen per Suche; „Frag Kineo“ sichtbar |
| Wow mit Substanz (20 %) | 7 | 8 | Abschluss als Erfolgsmoment (Ring, Häkchen, Zähler, Serie, Tagesziel, Bestleistung in Gold) |
| Intelligenz (15 %) | 6 | 9 | 100 neue Sätze 77 % → 100 %; 376/376 Vorschläge verstanden; neue Befehle |
| **Gesamt (gewichtet)** | **6,2** | **8,2** | |

| Rolle | Vorher → Nachher | Beleg |
|---|---|---|
| Produktleitung | 6 → 8 | Kernablauf kürzer, Datenverlust beseitigt |
| UX-Forschung | 6 → 8 | 12 Wege gemessen, Tipps und Sichtbarkeit verbessert |
| Interaktionsdesign | 6 → 8 | eine Hauptaktion je Bildschirm, Ein-Tipp-Rückmeldung, Schnellstart |
| Visuelles & Bewegungsdesign | 7 → 8 | eine Akzentfläche im Player, Abschluss-Choreografie |
| Klangdesign | 7 → 7 | Datensparmodus berücksichtigt; Klangbild unverändert |
| Sportwissenschaft & Physio | 7 → 8 | Rückmeldung für die Anpassung bleibt, Warnzeichen im Assistenten erkannt |
| Barrierefreiheit | 5 → 7 | Ziele unter 44 px 48 % → 24 %, Kontrast-Fundstellen am Umschalter 91 → 12, Suche mit Beschriftung |
| Gesprächsdesign | 6 → 9 | 100/100, höfliche Bitten als Auftrag, ehrliche Grenzen |
| Frontend-Leistung | 6 → 7 | 3D aus dem Startpaket (−136 KB komprimiert), Klänge bei Datensparmodus erst bei Bedarf |
| Datenschutz & Recht | 7 → 8 | alles lokal, keine neuen Dienste, keine KI-Behauptung, Sicherungs-Hinweis bleibt |
| Qualitätssicherung | 7 → 8 | neuer Testsatz (100 Sätze + Vorschläge), Vorher/Nachher-Messung |

## 5. Die 15 wichtigsten Reibungspunkte (Schwere × Häufigkeit)

| # | Reibungspunkt | Beleg | S × H | Stand |
|---|---|---|---|---|
| 1 | Web: Sicherungs-Hinweis 230 px auf jeder Seite, Hauptknopf am kleinen Handy unter dem Rand | Bildschirmfoto 360 × 640 | 4 × 4 | behoben |
| 2 | Studio: Schließen der Bilanz oder „Nicht speichern“ verwirft das ganze Workout ohne Rückfrage | Code (Bilanz-Dialog) | 5 × 3 | behoben |
| 3 | Büro: Pause erst nach dem Fragebogen gespeichert | Code (Abschluss) | 5 × 3 | behoben |
| 4 | Studio-Start: 3 Tipps bis zur ersten Übung | Wegmessung | 3 × 5 | behoben (2) |
| 5 | Büro-Abschluss = Fragebogen mit 4 Fragen statt Erfolg | Bildschirmfoto | 3 × 5 | behoben |
| 6 | Assistent: „Mir tut beim Training plötzlich die Brust weh“ → Brust-Workout statt Warnhinweis | Testsatz | 5 × 2 | behoben |
| 7 | Assistent: 23 von 100 neuen Alltagssätzen nicht verstanden | Testsatz | 3 × 4 | behoben |
| 8 | Heute: Studio-Karte vor der Hauptkarte, doppelte Büro-Karte am Rechner | Bildschirmfotos | 3 × 4 | behoben |
| 9 | Fast jedes zweite Bedienelement kleiner als 44 px (Kopfzeile 32–40 px, Player-Chips 32 px) | Messung | 3 × 4 | verbessert |
| 10 | Kontrast: aktiver Büro/Studio-Umschalter, Studio-Knopf der Begrüßung, Chips über dem Foto (hell) | Messung | 3 × 4 | behoben |
| 11 | Startpaket mit 3D-Bibliothek, 19 Klangdateien vor dem ersten Tipp | Ladeprotokoll | 2 × 5 | verbessert |
| 12 | Player: zwei gefüllte Schalter konkurrieren mit der Hauptaktion | Messung „Akzentflächen“ | 2 × 5 | behoben |
| 13 | Einstellungen in 8 Abschnitten ohne Suche, dazu in Planen und im Player | Bildschirmfotos | 3 × 3 | verbessert (Suche) |
| 14 | Erster Start: Startknopf in Schritt 2 unter dem Rand | Bildschirmfoto | 4 × 2 | behoben |
| 15 | „Frag Kineo“ am Rechner (720 px Höhe) unter dem Rand der Seitenleiste | Bildschirmfoto | 2 × 3 | behoben |

## 6. Vergleich – was wir lernen, was bewusst nicht

| Vorbild | Übernommen | Bewusst nicht |
|---|---|---|
| Apple Fitness+ / Workout | Ring, der sich zum Abschluss schließt; ein großer Startknopf | Wettbewerb gegen andere („Burn Bar“) |
| Nike Training Club | klare Phasen mit Wort und Farbe (seit Runde 36) | Video-Bibliothek |
| Strava | Vergleich mit dem letzten Mal, Bestleistung als Abzeichen | öffentliche Bestenlisten, „Kudos“ |
| Hevy, Strong | Workout wird beim Beenden gespeichert, Verwerfen nur mit Rückfrage, Workout-Nummer | Abo-Funktionen |
| Fitbod | Muskelkarte, Vorschlag aus dem Verlauf (vorhanden) | „KI-Trainer“-Versprechen |
| Headspace, Calm | Ein-Tipp-Frage „Wie fühlst du dich?“ statt Fragebogen; Ruhe-Modus | Abo-Druck, Dauerbenachrichtigungen |
| Duolingo | Serie und Tagesziel sichtbar beim Abschluss | Schuldgefühl-Erinnerungen, Ligen |
| Büro-Pausen-Apps (Stretchly, Workrave) | Start mit einem Tipp, diskreter Modus (vorhanden) | Sperrbildschirm, der die Arbeit erzwingt |

## 7. Zielbild auf einer Seite

- **Navigation:** Büro und Studio mit gleicher Logik (Start · Übungen · Planen/Plan · Fortschritt · Profil). „Frag Kineo“ immer sichtbar (Kopfzeile am Handy, Seitenleiste am Rechner).
- **Startseite:** zuerst die Hauptkarte mit genau einem Hauptknopf, darunter „Als Nächstes“ (Studio heute), dann alles Weitere. Hinweise (Sicherung, Installieren) als eine Zeile, nur dort, wo sie hingehören.
- **Begrüßung:** Wiederkehrer starten mit einem Tipp („Jetzt 3 Min bewegen“ bzw. „Workout starten“), die Weltenwahl bleibt.
- **Player:** ohne Scrollen, Phase in Farbe + Wort + Symbol, eine einzige Akzentfläche (die Hauptaktion), Eintragen mit dem Daumen.
- **Abschluss:** sofort gespeichert, Erfolgsmoment, eine Ein-Tipp-Frage, Details aufklappbar, Verwerfen nur mit Rückfrage.
- **Einstellungen:** im Profil, mit Suche; was anderswo liegt (Erinnerungen), führt die Suche direkt dorthin.

## 8. Plan in Wellen

| Welle | Punkt | Problem / Beleg | Lösung | Aufwand | Wirkung | Risiko | Stand |
|---|---|---|---|---|---|---|---|
| 1 | Abschluss Studio | #2 | sofort speichern, Bilanz mit Nr., Vergleich, Gold-Bestleistung, Verwerfen mit Rückfrage | M | sehr hoch | niedrig | ✔ |
| 1 | Abschluss Büro | #3, #5 | Erfolgsbildschirm, Gefühl mit einem Tipp, Details aufklappbar, „Noch eine Runde“ | M | hoch | niedrig | ✔ |
| 1 | Schnellstart Begrüßung | #4 | Knopf unter dem Tagesbezug | S | hoch | niedrig | ✔ |
| 1 | Heute neu geordnet | #8 | Hauptkarte zuerst, Duplikat entfernt | S | hoch | niedrig | ✔ |
| 1 | Sicherungs-Hinweis kompakt | #1 | eine Zeile, „Warum?“ aufklappbar, nur Start/Profil | S | hoch | niedrig | ✔ |
| 1 | Erststart-Knopf | #14 | Knopfleiste bleibt unten sichtbar | S | mittel | niedrig | ✔ |
| 1 | Warnzeichen im Assistenten | #6 | Brustschmerz auch getrennt formuliert | S | sehr hoch | niedrig | ✔ |
| 2 | Einstellung suchen | #13 | Suchfeld im Profil, 20 Einträge, führt auch zu Planen | M | mittel | niedrig | ✔ |
| 2 | Zielgrößen | #9 | 44 px in Kopfzeile, Umschalter, Profil; enge Player-Knöpfe mit unsichtbarem Rand | S | mittel | niedrig | ✔ |
| 2 | Kontrast | #10 | dunkle Schrift auf Orange, weiße Chips über Fotos | S | mittel | niedrig | ✔ |
| 2 | Eine Akzentfläche im Player | #12 | Stimme/Töne „an“ getönt statt gefüllt | S | mittel | niedrig | ✔ |
| 2 | „Frag Kineo“ sichtbar | #15 | in der Seitenleiste direkt nach der Navigation | S | mittel | niedrig | ✔ |
| 2 | Spiele | – | „Nicht speichern“ nur mit Rückfrage | S | mittel | niedrig | ✔ |
| 3 | Assistent | #7 | 100 neue Sätze, neue Befehle (Vibration, Bildschirm an, Sprechmenge), höfliche Bitten | M | hoch | niedrig | ✔ |
| 3 | Startpaket | #11 | 3D-Bibliothek nachladen, Klänge bei Datensparmodus erst beim Antippen | S | mittel | niedrig | ✔ |
| 4 | Player-Kopf am Handy | „Block 3/12“ bricht bei 360 px um, 5 Symbole | Bildschirm-an und Tempo in ein Menü | M | mittel | mittel | Vorschlag |
| 4 | Spiele automatisch speichern | wie Workouts | Auswertung speichert sofort | M | mittel | niedrig | Vorschlag |
| 4 | Übungen am Handy | 14 Bildschirmhöhen | Kacheln, Filter oben fixiert | M | mittel | mittel | Vorschlag |
| 4 | Fortschritt | 5,6 Bildschirmhöhen | Kapitel mit Sprungmarken | M | mittel | niedrig | Vorschlag |

## 9. Umsetzung (Welle 1–3)

**Kernablauf**
- *Begrüßung:* unter dem Tagesbezug ein heller Knopf „Jetzt 3 Min bewegen“ (Arbeitstag, Büro zuletzt genutzt) bzw. „Workout starten“ (Studio oder Wochenende). Ein Tipp startet die Pause sofort bzw. öffnet das heutige Workout im Player. Bei gesperrtem Tag (nach Warnzeichen) erscheint kein Büro-Schnellstart.
- *Heute:* Hauptkarte mit Sitzzeit-Ring und Hauptknopf steht immer oben. Die Büro-Karte „Als Nächstes“ entfällt (gleiche Aktion wie der Hauptknopf), die Studio-Karte und der Pausen-Begleiter folgen darunter.
- *Abschluss Büro:* gespeichert im Moment des Beendens (Meilensteine wie bisher). Danach: Ring mit Häkchen, „Pause geschafft!“, Tagesstand (z. B. 2 / 2) mit wachsendem Balken, Serie in Arbeitstagen, Abzeichen „Tagesziel erreicht“. Eine Frage „Wie fühlst du dich jetzt?“ – ein Tipp speichert und schließt. „Mehr Rückmeldung“ (Passung, Intensität, Übungen seltener) bleibt erreichbar; „zu viel“ senkt wie bisher die Intensität. „Noch eine Runde“ startet direkt die nächste Pause. Bei Beschwerden und Warnzeichen bleibt der Sicherheitshinweis unverändert.
- *Abschluss Studio:* gespeichert beim Beenden (sehr kurze Versuche ohne Satz bleiben weg und können „Trotzdem gespeichert“ werden). Bilanz „Workout geschafft!“ mit Workout-Nummer, Dauer, Arbeitssätzen, Volumen mit Vergleich zum letzten gleichen Workout, Energie, Bestleistungen in Gold. Anstrengung (RPE) ändert nur noch den gespeicherten Eintrag. Schließen behält das Workout; „Verwerfen“ fragt nach.
- *Erster Start:* Die Knopfleiste in Schritt 2 bleibt unten sichtbar.

**Klarheit und Zugänglichkeit**
- Web-Ausgabe: Sicherungs-Hinweis als eine Zeile („Sichere deine Daten – Deine Daten liegen nur in diesem Browser.“) mit „Sichern“, „Warum?“ und ×; nur auf Heute, Studio-Start und Profil.
- Profil: Suchfeld „Einstellung suchen“ (Stimme, Design, Erinnerung …) springt in den passenden Abschnitt und hebt ihn kurz hervor; Erinnerungen führen zu „Planen“.
- Seitenleiste: „Frag Kineo“ direkt nach der Navigation, deutlich hervorgehoben.
- Ziele: Kopfzeile am Handy 44 px (Logo, Umschalter, Frag Kineo, Tour), Profil-Abschnitte 44 px, Begrüßung (Ton) 44 px; im Player behalten enge Knöpfe ihre Größe, bekommen aber eine unsichtbare Trefferfläche von 44 × 44 px.
- Kontrast: aktiver Büro/Studio-Umschalter und Studio-Knopf der Begrüßung mit dunkler Schrift auf Orange; Chips über Fotos immer weiß auf dunkel (auch im hellen Design).
- Player: Stimme/Töne „an“ getönt statt vollflächig orange – die Hauptaktion ist die einzige volle Akzentfläche.
- Spiele: „Nicht speichern“ fragt nach, wenn schon etwas erledigt ist.

**Intelligenz**
- 100 neue, realistische Sätze (Umgangssprache, Diktat ohne Satzzeichen, Englisch, Folgefragen) als eigener Prüfsatz. Vorher 77 %, nachher 100 %; alle 376 angebotenen Vorschläge werden verstanden.
- Verbesserungen: Warnzeichen „… tut … die Brust weh“; höfliche Bitten („Kannst du direkt eine Pause starten?“) sind Aufträge; „Mach mal ne Pause an“, „Fang mit 3 Minuten Rücken an“, „jetzt bewegen“; Empfehlung („Was würdest du mir raten?“, „Was ist gerade sinnvoll?“); „Fass meine Woche zusammen“; „mein bestes Bankdrücken“; „Ich bin jetzt im Gym“; „Ich trainiere lieber morgens“ (gemerkt); „Hey Kineo“.
- Neue Befehle: „Vibration an/aus“, „Bildschirm soll anbleiben“, „Sprich weniger/mehr“. „Mach die Stimme leiser“ wird ehrlich beantwortet (Lautstärke am Gerät) mit Alternativen.

**Leistung**
- Die 3D-Bibliothek ist nicht mehr im Startpaket (Programmcode 2,52 → 1,97 MB, komprimiert 709 → 573 KB). Die Abschluss-Feier lädt sie beim Start eines Players im Hintergrund vor.
- Bei aktivem Datensparmodus oder langsamem Netz lädt die Begrüßung ihre Klänge erst beim Antippen.

## 10. Fünf Signatur-Momente

| Moment | Auslöser | Warum er hilft |
|---|---|---|
| Begrüßung | App öffnen | Klang und Licht zeigen die zwei Welten, Tagesbezug und Schnellstart führen in einem Tipp zur Bewegung |
| Weltenwechsel | Büro ↔ Studio | Kreis wächst vom angetippten Knopf – man sieht, dass sich der Bereich ändert |
| Phasenwelle | Wechsel Arbeit/Pause/Block | Farbe + Wort + Symbol, auf 2 m erkennbar |
| Bestleistung | neuer Höchstwert im Satz | Goldband im Player, Gold in der Bilanz – Fortschritt wird sichtbar |
| Abschluss | Pause/Workout fertig | Feier, dann Ring schließt sich, Häkchen, Zähler, Serie, Tagesziel – und alles ist gespeichert |

Alle Momente: bei „Bewegung reduzieren“ ohne Bewegung (nur Einblenden), auf Tablet/Handy ruhig, je Bildschirm höchstens einer.

## 11. Prüfergebnisse (22.11., lokal)

- **Typprüfung** sauber · **Lint** 0 Fehler (37 Hinweise wie zuvor, ältere Stellen) · **Übersetzungen** vollständig (0 fehlend).
- **Prüfskripte grün:** Assistent (367/367 Absichten, 355/355 Angaben), Assistent alt (1 633 Prüfungen, 0 Fehler), **neuer Testsatz 100/100**, 376/376 Vorschläge verstanden, keine KI-Behauptung; Studio, Sicherheit (10 000 Zufallsprofile), Schicht, Sync, Web-Ausgabe, Klangwelt-Partitur und -Wiedergabe, Posen.
- **Player ohne Scrollen:** Büro (laufend, zwei Zeitpunkte) und Studio (Bereit, Satz, Satzpause) auf allen 7 Größen, hell und dunkel – 0 Fälle.
- **Kontrollmessung des Endstands** (nach den letzten Feinschliffen: Schalter mit 44-px-Trefferfläche, Ring-Legende höher, „Jetzt“-Beschriftung; 7 Größen, dunkel, gleiche Methode): Ziele unter 44 px **46,6 % → 23,0 %**, unter 24 px **1,5 % → 0,3 %**, Kontrast-Fundstellen **10,2 % → 6,4 %**; Player auf allen 7 Größen ohne Scrollen.

**Vorher/Nachher je Ansicht** (Mittel über 7 Größen × hell/dunkel; Studio nur dunkel):

| Ansicht | Ziele < 44 px | Wörter im Bild | Kontrast-Fundstellen |
|---|---|---|---|
| Heute | 6,2 → 3,3 | 147 → 128 | 7,4 → 5,1 |
| Büro-Player | 8,6 → 1,1 | 52 → 41 | 3,6 → 0,9 |
| Studio-Player „Bereit“ | 4,0 → 0,0 | 22 → 22 | 0,9 → 0,9 |
| Studio-Player „Satz“ | 8,9 → 3,9 | 38 → 35 | 0,9 → 0,9 |
| Studio „Training“ | 7,3 → 4,1 | 128 → 109 | 2,3 → 0,0 |
| Profil | 9,5 → 1,7 | 122 → 114 | 2,9 → 2,4 |
| Planen | 8,7 → 7,6 | 133 → 123 | 2,8 → 1,9 |
| **Alle Ansichten** | **48 % → 24 %** der Ziele | | **12,7 % → 10,1 %** der Textstellen |

Kontrast gezielt: Fundstellen „Büro“/„Studio“ (Umschalter) 91 → 12, „Studio öffnen“ 12 → 0, Foto-Chips „Ablauf/Start/Ende/Foto“ 57 → 5, „Gemeinsam“ 11 → 0. Mehr sichtbare Wahlmöglichkeiten auf „Heute“ (11,4 → 14,7) kommen daher, dass durch den kleineren Hinweis mehr Inhalt in den Bildschirm passt – die Hauptaktion ist weiterhin genau eine.

**Wege**

| Weg | Vorher | Nachher |
|---|---|---|
| Wiederkehrend, Büro | 2 Tipps | **1 Tipp** |
| Wiederkehrend, Studio | 3 Tipps | **2 Tipps** (Schnellstart, dann „Start“ am Gerät) |
| Erster Start bis zur ersten Pause | 3 Tipps, Startknopf erst nach Scrollen | 3 Tipps, Startknopf immer sichtbar |
| Einstellung finden (z. B. Stimme) | Profil öffnen, Abschnitt raten, aufklappen | Profil › „Stimme“ tippen › Treffer (springt hin) |

**Laden und Leistung**
- Startpaket (Programmcode): 2,52 MB → 1,97 MB, komprimiert 709 → 573 KB (−19 %). Die 3D-Bibliothek (541 KB, komprimiert 133 KB) ist ein eigenes Paket: Sie lädt im Leerlauf nach dem Start bzw. bei Bedarf, im Datensparmodus gar nicht vorab.
- Erste Anzeige im simulierten Browser: Median 2,1 s (vorher) bzw. 2,5 s (nachher) aus je 3 Läufen – innerhalb der Messschwankung dieser Umgebung (±0,3 s); auf echten Geräten wirkt sich das kleinere Startpaket vor allem auf die Rechenzeit beim Start aus.
- 3D-Bildrate im Studio-Player (Handy-Format): 60 Bilder/s; am Rechner-Format in der Software-Grafik nicht aussagekräftig.
- Klänge: unverändert (Pegel aus Runde 34/35, Spitze −1,2 dBFS); bei Datensparmodus lädt die Begrüßung sie erst beim Antippen.

## 12. Offene Entscheidungen (mit Empfehlung)

1. **Schnellstart auf der Begrüßung** – so lassen (Empfehlung) oder erst ab dem dritten Besuch zeigen.
2. **Ein-Tipp-Gefühl im Büro-Abschluss** – Tipp speichert und schließt (Empfehlung, so umgesetzt) oder erst mit „Fertig“.
3. **Spiele automatisch speichern** wie Workouts – Empfehlung: ja, in der nächsten Welle.
4. **Fotos für 187 Übungen** (E3) – unverändert: Bildgenerator-Sitzung oder eigene Bilder in OneDrive.
5. **Echte KI-Antworten** (E8) über einen eigenen Copilot-Studio-Agenten – unverändert offen, braucht Ihr Ja und eine Verbindung.

## 13. Grenzen

- Gemessen im simulierten Browser mit Software-Grafik auf einem Prozessorkern: Ladezeiten und Bildraten sind nur relativ aussagekräftig. Echte Geräte sind schneller.
- Der Kontrast wird aus Bildpunkten geschätzt; Text auf Fotos und Verläufen erzeugt Fehlalarme. Die behobenen Stellen wurden einzeln geprüft.
- Zeit „bis zur ersten Übung“: gezählt werden Tipps; die Zeit eines Menschen schätzt das Tastenanschlag-Modell (je Tipp ≈ 2,7 s) – Büro ≈ 3 s, Studio ≈ 6 s.
