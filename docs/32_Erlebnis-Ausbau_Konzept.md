# Kineo – Erlebnis-Ausbau: 3D, Animation, Musik, Klang, Sprache, Assistent

Expertengremium · Stand 18.11.2026 · Grundlage: Code-Stand c356281 (Klangwelt v3), live f8185e2

## 0. Kurzfassung

Kineo hat schon mehr „Erlebnis“-Technik als die meisten Fitness-Web-Apps: 3D-Figur (three.js, eigene Rig- und Clip-Bibliothek),
Animationsbibliothek (motion), zentrale Klangwelt (WebAudio), Sprachansagen mit Stimmenwahl, einfache Sprachbefehle im Studio,
Pausen-Begleiter im Bild-im-Bild. **Was fehlt, sind nicht noch mehr Effekte. Es fehlt ein durchgängiges Erlebnis in drei Momenten:**
1. **Ankommen** (Begrüßung, Start einer Pause oder eines Workouts),
2. **Machen** (während der Übung: Hände frei, Augen frei, Rhythmus),
3. **Abschließen** (Belohnung, Fortschritt sichtbar, Lust aufs nächste Mal).

Empfehlung des Gremiums, in dieser Reihenfolge:
| Paket | Inhalt | Wirkung | Aufwand | Empfehlung |
|---|---|---|---|---|
| **P1 Bewegung & Belohnung** | Übergänge zwischen Ansichten, Abschluss-Feier in 3D, Fortschrittsringe, Haptik, „Ruhe-Modus“ | hoch | M | **sofort** |
| **P2 Hände-frei-Modus** | Sprachsteuerung mit Wortschatz pro Lage, sprechender Coach mit Rhythmus, Zählen, Ruhe-Erkennung | sehr hoch (Studio) | M | **sofort** |
| **P3 3D, das erklärt** | Muskelkarte am 3D-Körper, Übung im 3D drehen, Tiefen-Begrüßung | mittel–hoch | M–L | danach |
| **P4 Assistent „Frag Kineo“** | Firmen-Ausgabe: Copilot-Anbindung; Web-Ausgabe: lokaler Planungs-Assistent | hoch | L | nach Entscheidung |
| **P5 Musik** | Nur mit lizenzierten echten Aufnahmen oder als Takt für eigene Musik | mittel | S–M | nur mit Quelle |
| **P6 Echte Aufnahmen** | Raumklänge und Signale aus echten, freien Aufnahmen statt Synthese | hoch für Echtheit | S (wenn Material da) | sobald Material da |

**Nicht empfohlen:** selbst erzeugte Hintergrundmusik (klingt, wie die Raumklänge v2, schnell künstlich), AR-Ansicht,
Wiederholungen per Kamera zählen (braucht ein Bildmodell aus dem Netz – in der Managed App nicht ladbar),
dauerhafte Effekte im Hintergrund (Akku, Ablenkung, Tablet-Flimmern wie am 16.11.).

## 1. Das Gremium

| Rolle | Blickwinkel |
|---|---|
| Produkt & Nutzerführung | Welche Momente zählen, was bringt Nutzen statt Show? |
| Motion Design | Bewegung mit Bedeutung: Orientierung, Rückmeldung, Belohnung |
| 3D / Technical Art | three.js, Figur, Licht, Leistung auf Handy und Tablet |
| Sound Design | Klangwelt, Echtheit, Lautheit, Ermüdung |
| Musik & Lizenzen | Hintergrundmusik, Rechte, Weitergabe an Externe |
| Sprach-Interaktion | Sprachsteuerung, Sprachausgabe, Fehlertoleranz, Lärm im Studio |
| KI-Assistent | Was ein Assistent kann, Grenzen, Sicherheit |
| Sportwissenschaft & Physio | Fachlich richtige Hinweise, keine Fehlanreize |
| Barrierefreiheit | Bewegung reduzieren, Untertitel, Tastatur, Kontraste |
| Technik & Plattform | Managed App: keine neuen Bibliotheken (package.json geschützt), kein eigener Server, Iframe-Rechte |
| Datenschutz | Mikrofon, Sprachdienste, Körperdaten, Weitergabe an Externe |

## 2. Rahmenbedingungen (bindend für alle Vorschläge)

- **Keine neuen Pakete:** package.json und Build-Dateien sind geschützt. Verfügbar sind three.js, motion, WebAudio,
  Web Speech, CSS (View Transitions), Canvas. Lottie, Rive, Tone.js, MediaPipe & Co. scheiden aus.
