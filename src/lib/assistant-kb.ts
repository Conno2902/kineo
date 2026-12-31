// Wissensbasis für „Frag Kineo“: kurze, vorsichtige Antworten auf häufige Fragen zu Pausen, Training, Gesundheit und zur App.
// Suche lokal mit BM25 über normalisierte Wörter, Synonyme, Wortteile (Komposita) und Tippfehler-Toleranz. Keine Diagnosen.
import { norm } from "@/lib/assistant";
import { t as translate } from "@/i18n";
import { onUiEnLoaded, uiEnReady, uiEnTable } from "@/i18n/ui-en-lazy";

/** Markiert deutsche Quelltexte für die Übersetzungsprüfung (qa/i18n-check.ts); übersetzt wird erst beim Antworten. */
const t = (de: string) => de;

export type KbCat = "pause" | "training" | "gesundheit" | "app";
export interface KbEntry {
  id: string;
  cat: KbCat;
  /** Suchwörter und typische Fragen (Deutsch und Englisch, frei formuliert) */
  kw: string;
  title: string;
  /** 2–4 kurze Sätze, je mit Punkt am Ende */
  bullets: string[];
  note?: string;
  /** Gesundheitsbezug: Antwort bekommt einen kurzen Sicherheitshinweis */
  health?: boolean;
  /** Kurze Rückfrage als Vorschlag (höchstens 28 Zeichen) */
  chip: string;
}

const K = (id: string, cat: KbCat, kw: string, title: string, bullets: string[], chip: string, o: { note?: string; health?: boolean } = {}): KbEntry =>
  ({ id, cat, kw, title, bullets, chip, ...o });

