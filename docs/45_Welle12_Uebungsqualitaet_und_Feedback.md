# Welle 12 „Übungsqualität & Feedback“

Stand: 24.11.2026 · lokal umgesetzt und geprüft, **noch nicht veröffentlicht** (live = Welle 11)

## 1. Ergebnis in Kürze

| Thema | Vorher (gemessen) | Jetzt |
|---|---|---|
| Bild passt nicht | 36 der 39 Übungen ohne Foto liehen sich die 3D-Bewegung einer anderen Übung – 30 automatisch erkennbare Widersprüche in 24 Übungen (falsches Hilfsmittel, Sitzen statt Stehen …); 8 von 99 Fotos fehlerhaft; 37 Übungen mit Foto kommen sitzend **und** stehend vor, das Foto zeigt aber nur eine Haltung | 30 eigene 3D-Bewegungen (Stuhl, Tisch, Stufe, Türrahmen an der richtigen Stelle), 8 fehlerhafte Fotos durch 3D ersetzt (Neuaufnahme-Liste), Foto nur noch, wenn die Haltung passt – sonst 3D. Neue Prüfung `qa/visual-check.ts`: 0 Fehler (vorher 35) |
| Seite unklar | 53 einseitige Übungen, 14 davon ohne jede Seitenangabe; Seitenwechsel nur bei einem Teil angesagt, ohne Vorwarnung und ohne „links/rechts“; Fotos nie gespiegelt; manche 3D-Figuren wechselten bei jeder Wiederholung die Seite, obwohl der Text „erst eine Seite“ verlangt | Jede einseitige Übung hat einen Ablauf: erst links, dann rechts (39) oder im Wechsel (16). Große Anzeige LINKS/RECHTS, Fortschritt je Seite, gespiegeltes Bild, Vorwarnung „Gleich Seitenwechsel“ 3 s vorher, Ansage „jetzt rechts“ |
| Komplexe Abläufe | Nur Start- und Endbild | 19 Übungen mit 2–5 Phasen (Kurztext, Zeitanteil, Schlüsselpose); der Player zeigt die laufende Phase im Takt |
| Wiederholungen | Zähler = Durchläufe der Animation, auch bei 30 Halteübungen („Wiederholung 7“ beim Dehnen); Foto-Takt fest 3,2 bzw. 6 s; keine Zielzahl | Tempo je Übung (z. B. 2 s runter · 1 s halten · 2 s hoch), Wiederholungen aus Dauer und Tempo, Zähler „3 von 8“ mit Bewegungswort, Ton/Ansage im Takt, Figur und Foto laufen im selben Takt, selbst weitertippen; Halteübungen zeigen „Halten · noch 12 s“ |
| „Beschwerde“ | Roter Knopf im Player – tatsächlich der Sicherheitsablauf bei Schmerz/Schwindel (Übung sperren, 7 Tage sanfter, 112-Hinweis) | Knopf „Rückmeldung“ (neutral, auch Taste F/B). Ganz oben im Fenster: „Schmerz oder Unwohlsein?“ → derselbe Sicherheitsablauf wie bisher. Keine Daten verloren; Verlauf zeigt „Abgebrochen: Unwohlsein“ |
| Feedback | – | In < 10 s aus Player, Übungsdetail, Befehlspalette und Frag Kineo (Text/Sprache). Kontext automatisch. Zentral in **OneDrive › Apps › Kineo › Kineo-Feedback.csv** (öffnet in Excel), offline zwischengespeichert, Status neu · geplant · umgesetzt unter Profil › Meine Rückmeldungen |

## 2. Audit (gemessen, vor der Umsetzung)

Geprüft: alle 138 Büro-Übungen – 99 Fotopaare einzeln angesehen, 39 3D-Darstellungen gerendert und angesehen, Daten (Position, Hilfsmittel, Schritte, Hinweise) automatisch abgeglichen; Studio: Stichprobe 18 Übungen angesehen + automatischer Bericht über alle 310.

### 2.1 Büro – Fehlzuordnungen (Übung · gezeigt · verlangt · Schwere · Korrektur)

