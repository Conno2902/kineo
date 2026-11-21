# 36 · Runde „Klar & lebendig“ (21.11.2026)

## 1. Ihr Auftrag – geprüft und geschärft

**Ihre Punkte (sinngemäß):** Untertitel weg · Workout ohne Scrollen auf allen Geräten, Pause/Blockwechsel klarer, Eintragen von Gewicht/Wiederholungen übersichtlicher · Assistent grundlegend besser · Übersichtlichkeit, Bedienbarkeit, Intuitivität, Nachvollziehbarkeit, Optik deutlich besser · mehr Wow · als Expertengremium recherchieren, plausibilisieren, umsetzen.

**Was am ursprünglichen Prompt fehlte:** messbare Abnahmekriterien (welche Geräte, was heißt „ohne Scrollen“), eine Priorität zwischen den fünf Punkten, die Rahmenbedingung „kein KI-Modell verfügbar“ beim Assistenten und eine klare Grenze, was in dieser Runde nicht passiert (Fotos, Veröffentlichung).

**Verbesserter Prompt (so umgesetzt):**

> Kineo, Runde „Klar & lebendig“. Arbeite als Gremium (Trainingswissenschaft, Interaktions-/UX-Design, visuelles Design & Bewegung, Audio & Sprache, Gesprächsdesign, Barrierefreiheit, Technik/Leistung, Datenschutz). Recherchiere aktuelle Praxis (Strong, Hevy, Fitbod, Apple Workout, Google-Gesprächsdesign, WCAG 2.2) und prüfe jede Empfehlung an echten Bildschirmfotos der App.
> 1. **Untertitel** standardmäßig aus, bestehende Einstellung einmalig umstellen; nur noch als Barrierefreiheits-Option.
> 2. **Player (Studio und Büro):** kein Scrollen bei 360×640, 390×844, 844×390 (Handy quer), 820×1180, 1024×768, 1280×720, 1440×900 – gemessen, nicht geschätzt. Jede Phase (Bereit, Belastung, Satz, Pause, Blockwechsel, Pausiert, Geschafft) mit eigener Farbe **und** Wort **und** Symbol. Satz-Eintrag: Gewicht und Wiederholungen nebeneinander, letzte Werte mit einem Tipp, Korrektur in der Pause.
> 3. **Assistent:** viele Absichten (Fragen und Befehle), Mehrfachsätze, Folgefragen („kürzer“, „härter“, „ohne Boden“), Rückfragen mit Vorschlägen, Steuerung der App, Wissensfragen, Gedächtnis für Vorlieben, ehrlich „kein KI-Sprachmodell“. Testkatalog mit Trefferquote ≥ 92 %.
> 4. **Übersichtlichkeit:** Hauptseiten auf Handy und Rechner prüfen, die größten Befunde beheben.
> 5. **Wow:** nur Effekte, die gleichzeitig Orientierung geben; bei „Bewegung reduzieren“ ruhig.
> Nicht in dieser Runde: Übungsfotos (kein Bildgenerator), Veröffentlichen (erst nach Ihrem Ja).

## 2. Gremium und Befunde (aus Screenshots gemessen)

| # | Befund | Gemessen |
|---|---|---|
| K1 | Studio-Player scrollt auf dem Handy (Satz-Ansicht 716/693 px), Handy quer 619/239 px | Messung pro Gerät |
| K2 | Büro-Player scrollt auf allen Geräten: Handy 930/655, Handy quer 1068/390, Rechner 918/720, Tablet 1415/1180 | Messung pro Gerät |
| K3 | Satzpause in derselben Orange wie die Arbeit – man erkennt „Pause“ nicht auf Abstand | Bildschirmfoto |
| K4 | „WIEDERHOL UNGEN“ zerbrochen, Gewicht und Wiederholungen untereinander (hoch, unruhig) | Bildschirmfoto |
| K5 | Kopfzeile „0:07 · Block 3 von 12“ bricht auf 360 px um | Bildschirmfoto |
| K6 | Zwischen Blöcken nur das Wort „Wechsel“ – kein Gefühl, wo man im Workout steht | Bildschirmfoto |
| K7 | Untertitel liegen über der Bedienung | Ihr Hinweis |
| K8 | Assistent kennt 7 Absichten; Befehle („Stimme aus“), Folgefragen, Wissensfragen, Statistikfragen scheitern | Code + Tests |
| K9 | Planen: sehr lange Erklärseite, aktive Erinnerungswege nicht auf einen Blick | Bildschirmfoto |
| K10 | Übungen am Handy: Details stehen weit unter der Liste, Antippen zeigt scheinbar nichts | Bildschirmfoto |

## 3. Umgesetzt

**Player Studio**
- Neues Raster: Hochformat = Bühne oben (wächst und schrumpft), Bedienfeld unten; quer und am Rechner zwei Spalten. Ergebnis: kein Scrollen auf allen sieben Geräteklassen (gemessen).
- Phasen mit Farbe + Wort + Symbol: Bereit (neutral), Belastung/Satz (Orange), **Pause (Türkis)**, **Blockwechsel (Violett)**, Pausiert (Gelb), Geschafft (Grün). Kopf-Fortschritt, Uhr, Rahmen und Bühne färben sich mit.
- **Phasenwelle**: beim Wechsel ein kurzer Farbschwung über den ganzen Bildschirm mit einem Wort („Los!“, „Pause“, „Block 4“, „Satz 2“) – auch aus 2 m erkennbar; bei „Bewegung reduzieren“ nur ein Einblenden.
- **Blockstrecke** im Blockwechsel: alle Blöcke als Punkte, Erledigtes gefüllt, der nächste leuchtet.
- Satzpause deckend in Türkis (vorher halbdurchsichtig über der Arbeitsansicht), Knopf „Pause überspringen“ bzw. „Weiter zum nächsten Block“.
- Satz-Eintrag: Gewicht | Wiederholungen nebeneinander, „Letztes Mal“ als ein Tipp, „Belegt?“ in die Kopfzeile des Satzes, Vorgaben (3 × 8–12 · Reserve · Pause) auf die Bühne, Satzleiste einzeilig.
- **Neue Bestleistung live**: übertrifft ein Satz das bisher beste geschätzte Maximum, erscheint in der Pause ein goldenes Band mit Funken, Vibration und Ansage.

