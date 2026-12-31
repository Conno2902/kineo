# Video für die Übungen – Konzept, Grenzen, Entscheidung

Stand: 10.12.2026, Bildstand nachgetragen 25.12.2026. Diese Datei beantwortet zwei Fragen: Wie
könnte ein fotorealistisches Übungsvideo aussehen, und was ist auf dieser Maschine tatsächlich
herstellbar.

## Kurzfassung

Ein fotorealistisches Video je Übung ist **wünschenswert, aber auf dieser Maschine nicht
herstellbar**. Stattdessen: Fotos im bestehenden Design für alle verbleibenden Übungen,
Bewegung sichtbar über Start-/Endbild mit Richtungsblende (kostet 0 Byte). Das Video-Konzept
steht unten als Bestellvorlage, falls später Budget oder Cloud-Freigabe kommt.

## Was gemessen wurde

| Verfahren | Ergebnis | Bewertung |
|---|---|---|
| Generative Videomodelle lokal (LTX-2.5 u. a.) | brauchen ≥ 32 GB VRAM | iGPU hat 2 GB → nicht möglich |
| Generative Videomodelle in der Cloud | technisch möglich | Daten verlassen den Rechner → widerspricht der Grundentscheidung dieser App |
| Video aus zwei Fotos (ffmpeg `xfade`, 2 s) | 135 kB, aber **keine echte Bewegung** | 448 Übungen ≈ 60 MB toter Ballast |
| Foto-Paar mit Richtungsblende | 0 Byte zusätzlich | zeigt Anfang und Ende der Bewegung, im Player bereits vorhanden |

Ein aus zwei Standbildern geblendetes Video sieht aus wie ein Überblenddia. Es zeigt keine
Zwischenposition, keine Gewichtsverlagerung, keine Bewegung der Gliedmaßen. Der Nutzen ist
null und die Dateigröße real.

## Konzept: so müsste ein fotorealistisches Video aussehen

Falls die Produktion später möglich wird, ist das die Spezifikation, die zur bestehenden
Bildsprache passt.

**Bild**
- 4:3, 800 × 600 als Ziel (identisch zum Fotoformat), alternativ 960 × 720 für mehr Reserve
- dieselbe Szene wie die Fotos: helles Büro, weiße Wand, Fenster links, Schreibtisch,
  Eichen-Sideboard, Grünpflanze; gleiche Garderobe (graues Crew-Neck-Shirt, dunkelblaue
  Hose, weiße Sneaker), gleiche Person über alle Clips
- statische Kamera auf Stativ, kein Zoom, kein Schnitt, keine Kamerafahrt
- Licht: weiches Tageslicht von links, kein Kunstlicht, kein Farbstich

**Zeit**
- 4–6 s je Clip, `loop`-fähig: Endbild = Startbild, damit der Player ohne Sprung wiederholt
- zwei Wiederholungen der Bewegung je Clip (bei 4 s) oder eine langsame (bei 6 s)
- Tempo an die Übung angepasst: Kraftübungen 3 s ab / 3 s auf, Mobilisation 4 s je Richtung

**Technik**
- H.264 High, `yuv420p`, CRF 24–26 bei 24 fps → 4 s ≈ 350–600 kB
- zusätzlich WebM/VP9 als Fallback ≈ 20 % kleiner
- Poster-Frame als WebP aus dem Clip, damit vor dem Abspielen kein weißes Feld steht
- `preload="none"`, Start erst bei Sichtbarkeit (IntersectionObserver), damit die Startseite
  nicht 448 Videos lädt
- Untertitel/Text nicht einbrennen; Hinweise bleiben HTML

**Aufwand und Datenmenge**
- 340 Übungen × 4 s ≈ 340 × 500 kB ≈ 170 MB im Web-Build; für alle 448 Übungen (138 Büro +
  310 Studio) wären es ≈ 224 MB
- Produktion: entweder 448 Einzel-Clips mit derselben Person und Kamera (Realdreh, ein Tag
  Studio + Postproduktion) oder ein Cloud-Videomodell mit Bild-zu-Video und festem Prompt
  (Kosten und Freigabe offen)

**Entscheidung**
Lokal nicht machbar, Cloud nicht freigegeben, Realdreh nicht im Rahmen dieser Runde.
Deshalb: Fotos für alle 448 Übungen (Büro 138, Studio 310), Bewegung über Start-/Endbild.
Das Video-Konzept bleibt als Bestellvorlage in dieser Datei stehen.

## Bildwelle: 39 fehlende Paare