| Übung | gezeigt | verlangt | Schwere | Korrektur |
|---|---|---|---|---|
| EX-007 Aufstehen und Hinsetzen | Bürostuhl mit Rollen | Stuhl ohne Rollen | hoch (Sicherheit) | Foto gesperrt → 3D mit festem Stuhl; Neuaufnahme |
| EX-083 Handgelenk beugen mit Kurzhantel | Armbeugen, Unterarm hebt ab | nur Handgelenk, Unterarme liegen | hoch | 3D; Neuaufnahme |
| EX-103 Bulgarische Kniebeuge am Stuhl | Ausfallschritt am Tisch, Fuß am Boden | Fußrücken hinten auf dem Stuhl | hoch | eigene 3D-Bewegung (Stuhl hinter der Figur) |
| EX-105 Liegestütze am Schreibtisch | Liegestütz an der Wand | Hände an der Tischkante | hoch | eigene 3D-Bewegung |
| EX-106 Liegestütze, Füße auf dem Stuhl | Liegestütz am Boden | Füße erhöht auf dem Stuhl | hoch | eigene 3D-Bewegung |
| EX-107 Dips am Stuhl | Wandliegestütz im Stehen | Hände an der Sitzkante, absenken | hoch | eigene 3D-Bewegung |
| EX-108 Standwaage | Vorbeuge auf beiden Beinen | Oberkörper und freies Bein wie eine Wippe | hoch | eigene 3D-Bewegung |
| EX-110 Burpees ohne Sprung | Kniebeuge | Hocke → Stütz → Hocke → Stand | hoch | eigene 3D-Bewegung + 4 Phasen |
| EX-111 Bergsteiger am Schreibtisch | Kniehub ohne Tisch | schräger Stütz am Tisch | hoch | eigene 3D-Bewegung |
| EX-115 Seitstütz am Schreibtisch | Unterarmstütz an der Wand | Unterarm seitlich auf dem Tisch | hoch | eigene 3D-Bewegung |
| EX-116 Kniebeuge mit Drücken (Band) | Kniebeuge mit Hanteln, ohne Drücken | Band, Arme nach oben | hoch | eigene 3D-Bewegung + Phasen |
| EX-117 Kreuzheben mit Band | Kettlebell | Band unter den Füßen | hoch | eigene 3D-Bewegung |
| EX-122 Drücken im Türrahmen | sitzend, Hände vor der Brust | stehend im Rahmen, nach außen drücken | hoch | eigene 3D-Bewegung |
| EX-124 Brustwirbelsäule über die Stuhllehne | stehend, ohne Stuhl | sitzend über die Lehne strecken | hoch | eigene 3D-Bewegung |
| EX-125 Faden einfädeln am Schreibtisch | Open Book ohne Tisch | Hand am Tisch, Arm durchfädeln, aufdrehen | hoch | eigene 3D-Bewegung + 4 Phasen |
| EX-128 Taube am Schreibtisch | sitzende Figur-4 | stehend, Unterschenkel auf dem Tisch | hoch | eigene 3D-Bewegung |
| EX-129 Beinrückseite am Stuhl | sitzend | stehend, Ferse auf dem Stuhl | hoch | eigene 3D-Bewegung |
| EX-130 Lat-Dehnung am Schreibtisch | Vorbeuge ohne Tisch | Hände auf der Platte, Brust sinkt | hoch | eigene 3D-Bewegung |
| EX-133 Unterarme am Schreibtisch dehnen | Arme in der Luft | Handflächen auf der Tischplatte | hoch | eigene 3D-Bewegung |
| EX-134 Wadendehnung an der Stufe | Wadendehnung an der Wand | Fußballen auf der Stufenkante | hoch | eigene 3D-Bewegung |
| EX-137 Wirbelsäulen-Welle im Stand | sitzend | stehend einrollen/aufrollen | hoch | eigene 3D-Bewegung + 4 Phasen |
| EX-015 Brustöffner im Türrahmen | gestreckter Arm | Unterarm am Rahmen, Ellbogen Schulterhöhe | mittel | 3D; Neuaufnahme |
| EX-026 Außenrotation mit Band | Arm seitlich gestreckt, anderer Ausschnitt | Ellbogen bleibt am Körper | mittel | 3D; Neuaufnahme |
| EX-044 Oberschenkel mit Faszienrolle | Rolle unter Knie/Schienbein | unter dem Oberschenkel | mittel | 3D; Neuaufnahme |
| EX-086 Step-ups an der Stufe | Endbild neben der Stufe | oben auf der Stufe | mittel | neue 3D-Bewegung; Neuaufnahme |
| EX-088 Hampelmann ohne Sprung | zweimal breiter Stand | Start geschlossen | mittel | 3D; Neuaufnahme |
| EX-090 Kniebeugen zügig | Start schon in der Hocke | Start aufrecht | mittel | 3D; Neuaufnahme |
| EX-100 Seitschritte mit Mini-Band | Stand ohne Schritt | Schritt zur Seite | mittel | eigene 3D-Bewegung |
| EX-104 Einbeinige Kniebeuge zum Stuhl | Aufstehen aus dem Sitz (beidbeinig) | auf einem Bein absenken | mittel | eigene 3D-Bewegung |
| EX-113 Ausfallschritt mit Knieheben | mit Tisch, ohne Knieheben | frei, Knie nach vorn-oben | mittel | eigene 3D-Bewegung + Phasen |
| EX-118 Kettlebell-Swing | Kreuzheben | Schwung bis Brusthöhe | mittel | eigene 3D-Bewegung |
| EX-119 Klimmzug-Negativ | ohne Stuhl | vom Stuhl einsteigen | mittel | eigene 3D-Bewegung + Phasen |
| EX-126 Tiefe Hocke mit Stütze | halbe Kniebeuge, ohne Tisch | tief, Hände an der Tischkante | mittel | eigene 3D-Bewegung |
| EX-127 Kosaken-Verlagerung | breiter Stand | zur Seite in die Hocke | mittel | eigene 3D-Bewegung |
| EX-131 Hüftbeuger-Dehnung kniend am Stuhl | kniender Ausfallschritt ohne Stuhl | Fußrücken auf dem Stuhl hinter dir | mittel | eigene 3D-Bewegung |
| EX-136 Seitdehnung am Türrahmen | ohne Rahmen | Hand oben am Rahmen | mittel | eigene 3D-Bewegung |
| EX-138 Schulterkreise mit gestrecktem Arm | beide Arme | ein Arm, dann der andere | mittel | eigene 3D-Bewegung |
| EX-005 Kniehub im Stehen | Hände an den Hüften | Text: „Eine Hand am Tisch“ | mittel | Text: „Hände an die Hüften – bei Bedarf eine Hand am Tisch“, als Stütze hinterlegt |
| EX-003 Wadenheben | Hand am Tisch | Text nennt Tisch/Wand, nicht als Stütze hinterlegt | niedrig | als Stütze hinterlegt (wird ohne Tisch/Wand nicht mehr vorgeschlagen) |
| EX-082 Unterarme drehen | beide Unterarme | Text „im Wechsel“ klang einseitig | niedrig | Text „ruhig hin und her drehen“ |
| 37 Übungen sitzend/stehend | Foto nur in einer Haltung (27 sitzend, 10 stehend) | Haltung der Pause | mittel (systematisch) | Foto nur bei passender Haltung, sonst 3D (sitzt bzw. steht richtig) |
| 17 Fotopaare | Start- und Endbild kaum zu unterscheiden (z. B. Schulterkreisen, Kinn-Rückzug) | sichtbare Bewegung | niedrig | Zähler, Bewegungswort und Phasen tragen den Ablauf; Neuaufnahme optional |