- **Kein Nachladen aus dem Netz** in der Firmen-Ausgabe: Modelle, Musik und Klänge müssen im App-Paket liegen
  (Größe beachten: heute ca. 15 MB, Ziel < 25 MB).
- **Zwei Ausgaben, ein Code:** Alles muss in der Firmen-Ausgabe (Microsoft-Player) und der Web-Ausgabe laufen
  oder sich sauber abschalten (Muster wie lib/platform.ts).
- **Ruhe ist ein Merkmal:** Kineo läuft im Büro. Ton ist standardmäßig leise; alles respektiert den Hauptschalter
  „Klänge aus“ und „Bewegung reduzieren“.
- **Geräte:** Handy im Studio (Hände voll, laute Umgebung), Laptop im Büro (Kollegen daneben), Tablet (Leistung begrenzt).

## 3. Bestandsaufnahme

| Bereich | Vorhanden | Bewertung |
|---|---|---|
| 3D | Figur mit Rig, Posen und Bewegungs-Clips (Boden/Stand), 3D-Standbilder als Foto-Ersatz, 3D-Logo in der Begrüßung | technisch stark, wird aber kaum **erzählend** genutzt |
| Animation | motion, CountUp, Tages-Ringe, Wochen-Story, Spotlight-Tour | gute Einzelteile, **keine durchgängige Bewegungssprache** (Übergänge, Abschluss) |
| Klang | Klangwelt mit Motiv, Signale, Karten, Raumklänge **v3 (heute neu)** | Motiv und Signale gut; Raumklänge v3 deutlich ruhiger und echter, Grenze bleibt die Synthese |
| Musik | keine | bewusst; Lizenzfrage offen |
| Sprache aus | Web Speech mit Bestenauswahl, Tempo, Intensität | gut; Inhalte eher Ansage als Coaching |
| Sprache ein | 6 Befehle im Studio (fertig, weiter, zurück, Pause, Start, überspringen) | Grundlage da; kein Kontext, keine Rückmeldung, nicht im Büro |
| Assistent | keiner | größte Lücke für „wow“ – aber auch größter Aufwand |

## 4. Bewertung in drei Runden

### Runde 1 – Ideensammlung (alle Gremiumsmitglieder, 34 Ideen, zusammengefasst)
3D-Muskelkarte · Übung im 3D drehen · 3D-Abschlussfeier · Tiefe/Parallaxe in der Begrüßung · Avatar, der mitmacht ·
AR im Raum · Ansichts-Übergänge · Konfetti · Fortschrittsringe, die sich füllen · Haptik · animierte Zahlen ·
Hintergrundmusik generiert · Musik nach Takt (BPM) · Spotify/Apple-Music-Steuerung · echte Raumaufnahmen ·
Klang je Ergebnis (Rekord) · Sprachsteuerung mit Weckwort · sprechender Coach mit Technik-Tipps · Zählen per Stimme ·
Wiederholungen per Kamera zählen · Atemführung mit Klang · Assistent „Plane mir …“ · Assistent erklärt Übung ·
Assistent bei Schmerzen · Tages-Briefing per Stimme · Wochenrückblick als Film · Abzeichen in 3D · Duelle mit Kollegen ·
dynamisches Licht nach Tageszeit · Wetter-Stimmung · Herzfrequenz per Kamera · Smartwatch · Mitmach-Video · Untertitel.

### Runde 2 – Kritik und Filter
Jede Idee wurde nach **Nutzen im Moment**, **Wow**, **Machbarkeit (Plattform)**, **Risiko** und **Aufwand** bewertet.

| Idee | Ergebnis | Begründung |
|---|---|---|
| Generierte Hintergrundmusik | **verworfen** | gleiche Echtheits-Grenze wie Raumklänge v2; Büro-Tauglichkeit gering |
| AR im Raum | verworfen | WebXR im Iframe/auf iPhone nicht verfügbar |
| Kamera-Wiederholungszähler, Herzfrequenz per Kamera | verworfen (jetzt) | Bildmodell aus dem Netz nötig; Datenschutz Kamera |
| Smartwatch | verworfen | Web-Bluetooth nicht auf iPhone, nicht im Iframe |
| Duelle mit Kollegen | vertagt | braucht gemeinsame Daten; widerspricht „Daten bleiben bei dir“ |
| Spotify/Apple-Music-Steuerung | vertagt | eigene Entwicklerkonten, OAuth, Firmen-Richtlinien |
| Konfetti 2D | ersetzt | durch 3D-Abschlussfeier mit der vorhandenen Figur (eigener Stil statt Standard) |
| Alles andere | weiter in Runde 3 | |

