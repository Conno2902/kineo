# 62 – Gremium: Garmin Connect & Strava anbinden (Konzept + Umsetzung)

Stand 27.12.2026. Höchste Ansprüche an Datenschutz, Nutzbarkeit und Ehrlichkeit: Was geht,
was nicht, und was davon ist gebaut.

## 1. API-Lage (Recherche 27.12.2026)

| Anbieter | Anmeldung | Was der Nutzer sieht | Hindernis |
|---|---|---|---|
| **Strava** (API v3) | OAuth 2.0, Authorization Code | „Mit Strava verbinden" → Strava-Anmeldung → Aktivitäten in Kineo | **Token-Tausch braucht `client_secret`** – darf nicht in den Browser. Also: winziger Betreiber-Proxy. |
| **Garmin Connect** | OAuth 2.0, aber Freigabe nötig | „Mit Garmin verbinden" (nach Freigabe) oder **Datei-Import** (sofort) | Garmin gibt Daten nur an freigegebene Programme heraus (Developer Program, Antrag, 1–4 Wochen). |

**Grenzen, die genannt werden müssen:**
- Strava: 200 Anfragen/15 min, 2.000/Tag; neue Apps 1 Athlet, Self-Service auf 10 erhöhbar.
  Zugriffstoken 6 h, Refresh-Token rotiert → neuesten immer speichern.
- Strava-Token-Endpunkt: kein dokumentiertes CORS für Browser → Proxy ist der saubere Weg.
- Garmin: **kein** offener Endpunkt für Private (erst „Personal API" für die eigenen Daten nach
  Einschalten im Garmin-Konto). Der Datei-Import ist der Weg, der ohne Freigabe immer geht.

## 2. Architekturentscheidung (Gremium)

1. **Kein Nutzerdaten-Server.** Zugriffstoken liegen **nur auf dem Gerät** (localStorage),
   wie bei Spotify. Der Betreiber-Proxy sieht nur Code/Refresh-Token, keine Aktivitäten.
2. **Strava vollständig, Garmin ehrlich zweistufig.**
   – Strava: Anmeldung im eigenen Fenster (wie Spotify), Rückkehr über `kineo:provider-cb`,
     Token-Tausch über Proxy, Aktivitäten laden (30 Stück), in die **Balance** einspeisen.
   – Garmin: Datei-Import (JSON) sofort; „Mit Garmin verbinden" nur, wenn der Betreiber die
     Freigabe hat (`providers.garmin.enabled`).
3. **Daten werden verarbeitet, nicht nur angezeigt:** Bewegungszeit → Minuten, Herzfrequenz/
   RPE → Intensitätsfaktor, daraus **Belastung** in der Balance; Name/Sportart bleiben dran.
4. **Freiwillig:** Ohne Verbindung ändert sich nichts. Trennen löscht Token und Aktivitäten.
5. **Keine erfundenen Werte:** Fehlt Herzfrequenz, nimmt die Intensität die Sportart (Lauf 1,05,
   Gehen 0,85, sonst 1,0) – und die Balance sagt „Orientierung, kein Messwert".

## 3. Umsetzung (iterativ, 27.12.2026)

| Datei | Inhalt |
|---|---|
| `src/lib/providers.ts` | Strava-OAuth (Fenster + Rückkehr), Token-Tausch/Refresh über Proxy, Aktivitäten laden + merken, `stravaIntensity`, `stravaToBalance`, Garmin-Dateiimport, Zustand/Trennen, Signal für React |
| `src/components/provider-panel.tsx` | Profil › Verbindungen: Strava-Karte (Verbinden, Laden, Liste, Trennen), Garmin-Karte (Datei-Import, Verbinden nur mit Freigabe), Klartext zur Freigabe |
| `src/lib/balance.ts` | `ExternalActivity` + Einrechnung in die Belastung (Intensität × Minuten), Basis-Kennzeichnung „external" |
| `src/components/balance-panel.tsx` | Fußnote „Externe Aktivitäten (Strava/Garmin): n" |
| `src/pages/home.tsx` | Verbindungen-Bereich im Profil, Balance bekommt externe Aktivitäten |
| `public/kineo-web.json` | `providers: { clientId, proxy, garmin }` |
| `tools/proxy/strava-worker.js` + `README.md` | 40-Zeilen-Worker (Cloudflare) + Schritt-für-Schritt-Einrichtung |
| `qa/providers-check.ts` | Intensität (HF/RPE), Umwandlung, Zustand, Ablauf, Trennen — **alle grün** (45/45 gesamt) |