export const KB: KbEntry[] = [
  /* ───────── Pausen, Sitzen, Arbeitsplatz ───────── */
  K("pausen-frequenz", "pause", "wie oft pause pausen machen mikropause mikropausen bewegungspause häufig regelmäßig jede stunde how often break breaks microbreak microbreaks frequency",
    t("Wie oft Bewegungspausen?"),
    [t("Steh etwa alle 30 bis 60 Minuten kurz auf und beweg dich."), t("Schon zwei bis fünf Minuten lockern die Muskulatur und bringen den Kreislauf in Gang."), t("Mehrere kurze Pausen über den Tag wirken besser als eine lange am Abend.")],
    t("Wie oft Pausen machen?")),
  K("pausen-dauer", "pause", "wie lange pause dauer pausenlänge reicht kurz genug zwei minuten how long break duration enough",
    t("Wie lang eine Pause sein sollte"),
    [t("Zwei bis fünf Minuten reichen, um das Sitzen wirksam zu unterbrechen."), t("Wichtiger als die Länge ist, dass du es regelmäßig machst."), t("Hast du mehr Zeit, sind zehn Minuten mit Kräftigung eine gute Ergänzung.")],
    t("Wie lange Pause machen?")),
  K("sitzen-gesundheit", "pause", "langes sitzen ungesund schädlich risiko gefährlich sitzen gesundheit bewegungsmangel sitting sedentary unhealthy",
    t("Langes Sitzen und Gesundheit"),
    [t("Viel ununterbrochenes Sitzen gilt als eigener Risikofaktor für Herz, Kreislauf und Stoffwechsel."), t("Regelmäßiges Unterbrechen hilft, auch wenn du sonst Sport treibst."), t("Ziel ist nicht perfektes Sitzen, sondern häufiger Wechsel.")],
    t("Ist langes Sitzen ungesund?")),
  K("augen", "pause", "augen 20 20 20 regel zwanzig blickpause bildschirm müde augen trockene augen blinzeln sehen eyes eye strain screen rule",
    t("Augenpause: die 20-20-20-Regel"),
    [t("Alle 20 Minuten für 20 Sekunden in etwa sechs Meter Entfernung schauen."), t("Bewusst blinzeln – am Bildschirm blinzeln wir seltener."), t("Bildschirm etwa eine Armlänge entfernt, Oberkante auf oder knapp unter Augenhöhe.")],
    t("Was ist die 20-20-20-Regel?"), { note: t("Bei anhaltenden Augenbeschwerden lass dich augenärztlich beraten."), health: true }),
  K("stehen-sitzen", "pause", "stehen stehschreibtisch höhenverstellbar steharbeitsplatz besser als sitzen standing desk stand",
    t("Stehen oder Sitzen?"),
    [t("Abwechslung zählt: Sitzen, Stehen und Gehen im Wechsel."), t("Stundenlanges Stehen belastet Beine und Rücken ebenfalls."), t("Ein guter Richtwert ist, die Haltung alle 30 bis 60 Minuten zu wechseln.")],
    t("Ist Stehen besser?")),
  K("sitzhaltung", "pause", "haltung sitzhaltung richtig sitzen ergonomie ergonomisch stuhl aufrecht krumm posture sitting position correct",
    t("Gute Sitzhaltung"),
    [t("Füße flach auf dem Boden, Knie etwa auf Hüfthöhe."), t("Unterarme locker auf dem Tisch, Schultern entspannt."), t("Die beste Haltung ist die nächste – wechsle sie oft.")],
    t("Wie sitze ich richtig?")),
  K("arbeitsplatz", "pause", "monitor bildschirm höhe abstand tastatur maus laptop arbeitsplatz einrichten einstellen desk setup screen keyboard mouse",
    t("Arbeitsplatz einstellen"),
    [t("Bildschirmoberkante auf oder knapp unter Augenhöhe, Abstand etwa eine Armlänge."), t("Tastatur und Maus nah am Körper, Ellbogen etwa im rechten Winkel."), t("Am Laptop helfen eine externe Tastatur und ein Ständer.")],
    t("Monitor richtig einstellen?")),
  K("nacken", "gesundheit", "nacken verspannung verspannt nackenverspannung steifer nacken hals was hilft dem nacken neck tension stiff neck tight",
    t("Nackenverspannung im Büro"),
    [t("Kreise regelmäßig die Schultern und bewege den Kopf sanft."), t("Bildschirm auf Augenhöhe, damit der Kopf nicht nach vorn wandert."), t("Kinn-Rückzug und Schulterblätter zusammenführen sind gute Kurzübungen.")],
    t("Was hilft dem Nacken?"), { health: true }),
  K("mittagstief", "pause", "mittagstief nach dem essen nachmittag schläfrig energie loch after lunch dip afternoon slump",
    t("Mittagstief"),
    [t("Ein paar Minuten zügige Bewegung oder Treppensteigen machen wacher."), t("Tageslicht und frische Luft helfen zusätzlich."), t("Ein leichteres Mittagessen und genug Trinken beugen vor.")],
    t("Was hilft beim Mittagstief?")),
  K("stress", "gesundheit", "stress entspannen entspannung beruhigen runterkommen anspannung atmung atemübung box atmung relax calm breathing breathe",
    t("Kurz runterkommen"),
    [t("Länger aus- als einatmen beruhigt, etwa vier Sekunden ein und sechs aus."), t("Box-Atmung: vier Sekunden ein, halten, aus und wieder halten."), t("Auch kurze, lockere Bewegung baut Anspannung ab.")],
    t("Was hilft gegen Stress?")),
  K("konzentration", "pause", "konzentration fokus konzentrieren aufmerksamkeit produktiv produktivität denken focus concentration productivity",
    t("Bewegung und Konzentration"),
    [t("Kurze Bewegungspausen können Aufmerksamkeit und Wohlbefinden unterstützen."), t("Zwei bis fünf Minuten genügen, danach geht es oft fokussierter weiter."), t("Tageslicht, Trinken und ein Blick in die Ferne helfen zusätzlich.")],
    t("Hilft Bewegung beim Fokus?")),
  K("meeting", "pause", "meeting unauffällig diskret videocall call bewegen im sitzen ohne aufstehen discreet in a meeting while seated",
    t("Bewegen im Meeting"),
    [t("Im Sitzen geht viel unauffällig: Schultern tief ziehen, Bauch anspannen, Füße wippen."), t("Sag „diskret“ oder „unauffällig“, dann plane ich nur solche Übungen."), t("Die Kurzwahl „Diskret · 2 Min“ startet sofort eine solche Pause.")],
    t("Bewegen im Meeting?")),
  K("schritte", "pause", "schritte schritt 10000 zehntausend gehen spazieren spaziergang steps walking walk",
    t("Schritte und Gehen"),
    [t("Mehr Schritte hängen mit besserer Gesundheit zusammen – auch unterhalb von 10 000."), t("Jeder zusätzliche Gang zählt, Treppe statt Aufzug ist ein einfacher Anfang."), t("Ein Spaziergang nach dem Essen ist eine gute Gewohnheit.")],
    t("Wie viele Schritte am Tag?")),
  K("who", "training", "wie viel bewegung pro woche empfehlung who richtlinie minuten pro woche aktiv how much exercise per week guidelines recommendation",
    t("Wie viel Bewegung pro Woche?"),
    [t("Die WHO empfiehlt Erwachsenen 150 bis 300 Minuten moderate oder 75 bis 150 Minuten intensive Bewegung pro Woche."), t("Dazu an mindestens zwei Tagen Kräftigung der großen Muskelgruppen."), t("Weniger Sitzen bringt zusätzlich etwas.")],
    t("Wie viel Bewegung pro Woche?")),
  K("gewohnheit", "pause", "dranbleiben motivation gewohnheit routine durchhalten disziplin keine lust habit motivation keep going",
    t("Dranbleiben"),
    [t("Kopple Pausen an feste Anker, etwa nach jedem Meeting."), t("Kleine Ziele schaffen Serien – zwei Minuten zählen."), t("Erinnerungen und das Wochenziel helfen beim Durchhalten.")],
    t("Wie bleibe ich dran?")),

  /* ───────── Training ───────── */
  K("aufwaermen", "training", "aufwärmen aufwaermen aufwärmprogramm einwärmen vor dem training warm up warmup",
    t("Richtig aufwärmen"),
    [t("Fünf bis zehn Minuten locker in Gang kommen, dann die Gelenke dynamisch mobilisieren."), t("Vor schweren Sätzen ein bis drei leichtere Aufwärmsätze der ersten Übung."), t("Im Studio plant Kineo das Aufwärmen automatisch ein.")],
    t("Wie wärme ich mich auf?")),
  K("cooldown", "training", "cool down cooldown abwärmen auslaufen ausklingen nach dem training",
    t("Cool-down"),
    [t("Ein paar Minuten locker ausklingen ist angenehm, aber kein Muss."), t("Gegen Muskelkater hilft Auslaufen laut Studien kaum."), t("Ruhiges Atmen und leichtes Dehnen helfen beim Umschalten.")],
    t("Brauche ich ein Cool-down?")),
  K("dehnen-vorher", "training", "statisch dehnen vor dem krafttraining vorher dehnen kraftverlust sinnvoll static stretching before lifting workout",
    t("Statisch dehnen vor dem Krafttraining?"),
    [t("Langes statisches Dehnen von mehr als etwa 60 Sekunden pro Muskel direkt vorher kann die Kraft kurzzeitig etwas senken."), t("Kurzes Dehnen oder dynamisches Mobilisieren ist unproblematisch."), t("Längeres statisches Dehnen passt gut nach dem Training oder zu einer anderen Zeit.")],
    t("Vorher dehnen – sinnvoll?")),
  K("dehnen", "training", "dehnen dehnung stretching beweglichkeit was bringt dehnen flexibel flexibility stretch verletzung vorbeugen",
    t("Was Dehnen bringt"),
    [t("Regelmäßiges Dehnen verbessert die Beweglichkeit."), t("Etwa 30 Sekunden pro Position, mehrmals pro Woche, ist ein guter Richtwert."), t("Verletzungen beugt Dehnen allein kaum vor – Aufwärmen und Kräftigung zählen mehr.")],
    t("Was bringt Dehnen?")),
  K("muskelkater", "gesundheit", "muskelkater doms soreness sore muscles kater was tun gegen muskelkater nach dem training",
    t("Muskelkater"),
    [t("Muskelkater entsteht nach ungewohnter Belastung und klingt meist nach zwei bis vier Tagen ab."), t("Leichte Bewegung ist in Ordnung, schwere Belastung derselben Muskeln besser verschieben."), t("Er ist kein Maß für ein gutes Training.")],
    t("Was hilft bei Muskelkater?"), { note: t("Sehr starke Schmerzen, Schwellung oder dunkler Urin gehören sofort ärztlich abgeklärt."), health: true }),
  K("satzpause", "training", "satzpause pause zwischen sätzen den sätzen pausenzeit erholung zwischen sätzen rest between sets rest time",
    t("Pause zwischen Sätzen"),
    [t("Kraft mit schweren Gewichten: etwa zwei bis fünf Minuten."), t("Muskelaufbau: etwa ein bis drei Minuten."), t("Kraftausdauer und Zirkel: etwa 30 bis 90 Sekunden.")],
    t("Wie lange Satzpause?")),
  K("saetze-wdh", "training", "wie viele sätze wiederholungen wiederholung wdh reps sets how many reps satz anzahl sollte machen",
    t("Sätze und Wiederholungen"),
    [t("Kraft: drei bis fünf Sätze mit eins bis sechs Wiederholungen."), t("Muskelaufbau: drei bis vier Sätze mit etwa sechs bis 15 Wiederholungen."), t("Kraftausdauer: zwei bis drei Sätze mit 15 oder mehr Wiederholungen.")],
    t("Wie viele Wiederholungen?")),
  K("volumen", "training", "sätze pro woche pro muskel volumen trainingsvolumen wöchentlich weekly volume sets per muscle per week",
    t("Sätze pro Muskel und Woche"),
    [t("Für Muskelaufbau gelten etwa 10 bis 20 harte Sätze pro Muskel und Woche als Richtwert."), t("Einsteiger kommen mit weniger aus, etwa sechs bis zehn."), t("Kineo zeigt dir die Sätze pro Muskel im Studio-Fortschritt.")],
    t("Wie viele Sätze pro Woche?")),
  K("frequenz", "training", "wie oft trainieren pro woche muskel frequenz trainingshäufigkeit mal pro woche how often train per week frequency",
    t("Wie oft trainieren?"),
    [t("Zwei Einheiten pro Muskel und Woche sind ein guter Richtwert."), t("Bei gleichem Gesamtumfang ist die Verteilung zweitrangig – wähle, was in deinen Alltag passt."), t("Für Einsteiger reichen zwei bis drei Ganzkörper-Einheiten pro Woche.")],
    t("Wie oft soll ich trainieren?")),
  K("rir", "training", "rir reps in reserve wiederholungen in reserve reserve was bedeutet rir",
    t("RIR – Wiederholungen in Reserve"),
    [t("RIR gibt an, wie viele Wiederholungen du noch geschafft hättest."), t("Für die meisten Sätze sind ein bis drei Wiederholungen in Reserve ideal."), t("Kineo nutzt deine RIR-Angaben, um die nächsten Gewichte anzupassen.")],
    t("Was bedeutet RIR?")),
  K("rpe", "training", "rpe rate of perceived exertion gefühlte anstrengung skala borg",
    t("RPE – gefühlte Anstrengung"),
    [t("RPE ist die gefühlte Anstrengung auf einer Skala von 1 bis 10."), t("RPE 8 entspricht ungefähr zwei Wiederholungen in Reserve."), t("Nach jeder Studio-Einheit kannst du dein RPE eintragen.")],
    t("Was ist RPE?")),
  K("progression", "training", "progressive überlastung progression steigern steigerung mehr gewicht gewicht erhöhen wann progressive overload increase weight",
    t("Progressive Überlastung"),
    [t("Steigere den Reiz schrittweise: mehr Gewicht, mehr Wiederholungen oder mehr Sätze."), t("Erst das obere Ende des Wiederholungsbereichs erreichen, dann das Gewicht erhöhen."), t("Kleine Schritte von 1 bis 2,5 kg reichen meist.")],
    t("Wann Gewicht erhöhen?")),
  K("deload", "training", "deload entlastungswoche entlastung leichte woche erholungswoche deload week",
    t("Deload – Entlastungswoche"),
    [t("Eine leichtere Woche mit weniger Sätzen oder Gewicht, damit sich der Körper erholt."), t("Typisch alle vier bis acht Wochen oder wenn Leistung und Motivation sinken."), t("In Trainingsblöcken plant Kineo die Entlastungswoche automatisch ein.")],
    t("Was ist ein Deload?")),
  K("supersatz", "training", "supersatz supersätze superset supersets trisatz tri satz tri set giant set zwei übungen hintereinander",
    t("Supersätze und Tri-Sätze"),
    [t("Bei einem Supersatz machst du zwei Übungen direkt hintereinander und erst dann Pause."), t("Das spart Zeit, besonders mit gegensätzlichen Muskeln wie Drücken und Ziehen."), t("Ein Tri-Satz verbindet drei Übungen auf dieselbe Weise.")],
    t("Was ist ein Supersatz?")),
  K("hiit", "training", "hiit intervall intervalltraining intervalle hochintensiv high intensity interval training",
    t("HIIT"),
    [t("Kurze, sehr intensive Belastungen wechseln sich mit Pausen ab."), t("Ein bis drei Einheiten pro Woche reichen, dazwischen gut erholen."), t("Nicht bei Schwindel, Herzproblemen oder ohne Freigabe nach einer Krankheit.")],
    t("Was ist HIIT?"), { health: true }),
  K("tabata", "training", "tabata acht runden 20 10 sekunden vier minuten protokoll",
    t("Tabata"),
    [t("Acht Runden mit 20 Sekunden Vollgas und 10 Sekunden Pause – vier Minuten."), t("Sehr fordernd, deshalb vorher gut aufwärmen."), t("Für Einsteiger eignen sich ruhigere Intervalle besser.")],
    t("Was ist Tabata?")),
  K("einsteiger", "training", "anfänger einsteiger anfangen beginnen einstieg krafttraining wie fange ich an neu im studio beginner start lifting",
    t("Einstieg ins Krafttraining"),
    [t("Zwei bis drei Ganzkörper-Einheiten pro Woche mit Grundübungen sind ein guter Start."), t("Saubere Technik geht vor Gewicht, lass lieber zwei bis drei Wiederholungen in Reserve."), t("Steigere dich langsam – die ersten Wochen sind zum Lernen da.")],
    t("Wie fange ich an?")),
  K("atmung-kraft", "training", "atmung atmen beim krafttraining heben bracing pressatmung luft anhalten breathing lifting brace valsalva wie atme ich",
    t("Atmung beim Krafttraining"),
    [t("Vor der schweren Phase einatmen und den Rumpf fest anspannen."), t("Während oder nach der Anstrengung kontrolliert ausatmen."), t("Bei Bluthochdruck oder Herzproblemen keine Pressatmung – lieber gleichmäßig weiteratmen.")],
    t("Wie atme ich beim Heben?"), { health: true }),
  K("schlaf", "gesundheit", "schlaf schlafen erholung regeneration schlecht geschlafen sleep recovery",
    t("Schlaf und Erholung"),
    [t("Fortschritt entsteht in der Erholung, Schlaf ist dafür zentral."), t("Sieben bis neun Stunden pro Nacht sind für Erwachsene ein guter Richtwert."), t("Nach einer schlechten Nacht lieber lockerer trainieren.")],
    t("Wie wichtig ist Schlaf?")),
  K("ruhetage", "training", "ruhetag ruhetage jeden tag trainieren täglich übertraining overtraining rest day daily",
    t("Ruhetage"),
    [t("Dieselben Muskeln brauchen nach hartem Training meist ein bis zwei Tage Erholung."), t("Lockere Bewegung und Bewegungspausen gehen jeden Tag."), t("Dauerhafte Müdigkeit und sinkende Leistung zeigen, dass Erholung fehlt.")],
    t("Brauche ich Ruhetage?")),
  K("trinken", "gesundheit", "trinken wasser flüssigkeit wie viel trinken durst hydration water drink",
    t("Trinken"),
    [t("Trink über den Tag verteilt regelmäßig, beim Training je nach Schweiß etwas mehr."), t("Heller Urin ist ein einfaches Zeichen für genug Flüssigkeit."), t("Wasser oder ungesüßter Tee reichen in aller Regel.")],
    t("Wie viel soll ich trinken?"), { note: t("Bei Herz- oder Nierenerkrankungen gelten die Vorgaben deiner Ärztin oder deines Arztes."), health: true }),
  K("protein", "gesundheit", "protein eiweiß eiweiss wie viel protein ernährung essen proteinshake nutrition",
    t("Protein – Grundlagen"),
    [t("Für Krafttraining gelten etwa 1,2 bis 2 g Protein pro kg Körpergewicht und Tag als üblicher Richtwert."), t("Verteilt auf mehrere Mahlzeiten lässt sich das gut erreichen."), t("Eine ausgewogene Ernährung ist wichtiger als Pulver.")],
    t("Wie viel Protein am Tag?"), { note: t("Bei Nierenerkrankungen oder besonderen Ernährungsfragen lass dich ärztlich oder in einer Ernährungsberatung beraten."), health: true }),
  K("schmerz-anstrengung", "gesundheit", "schmerz anstrengung brennen normal stopp aufhören wann aufhören warnsignal stechen pain effort when to stop warning sign",
    t("Anstrengung oder Warnsignal"),
    [t("Brennen im Muskel und Anstrengung sind normal, stechender oder einschießender Schmerz nicht."), t("Hör sofort auf bei Gelenkschmerz, Taubheit, Kribbeln, Schwindel, Atemnot oder Brustschmerz."), t("Wird ein Schmerz nach dem Training stärker, lass ihn ärztlich abklären.")],
    t("Wann soll ich aufhören?"), { health: true }),
  K("ruecken", "gesundheit", "rücken rückenschmerzen rückenbeschwerden rückenprobleme kreuz lws training mit rücken back pain back problems",
    t("Training bei Rückenbeschwerden"),
    [t("Bei unspezifischen Rückenbeschwerden ist sanfte Bewegung meist besser als Schonung."), t("Bleib im schmerzfreien Bereich und meide Rumpfbeugen unter Last vorerst."), t("Sag „Rücken schonen“, dann plane ich passend.")],
    t("Was tun bei Rückenproblemen?"), { health: true }),
  K("knie", "gesundheit", "knie knieschmerzen kniebeschwerden knieprobleme training mit knie knee pain knees problems",
    t("Training bei Kniebeschwerden"),
    [t("Kontrollierte Bewegung im schmerzfreien Bereich ist meist gut verträglich."), t("Tiefe Beugung unter Last, Sprünge und schnelle Richtungswechsel vorerst weglassen."), t("Sag „Knie schonen“, dann plane ich passend.")],
    t("Was tun bei Knieproblemen?"), { health: true }),
  K("schulter", "gesundheit", "schulter schulterschmerzen schulterbeschwerden schulterprobleme überkopf shoulder pain problems overhead",
    t("Training bei Schulterbeschwerden"),
    [t("Überkopf-Übungen und hohe Lasten vorerst meiden."), t("Sanfte Mobilisation und Kräftigung der Schulterblattmuskeln sind oft gut verträglich."), t("Sag „Schulter schonen“, dann plane ich passend.")],
    t("Schulterprobleme – was tun?"), { health: true }),
  K("handgelenk", "gesundheit", "handgelenk handgelenke handgelenkschmerzen tippen maus mausarm stützen wrist wrists typing",
    t("Handgelenke schonen"),
    [t("Stütz dich auf Fäuste oder Griffe statt auf die flache Hand."), t("Dehne die Unterarme regelmäßig, besonders bei viel Tippen."), t("Sag „Handgelenke schonen“, dann plane ich ohne Stütz auf den Händen.")],
    t("Wie schone ich Handgelenke?"), { health: true }),
  K("gelenke-knacken", "gesundheit", "knacken knackt knacksen gelenke gelenkgeräusche knackende gelenke cracking joints popping",
    t("Knackende Gelenke"),
    [t("Gelenkgeräusche ohne Schmerz sind meist harmlos."), t("Schmerz, Schwellung oder Blockieren dagegen ärztlich abklären lassen.")],
    t("Ist Knacken schlimm?"), { health: true }),
  K("muskelaufbau-dauer", "training", "wie lange dauert muskelaufbau wie schnell muskeln aufbauen sichtbar ergebnisse wachsen how long build muscle results",
    t("Wie schnell wachsen Muskeln?"),
    [t("Sichtbare Veränderungen brauchen meist einige Wochen bis Monate."), t("Kraft steigt am Anfang schneller als die Muskelmasse."), t("Regelmäßigkeit, Steigerung, Schlaf und genug Protein sind die wichtigsten Hebel.")],
    t("Wie schnell wachsen Muskeln?")),
  K("abnehmen", "gesundheit", "abnehmen gewicht verlieren fett verbrennen kalorien fettabbau diät lose weight fat loss",
    t("Abnehmen und Training"),
    [t("Abnehmen entsteht vor allem über die Ernährung, Training hilft, Muskeln zu erhalten."), t("Krafttraining plus viel Alltagsbewegung ist eine gute Kombination."), t("Kleine, dauerhafte Änderungen wirken besser als strenge Diäten.")],
    t("Abnehmen mit Training?"), { note: t("Bei starkem Übergewicht oder Vorerkrankungen lass dich ärztlich beraten."), health: true }),
  K("bauchfett", "training", "bauchfett sixpack six pack bauch fett gezielt abnehmen bauchmuskeln sichtbar spot reduction",
    t("Gezielt am Bauch abnehmen?"),
    [t("Gezielter Fettabbau an einer Körperstelle funktioniert nicht."), t("Bauchtraining stärkt die Muskeln, sichtbar werden sie über weniger Körperfett."), t("Im Studio plant Kineo auch eigene Sixpack-Einheiten für den Rumpf.")],
    t("Wie bekomme ich ein Sixpack?")),
  K("kraft-cardio", "training", "kraft und ausdauer kombinieren cardio laufen reihenfolge erst kraft oder cardio interferenz concurrent training order",
    t("Kraft und Ausdauer kombinieren"),
    [t("Beides lässt sich gut kombinieren und ergänzt sich."), t("Hat Kraft Vorrang, lege schwere Einheiten nicht direkt hinter hartes Ausdauertraining."), t("Lockeres Cardio nach dem Krafttraining ist unproblematisch.")],
    t("Erst Kraft oder Cardio?")),
  K("1rm", "training", "1rm one rep max maximalkraft maximalgewicht epley formel schätzen einmal wiederholung was ist",
    t("1RM – Maximalkraft"),
    [t("Das 1RM ist das Gewicht, das du genau einmal sauber bewegen kannst."), t("Kineo schätzt es aus deinen Sätzen mit der Epley-Formel: Gewicht mal (1 + Wiederholungen / 30)."), t("Eine Schätzung ist sicherer als ein echter Maximalversuch.")],
    t("Was ist das 1RM?")),
  K("plateau", "training", "plateau stagnation stagniere stillstand keine fortschritte komme nicht weiter stuck no progress",
    t("Wenn es nicht weitergeht"),
    [t("Prüfe Schlaf, Ernährung und ob du dich wirklich schrittweise steigerst."), t("Wechsle den Wiederholungsbereich oder die Übungsvariante."), t("Manchmal hilft eine Entlastungswoche, danach geht es oft weiter.")],
    t("Warum stagniere ich?")),
  K("maschinen", "training", "maschinen freie gewichte langhantel kurzhantel hanteln oder maschinen was ist besser machines free weights",
    t("Maschinen oder freie Gewichte?"),
    [t("Beides baut wirksam Muskeln auf."), t("Maschinen sind leichter zu lernen, freie Gewichte fordern mehr Stabilität."), t("Eine Mischung ist für die meisten ideal.")],
    t("Maschinen oder Hanteln?")),
  K("mobility", "training", "mobility mobilität mobilisation beweglichkeit gelenke was ist mobility mobilisieren",
    t("Mobility"),
    [t("Mobility heißt, Gelenke aktiv und kontrolliert durch ihren Bewegungsumfang zu führen."), t("Kurz und regelmäßig wirkt besser als selten und lang."), t("Sag „Mobility“ oder „lockern“, dann plane ich eine passende Pause.")],
    t("Was ist Mobility?")),
  K("kraft-warum", "training", "warum krafttraining wozu kraft vorteile nutzen gesund alter knochen why strength training benefits",
    t("Warum Krafttraining?"),
    [t("Kraft unterstützt Knochen, Gelenke, Stoffwechsel und Alltag – in jedem Alter."), t("Schon zwei kurze Einheiten pro Woche bringen viel."), t("Auch Kräftigung im Büro mit dem eigenen Körpergewicht zählt.")],
    t("Warum Krafttraining?")),
  K("split", "training", "ganzkörper oder split oberkörper unterkörper aufteilung push pull trainingsplan full body split routine",
    t("Ganzkörper oder Split?"),
    [t("Bei zwei bis drei Einheiten pro Woche ist Ganzkörper meist am effizientesten."), t("Ab vier Einheiten lohnt sich ein Split, etwa Oberkörper und Unterkörper."), t("Kineo wählt den Fokus anhand deiner letzten Einheiten automatisch.")],
    t("Ganzkörper oder Split?")),

  /* ───────── So funktioniert Kineo ───────── */
  K("buero-studio", "app", "unterschied büro studio bereiche bereich modus was ist der unterschied office gym difference modes",
    t("Büro und Studio"),
    [t("Büro: kurze Bewegungspausen von zwei bis 20 Minuten am Arbeitsplatz."), t("Studio: Workouts mit Sätzen, Gewichten und Pausen-Timer."), t("Wechseln kannst du oben im Umschalter oder mit „ins Studio“.")],
    t("Unterschied Büro und Studio?")),
  K("saetze-eintragen", "app", "sätze eintragen loggen protokollieren gewicht eintragen abhaken wie trage ich log sets record",
    t("Sätze eintragen"),
    [t("Im Studio-Player trägst du Gewicht und Wiederholungen ein und hakst den Satz ab."), t("Optional gibst du die Reserve (RIR) an, daraus passt Kineo die nächsten Gewichte an."), t("Alles landet automatisch im Verlauf.")],
    t("Wie trage ich Sätze ein?")),
  K("pausentimer", "app", "pausentimer pausen timer satzpause plus minus 15 sekunden verlängern verkürzen rest timer",
    t("Pausen-Timer"),
    [t("Nach jedem abgehakten Satz startet der Pausen-Timer automatisch."), t("Mit −15 und +15 passt du die Pause um je 15 Sekunden an."), t("Kurz vor Ende kündigt Kineo den nächsten Satz an.")],
    t("Wie geht der Pausen-Timer?")),
  K("sprachsteuerung", "app", "sprachsteuerung sprachbefehle sprechen mikrofon befehle sagen voice control commands microphone",
    t("Sprachsteuerung"),
    [t("Tippe hier auf das Mikrofon und sprich deine Frage."), t("Im Studio-Player verstehe ich Befehle wie „fertig“, „weiter“, „Pause“, „leichter“ oder „mehr Zeit“."), t("Die Spracherkennung übernimmt dein Browser, je nach Browser auch über dessen Online-Dienst.")],
    t("Wie geht Sprachsteuerung?")),
  K("spotify", "app", "spotify ducking ansagen musik wird leiser während ansagen absenken music volume duck",
    t("Musik und Ansagen"),
    [t("Während Ansagen senkt Kineo deine Musik kurz ab und hebt sie danach wieder an."), t("Mit verbundenem Spotify geschieht das direkt über Spotify."), t("In den Stimm-Einstellungen kannst du das abschalten.")],
    t("Wie geht das mit Spotify?")),
  K("daten", "app", "daten gespeichert speicher wo lokal gerät browser cloud synchronisieren sync onedrive data stored where",
    t("Wo liegen meine Daten?"),
    [t("Deine Daten liegen lokal in diesem Browser auf deinem Gerät."), t("Mit Microsoft-Konto kannst du sie optional in deiner eigenen OneDrive synchronisieren."), t("Ein Wechsel von Browser oder Gerät nimmt lokale Daten nicht automatisch mit.")],
    t("Wo sind meine Daten?")),
  K("datenschutz", "app", "datenschutz privatsphäre dsgvo daten weitergeben dritte tracking sicher privacy",
    t("Datenschutz"),
    [t("Frag Kineo verarbeitet deine Eingaben nur auf diesem Gerät, ohne Sprachmodell und ohne eigenen Server."), t("Synchronisiert wird nur, wenn du es einschaltest, und nur in deine eigene OneDrive."), t("Details findest du unter Datenschutz & Impressum.")],
    t("Was ist mit Datenschutz?")),
  K("stimme", "app", "stimme untertitel ändern einstellen ansagen vorlesen sprachausgabe sprecher captions voice settings change",
    t("Stimme und Untertitel"),
    [t("Sag einfach „Stimme aus“, „Stimme an“ oder „Untertitel an“."), t("Untertitel zeigen jede Ansage als Text und sind standardmäßig aus."), t("Feinere Einstellungen findest du in den Stimm-Einstellungen.")],
    t("Wie ändere ich die Stimme?")),
  K("wochenziel", "app", "wochenziel ziel pro woche pausenziel weekly goal wie funktioniert",
    t("Wochenziel"),
    [t("Das Wochenziel zählt deine abgeschlossenen Bewegungspausen pro Woche."), t("Ändern kannst du es mit „Wochenziel auf 10“ oder im Profil."), t("Die Woche beginnt am Montag.")],
    t("Wie geht das Wochenziel?")),
  K("serie", "app", "serie streak arbeitstage in folge wochenende unterbrechen wie zählt die serie",
    t("Die Serie"),
    [t("Die Serie zählt Arbeitstage in Folge mit mindestens einer abgeschlossenen Pause."), t("Wochenenden unterbrechen sie nicht."), t("Heute zählt erst als Lücke, wenn der Tag ohne Pause vorbei ist.")],
    t("Wie zählt die Serie?")),
  K("programme", "app", "programme programm mehrwöchig phasen rücken mobil fit am schreibtisch program programs",
    t("Programme"),
    [t("Programme sind mehrwöchige Pläne mit Phasen, etwa „Rücken mobil“ oder „Nacken & Schultern stärken“."), t("Kineo schlägt dir dann jeden Tag die passende Einheit vor."), t("Du findest sie auf der Startseite „Heute“.")],
    t("Was sind Programme?")),
  K("spiele", "app", "spiele spiel kartenspiel karten würfel glücksrad death by deck game games dice cards",
    t("Trainingsspiele"),
    [t("Kartenspiel: Jede Farbe steht für eine Übung, der Kartenwert für die Wiederholungen."), t("Würfel und Glücksrad wählen Übungen und Mengen per Zufall."), t("Bei „Death by …“ kommt jede Minute eine Wiederholung dazu, bis du nicht mehr mitkommst.")],
    t("Welche Spiele gibt es?")),
  K("erinnerungen", "app", "erinnerung erinnerungen erinnern reminder reminders benachrichtigung intervall zeiten wie erinnert notification",
    t("Erinnerungen"),
    [t("Kineo erinnert dich zu festen Zeiten oder in festem Abstand an Pausen."), t("Sag zum Beispiel „Erinnerungen alle 60 Minuten“ oder „Erinnerungen aus“."), t("Mit Outlook-Kalender schlägt Kineo Pausen in freien Lücken vor.")],
    t("Wie gehen Erinnerungen?")),
  K("kalender", "app", "kalender outlook termine eintragen kalender verbinden freie lücken calendar appointments",
    t("Kalender"),
    [t("Mit verbundenem Outlook-Kalender findet Kineo freie Lücken für Pausen."), t("Pausen und Studio-Termine lassen sich als Termin eintragen."), t("Ohne Kalender planst du Zeiten im Bereich Planen selbst.")],
    t("Geht das mit Outlook?")),
  K("frag-kineo", "app", "wie verstehst du mich wie erkennst du woher weißt du regelbasiert regeln schlüsselwörter how do you understand rules",
    t("So arbeitet Frag Kineo"),
    [t("Ich bin ein regelbasierter Assistent und laufe lokal auf deinem Gerät, ohne Sprachmodell."), t("Ich erkenne Absichten an Schlüsselwörtern, auch mit Tippfehlern, und nutze die Generatoren und Daten der App."), t("Was ich mir merke, bleibt auf diesem Gerät.")],
    t("Wie verstehst du mich?")),
  K("tagesform", "app", "tagesform readiness bereitschaft check schlaf muskeln kopf energie abfragen",
    t("Tagesform"),
    [t("Vor dem Studio-Training kannst du Schlaf, Muskeln, Kopf und Energie angeben."), t("Bei niedriger Tagesform plant Kineo weniger Sätze und mehr Reserve."), t("So trainierst du passend zu deinem Tag.")],
    t("Was ist die Tagesform?")),
  K("bloecke", "app", "trainingsblock block blöcke periodisierung phasen mesozyklus periodization",
    t("Trainingsblöcke"),
    [t("Ein Block dauert vier bis sechs Wochen mit steigender Belastung."), t("Am Ende steht eine leichtere Woche zur Erholung."), t("Kineo passt Sätze und Reserve automatisch an die Blockwoche an.")],
    t("Was ist ein Trainingsblock?")),
  K("coach", "app", "coach empfehlungen auswertung was macht der coach coaching tipps",
    t("Der Studio-Coach"),
    [t("Der Coach wertet deine Studio-Einheiten aus."), t("Er gibt Empfehlungen zu Häufigkeit, Umfang, Balance und Erholung."), t("Du findest ihn im Studio unter Plan.")],
    t("Was macht der Coach?")),
  K("leistungscheck", "app", "leistungscheck leistungs check fitnesstest test assessment normwerte",
    t("Leistungs-Check"),
    [t("Kurze Tests zeigen deinen aktuellen Stand und deinen Fortschritt."), t("Wiederhole sie alle paar Wochen unter gleichen Bedingungen."), t("Kineo erinnert dich, wenn ein neuer Check fällig ist.")],
    t("Was ist der Leistungs-Check?")),
];