Die 138 Büro-Übungen `EX-001`…`EX-138` brauchen je zwei Fotos (`ox-xxx.webp` +
`ox-xxx-b.webp`). Vorhanden waren 99 Paare (`ox-001`…`ox-099`). Es fehlten die Paare zu
`EX-100`…`EX-138` – also 39 Stück, 78 Einzelbilder.

Format verbindlich: **800 × 600 WebP**, Qualität so, dass ein Bild unter ~25 kB bleibt.
Erzeugt wird in 1536 × 1024, danach per Pillow auf 4:3 beschnitten und skaliert.

Stil, eingefroren aus der abgenommenen Probe (`tools/photos/style-v2-ox100-a.png`):
helles modernes Büro, weiße Wand mit weißer Sockelleiste, keine Bilder und kein Text an der
Wand, Fenster links mit Tageslicht und Topfpflanze, Schreibtisch links mit Laptop und weißer
Tasse, hohe Grünpflanze auf schwarzem Metallständer, Eichen-Sideboard rechts mit Pflanze im
weißen Topf, heller Laminatboden. Mann Anfang 30, kurze dunkle Locken, heller Bartschatten,
graues Crew-Neck-Shirt, dunkelblaue Hose, weiße Sneaker. Ganzkörper, frontal, weiches
Tageslicht. Stuhl immer **ohne Rollen**.

Je Übung zwei Bilder: Ausgangsposition und Endposition. Der Unterschied muss sichtbar sein
(Ziel: mittlere Pixeldifferenz ≥ 8, wie im Bestand).

### Abschluss der Bildwelle (Stand 24.12.2026)

Alle 138 Büro-Übungen haben ein vollständiges Paar (276 WebP, je ~25 kB). Nachkontrolle mit
`tools/photo-motion.py` (Zellraster, `CELL_VISIBLE = 14.0`) über alle 138 Paare: **136 bewegen
sich messbar**, ohne sichtbare Bewegung bleiben nur `EX-006` und `EX-081` – beide sind bewusst
mit `distinct: false` geführt, die Bühne zeigt dort ein ruhiges Bild.

Neun Paare wurden nach der Sichtprüfung neu erzeugt (falsche Szene oder falsche Bewegung):
`EX-007`, `EX-015`, `EX-026`, `EX-044`, `EX-057`, `EX-083`, `EX-086`, `EX-088`, `EX-090`.
`EX-083` (Handgelenkbeugen mit Kurzhantel) brauchte neun Fassungen – die ersten sieben bestanden
die Messung (34–46 mittlere Differenz), zeigten aber inhaltlich einen Bizepscurl oder hängende
Arme. Merksatz daraus: **Messwert ist notwendig, nicht ausreichend**; jedes Paar wird am
Kontaktbogen angesehen, zusätzlich im Zoom-Crop um das Gelenk.

Lehren für künftige Bilder:

- Pose zuerst an einem Frame festnageln und freigeben, erst dann den zweiten Frame erzeugen.
- Beide Frames aus derselben Kameraentfernung; ein anderer Bildausschnitt hebt die Pixeldifferenz,
  ohne dass sich ein Gelenk bewegt.
