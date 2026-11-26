# 49 · Facelift „Ruhige Energie“ (26.11.2026)

**Ergebnis in einem Satz:** Kineo sieht jetzt aus wie ein ruhiges, hochwertiges Trainingsinstrument statt wie eine Sammlung einzelner Effekte – mit zwei bewussten Wow-Momenten (die **Sitzuhr** und der **Pausen-Start, der aus dem Knopf wächst**), einer schwebenden Navigation und einer klaren Regel: *Farbe für Handlung, Tinte für Auswahl*. Inhalte, Abläufe und Bedienung sind unverändert.

Stand: lokal, **nicht veröffentlicht** (live bleibt Welle 14). App-Stand im Feedback: „Welle 15 · Facelift · 26.11.2026“.

---

## 1. Auftrag – kurz bewertet und geschärft

**Stärken des Prompts:** klare Qualitätsmarke (Apple × Linear × Vercel × Stripe × Arc × Raycast), ausdrücklich „keine Effekte um ihrer selbst willen“, Wow-Momente nur mit Nutzen.

**Was fehlte und wie ich es ergänzt habe:**
- *Abgrenzung:* „ohne Inhalte, Logik und Abläufe grundlegend zu verändern“ → keine neuen Funktionen, keine Texte, keine Navigationsstruktur geändert. Nur Gestaltung, Bewegung und kleine Layout-Korrekturen, wo sie die Bedienung verbessern.
- *Messbarkeit:* Vorher/Nachher an Zahlen (Daueranimationen, gleich schwere Flächen, kräftige Flächen pro Bildschirm, Kontrast, Lage der Navigation) und am Qualitätsraster aus Ihrem Designsystem (§16, Mindestwert 4, Eigenständigkeit 3).
- *Rahmen:* Ihr App-Designsystem (70 % vertraut · 20 % durchdachte Details · 10 % Erkennungsmerkmal), WCAG 2.2 AA, „Bewegung reduzieren“, echte Bildschirmgrößen, Leistung.
- *Bestehende Wahlmöglichkeiten respektieren:* Kineo hat 6 Büro- und 6 Studio-Mottos, 9+9 Farben, Stil Klar/Glas/Kontrast, Ecken, Schrift, Tiefschwarz. Das Facelift setzt **darunter** an (Material, Bewegung, Komponenten) und wirkt deshalb in allen Kombinationen.

---

## 2. Befunde vorher (gemessen)