**Player Büro**
- Gleiches Raster, Ring passt sich der Höhe an, Nebensachen (Tempo, Tastaturhilfe) weichen bei wenig Höhe; Übergang türkis mit „Gleich geht es weiter mit“. Kein Scrollen auf allen Geräten (gemessen).

**Untertitel**: standardmäßig aus, bestehende Einstellung einmalig umgestellt; bleibt als Barrierefreiheits-Option unter Musik & Ansagen.

**Assistent „Frag Kineo“** (lokal, regelbasiert, ohne Sprachmodell)
- Neue Gesprächs-Engine über dem bisherigen Assistenten: Absichten für Pläne, Schnellstart, Empfehlung „was jetzt?“, Stimmung/Energie, Folgefragen, Alternativen, Erklärungen, Wochen- und Studio-Statistik (inkl. Bestleistung/1RM je Übung), Navigation, Einstellungen, Bereichswechsel, Gedächtnis („ich mag keine …“), Wissensfragen, Smalltalk, Sicherheit (hat immer Vorrang).
- Tippfehler-tolerant, Mehrfachsätze („plane 5 Minuten Nacken und schalte die Stimme aus“), Rückfrage mit Vorschlägen bei Unsicherheit, nach zwei Fehlversuchen ein kurzes Menü.
- Panel: persönliche Begrüßung, passende Vorschläge zum Antippen nach jeder Antwort, Befehle werden sofort ausgeführt („Erledigt“), Gedächtnis sichtbar mit Vergessen-Knopf, lebendiger Orb, ehrlicher Hinweis „ohne KI-Sprachmodell“.

**Übersichtlichkeit**
- Planen: „So erreicht dich Kineo“ zeigt oben nur die aktiven Wege als Chips, Details aufklappbar.
- Übungen am Handy: Antippen springt zu den Details, „Zur Übungsliste“ führt zurück, Bühne kleiner.

## 4. Offene Entscheidungen
- E1 Erststart in 3 statt 5 Schritten · E2 gesichtslose Premium-Figur · E3 Quelle der 187 Fotos (unverändert offen).
- E8 **Echte KI-Antworten** nur in der Firmen-App möglich: über einen eigenen Copilot-Studio-Agenten, den die App aufruft (braucht Ihr Ja, eine Verbindung und Prüfung durch die IT). Die Web-Ausgabe bliebe beim lokalen Assistenten.
- E9 Bildschirm-an-Anzeige (Wake Lock) sichtbar machen und abschaltbar.

## 5. Prüfungen (21.11., lokal)
- Kein Scrollen gemessen: Studio-Player (Bereit, Satz, Satzpause, Wechsel) und Büro-Player auf 360×640, 390×844, 844×390, 820×1180, 1024×768, 1280×720, 1440×900.
- Assistent: Testkatalog mit 367 Äußerungen (Tippfehler, Umgangssprache, Englisch, Mehrfachsätze, Folgedialoge) – Absicht 100 %, Angaben 100 %, 301 Vorschläge zurückgespielt und verstanden; kein Satz behauptet, eine KI zu sein; 300 Antworten in unter 1 s. Bisheriger Assistent-Test: 1633 Prüfungen, 0 Fehler.
- Wissensbasis: 72 Einträge (Pausen & Sitzen, Ergonomie, Aufwärmen, Dehnen, Muskelkater, Satzpausen, Sätze/Wdh., RIR, Progression, Deload, Supersätze, HIIT, Erholung, Schmerz-Regeln, Bedienung von Kineo, Datenschutz).
- Typprüfung sauber, Lint 0 Fehler, Übersetzungen vollständig (0 fehlend), alle übrigen Prüfskripte grün, Build ok.
- Grenzen: Geprüft im simulierten Browser, nicht auf echten Geräten. Spracheingabe hängt vom Browser ab (Chrome/Edge/Safari). Der Assistent versteht viel, aber er ist kein Sprachmodell – ungewöhnliche Formulierungen beantwortet er mit einer Rückfrage.

## 6. Recherche-Grundlagen (Auswahl)
- Apple Human Interface Guidelines „Workouts“: aktives Workout mit eigener Optik, große, kontrastreiche Werte, Pausieren/Fortsetzen leicht.
- Hevy/Strong/Fitbod-Hilfen: Vorwerte antippen und übernehmen, Satz abhaken startet die Pause, +15 s ändert nur die aktuelle Pause.
- web.dev „Viewport units“: svh/dvh statt vh für Vollbild-Layouts auf dem Handy.
- Google Conversation Design: Rückfrage beim ersten Missverständnis, Optionen beim zweiten, danach Menü; Vorschlags-Chips kurz und als Verb.
- WCAG 2.2 (2.2.1, 2.3.3) und MDN zu aria-live: Phasen nie nur über Farbe, Animationen bei „Bewegung reduzieren“ aus, Uhren nicht jede Sekunde ansagen.