8 geliehene Bewegungen bleiben, weil Haltung, Hilfsmittel und Bewegung wirklich gleich sind (Sprungkniebeugen, Wandsitz mit Fersenheben, Unterarmstütz, Treppen-Sprints, Hampelmann, Tempo-Kniebeuge, Nacken-Halbkreise, lockere Vorbeuge) – geprüft.

### 2.2 Studio (mitgedacht)
Stichprobe 18: 12 stimmig (alle mit Foto stimmig), 6 deutlich falsch – alle mit geliehener 3D-Bewegung: Kettlebell-Snatch zeigt Kreuzheben, TRX-Pistol zeigt beidbeinige Kniebeuge ohne Schlinge, Man Maker zeigt Kniebeuge, Plank Jacks zeigt Wandstütz, TRX-Seitstütz ohne Schlinge, Hüftbeuger-Marsch ohne Mini-Band. Der Bericht von `qa/visual-check.ts` findet in den 148 Studio-Übungen ohne Foto 63 Auffälligkeiten (25× Schlinge fehlt, 13× Band/Mini-Band fehlt, 8 mehrphasige Abläufe mit Einzelbewegung, 8 ohne Bewegung). **Vorschlag Welle 13a „Studio-Bilder“**: dieselben Werkzeuge (eigene Clips, Requisiten Schlinge/Band, Prüfung als Fehler statt Bericht), die Seiten-/Tempo-Logik auf Studio-Sätze übertragen (Studio zählt schon Sätze und Wiederholungen; neu: Seite je Satz bei einseitigen Übungen).