### Runde 3 – Zuschnitt in Pakete
Das Gremium hat die übrigen Ideen den drei Momenten zugeordnet und je Moment das wirksamste Bündel gebildet (Pakete P1–P6).
Leitfrage: *„Würde ein Nutzer es vermissen, wenn es fehlt?“* – nur was mit Ja beantwortet wurde, kam rein.

## 5. Die Pakete im Detail

### P1 Bewegung & Belohnung (Motion-System) – Aufwand M
- **Bewegungssprache festlegen** (lib/motion-tokens.ts): 3 Dauern (120/220/420 ms), 2 Kurven (Federn für Objekte,
  Ease-out für Flächen), Regel „Bewegung erklärt, woher etwas kommt und wohin es geht“.
- **Ansichts-Übergänge:** View Transitions API (Chrome/Edge/Safari 18) für Büro ↔ Studio, Übung → Player;
  die Übungskarte „wächst“ in den Player (gemeinsames Element). Fallback: Überblendung.
- **Player-Takt:** Restzeit-Ring atmet im Rhythmus der Übung; die letzten 3 Sekunden zählen groß herunter (mit Signal „tick“).
- **Abschluss-Feier in 3D:** Die vorhandene Figur macht eine kurze Jubel-Pose (neuer Clip in mannequin/clips.ts),
  Lichtkegel, Partikel aus der Markenfarbe (three.js Points), dazu das Motiv „done“. 2,5 s, überspringbar.
- **Fortschritt sichtbar:** Tages-Ringe schließen sich mit Feder und kurzem Glanz; Wochenrekord mit eigenem Klang.
- **Haptik:** kurze Vibration bei Satz-Ende/Übungswechsel (Android; iPhone ignoriert still).
- **Ruhe-Modus:** „Bewegung reduzieren“ (System + Schalter) ersetzt alles durch Überblendungen; auf Tablets gedrosselt.
- **Messbar:** keine Ansicht > 16 ms pro Bild auf Mittelklasse-Handy; Bundle +< 30 KB.

### P2 Hände-frei-Modus (native Sprachsteuerung) – Aufwand M
- **Wortschatz nach Lage** statt fester Liste: Im Player „weiter, zurück, Pause, noch 30 Sekunden, leichter, schwerer,
  erklär die Übung, wie viele noch“; im Studio zusätzlich „Gewicht 40“, „Satz fertig, 10 Wiederholungen“;
  auf der Startseite „Starte eine Pause“, „Starte mein Workout“.
- **Robust im Studio:** mehrere Erkennungs-Varianten auswerten (alternatives), Zahlwörter verstehen („vierzig“),
  Bestätigung per Ton + kurzer Anzeige („Verstanden: 40 kg“), Rückgängig per „nein“.
- **Weckwort optional** („Kineo …“), damit Gespräche im Studio nichts auslösen; im Büro standardmäßig aus.
- **Sprechender Coach:** Ansagen mit Technik-Hinweis zur Halbzeit („Rücken lang, Knie über den Füßen“), Atem-Takt
  bei Mobility, Motivation sparsam (höchstens 1 Satz pro Minute). Texte aus den vorhandenen Übungsdaten.
- **Ehrlich zum Datenschutz:** Die Spracherkennung des Browsers schickt Audio an den Dienst des Browser-Herstellers
  (Chrome: Google, Edge: Microsoft, Safari: Apple). Hinweis beim ersten Einschalten; Mikrofon nur aktiv,
  solange der Player läuft; sichtbares Mikrofon-Symbol.
- **Grenzen:** Im Microsoft-Player kann der Iframe das Mikrofon verweigern → Knopf bleibt, Hinweis „im Browser öffnen“.

### P3 3D, das erklärt – Aufwand M–L
- **Muskelkarte am 3D-Körper:** Die Figur zeigt beteiligte Muskeln farbig (Haupt-/Hilfsmuskeln), drehbar per Finger;
  Wochenansicht „Was habe ich trainiert?“ als Wärmebild am Körper. Daten: vorhandene Übungs-Zielmuskeln.
- **Übung im 3D drehen:** Im Übungsblatt Start/Endpose als 3D-Szene mit Kamerafahrt (seitlich → frontal),
  ideal für die 187 Übungen ohne Foto – und ein echter Mehrwert auch neben Fotos.
