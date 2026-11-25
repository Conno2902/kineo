# Welle 13 „Studio richtig zeigen und zählen“

Stand: 25.11.2026 · lokal umgesetzt und geprüft, **noch nicht veröffentlicht** (live = Welle 12, veröffentlicht am 25.11.2026)

## 0. Vorab
- Offene Rückmeldungen gelesen: In OneDrive › Apps › Kineo gibt es noch keine Kineo-Feedback.csv. Das ist zu erwarten, weil Welle 12 erst heute live ging. Deshalb gibt es diesmal nichts zu bündeln.
- Welle 12 ist veröffentlicht. Das Web-Paket ist neu gebaut: Kineo-Web-Paket.zip mit Stand Welle 12 liegt im Ausgabeordner.
- Konzept der Folgewellen: docs/46 bzw. Ausgabeordner.

## 1. Ergebnis in Kürze
| Thema | Vorher (gemessen) | Jetzt |
|---|---|---|
| Studio-Bilder | 310 Übungen: 162 mit Foto (alle angesehen, alle stimmig) und 148 mit 3D-Figur. Von den 148 haben wir alle 132 3D-Vorschaubilder angesehen: **≈ 80 zeigten etwas anderes als verlangt**, zum Beispiel ohne Schlinge, Band oder Ball, kniend statt liegend, Wandliegestütz statt Liegestütz, Kniebeuge statt Snatch oder Man Maker. Bei 16 Übungen gab es gar kein Bild, nur die Muskelkarte. Der Studio-Bericht aus Welle 12 hatte zum Teil das Falsche gemessen: Er prüfte die hinterlegte Ausweich-Bewegung statt der tatsächlich gezeigten. | 86 eigene Studio-Bewegungen und 10 passende Büro-Bewegungen für **96 Übungen**. Neue Requisiten: Schlinge mit Einzel-, Fuß-, Seiten- und Frontanker, Band hoch, seitlich und um den Fuß, Mini-Band an Fußgelenken und Füßen, Einzelhantel, Pezziball (unter Unterarmen, Schienbeinen oder Rücken), Bank (längs, seitlich, hinten, vorn), hohe Klimmzugstange, Rad und Crosstrainer. Alle 96 Vorschaubilder sind neu gerendert. |
| Prüfung | nur ein Bericht, kein Fehler | **qa/studio-check.ts** meldet jetzt Fehler. Geprüft wird: Hilfsmittel ↔ Requisit; Haltung laut Name ↔ Haltung der Figur, die rechnerisch aus der Pose ermittelt wird (stehen, sitzen, knien, Boden, hängen, kopfüber); komplexe Abläufe brauchen Phasen und mindestens 3 Posen; einseitig ↔ Seitenangabe ↔ einseitige Bewegung; Vorschaubild passt zur aktuellen Bewegung (Herkunftsliste qa/gym-stills.json); Takt plausibel. Ergebnis: **0 Fehler** (vorher 167). |
| Satz-Takt | Im Studio lief der Takt fest mit 3 s pro Wiederholung, es gab keinen Zähler. | Jede Übung hat jetzt ihr eigenes Tempo nach Bewegungsart, zum Beispiel Kniebeuge 2 s runter · 1 s halten · 1,5 s hoch, Bankdrücken 2 · 0,5 · 1 s, Explosives 0,8 · 0,3 · 1,2 s. Insgesamt: 199 Übungen mit Wiederholungen, 59 mit Halten, 52 im eigenen Tempo. Im Satz siehst du „5 von 8–12 · runter“. Der Zähler startet automatisch mit „Los“ nach der Pause oder per Tipp. Die Takt-Musik folgt dem Tempo. Bei ruhigem Tempo wird die Zahl angesagt. **Ab dem ersten Antippen zählst du selbst: Jeder Tipp ist eine Wiederholung, und die Zahl wird beim „Satz geschafft“ übernommen.** Die 3D-Figur bewegt sich im Takt mit. |
| Seiten | Seitenwechsel im Intervall ohne Vorwarnung; Bild nicht gespiegelt. 2 einseitige Übungen hatten keine Seitenangabe. | Vorwarnung „Gleich Seitenwechsel“ 3 s vorher, als Anzeige, Ansage und Vibration. Fortschrittsbalken je Seite. Für rechts wird das Foto gespiegelt und die 3D-Figur wechselt die Seite; Kettlebell, Hantel, Schlaufe oder Band wandern mit in die andere Hand bzw. an den anderen Fuß. Trizeps-Kickbacks sind jetzt einseitig, der 90/90-Hüftwechsel ist jetzt im Wechsel. Die Außenrotation mit Band ist beidhändig, wie im Bild. |
| Komplexe Abläufe | Snatch, Clean & Press, Devil Press, Man Maker zeigten eine Einzelbewegung | 17 Übungen haben Phasen mit Kurztext und Zeitanteil (Snatch, Clean & Press, Devil Press, Man Maker, Squat Thrusts, Burpees, Atomic Push-up, Up-Downs, Thruster, Turkish Get-up, Hollow-Superman-Rolle, Sandsack-Cleans). Die Figur zeigt 3 bis 7 Posen. Im Satz erscheint die laufende Phase im Takt, im Detail die Liste „So läuft die Übung“. |
| Rückmeldung im Studio | – | Knopf auf der Bühne (Taste F), im Blatt „Anleitung und Optionen“ und im Übungsdetail. Der Kontext kommt automatisch mit: Übung, Satz und Phase, Seite, Wiederholung bzw. Gewicht, Restzeit, App-Stand „Welle 13“. |
| Wochenblick | – | Unter Profil › Meine Rückmeldungen gibt es „Diese Woche“: gemeldet, neu, umgesetzt (30 Tage), häufigste Themen und Übungen. Dazu der Knopf **„Als Mail an mich“**: Die Mail geht nur auf deinen Tipp hin raus; in der Web-Ausgabe öffnet sich stattdessen das Mail-Programm. |

