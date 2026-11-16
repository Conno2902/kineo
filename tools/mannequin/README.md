# 3D-Clips für Boden-, Rollen- und TRX-Übungen

Werkzeuge zum Entwerfen neuer Bewegungs-Clips ohne Browser:

- `fk.py` – Vorwärtskinematik der Figur (Gelenkabstände wie `src/components/mannequin/rig.ts`) und Strichfiguren-Vorschau.
- `ik.py` – einfache Bein-IK in der Sagittalebene (Fuß/Knöchel auf ein Ziel setzen).
- `floor.py` – die Clip-Definitionen GX-10 … GX-44 (Python-Daten, Gelenkwinkel in Grad).
- `emit.py` – schreibt daraus `src/components/mannequin/clips-floor.ts`.

Ablauf: Clip in `floor.py` ändern → Vorschau rendern (siehe `fk.sheet`) → `python3 tools/mannequin/emit.py` (aus dem App-Ordner) → `bun qa/pose-check.ts`.