## 3. Umsetzung

### 3.1 Bild und Animation
- `src/data/visual-meta.ts`: was jedes der 99 Fotos zeigt (Haltung, Hilfsmittel, Bewegung erkennbar, Seite, Bildfehler). Die Bühne zeigt das Foto nur, wenn es keinen Fehler hat und zur Haltung passt; sonst die 3D-Figur. Vorschaubilder in Listen folgen derselben Regel.
- 30 neue 3D-Bewegungen (`tools/mannequin/office.py` → `src/components/mannequin/clips-office.ts`), mit Rückwärtskinematik für Hände und Füße auf Tisch, Stuhl, Stufe und Matte; neue Requisiten: Stuhl vor/hinter der Figur, Schreibtisch in Sitzhöhe, Tisch seitlich, Türrahmen seitlich. 3D-Vorschaubilder EX-100–138 und der 8 gesperrten Fotos neu gerendert (die „klassische“ Figur nutzt für diese 47 Übungen vorerst die Premium-Bilder).
- Neue Prüfung `qa/visual-check.ts` (1 396 Prüfungen): Text ↔ Hilfsmittel, Foto ↔ Haltung/Hilfsmittel/Bildfehler, 3D ↔ Haltung/Requisiten/Sitz-Variante, geliehene Bewegungen, gespiegelte Animation ↔ Seitenmodell, einseitig ↔ Seitenangabe, Tempo plausibel, Phasen vollständig; Studio als Bericht. `qa/pose-check.ts` kennt jetzt Füße auf Stuhl/Stufe und Hängen.

### 3.2 Seiten
- `src/data/exercise-flow.ts`: je Übung `beide`, `nacheinander` (erst links, dann rechts) oder `wechsel` (je Wiederholung). Erste Seite = Seite auf dem Foto (sonst links).
- Player: große Anzeige LINKS/RECHTS (Farbe + Wort), Fortschritt je Seite, „Seite 1 von 2“, Vorwarnung 3 s vorher (Anzeige pulsiert, Ansage „Gleich Seitenwechsel“, Vibration), beim Wechsel Ton + „Seite wechseln – jetzt rechts“; Foto gespiegelt, 3D-Figur auf der richtigen Seite. Im Übergang und in der Startansage: „Erst links, dann rechts · 4 Wiederholungen je Seite“.

### 3.3 Phasen
- 19 Übungen mit 2–5 Phasen (Kurztext DE/EN, Zeitanteil, Schlüsselpose im 3D-Clip). Player: Phasenleiste + „2/4 Füße nacheinander zurück in den Stütz“ im Takt; Übungsdetail: „So läuft die Übung“ mit nummerierten Phasen.
- **Kein Bildgenerator in dieser Sitzung** – die Phasen nutzen die 3D-Posen. Bildliste für dich: `bun qa/photo-list.ts --welle12` und die Bildübersicht im Ausgabeordner (8 Neuaufnahmen = 16 Bilder, 13 Phasenfolgen = 47 Schlüsselposen, Stil wie bisher).