## 2. Audit (gemessen, vor der Umsetzung)
Grundlage: Kontaktbögen aller 162 Foto-Paare und aller 132 3D-Vorschaubilder (Start/Ende), alle angesehen; dazu die Daten (Hilfsmittel, Seiten, Muster).

**Schwere: hoch** – falsche Haltung, falsches oder fehlendes Hauptgerät oder eine ganz andere Bewegung:
TRX-Kniebeuge, TRX-Pistol, TRX-Ausfallschritt (Tisch statt Schlaufe), TRX-Beinbeuger-Curl und TRX-Hüftheben (stehend statt Rückenlage), TRX-Y-Heben (ohne Schlinge), TRX-Sprinter-Start (am Tisch), TRX-Sprungkniebeuge, Kreuzheben mit Band (Kettlebell), Latziehen kniend (stehend an der Stange), Band-Thruster (Kettlebell, ohne Drücken), Clamshell (auf dem Stuhl statt in Seitenlage), Glute Bridge mit Mini-Band (stehend am Tisch), Pistol Squat (beidbeinig), Plank Jacks, Spiderman-, Diamant- und Knie-Liegestütze (alle als Wandliegestütz), Squat Thrusts (Kniebeuge), Handstand-Liegestütze (Banddrücken im Stand), Kettlebell-Snatch und Kurzhantel-Snatch (Kreuzheben), Clean & Press (Banddrücken), Devil Press und Man Maker (Kniebeuge), Halo (ohne Glocke, kaum Bewegung), Figur-4 im Liegen (auf dem Stuhl).

**Schwere: mittel** – Gerät fehlt oder ein Teil der Bewegung fehlt:
Power Pull (beidarmig), T-Fly, Face Pull und Bizeps-Curl an der Schlinge (alle als Rudern), Atomic Push-up (ohne Liegestütz), Fallout (als Brustdrücken), TRX-Seitstütz (ohne Schlinge), TRX-Bergsteiger (beide Knie), Rudern mit erhöhten Füßen (ohne Box), Schrägcrunch (gerade), Kniebeuge/Good Morning/Trizepsdrücken/Holzhacker/Durchschwünge mit Band (ohne Band), Pallof Press (Band von vorn), Kickback und Hüftbeuger-Marsch mit Mini-Band (ohne Band), Sprung-, Hock-, Frosch-, Eisschnellläufer-Sprünge und Squat Jacks (ohne Sprung), Up-Downs und Stütz mit Hüftdrehen (beide Bilder gleich), Bärenstütz, Windmühle (ohne Glocke), Dragon Flag und Reverse Crunch (ohne Bank), Copenhagen (ohne Bank), L-Sitz, Hollow-Superman-Rolle, alle Pezziball-Übungen (ohne Ball), kniender Crunch mit Band, Hüft-CARs, Echse, Hüft-Flugzeug, Jefferson Curl, Faden einfädeln, Kosakenkniebeuge, Ausfallschritte im Wechsel (mit Tisch), Hängen an der Stange (Füße am Boden), Seitlicher Crunch (ohne Drehung), Faszienrolle einbeinig (beide Beine).

