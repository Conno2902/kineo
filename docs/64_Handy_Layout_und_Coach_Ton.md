# Runde 64 – Handy-Layout, Abschluss-Knopf, Coach-Ton

Fortsetzung von `docs/63`. Schwerpunkt: **Was sieht und spürt man am Handy?** Drei
Fehler, die im Alltag aufgefallen sind, plus die daraus folgende Grundsatzprüfung.

## 1. Drei gemeldete Fehler – Ursache und Fix

### A. Übung läuft seitlich aus dem Bild (Blöcke mit vielen Übungen)

**Ursache:** nicht die Stationsleiste (die scrollt absichtlich waagerecht), sondern die
Einblend-Animation des Übungsblocks:

```css
@keyframes mv-player-in { from { opacity: 0; transform: translateX(18px); } }
```

Jeder Block wird um 18 px nach rechts eingeschoben – auf einem 360-px-Handy stand der
Inhalt damit kurzzeitig außerhalb des Rahmens. Bei Blöcken mit vielen Übungen fiel das
auf, weil dort ohnehin wenig Platz ist.

**Fix:** Einblenden nur noch senkrecht (`translateY(10px)`). Kein seitlicher Versatz mehr.

### B. „Fertig"-Knopf im Workout-Abschluss unten aus dem Bild

**Ursache:** Der Abschluss-Dialog (`Summary` in `training-tab.tsx`) hatte
`overflow-hidden` und wuchs mit dem Inhalt (Bilanz, Bestleistungen, Signaturkarte,
RPE-Skala). Auf kurzen Bildschirmen (667/640 px) lag der Knopf unterhalb der Kante.

**Fix:** Der Dialog ist jetzt ein Flex-Layout mit fester Höhe (`max-h-[calc(100dvh-1rem)]`):
Kopf und Fuß stehen fest, die Mitte scrollt (`min-h-0 flex-1 overflow-y-auto`). Der
„Fertig"-Knopf ist immer erreichbar – gemessen auf 360×640.

### C. Teilgespeicherter `gym`-Stand ließ die App abstürzen (weißer Bildschirm)

**Ursache:** `migrateStored` ergänzt nur Felder der obersten Ebene. Ein Stand, in dem
`gym` zwar existiert, aber `sessions` fehlt (z. B. aus einer älteren Version oder nach
einem abgebrochenen Schreibvorgang), lief in
`store.gym?.sessions.length` → `Cannot read properties of undefined (reading 'length')`.

**Fix:** `src/lib/store-harden.ts` normalisiert den Stand beim Laden: alle erwarteten
Arrays (`sessions`, `saved`, `tests`, `body`, `formLog`, `coachLog`, `events`) werden
ergänzt, falsche Typen ersetzt. Eingebaut an allen drei Ladewegen (localStorage,
IndexedDB-Spiegel, Tab-Zusammenführung). `qa/store-check.ts` prüft die Fälle.

## 2. Grundsatzprüfung „passt alles auf den Schirm?"

Nach den drei Fehlern wurde nicht nur der Einzelfall repariert, sondern die Frage
systematisch gestellt – und mit einem **Regressionstest** beantwortet:
`e2e/workout-layout.spec.ts` misst auf 390×844 und 360×640, ob Dokument oder Player
breiter werden als das Fenster (echter Überlauf über `scrollWidth`, nicht über
dekorative, beschnittene Elemente) und ob der Abschluss-Knopf im sichtbaren Bereich liegt.
Der Test wäre für alle drei Fehler rot gewesen.

**Wichtig bei der Messung:** Der erste Entwurf schlug fehl, weil er den Glanz im Button
(`.mv-shine`) mitzählte – ein dekoratives Element, das absichtlich über den Rand
hinausgeschoben und vom Button beschnitten wird. Gezählt wird jetzt nur, was den Inhalt
wirklich verschiebt.

## 3. Coach-Ton: „cooler", moderner, motivierender

Wunsch aus der Rückmeldung: eine Sprechweise, die eher modern und motivierend klingt.
Umgesetzt als **wählbarer Ton** – unabhängig von Stimme und Tempo:

| Ton | Charakter |
|---|---|
| **Klar** | sachlich, freundlich – der bisherige Ton (Vorgabe) |
| **Motivierend** | mehr Anfeuerung („Läuft bei dir!", „Alles rein!") |
| **Cool** | modern und knapp („Easy.", „Nice.", „Let's go") |
| **Ruhig** | gelassen, Atmung und Technik im Vordergrund |

- `src/lib/coach-style.ts`: vier Stile, je neun Rollen (Lob, Druck, letzter Satz,
  Halten, Halbzeit, letzte Übung, Intervall, Pausenstart, Zehn-Sekunden).
- `src/lib/gym-voice.ts` nutzt die Stile überall dort, wo vorher feste Sätze standen.
- Die Sätze sind deutscher Quelltext und werden beim Sprechen über `t()` übersetzt –
  alle 81 englischen Fassungen sind ergänzt (`qa/coach-style-check.ts` prüft das).
- Einstellbar unter **Profil › Coach & Ansagen › Ton des Coaches** (mit Hörprobe);
  gilt für Büro und Studio.

## 4. Stand der Prüfungen (29.12.2026)

| Prüfung | Ergebnis |
|---|---|
| `npm run check` (Typen, Lint, Web-Build) | grün |
| `npm run qa` | **51 von 51** |
| `npm run test:e2e` | **11 von 11** |

## 5. Offen (bewusst, mit Grund)

- **CSS-Split:** 34 scheinbar unbenutzte Klassen sind dynamisch gebaut
  (`mv-mt-${m.id}`) – Entfernen würde Layouts brechen. 355 kB / 58 kB gzip bleibt.
- **`home.tsx`-Schnitt:** 4.300 Zeilen; E2E-Absicherung ist jetzt da, der Schnitt ist
  der nächste sichere Schritt.
- **VAPID-Push:** Produktentscheidung (braucht Betreiber-Proxy).
- **Store-Einreichung / `assetlinks.json`:** braucht Konten/Hardware beim Betreiber.
- **Weitere Sprachmuster (Dialekte, Charaktere):** mit dem Stil-Modell jetzt ein
  kleiner Schritt – ein neuer Eintrag in `COACH_STYLES` plus ein Satzset.
