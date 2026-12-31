# 59 – Architektur: robust in jeder Umgebung, Hosten mit minimalem Aufwand

Stand 27.12.2026. Antwort auf: „Ist die App voll autonom, mit minimalem Aufwand zu hosten und
überall voll funktionsfähig – inkl. Fortschritt?" Ehrliche Bilanz mit dem, was dafür gebaut wurde.

## 1. Kurzantwort

**Fast.** Die App ist autonom, offline-fähig, update-fähig und in jeder modernen Umgebung
lauffähig. Drei echte Lücken für „egal in welcher Umgebung" wurden geschlossen (unten §2).
Was bleibt, sind **Betreiber-Angaben** (Impressum, Adresse, Rechtstexte) – keine Technik – und
zwei bewusst offene Architekturpunkte (Chunk-Größe, `home.tsx`-Schnitt).

## 2. Geschlossene Lücken (27.12.2026)

### a) Gesperrter Speicher legte die App lahm
In manchen Umgebungen wirft schon `localStorage.getItem` (Privatmodus, Webviews, blockierte
Cookies). Die App wäre weiß geblieben. Neu: `src/lib/safe-storage.ts` prüft beim Laden und
legt in dem Fall einen **Speicher im Arbeitsspeicher** an – die App läuft weiter, die
Oberfläche warnt in Profil › Daten & Datenschutz („nur im Arbeitsspeicher"). Geladen wird der
Schutz über `src/lib/query-client.ts`, also bevor Seiten-Code zugreift (getestet:
`qa/storage-check.ts`).

### b) Speicher voll wurde still verschluckt
Der Verlauf wächst mit jeder Pause. Ein voller Speicher (`QuotaExceeded`) war bisher stumm.
Neu: einmalige Warnung „Speicher voll – Fortschritt wird nicht dauerhaft gesichert" mit
Hinweis auf Sicherung. Die App stürzt nicht ab, sie sagt es.

### c) Zwei offene Tabs überschrieben sich
Jeder Tab schrieb seinen Stand über den anderen. Neu: Ein `storage`-Listener führt den Stand
des anderen Tabs über `mergeStores` zusammen (Verlauf, Routinen, Studio-Daten) statt ihn zu
verlieren – gleiche Logik wie beim Geräte-Sync.

### d) Hosting ohne Rewrite-Regeln
Bisher gab es `_redirects` (Netlify) und `staticwebapp.config.json` (Azure). GitHub Pages,
nginx, S3 und einfacher Webspace brauchen eine **404.html**. Neu: `tools/postbuild-web.ts`
legt `dist/404.html` als Kopie von `index.html` an – unbekannte Pfade liefern die App.
Damit genügt zum Hosten: **Ordner `dist/` hochladen**. Keine Rewrite-Regel nötig.

## 3. Was zum Hosten nötig ist (Stand heute)

| Schritt | Aufwand |
|---|---|
| `npm run build:web` | 1 Befehl (~25 s) |
| Inhalt von `dist/` hochladen (Azure Static Web App, Netlify-Drop, GitHub Pages, nginx, S3) | 1 Upload |
| `publisher` in `kineo-web.json` eintragen (Name, Anschrift, E-Mail) | 3 Felder |
| Optional: `KINEO_PUBLIC_URL` beim Bauen setzen (Link-Vorschau) | 1 Variable |
| Optional: `clientId` (Entra-App) für Geräte-Sync | 1 Eintrag |

Der eingebaute Selbsttest (Profil › Bereit zum Hosten) zeigt, was noch fehlt, ohne
Entwicklerwerkzeuge. `sw.js`, Manifest, Icons, `_headers`, `_redirects`, `404.html`,
`staticwebapp.config.json` liegen fertig im Paket.

## 4. Was je Umgebung gilt (ehrlich)

| Umgebung | Stand |
|---|---|
| Moderner Browser (Chrome/Edge/Firefox/Safari) | voll, inkl. Offline + Update |
| Installierte PWA (Handy, Tablet, Desktop) | voll; Verknüpfungen, eigenes Fenster |
| Privatmodus / gesperrter Speicher | läuft, **Verlauf nur bis zum Schließen** (wird angezeigt) |
| Sehr alter Browser ohne Service Worker | App läuft, **kein Offline/Update** (kein Fehler) |
| iOS Safari | läuft; Benachrichtigungen nur als installierte PWA, Erinnerung sonst per Kalender |
| Kein Netz beim ersten Besuch | nicht möglich (Install braucht die Hülle) |
| Store (Play/App Store) | Hülle nötig (TWA/Capacitor, Vorlage in `tools/store/`) – Konten/Hardware |

## 5. Bewusst offene Architekturpunkte (keine Blocker)

1. **Hauptchunk 1,95 MB** – Ursache ist `src/i18n/ui-en.ts` (294 kB) plus `home.tsx` mit 124
   Importen. Lösung: englisches Wörterbuch nur bei Sprache „en" laden. Aufwand: mittel,
   braucht Sorgfalt am Lade-Gate (LOCKED `main.tsx`).
2. **`home.tsx` ≈ 4.240 Zeilen** – monolithisch; ein Schnitt ist risikoreich ohne
   Browser-Regressionstest und bringt vor allem Wartbarkeit, nicht Funktion.
3. **Verlauf wächst unbegrenzt** – kein Deckel; bei sehr langer Nutzung greift die neue
   Warnung. Ein Deckel (z. B. letzte 2 Jahre) wäre eine Produktentscheidung.

## 6. Fazit des Gremiums

Die App ist **technisch bereit für einen Beta-Start** und lässt sich mit einem Upload hosten.
Vollständig „offiziell launchbar" wird sie, sobald die Betreiber-Angaben stehen (Impressum,
Adresse, Rechtstexte) – diese sind gesetzlich vorgeschrieben und nicht durch Code ersetzbar.
Für einen Store kommt die Verpackung (TWA/Capacitor) hinzu; die Vorlage liegt bereit.