/* ───────── Suche ───────── */

const KB_STOP = new Set([
  "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer", "eines", "ich", "du", "er", "sie", "es", "wir", "mir", "mich", "dir", "dich", "mein", "meine", "meinen", "meiner",
  "und", "oder", "aber", "auch", "nur", "noch", "schon", "mal", "bitte", "ist", "sind", "bin", "war", "wird", "werden", "soll", "sollte", "sollen", "kann", "koennen", "muss", "darf", "habe", "hab", "hat", "haben",
  "was", "wie", "wo", "wann", "warum", "wieso", "weshalb", "welche", "welcher", "welches", "wer", "mit", "bei", "fuer", "von", "vom", "zu", "zum", "zur", "im", "in", "am", "an", "auf", "aus", "ueber", "um",
  "nicht", "kein", "keine", "so", "da", "denn", "dann", "man", "gibt", "geht", "tun", "mache", "machen", "sagen", "sag", "kineo", "frag", "hey", "hallo", "eigentlich", "genau", "gerade", "jetzt", "eigene",
  "erste", "ersten", "erstes", "zweite", "dritte", "letzte", "zeig", "zeige", "zeigen", "ihn", "ihm", "ihr", "uns", "okay", "ok", "ja", "nein", "gut", "neu", "andere", "anderen", "anderes", "mehr", "weniger",
  "oeffne", "starte", "starten", "los", "plane", "planen", "gib", "brauche", "will", "moechte", "danke", "heute", "gestern", "morgen", "diese", "dieser", "dieses", "meinem", "deine", "dein", "sehr", "viel", "viele",
  "the", "a", "an", "is", "are", "do", "does", "i", "you", "my", "me", "what", "how", "why", "when", "where", "which", "should", "can", "to", "of", "for", "with", "and", "or", "in", "on", "it", "about", "tell",
  "this", "that", "please", "now", "show", "open", "start", "first", "second", "last", "some", "any", "much", "many", "more", "good",
  "letztes", "letzten", "letzter", "zuletzt", "funktioniert", "funktionieren", "bedeutet", "heisst", "eigentlich", "richtig", "works", "work", "mean", "means",
  "gegen", "hilft", "helfen", "hilfe", "schlimm", "wenn", "dass", "ob", "etwas", "was", "help", "helps", "against", "bad",
  "tipp", "tipps", "tip", "tips", "ratschlag", "ratschlaege", "advice", "info", "infos", "information", "informationen",
]);
const SYN: Record<string, string> = {
  stretching: "dehnen", stretch: "dehnen", dehnung: "dehnen", dehnungen: "dehnen", warmup: "aufwaermen", aufwaermung: "aufwaermen", einwaermen: "aufwaermen",
  doms: "muskelkater", soreness: "muskelkater", sore: "muskelkater", eiweiss: "protein", eiweis: "protein", superset: "supersatz", supersets: "supersatz", supersaetze: "supersatz",
  reps: "wiederholungen", wdh: "wiederholungen", repetitions: "wiederholungen", sets: "saetze", satz: "saetze", saetzen: "saetze", sleep: "schlaf", schlafen: "schlaf", water: "trinken", wasser: "trinken",
  drink: "trinken", hydration: "trinken", break: "pause", breaks: "pause", pausen: "pause", microbreak: "mikropause", microbreaks: "mikropause", eyes: "augen", eye: "augen", screen: "bildschirm",
  monitor: "bildschirm", posture: "haltung", neck: "nacken", back: "ruecken", knee: "knie", knees: "knie", shoulder: "schulter", shoulders: "schulter", wrist: "handgelenk", wrists: "handgelenk",
  handgelenke: "handgelenk", schultern: "schulter", steps: "schritte", walking: "gehen", deload: "deload", entlastungswoche: "deload", weight: "gewicht", gewichte: "gewicht", lifting: "krafttraining",
  strength: "kraft", muscle: "muskel", muskeln: "muskel", muscles: "muskel", interval: "intervall", intervalle: "intervall", reminder: "erinnerung", reminders: "erinnerung", erinnerungen: "erinnerung",
  calendar: "kalender", privacy: "datenschutz", data: "daten", voice: "stimme", captions: "untertitel", subtitles: "untertitel", games: "spiele", game: "spiele", spiel: "spiele", program: "programme",
  programs: "programme", programm: "programme", streak: "serie", goal: "ziel", weekly: "woche", week: "woche", stress: "stress", gestresst: "stress", stressed: "stress", relax: "entspannen",
  abnehmen: "abnehmen", headache: "kopfschmerz", cardio: "ausdauer", ausdauertraining: "ausdauer", focus: "konzentration", fokus: "konzentration", konzentrieren: "konzentration",
};

