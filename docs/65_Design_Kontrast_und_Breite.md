# Runde 65 – Design-Schleife 1: Farbe, Kontrast, Breite, Ruhe

Design-Review mit echten Browser-Aufnahmen (Playwright, 390/768/1280/1600 px, hell und dunkel),
danach die erste Umsetzungs-Schleife. Ziel: die App soll auf jedem Gerät wie aus einem Guss
wirken, lesbar sein und auf großen Bildschirmen nicht in die Breite laufen.

## Was gemessen war (vorher)

| Befund | Messwert |
|---|---|
| Weiße Schrift auf Büro-Fläche | **2,75:1** (WCAG 2.2 verlangt 4,5:1) |
| Weiße Schrift auf Studio-Fläche | **2,98:1** |
| „Pausen-Begleiter anheften" | 2,32:1 |
| „Studio · Heute"-Kennzeichen | 2,47:1 |
| Inhaltsbreite bei 1600 px Fenster | **1496 px** (Zeilen unlesbar lang) |
| Schrift unter 11 px | 15 Stellen mit 10 px |
| Ring-Legende (Tap-Ziel) | 3× 28 px hoch (WCAG 2.2 will 24 px, Komfort 36 px) |
| „Urlaub oder krank?" (Tap-Ziel) | 32 px hoch |
| Hero auf dem Desktop | Inhalt mittig, 115 px Lücke zu den Ringen |

## Was umgesetzt ist

### 1) Farbtinten statt Farbwechsel (`src/index.css`)

Vier neue Tokens, abgeleitet aus dem vorhandenen Farbton (`--b-h` Büro, `--st-h` Studio), damit
jede Bildschirmfarbe automatisch mitzieht:

- `--mv-buero-ink` / `--mv-studio-ink` – Farbe für **Text und Symbole** auf hellem Grund
  (hell: dunkle Tinte `oklch(0.46 0.11 …)`, dunkel: helle Tinte `oklch(0.78 …)`).
- `--mv-buero-deep` / `--mv-studio-deep` – **Fläche mit weißer Schrift** (dunkel genug für Weiß).

Die dunklen Werte stehen zusätzlich als `html.dark { … }`, weil der spätere `:root`-Block die
Werte des `.dark`-Blocks bei gleicher Spezifität überschreiben würde.

Umgestellt: `src/pages/home.tsx`, `src/components/day-rings.tsx`, `src/components/week-board.tsx`,
`src/components/pause-companion.tsx`. `.mv-scope-buero` / `.mv-scope-studio` nutzen die Tinten.

Messung danach: **6,85:1** (Büro hell), **9,63:1** (Büro dunkel), **6,98:1** (Studio hell),
**9,31:1** (Studio dunkel); Flächen mit weißer Schrift **8,66:1** bzw. **9,00:1**.

### 2) Lesbarkeit

- `#arbeitsbereich` (home.tsx): `md:mx-auto md:w-full md:max-w-[1180px]` – bei 1600 px Fenster
  jetzt **1180 px** statt 1496 px.
- 12× `text-[10px]` → `text-[11px]` in `home.tsx`, Navigation `text-[11px]`.
  Übrig: die Wortmarke „Kineo"/„Beta" (bewusst gesperrt gesetzt).
- `day-rings.tsx`: Ring-Legende `min-h-7` → `min-h-9` (36 px).
- Auszeit-Knopf: `min-h-8` → `min-h-10` (40 px).

### 3) Hero auf dem Desktop

Der Hero füllte seine 472-px-Karte nur mittig, mit 115 px Lücke. Jetzt: Uhr **196 px** statt 168 px,
`lg:content-center`, Abstand `lg:gap-y-5`, Innenabstand `lg:py-7`. Inhalt füllt die Karte
gleichmäßig statt mit einem Loch dazwischen.

### 4) Prüfungen dazu

- `qa/design-tokens-check.ts` – rechnet OKLCH → sRGB und prüft die Kontraste gegen WCAG 2.2
  (Tinten ≥ 4,5:1, Flächen mit weißer Schrift ≥ 4,5:1) und dass keine Schrift mehr in der
  hellen Weltfarbe steht.
- `qa/readability-check.ts` – Arbeitsbereich begrenzt (1180 px, mittig), keine 10-px-Schrift in
  `home.tsx`, Ring-Legende 36 px, Auszeit-Knopf 40 px, Bewegung bei `prefers-reduced-motion` aus.

`npm run qa` **53/53**, `npm run check` grün, `npx playwright test` **11/11**.

## Was bewusst offen bleibt

- **Harte Farbwerte** (`#ff7a3d`, `#5ee7ff`, `#34d399` …) in Fachkomponenten: sie sind Teil der
  Zonen-/Übungsfarbskalen und werden über `style` gerechnet; ein Umbau auf Tokens ist möglich,
  aber erst sinnvoll, wenn die Farbwahl final ist.
- **CSS-Split** der 1989 Zeilen: 34 scheinbar unbenutzte Klassen werden dynamisch gebaut
  (`mv-mt-${m.id}`, `mv-sp-${s.id}`, `mv-scope-${k}`) – ein Löschen nach reinem Textabgleich
  würde die Oberfläche brechen.
- **`home.tsx` teilen** (4300+ Zeilen): eigener Schnitt, mit E2E abgesichert.
- **Betreiberangaben**: `publisher` (Impressum), `KINEO_PUBLIC_URL`, Rechtstexte.
