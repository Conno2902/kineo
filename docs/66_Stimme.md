# Runde 66 – Stimme: neuronale Sprachausgabe im Gerät

Die Stimme war der Klagepunkt: Kineo hat über die Web-Speech-API des Geräts gesprochen.
Damit klingt die App so, wie das Gerät gerade Lust hat – auf einem Android ohne Google-Dienste
landet man bei `espeak` (robotisch), auf dem iPhone bei der Systemstimme, nur in Edge/Chrome
gibt es brauchbare „Natural"-Stimmen. Das ist keine Eigenschaft der App, sondern Zufall.

## Was jetzt anders ist

Kineo spricht mit einer **neuronalen Stimme, die im Gerät selbst rechnet** (Piper/VITS über
ONNX Runtime Web). Sie klingt auf jedem Gerät gleich, braucht kein Netz und der Text verlässt
das Gerät nie. Die Gerätestimme bleibt als Rückfall, wenn die neuronale Stimme nicht geladen ist.

### Bausteine

| Teil | Wo | Größe |
|---|---|---|
| Phonemizer (Text → Laute) | `public/voice/piper_phonemize.{js,wasm,data}` | 18,7 MB |
| Rechenkern (ONNX Runtime Web, WASM) | `public/voice/ort.wasm.min.js`, `ort-wasm-simd.wasm` | 10,7 MB |
| Stimme Thorsten (männlich,Standard) | Download beim Nutzer: 60,3 MB | |
| Stimme Kerstin (weiblich) | Download beim Nutzer: 60,2 MB | |

Die Laufzeitdateien (28,2 MB) kopiert `tools/voice-assets.mjs` beim Bauen aus `node_modules`
nach `public/voice/` – sie werden **mitgehostet**, nicht von einem fremden CDN geladen.
Die Stimm-Modelle sind **nicht** im Build (das wären 123 MB): `tools/voice-fetch-models.mjs`
holt sie zur Bauzeit des Betreibers nach `tools/voice-models/`; mit `KINEO_VOICE_MODELS=1`
werden sie mitgebaut, sonst lädt der Browser sie beim Aktivieren vom eigenen Server und – falls
dort nicht vorhanden – von der öffentlichen Piper-Quelle auf HuggingFace.

### Ablauf beim Nutzer

1. Profil → Coach & Ansagen → **Stimmqualität**: „Im Gerät (natürlich)" ist voreingestellt.
2. Stimme wählen (Thorsten/Kerstin), dann **„Stimme laden (60 MB)"** – mit Fortschrittsbalken.
3. Danach: **Probe** hören, **Löschen** gibt den Speicher frei.
4. Ohne Download oder bei Wahl „Gerätestimme" spricht die Gerätestimme wie bisher.

Der Download passiert nur auf ausdrücklichen Knopfdruck. Die Stimme liegt im Cache-Speicher
(`kineo-voice-models`) und bleibt im Gerät; der Sprechtext wird nirgends hingeschickt.

### Sprechmaschinerie

`src/lib/coach.ts` behält Warteschlange, Ducking (Musik leiser), Untertitel und Zeitwächter.
Neu ist ein zweiter Weg daneben (`startNeural`): der nächste Satz wird schon während des
laufenden vorgerechnet, damit die Ansage pünktlich kommt. Scheitert die neuronale Stimme,
fällt sie einmal auf die Gerätestimme zurück. `canSpeak()` heißt jetzt: Gerätestimme **oder**
neuronale Stimme – ein Gerät ohne Web-Speech kann trotzdem sprechen.

## Messung (Browser, echter Build, 30.12.2026)

- Synthese „Los geht's, du schaffst das!" (Kerstin): **0,76 s** für 2,1 s Audio
- Thorsten high: 3,96 s für 2,1 s Audio (deshalb Standard = medium, nicht high)
- Download + erste Synthese im Build: **1 s** (Modell aus dem lokalen Testspeicher)
- Modell im Cache: 60,3 MB ONNX + 6 kB JSON, Wiedergabe über `blob:` bestätigt

## Prüfungen

- `qa/voice-check.ts` (neu): Laufzeitdateien im Projekt, keine fremden CDNs, Download nur
  auf Knopfdruck, Stimme im Cache, Text verlässt das Gerät nicht, CSP erlaubt WebAssembly,
  Rückfall auf Gerätestimme, nur CC0-Stimmen.
- `qa/web-care-check.ts` und `tools/postbuild-web.ts`: `'unsafe-eval'` bleibt verboten,
  `'wasm-unsafe-eval'` ist erlaubt und wird verlangt (ohne sie bleibt die Engine stumm).
- `npm run check` grün, `npm run qa` **54/54**, `npx playwright test` **11/11**.

## Lizenzen

- Thorsten (`de_DE-thorsten-medium`, `-high`, `-low`): **CC0** (Thorsten Müller, Thorsten-Voice)
- Kerstin (`de_DE-kerstin-low`): **CC0**
- Nicht genommen: `mls` (CC-BY 4.0), `pavoque` (CC BY-NC-SA), `ramona`/`karlsson`/`eva_k`
  (Lizenz „siehe URL", nicht eindeutig frei)
- Laufzeit: Piper (MIT), piper-wasm (MIT), onnxruntime-web (MIT)

## Offen

- Das Modell kommt standardmäßig von HuggingFace, wenn der eigene Server es nicht hat. Wer
  das nicht will: `KINEO_VOICE_MODELS=1` beim Bauen setzen (dann 123 MB größerer Build).
- Die Synthese läuft im Hauptfaden (Web Worker wäre bei langen Sätzen geschmeidiger).
- Weitere deutsche Stimmen: nur CC0-Modelle aufnehmen (siehe Liste oben).