**Ohne Bild (nur Muskelkarte)**, 16 Übungen: Hüftbeuger-Dehnung kniend, Taube, Beinrückseite mit Band, Brustdehnung am Rack, Lat-Dehnung an der Bank, Kindhaltung, Quadrizeps-Dehnung, Wadendehnung, Fahrrad-Crunch, Hip Thrust an der Maschine, Wadenheben einbeinig, BikeErg, Crosstrainer, Treppensteiger, Kobra, Froschhaltung. Bei einigen stehenden Übungen zeigte die Bühne im Player sogar eine fremde 3D-Bewegung, zum Beispiel Marschieren statt Rad.

**Fotos (162):** alle stimmig. Hinweis für spätere Neuaufnahmen: Bei manchen Paaren ist „Start“ die Endposition, etwa bei Kniebeuge, RDL und Hip Thrust. Das stört nicht, weil Fotos nicht im Takt laufen.

## 3. Umsetzung
- `tools/mannequin/studio.py` → `src/components/mannequin/clips-studio.ts` (86 Clips SX-01 … SX-91), Vorschau `studio_prev.py`. Die Clips entstehen mit Vorwärts- und Rückwärtskinematik und Suchläufen: Füße am Boden oder auf der Box, Hände am Boden, auf dem Ball oder an der Stange, Schultern auf der Bank, Knöchel in der Schlaufe.
- `src/components/mannequin/mannequin-3d.tsx`: 22 neue Requisiten. Einhand-Requisiten wechseln beim Spiegeln mit die Seite.
- `src/data/gym.ts`: Zuordnung Übung → Bewegung (`CLIP_FOR`, 96 Änderungen), Seiten-Korrekturen.
- `src/data/gym-flow.ts`: Takt je Übung (`gymTempo`), Zählung (`pacerState`), Phasen (`GYM_PHASES`), Einseitig-Erkennung.
- `src/lib/set-pacer.ts` + `src/components/training/set-pacer.tsx`: Satz-Takt.
- `src/components/training/focus-player.tsx`: Takt im Satz, Vorwarnung und Fortschritt beim Seitenwechsel, gespiegeltes Bild, Phase im Takt, Rückmeldung (F) mit Kontext.
- `src/components/training/exercise-visual.tsx`: Takt- und Seiten-Hinweis, „So läuft die Übung“, Rückmeldung im Detail; `ExercisePhoto` mit Seite und Takt.
- `src/lib/feedback.ts` + `feedback-sheet.tsx`: Wochenblick und Mail an mich; App-Stand „Welle 13 · 25.11.2026“.
- Englisch: `src/i18n/ui-en-w13.ts`.
- Vorschaubilder: 96 Übungen neu gerendert (gym3d-p und gym3d). Der Render-Aufbau liegt außerhalb der App. Neu ist, dass er alle Bilder in einer Seite rendert; das ist etwa 4-mal schneller.

## 4. Weitere grundlegende Befunde
1. Der Studio-Bericht aus Welle 12 hatte die falsche Quelle geprüft. Die Zahl „63 Auffälligkeiten“ war deshalb teils zu hoch und teils zu niedrig; tatsächlich waren es ≈ 80 sichtbare Fehler. Die neue Prüfung rechnet mit der tatsächlich gezeigten Bewegung und mit der Haltung aus der Pose.
2. Bisher zeigte die Bühne bei 16 Übungen ohne Bild trotzdem eine fremde 3D-Bewegung. Diese Übungen haben jetzt eine passende Bewegung und ein passendes Vorschaubild.
3. Die Klimmzugstange liegt mit 1,99 m zu niedrig, um mit gestreckten Beinen zu hängen. Für Hängen und Klimmzug mit Band gibt es deshalb eine hohe Stange (2,29 m).
4. Beim Spiegeln für die rechte Seite blieb die Kettlebell bisher in der linken Hand. Das ist behoben; im Büro betrifft es den einseitigen Farmer's Walk.