### 3.4 Tempo und Wiederholungen
- Tempo je Bewegungsart, z. B. Kniebeuge 2 s runter · 1 s halten · 2 s hoch, Band-Rudern 1,5 s ziehen · 1 s halten · 2 s zurück, Box-Atmung 4-4-4-4, zügige Kniebeuge 1,2 · 0,3 · 1,2 s (≈ 15 in 45 s wie im Text). 96 Übungen zählen, 30 halten, 12 laufen im eigenen Tempo.
- Wiederholungen = Dauer ÷ Tempo (Tempo bis 30 % gestreckt, damit die letzte Wiederholung mit der Zeit endet; im Wechsel immer gerade Zahl). Zähler „3 von 8“ + Bewegungswort + Fortschritt im Abschnitt; Ansage der Zahl (bei ruhigem Tempo), leiser Ton je Abschnitt, Takt-Musik/Vibration; Antippen zählt selbst weiter. Figur und Foto folgen dem Zähler.

### 3.5 Rückmeldung statt „Beschwerde“
- Player: Knopf „Rückmeldung“ (Taste F; B bleibt als Abkürzung). Die Pause hält an, solange das Fenster offen ist, und läuft danach weiter. Oben im Fenster: „Schmerz oder Unwohlsein?“ → unveränderter Sicherheitsablauf (Sperren, 7 Tage sanfter, 112-Hinweis).
- 1 Tipp Kategorie (Bild passt nicht · Seite unklar · Zählung/Tempo · Ablauf unklar · Bedienung/UI · Text · Idee · Sonstiges) → optional Detail → optional ein Satz (auch diktiert) → Senden. Im Test 4–5 Bedienschritte.
- Überall: Übungsdetail („Rückmeldung“), Befehlspalette („Rückmeldung geben“, „Meine Rückmeldungen ansehen“), Frag Kineo („Feedback: …“ speichert direkt; „Das Bild passt nicht“, „Ich habe eine Idee“ öffnen das Fenster mit dem Satz).
- Kontext automatisch: Bildschirm, Übung, Phase, Seite, Wiederholung, Zeit in der Übung, App-Stand, Gerät, Sprache.
- Ablage: `OneDrive › Apps › Kineo › Kineo-Feedback.csv` (Excel, Spalten Datum · Kategorie · Detail · Bereich · Übung · Übungs-ID · Phase/Seite · Wiederholung · Zeit · Text · Gerät · Sprache · App-Stand · Status · Umgesetzt in). Nutzt die vorhandene OneDrive-Verbindung, keine neue Freigabe. Web-Ausgabe ohne Microsoft 365: dieselbe Datei im App-Ordner der eigenen OneDrive (über die bestehende Anmeldung). Ohne Netz: auf dem Gerät, wird beim nächsten Start/Online-Gehen übertragen.
- Profil › Meine Rückmeldungen: Einträge mit Status neu · geplant · umgesetzt (· verworfen) und „Umgesetzt in …“ – gelesen aus der Tabelle.
- Körperliche Beschwerden gehen bewusst nicht in die Tabelle (Gesundheitsdaten bleiben auf dem Gerät).

### 3.6 Verbesserungsschleife
1. Jede Verbesserungsrunde öffnet zuerst `Kineo-Feedback.csv` und filtert Status „neu“.
2. Bündeln nach Übung und Kategorie; je Bündel eine Maßnahme (IMP) ableiten; Status → „geplant“.
3. Nach Umsetzung: Status „umgesetzt“, Spalte „Umgesetzt in“ = Welle/Runde. Die App zeigt das beim nächsten Abgleich an.
4. Wochenbericht (montags per Mail): richte ich nach dem Veröffentlichen ein (zugesagt).

## 4. Weitere grundlegende Befunde
1. Der „Beschwerde“-Knopf war ein Sicherheitsweg – ihn zu entfernen hätte die 7-Tage-Schonung und den Notfallhinweis gekappt. Darum: im Feedback ganz oben erhalten.
2. Halteübungen wurden hin- und herbewegt angezeigt (Dehnung „pumpte“) – jetzt ruht das Bild in der Zielposition.
3. Fotos zeigten bei 37 Übungen je nach Pause die falsche Haltung (Sitzen/Stehen) – jetzt 3D, wenn das Foto nicht passt.
4. Studio leiht ebenfalls Bewegungen (63 Auffälligkeiten) – Vorschlag Welle 13a.

