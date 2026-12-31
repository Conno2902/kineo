# Verbindungen: Strava und Garmin Connect einrichten

Stand 27.12.2026. Kurz und ehrlich: Was der Betreiber einmal tun muss, damit Nutzer ihre
Strava-/Garmin-Daten in Kineo sehen.

## Strava (geht vollständig)

Strava verlangt beim Token-Tausch das App-Geheimnis (`client_secret`). Ein Geheimnis im
Browser wäre öffentlich – deshalb ein **winziger Proxy** (eine Datei, `strava-worker.js`).

1. Strava-App anlegen: <https://www.strava.com/settings/api>
   – „Authorization Callback Domain": deine Domain (z. B. `kineo.example.org`).
2. Proxy veröffentlichen (Cloudflare Worker, kostenlos):
   - `npm i -g wrangler`, `wrangler init kineo-strava`, Code aus `tools/proxy/strava-worker.js` einfügen
   - `wrangler secret put STRAVA_CLIENT_SECRET` (Geheimnis)
   - Variable `STRAVA_CLIENT_ID` setzen
   - `wrangler deploy`
3. In `public/kineo-web.json` eintragen:
   ```json
   "providers": { "clientId": "12345", "proxy": "https://kineo-strava.<dein>.workers.dev" }
   ```
4. Fertig: In Kineo unter Profil › Smartphone & Verbindungen › **Mit Strava verbinden**.
   Der Nutzer meldet sich bei Strava an, danach lädt Kineo die letzten Aktivitäten und
   wertet sie in der **Balance** als Belastung.

Grenzen (Stand 27.12.2026): 200 Anfragen/15 min, 2.000/Tag; neue Apps 1 Athlet, Self-Service
auf 10 erhöhbar. Zugriffstoken 6 h, Refresh-Token rotiert (Kineo speichert den neuen).

## Garmin Connect (Freigabe nötig, Datei geht immer)

Garmin gibt Aktivitäts- und Gesundheitsdaten nur an **freigegebene** Programme heraus
(Developer Program, Antrag mit Firmenangaben; Freigabe typisch 1–4 Wochen). Für die **eigenen**
Daten gibt es den „Personal API"-Weg (Schlüssel im Garmin-Connect-Konto).

- **Heute verfügbar:** Datei-Import in Kineo (Export aus Garmin Connect als JSON). Ohne Konto,
  ohne Server, sofort.
- **Nach Freigabe:** `providers.garmin.enabled = true` und `apiBase` setzen; dann erscheint
  „Mit Garmin verbinden".

## Datenschutz

- Zugriffstoken liegen **nur auf dem Gerät** (localStorage), nie auf einem Server.
- Der Proxy sieht nur Code/Refresh-Token, keine Aktivitäten.
- Trennen löscht die Token sofort; die gemerkten Aktivitäten werden gelöscht.
- Alles ist freiwillig: Wer nichts verbindet, nutzt Kineo unverändert.