**Im Browser geprüft:** Verbindungen-Bereich öffnet, Strava-Karte zeigt „Mit Strava verbinden"
(deaktiviert mit Hinweis `providers.clientId`, solange kein Schlüssel gesetzt ist), Garmin-Karte
mit Datei-Import; eine gemerkte Strava-Aktivität erhöht die Belastung in der Balance
(62 von 100) und erscheint in der Fußnote.

## 4. Was der Betreiber einmal tun muss

1. Strava-App anlegen, Domain als Callback eintragen (`tools/proxy/README.md`).
2. Proxy veröffentlichen (Cloudflare Worker, kostenlos), Geheimnis als Secret, Client-ID als
   Variable.
3. `kineo-web.json`: `providers.clientId` + `providers.proxy` setzen.
4. Für Garmin: Developer-Program-Antrag (1–4 Wochen) oder beim Datei-Import bleiben.

## 5. Runde 2 (27.12.2026) – die offenen Punkte geschlossen

| Punkt aus Runde 1 | Stand jetzt |
|---|---|
| **Strava-Paging** (nur 30 Aktivitäten) | `stravaActivities` lädt seitenweise bis 200 (6 Seiten, schont das Ratenlimit) und merkt sie |
| **Garmin-Datei-Import** (nur JSON) | jetzt **JSON, CSV und TCX**: Format wird am Inhalt erkannt; TCX über Laps/Zeitstempel inkl. Herzfrequenz, CSV tolerant (deutsches Datum, Dauer `hh:mm:ss`, eigene Datum/Uhrzeit-Spalten), JSON Liste oder `{activities}`. Importierte Aktivitäten fließen in die Balance (gemerkt bis 400) |
| **Garmin-Live-Abruf** | `garminActivities(cfg)` vorbereitet: nutzt `providers.garmin.apiBase` + Proxy (`/garmin/token`, `/garmin/refresh`); ohne Freigabe leere Liste, kein Fehler. Der Worker kennt `/garmin/*` (nur mit `GARMIN_TOKEN_URL` + `GARMIN_CLIENT_SECRET`) |
| **Strava-Streams** | `stravaStreams(cfg, id)` lädt Zeit/Puls/Distanz/Höhe/Kadenz/Watt; `activitySummary` liefert km, Pace, Puls, Höhenmeter |
| **DSGVO im Datenschutztext** | eigener Punkt zu Strava/Garmin: freiwillig, Einwilligung (Art. 9), Token + Aktivitätsliste nur auf dem Gerät, Trennen löscht |
| **Anzeige** | Aktivitätenliste zeigt jetzt `min · km · bpm`, 8 Einträge |

**QA:** `qa/providers-check.ts` um TCX-, CSV- und JSON-Parser erweitert (3 echte Fehler dabei
gefunden und behoben: Sportart ging im TCX-Split verloren, verschachtelter Puls-Tag, deutsches
CSV-Datum). **45/45 Prüfungen grün**, `check` grün, im Browser geprüft: Garmin-Aktivität aus der
Datei erhöht die Belastung in der Balance (77/100) und erscheint in der Fußnote.

## 6. Design- und Usability-Notizen (Bevel-Abgleich, nur was wirklich hilft)

- **Ruhe bewahren:** Die Verbindungen stehen im Profil, nicht im Startpfad – so bleibt die App
  schlank wie Bevel. Karten wie bei Bevel (eine Zahl, ein Satz, ein Knopf).
- **Klare Zustände:** Verbunden / nicht verbunden / abgelaufen mit Klartext, nie ein leiser
  Fehlschlag.
- **Ein Satz erklärt das Warum:** „Garmin öffnet die Schnittstelle nur nach Freigabe. Der
  Datei-Import geht immer." – das erspart Frust und Support.
- **Keine neuen Farben:** Strava-Orange und Garmin-Blau nur als Akzent der Karte (wie die
  Spotify-Karte), der Rest bleibt das bestehende Tokensystem.
