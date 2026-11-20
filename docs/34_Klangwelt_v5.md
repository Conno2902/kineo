# Klangwelt v5 – „Musik statt Kulisse“ (20.11.2026)

Ersetzt die Klangszene 3D (docs/33) im Begrüßungsbildschirm und beim Wechsel Büro ↔ Studio.

## 1. Befund des Gremiums

| Runde | Ansatz | Rückmeldung |
|---|---|---|
| v3 (18.11.) | nachgebaute Raumklänge als Schleifen | „unecht, nicht authentisch“ |
| v3b | Tastatur, Tasse, Metall | „klirrendes Geschirr“ |
| v4 (18.11.) | 3D-Szene aus modellierten Geräuschen (Lüftung, Straße, Laufband …) | „nur ein Rauschen“ |

**Ursache:** Raumatmosphäre besteht physikalisch fast nur aus breitbandigem Rauschen. Sie wirkt erst durch die
Mikrodetails echter Aufnahmen echt. Nachgebaut, leise und über Handy- oder Laptop-Lautsprecher bleibt nur Rauschen.
Kurze, helle Einzelgeräusche kippen in Richtung „Geschirr“. Echte Aufnahmen gibt es in dieser Umgebung nicht
(kein Netzzugang).

**Branchenpraxis:** Fitness- und Achtsamkeits-Apps begrüßen nicht mit Raumgeräusch, sondern mit einem Klangmotiv oder
kurzer Musik. Diese ist bewusst gestaltet, tonal und auch über kleine Lautsprecher klar.

## 2. Entscheidung

Statt einen Ort nachzubauen, erzählt Kineo die beiden Bereiche mit **Musik**. Gewählt wurden drei Instrumente, die
sich physikalisch exakt beschreiben lassen: Ihr Klang *ist* eine Summe gedämpfter Eigenschwingungen (Modalsynthese).
Nachgebaut klingen sie deshalb echt.

| Ebene | Instrument | Platz im Raum | Rolle |
|---|---|---|---|
| Mitte | Handpan (D-Dur-pentatonisch, D3–D5) | vorn | Kineo-Motiv A–D–E, Melodie |
| Büro | Kalimba (A4–D6) | links | hell, luftig, Nachschläge |
| Studio | große Rahmentrommel („dum“/„tek“) | rechts | ruhiger Herzschlag; beim Zeigen aufs Studio verdoppelt sich der Puls |

Der Ablauf:
- **Auftakt:** Grundton und Motiv; danach melden sich links die Kalimba und rechts die Trommel.
- **Hauptteil:** 11 Takte bei 88 Schlägen pro Minute in der Akkordfolge D – Hm – A(sus) – D(add9). Die Melodie entsteht jedes Mal neu aus den Akkordtönen, mit leicht menschlichem Timing.
- **Ende:** Nach rund 33 Sekunden folgt ein Ausklang, danach ist Ruhe. Es gibt keine Endlosschleife.
- **Zeigen auf einen Bereich:** Sein Instrument rückt nach vorn und wird lauter, der andere Bereich tritt nach hinten zurück. Das Muster wechselt ab dem nächsten Takt (Büro ruhiger und höher, Studio treibender).
- **Wahl:** Noch geplante Noten fallen weg, und der Schluss des Bereichs erklingt (Büro: aufsteigend hell; Studio: Herzschlag mit tiefem Grundton). Dieselben Schlüsse erklingen beim Bereichswechsel in der App, etwas leiser.
- **Stil „Kurz“:** nur Motiv und Schluss.
- **Raumklang:** „3D“ nutzt HRTF für Kopfhörer, „Stereo“ ein klassisches Panorama.

## 3. Umsetzung

- `tools/sound/klangwelt.py` erzeugt 18 Einzelklänge und eine Raum-Impulsantwort mit zusammen etwa 500 KB. Die alte Szene war etwa 1,6 MB groß.
  - **Handpan:** Teiltöne f, 2f und 3f, jeweils als Doppel-Mode (schwebt mit 0,2–0,7 Hz). Dazu Hohlraum-Resonanz bei 96 Hz, das Mitschwingen der Nachbartöne und ein weicher Fingeranschlag.
  - **Kalimba:** Zungen-Moden 1 · 2 · 6,27 f, ein minimaler Tonhöhenfall beim Anschlag und die Resonanzen des Holzkastens.
  - **Trommel:** Membran-Moden im Bessel-Verhältnis und ein Spannungs-Tonhöhenfall. Der Grundton liegt bei 84 Hz, die Moden reichen bis 300 Hz und tragen damit auch auf dem Handy.
- `src/lib/klangwelt-score.ts` ist die Partitur als reine Funktion. Browser, Tests und Hörprobe nutzen dieselben Noten.
- `src/lib/klangwelt.ts` ist die Wiedergabe:
  - Sie plant sample-genau mit 0,5 s Vorlauf.
  - Leise Anschläge klingen dunkler, jede Note ist um ±2,5 Cent verstimmt.
  - Es gibt einen gemeinsamen warmen Hall (RT etwa 1,4 s Mitte).
  - Wird die Seite unsichtbar, endet die Wiedergabe sanft.
- Pegel bei „Mittel“: etwa −22 LUFS. Die Handpan führt, die Kalimba liegt etwa 4 dB darunter, die Trommel etwa 6 dB.
  Gemessen über `bun qa/klangwelt-check.ts --dump /tmp/kw` und eine Offline-Mischung.
- Bisherige Einstellungen werden übernommen: „Atmosphäre“ wird zu „Musik“, „Motiv“ wird zu „Kurz“.
- Entfernt wurden `src/lib/soundscape.ts`, `src/assets/sound/scene/*`, `tools/sound/scene3d.py` und `preview3d.py`.

## 4. Prüfungen

- `bun qa/klangwelt-check.ts` prüft die Partitur in 300 Zufallsläufen × 11 Takten:
  - Takt, Dichte und Doppelanschläge;
  - Motiv, Länge und die Raumordnung.
- `bun qa/klangwelt-engine-check.ts` prüft die Wiedergabe mit einem nachgebildeten AudioContext:
  - Start, Zeigen, Wahl und Abbruch geplanter Noten;
  - natürliches Ende, Stil „Kurz“, Wechsel-Schluss und Stopp.
- Spektren aller Einzelklänge: rein tonal, spektrale Flachheit ≈ 0, also kein Rauschteppich.
- Hörprobe: Für die Freigabe gibt es eine Offline-Mischung in Stereo mit einfacher Laufzeit-Ortung. Darin sind 26 s mit Zeigen auf Büro, dann Studio und Wahl Studio, danach 38 s Begrüßung ohne Eingriff.

## 5. Grenzen und Ausbau

- Die Klänge sind nicht am echten Gerät gehört; das steht vor dem Veröffentlichen noch aus.
- Echte Aufnahmen lassen sich jederzeit einsetzen: gleiche Dateinamen in `src/assets/sound/kw/` ersetzen, also eine Note je Datei, trocken, mono, 48 kHz. Die Partitur bleibt unverändert.
- Pausen-Hinweis und Timer-Signale nutzen weiterhin die kurzen Filzklavier- und Holztöne in `splash-sound.ts`.