/** Leichtes Stemming (gleich für Index und Anfrage). */
const kstem = (w: string) => (w.length > 5 ? w.replace(/(ungen|ung|en|er|es|em|e|n|s)$/, "") : w.length > 4 ? w.replace(/(en|e|s)$/, "") : w);
const canon = (w: string) => kstem(SYN[w] ?? w);
const words = (s: string) => norm(s).split(" ").filter((w) => w.length >= 2 && !KB_STOP.has(w));

interface Doc { e: KbEntry; tf: Map<string, number>; strong: Set<string>; len: number; exact: Set<string> }
let INDEX: { docs: Doc[]; df: Map<string, number>; avg: number; vocab: string[] } | null = null;

function addField(tf: Map<string, number>, text: string, w: number, strong?: Set<string>) {
  for (const x of words(text)) { const c = canon(x); tf.set(c, (tf.get(c) ?? 0) + w); strong?.add(c); }
}

function index() {
  if (INDEX) return INDEX;
  // Die englische Tabelle kommt per dynamic import. Ist sie da, kommt ihr Text in den Index;
  // bis dahin (und ohne „en") sucht der Index nur die deutschen Quelltexte.
  const T = uiEnReady() ? uiEnTable() : {};
  const docs: Doc[] = KB.map((e) => {
    const tf = new Map<string, number>(), strong = new Set<string>();
    addField(tf, e.kw, 2, strong);
    addField(tf, e.title, 1.5, strong);
    addField(tf, e.chip, 1.5, strong);
    addField(tf, T[e.title] ?? "", 1.5, strong);
    addField(tf, T[e.chip] ?? "", 1.5, strong);
    e.bullets.forEach((b) => addField(tf, b, 0.3));
    const exact = new Set([norm(e.chip), norm(T[e.chip] ?? "")].filter(Boolean));
    return { e, tf, strong, len: [...tf.values()].reduce((a, b) => a + b, 0), exact };
  });
  const df = new Map<string, number>();
  docs.forEach((d) => d.tf.forEach((_, k) => df.set(k, (df.get(k) ?? 0) + 1)));
  INDEX = { docs, df, avg: docs.reduce((a, d) => a + d.len, 0) / docs.length, vocab: [...df.keys()] };
  return INDEX;
}