- **Tiefen-Begrüßung:** Begrüßungsbilder mit leichter Parallaxe (Maus/Neigung des Handys; iPhone fragt einmal),
  Licht folgt dem Zeiger. Auf Tablets statisch.
- **3D-Abzeichen** für Meilensteine (aus Figur-Material, keine neuen Modelle).
- **Leistung:** eine gemeinsame WebGL-Bühne, Pixelverhältnis begrenzt, Rendern nur wenn sichtbar.

### P4 Assistent „Frag Kineo“ – Aufwand L, Entscheidung nötig
- **Was er kann:** „Plane mir 20 Minuten ohne Geräte, Rücken schonen“ → fertiges Workout im Builder;
  „Warum diese Übung?“, „Was statt Burpees?“, „Wie war meine Woche?“ (aus lokalen Daten).
- **Firmen-Ausgabe:** Anbindung des Microsoft-365-Copilot-Connectors als Datenquelle (wie bei Deck Studio/Objektiv;
  Verbindung vorhanden). Kineo schickt nur die Frage und eine knappe Übungsliste, keine Körperdaten ohne Zustimmung.
  Setzt eine Copilot-Lizenz der Nutzer voraus.
- **Web-Ausgabe:** kein Server → **lokaler Assistent** mit festen Absichten (Planen, Ersetzen, Erklären, Rückblick)
  auf Basis der vorhandenen Regeln des Builders; per Text und Stimme. Kein Sprachmodell, dafür sofort und privat.
- **Sicherheit:** bei Schmerz/Krankheit nur allgemeine Hinweise und „ärztlich abklären“; nie Diagnosen;
  Antworten mit Quelle „aus deinen Daten“/„allgemeine Empfehlung“.

### P5 Musik – Aufwand S–M, nur mit Quelle
- Generierte Musik: **nein** (Echtheit, Büro).
- Option A: **Takt für die eigene Musik** – Kineo gibt ein leises Metronom/BPM-Signal für Intervalle; Nutzer hört
  eigene Playlist (läuft parallel, Kineo dämpft nur eigene Klänge).
- Option B: **2–4 lizenzfreie Studio-Loops** (z. B. Pixabay-Lizenz oder gekauft), nur im Studio, standardmäßig aus,
  Lautstärke getrennt. Rechte müssen auch für die Weitergabe an Externe gelten. Paketgröße ca. +2 MB.

### P6 Echte Aufnahmen statt Synthese – Aufwand S, sobald Material da ist
- Raumklänge v3 (heute) holen das Maximum aus der Synthese heraus. **Wirklich echt** klingen nur Aufnahmen.
- Weg: Sie legen freie Aufnahmen (CC0, z. B. freesound.org mit Filter „Creative Commons 0“, oder eigene Handy-Aufnahmen
  aus Büro und Studio, je 1–2 Minuten) in OneDrive unter Apps/Kineo/Klang ab. Ich schneide nahtlose Schleifen,
  gleiche Lautheit an (−26 LUFS), entferne Stimmen/Erkennbares und baue sie ein.

## 6. Reihenfolge und Umsetzung hier

| Schritt | Inhalt | Umsetzbar in dieser Umgebung |
|---|---|---|
| 1 | P1 Motion-System + 3D-Abschlussfeier | ja, vollständig |
| 2 | P2 Hände-frei-Modus | ja; Mikrofon im Microsoft-Player vorher kurz testen |
| 3 | P3 Muskelkarte + 3D-Übungsansicht | ja |
| 4 | P4 Assistent | Web: ja (lokal); Firma: ja, nach Ihrer Freigabe für den Copilot-Connector |
| 5 | P5/P6 | sobald Musik-/Aufnahme-Quelle geklärt |

Jeder Schritt: Typprüfung, Lint, Prüfskripte, Vorschau zur Abnahme, Veröffentlichung nur nach Ihrem Ja.

## 7. Entscheidungen

- **E1** Welche Pakete in welcher Reihenfolge? (Empfehlung: P1 → P2 → P3)
- **E2** Assistent: Firmen-Ausgabe über Microsoft-365-Copilot anbinden? Web-Ausgabe lokal?
- **E3** Musik: Option A (Takt, keine Musik), Option B (lizenzierte Loops – Quelle?) oder keine?
- **E4** Echte Aufnahmen: stellen Sie Material bereit (Apps/Kineo/Klang)?
