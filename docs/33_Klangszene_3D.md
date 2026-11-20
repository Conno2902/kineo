> **Abgelöst am 20.11.2026 durch die Klangwelt v5 (docs/34_Klangwelt_v5.md).** Die hier beschriebenen Dateien wurden entfernt.

# Klangszene 3D – Bewertung durch das Expertengremium und Umsetzung (18.11.2026)

Auftrag: Die Geräusche im Begrüßungsbildschirm klingen „wie klirrendes Geschirr“. Der Ansatz soll grundlegend neu
werden: eine akustisch sehr realistische, passende Szenerie, am besten in 3D bzw. Surround.

## Gremium
| Rolle | Blickwinkel |
|---|---|
| Raumakustiker | Nachhallzeiten, Materialien, Pegel realer Räume (NC-Kurven) |
| Sounddesigner / Field Recordist | Was macht eine Atmo „echt“? Was verrät Synthese? |
| Spatial-Audio-Ingenieur | HRTF/binaural, Entfernung, Richtung, Bewegung |
| Psychoakustiker | Warum das Ohr „Geschirr“ hört; Maskierung, Schärfe, Tonhaltigkeit |
| Web-Audio-Entwickler | Umsetzung im Browser (Web Audio API), Schleifen, Laden |
| Mobile & Performance | CPU, Datenmenge, iOS/Android-Besonderheiten |
| UX & Barrierefreiheit | Lautstärke, Abschaltbarkeit, Lautsprecher vs. Kopfhörer |
| Recht & Lizenzen | Herkunft jedes Klangs, Weitergabe in einer verteilten App |

## Runde 1 – Befund (warum v1–v3 unecht klangen)
1. **Harte Gegenstände per Resonanz-Synthese** (Tastatur, Maus, Tasse/Löffel, Hantelkopf, Gewichtsblock): schmale,
   hohe Teiltöne mit langem Ausklang. Genau dieses Muster ordnet das Ohr Porzellan/Metall zu – daher „Geschirr“.
   Solche Klänge lassen sich synthetisch praktisch nicht glaubwürdig machen.
2. **Rauschflächen zu hell:** Lüftung/Raum hatten pro Oktave fast gleich viel Energie bis 8 kHz → Zischen statt Raum.
   Echte Büros liegen bei NC 30–35: von 125 Hz bis 1 kHz fällt der Pegel um rund 15 dB.
3. **Alles in einer Stereodatei, ein Raum für alles:** keine echte Richtung, keine Entfernung, keine Bewegung;
   Ereignisse wiederholten sich in derselben Schleife.

## Runde 2 – Optionen
| Option | Bewertung |
|---|---|
| A · Echte Feldaufnahmen (CC0) | Goldstandard für Realismus. In dieser Arbeitsumgebung nicht ladbar (kein Internetzugang, Audiodateien aus OneDrive nicht lesbar). → **Austauschpfad vorbereitet** (unten). |
| B · Physikalische Modelle + 3D-Klang-Engine | Umgesetzt. Nur Quellen, die sich physikalisch sauber modellieren lassen; Raum und Richtung live. |
| C · KI-generierte Klänge | Hier nicht verfügbar; Lizenzlage für Weitergabe unklar. |
| Surround (5.1/7.1) | Browser geben räumliche Quellen nur in Stereo aus. Binaural (HRTF) erzeugt mit jedem Kopfhörer echtes 3D – auch hinten und oben. Daher binaural statt Mehrkanal. |

## Runde 3 – Entscheidungen und Umsetzung
**Grundsatz:** Kein Klang mit hohen Teiltönen, die länger als 25 ms nachklingen (automatische Prüfung `qa_ring`).
Keine Tastatur, keine Tasse, kein Metall, keine Musik.

### Quellen (tools/sound/scene3d.py, lizenzfrei selbst erzeugt, trocken und mono)
| Raum | Quelle | Modell |
|---|---|---|
| Büro | Lüftung | Strömungsrauschen mit NC-30-Spektrum, langsame Turbulenz |
| Büro | Straße hinter dem gekippten Fenster | 70 ferne + 5 nahe Vorbeifahrten: Reifen-/Fahrbahngeräusch, Zündimpulse durch Auspuffresonanzen, Doppler über Laufzeit, Bodenreflexion (wandernder Kammfilter), Luftdämpfung nach ISO 9613-1, Straßenschlucht-Hall, Dämmung des Kippfensters; dazu Blätter im Wind |
| Büro | Stimmen hinter der Tür | Quelle-Filter-Sprachmodell: Stimmlippen-Harmonische × Formanten, Satzmelodie (Deklination, Akzente, Frage/Aussage), Silbenrhythmus, Konsonanten; Flurhall; durch die Tür gedämpft |
| Büro | Schritte im Flur, Tür | Kontaktkraft × Bodenantwort (Ferse/Ballen, Leder/Sneaker, Parkett); Türblatt-Moden, Luftstoß |
| Studio | Hallenlüftung | NC-40-Spektrum, mehr Tiefe |
| Studio | Laufband | Fußaufsatz → Deck-Resonanz auf Elastomerlagern, Sohlen-Klatsch, Abdruck, Bandreibung (kein Motor-Pfeifton) |
| Studio | Luft-Rudergerät | Schwungrad-Physik dω/dt = (M(t) − c·ω²)/I; Strömungsrauschen mit Pegel ~ ω^2,5 und Klangfarbe ~ ω, Sitzrollen, weicher Anschlag |
| Studio | Hantelscheiben, Kettlebell, Kurzhanteln | Gummi auf Gummiboden: zweiteiliger Kraftverlauf (kurzer Klatsch + lange Masse), gedämpfte Scheibenmoden, Nachpraller |
| Wechsel | Bürostuhl rollt heran / Kettlebell abgesetzt | wie oben, nah |