## 5. Prüfungen
- Neu: `qa/visual-check.ts` 1 396/0 · `qa/w12-check.ts` 3 690/0 (Ablauf aller 138 Übungen bei 70/100/140 % Dauer, Seitenwechsel und Vorwarnung, Zähler, Weitertippen, Phasen; Feedback speichern/Kontext/Tabelle hin und zurück/Status/Offline; Frag Kineo DE/EN).
- Bisherige qa-Skripte: alle grün (siehe Abschnitt 6 für die Browser-Läufe). Typprüfung 0 Fehler, Lint 0 Fehler (37 bekannte Hinweise), Übersetzungen 0 fehlend.

## 6. Browser-Prüfungen
Fertiger Build (vite preview), Handy 390×844 und 360×640, Desktop 1280×800, hell und dunkel, Englisch, „Bewegung reduzieren“. Screenshots angesehen.
- **Welle 12 (neu, `w12test.mjs`): 89/90** – A Seiten 27/27 (LINKS → Vorwarnung → RECHTS, „Seite 2 von 2“, 3 Größen, hell/dunkel) · B Zähler 14/14 („1 von 7“, nach einer Wiederholung „2 von 7“, Bewegungswort wechselt runter/halten/hoch, Antippen zählt weiter, Kopfdrehen LINKS/RECHTS je Wiederholung) · C Phasen 4/4 · D Rückmeldung im Player 24/24 (Pause hält an und läuft weiter, 5 Bedienschritte inkl. Detail und Satz, Kontext gespeichert, Sicherheitsweg) · E Übungsdetail/Befehlspalette/offline/Frag Kineo/Meine Rückmeldungen 15/16 · F Englisch + reduzierte Bewegung 5/5. Die eine Abweichung: am Handy wurde der Text „So läuft die Übung“ im ersten Moment noch nicht gelesen – der Screenshot zeigt ihn vollständig; am Desktop grün.
- Regression: Welle 11 133/133 · Welle 4 23/23 · Welle 5 68/68 · Welle 6 51/51 · Welle 9 81/81. (Welle 6 „Büro-Pause bis zum Ende“: die Prüfung wartet jetzt bis zu 8 s auf den Abschluss-Bildschirm – der Prüfrechner ist langsam.)

**Während der Prüfung gefunden und behoben**
1. Am Handy lief der Übungsname unter die große Seitenanzeige – Titel wird jetzt neben der Anzeige umbrochen.
2. Frag Kineo verstand „Feedback: … bei der Taube …“ als Taubheitsgefühl (Sicherheitsweg) – „Taube“ ist hier die Übung; echte Beschwerden („Feedback: mir tut der Nacken weh“) gehen weiterhin in den Sicherheitsweg.
3. Bei drei Übungen (Aufstehen und Hinsetzen, Bulgarische Kniebeuge, Faden einfädeln) passten Phasen und Takt-Abschnitte nicht zusammen – angeglichen, neue Prüfung „Phasengrenzen passen zum Takt“.
4. Die Bestätigung nach dem Senden liegt am Handy kurz über den unteren Knöpfen (3,5 s) – bewusst kurz gehalten; beobachten.

## 7. Grenzen
- Phasen und Neuaufnahmen nutzen die 3D-Figur, bis neue Fotos da sind (kein Bildgenerator in dieser Sitzung).
- Die „klassische“ 3D-Figur zeigt für die 47 neu gerenderten Vorschaubilder vorerst die Premium-Figur.
- Welche Körperseite ein Foto zeigt, ist für 8 einseitige Fotos sicher erkannt; bei den übrigen beginnt Kineo links und spiegelt für rechts.
- Gelenkwinkel der 3D-Figur sind fachliche Entwürfe (wie bisher) und physiotherapeutisch gegenzulesen.
- Studio: nur Bericht (63 Auffälligkeiten), Umsetzung als eigene Welle.