- Gelenkrichtung über die Objektorientierung beschreiben („die Enden der Hanteln zeigen zur
  Decke"), nicht über Anatomie.
- Körperteile einzeln benennen und den Ausschnitt festlegen („the whole man from head to shoes").

### Studio-Bildwelle: 2-Panel-Verfahren (Stand 25.12.2026)

Text-to-Image allein erreicht keinen identischen Raum zwischen zwei Frames – der
`generate_image`-Aufruf kennt nur Text, keine Bildreferenz. Vier Endframe-Fassungen zu
G-309 (Kniebeuge) lagen bei Kantenrand 30–34: jedes Mal ein anderes Zimmer, obwohl der Raumtext
von lang und randbezogen auf kurz und generisch umgestellt wurde. Zuschnitt- und
Farbabgleich-Rettung bringt nur 19,9 bzw. 18,4 und schneidet die Figur an.

Ausweg: **ein Bild mit zwei übereinander gestapelten 4:3-Panels** (1024 × 1536), oben
Ausgangsposition, unten Endposition. Der Raum ist damit per Konstruktion derselbe. Umsetzung:
`tools/photos/split-panel.py` sucht die Trennfuge über die stärkste Zeilendifferenz, sucht
dazu einen **adaptiven Fugenversatz** (`best_offset`, Spanne 12 → 40), schneidet beide Hälften
mittig auf 4:3 und skaliert auf 720 × 535; `tools/photos/import.py` baut das Paar ein.

**Abschluss (25.12.2026): alle 310 Studio-Übungen haben ein Fotopaar (Foto 310 · 3D 0).**
Kantenrand-Diff über alle 310 Paare (Streifen 60 px links/rechts, 50 px oben, 720 × 535):
median **2,72**, p90 **4,16**, max 12,71 (`g-152`, Altpaar aus der Einzelbild-Welle).
Mittlere Pixeldifferenz median 6,39. Alle Paare bestehen das Bewegungsgate
(`CELL_VISIBLE = 14.0`, `tools/photo-motion.py`) mit Zellmaximum ≥ 16,3 (min `g-105`).
Drei zuvor bewegungsschwache Paare wurden per 2-Panel neu gebaut: G-52 5,76 → 53,42,
G-95 11,69 → 46,83, G-44 19,4 → 60,42.
Mit dem adaptiven Fugenversatz wurden acht früh gesplittete Paare neu geschnitten
(G-132, G-135, G-136, G-138, G-179, G-183, G-185, G-189): Kantenrand z. B. G-138 5,67 → 3,40,
G-183 4,72 → 3,08, G-189 4,85 → 3,65, G-185 6,62 → 5,49.

Regeln, die sich über die 310 Paare bewährt haben:

- Prompt nennt Raum und Figur **einmal** (TOP PANEL), BOTTOM PANEL referenziert nur; je Panel
  „Position: … Look straight ahead."
- Raumtreue explizit benennen (Locked-off-/Pixel-Align-Satz) – ohne ihn EDGE 8,5–13,9.
- **Keine Spiegel-/Tauschbegriffe** („MIRRORED" dreht die Figur); Orientierung in beiden Panels
  identisch vorgeben, Unterschied als Silhouettenunterschied mit konkreten Höhenangaben.
- Körper-, Geräte- und Bodenkontakt mehrfach konkret nennen; „Both shoes fully inside the frame."
- Zu helle Panels per Brightness-Faktor abdunkeln (senkt Helligkeit **und** EDGE); zu dunkle sind
  nicht rettbar. Studio-Band: Median 37,2, p90 41,3, min 24,0, max 50,7.
- **Messwert ist notwendig, nicht ausreichend:** Kontaktbogen und Zoom-Crop ansehen, dazu der
  Orientierungscheck (`plain` ≪ `flipx`/`flipy`/`rot180`); zu kleine Bewegung (Zellmax < 14,0)
  heißt Prompt nachschärfen, nicht Bild retten.

## Offene Punkte

- `clientId` in `public/kineo-web.json` fehlt weiterhin (Entra-App-Registrierung).
- `home.tsx` (≈ 4150 Zeilen) ist noch nicht in Module geteilt.
- Studio: 310 von 310 Übungen mit Fotopaar (3D-Standbilder entfernt); Büro 138 Fotopaare. Die
  Verzeichnisse `src/assets/gym3d*` und `src/assets/office3d*` sind gelöscht – das Paket ist um
  3,9 MB leichter. Büro zeigt 11 Übungen weiter den live gerenderten 3D-Körper (kein Standbild).
- Vier Paare liegen über dem Kantenrand-Ziel 6,5: `g-152` (12,71), `g-50` (10,31), `g-178` (8,77),
  `g-154` (7,11). Für alle vier fehlt die Pilotquelle (Altpaare aus der Einzelbild-Welle), ein
  Nachsplitt bringt laut `tools/photos/resplit-scan.py` nichts – Neubau ginge nur über einen neuen
  2-Panel-Pilot je Übung.
- Lokale Auswertung, ICS-/Health-Import und Live-Demo sind konzipiert, aber nicht gebaut.
- Hauptchunk 2.024 kB (652 kB gzip): größter Posten ist `src/i18n/ui-en.ts` (287 kB Quelle,
  aggregiert 23 Teilwörterbücher). Verzögertes Laden scheitert derzeit daran, dass `t()` synchron
  übersetzt und der Lade-Gate in `main.tsx`/`App.tsx` (beide LOCKED) sitzen müsste.
- `react-router` v7 hat im `exports`-Feld keine `production`-Bedingung; die Dateien unter
  `dist/production/` sind byte-gleich mit `dist/development/` – Alias bringt nichts (geprüft).
- API-Grundlage ist 1:1 abgebildet, aber nicht gegen ein echtes System getestet.