### 3D-Engine (src/lib/soundscape.ts)
- Jede Quelle steht an einem festen Ort in Metern (Fenster links, Tür hinten rechts, Lüftung oben; Laufband hinten
  links, Rudergerät rechts) und wird live per **HRTF** räumlich gemacht. Breite Quellen (Lüftung, Fenster) = zwei
  unkorrelierte Punkte.
- **Raum live:** berechnete Stereo-Impulsantwort mit frequenzabhängiger Nachhallzeit und frühen Reflexionen –
  Büro 0,55/0,45/0,40/0,30 s, Studio 1,5/1,15/0,95/0,55 s (125/500/2000/8000 Hz).
- **Ereignisse** (Autos, Schritte, Tür, Scheiben) zufällig in Zeit, Ort, Pegel und Tonhöhe – nie zweimal gleich.
- **Begrüßung:** Büro links, Studio rechts, leise. Beim Darüberfahren legt sich der Raum rund um den Kopf, der andere
  rückt nach hinten weg (0,9 s). Auf dem Handy dreht Neigen den Kopf leicht mit.
- **Einstellung „Raumklang“:** 3D (Kopfhörer) oder Stereo (Lautsprecher). Hauptschalter, Lautstärke und das Absenken
  während Ansagen gelten weiter.
- **Pegel** mit `tools/sound/preview3d.py --calib` abgestimmt: Büro ≈ −27 LUFS, Studio ≈ −26 LUFS, Begrüßung ≈ −33 LUFS
  (Lautstärke „Mittel“).

### Qualitätsprüfungen
- Oktavbandbilanz je Spur gegen NC-Kurven (Lüftung) und typische Spektren (Verkehr, Sprache, Aufpralle).
- Klirr-/Tonhaltigkeitsprüfung `qa_ring` für alle Ereignisse; Schleifennähte nach AAC-Kodierung geprüft.
- Vorschau als Kopfhörer-Datei (Kugelkopf-Modell) zum Anhören ohne App.

### Grenzen (ehrlich)
- Synthese erreicht nicht die Echtheit einer guten Feldaufnahme. Am heikelsten sind die Stimmen; sie liegen deshalb
  leise und gedämpft hinter der Tür.
- Datenmenge: 1,7 MB, nur geladen, wenn Klänge an sind.

## Austauschpfad Originalaufnahmen (empfohlen als nächster Schritt)
Die Engine nimmt echte Aufnahmen 1:1 an (gleiche Dateinamen, mono; Pegel per Kalibrierung). Geprüfte Kandidaten
(Rechercheteam, 18.11.2026):

| Zweck | Aufnahme | Lizenz | Quelle |
|---|---|---|---|
| Straße durchs Fenster | Paris Apartment. Closed Window / Open Window (Joseph Sardin) | CC0, ohne Login | bigsoundbank.com (s0080, s0081) |
| Büro-Raumton mit Verkehr | room tone office overlooking street (kyles, 405052) | CC0 | freesound.org |
| Büro-Lüftung | Room Tone Office Industrial Ambience 01 (mzui, 203297) | CC0 | freesound.org |
| Büro-Atmo | Office ambience.wav (Chelly01, 541117) | CC0 | freesound.org |
| Schritte Parkett | Footsteps, Shoe on Parquet (Joseph Sardin, s0376) | CC0, ohne Login | bigsoundbank.com |
| Bürostuhl | Rolling Office Chair (SduggySounds, 725717) | CC0 | freesound.org |
| Gym-Geräte | Gym 2.mp3 (Ciuas, 400625) | CC0 | freesound.org |
| Büro binaural | Ambience recording – Office (KUG Graz, phaidra o:104730) | Public Domain Mark | phaidra.kug.ac.at |

Lücken: Luft-Rudergerät und Gewichte auf Gummiboden ohne geprüfte CC0-Aufnahme → bleiben modelliert.
Vorgehen: Dateien als **ZIP** in OneDrive unter Apps/Kineo/Klang ablegen (einzelne Audiodateien kann der Assistent
nicht lesen), dann „Originalaufnahmen einbauen“ beauftragen.
