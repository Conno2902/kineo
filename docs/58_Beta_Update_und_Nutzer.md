# 58 – Gremium: Beta-Start, kontinuierliche Updates, individuelle Nutzung

Stand 27.12.2026. Ergänzt `docs/57`. Gleiche Leitplanken: kein Backend, keine Nutzerdaten auf
fremden Servern, Web-Build bleibt Microsoft-frei, LOCKED-Dateien bleiben unangetastet.

## 1. Frage des Gremiums

„Was fehlt, damit die App autonom läuft, offiziell als Beta startet, von anderen genutzt wird,
laufend weiterentwickelt werden kann – und je Person individuell mit allen Features, Anbindungen
und Fortschritt funktioniert?"

Zerlegt in vier Achsen: **Autonomie**, **Update-Weg**, **Beta-Fähigkeit**, **Personen-Trennung**.

## 2. Befund je Achse (gemessen im Repo/Paket)

### A. Autonomie – erfüllt

| Punkt | Stand |
|---|---|
| Start ohne Netz | Service Worker, 75 Hüllendateien + 896 Bilder, getestet |
| Update ohne Neuinstallation | wartender Worker, Hinweis „Neu laden", getestet |
| Launcher | PWA installierbar (Handy, Tablet, Desktop), 3 Verknüpfungen, `navigate-existing` |
| Keine Abhängigkeit von einem Server | alles lokal; optional eigener OneDrive-Ordner |
| Grenze | Erinnerungen bei geschlossenem Browser brauchen Push-Server – bewusst nicht |

### B. Update-Weg – erfüllt, aber Version war unsichtbar

Befund: Die App hatte **keine Versionsanzeige** und **kein Änderungsprotokoll**; Nutzer konnten
nicht erkennen, ob sie die neue Fassung haben. Ebenso fehlte die Rückmeldung „was ist neu".
Umgesetzt: `src/lib/release.ts` (Fassung 15.1.0, Protokoll, `standLabel`, `whatsNewDue`),
`src/components/release-notes.tsx` (Dialog „Was ist neu?", `BetaBadge`, `ReleaseNotes`),
`CHANGELOG.md`, QA `qa/release-check.ts` (Version = package.json, Protokoll vollständig,
Neueste zuerst, Hinweis genau einmal je Fassung), Profil-Sektion „Fassung & Neuigkeiten".
Der Kanal kommt zur Laufzeit aus `kineo-web.json` › `channel` – Beta/Stabil ist ohne neuen
Build umschaltbar.

### C. Beta-Fähigkeit – drei echte Lücken geschlossen

1. **Rückmeldungen ohne Konto waren nicht zustellbar.** Im Web-Betrieb öffnete „Als Mail an
   mich" ein `mailto:` mit leerer Adresse. Jetzt: Ziel = `publisher.email` aus `kineo-web.json`;
   ohne Adresse ist der Knopf aus und ein klarer Hinweis erscheint.
2. **Kein Beta-Kennzeichen.** Jetzt `BetaBadge` (Seitenleiste, Profil) im Kanal `beta`.
3. **Kein „Was ist neu?".** Jetzt genau einmal je Fassung nach einem Update – nicht beim
   Erststart (dort läuft die Begrüßung).

### D. Individuelle Nutzung je Person – lokale Identität ergänzt

Befund: Ohne Anmeldung gab es **keinen Namen** – die Begrüßung blieb neutral, und „Frag Kineo"
konnte nicht persönlich anreden. Mit Konto kam der Vorname aus dem Profil (Microsoft/Graph).
Umgesetzt: `src/lib/local-name.ts` (nur auf dem Gerät, max. 40 Zeichen, nicht im Geräte-Sync),
Feld „Dein Name (optional)" in Profil › Über dich, Fallback in der Begrüßung
(`firstName(me.data) ?? ownName`). Personen-Trennung auf geteilten Geräten leistet bereits
`OwnerGuard` (fragt statt zu mischen) – unverändert gültig.

Was **je Person** weiterhin vollständig lokal getrennt ist: Profil, Verlauf, Favoriten,
eigene Routinen, Programme, Studio-Daten (GymStore), Körperdaten, Rückmeldungen, Einstellungen.
Geräte-Sync (optional) führt zusammen statt zu überschreiben (tombstones + eTag-Konflikt).

## 3. Was für einen öffentlichen Beta-Start noch fehlt (Blockaden, keine Technik)

| # | Punkt | Wer | Warum Blockade |
|---|---|---|---|
| B1 | `publisher` (Name, Anschrift, E-Mail) in `public/kineo-web.json` | Betreiber | Impressum; ohne das „zu erledigen" im Selbsttest |
| B2 | `KINEO_PUBLIC_URL` als GitHub-Variable | Betreiber | sonst `kineo.invalid` in der Link-Vorschau |
| B3 | GitHub-Remote + `AZURE_STATIC_WEB_APPS_API_TOKEN` | Betreiber | CI kann nicht deployen |
| B4 | Rechtstexte (Datenschutz, Art. 9, AVV, Nutzungsbedingungen) | Betreiber/Legal | Zulässigkeit |
| B5 | `clientId` (Entra-App), optional | Betreiber | Geräte-Sync; ohne läuft die App voll |
| B6 | Domain + Hosting (Azure Static Web App EU / Netlify) | Betreiber | öffentliche Adresse |

## 4. Was das Gremium für die nächste Runde empfiehlt (Reihenfolge)

1. B1–B6 erledigen → `main` pushen → CI prüft und veröffentlicht (Update-Weg ist gebaut).
2. Beta-Kreis (10–30 Personen) einladen; Rückmeldungen laufen über Profil › Meine Rückmeldungen
   (Mail an `publisher.email`) und optional OneDrive-Tabelle.
3. i18n-Split (Hauptchunk 1,95 MB → deutlich kleiner; `ui-en.ts` 294 kB nur bei Sprache „en").
4. `home.tsx` schrittweise in Bereiche schneiden, jeweils mit Browser-Gegenprobe.
5. TWA-Hülle für Play (Vorlage `tools/store/`), iOS erst mit Apple-Hardware.
6. Datenschema-Erhöhungen nur mit Migration + QA-Fall (Regel in AGENTS.md bleibt).

## 5. Umsetzungsstand 27.12.2026

- erledigt: Version 15.1.0, Änderungsprotokoll + „Was ist neu?", Beta-Kanal + Abzeichen,
  eigener Name, Feedback-Weg ohne Konto, QA `release-check` (41 Prüfungen grün),
  Welle-Prüfungen auf Versionsformat umgestellt, `CHANGELOG.md`.
- offen: B1–B6 (Betreiber), i18n-Split, `home.tsx`-Schnitt, Store-Hüllen.