/** Kommt die englische Tabelle später an, wird der Index neu gebaut (englische Suchwörter). */
onUiEnLoaded(() => { INDEX = null; });

const DL_ROWS = [new Int32Array(64), new Int32Array(64), new Int32Array(64)];
/** Damerau-Levenshtein mit Abbruch über `max`. */
export function dlDist(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  const big = n + 1 > 64;
  let pp = big ? new Int32Array(n + 1) : DL_ROWS[0], p = big ? new Int32Array(n + 1) : DL_ROWS[1], c = big ? new Int32Array(n + 1) : DL_ROWS[2];
  for (let j = 0; j <= n; j++) { p[j] = j; pp[j] = 0; }
  for (let i = 1; i <= m; i++) {
    c[0] = i; let rowMin = i;
    for (let j = 1; j <= n; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
      if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, pp[j - 2] + 1);
      c[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const tmp = pp; pp = p; p = c; c = tmp;
  }
  return p[n];
}
/** Erlaubte Tippfehler: 1 bei 4–6 Zeichen, 2 ab 7 Zeichen. */
export const typoBudget = (w: string) => (w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0);

const RESOLVED = new Map<string, { terms: string[]; w: number }>();
/** Anfrage-Wort auf Index-Begriffe abbilden: exakt (Gewicht 1), Wortteile/Komposita (0,6) oder Tippfehler (0,7). */
function resolve(w: string, df: Map<string, number>, vocab: string[]): { terms: string[]; w: number } {
  const hit = RESOLVED.get(w);
  if (hit) return hit;
  const r = resolveUncached(w, df, vocab);
  if (RESOLVED.size > 2000) RESOLVED.clear();
  RESOLVED.set(w, r);
  return r;
}
function resolveUncached(w: string, df: Map<string, number>, vocab: string[]): { terms: string[]; w: number } {
  const c = canon(w);
  if (df.has(c)) return { terms: [c], w: 1 };
  if (df.has(w)) return { terms: [w], w: 1 };
  const parts = vocab.filter((v) => v.length >= 5 && w.length >= v.length + 4 && (w.startsWith(v) || w.endsWith(v)));
  if (parts.length) return { terms: parts.sort((a, b) => b.length - a.length).slice(0, 2), w: 0.6 };
  const budget = typoBudget(w);
  if (!budget) return { terms: [], w: 0 };
  let best: string | null = null, bd = budget + 1;
  for (const v of vocab) {
    if (v[0] !== w[0] && v[0] !== w[1]) continue;
    const d = dlDist(w, v, budget);
    if (d < bd || (d === bd && best && v < best)) { bd = d; best = v; }
  }
  return best && bd <= budget ? { terms: [best], w: 0.7 } : { terms: [], w: 0 };
}

export interface KbHit { entry: KbEntry; score: number; conf: number }

/**
 * BM25-Suche. `conf` (0–1) steigt mit dem Anteil der erkannten Anfragewörter (gewichtet nach Seltenheit und Trefferart),
 * mit der Aussagekraft der Treffer (seltene Begriffe in Stichwörtern/Titel zählen mehr als Wörter aus dem Fließtext)
 * und sinkt bei sehr kurzen Anfragen und knappem Abstand zum besten Treffer.
 */
export function kbSearch(text: string, limit = 3): KbHit[] {
  const { docs, df, avg, vocab } = index();
  const nq = norm(text);
  const q = words(text).filter((w) => w.length >= 3 || /^\d+$/.test(w));
  if (!q.length) return [];
  const N = docs.length, k1 = 1.2, b = 0.75;
  const idf = (term: string) => Math.log(1 + (N - (df.get(term) ?? 0) + 0.5) / ((df.get(term) ?? 0) + 0.5));
  const maxIdf = Math.log(1 + (N + 0.5) / 0.5);
  const res = q.map((w) => resolve(w, df, vocab));
  const qWeight = res.reduce((a, r) => a + (r.terms.length ? Math.max(...r.terms.map(idf)) : maxIdf * 0.6), 0);
  const lenF = q.length === 1 ? 0.72 : q.length === 2 ? 0.9 : 1;
  const scored = docs.map((d) => {
    let s = 0, hit = 0;
    res.forEach((r) => {
      let best = 0, bi = 0;
      for (const term of r.terms) {
        const f = d.tf.get(term);
        if (!f) continue;
        const v = idf(term) * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / avg));
        if (v > best) { best = v; bi = idf(term) * r.w * (d.strong.has(term) ? 1 : 0.4); }
      }
      s += best; hit += bi;
    });
    return { d, score: s, hit };
  }).filter((x) => x.score > 0).sort((a, b2) => b2.score - a.score);
  const top = scored[0]?.score ?? 0;
  return scored.slice(0, limit).map((x) => {
    if (x.d.exact.has(nq)) return { entry: x.d.e, score: x.score, conf: 0.95 };

    const cover = qWeight ? Math.min(1, x.hit / qWeight) : 0;
    const info = Math.min(1, x.hit / 3.5);
    const margin = top ? x.score / top : 0;
    const conf = Math.min(0.92, 0.08 + 0.85 * cover * info * lenF * margin);
    return { entry: x.d.e, score: x.score, conf };
  }).sort((a, b2) => b2.conf - a.conf || b2.score - a.score);
}

/** Übersetzte Antwort zu einem Eintrag. */
export function kbAnswer(e: KbEntry): { title: string; bullets: string[]; note?: string } {
  const note = e.note ? translate(e.note) : e.health ? translate(t("Allgemeine Information, keine Diagnose. Bei Beschwerden lass dich ärztlich oder physiotherapeutisch beraten.")) : undefined;
  return { title: translate(e.title), bullets: e.bullets.map((b) => translate(b)), note };
}
export const kbChip = (e: KbEntry) => translate(e.chip);
export const kbById = (id: string) => KB.find((e) => e.id === id);
