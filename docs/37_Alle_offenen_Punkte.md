# 37 – Alle offenen Verbesserungen (21.11.2026)

Auftrag: alle offenen Punkte aus den Runden 35/36 umsetzen (E1, E2, E4–E7, E9 und die Doppelung in Antwortkarten des Assistenten), danach veröffentlichen.

## Umgesetzt

| # | Punkt | Umsetzung |
|---|---|---|
| E1 | Erster Start in drei Schritten | Begrüßung → „Willkommen & Sicherheit“ (Sicherheitshinweise vollständig; Web-Ausgabe: Hinweise zu Speicherung, Konto, Datenschutz direkt hier statt eigenem Dialog) → „Deine Bedingungen“ auf einer Seite (Vermeiden-Liste aufklappbar) → erste Pause. Die große Tour wird nur noch angeboten (Hinweis unten), nicht mehr ungefragt gestartet. |
| E2 | Premium-Figur | Gesichtslose, matte Studiofigur (Ton-Grau, Kleidung Graphit, Sohle orange) mit stärkerem Kantenlicht als Standard; „Klassisch“ unter Profil › Darstellung › 3D-Figur. Gilt für Live-3D, Übungs-3D, Muskelkarte und Feier; Wechsel sofort. Alle 342 Standbilder neu gerendert (gym3d-p 264, office3d-p 78; je 640 × 480, zusammen ≈ 2,5 MB), Rahmen je Übung an den alten Bildern ausgerichtet; klassische Bilder bleiben als Option. |
| E4 | Musik im Übungstakt | Leise Klangwelt (Handpan, Kalimba, Trommel) je Wiederholung: Büro-Player folgt dem gemessenen Wiederholungstempo der Figur; Studio-Zeitblöcke 88 Schläge/min, Sätze ≈ 3 s je Wiederholung. Akkordfolge D – Hm – A – D(add9), auf der Eins Trommel + Grundton, am Umkehrpunkt ein Kalimba-Ton. Standard aus. Läuft über den Kineo-Ausgang, wird bei Ansagen automatisch leiser; Spotify (verbunden) für die Dauer zusätzlich auf 60 %. |
| E5 | Jahreslandschaft | Fortschritt: das Bewegungsjahr (53 Wochen × 7 Tage) als 3D-Relief – Büro orange, Studio violett, beides gemischt; heute pulsiert; Drehen/Zoomen; Antippen zeigt den Tag. Kennzahlen (aktive Tage, Minuten, längste Serie, bester Monat, Anteil Büro/Studio). Story-Karte 1080 × 1920 zum Teilen bzw. Herunterladen. Ohne WebGL: 2D-Wärmekarte. |
| E6 | Haptik im Takt | „Vibration je Wiederholung“ (Android; iPhone-Browser unterstützen keine Vibration – ehrlich angezeigt). Standard aus. |
| E7 | Begrüßung mit Tagesbezug | Unter dem Gruß eine Zeile mit Wochentag und Stand, z. B. „Dienstag: 2 von 3 Pausen – noch eine?“, am Wochenende „Samstag – frei. Lust auf eine Runde im Studio?“, abends „… eine kurze vor Feierabend?“. Tagesziel = Wochenziel ÷ Arbeitstage. |
| E9 | Bildschirm-an-Anzeige | Sonnen-Symbol im Kopf von Studio- und Büro-Player (gelb = Bildschirm bleibt an); antippen schaltet um (gilt für alle Player). Zusätzlich unter Musik & Ansagen › Im Takt. Nach dem Entsperren wird die Sperre neu angefordert. |
| – | Assistent | Antwortkarten wiederholen nicht mehr, was schon im Antwortsatz steht. |

## Nicht umsetzbar in dieser Sitzung

- **E3 Fotos (187 Übungen):** weiterhin kein Bildgenerator verfügbar; der Ordner Apps/Kineo/Kineo Fotos ist leer. Import-Werkzeug bereit.
- **E8 echte KI-Antworten:** Für die App steht kein KI-Dienst zur Verfügung; der Assistent bleibt ehrlich regelbasiert.

## Nebenbei behoben

- Fortschritt › Wochen-Einblick: Am Handy stand der Text in einer schmalen Spalte neben dem Knopf; jetzt rutscht der Knopf darunter.

## Prüfungen (21.11., lokal)

- Typprüfung sauber; Lint 0 Fehler (37 Hinweise, ältere Stellen); i18n 0 fehlend (3176 Schlüssel).
- Prüfskripte grün: Assistent (367/367 Absichten), Assistent alt, Studio, Sicherheit, Schicht, Sync, Web-Ausgabe, Klangwelt-Partitur und -Wiedergabe, Posen.
- Browser (Handy 390 × 844, Rechner 1280 × 800): Erststart zwei Bildschirme bis zur Pause, Tour-Angebot statt Overlay, Tageszeile auf der Begrüßung, Sonnen-Symbol in beiden Playern, Vibration je Wiederholung im Büro-Player (gemessen alle ≈ 6,4 s), Premium-Figur live im Player, Jahreslandschaft im Fortschritt (auch ohne Daten mit Hinweis).
- Fotos: weiterhin 187 Übungen ohne Foto (148 Studio, 39 Büro).

## Bekannte Grenzen

- Bildschirm-an hängt vom Browser ab (iPhone ab iOS 16.4, Android Chrome; nicht in jedem Firmen-Browser).
- Vibration nur Android.
- Studio-Standbilder: In einigen Schrägansichten leuchtet die Bodenscheibe unter der Figur hell (Licht der Bühne) – Feinschliff möglich.

## Nachtrag 25.12.2026

Die Foto-Lücke ist geschlossen: **alle 448 Übungen haben ein Fotopaar** (Studio 310/310,
Büro 138/138). Die Aussagen zu Fotos oben („weiterhin kein Bildgenerator", „187 Übungen ohne
Foto") sind historisch und gelten nicht mehr. Stand der Bildwelle: `docs/55_Video_und_Bildwelle.md`.
