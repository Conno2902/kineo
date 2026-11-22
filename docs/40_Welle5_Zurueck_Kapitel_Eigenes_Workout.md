# 40 · Welle 5 „Griffig“: Zurück-Taste, Kapitel im Studio, eigenes Workout (22.11.2026)

## 1. Ergebnis auf einen Blick

Umgesetzt sind alle vier Vorschläge aus Welle 4 (docs/39 §5) – dazu drei Ergänzungen, die sich bei der Umsetzung als nötig gezeigt haben (Studio-Bibliothek wie im Büro, Favoriten als Kapitel, Sprünge aus „Frag Kineo“). Gemessen mit denselben Daten wie in Runde 38 und Welle 4:

| | Vorher | Nachher |
|---|---|---|
| **Zurück-Taste am Handy** (Android, auch als installierte Web-App) | verlässt die App – auch mitten im Workout oder bei offenem Fenster | schließt zuerst das oberste Fenster oder Blatt; im Player kommt die Rückfrage „Workout beenden?“ (nie stilles Verwerfen); auf einem anderen Reiter geht es zum Start – erst dort verlässt „Zurück“ die App |
| **Plan (Studio)**, Seitenlänge | 3,3 Bildschirmhöhen (Handy 3,2 · kleines Handy 4,4) | **2,2** im Kapitel „Woche“ (Handy 2,1 · kleines Handy 2,8); Block, Termine und Favoriten je etwa 1 |
| **Übungen (Studio)** | 4,7 (Handy 7,0 · kleines Handy 8,9) | **2,3** (Handy 2,4 · kleines Handy 3,1) |
| **Heute (Büro)**, unterer Teil | Schnellstart immer offen, zwei Karten aufklappbar, Studio-Status als großer Block | **vier gleich gebaute Karten** – Schnellstart · Eigene Pause · Programme · Studio-Woche –, immer nur eine offen, gemerkt; Seitenlänge gleich (2,1) |
| **Eigenes Workout** im Studio | nur über den Generator | Plus im Bild sammelt bis zu 12 Übungen; Reihenfolge, Ziel, Ablauf, Aufwärmen & Ausklang wählen; Vorschau, Favorit, Start |
| **Favoriten** im Studio | kleine Knöpfe ganz unten auf „Training“, Löschen ohne Rückweg | eigenes Kapitel mit Karten (Ziel · Dauer · Übungen), „Wiederholen“, Löschen mit „Rückgängig“ |
| **Frag Kineo** | öffnet Bereiche | springt auch direkt in Kapitel: „Zeig meine Favoriten“, „Zeig die Muskelkarte“, „Ich will Übungen selbst auswählen“, „Öffne den Trainingsblock“ |

## 2. Was sich ändert – und warum