| # | Befund | Zahl / Beleg |
|---|---|---|
| F1 | **Zu viel Dauerbewegung** am Rechner: Regenbogenkante, Glanzschleife, wanderndes Farbband der Wortmarke, Logo-Orbit, Sonne, LED-Lauflicht, Foto-Zoom – gleichzeitig mit Hintergrundlicht und Himmel | **14–15 Endlos-Animationen** aus **8–9 verschiedenen Effekten** gleichzeitig (Heute, Fortschritt, Studio am Rechner) |
| F2 | **Hauptaktion konkurriert:** „Jetzt 3 Min bewegen“ mit umlaufender Regenbogenkante, dazu kräftig gefüllter „Sichern“-Knopf und kräftig gefüllte Kapitel-Auswahl | im ersten Bildschirm (Handy) **2–4 kräftig gefüllte Flächen** in derselben Farbe |
| F3 | **Viele gleich schwere Karten** auf „Heute“ (jede mit Rand und Schatten) | 9 umrandete Flächen am Rechner; 3 aufklappbare Zeilen als einzelne Karten |
| F4 | **Navigation am Handy** als harte Leiste mit Kante; aktiver Bereich als umrandetes Quadrat | — |
| F5 | **Auswahl in Leisten** (Kapitel Heute/Woche/…) als volle Akzentfläche – optisch gleich wie eine Handlung | 6 Kapitel-Leisten in Büro und Studio |
| F6 | **Dunkel im Büro** neutralgrau (#252525 auf #191919), Tiefe nur über Linien | — |
| F7 | **Sitzzeit** – die wichtigste Zahl von „Heute“ – als schlichter Ring, am Rechner klein unten links mit leerer Mitte | Ring 140 px, Fläche zu ~40 % leer |
| F8 | **Kleinüberschriften** sehr weit gesperrt in Versalien | 6–7 Versal-Zeilen je Bildschirm (Rechner) |
| F9 | **Seitenwechsel** mit Weichzeichner-Filter (teuer auf schwachen Geräten) | jede Seite |
| F10 | **Profil-Symbole** als Magenta-Violett-Verlauf, unabhängig von der Bedeutung | 8 Kacheln |
| F11 | **Übungstitel im Player** weiß auf hellem Foto | z. B. „Katze-Kuh im Sitzen“ am Rechner |
| F12 | „Mein Programm“ in den Übungen bricht am Handy mitten im Wort („Program m“, „Lieblings übungen“) | 390 px und 360 px |

---

## 3. Visuelles Leitbild

**„Ruhige Energie“** – Kineo ist ein Instrument für zwei Minuten zwischen zwei Terminen: ruhig im Hintergrund, präzise in der Anzeige, kraftvoll im Moment des Starts.

- **Glas nur für Schwebendes** (Dock, Seitenleiste, Player-Leiste). Inhalte liegen auf ruhigen Flächen, die **von oben beleuchtet** sind (feine Lichtkante + gestaffelter, leicht getönter Schatten).
- **Farbe für Handlung, Tinte für Auswahl.** Die Akzentfarbe gehört der Hauptaktion. Gewählte Kapitel/Segmente sind in Tinte (dunkel auf hell, hell auf dunkel) – höchster Kontrast, keine Konkurrenz zur Handlung.
- **Eine Bewegungssprache.** Was einen neuen Raum öffnet, wächst aus dem Punkt, den man angetippt hat. Markierungen gleiten federnd. Alles andere blendet kurz ein. Keine Endlos-Animation ohne Aufgabe.

---

## 4. Umgesetzt

### Signature-Momente (die 10 %)
1. **Sitzuhr** (Heute): 60-Minuten-Zifferblatt mit 12 Strichen – jeder angefangene 5-Minuten-Abschnitt leuchtet auf. Der Bogen färbt sich mit der Dauer: **ruhig** (< 25 Min, Türkis) → **Zeit für Bewegung** (25–44, Akzent) → **deutlich** (45–59, Warnton) → **zu lange** (ab 60, Korallrot). Ein leuchtender Zeiger-Punkt markiert das Ende. Außerhalb der Arbeitszeit neutral. Am Rechner groß (192 px) links, Gruß und Hauptaktion rechts daneben – die leere Mitte ist weg.
2. **Pausen-Start wächst aus dem Knopf:** Tippen auf „Jetzt 3 Min bewegen“, eine Schnellstart-Karte, ein Programm oder „Workout starten“ öffnet den Player als Kreis genau aus diesem Knopf; die bisherige Ansicht weicht dabei leicht zurück (Tiefe). Gleiche Sprache wie der bestehende Büro↔Studio-Wechsel. Bei „Bewegung reduzieren“ sofort; auf langsamen Geräten nach spätestens 0,45 s ohne Übergang (die Bedienung hat Vorrang).

### Durchdachte Details (die 20 %)
3. **Schwebendes Dock** am Handy (10 px vom Rand, runde Kapsel, Glas, Lichtkante); der aktive Bereich als **Kapsel hinter dem Symbol**, die beim Wechsel federnd gleitet. **Schwebende Seitenleiste** am Rechner (12 px Abstand, 26 px Rundung). Studio mit eigener dunkler, farbig gesäumter Variante.
4. **Gleitende Tinten-Markierung** in allen Kapitel-Leisten (Planen, Fortschritt, Studio-Plan, Studio-Übungen, Studio-Fortschritt) – Ursache → Wirkung statt Umspringen; dieselbe Tinte bei Segment-Auswahlen (z. B. Tempo 1× / 0,75×) und in der Wissensbox.
5. **Energie-Knopf** statt Regenbogenkante: ruhige, leuchtende Fläche mit Lichtkante, farbigem Schatten und federndem Druck. Ein einziger Lichtstreif beim Erscheinen lenkt den Blick, danach nur beim Überfahren. Im Studio-Takt bleibt der Knopf wie gewollt in Tinte; in den Geschichten bleibt der helle Knopf hell.
6. **Beleuchtete Karten** in hell und dunkel; die Heldenfläche eine Stufe höher. **Dunkel im Büro = Graphit** mit einem Hauch Blau (Studio und Tiefschwarz unverändert).
7. **Gruppierte Zeilen** auf „Heute“: „Eigene Pause · Programme · Studio-Woche“ bilden eine Fläche mit Trennlinien statt drei gleich schwerer Karten.
8. **Getönte Symbol-Kacheln** im Profil (Akzent auf 12 % statt Magenta-Verlauf).
9. **Ruhigere Typografie:** Kleinüberschriften weniger gesperrt (0,16 → 0,1 em), Seitentitel präziser (28/32 px, engere Laufweite); große Zahlen mit tabellarischen Ziffern.
10. **Sicherungs-Hinweis** (nur Web-Ausgabe) getönt statt kräftig – wichtig, aber nicht die Hauptaktion.
11. **Player:** Bedienleiste im Studio als Glas; Übungstitel auf der Bühne mit stärkerer Abdunklung und Schatten (lesbar auf hellen Fotos).
12. **Kleinigkeiten mit Wirkung:** „Mein Programm“ bricht nicht mehr mitten im Wort (Knöpfe rutschen in die nächste Zeile); Nebenaktionen im Heldenbereich auf 360-px-Handys einzeilig; Kopf-Knöpfe rund und einheitlich.

### Weniger Dauerbewegung (Ruhe)
13. Abgeschaltet: Regenbogenkante, Glanzschleife, Farbwandern der Wortmarke, Logo-Orbit, wandernde Sonne, LED-Lauflicht im Studio, Foto-Zoom im Hintergrund. **Bleibt:** Hintergrundlicht, Himmel im Heldenbereich (Tageszeit), Kineo-Kern (Assistent „lebt“) und im Studio der langsame Zoom des Empfehlungsfotos.
14. Seitenwechsel ohne Weichzeichner (nur Einblenden + 8 px Bewegung, 320 ms).

**Nicht verändert:** Texte, Inhalte, Abläufe, Navigationsstruktur, Daten, Einstellungen, Mottos/Farben/Stile, Player-Raster („kein Scrollen“ bleibt erhalten).

---

## 5. Design-Token und Komponentenstrategie

| Gruppe | Token | Wert (Kurzform) |
|---|---|---|
| Bewegung | `--mv-ease` | Ausklingen (.22, 1, .36, 1) |
| | `--mv-d-press / hover / pop / sheet / page` | 100 / 160 / 220 / 280 / 320 ms |
| | `--mv-spring` (bestand) | Feder mit leichtem Überschwingen |
| Tiefe | `--mv-e1 / e2 / e3` | 3 Schattenstufen (Karte / Heldenfläche / Schwebendes), hell leicht blau getönt, dunkel tiefschwarz |
| | `--mv-hl` | Lichtkante oben (hell 85 % Weiß, dunkel 7 %) |
| | `--mv-hair` | Haarlinie für Ränder schwebender Elemente |
| Farbe | `--mv-calm` | ruhiger Ton der Sitzuhr (Türkis) |
| | Graphit (dunkel, Büro) | Hintergrund oklch(0.158 0.009 262), Karte oklch(0.205 0.011 262) |
| Auswahl | Tinte | Markierung = Vordergrundfarbe, Schrift = Hintergrundfarbe |

**Komponenten:** `SitDial` (neu, Sitzuhr), `ChapterTabs` (gleitende Markierung), `Segmented` und Wissensbox-Reiter (Tinte), `Eyebrow` (ruhigere Laufweite). Bestehende Bausteine (Panel, Karten, Hauptaktion, Navigation) bekommen das neue Material zentral – deshalb wirkt es in allen Mottos, Farben und Stilen. Der Stil **Klar** bleibt flach (ohne Lichtstreif und Schatten), **Kontrast** behält seine kräftigen Linien.

---

## 6. Referenzen – übernommen und verworfen

| Referenz | Übernommen (abstrahiert) | Verworfen |
|---|---|---|
| Apple (iOS-Tableiste, Fitness-Ringe) | schwebende Navigation, Kapsel am aktiven Symbol, Instrument-Anzeige mit Strichen | Glas für Inhalte |
| Linear / Vercel | Tinte für Auswahl, Haarlinien, Zurückhaltung, präzise Laufweite | einfarbig-graue Oberfläche (Kineo lebt von seinen zwei Welten) |
| Stripe | beleuchtete Flächen, gestaffelte Schatten, eine kräftige Hauptaktion | Verlaufs-Hintergründe auf Inhaltsflächen |
| Arc | schwebende Seitenleiste mit Abstand zum Rand | frei verschiebbare Leisten |
| Raycast | Graphit statt Grau im Dunkeln | Befehlsleiste als Hauptnavigation |
| Bewusst nicht | Parallax-Scrollen, weiches Scrollen (Lenis), 3D in Bedienelementen, Cursor-Effekte auf Touch | – Bedienbarkeit und Barrierefreiheit gehen vor |

**Zusätzliche Bibliotheken:** keine. Alles mit CSS und der eingebauten Übergangs-Funktion des Browsers; die bereits vorhandene Bewegungsbibliothek wird nicht zusätzlich gebraucht.

---

## 7. Barrierefreiheit und „Bewegung reduzieren“
- Auswahl in Tinte: Kontrast der gewählten Beschriftung gegen die Markierung **≥ 4,5 : 1** (gemessen, hell und dunkel, Büro und Studio).
- Navigation: Trefferflächen **≥ 44 × 44 px** (gemessen, Handy und Rechner).
- Sitzuhr: Zahl als Text (Bildschirmleser lesen sie wie bisher), die Grafik ist dekorativ; Farbe ist nie das einzige Merkmal (Zahl + Satz daneben).
- „Bewegung reduzieren“ (System **oder** App-Schalter): kein Kreis-Übergang, Markierung springt, kein Lichtstreif, kein Einblenden.
- Erzwungene Farben (Windows-Kontrast): Auswahl und Sitzuhr in Systemfarben.
- Bestehende Fokus-, Tastatur- und Zurück-Logik unverändert.

## 8. Responsive Logik
- **Handy (360–430 px):** schwebendes Dock; Heldenfläche gestapelt; Nebenaktionen zweispaltig, ab ≤ 380 px kompakter; Inhalte enden über dem Dock (gemessen).
- **Tablet (640–1023 px):** Sitzuhr 168 px neben dem Text.
- **Rechner (≥ 1024 px):** schwebende Seitenleiste; Heldenfläche als Raster (große Uhr links, Gruß + Satz + Aktionen rechts).

## 9. Leistung
- Endlos-Animationen am Rechner (gemessen): Heute **15 → 10**, Fortschritt **14 → 7**, Studio **14 → 8**; aus 8–9 verschiedenen Effekten werden **3** (Hintergrundlicht, Kineo-Kern, dazu Himmel bzw. Studio-Foto). Am Handy waren und bleiben es nur die des Kineo-Kerns.
- Seitenwechsel ohne Filter-Animation.
- Neue Glas-Flächen: nur Dock bzw. Seitenleiste und Player-Leiste.
- Stildatei: +19 kB (+3 kB komprimiert). Keine neuen Bibliotheken.
- Pausen-Start: Übergang nur, wenn er binnen 0,45 s zustande kommt.

---

## 10. Qualitätsprüfung je Bildschirm (Raster aus Ihrem Designsystem, 1–5)

| Bildschirm | Hierarchie | Dichte | Bedienung | Interaktion | Bewegung | Responsiv | Barrierefrei | Leistung | Konsistenz | Premium | Eigenständig | Einfachheit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Heute (Büro) | 3 → **5** | 3 → **4** | 4 → **4** | 4 → **5** | 3 → **4** | 4 → **4** | 4 → **4** | 3 → **4** | 3 → **4** | 3 → **5** | 4 → **5** | 3 → **4** |
| Planen | 3 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **5** | 4 → **4** | 3 → **4** | 3 → **4** | 3 → **3** | 4 → **4** |
| Übungen | 4 → **4** | 3 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 3 → **4** | 4 → **4** | 4 → **4** | 3 → **4** | 3 → **4** | 3 → **3** | 4 → **4** |
| Fortschritt | 3 → **4** | 4 → **4** | 4 → **4** | 4 → **5** | 3 → **4** | 4 → **4** | 4 → **5** | 3 → **4** | 3 → **4** | 3 → **4** | 4 → **4** | 4 → **4** |
| Profil | 3 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 3 → **4** | 3 → **4** | 3 → **3** | 4 → **4** |
| Player Büro | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **5** | 4 → **5** | 4 → **4** | 3 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **5** | 4 → **4** |
| Studio Training | 4 → **5** | 4 → **4** | 4 → **4** | 4 → **5** | 3 → **4** | 4 → **4** | 4 → **4** | 3 → **4** | 4 → **4** | 4 → **5** | 4 → **5** | 4 → **4** |
| Studio Player | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **5** | 4 → **5** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **4** | 4 → **5** | 4 → **4** |

Alle Bildschirme erreichen die Mindestwerte (4, Eigenständigkeit 3). Offen bleibt bewusst: Planen, Übungen und Profil sind eher vertraut als eigenständig – für Arbeits- und Einstellungsseiten gewollt.

---

## 11. Prüfungen

- **Prüfskripte:** alle 33 grün, davon neu `qa/facelift-check.ts` (64 Prüfungen: Sitzuhr-Logik, Token, keine zwecklosen Endlos-Animationen, Tinte statt Akzent, Start-Übergang inkl. Schutz für langsame Geräte und „Bewegung reduzieren“, keine Namensgleichheit neuer Klassen).
- **Typprüfung** sauber, **Lint** 0 Fehler (nur bestehende Hinweise), **Build** ok.
- **Browser – neu `fltest.mjs`:** 104/104 (Dock/Seitenleiste, Trefferflächen, Markierung, Kontrast, Sitzuhr-Ton und -Striche, Rechner-Raster, eine Hauptaktion, verbotene Endlos-Animationen, Gruppe, Graphit, Start-Übergang mit und ohne „Bewegung reduzieren“, Büro und Studio; Handy 390 × 844 und 360 × 640, Rechner 1440 × 900, hell/dunkel, Englisch).
- **Regression:** W4 23/23 · W5 68/68 · W6 51/51 · W9 81/81 · W11 133/133 · W12 89/90 · W13 69/69 · W14 113/113. Die eine offene W12-Prüfung (Übungsdetail am Handy) wackelt aus Zeitgründen nachweislich auch mit dem veröffentlichten Stand (dort 1 von 2 Läufen) und besteht mit etwas mehr Wartezeit; ebenso gelegentliche Wackler in W6 (A/D), die mit dem veröffentlichten Stand genauso auftreten.
- **Bildschirmfotos selbst angesehen:** Heute, Planen, Übungen, Fortschritt, Profil, Player (Büro/Studio), Studio-Training – hell/dunkel, Handy/Rechner, Englisch.

**Grenzen:** Geprüft im simulierten Browser, nicht auf echten Geräten. Der Kreis-Übergang braucht einen aktuellen Browser (Chrome/Edge, Safari ab 18); ältere Browser öffnen den Player wie bisher ohne Übergang.

---

## 12. Nächste Schritte
1. **Veröffentlichen** (auf Ihr Ja).
2. Danach **Web-Paket** neu bauen (Kineo-Web-Paket.zip).
3. Optional später: dieselbe Material-Sprache für die Blätter von unten (Einstellungen, Tagesplan) und eine sanfte Zahl-Animation der Sitzuhr beim Öffnen.