## 5. Prüfungen
- Neu: `qa/studio-check.ts` (Fehler statt Bericht) · `qa/w13-check.ts` (Takt, Zählung, Phasen, Clips, Wochenblick).
- Angepasst: `qa/pose-check.ts` erlaubt Sprünge, Box, Rad, Crosstrainer, Handstand und L-Sitz. `qa/visual-check.ts` deckt jetzt nur das Büro ab. `qa/i18n-check.ts` prüft auch die neuen Dateien.
- Ergebnisse: studio-check 1 230/0 · w13-check 1 631/0 · visual-check 1 395/0 · pose-check ohne Auffälligkeiten · w12-check 3 704/0 · i18n 0 fehlend. Die übrigen qa-Skripte laufen unverändert. Typprüfung 0 Fehler, Lint 0 Fehler (37 bekannte Hinweise).

## 6. Browser-Prüfungen
Geprüft wurde am fertigen Build (vite preview), auf Handy 390×844 und 360×640, auf dem Desktop 1280×800, hell und dunkel, auf Englisch und mit „Bewegung reduzieren“. Die Screenshots habe ich angesehen.
- **Welle 13 (neu, `w13test.mjs`): 69/69**
  - A – Satz-Takt: 36/36 in drei Größen. Geprüft: 3D statt Muskelkarte; Takt „2 s runter · 1 s unten halten · 1,5 s hoch“; „1 von 8–12“ wird nach einer Wiederholung zu „2 von 8–12“; Antippen zählt selbst; Rückmeldung mit Kontext (Studio › Training, Satz 1 von 2, „3 von 8–12“, Welle 13); die gezählten 3 Wiederholungen stehen im Satz.
  - B – Seiten im Satz: 10/10. LINKS → „Links geschafft – jetzt rechts“ → RECHTS, der Takt beginnt neu.
  - C – Intervall: 3/3. „Gleich Seitenwechsel“ bei 0:23, danach RECHTS, Fortschritt je Seite.
  - D – Detail und Wochenblick: 17/17. „So läuft die Übung“ mit 4 Phasen, Takt, Rückmeldung; „Diese Woche“ mit Zahlen und „Als Mail an mich“; auch auf Englisch.
  - E – Englisch mit reduzierter Bewegung: 3/3.
- **Regression:**
  - Welle 12: 90/90. Die Prüfung erwartet jetzt „Welle 12 oder neuer“ als App-Stand.
  - Welle 11: 133/133 · Welle 9: 81/81 · Welle 5: 68/68 · Welle 4: 23/23.
  - Welle 6: 51/51. Teil A ist einmal zeitbedingt ausgefallen und ging beim zweiten Lauf durch. Teil D („Büro-Pause bis zum Ende tippen“) lief auf dem Prüfrechner zu langsam; der veröffentlichte Stand von Welle 12 zeigt dort dasselbe Verhalten. Teil D läuft deshalb jetzt mit „Bewegung reduzieren“.

**Während der Prüfung gefunden und behoben**
1. Kettlebell-Snatch und Clean & Press (Muster „Kondition“ in kg) bekamen keinen Takt. Jetzt gilt für Explosives in kg bzw. mit Körpergewicht ein Takt von 0,8 · 0,3 · 1,2 s.
2. Am Desktop lag die große Seitenanzeige über dem Hinweis „Bewegungsmuster in 3D“. Der Hinweis entfällt jetzt, solange die Seite angezeigt wird.
3. Devil Press zeigte als Zielbild die Hocke statt der Hanteln über Kopf. Das Zielbild ist korrigiert und neu gerendert.
4. Bei Hängen an der Stange und Klimmzug mit Band standen die Füße am Boden, weil die Stange zu niedrig war. Es gibt jetzt eine hohe Stange.

## 7. Grenzen
- Die Gelenkwinkel der Figur sind fachliche Entwürfe; sie sollten physiotherapeutisch und trainingswissenschaftlich gegengelesen werden, vor allem Taube, Windmühle und Hollow-Superman-Rolle.
- Für die Fotos gibt es keinen Bildgenerator in dieser Sitzung. Die 96 Übungen zeigen die 3D-Figur.
- Der Satz-Takt ist eine Hilfe. Übernommen werden nur selbst gezählte Wiederholungen, nicht die automatisch weiterlaufende Zahl.
- Wochenblick: Eine automatische Montags-Mail lässt sich in dieser Arbeitsumgebung nicht einrichten. Die Anleitung für Power Automate steht in docs/46.