| # | Bereich | Problem | Lösung |
|---|---|---|---|
| W5.1 | **Zurück-Taste am Handy** | Android-Nutzer drücken „Zurück“, um ein Fenster zu schließen – bisher verließ das die App, auch mitten im Workout | Jede offene Ebene hört auf „Zurück“, immer nur die oberste: Fenster, Blätter, Rückfragen („Zurück“ = „Abbrechen“), Vorschau, Tour, Erfolgs-Animation, Büro-Pause (wie „Beenden“ – die Pause ist sofort gespeichert), Rückmeldung (wie „Fertig“), Studio-Player (erst offenes Blatt schließen, sonst Rückfrage „Workout beenden?“), Spiele (Rückfrage wie bisher). Auf einem anderen Reiter führt „Zurück“ zum Start des Bereichs. Technik des Browsers selbst (Schließen-Anfrage) – kein künstlicher Verlauf, daher keine Nebenwirkung im Firmen-Player. Am Rechner bleibt Esc wie bisher; iPhone hat keine Zurück-Taste |
| W5.2 | **Plan (Studio) in Kapiteln** | 3,3 Bildschirmhöhen; Wochenplan, sieben Empfehlungen, Rückblick, Block und Termine untereinander | Woche (Wochen-Review, Plan, die drei wichtigsten Empfehlungen – „Alle 7 zeigen“ auf Wunsch) · Block (Trainingsblock, Rückblick „Hat’s funktioniert?“) · Termine (Outlook) · Favoriten |
| W5.3 | **Übungen (Studio) wie im Büro** | 7 Bildschirmhöhen am Handy: Muskel-Explorer oben, darunter große Einzelkarten, zwei Zeilen Filter-Chips | Zwei Kapitel: Bibliothek · Muskeln. Bibliothek wie im Büro: Suche und Filter bleiben oben, eine Zeile Bewegungsmuster, „Filter“-Blatt (Geräte, Stufe) mit Trefferzahl und Zähler am Knopf, Karten zweispaltig am Handy |
| W5.4 | **Eigenes Workout (Korb)** | Wer eigene Übungen trainieren wollte, musste den Generator überlisten | Plus im Bild (oder „Zum Workout“ im Detail, auch im Muskel-Explorer) sammelt Übungen; die Zahl zeigt den Platz. Leiste unten „Eigenes Workout · 4 Übungen · 31 Min“. „Bearbeiten“: Reihenfolge, Entfernen, Ziel (Kraft 4–6 · Aufbau 8–12 · Fitness 10–15), Ablauf (Satz für Satz · Supersätze · Zirkel), Aufwärmen & Ausklang; Hinweis bei fehlendem Gerät, bei Gesundheitsangaben und bei über 90 Minuten. „Ansehen“ öffnet die bekannte Vorschau (tauschen, verschieben, Favorit, „Auswahl ändern“), Start leert den Korb. Gewichte schlägt Kineo aus deinem Verlauf vor; der Titel nennt die Hauptmuskeln („Eigenes Workout · Brust & Rücken“) |
| W5.5 | **Favoriten** | Favoriten nur als kleine Knöpfe ganz unten, versehentliches Löschen endgültig | Kapitel „Favoriten“ im Plan: Karten mit Ziel, Dauer und Übungszahl, „Wiederholen“ für das letzte Workout, Löschen mit „Rückgängig“ (auch bei den Knöpfen auf „Training“) |
| W5.6 | **Heute (Büro)** | Unter der Hauptkarte unterschiedlich gebaute Bereiche; Schnellstart immer offen | Vier gleiche Karten mit Symbol, Titel und Kurzstatus; öffnet man eine, schließt die andere; Kineo merkt sich die offene Karte. Studio-Woche (Erholung je Muskel, Block, nächstes Workout) als vierte Karte; Schnellstart-Karten etwas kompakter |
| W5.7 | **Büro-Bibliothek** | „Zur Pause“ nur im Detailfenster | Plus im Bild wie im Studio, erneutes Tippen nimmt die Übung heraus; 3D-Kennzeichen sitzt jetzt unten rechts |
| W5.8 | **Frag Kineo** | Kapitel waren per Sprache nicht erreichbar | Sprünge in Favoriten, Trainingsblock, Studio-Termine, Muskel-Explorer und Bibliothek; Wissensfragen („Was ist ein Trainingsblock?“) bleiben Wissensfragen |
| – | Kleinigkeiten | – | „1 Workout“ statt „1 Workouts“; Tour-Texte zu Schnellstart, Studio-Woche und eigenem Workout aktualisiert |

Nichts wurde gestrichen: Alle Inhalte sind weiter da – nur in einem Kapitel oder einer Karte.

## 3. Prüfungen (22.11., lokal)

