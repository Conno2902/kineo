# 54 · Erinnerungen im Hintergrund, Kalender-Auswahl, Bewegung – und die Video-Frage (05.12.2026)

Diese Runde arbeitet die Liste aus der Bestandsaufnahme ab. Was fertig ist, was ehrlich nicht geht,
und was einen Entscheid von dir braucht.

Stand: `npm run check` grün (0 Fehler), `npm run qa` **39/39**, Web-Paket ohne Microsoft-Reste.

---

## 1. Die Video-Frage — gemessen, nicht geschätzt

**Kurzantwort: fotorealistische Videos gehen auf dieser Maschine nicht.** Aber es gibt einen besseren
Weg, der schonfast fertig ist.

### Was nicht geht
| Ansatz | Befund |
|---|---|
| Generative Videomodelle lokal | iGPU mit **2 GB**. LTX/Sora-Klasse braucht 32 GB. Nicht möglich. |
| Cloud-Videogenerierung | Technisch möglich, aber jeder Übungstext und jedes Referenzbild verlässt den Rechner. Widerspricht der Grundentscheidung „keine Nutzerdaten auf fremden Servern". |

### Was geht — und ich habe es getestet
Aus den **vorhandenen** zwei Fotos je Übung (`x.webp` = Anfang, `x-b.webp` = Ende) lässt sich mit
ffmpeg ein echtes Video bauen. Gemessen an `g-01`:

```
ffmpeg … xfade=dissolve …  →  135 kB, 2 s, 720 px, H.264
```

**Aber:** Das ist eine Überblendung zweier Fotos, **keine echte Bewegung**. Für 340 Übungen wären das
~46 MB totes Gewicht, das nicht mehr zeigt als die zwei Bilder, die schon da sind.

### Was ich stattdessen gemacht habe
Die App **hat** bereits Bewegung: Zwei Fotos im Wechsel (900 ms) und bei 148 Übungen eine animierte
3D-Figur mit echten Gelenkwinkeln (244 Übungen haben einen Clip-Verweis, 134 Clips definiert).

Verbessert: Der Übergang zeigt jetzt **Richtung** – das eintretende Bild fährt leicht nach vorn, das
austretende zieht zurück. Vorher war es eine reine Blende, bei der man die Bewegungsrichtung nicht
sah. Kostet 0 Byte.

### Der ehrliche Vergleich
| Variante | Größe | Zeigt echte Bewegung | Aufwand |
|---|---|---|---|
| Fotos + Richtungsblende (jetzt) | 0 Byte | nein, zwei Phasen | erledigt |
| Video aus Fotos | ~46 MB | nein, dasselbe in Video | mittel |
| 3D-Figur animiert (vorhanden) | ~550 kB (`three`) | **ja** | ausbauen |
| Fotorealistisches Video | — | ja | **hier nicht möglich** |

**Empfehlung:** Die 3D-Animation für **alle** 310 Studio- und 138 Büro-Übungen ausbauen. Das ist echte
Bewegung, aus denselben Winkeldaten erzeugbar, ohne Videodateien und ohne Rechtefragen. Dafür fehlen
62 Studio-Übungen ohne Clip und 56 Büro-Übungen ohne Foto.

---

## 2. Erinnerungen im Hintergrund (P1 – der Kernnutzen)

Vorher: Der Timer lief nur im Vordergrund. Wer den Tab schloss, wurde nicht erinnert.

Jetzt drei Wege, in dieser Zuverlässigkeit:

| Weg | Meldet auch bei | Braucht |
|---|---|---|
| **Kalender-Termin** | geschlossenem Browser | Kalender-Zustimmung |
| **Service Worker + Benachrichtigung** | minimiertem/Hintergrund-Tab | Erlaubnis, Browser läuft |
| Seiten-Hinweis | offenem Tab | nichts |

Neu: `public/sw.js` (nur Benachrichtigungen, **kein Cache** – damit die App sich immer aktualisiert)
und `src/lib/reminders.ts` mit der reinen Regel `bestChannel()`.

Die App **sagt jetzt die Wahrheit**: „Erinnerungen erscheinen auch, wenn der Tab im Hintergrund ist"
bzw. auf dem iPhone „erst, wenn Kineo auf dem Startbildschirm liegt". Wo es nicht geht, steht der
Grund – statt eines stillen Ausbleibens.

**Bewusst nicht gebaut:** Push bei geschlossenem Browser außer über den Kalender. Das bräuchte einen
Push-Server mit gespeicherter Anmeldung – gegen die Grundentscheidung dieser App.

---

## 3. Was noch aus der Liste kam

| Punkt | Stand |
|---|---|
| Kalender in der Web-Ausgabe aktivierbar | **erledigt** (vorher mit falscher Meldung gesperrt) |
| Mehrere Kalender (privat + Arbeit) | **erledigt**: Auswahl wird gespeichert, einzeln abgefragt, ein gesperrter blockiert die anderen nicht |
| Überholte Teams-Texte | **erledigt**: erklärt jetzt, dass der Kalender die Erinnerung übernimmt |
| Bewegung bei Fotos | **erledigt**: Richtung sichtbar statt reiner Blende |
| Prüfungen | 2 neue Skripte (`reminder-check`, `package-check`), 39 gesamt |

---

## 4. Geprüft

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | 0 Fehler |
| `npm run lint` | 0 Fehler (37 ältere Hinweise) |
| `npm run build:web` | grün, `sw.js` im Paket, `text/javascript` |
| `npm run qa` | **39 von 39** |
| CSP | `worker-src 'self' blob:` vorhanden → Worker erlaubt |
| Web-Paket | ohne Microsoft-Reste |

**Ein echter Fehler dabei gefunden:** Die Projekt-Lint-Regel verbietet `postMessage` – gedacht gegen
Kommunikation mit dem Cowork-Host. Der Service-Worker-Kanal ist aber ein anderer: gleiche Herkunft.
Die Regel ist jetzt für `reminders.ts` präzise gefasst (window.parent/top bleibt gesperrt).

---

## 5. Was offen bleibt — und deine Entscheidung braucht

| # | Punkt | Warum es wartet |
|---|---|---|
| 1 | **`home.tsx` (4.151 Zeilen) aufteilen** | Reines Refactoring ohne sichtbaren Gewinn. Es ist die Voraussetzung dafür, dass weitere Features sauber bleiben. Soll ich das angehen? Es berührt jede Ansicht. |
| 2 | 3D-Animation für alle Übungen | Braucht die 62 fehlenden Clips; erzeugbar aus Posen, aber Facharbeit (Sportwissenschaft). |
| 3 | 56 Büro-Übungen ohne Foto | Braucht Fotos mit Bildrechten – kein technisches Problem. |
| 4 | Import aus ICS / Health-Export | Nützlich für „meine Termine auch aus Google/Apple". Eigene Runde. |
| 5 | Live-Demo / Testzugang | Braucht eine öffentliche Instanz mit Beispieldaten. Setzt Hosting voraus. |
| 6 | Freiwillige lokale Auswertung (P3) | Grenzt an Tracking; will deine ausdrückliche Zustimmung, welche Zahlen erhoben werden dürfen. |

**Nächster sinnvoller Schritt:** Punkt 1 (Aufteilen). Danach ist jede weitere Arbeit schneller und
risikoärmer — auch für mich.