- **Funktionsprüfung im Browser: 68 von 68 bestanden** – u. a. Zurück schließt Detailfenster, Filter-Blatt, Vorschau und Rückfrage; Zurück in der Büro-Pause beendet und speichert (58 → 59 Einträge), auf der Rückmeldung geht es zu „Heute“; im Studio-Player erst Rückfrage, zweites Zurück „Weitertrainieren“, drittes wieder die Rückfrage; im Spiel wirkt Zurück auf der Rückfrage wie „Abbrechen“; auf „Übungen“ führt Zurück zu „Heute“, dort ist keine Zurück-Ebene aktiv; am Rechner werden keine Ebenen angelegt, Esc wie bisher. Plan mit vier Kapiteln, Favorit erscheint als Karte, Löschen und „Rückgängig“; Übungen zweispaltig, Plus füllt den Korb (1, 2, 3), Detail zeigt „Im Workout (Nr. 1)“, Reihenfolge ändern, Entfernen, Zirkel, Vorschau „Eigenes Workout …“, Start leert den Korb; Filter „Kettlebell“ 310 → 13 Übungen; Heute: eine Karte offen, nach Neuladen gemerkt; „Zeig meine Favoriten“ und „Zeig die Muskelkarte“ öffnen das richtige Kapitel; keine Fehler auf den Seiten.
- **Welle-4-Prüfung erneut: 23 von 23** (keine Rückschritte).
- **Typprüfung** sauber · **Lint** 0 Fehler (37 Hinweise wie zuvor) · **Übersetzungen** vollständig (3 291 Schlüssel, 0 fehlend).
- **Prüfskripte grün:** Frag Kineo (367/367 + 100/100 + **19/19 Kapitel-Sprünge**, 376/376 Vorschläge), Assistent alt (1 633 Prüfungen), Studio, Sicherheit (10 000 Zufallsprofile), Schicht, Sync, Web-Ausgabe, Klangwelt, Posen – neu: **Eigenes Workout 162 000 Varianten** (zufällige Auswahl × Ziel × Ablauf × Aufwärmen × Intensität, Deutsch und Englisch), 0 Fehler, Dauer 5–163 Min (Median 32).

**Messrundgang auf 7 Größen** (360 × 640 bis 1440 × 900, dunkel):

| Ansicht | Seitenlänge vorher → nachher (Mittel, Bildschirmhöhen) |
|---|---|
| Plan (Studio), Kapitel „Woche“ | 3,3 → **2,2** |
| Übungen (Studio) | 4,7 → **2,3** |
| Heute (Büro) | 2,1 → 2,1 (aufgeräumt, nicht kürzer) |
| Übungen, Fortschritt, Profil, Planen (Büro) | unverändert |

- **Bedienelemente unter 44 px:** 18 % → **17 %**; unter 24 px: 1 % → **0 %**.
- **Kontrast-Fundstellen** (Schätzung aus Bildpunkten): 6,2 % → **5,5 %**.
- **Player ohne Scrollen** auf allen 7 Größen: weiterhin 0 Fälle.

## 4. Grenzen

- **Zurück-Taste:** geprüft im simulierten Android-Browser (Touch, echte Schließen-Anfragen des Browsers). Ein Test auf einem echten Android-Gerät – als installierte Web-App und im Firmen-Player – steht noch aus. Wo der Browser diese Technik nicht kennt (iPhone, ältere Browser), bleibt alles wie bisher; das iPhone hat ohnehin keine Zurück-Taste.
- **Eigenes Workout:** bewusst ohne Sperre – passt eine Übung nicht zu deinem Studio oder deinen Gesundheitsangaben, steht der Hinweis in der Liste (wie in der Büro-Bibliothek). Der Korb bleibt auf dem Gerät, bis du startest oder leerst.
- Gemessen im simulierten Browser mit Software-Grafik; die Kapitel merken sich die Wahl für die laufende Sitzung.

## 5. Vorschläge für die nächste Welle

1. **Gerätetest Android** (installierte Web-App und Firmen-Player) für die Zurück-Taste.
2. **Studio „Training“** (2,2 Bildschirmhöhen): Spiele & Challenges und Favoriten als Karten wie unter „Heute“.
3. **Planen (Büro)** (2,1): Kapitel Woche · Tag · Outlook.
4. **Kapitel per Wischgeste** wechseln (Touch), mit Nachziehen der Leiste.
5. **Eigenes Workout:** Reihenfolge per Ziehen wie im Büro-Baukasten, Supersatz-Paare frei wählen.

Unverändert offen: Fotos für 187 Übungen (Bildgenerator oder eigene Bilder in OneDrive) und echte KI-Antworten (braucht Ihr Ja und eine Verbindung).
