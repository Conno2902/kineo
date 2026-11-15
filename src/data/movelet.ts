// Movelet – Übungsbibliothek (Startbibliothek, 44 Typen) und regelbasierter Routinen-Generator.
// Alle sicherheitsrelevanten Entscheidungen sind deterministische Regeln (H1–H13 im Konzept).

export type Region =
  | "nacken" | "schultern" | "bws" | "ruecken" | "handgelenke"
  | "huefte" | "beine" | "sprunggelenke" | "ganzkoerper" | "entspannung";
export type Pos = "S" | "St" | "B";
export type Equip = "stuhl" | "tisch" | "wand" | "band" | "hantel" | "matte" | "rolle" | "ball" | "treppe" | "kettlebell" | "klimmzug" | "miniband";
export type Tag =
  | "kein_boden" | "nicht_knien" | "knie_schonen" | "kein_ueberkopf" | "schulter_schonen"
  | "handgelenke_schonen" | "kein_einbeinstand" | "keine_rumpfbeuge" | "nacken_sanft" | "keine_schnellen";
export type Role = "ein" | "haupt" | "aus";
export type Motion =
  | "march" | "calf" | "squat" | "shoulders" | "neck" | "twist" | "reach" | "sidebend"
  | "wrist" | "breathe" | "band" | "push" | "hip" | "ankle" | "stretch";

export interface Exercise {
  id: string; de: string; en: string;
  regions: Region[]; cat: string; pos: Pos[];
  req: Equip[]; lvl: 1 | 2 | 3; int: 1 | 2 | 3; risk: 0 | 1 | 2;
  ev: "E1" | "E2" | "E3"; roles: Role[]; secs: number; bilateral?: boolean;
  cue: string; steps: string[]; safety?: string; contra: Tag[];
  chair?: boolean; balance?: boolean; motion: Motion; anim: boolean;
  /** unauffällig im Sitzen, auch während Online-Meetings möglich */
  discreet?: boolean;
}

const E = (x: Exercise) => x;

export const EXERCISES: Exercise[] = [
  E({ id: "EX-001", de: "Kurze Gehpause", en: "Walking break", regions: ["ganzkoerper", "beine"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 1, int: 2, risk: 0, ev: "E1", roles: ["ein", "haupt"], secs: 60, cue: "Locker gehen, Arme schwingen mit.", steps: ["Aufstehen und ein paar Schritte gehen.", "Ruhig weiteratmen, Tempo angenehm.", "Zum Platz zurückkehren."], contra: [], motion: "march", anim: true }),
  E({ id: "EX-002", de: "Marschieren auf der Stelle", en: "Marching in place", regions: ["ganzkoerper", "huefte"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["ein", "haupt"], secs: 40, cue: "Knie locker anheben, Arme schwingen.", steps: ["Aufrecht stehen.", "Abwechselnd Knie leicht anheben.", "Arme gegengleich mitschwingen."], contra: ["keine_schnellen"], motion: "march", anim: true }),
  E({ id: "EX-003", de: "Wadenheben", en: "Calf raises", regions: ["sprunggelenke", "beine"], cat: "leichte Kräftigung", pos: ["St"], req: [], lvl: 1, int: 2, risk: 1, ev: "E1", roles: ["haupt"], secs: 30, cue: "Auf die Fußballen, oben kurz halten.", steps: ["Fingerspitzen an Tisch oder Wand.", "Auf die Fußballen heben.", "Langsam absenken."], contra: [], motion: "calf", anim: true }),
  E({ id: "EX-004", de: "Halbe Kniebeuge", en: "Half squat", regions: ["beine", "huefte"], cat: "leichte Kräftigung", pos: ["St"], req: [], lvl: 1, int: 2, risk: 1, ev: "E1", roles: ["haupt"], secs: 35, cue: "Hüfte zurück, Knie über den Füßen.", steps: ["Hüftbreiter Stand.", "Hüfte nach hinten schieben, nur halb tief.", "Kontrolliert aufrichten."], safety: "Nur so tief, wie es für die Knie angenehm ist.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-005", de: "Kniehub im Stehen", en: "Standing knee raise", regions: ["huefte", "beine"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 1, int: 2, risk: 1, ev: "E1", roles: ["haupt"], secs: 30, cue: "Knie anheben, Rumpf bleibt ruhig.", steps: ["Eine Hand am Tisch.", "Knie bis Hüfthöhe anheben.", "Abwechselnd links und rechts."], contra: ["kein_einbeinstand"], motion: "march", anim: false }),
  E({ id: "EX-006", de: "Gesäß anspannen", en: "Glute squeeze", regions: ["huefte"], cat: "Aktivierung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E1", roles: ["haupt"], secs: 30, cue: "Gesäß 3 s anspannen, dann lösen.", steps: ["Aufrecht sitzen oder stehen.", "Gesäßmuskeln anspannen, 3 s halten.", "Vollständig lösen."], contra: [], motion: "breathe", anim: false, discreet: true }),
  E({ id: "EX-007", de: "Aufstehen und Hinsetzen", en: "Sit-to-stand", regions: ["beine"], cat: "leichte Kräftigung", pos: ["S"], req: ["stuhl"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 35, cue: "Langsam aufstehen, kontrolliert setzen.", steps: ["Vorn auf der Stuhlkante sitzen.", "Ohne Schwung aufstehen.", "Langsam wieder hinsetzen."], contra: ["knie_schonen"], chair: true, motion: "squat", anim: false }),
  E({ id: "EX-008", de: "Seitschritt am Platz", en: "Lateral step", regions: ["beine", "huefte"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Seitlich hin und her, leichtfüßig.", steps: ["Hüftbreiter Stand.", "Einen Schritt zur Seite, Fuß nachziehen.", "Richtung wechseln."], contra: ["keine_schnellen"], motion: "march", anim: false }),
  E({ id: "EX-009", de: "Schulterkreisen", en: "Shoulder rolls", regions: ["schultern"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 35, cue: "Große, ruhige Kreise nach hinten.", steps: ["Arme locker hängen lassen.", "Schultern in großen Kreisen bewegen.", "Richtung nach der Hälfte wechseln."], contra: [], motion: "shoulders", anim: true }),
  E({ id: "EX-010", de: "Nacken-Seitneige-Dehnung", en: "Neck side-bend stretch", regions: ["nacken"], cat: "Dehnung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 25, bilateral: true, cue: "Ohr Richtung Schulter, Schultern locker.", steps: ["Aufrecht sitzen, Schultern sinken lassen.", "Kopf langsam zur Seite neigen.", "Halten, ruhig atmen, Seite wechseln."], safety: "Nur bis zu angenehmem Zug. Bei Kribbeln in Arm oder Hand abbrechen.", contra: [], motion: "neck", anim: true }),
  E({ id: "EX-011", de: "Kopfdrehen", en: "Neck rotation", regions: ["nacken"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 30, cue: "Langsam über die Schulter blicken.", steps: ["Aufrecht sitzen.", "Kopf langsam zu einer Seite drehen.", "Zur Mitte und zur anderen Seite."], contra: ["nacken_sanft"], motion: "neck", anim: false, discreet: true }),
  E({ id: "EX-012", de: "Kinn-Rückzug", en: "Chin tuck", regions: ["nacken"], cat: "Haltungswechsel", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt"], secs: 35, cue: "Kinn waagerecht nach hinten schieben.", steps: ["Blick geradeaus.", "Kinn gerade nach hinten schieben, 2 s halten.", "Lösen."], contra: [], motion: "neck", anim: true, discreet: true }),
  E({ id: "EX-013", de: "Schulterblätter zusammenführen", en: "Scapular retraction", regions: ["schultern", "bws"], cat: "Aktivierung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt"], secs: 35, cue: "Schulterblätter nach hinten-unten.", steps: ["Aufrecht sitzen.", "Schulterblätter sanft zusammenziehen.", "2 s halten, lösen."], contra: [], motion: "shoulders", anim: false, discreet: true }),
  E({ id: "EX-014", de: "Schulterheben und Lösen", en: "Shoulder shrug and release", regions: ["schultern", "nacken", "entspannung"], cat: "Entspannung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "aus"], secs: 30, cue: "Hochziehen, ausatmen, fallen lassen.", steps: ["Schultern zu den Ohren ziehen.", "Kurz halten.", "Mit dem Ausatmen fallen lassen."], contra: [], motion: "shoulders", anim: false, discreet: true }),
  E({ id: "EX-015", de: "Brustöffner im Türrahmen", en: "Doorway chest stretch", regions: ["schultern", "bws"], cat: "Dehnung", pos: ["St"], req: ["wand"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 30, bilateral: true, cue: "Unterarm an den Rahmen, Brust nach vorn.", steps: ["Unterarm an Türrahmen, Ellbogen auf Schulterhöhe.", "Oberkörper sanft wegdrehen.", "Halten, Seite wechseln."], contra: ["schulter_schonen"], motion: "stretch", anim: false }),
  E({ id: "EX-016", de: "Brustöffner, Hände am Hinterkopf", en: "Seated chest opener", regions: ["bws", "schultern"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 30, cue: "Ellbogen öffnen, Brustbein hebt sich.", steps: ["Hände locker an den Hinterkopf.", "Ellbogen weit öffnen.", "Wieder schließen."], contra: ["schulter_schonen"], motion: "reach", anim: false }),
  E({ id: "EX-017", de: "Open Book im Stehen", en: "Standing open book", regions: ["bws"], cat: "Mobilisation", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt", "aus"], secs: 25, bilateral: true, cue: "Arm öffnet sich, Blick folgt der Hand.", steps: ["Arme vor der Brust.", "Einen Arm zur Seite öffnen, Blick folgt.", "Zurück, Seite wechseln."], contra: [], motion: "twist", anim: true }),
  E({ id: "EX-018", de: "Rumpfrotation im Sitzen", en: "Seated thoracic rotation", regions: ["bws", "ruecken"], cat: "Mobilisation", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt", "aus"], secs: 20, bilateral: true, cue: "Aus der Brust drehen, Becken bleibt.", steps: ["Aufrecht sitzen, Füße flach.", "Oberkörper langsam zur Seite drehen.", "Halten, zurück, andere Seite."], contra: [], motion: "twist", anim: true }),
  E({ id: "EX-019", de: "Katze-Kuh im Sitzen", en: "Seated cat-cow", regions: ["ruecken", "bws"], cat: "Mobilisation", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 40, cue: "Ausatmen rund, einatmen lang.", steps: ["Hände auf die Oberschenkel.", "Beim Ausatmen Rücken runden.", "Beim Einatmen Brust nach vorn."], contra: [], motion: "breathe", anim: true }),
  E({ id: "EX-020", de: "Überkopf-Strecken", en: "Overhead reach", regions: ["bws", "schultern"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 30, cue: "Arme lang nach oben, Brustbein hebt sich.", steps: ["Aufrecht sitzen oder stehen.", "Beide Arme lang nach oben strecken.", "3 s halten, sinken lassen."], contra: ["kein_ueberkopf", "schulter_schonen"], motion: "reach", anim: false }),
  E({ id: "EX-021", de: "Seitneige im Stehen", en: "Standing side bend", regions: ["bws", "ruecken"], cat: "Dehnung", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt", "aus"], secs: 25, bilateral: true, cue: "Lang zur Seite neigen, nicht nach vorn.", steps: ["Hüftbreiter Stand.", "Einen Arm über den Kopf, zur Seite neigen.", "Zurück, Seite wechseln."], contra: ["kein_ueberkopf"], motion: "sidebend", anim: false }),
  E({ id: "EX-022", de: "Wand-Engel", en: "Wall angels", regions: ["bws", "schultern"], cat: "Haltungswechsel", pos: ["St"], req: ["wand"], lvl: 2, int: 1, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Arme an der Wand nach oben gleiten.", steps: ["Rücken an die Wand.", "Arme im U an der Wand nach oben schieben.", "Langsam zurück."], contra: ["kein_ueberkopf", "schulter_schonen"], motion: "reach", anim: false }),
  E({ id: "EX-023", de: "Liegestütz an der Wand", en: "Wall push-up", regions: ["schultern"], cat: "leichte Kräftigung", pos: ["St"], req: ["wand"], lvl: 1, int: 2, risk: 1, ev: "E3", roles: ["haupt"], secs: 40, cue: "Körper gerade, Ellbogen schräg nach hinten.", steps: ["Hände schulterbreit an die Wand.", "Brust zur Wand senken.", "Kontrolliert wegdrücken."], contra: ["handgelenke_schonen", "schulter_schonen"], motion: "push", anim: false }),
  E({ id: "EX-024", de: "Band-Auseinanderziehen", en: "Band pull-apart", regions: ["schultern", "bws"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Band zur Brust, Schulterblätter zusammen.", steps: ["Band schulterbreit vor der Brust halten.", "Arme seitlich auseinanderziehen.", "Langsam zurückführen."], safety: "Band vorher auf Risse prüfen.", contra: ["schulter_schonen"], motion: "band", anim: true }),
  E({ id: "EX-025", de: "Rudern mit Band", en: "Band row", regions: ["bws", "schultern"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Ellbogen nah am Körper nach hinten.", steps: ["Band an festem Anker befestigen.", "Ellbogen nach hinten ziehen.", "Langsam nachgeben."], safety: "Nur an Türanker oder fest stehendem Gegenstand befestigen.", contra: [], motion: "band", anim: false }),
  E({ id: "EX-026", de: "Außenrotation mit Band", en: "Band external rotation", regions: ["schultern"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["haupt"], secs: 30, bilateral: true, cue: "Ellbogen am Körper, Unterarm nach außen.", steps: ["Ellbogen 90° am Körper.", "Unterarm gegen das Band nach außen drehen.", "Langsam zurück."], contra: ["schulter_schonen"], motion: "band", anim: false }),
  E({ id: "EX-027", de: "Schulterheben mit Kurzhantel", en: "Dumbbell shrug", regions: ["schultern", "nacken"], cat: "leichte Kräftigung", pos: ["St"], req: ["hantel"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 35, cue: "Schultern gerade hochziehen, langsam senken.", steps: ["Leichte Hanteln seitlich halten.", "Schultern gerade hochziehen.", "Langsam senken."], contra: ["nacken_sanft"], motion: "shoulders", anim: false }),
  E({ id: "EX-028", de: "Seitheben bis Schulterhöhe", en: "Lateral raise (light)", regions: ["schultern"], cat: "leichte Kräftigung", pos: ["St"], req: ["hantel"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 35, cue: "Arme seitlich bis Schulterhöhe.", steps: ["Leichte Hanteln vor dem Körper.", "Arme seitlich bis Schulterhöhe heben.", "Langsam senken."], contra: ["schulter_schonen"], motion: "reach", anim: false }),
  E({ id: "EX-029", de: "Hüftbeuger-Dehnung mit Stütze", en: "Supported hip flexor stretch", regions: ["huefte"], cat: "Dehnung", pos: ["St"], req: [], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 25, bilateral: true, cue: "Becken aufrichten, vorne Hüfte öffnen.", steps: ["Hand am Tisch, Schrittstellung.", "Becken leicht aufrichten.", "Halten, Seite wechseln."], contra: ["knie_schonen"], balance: true, motion: "stretch", anim: true }),
  E({ id: "EX-030", de: "Hüftbeuger-Dehnung an der Stuhlkante", en: "Seated hip flexor stretch", regions: ["huefte"], cat: "Dehnung", pos: ["S"], req: ["stuhl"], lvl: 2, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 25, bilateral: true, cue: "Seitlich sitzen, Bein nach hinten.", steps: ["Seitlich auf der Stuhlkante sitzen.", "Ein Bein nach hinten strecken.", "Halten, Seite wechseln."], contra: ["knie_schonen"], chair: true, motion: "stretch", anim: false }),
  E({ id: "EX-031", de: "Sanfte Hüftbeuge", en: "Hip hinge", regions: ["beine", "huefte"], cat: "Mobilisation", pos: ["St"], req: [], lvl: 1, int: 1, risk: 1, ev: "E3", roles: ["haupt"], secs: 30, cue: "Rücken lang, Hüfte nach hinten.", steps: ["Hände an die Hüften.", "Mit langem Rücken nach vorn neigen.", "Aufrichten."], contra: ["keine_rumpfbeuge"], motion: "squat", anim: false }),
  E({ id: "EX-032", de: "Beinrückseiten-Dehnung im Sitzen", en: "Seated hamstring stretch", regions: ["beine"], cat: "Dehnung", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["aus"], secs: 25, bilateral: true, cue: "Ferse vor, Oberkörper lang nach vorn.", steps: ["Ein Bein locker strecken, Ferse am Boden.", "Mit langem Rücken leicht nach vorn.", "Halten, Seite wechseln."], safety: "Knie nur so weit strecken, wie es angenehm ist.", contra: [], motion: "stretch", anim: false }),
  E({ id: "EX-033", de: "Quadrizeps-Dehnung mit Stütze", en: "Supported quad stretch", regions: ["beine"], cat: "Dehnung", pos: ["St"], req: [], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 20, bilateral: true, cue: "Ferse zum Gesäß, Knie zeigt nach unten.", steps: ["Hand an Wand oder Tisch.", "Fuß fassen, Ferse zum Gesäß.", "Halten, Seite wechseln."], contra: ["knie_schonen", "kein_einbeinstand"], balance: true, motion: "stretch", anim: false }),
  E({ id: "EX-034", de: "Figur-4-Dehnung im Sitzen", en: "Seated figure-4 stretch", regions: ["huefte"], cat: "Dehnung", pos: ["S"], req: ["stuhl"], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["aus"], secs: 25, bilateral: true, cue: "Knöchel aufs Knie, Oberkörper lang.", steps: ["Knöchel auf das andere Knie legen.", "Mit langem Rücken leicht nach vorn.", "Halten, Seite wechseln."], contra: ["knie_schonen"], chair: true, motion: "stretch", anim: false }),
  E({ id: "EX-035", de: "Hüftkreisen", en: "Hip circles", regions: ["huefte", "ruecken"], cat: "Mobilisation", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 40, cue: "Hände an die Hüften, ruhig kreisen.", steps: ["Hüftbreiter Stand.", "Becken langsam kreisen.", "Richtung wechseln."], contra: [], motion: "hip", anim: false }),
  E({ id: "EX-036", de: "Fußkreisen", en: "Ankle circles", regions: ["sprunggelenke"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 20, bilateral: true, cue: "Fuß langsam in beide Richtungen kreisen.", steps: ["Einen Fuß leicht anheben.", "Langsam kreisen.", "Richtung und Fuß wechseln."], contra: [], motion: "ankle", anim: false, discreet: true }),
  E({ id: "EX-037", de: "Fußwippe Ferse–Zehen", en: "Heel-toe rocks", regions: ["sprunggelenke", "beine"], cat: "Aktivierung", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 40, cue: "Abwechselnd Fersen und Zehen heben.", steps: ["Füße flach am Boden.", "Fersen heben, absetzen.", "Zehen heben, absetzen."], contra: [], motion: "ankle", anim: false, discreet: true }),
  E({ id: "EX-038", de: "Handgelenkkreisen", en: "Wrist circles", regions: ["handgelenke"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 30, cue: "Fäuste locker, langsam kreisen.", steps: ["Unterarme vor dem Körper.", "Handgelenke langsam kreisen.", "Richtung wechseln."], contra: [], motion: "wrist", anim: true, discreet: true }),
  E({ id: "EX-039", de: "Unterarm-Dehnung", en: "Wrist flexor/extensor stretch", regions: ["handgelenke"], cat: "Dehnung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 20, bilateral: true, cue: "Arm lang, Finger sanft zurückziehen.", steps: ["Arm nach vorn strecken.", "Finger mit der anderen Hand sanft zurückziehen.", "Halten, Seite wechseln."], contra: [], motion: "wrist", anim: false }),
  E({ id: "EX-040", de: "Finger spreizen und Faust", en: "Finger spread and fist", regions: ["handgelenke"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt"], secs: 30, cue: "Weit spreizen, locker schließen.", steps: ["Hände vor dem Körper.", "Finger weit spreizen.", "Zur lockeren Faust schließen."], contra: [], motion: "wrist", anim: false, discreet: true }),
  E({ id: "EX-041", de: "Einbeinstand mit Stütze", en: "Supported single-leg stance", regions: ["sprunggelenke"], cat: "Koordination", pos: ["St"], req: [], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["haupt"], secs: 20, bilateral: true, cue: "Finger an der Stütze, ruhig stehen.", steps: ["Fingerspitzen an Tisch oder Wand.", "Einen Fuß leicht anheben.", "Halten, Seite wechseln."], contra: ["kein_einbeinstand"], balance: true, motion: "calf", anim: false }),
  E({ id: "EX-042", de: "Ruhiges Atmen mit langer Ausatmung", en: "Paced breathing", regions: ["entspannung"], cat: "Erholung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "aus"], secs: 40, cue: "4 s ein, 6 s aus.", steps: ["Bequem sitzen oder stehen.", "Durch die Nase einatmen.", "Länger ausatmen."], contra: [], motion: "breathe", anim: true, discreet: true }),
  E({ id: "EX-043", de: "Katze-Kuh im Vierfüßlerstand", en: "Quadruped cat-cow", regions: ["ruecken"], cat: "Mobilisation", pos: ["B"], req: ["matte"], lvl: 1, int: 1, risk: 2, ev: "E3", roles: ["haupt"], secs: 40, cue: "Ausatmen rund, einatmen lang.", steps: ["Vierfüßlerstand auf der Matte.", "Rücken beim Ausatmen runden.", "Beim Einatmen lang machen."], contra: ["kein_boden", "nicht_knien", "handgelenke_schonen"], motion: "breathe", anim: false }),
  E({ id: "EX-044", de: "Oberschenkel mit Faszienrolle", en: "Foam roll thigh", regions: ["beine"], cat: "Erholung", pos: ["B"], req: ["rolle", "matte"], lvl: 2, int: 1, risk: 2, ev: "E3", roles: ["aus"], secs: 40, cue: "Langsam rollen, ohne Schmerz.", steps: ["Rolle unter den Oberschenkel.", "Langsam vor und zurück rollen.", "Ruhig weiteratmen."], contra: ["kein_boden"], motion: "stretch", anim: false }),
  // ── Paket 1: Kraft in kleinen Dosen (vgl. Andersen 2011/2012: 2–12 Min/Tag mit elastischem Band) ──
  E({ id: "EX-045", de: "Seitheben mit Band", en: "Band lateral raise", regions: ["schultern", "nacken"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 1, int: 2, risk: 1, ev: "E1", roles: ["haupt"], secs: 45, cue: "Arme seitlich bis Schulterhöhe, langsam senken.", steps: ["Auf die Bandmitte stellen, Enden greifen.", "Arme fast gestreckt seitlich bis Schulterhöhe heben.", "In etwa 3 s langsam absenken."], safety: "Band vorher auf Risse prüfen.", contra: ["schulter_schonen"], motion: "band", anim: true }),
  E({ id: "EX-046", de: "Frontheben mit Band", en: "Band front raise", regions: ["schultern"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Arme nach vorn bis Schulterhöhe heben.", steps: ["Auf die Bandmitte stellen, Enden greifen.", "Arme gestreckt nach vorn bis Schulterhöhe heben.", "Langsam absenken."], safety: "Band vorher auf Risse prüfen.", contra: ["schulter_schonen"], motion: "band", anim: true }),
  E({ id: "EX-047", de: "Face Pull mit Band", en: "Band face pull", regions: ["bws", "schultern", "nacken"], cat: "leichte Kräftigung", pos: ["St"], req: ["band"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Band zur Stirn, Ellbogen hoch und weit.", steps: ["Band auf Kopfhöhe fest verankern.", "Zur Stirn ziehen, Ellbogen nach außen und oben.", "Kurz halten, langsam nachgeben."], safety: "Nur an Türanker oder fest stehendem Gegenstand befestigen.", contra: ["schulter_schonen"], motion: "band", anim: true }),
  E({ id: "EX-048", de: "Brustdrücken mit Band", en: "Band chest press", regions: ["schultern", "bws"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Band hinter dem Rücken, Arme nach vorn strecken.", steps: ["Band um den Rücken legen, Enden auf Brusthöhe greifen.", "Arme nach vorn strecken.", "Langsam zurückführen."], safety: "Band vorher auf Risse prüfen.", contra: ["schulter_schonen"], motion: "band", anim: true }),
  E({ id: "EX-049", de: "Überkopfdrücken mit Band", en: "Band overhead press", regions: ["schultern"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Aus der U-Haltung Arme nach oben strecken.", steps: ["Auf die Bandmitte stellen, Hände auf Schulterhöhe.", "Arme nach oben strecken, Rippen bleiben unten.", "Langsam zurück in die U-Haltung."], safety: "Band vorher auf Risse prüfen.", contra: ["kein_ueberkopf", "schulter_schonen"], motion: "band", anim: true }),
  E({ id: "EX-050", de: "Armbeugen mit Band", en: "Band biceps curl", regions: ["schultern", "handgelenke"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["band"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Ellbogen am Körper, Hände zur Schulter.", steps: ["Auf die Bandmitte stellen, Enden greifen.", "Unterarme zur Schulter beugen, Ellbogen bleiben am Körper.", "Langsam absenken."], safety: "Band vorher auf Risse prüfen.", contra: [], motion: "band", anim: true }),
  E({ id: "EX-051", de: "Wandsitz", en: "Wall sit", regions: ["beine"], cat: "leichte Kräftigung", pos: ["St"], req: ["wand"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Rücken an der Wand, Knie über den Fersen, halten.", steps: ["Rücken an die Wand, Füße etwa eine Fußlänge vor.", "Langsam hinuntergleiten, höchstens bis Knie im rechten Winkel.", "Halten, ruhig atmen, wieder hochschieben."], safety: "Nur so tief, wie es für die Knie angenehm ist.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-052", de: "Ausfallschritt rückwärts mit Stütze", en: "Supported reverse lunge", regions: ["beine", "huefte"], cat: "leichte Kräftigung", pos: ["St"], req: ["tisch"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, bilateral: true, cue: "Schritt zurück, beide Knie beugen, hochdrücken.", steps: ["Eine Hand am Tisch, hüftbreit stehen.", "Großen Schritt zurück, beide Knie beugen.", "Über das vordere Bein zurück in den Stand."], safety: "Nur so tief, wie es für die Knie angenehm ist.", contra: ["knie_schonen", "nicht_knien"], balance: true, motion: "squat", anim: true }),
  E({ id: "EX-053", de: "Hüftstrecken im Stand", en: "Standing hip extension", regions: ["huefte"], cat: "leichte Kräftigung", pos: ["St"], req: ["tisch"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["haupt", "ein"], secs: 40, bilateral: true, cue: "Bein gestreckt nach hinten, Gesäß fest.", steps: ["Hände auf den Tisch, leicht nach vorn lehnen.", "Ein Bein gestreckt nach hinten führen.", "Kurz halten, ohne Hohlkreuz zurück."], contra: [], balance: true, motion: "hip", anim: true }),
  E({ id: "EX-054", de: "Unterarmstütz an der Wand", en: "Wall forearm plank", regions: ["ruecken", "ganzkoerper"], cat: "leichte Kräftigung", pos: ["St"], req: ["wand"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 30, cue: "Unterarme an die Wand, Körper bleibt gerade.", steps: ["Mit Abstand vor die Wand stellen, Unterarme anlegen.", "Körper von Kopf bis Ferse gerade spannen.", "Halten, ruhig weiteratmen."], contra: [], motion: "push", anim: true }),
  E({ id: "EX-055", de: "Kniebeuge mit Kurzhanteln", en: "Dumbbell squat", regions: ["beine", "huefte"], cat: "leichte Kräftigung", pos: ["St"], req: ["hantel"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Hanteln seitlich, Hüfte zurück, Knie über den Füßen.", steps: ["Leichte Hanteln seitlich halten, hüftbreit stehen.", "Hüfte nach hinten schieben, halb tief beugen.", "Kontrolliert aufrichten."], safety: "Nur so tief, wie es für die Knie angenehm ist.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-056", de: "Einbeiniger Zehenstand mit Stütze", en: "Supported single-leg calf raise", regions: ["sprunggelenke", "beine"], cat: "leichte Kräftigung", pos: ["St"], req: ["tisch"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, bilateral: true, cue: "Auf einem Bein auf die Zehen, langsam senken.", steps: ["Finger an den Tisch, ein Fuß leicht angehoben.", "Auf den Ballen des Standbeins heben.", "Langsam absenken, Seite wechseln."], contra: ["kein_einbeinstand"], balance: true, motion: "calf", anim: true }),
  // ── Paket 1: Meeting-tauglich – unauffällig im Sitzen ──
  E({ id: "EX-057", de: "Handflächen gegeneinander drücken", en: "Palm press", regions: ["schultern"], cat: "leichte Kräftigung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt"], secs: 30, cue: "Handflächen vor der Brust 5 s fest drücken.", steps: ["Handflächen vor der Brust aneinanderlegen.", "Etwa 5 s fest gegeneinander drücken.", "Lösen, mehrmals wiederholen."], contra: [], motion: "push", anim: true, discreet: true }),
  E({ id: "EX-058", de: "Knie strecken im Sitzen", en: "Seated knee extension", regions: ["beine"], cat: "Aktivierung", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["ein", "haupt"], secs: 40, bilateral: true, cue: "Unterschenkel strecken, Zehen zu dir, halten.", steps: ["Aufrecht sitzen, Füße am Boden.", "Ein Bein strecken, Zehen zu dir ziehen.", "2 s halten, langsam absenken."], contra: [], motion: "ankle", anim: true, discreet: true }),
  E({ id: "EX-059", de: "Bauch anspannen im Sitzen", en: "Seated core brace", regions: ["ruecken"], cat: "Aktivierung", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt"], secs: 30, cue: "Bauchnabel sanft nach innen, weiteratmen.", steps: ["Aufrecht sitzen.", "Bauch sanft anspannen, als würde man ihn flach machen.", "5 s halten, dabei weiteratmen, lösen."], contra: [], motion: "breathe", anim: true, discreet: true }),
  E({ id: "EX-060", de: "Schultern tief ziehen", en: "Shoulder depression", regions: ["schultern", "nacken"], cat: "Haltungswechsel", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 30, cue: "Schultern Richtung Hosentaschen, Hals lang.", steps: ["Aufrecht sitzen, Arme locker.", "Schultern sanft nach unten ziehen, Hals lang machen.", "3 s halten, lösen."], contra: [], motion: "shoulders", anim: true, discreet: true }),
  E({ id: "EX-061", de: "Blickpause in die Ferne", en: "Distance gaze break", regions: ["entspannung", "nacken"], cat: "Erholung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "aus"], secs: 30, cue: "Vom Bildschirm weg, weit in die Ferne schauen.", steps: ["Blick vom Bildschirm lösen.", "Etwa 20 s auf etwas weit Entferntes schauen.", "Ein paarmal bewusst blinzeln."], contra: [], motion: "neck", anim: true, discreet: true }),
  E({ id: "EX-062", de: "Finger-Daumen-Tippen", en: "Finger-thumb taps", regions: ["handgelenke"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 30, cue: "Daumen tippt nacheinander jede Fingerkuppe an.", steps: ["Hände locker vor dem Körper.", "Daumen tippt nacheinander jeden Finger an.", "Richtung wechseln, Tempo ruhig."], contra: [], motion: "wrist", anim: true, discreet: true }),
  E({ id: "EX-063", de: "Sitzender Marsch", en: "Seated march", regions: ["huefte", "beine"], cat: "Aktivierung", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["ein", "haupt"], secs: 45, cue: "Knie abwechselnd leicht anheben.", steps: ["Aufrecht sitzen, Hände locker.", "Knie abwechselnd ein paar Zentimeter anheben.", "Gleichmäßig weiteratmen."], contra: [], motion: "march", anim: true, discreet: true }),
  E({ id: "EX-064", de: "Box-Atmung", en: "Box breathing", regions: ["entspannung"], cat: "Erholung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "aus"], secs: 48, cue: "4 s ein, 4 halten, 4 aus, 4 halten.", steps: ["Bequem sitzen, Schultern locker.", "4 s ein, 4 s halten, 4 s aus, 4 s halten.", "Wiederholen, bei Unwohlsein normal weiteratmen."], contra: [], motion: "breathe", anim: true, discreet: true }),
  // ── Paket 2: Mobilität ──
  E({ id: "EX-065", de: "Oberkörper drehen im Stand", en: "Standing thoracic rotation", regions: ["bws", "ruecken"], cat: "Mobilisation", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["ein", "haupt"], secs: 40, bilateral: true, cue: "Arme verschränkt, aus der Brust zur Seite drehen.", steps: ["Hüftbreit stehen, Arme vor der Brust verschränken.", "Oberkörper langsam zur Seite drehen, Becken bleibt vorn.", "Zurück zur Mitte, Seite wechseln."], contra: [], motion: "twist", anim: true }),
  E({ id: "EX-066", de: "Seitneigung im Sitzen", en: "Seated side bend", regions: ["bws", "ruecken"], cat: "Dehnung", pos: ["S"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 40, bilateral: true, cue: "Arm über den Kopf, lang zur Seite neigen.", steps: ["Aufrecht sitzen, beide Sitzbeinhöcker belastet.", "Einen Arm über den Kopf, zur Gegenseite neigen.", "Halten, ruhig atmen, Seite wechseln."], contra: ["kein_ueberkopf"], motion: "sidebend", anim: true }),
  E({ id: "EX-067", de: "Beinpendel vor und zurück", en: "Front-to-back leg swings", regions: ["huefte"], cat: "Mobilisation", pos: ["St"], req: ["tisch"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["ein", "haupt"], secs: 40, bilateral: true, cue: "Bein locker vor und zurück pendeln lassen.", steps: ["Eine Hand am Tisch, aufrecht stehen.", "Das äußere Bein locker vor und zurück pendeln.", "Bewegung langsam größer werden lassen, Seite wechseln."], contra: ["kein_einbeinstand"], balance: true, motion: "hip", anim: true }),
  E({ id: "EX-068", de: "Beinpendel seitlich", en: "Side-to-side leg swings", regions: ["huefte"], cat: "Mobilisation", pos: ["St"], req: ["tisch"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["ein", "haupt"], secs: 40, bilateral: true, cue: "Bein vor dem Körper seitlich pendeln.", steps: ["Beide Hände am Tisch, aufrecht stehen.", "Ein Bein vor dem Standbein seitlich hin und her pendeln.", "Locker bleiben, Seite wechseln."], contra: ["kein_einbeinstand"], balance: true, motion: "hip", anim: true }),
  E({ id: "EX-069", de: "Wadendehnung an der Wand", en: "Wall calf stretch", regions: ["sprunggelenke", "beine"], cat: "Dehnung", pos: ["St"], req: ["wand"], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 50, bilateral: true, cue: "Hinteres Bein gestreckt, Ferse bleibt am Boden.", steps: ["Hände an die Wand, Schrittstellung.", "Hinteres Bein gestreckt, Ferse zum Boden.", "Halten, Seite wechseln."], contra: [], motion: "stretch", anim: true }),
  E({ id: "EX-070", de: "Kleine Armkreise", en: "Small arm circles", regions: ["schultern"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["ein", "haupt"], secs: 35, cue: "Arme seitlich, kleine Kreise, Richtung wechseln.", steps: ["Arme seitlich auf Schulterhöhe heben.", "Kleine, ruhige Kreise machen.", "Nach der Hälfte Richtung wechseln."], contra: ["schulter_schonen"], motion: "shoulders", anim: true }),
  E({ id: "EX-071", de: "Schräge Nackendehnung", en: "Diagonal neck stretch", regions: ["nacken"], cat: "Dehnung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 45, bilateral: true, cue: "Nase Richtung Achsel, Schulter bleibt unten.", steps: ["Aufrecht sitzen, Schultern sinken lassen.", "Kopf schräg nach vorn zur Achsel neigen.", "Halten, ruhig atmen, Seite wechseln."], safety: "Nur bis zu angenehmem Zug. Bei Kribbeln in Arm oder Hand abbrechen.", contra: ["nacken_sanft"], motion: "neck", anim: true }),
  E({ id: "EX-072", de: "Brustöffner mit Händen hinter dem Rücken", en: "Hands-behind-back chest opener", regions: ["bws", "schultern"], cat: "Dehnung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 40, cue: "Hände hinten, Brustbein hebt sich, Schultern weit.", steps: ["Hände hinter dem Rücken locker fassen.", "Schulterblätter zusammen, Brustbein heben.", "Halten, ruhig atmen, lösen."], contra: ["schulter_schonen"], motion: "stretch", anim: true }),
  E({ id: "EX-073", de: "Sanfte Rückstreckung im Stand", en: "Gentle standing back extension", regions: ["ruecken"], cat: "Haltungswechsel", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 30, cue: "Hände ins Kreuz, Becken leicht vor, sanft zurück.", steps: ["Hände an den unteren Rücken legen.", "Becken leicht vorschieben, Oberkörper sanft zurückneigen.", "Kurz halten, langsam aufrichten."], safety: "Nur sanft und schmerzfrei. Bei Schwindel sofort aufrichten.", contra: [], motion: "stretch", anim: true }),
  // ── Paket 2: Gleichgewicht und Koordination ──
  E({ id: "EX-074", de: "Tandemstand mit Stütze", en: "Supported tandem stance", regions: ["sprunggelenke", "beine"], cat: "Koordination", pos: ["St"], req: ["tisch"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, bilateral: true, cue: "Ein Fuß direkt vor dem anderen, ruhig stehen.", steps: ["Finger am Tisch, einen Fuß direkt vor den anderen setzen.", "Ruhig stehen, Blick nach vorn.", "Halten, Füße tauschen."], contra: [], balance: true, motion: "calf", anim: true }),
  E({ id: "EX-075", de: "Einbeinstand mit Kopfdrehen", en: "Single-leg stance with head turns", regions: ["sprunggelenke", "beine"], cat: "Koordination", pos: ["St"], req: ["tisch"], lvl: 2, int: 1, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, bilateral: true, cue: "Auf einem Bein, Kopf langsam links und rechts.", steps: ["Finger am Tisch, einen Fuß anheben.", "Kopf langsam nach links und rechts drehen.", "Seite wechseln."], contra: ["kein_einbeinstand"], balance: true, motion: "calf", anim: true }),
  E({ id: "EX-076", de: "Seitliches Beinheben im Stand", en: "Standing hip abduction", regions: ["huefte"], cat: "leichte Kräftigung", pos: ["St"], req: ["tisch"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, bilateral: true, cue: "Bein gestreckt zur Seite, Oberkörper bleibt ruhig.", steps: ["Hände am Tisch, aufrecht stehen.", "Ein Bein gestreckt seitlich anheben.", "Langsam absenken, Seite wechseln."], contra: ["kein_einbeinstand"], balance: true, motion: "hip", anim: true }),
  E({ id: "EX-077", de: "Überkreuz Knie zum Ellbogen", en: "Cross-body knee to elbow", regions: ["ganzkoerper"], cat: "Koordination", pos: ["St"], req: [], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["ein", "haupt"], secs: 45, cue: "Knie hoch, Gegenellbogen dazu, abwechselnd.", steps: ["Aufrecht stehen, Hände an den Kopf.", "Knie anheben, gegenüberliegenden Ellbogen dazuführen.", "Seiten abwechseln, ruhig atmen."], contra: ["kein_einbeinstand", "keine_schnellen"], motion: "march", anim: true }),
  E({ id: "EX-078", de: "Gewicht vor und zurück verlagern", en: "Forward-backward weight shifts", regions: ["sprunggelenke"], cat: "Koordination", pos: ["St"], req: ["tisch"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["ein", "haupt"], secs: 35, cue: "Gewicht langsam zu Zehen und Fersen schieben.", steps: ["Finger am Tisch, hüftbreit stehen.", "Gewicht langsam nach vorn zu den Zehen verlagern.", "Dann nach hinten zu den Fersen, ohne die Füße zu heben."], contra: [], balance: true, motion: "calf", anim: true }),
  E({ id: "EX-079", de: "Gehen auf einer Linie", en: "Heel-to-toe walk", regions: ["sprunggelenke", "beine"], cat: "Koordination", pos: ["St"], req: [], lvl: 2, int: 1, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Ferse direkt vor die Zehen, langsam gehen.", steps: ["Neben einer Wand oder dem Tisch aufstellen.", "Ferse direkt vor die Zehen des anderen Fußes setzen.", "Einige Schritte gehen, umdrehen, zurück."], contra: ["kein_einbeinstand"], balance: true, motion: "march", anim: true }),
  // ── Paket 2: Hände und Unterarme ──
  E({ id: "EX-080", de: "Gebetsdehnung", en: "Prayer stretch", regions: ["handgelenke"], cat: "Dehnung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 35, cue: "Handflächen zusammen, Hände langsam absenken.", steps: ["Handflächen vor der Brust zusammenlegen.", "Hände langsam Richtung Bauch senken, Handflächen bleiben zusammen.", "Halten, ruhig atmen."], contra: ["handgelenke_schonen"], motion: "wrist", anim: true, discreet: true }),
  E({ id: "EX-081", de: "Sehnengleiten der Finger", en: "Finger tendon glides", regions: ["handgelenke"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 35, cue: "Gestreckt, Hakenfaust, Faust – fließend wechseln.", steps: ["Finger gestreckt.", "Nacheinander Hakenfaust, flache Faust und volle Faust bilden.", "Wieder strecken, ruhig wiederholen."], contra: [], motion: "wrist", anim: true, discreet: true }),
  E({ id: "EX-082", de: "Unterarme drehen", en: "Forearm rotations", regions: ["handgelenke"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["ein", "haupt"], secs: 30, cue: "Ellbogen am Körper, Handflächen auf und ab drehen.", steps: ["Ellbogen 90° am Körper.", "Handflächen nach oben, dann nach unten drehen.", "Ruhig im Wechsel."], contra: [], motion: "wrist", anim: true, discreet: true }),
  E({ id: "EX-083", de: "Handgelenk beugen mit Kurzhantel", en: "Dumbbell wrist curls", regions: ["handgelenke"], cat: "leichte Kräftigung", pos: ["S"], req: ["hantel"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Unterarme auf den Oberschenkeln, Handgelenk bewegen.", steps: ["Sitzen, Unterarme auf die Oberschenkel, leichte Hanteln.", "Handgelenke langsam beugen und strecken.", "Unterarme bleiben liegen."], contra: ["handgelenke_schonen"], motion: "wrist", anim: true }),
  E({ id: "EX-084", de: "Hände ausschütteln", en: "Hand shake-out", regions: ["handgelenke"], cat: "Erholung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "aus"], secs: 20, cue: "Hände locker ausschütteln, Schultern entspannt.", steps: ["Arme locker vor dem Körper.", "Hände locker ausschütteln.", "Schultern bleiben entspannt."], contra: [], motion: "wrist", anim: true }),
  // ── Paket 3: Kreislauf-Snacks (vgl. Islam et al. 2022: kurze, zügige Einheiten – bisher kleine Machbarkeitsstudien) ──
  E({ id: "EX-085", de: "Treppensteigen zügig", en: "Brisk stair climbing", regions: ["ganzkoerper", "beine"], cat: "Aktivierung", pos: ["St"], req: ["treppe"], lvl: 2, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 60, cue: "Zügig Stufen hoch, ruhig wieder hinunter.", steps: ["Eine Hand am Geländer.", "Ein bis zwei Etagen zügig hochgehen.", "Langsam hinuntergehen, dabei erholen."], safety: "Geländer nutzen. Bei Atemnot, Brustdruck oder Schwindel sofort aufhören.", contra: ["knie_schonen"], motion: "march", anim: true }),
  E({ id: "EX-086", de: "Step-ups an der Stufe", en: "Step-ups", regions: ["beine", "huefte"], cat: "Aktivierung", pos: ["St"], req: ["treppe"], lvl: 2, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, cue: "Ganzer Fuß auf die Stufe, hochdrücken, zurück.", steps: ["Vor die unterste Stufe stellen, Hand am Geländer.", "Mit einem Fuß auf die Stufe steigen, ganz aufrichten.", "Kontrolliert zurück, Bein nach der Hälfte wechseln."], safety: "Geländer nutzen. Bei Atemnot, Brustdruck oder Schwindel sofort aufhören.", contra: ["knie_schonen"], balance: true, motion: "squat", anim: true }),
  E({ id: "EX-087", de: "Power-Marsch", en: "Power march", regions: ["ganzkoerper"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 1, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 60, cue: "Knie hoch, Arme kräftig mit, zügiges Tempo.", steps: ["Aufrecht stehen.", "Zügig auf der Stelle marschieren, Knie hoch.", "Arme kräftig mitschwingen, nach 1 Minute locker auslaufen."], safety: "Bei Atemnot, Brustdruck oder Schwindel sofort aufhören.", contra: [], motion: "march", anim: true }),
  E({ id: "EX-088", de: "Hampelmann ohne Sprung", en: "Step jacks", regions: ["ganzkoerper"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 1, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Seitlich ausschreiten, Arme über den Kopf.", steps: ["Aufrecht stehen.", "Einen Fuß zur Seite setzen, Arme seitlich nach oben.", "Zurück, Seite wechseln, zügig im Rhythmus."], safety: "Bei Atemnot, Brustdruck oder Schwindel sofort aufhören.", contra: ["kein_ueberkopf", "schulter_schonen"], motion: "march", anim: true }),
  E({ id: "EX-089", de: "Schattenboxen", en: "Shadow boxing", regions: ["ganzkoerper", "schultern"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 1, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Lockere Schläge nach vorn, Knie leicht gebeugt.", steps: ["Schrittstellung, Fäuste vor dem Kinn.", "Abwechselnd locker nach vorn schlagen, Arm nicht ganz durchstrecken.", "Zügig, aber kontrolliert, ruhig weiteratmen."], safety: "Bei Atemnot, Brustdruck oder Schwindel sofort aufhören.", contra: ["schulter_schonen", "keine_schnellen"], motion: "push", anim: true }),
  E({ id: "EX-090", de: "Kniebeugen zügig", en: "Brisk squats", regions: ["beine", "ganzkoerper"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 2, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Zügig halbtief beugen und strecken, sauber bleiben.", steps: ["Hüftbreit stehen, Arme nach vorn.", "Zügig halb tief beugen und wieder strecken.", "Etwa 15 Wiederholungen, dann locker gehen."], safety: "Nur so tief, wie es für die Knie angenehm ist. Bei Atemnot oder Schwindel aufhören.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  // ── Paket 3: Entspannung ──
  E({ id: "EX-091", de: "Kurze Muskelentspannung", en: "Brief progressive muscle relaxation", regions: ["entspannung", "schultern"], cat: "Erholung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["aus"], secs: 50, cue: "Fäuste und Schultern 5 s anspannen, dann lösen.", steps: ["Bequem sitzen.", "Fäuste ballen, Schultern hochziehen, etwa 5 s halten.", "Mit dem Ausatmen lösen, 10 s nachspüren, wiederholen."], contra: [], motion: "breathe", anim: true }),
  E({ id: "EX-092", de: "Kurzer Körper-Scan", en: "Short body scan", regions: ["entspannung"], cat: "Erholung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["aus"], secs: 60, cue: "Aufmerksamkeit von den Füßen bis zum Kopf wandern lassen.", steps: ["Bequem sitzen, Augen schließen oder Blick senken.", "Nacheinander Füße, Beine, Bauch, Schultern und Gesicht wahrnehmen.", "Mit jedem Ausatmen etwas loslassen."], contra: [], motion: "breathe", anim: true, discreet: true }),
  E({ id: "EX-093", de: "Seufzer-Atmung", en: "Cyclic sighing", regions: ["entspannung"], cat: "Erholung", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["ein", "aus"], secs: 45, cue: "Zweimal einatmen, lang und langsam aus.", steps: ["Bequem sitzen.", "Durch die Nase einatmen, kurz nachatmen.", "Langsam und lang durch den Mund ausatmen, wiederholen."], contra: [], motion: "breathe", anim: true, discreet: true }),
  E({ id: "EX-094", de: "Ganzkörper ausschütteln", en: "Full-body shake-out", regions: ["ganzkoerper", "entspannung"], cat: "Erholung", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "aus"], secs: 30, cue: "Locker in den Knien federn, Arme ausschütteln.", steps: ["Hüftbreit stehen, Knie locker.", "Leicht federn und Arme und Hände ausschütteln.", "Langsam ruhiger werden."], contra: [], motion: "march", anim: true }),
  // ── Paket 4: Kettlebell, Klimmzugstange, Mini-Band ──
  E({ id: "EX-095", de: "Goblet-Kniebeuge mit Kettlebell", en: "Kettlebell goblet squat", regions: ["beine", "huefte"], cat: "leichte Kräftigung", pos: ["St"], req: ["kettlebell"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Kettlebell vor der Brust, Hüfte zurück, aufrecht.", steps: ["Leichte Kettlebell mit beiden Händen vor der Brust halten.", "Hüfte nach hinten, halb tief beugen, Brust bleibt aufrecht.", "Kontrolliert aufrichten."], safety: "Nur so tief, wie es für die Knie angenehm ist.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-096", de: "Kreuzheben mit Kettlebell", en: "Kettlebell deadlift", regions: ["huefte", "ruecken"], cat: "leichte Kräftigung", pos: ["St"], req: ["kettlebell"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Rücken lang, aus der Hüfte beugen, Gewicht nah am Körper.", steps: ["Kettlebell zwischen den Füßen, hüftbreit stehen.", "Mit langem Rücken aus der Hüfte beugen, Knie leicht gebeugt, greifen.", "Durch Hüftstreckung aufrichten, langsam absetzen."], safety: "Leichtes Gewicht wählen. Rücken bleibt lang, keine Schmerzen.", contra: ["keine_rumpfbeuge"], motion: "squat", anim: true }),
  E({ id: "EX-097", de: "Kettlebell tragen", en: "Kettlebell carry", regions: ["ganzkoerper", "handgelenke"], cat: "leichte Kräftigung", pos: ["St"], req: ["kettlebell"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, bilateral: true, cue: "Kettlebell seitlich tragen, aufrecht gehen.", steps: ["Kettlebell in einer Hand seitlich halten.", "Aufrecht und langsam gehen, nicht zur Seite kippen.", "Nach der Hälfte die Hand wechseln."], contra: ["handgelenke_schonen"], motion: "march", anim: true }),
  E({ id: "EX-098", de: "Teilentlastetes Hängen", en: "Supported hang", regions: ["schultern", "bws"], cat: "Dehnung", pos: ["St"], req: ["klimmzug"], lvl: 2, int: 2, risk: 1, ev: "E3", roles: ["haupt"], secs: 30, cue: "Hände an der Stange, Füße am Boden, sanft hängen.", steps: ["Stange schulterbreit greifen, Füße bleiben am Boden.", "Knie beugen, bis die Arme einen Teil des Gewichts tragen.", "Ruhig atmen, 10–20 s halten, aufstehen."], safety: "Nur fest montierte, geprüfte Stange. Füße bleiben am Boden. Bei Schulterschmerz abbrechen.", contra: ["kein_ueberkopf", "schulter_schonen", "handgelenke_schonen"], motion: "stretch", anim: true }),
  E({ id: "EX-099", de: "Schulterblatt-Züge an der Stange", en: "Scapular pulls on the bar", regions: ["schultern", "bws"], cat: "leichte Kräftigung", pos: ["St"], req: ["klimmzug"], lvl: 3, int: 2, risk: 1, ev: "E3", roles: ["haupt"], secs: 30, cue: "Arme lang, Schulterblätter nach unten ziehen.", steps: ["Stange greifen, Füße am Boden, Knie gebeugt.", "Ohne die Arme zu beugen, Schulterblätter nach unten ziehen.", "Langsam lösen, wiederholen."], safety: "Nur fest montierte, geprüfte Stange. Füße bleiben am Boden.", contra: ["kein_ueberkopf", "schulter_schonen", "handgelenke_schonen"], motion: "shoulders", anim: true }),
  E({ id: "EX-100", de: "Seitschritte mit Mini-Band", en: "Mini-band lateral walk", regions: ["huefte", "beine"], cat: "leichte Kräftigung", pos: ["St"], req: ["miniband"], lvl: 1, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Leicht in die Knie, seitlich gegen das Band gehen.", steps: ["Band über den Knien, leicht in die Knie gehen.", "Kleine Schritte zur Seite, Band bleibt gespannt.", "Richtung wechseln."], contra: [], motion: "squat", anim: true }),
  E({ id: "EX-101", de: "Knie öffnen im Sitzen mit Mini-Band", en: "Seated mini-band abduction", regions: ["huefte"], cat: "leichte Kräftigung", pos: ["S"], req: ["miniband"], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt"], secs: 40, cue: "Band über den Knien, Knie gegen das Band öffnen.", steps: ["Aufrecht sitzen, Band über den Knien.", "Knie langsam gegen das Band nach außen drücken.", "Kurz halten, langsam zurück."], contra: [], motion: "hip", anim: true, discreet: true }),
  E({ id: "EX-102", de: "Außenrotation mit Mini-Band", en: "Mini-band external rotation", regions: ["schultern"], cat: "leichte Kräftigung", pos: ["S", "St"], req: ["miniband"], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt"], secs: 40, cue: "Ellbogen am Körper, Unterarme gegen das Band öffnen.", steps: ["Band um die Handgelenke, Ellbogen 90° am Körper.", "Unterarme gegen das Band nach außen drehen.", "Langsam zurück."], contra: ["schulter_schonen"], motion: "band", anim: true }),
  // ── Paket 5 (15.11.): fordernde Kräftigung & Kreislauf, tiefere Mobility & Dehnung ──
  E({ id: "EX-103", de: "Bulgarische Kniebeuge am Stuhl", en: "Chair Bulgarian split squat", regions: ["beine", "huefte"], cat: "Kräftigung", pos: ["St"], req: ["stuhl"], lvl: 3, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 60, bilateral: true, cue: "Hinterer Fuß auf der Sitzfläche, vorderes Knie über dem Fuß, senkrecht tief.", steps: ["Mit dem Rücken zum Stuhl stellen, einen Fußrücken hinten auf die Sitzfläche legen.", "Senkrecht absenken, bis das vordere Knie etwa 90° gebeugt ist.", "Über die vordere Ferse kraftvoll hochdrücken, nach der Hälfte Bein wechseln."], safety: "Stuhl ohne Rollen an die Wand stellen. Nur so tief, wie es für das Knie angenehm ist.", contra: ["knie_schonen", "kein_einbeinstand"], chair: true, balance: true, motion: "squat", anim: true }),
  E({ id: "EX-104", de: "Einbeinige Kniebeuge zum Stuhl", en: "Single-leg squat to chair", regions: ["beine", "huefte"], cat: "Kräftigung", pos: ["St"], req: ["stuhl"], lvl: 3, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 60, bilateral: true, cue: "Auf einem Bein langsam zum Stuhl setzen und ohne Schwung wieder aufstehen.", steps: ["Vor den Stuhl stellen, ein Bein leicht nach vorn anheben.", "Auf dem Standbein langsam absenken, bis das Gesäß die Sitzfläche berührt.", "Ohne Schwung aufstehen, nach der Hälfte Bein wechseln."], safety: "Stuhl ohne Rollen. Bei Knieschmerz beidbeinig weitermachen.", contra: ["knie_schonen", "kein_einbeinstand"], chair: true, balance: true, motion: "squat", anim: true }),
  E({ id: "EX-105", de: "Liegestütze am Schreibtisch", en: "Desk push-ups", regions: ["schultern", "ganzkoerper"], cat: "Kräftigung", pos: ["St"], req: ["tisch"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Hände an der Tischkante, Körper als Brett, Brust zur Kante.", steps: ["Hände schulterbreit an die Tischkante, Füße zurück, Körper gerade.", "Brust kontrolliert zur Kante senken, Ellbogen schräg nach hinten.", "Kraftvoll wegdrücken, ruhig weiteratmen."], safety: "Nur an einem stabilen Tisch, der nicht rutscht.", contra: ["handgelenke_schonen", "schulter_schonen"], motion: "push", anim: true }),
  E({ id: "EX-106", de: "Liegestütze mit Füßen auf dem Stuhl", en: "Decline push-ups (feet on chair)", regions: ["schultern", "ganzkoerper"], cat: "Kräftigung", pos: ["B"], req: ["stuhl", "matte"], lvl: 3, int: 3, risk: 2, ev: "E2", roles: ["haupt"], secs: 45, cue: "Füße auf der Sitzfläche, Hände am Boden, Brust tief.", steps: ["Hände schulterbreit auf die Matte, Füße auf die Sitzfläche.", "Brust kontrolliert Richtung Boden senken, Körper bleibt gerade.", "Kraftvoll hochdrücken."], safety: "Stuhl ohne Rollen. Nur mit sicherem Stand der Hände.", contra: ["kein_boden", "handgelenke_schonen", "schulter_schonen"], chair: true, motion: "push", anim: true }),
  E({ id: "EX-107", de: "Dips am Stuhl", en: "Chair dips", regions: ["schultern"], cat: "Kräftigung", pos: ["S"], req: ["stuhl"], lvl: 2, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Hände an der Sitzkante, Gesäß vor dem Stuhl, Ellbogen nach hinten beugen.", steps: ["Vorn auf die Sitzkante setzen, Hände neben dem Gesäß greifen.", "Gesäß vor den Stuhl schieben und durch Beugen der Ellbogen absenken.", "Aus den Armen hochdrücken, Schultern bleiben tief."], safety: "Stuhl ohne Rollen, an die Wand gestellt. Nur bis etwa 90° im Ellbogen.", contra: ["schulter_schonen", "handgelenke_schonen"], chair: true, motion: "push", anim: true }),
  E({ id: "EX-108", de: "Standwaage", en: "Single-leg hip hinge", regions: ["beine", "huefte", "ruecken"], cat: "Kräftigung", pos: ["St"], req: [], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, bilateral: true, cue: "Auf einem Bein mit langem Rücken nach vorn neigen, freies Bein lang nach hinten.", steps: ["Hüftbreit stehen, Gewicht auf ein Bein, Knie leicht gebeugt.", "Oberkörper und freies Bein wie eine Wippe bewegen, Rücken bleibt lang.", "Über die Hüftstreckung aufrichten, nach der Hälfte wechseln."], safety: "Bei Unsicherheit eine Hand am Tisch.", contra: ["kein_einbeinstand", "keine_rumpfbeuge"], balance: true, motion: "squat", anim: true }),
  E({ id: "EX-109", de: "Sprungkniebeugen", en: "Jump squats", regions: ["beine", "ganzkoerper"], cat: "Kräftigung", pos: ["St"], req: [], lvl: 3, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Tief setzen, explosiv abspringen, leise und weich landen.", steps: ["Hüftbreit stehen, Arme vor dem Körper.", "In die Kniebeuge, dann kraftvoll nach oben abspringen.", "Weich über die Fußballen landen und direkt in die nächste Kniebeuge."], safety: "Nur mit festem Schuhwerk und freiem Platz. Bei Knie- oder Beckenbodenbeschwerden ohne Sprung.", contra: ["knie_schonen", "keine_schnellen"], motion: "squat", anim: true }),
  E({ id: "EX-110", de: "Burpees ohne Sprung", en: "Step-back burpees", regions: ["ganzkoerper"], cat: "Kräftigung", pos: ["St"], req: [], lvl: 2, int: 3, risk: 2, ev: "E2", roles: ["haupt"], secs: 45, cue: "Hände auf den Boden, Füße nacheinander zurück in den Stütz, zurück und aufrichten.", steps: ["Aus dem Stand in die Hocke, Hände schulterbreit auf den Boden.", "Füße nacheinander nach hinten in den Stütz setzen.", "Füße nacheinander zurück, aufrichten und die Arme über Kopf strecken."], safety: "Nur auf rutschfestem Boden. Bei Schwindel aufhören.", contra: ["kein_boden", "handgelenke_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-111", de: "Bergsteiger am Schreibtisch", en: "Desk mountain climbers", regions: ["ganzkoerper", "huefte"], cat: "Aktivierung", pos: ["St"], req: ["tisch"], lvl: 2, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Hände an der Tischkante, Knie zügig im Wechsel Richtung Brust.", steps: ["Hände an die Tischkante, Füße zurück, Körper schräg und gerade.", "Ein Knie zügig Richtung Brust ziehen und zurücksetzen.", "Im Wechsel weiter, die Hüfte bleibt ruhig."], safety: "Nur an einem stabilen Tisch, der nicht rutscht.", contra: ["handgelenke_schonen", "keine_schnellen"], motion: "march", anim: true }),
  E({ id: "EX-112", de: "Wandsitz mit Fersenheben", en: "Wall sit with heel raises", regions: ["beine", "sprunggelenke"], cat: "Kräftigung", pos: ["St"], req: ["wand"], lvl: 3, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, cue: "Im Wandsitz abwechselnd die Fersen heben, Knie über den Fersen.", steps: ["Rücken an die Wand, hinuntergleiten, bis die Knie etwa 90° gebeugt sind.", "Abwechselnd oder gleichzeitig die Fersen heben und senken.", "Halten, ruhig atmen, dann wieder hochschieben."], safety: "Nur so tief, wie es für die Knie angenehm ist.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-113", de: "Ausfallschritt mit Knieheben", en: "Reverse lunge to knee drive", regions: ["beine", "huefte"], cat: "Kräftigung", pos: ["St"], req: [], lvl: 3, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 60, bilateral: true, cue: "Schritt zurück in den Ausfall, dann das hintere Knie kraftvoll nach vorn oben ziehen.", steps: ["Aufrecht stehen, Hände an die Hüften.", "Großer Schritt zurück, beide Knie beugen.", "Hochdrücken und das hintere Knie bis Hüfthöhe nach vorn ziehen, nach der Hälfte wechseln."], safety: "Bei Unsicherheit eine Hand am Tisch.", contra: ["knie_schonen", "kein_einbeinstand"], balance: true, motion: "squat", anim: true }),
  E({ id: "EX-114", de: "Unterarmstütz auf der Matte", en: "Forearm plank on the floor", regions: ["ruecken", "ganzkoerper"], cat: "Kräftigung", pos: ["B"], req: ["matte"], lvl: 2, int: 2, risk: 2, ev: "E2", roles: ["haupt"], secs: 45, cue: "Unterarme unter den Schultern, Körper von Kopf bis Ferse gerade.", steps: ["Unterarme schulterbreit auf die Matte, Füße hüftbreit hinten.", "Bauch und Gesäß anspannen, den Körper wie ein Brett halten.", "Ruhig weiteratmen, bei Zittern sauber ablegen."], contra: ["kein_boden"], motion: "push", anim: true }),
  E({ id: "EX-115", de: "Seitstütz am Schreibtisch", en: "Desk side plank", regions: ["ruecken", "huefte"], cat: "Kräftigung", pos: ["St"], req: ["tisch"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, bilateral: true, cue: "Unterarm seitlich auf den Tisch, Körper schräg und gerade, die Hüfte nicht absacken lassen.", steps: ["Seitlich zum Tisch stellen, Unterarm auf die Tischplatte.", "Füße weit weg setzen, Körper von Kopf bis Fuß gerade spannen.", "Halten, nach der Hälfte die Seite wechseln."], safety: "Nur an einem stabilen Tisch.", contra: ["schulter_schonen"], motion: "push", anim: true }),
  E({ id: "EX-116", de: "Kniebeuge mit Drücken (Band)", en: "Band squat to press", regions: ["beine", "schultern", "ganzkoerper"], cat: "Kräftigung", pos: ["St"], req: ["band"], lvl: 2, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, cue: "Auf dem Band in die Kniebeuge, beim Aufrichten die Arme nach oben strecken.", steps: ["Auf die Bandmitte stellen, Enden auf Schulterhöhe halten.", "In die Kniebeuge, die Brust bleibt aufrecht.", "Kraftvoll aufrichten und die Arme nach oben strecken."], safety: "Band vorher auf Risse prüfen.", contra: ["knie_schonen", "kein_ueberkopf", "schulter_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-117", de: "Kreuzheben mit Band", en: "Band deadlift", regions: ["huefte", "ruecken", "beine"], cat: "Kräftigung", pos: ["St"], req: ["band"], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 45, cue: "Band unter den Füßen, Hüfte nach hinten, mit langem Rücken aufrichten.", steps: ["Hüftbreit auf die Bandmitte stellen, Enden greifen.", "Hüfte nach hinten schieben, der Rücken bleibt lang.", "Durch Hüftstreckung aufrichten, Gesäß fest."], safety: "Band vorher auf Risse prüfen.", contra: ["keine_rumpfbeuge"], motion: "squat", anim: true }),
  E({ id: "EX-118", de: "Kettlebell-Swing", en: "Kettlebell swing", regions: ["huefte", "ganzkoerper"], cat: "Kräftigung", pos: ["St"], req: ["kettlebell"], lvl: 3, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 40, cue: "Explosiv aus der Hüfte, die Arme sind nur Seile, die Kettlebell schwebt bis Brusthöhe.", steps: ["Kettlebell vor den Füßen, Hüfte nach hinten, greifen.", "Zwischen den Beinen nach hinten schwingen, dann die Hüfte explosiv strecken.", "Oben Gesäß fest, die Kettlebell fällt zurück – direkt weiter."], safety: "Nur mit freiem Raum ringsum. Leichtes Gewicht, der Rücken bleibt lang.", contra: ["keine_rumpfbeuge", "keine_schnellen"], motion: "squat", anim: true }),
  E({ id: "EX-119", de: "Klimmzug-Negativ am Türreck", en: "Negative pull-up on the door bar", regions: ["schultern", "bws"], cat: "Kräftigung", pos: ["St"], req: ["klimmzug", "stuhl"], lvl: 3, int: 3, risk: 2, ev: "E3", roles: ["haupt"], secs: 40, cue: "Mit Hilfe des Stuhls oben einsteigen und in 3–5 s langsam ablassen.", steps: ["Stuhl unter die Stange stellen, oben in Kinnhöhe greifen.", "Füße lösen und den Körper in 3–5 s langsam ablassen.", "Wieder auf den Stuhl steigen und wiederholen."], safety: "Nur eine fest montierte, geprüfte Stange und ein Stuhl ohne Rollen.", contra: ["kein_ueberkopf", "schulter_schonen", "handgelenke_schonen"], chair: true, motion: "shoulders", anim: true }),
  E({ id: "EX-120", de: "Treppen-Sprints", en: "Stair sprints", regions: ["beine", "ganzkoerper"], cat: "Aktivierung", pos: ["St"], req: ["treppe"], lvl: 3, int: 3, risk: 1, ev: "E2", roles: ["haupt"], secs: 60, cue: "Ein Stockwerk zügig hoch, jede Stufe, Hand am Geländer – langsam hinunter.", steps: ["Hand am Geländer, aufrecht stehen.", "Zügig ein Stockwerk hochlaufen, jede Stufe nehmen.", "Langsam hinuntergehen und dabei erholen, dann wiederholen."], safety: "Geländer nutzen. Bei Atemnot, Brustdruck oder Schwindel sofort aufhören.", contra: ["knie_schonen", "keine_schnellen"], motion: "march", anim: true }),
  E({ id: "EX-121", de: "Hampelmann", en: "Jumping jacks", regions: ["ganzkoerper"], cat: "Aktivierung", pos: ["St"], req: [], lvl: 2, int: 3, risk: 1, ev: "E2", roles: ["ein", "haupt"], secs: 40, cue: "Locker springen, Arme über den Kopf, leise landen.", steps: ["Aufrecht stehen, Füße zusammen.", "Beine auseinander springen, Arme seitlich nach oben.", "Zurück und im Rhythmus weiter."], safety: "Bei Knie- oder Beckenbodenbeschwerden die Variante ohne Sprung wählen.", contra: ["kein_ueberkopf", "knie_schonen", "keine_schnellen"], motion: "march", anim: true }),
  E({ id: "EX-122", de: "Drücken im Türrahmen", en: "Doorway isometric press", regions: ["schultern", "bws"], cat: "Kräftigung", pos: ["St"], req: ["wand"], lvl: 2, int: 2, risk: 0, ev: "E2", roles: ["haupt"], secs: 40, cue: "Hände in Brusthöhe gegen den Türrahmen, 10 s mit voller Kraft drücken, lösen.", steps: ["In den Türrahmen stellen, Hände auf Brusthöhe an beide Seiten.", "10 s mit voller Kraft nach außen drücken und dabei weiteratmen.", "Lösen, kurz ausschütteln, wiederholen."], contra: ["schulter_schonen"], motion: "push", anim: true }),
  E({ id: "EX-123", de: "Tempo-Kniebeuge 3-1-3", en: "Tempo squat 3-1-3", regions: ["beine", "huefte"], cat: "Kräftigung", pos: ["St"], req: [], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, cue: "3 s hinunter, 1 s unten halten, 3 s hoch – langsam macht schwer.", steps: ["Hüftbreit stehen, Arme nach vorn.", "In 3 s tief beugen, unten 1 s halten.", "In 3 s aufrichten, ohne oben auszuruhen."], safety: "Nur so tief, wie es für die Knie angenehm ist.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-124", de: "Brustwirbelsäule über die Stuhllehne strecken", en: "Thoracic extension over the chair back", regions: ["bws"], cat: "Mobilisation", pos: ["S"], req: ["stuhl"], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt", "aus"], secs: 40, cue: "Hände hinter den Kopf, über die Lehne nach hinten strecken, Blick schräg nach oben.", steps: ["Aufrecht sitzen, die Lehne liegt unter den Schulterblättern.", "Hände locker hinter den Kopf, Ellbogen zeigen nach vorn.", "Über die Lehne nach hinten strecken und zurück, langsam wiederholen."], safety: "Nur mit stabiler Lehne. Den Kopf nicht in den Nacken fallen lassen.", contra: ["nacken_sanft"], chair: true, motion: "reach", anim: true }),
  E({ id: "EX-125", de: "Faden einfädeln am Schreibtisch", en: "Desk thread the needle", regions: ["bws", "schultern"], cat: "Mobilisation", pos: ["St"], req: ["tisch"], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["haupt", "aus"], secs: 50, bilateral: true, cue: "Eine Hand am Tisch, den anderen Arm unter dem Körper durchschieben und weit aufdrehen.", steps: ["Vorgeneigt stehen, eine Hand auf dem Tisch.", "Den freien Arm unter dem Stützarm hindurchschieben.", "Dann weit zur Decke aufdrehen, der Blick folgt, nach der Hälfte wechseln."], contra: [], motion: "twist", anim: true }),
  E({ id: "EX-126", de: "Tiefe Hocke mit Stütze", en: "Supported deep squat hold", regions: ["huefte", "sprunggelenke", "beine"], cat: "Mobilisation", pos: ["St"], req: ["tisch"], lvl: 2, int: 1, risk: 1, ev: "E2", roles: ["haupt", "aus"], secs: 45, cue: "An der Tischkante festhalten, tief in die Hocke sinken, Fersen bleiben am Boden.", steps: ["Vor den Tisch stellen, Hände an die Kante, Füße etwas breiter als die Hüfte.", "Langsam tief in die Hocke sinken, Brust aufrecht.", "Halten, Gewicht sanft von Fuß zu Fuß verlagern, mit den Armen hochziehen."], safety: "Nur so tief, wie es für Knie und Hüfte angenehm ist.", contra: ["knie_schonen"], balance: true, motion: "squat", anim: true }),
  E({ id: "EX-127", de: "Kosaken-Verlagerung", en: "Cossack shifts", regions: ["huefte", "beine"], cat: "Mobilisation", pos: ["St"], req: [], lvl: 2, int: 2, risk: 1, ev: "E2", roles: ["haupt"], secs: 50, cue: "Breiter Stand, Gewicht zu einer Seite in die Hocke verlagern, das andere Bein bleibt lang.", steps: ["Weit stehen, Fußspitzen leicht nach außen.", "Gewicht zu einer Seite schieben und in dieses Knie beugen.", "Das andere Bein bleibt gestreckt, langsam zur anderen Seite wechseln."], safety: "Bei Unsicherheit eine Hand am Tisch.", contra: ["knie_schonen"], motion: "squat", anim: true }),
  E({ id: "EX-128", de: "Taube am Schreibtisch", en: "Desk pigeon stretch", regions: ["huefte"], cat: "Dehnung", pos: ["St"], req: ["tisch"], lvl: 2, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 60, bilateral: true, cue: "Unterschenkel quer auf den Tisch, mit langem Rücken nach vorn neigen.", steps: ["Vor den Tisch stellen, den Unterschenkel quer auf die Tischplatte legen.", "Den Oberkörper mit langem Rücken über das Bein neigen.", "Halten, ruhig atmen, nach der Hälfte wechseln."], safety: "Nur mit stabilem Tisch in passender Höhe. Kein Druck im Knie.", contra: ["knie_schonen"], motion: "stretch", anim: true }),
  E({ id: "EX-129", de: "Beinrückseite am Stuhl", en: "Chair hamstring stretch", regions: ["beine"], cat: "Dehnung", pos: ["St"], req: ["stuhl"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 50, bilateral: true, cue: "Ferse auf die Sitzfläche, Bein gestreckt, mit langem Rücken nach vorn kippen.", steps: ["Vor den Stuhl stellen, eine Ferse auf die Sitzfläche legen.", "Bein lang, Zehen zu dir, Rücken gerade.", "Aus der Hüfte nach vorn neigen, halten, Seite wechseln."], safety: "Stuhl ohne Rollen. Nur bis zu deutlichem Zug, nie bis zum Schmerz.", contra: ["kein_einbeinstand"], chair: true, balance: true, motion: "stretch", anim: true }),
  E({ id: "EX-130", de: "Lat-Dehnung am Schreibtisch", en: "Desk lat stretch", regions: ["schultern", "ruecken", "bws"], cat: "Dehnung", pos: ["St"], req: ["tisch"], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 45, cue: "Hände auf den Tisch, Hüfte nach hinten schieben, die Brust sinkt zwischen den Armen.", steps: ["Einen Schritt zurück vom Tisch, Hände schulterbreit auf die Platte.", "Hüfte nach hinten schieben, bis Arme und Rücken eine Linie bilden.", "Brust sanft sinken lassen, halten und ruhig atmen."], contra: ["schulter_schonen"], motion: "stretch", anim: true }),
  E({ id: "EX-131", de: "Hüftbeuger-Dehnung kniend am Stuhl", en: "Kneeling couch stretch with chair", regions: ["huefte", "beine"], cat: "Dehnung", pos: ["B"], req: ["stuhl", "matte"], lvl: 2, int: 1, risk: 2, ev: "E2", roles: ["aus"], secs: 60, bilateral: true, cue: "Hinterer Fußrücken auf der Sitzfläche, Knie auf der Matte, Oberkörper aufrichten.", steps: ["Mit dem Rücken zum Stuhl knien, einen Fußrücken auf die Sitzfläche legen.", "Das andere Bein vorn aufstellen, den Oberkörper aufrichten.", "Gesäß anspannen, Becken einrollen, halten und wechseln."], safety: "Polster unter das Knie. Intensiv – nur so weit wie angenehm.", contra: ["kein_boden", "nicht_knien", "knie_schonen"], chair: true, motion: "stretch", anim: true }),
  E({ id: "EX-132", de: "Langsame Nacken-Halbkreise", en: "Slow neck half circles", regions: ["nacken"], cat: "Mobilisation", pos: ["S", "St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 40, cue: "Kinn zur Brust, dann langsam im Halbkreis zu einer Schulter und zur anderen.", steps: ["Aufrecht sitzen, Schultern locker.", "Kinn zur Brust, dann langsam im Halbkreis zu einer Schulter.", "Über die Mitte zur anderen Seite, ruhig im Wechsel."], safety: "Nicht in den Nacken überstrecken. Bei Schwindel oder Kribbeln aufhören.", contra: ["nacken_sanft"], motion: "neck", anim: true }),
  E({ id: "EX-133", de: "Unterarme am Schreibtisch dehnen", en: "Desk wrist flexor stretch", regions: ["handgelenke"], cat: "Dehnung", pos: ["St"], req: ["tisch"], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["haupt", "aus"], secs: 40, cue: "Handflächen auf den Tisch, Finger zeigen zu dir, Gewicht sanft nach hinten.", steps: ["Vor den Tisch stellen, Handflächen auf die Platte, Finger zeigen zu dir.", "Arme gestreckt, Gewicht langsam nach hinten verlagern.", "Halten, dann die Handrücken auflegen und wiederholen."], contra: ["handgelenke_schonen"], motion: "wrist", anim: true }),
  E({ id: "EX-134", de: "Wadendehnung an der Stufe", en: "Step calf stretch", regions: ["sprunggelenke", "beine"], cat: "Dehnung", pos: ["St"], req: ["treppe"], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 50, cue: "Fußballen auf der Stufenkante, Fersen langsam unter die Kante sinken lassen.", steps: ["Hand am Geländer, Fußballen auf die Kante der untersten Stufe.", "Fersen langsam absenken, bis die Wade zieht.", "Halten, ruhig atmen, langsam wieder hoch."], safety: "Geländer nutzen.", contra: [], motion: "calf", anim: true }),
  E({ id: "EX-135", de: "Lockere Vorbeuge", en: "Ragdoll forward fold", regions: ["ruecken", "beine", "entspannung"], cat: "Dehnung", pos: ["St"], req: [], lvl: 1, int: 1, risk: 1, ev: "E2", roles: ["aus"], secs: 40, cue: "Knie weich, den Oberkörper locker nach vorn hängen lassen, Ellbogen greifen.", steps: ["Hüftbreit stehen, Knie leicht gebeugt.", "Den Oberkörper langsam nach vorn sinken lassen, Ellbogen fassen.", "Locker hin und her pendeln, dann Wirbel für Wirbel aufrollen."], safety: "Langsam aufrollen. Bei Schwindel oder hohem Blutdruck auslassen.", contra: ["keine_rumpfbeuge"], motion: "stretch", anim: true }),
  E({ id: "EX-136", de: "Seitdehnung am Türrahmen", en: "Doorframe side stretch", regions: ["bws", "ruecken", "schultern"], cat: "Dehnung", pos: ["St"], req: ["wand"], lvl: 1, int: 1, risk: 0, ev: "E2", roles: ["aus"], secs: 45, bilateral: true, cue: "Seitlich zum Türrahmen, mit dem äußeren Arm über Kopf greifen und die Hüfte wegschieben.", steps: ["Seitlich neben den Türrahmen stellen.", "Mit dem äußeren Arm über Kopf an den Rahmen greifen.", "Hüfte sanft wegschieben, die ganze Seite wird lang, dann wechseln."], contra: ["kein_ueberkopf", "schulter_schonen"], motion: "sidebend", anim: true }),
  E({ id: "EX-137", de: "Wirbelsäulen-Welle im Stand", en: "Standing spinal wave", regions: ["ruecken", "bws"], cat: "Mobilisation", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 40, cue: "Knie weich, Wirbel für Wirbel nach vorn einrollen und fließend wieder aufrichten.", steps: ["Hüftbreit stehen, Knie weich.", "Kinn zur Brust, Wirbel für Wirbel nach vorn einrollen.", "Vom Becken aus wieder aufrollen, die Brust öffnen, fließend wiederholen."], contra: ["keine_rumpfbeuge"], motion: "stretch", anim: true }),
  E({ id: "EX-138", de: "Schulterkreise mit gestrecktem Arm", en: "Straight-arm shoulder circles", regions: ["schultern"], cat: "Mobilisation", pos: ["St"], req: [], lvl: 1, int: 1, risk: 0, ev: "E3", roles: ["ein", "haupt"], secs: 50, bilateral: true, cue: "Gestreckter Arm, maximal großer, langsamer Kreis – der Rumpf bleibt ruhig.", steps: ["Aufrecht stehen, Faust ballen, Rumpf fest.", "Den Arm gestreckt langsam nach vorn oben, hinten und unten kreisen.", "Groß und kontrolliert, nach der Hälfte Arm und Richtung wechseln."], contra: ["schulter_schonen"], motion: "shoulders", anim: true }),
];

export const BREATH_ID = "EX-042";

export const REGION_LABEL: Record<Region, string> = {
  nacken: "Nacken", schultern: "Schultern", bws: "Brustwirbelsäule", ruecken: "Rücken",
  handgelenke: "Handgelenke", huefte: "Hüfte", beine: "Beine", sprunggelenke: "Sprunggelenke",
  ganzkoerper: "Ganzkörper", entspannung: "Entspannung",
};
export const EQUIP_LABEL: Record<Equip, string> = {
  stuhl: "Stuhl ohne Rollen", tisch: "Schreibtisch", wand: "Wand / Türrahmen", band: "Widerstandsband",
  hantel: "Leichte Kurzhantel", matte: "Gymnastikmatte", rolle: "Faszienrolle", ball: "Kleiner Ball", treppe: "Treppe oder Stufe", kettlebell: "Kettlebell (leicht)", klimmzug: "Klimmzugstange (Türreck)", miniband: "Mini-Band (Loop)",
};
export const TAG_LABEL: Record<Tag, string> = {
  kein_boden: "Nicht auf den Boden", nicht_knien: "Nicht knien", knie_schonen: "Knie schonen",
  kein_ueberkopf: "Keine Überkopf-Bewegung", schulter_schonen: "Schulter schonen",
  handgelenke_schonen: "Handgelenke nicht belasten", kein_einbeinstand: "Kein Einbeinstand",
  keine_rumpfbeuge: "Keine Rumpfbeuge nach vorn", nacken_sanft: "Nacken nur sanft",
  keine_schnellen: "Keine schnellen Bewegungen",
};
export const NEIGHBORS: Record<Region, Region[]> = {
  nacken: ["schultern", "bws"], schultern: ["nacken", "bws"], bws: ["schultern", "ruecken"],
  ruecken: ["bws", "huefte"], handgelenke: ["schultern"], huefte: ["beine", "ruecken"],
  beine: ["huefte", "sprunggelenke"], sprunggelenke: ["beine"], ganzkoerper: [], entspannung: ["nacken"],
};

export type PosMode = "sitzen" | "stehen" | "gemischt";
export interface GenInput {
  minutes: number; focus: Region; posMode: PosMode; intensity: 1 | 2 | 3;
  energy: "erschoepft" | "normal" | "munter"; equipment: Equip[]; chairStable: boolean;
  exclusions: Tag[]; blocked: string[]; experience: 1 | 2 | 3; floorOk: boolean;
  recent: string[]; seed: number;
  /** Regel R2: nach Beschwerde Intensität je Region für 7 Tage begrenzt */
  regionCap?: Partial<Record<Region, 1 | 2 | 3>>;
  /** Regel V2: in dieser Woche bereits bewegte Regionen (für Abwechslung bei Ganzkörper) */
  weekRegions?: Region[];
  /** nur unauffällige Übungen (z. B. während eines Online-Meetings) */
  discreet?: boolean;
  /** Schwerpunkt: „kraft“ = Kräftigung in kleinen Dosen, „puls“ = zügiger Kreislauf-Snack,
   *  „power“ = fordernde Kräftigung & Kreislauf (Power-Pause), „mobil“ = tiefer mobilisieren und dehnen */
  goal?: "kraft" | "puls" | "power" | "mobil";
}
export interface Item { ex: Exercise; role: Role; secs: number; total: number; transition: number; why: string[]; pos?: Pos;
  /** Ad-hoc im Player angepasst: Stufe (−2 … +2) und wie man die Übung jetzt ausführt */
  level?: number; adjCue?: string }
export interface Routine { items: Item[]; totalSecs: number; targetSecs: number; notes: string[]; excludedCount: number }

const ENERGY_CAP = { erschoepft: 1, normal: 3, munter: 3 } as const;

/** Harte Ausschlussregeln. Gibt den Grund zurück oder null. */
export function hardExclusion(ex: Exercise, i: GenInput): string | null {
  const eq = new Set(i.equipment);
  if (ex.req.some((r) => !eq.has(r))) return "Hilfsmittel fehlt";
  if (ex.contra.some((t) => i.exclusions.includes(t))) return "Deine Ausschlüsse";
  const posOk =
    i.posMode === "sitzen" ? ex.pos.includes("S")
      : i.posMode === "stehen" ? ex.pos.includes("St")
        : ex.pos.includes("S") || ex.pos.includes("St") || (ex.pos.includes("B") && i.floorOk);
  if (!posOk) return "Position";
  if (ex.pos.every((p) => p === "B") && (!i.floorOk || !eq.has("matte") || i.exclusions.includes("kein_boden"))) return "Boden nicht freigegeben";
  const cap = Math.min(i.intensity, ENERGY_CAP[i.energy]);
  if (ex.int > cap) return "Intensität";
  if (ex.lvl > i.experience) return "Schwierigkeit";
  if (i.regionCap && ex.regions.some((r) => (i.regionCap?.[r] ?? 3) < ex.int)) return "Nach Beschwerde vorerst sanft";
  if (i.blocked.includes(ex.id)) return "Gesperrt";
  if (i.discreet && !ex.discreet) return "Nicht unauffällig";
  if (ex.chair && !i.chairStable) return "Stuhl nicht standfest";
  if (ex.risk >= 2 && !i.floorOk) return "Zusätzliche Freigabe nötig";
  if (ex.balance && !eq.has("wand") && !eq.has("tisch")) return "Keine Stütze";
  return null;
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const MAX_POS_CHANGES: Record<number, number> = { 2: 0, 3: 1, 5: 1, 8: 2, 10: 2, 15: 3, 20: 3 };

const SLOT_PLAN: Record<number, [number, number, number]> = {
  2: [1, 1, 1], 3: [1, 3, 1], 5: [1, 4, 1], 8: [2, 6, 2], 10: [2, 8, 2], 15: [3, 8, 2], 20: [4, 10, 3],
};

export function itemSecs(ex: Exercise, factor = 1) {
  const base = Math.round((ex.secs * factor) / 5) * 5;
  return ex.bilateral ? base * 2 + 5 : base;
}

function posOf(ex: Exercise, mode: PosMode): Pos {
  if (mode === "sitzen") return "S";
  if (mode === "stehen") return "St";
  return ex.pos.includes("S") && !ex.pos.includes("St") ? "S" : ex.pos.includes("St") ? "St" : ex.pos[0];
}

export function generate(i: GenInput): Routine {
  const notes: string[] = [];
  const cap = Math.min(i.intensity, ENERGY_CAP[i.energy]);
  if (cap < i.intensity) notes.push("Heute sanfter, weil du dich erschöpft fühlst.");
  if (i.goal === "power") notes.push("Power-Pause: fordernder als sonst – bei Schmerz oder Schwindel sofort leichter weitermachen.");
  const pool = EXERCISES.filter((e) => !hardExclusion(e, i));
  const excludedCount = EXERCISES.length - pool.length;
  const rand = rng(i.seed);
  const [nIn, nMain, nOut] = SLOT_PLAN[i.minutes] ?? SLOT_PLAN[5];
  const focusSet = new Set<Region>(i.focus === "ganzkoerper" ? [] : [i.focus]);
  const neighbor = new Set<Region>(NEIGHBORS[i.focus]);
  const used = new Set<string>();
  const covered = new Set<Region>();

  const score = (ex: Exercise, role: Role, prev?: Exercise): { s: number; why: string[] } => {
    const why: string[] = [];
    let f = 0.2;
    if (i.focus === "ganzkoerper") {
      const fresh = ex.regions.some((r) => !covered.has(r));
      f = fresh ? 1 : 0.4;
      if (fresh) why.push(`ergänzt ${REGION_LABEL[ex.regions[0]]}`);
      if (i.weekRegions && ex.regions.some((r) => r !== "ganzkoerper" && r !== "entspannung" && !i.weekRegions!.includes(r))) {
        f = Math.min(1, f + 0.3); why.unshift("diese Woche noch nicht bewegt");
      }
    } else if (ex.regions.some((r) => focusSet.has(r))) { f = 1; why.push(`passt zu Fokus ${REGION_LABEL[i.focus]}`); }
    else if (ex.regions.some((r) => neighbor.has(r))) f = 0.6;
    const phase = ex.roles.includes(role) ? 1 : 0;
    const p = prev ? posOf(prev, i.posMode) : posOf(ex, i.posMode);
    const cont = posOf(ex, i.posMode) === p ? 1 : 0.5;
    if (cont === 1 && prev) why.push(i.posMode === "sitzen" ? "im Sitzen" : "kein Positionswechsel");
    const novelty = i.recent.filter((id) => id === ex.id).length === 0 ? 1 : 0.4;
    if (novelty === 1 && i.recent.length > 0) why.push("neu für dich diese Woche");
    let s = 0.3 * f + 0.15 * phase + 0.1 * cont + 0.1 * novelty + 0.2 * (role === "aus" ? (ex.int === 1 ? 1 : 0) : 0.5) + (ex.anim ? 0.05 : 0);
    if (prev && Math.abs(prev.int - ex.int) > 1) s -= 0.2;
    if (prev && i.focus === "ganzkoerper" && prev.regions[0] === ex.regions[0]) s -= 0.15;
    if (role === "aus" && ex.id === BREATH_ID) { s += 0.1; why.push("ruhiger Ausklang"); }
    if (role === "ein" && ex.int === 1) why.push("sanfter Einstieg");
    if (i.goal === "kraft" && role === "haupt" && ex.cat === "leichte Kräftigung") { s += 0.25; why.unshift("Kraft in kleinen Dosen"); }
    if (i.goal === "puls" && role === "haupt" && ex.int >= 3) { s += 0.35; why.unshift("Puls-Snack: kurz und zügig"); }
    if (i.goal === "power" && role === "haupt") {
      if (ex.cat === "Kräftigung") { s += 0.5; why.unshift("fordernde Kräftigung"); }
      else if (ex.int >= 3) { s += 0.3; why.unshift("bringt den Puls hoch"); }
      else if (ex.int <= 1) s -= 0.35;
    }
    if (i.goal === "mobil" && role !== "ein") {
      if (ex.cat === "Dehnung") { s += 0.45; why.unshift("tiefe Dehnung"); }
      else if (ex.cat === "Mobilisation") { s += 0.4; why.unshift("mehr Beweglichkeit"); }
      if (ex.int >= 3) s -= 0.4;
    }
    if (i.discreet && ex.discreet) why.push("unauffällig");
    return { s, why: why.slice(0, 2) };
  };

  const pick = (role: Role, prev?: Exercise, allowRepeat = false) => {
    const cands = pool
      .filter((e) => (!used.has(e.id) || (allowRepeat && e.id === BREATH_ID)) && e.roles.includes(role))
      .map((e) => ({ e, ...score(e, role, prev) }))
      .sort((a, b) => b.s - a.s);
    if (!cands.length) return null;
    const top = cands.slice(0, 3);
    const c = top[Math.floor(rand() * top.length)];
    used.add(c.e.id); c.e.regions.forEach((r) => covered.add(r));
    return c;
  };

  const chosen: { ex: Exercise; role: Role; why: string[] }[] = [];
  const add = (role: Role, n: number) => {
    for (let k = 0; k < n; k++) {
      const c = pick(role, chosen[chosen.length - 1]?.ex, role === "aus" && k === n - 1);
      if (c) chosen.push({ ex: c.e, role, why: c.why.length ? c.why : ["passt zu deinen Einstellungen"] });
    }
  };
  add("ein", nIn); add("haupt", nMain); add("aus", nOut);

  // Hauptteil nach Position gruppieren (Sitzen vor Stehen), Intensität sanft ansteigend
  const main = chosen.filter((c) => c.role === "haupt").sort((a, b) =>
    (posOf(a.ex, i.posMode) === "S" ? 0 : 1) - (posOf(b.ex, i.posMode) === "S" ? 0 : 1) || a.ex.int - b.ex.int);
  // Zügige Übungen (Intensität 3) nicht ans Ende des Hauptteils: eine moderate Übung danach sorgt für sanften Übergang
  if (main.length > 1 && main[main.length - 1].ex.int === 3) {
    const k = main.findIndex((c) => c.ex.int === 2);
    if (k >= 0) main.push(...main.splice(k, 1));
  }
  const ordered = [...chosen.filter((c) => c.role === "ein"), ...main, ...chosen.filter((c) => c.role === "aus")];
  // Letzte Übung immer sanft (Regel 14.7): notfalls ruhige Atmung anhängen
  const last = ordered[ordered.length - 1];
  if (last && last.ex.int > 1) {
    const calm = pool.find((e) => e.id === BREATH_ID) ?? pool.find((e) => e.int === 1 && e.roles.includes("aus") && !used.has(e.id));
    const any = calm ?? pool.find((e) => e.int === 1 && !used.has(e.id));
    if (any) { used.add(any.id); ordered.push({ ex: any, role: "aus", why: ["ruhiger Ausklang"] }); }
  }

  // Regel 14.7: keine Intensitätssprünge > 1 – zu steile Übung durch eine moderate ersetzen (ähnliche Region bevorzugt)
  const smoothInts = (arr: typeof ordered) => {
    const out = [...arr];
    for (let pass = 0; pass < 6; pass++) {
      let changed = false;
      for (let k = 1; k < out.length; k++) {
        const a = out[k - 1].ex, b = out[k].ex;
        if (Math.abs(a.int - b.int) <= 1) continue;
        const hiIdx = a.int > b.int ? k - 1 : k, hi = out[hiIdx];
        const rep = pool.filter((e) => !used.has(e.id) && e.int === 2 && e.roles.includes(hi.role))
          .sort((x, y) => Number(y.regions.some((r) => hi.ex.regions.includes(r))) - Number(x.regions.some((r) => hi.ex.regions.includes(r))))[0];
        if (rep) { used.add(rep.id); out[hiIdx] = { ex: rep, role: hi.role, why: hi.why }; }
        else out.splice(hiIdx, 1);
        changed = true; break;
      }
      if (!changed) break;
    }
    return out;
  };
  ordered.splice(0, ordered.length, ...smoothInts(ordered));

  const target = i.minutes * 60;
  // Flexible Übungen (Sitzen oder Stehen) übernehmen die Position der vorigen Übung: weniger Positionswechsel (Regel 14.6)
  const positions = (list: typeof ordered): Pos[] => {
    const fixed = list.map((c) => posOf(c.ex, i.posMode));
    if (i.posMode !== "gemischt") return fixed;
    const firstFixed = list.find((c) => !(c.ex.pos.includes("S") && c.ex.pos.includes("St")));
    let prev: Pos = firstFixed ? posOf(firstFixed.ex, i.posMode) : "S";
    return list.map((c) => {
      const flex = c.ex.pos.includes("S") && c.ex.pos.includes("St");
      const p = flex ? prev : posOf(c.ex, i.posMode);
      prev = p; return p;
    });
  };
  const build = (factor: number, list: typeof ordered): Item[] => {
    const ps = positions(list);
    return list.map((c, idx) => {
      const prev = list[idx - 1];
      const transition = idx === 0 ? 0 : ps[idx] !== ps[idx - 1] ? 10 : c.ex.req.some((r) => !prev.ex.req.includes(r)) && c.ex.req.length ? 15 : 5;
      const secs = itemSecs(c.ex, factor);
      return { ex: c.ex, role: c.role, secs, total: secs + transition, transition, why: c.why, pos: ps[idx] };
    });
  };
  // Regel 14.6: höchstens so viele Positionswechsel wie für die Dauer vorgesehen.
  // Übungen mit abweichender fester Position werden durch zulässige Übungen der vorherrschenden Position ersetzt.
  const changes = (l: typeof ordered) => { const ps = positions(l); return ps.filter((p, k) => k > 0 && p !== ps[k - 1]).length; };
  const maxChanges = MAX_POS_CHANGES[i.minutes] ?? 2;
  if (i.posMode === "gemischt" && changes(ordered) > maxChanges) {
    const ps = positions(ordered);
    const dominant: Pos = ps.filter((p) => p === "S").length >= ps.filter((p) => p === "St").length ? "S" : "St";
    for (let k = 0; k < ordered.length && changes(ordered) > maxChanges; k++) {
      const c = ordered[k];
      const flex = c.ex.pos.includes("S") && c.ex.pos.includes("St");
      if (flex || posOf(c.ex, i.posMode) === dominant) continue;
      const repl = pool
        .filter((e) => !used.has(e.id) && e.roles.includes(c.role) && e.int <= c.ex.int && e.pos.includes(dominant)
          && e.int >= Math.max(ordered[k - 1]?.ex.int ?? 1, ordered[k + 1]?.ex.int ?? 1) - 1)
        .sort((a, b) => Number(b.regions.some((r) => c.ex.regions.includes(r))) - Number(a.regions.some((r) => c.ex.regions.includes(r))))[0];
      if (repl) { used.add(repl.id); ordered[k] = { ex: repl, role: c.role, why: ["weniger Positionswechsel"] }; }
    }
  }
  let list = ordered;
  let best: Item[] = build(1, list);
  const sum = (it: Item[]) => it.reduce((a, b) => a + b.total, 0);
  for (let guard = 0; guard < 12; guard++) {
    let found: Item[] | null = null;
    for (let f = 0.6; f <= 1.6; f += 0.05) {
      const it = build(f, list);
      const d = sum(it) - target;
      if (d <= 10 && d >= -20) { found = it; break; }
    }
    if (found) { best = found; break; }
    const s1 = sum(build(0.6, list));
    if (s1 > target + 10 && list.filter((c) => c.role === "haupt").length > 1) {
      const idx = list.map((c) => c.role).lastIndexOf("haupt");
      list = list.filter((_, k) => k !== idx);
    } else {
      const extra = pick("haupt", list[list.length - 1]?.ex);
      if (!extra) { best = build(1.6, list); break; }
      const insertAt = list.map((c) => c.role).lastIndexOf("haupt") + 1;
      list = [...list.slice(0, insertAt), { ex: extra.e, role: "haupt" as Role, why: extra.why.length ? extra.why : ["passt zu deinen Einstellungen"] }, ...list.slice(insertAt)];
    }
    best = build(1, list);
  }
  // Abnahmekriterium A1: nie mehr als 10 s über der gewählten Dauer
  for (let guard = 0; sum(best) > target + 10 && guard < 20; guard++) {
    let fixed: Item[] | null = null;
    for (let f = 1.6; f >= 0.5; f -= 0.05) { const it = build(f, list); if (sum(it) <= target + 10) { fixed = it; break; } }
    if (fixed) { best = fixed; break; }
    const idx = list.map((c) => c.role).lastIndexOf("haupt");
    if (idx < 0) break;
    list = list.filter((_, k) => k !== idx);
    best = build(1, list);
  }
  // Regel 14.7 nach der Zeitanpassung erneut sichern: sanfteste Übung ans Ende
  if (best.length && best[best.length - 1].ex.int > 1) {
    const k = list.map((c) => c.ex.int).lastIndexOf(1);
    if (k >= 0) {
      list = [...list.slice(0, k), ...list.slice(k + 1), list[k]];
      let fixed = build(1, list);
      for (let f = 1.6; f >= 0.5; f -= 0.05) { const it = build(f, list); if (sum(it) <= target + 10) { fixed = it; break; } }
      best = fixed;
    }
  }
  // Regel 14.7 zuletzt nochmals sichern (Zeitanpassung kann Übungen hinzufügen oder entfernen)
  if (list.some((c, k) => k > 0 && Math.abs(c.ex.int - list[k - 1].ex.int) > 1)) {
    list = smoothInts(list);
    let fixed = build(1, list);
    for (let f = 1.6; f >= 0.5; f -= 0.05) { const it = build(f, list); if (sum(it) <= target + 10) { fixed = it; break; } }
    best = fixed;
  }
  if (sum(best) < target - 20) notes.push(`Mit deinen Einstellungen passen nur ${fmt(sum(best))} Minuten. Die Pause ist kürzer.`);
  return { items: best, totalSecs: sum(best), targetSecs: target, notes, excludedCount };
}

/** Alternative für Tauschen / Leichter: gleiche Rolle, zulässig, gleiche oder niedrigere Intensität. */
export function alternative(r: Routine, idx: number, i: GenInput, easier: boolean): Item | null {
  const cur = r.items[idx];
  const inRoutine = new Set(r.items.map((x) => x.ex.id));
  const pool = EXERCISES.filter((e) => !hardExclusion(e, i) && !inRoutine.has(e.id) && e.roles.includes(cur.role)
    && (easier ? e.int < cur.ex.int || (e.int === cur.ex.int && e.lvl < cur.ex.lvl) || e.int === 1 : e.int <= cur.ex.int));
  const curated = easier ? DETAILS[cur.ex.id]?.easier : undefined;
  const curatedEx = curated ? pool.find((e) => e.id === curated) : undefined;
  if (curatedEx) { const secs = itemSecs(curatedEx); return { ex: curatedEx, role: cur.role, secs, total: secs + cur.transition, transition: cur.transition, why: ["leichtere Variante"], pos: cur.pos }; }
  const sameRegion = pool.filter((e) => e.regions.some((g) => cur.ex.regions.includes(g)));
  const pickFrom = sameRegion.length ? sameRegion : pool;
  if (!pickFrom.length) return null;
  const ex = pickFrom[(i.seed + idx) % pickFrom.length];
  const secs = itemSecs(ex);
  return { ex, role: cur.role, secs, total: secs + cur.transition, transition: cur.transition, why: [easier ? "leichtere Alternative" : "Alternative gleicher Phase"] };
}

/* ───────── Ad-hoc leichter / schwerer im laufenden Player ─────────
   Reihenfolge: 1) kuratierte Variante (DETAILS.easier/harder), 2) passende Übung derselben Phase und Region eine
   Stufe leichter/schwerer, 3) gleiche Übung mit angepasster Dauer und Ausführungs-Hinweis.
   „Schwerer“ ist eine bewusste Entscheidung im Moment: erlaubt eine Stufe über Profil-Intensität/Erfahrung,
   aber nie über Ausschlüsse, Hilfsmittel, Position, Sperren und Beschwerde-Grenzen (regionCap) hinaus. */
export type Shift = -1 | 1;
const HARDER_CUE: Record<string, string> = {
  "leichte Kräftigung": "Etwas tiefer und langsamer, oben kurz halten.",
  Dehnung: "Etwas weiter in die Dehnung gehen und länger ausatmen.",
  Mobilisation: "Bewegung größer machen, Endposition kurz halten.",
  Aktivierung: "Tempo etwas erhöhen, Bewegung größer.",
  Haltungswechsel: "Jede Position zwei Sekunden länger halten.",
  Entspannung: "Langsamer ausatmen, länger lösen.",
};
const EASIER_CUE = "Kleiner und ruhiger bewegen, nur im angenehmen Bereich.";
export function shiftItem(cur: Item, i: GenInput, dir: Shift, taken: Set<string>, seed = 0): Item {
  const level = Math.max(-2, Math.min(2, (cur.level ?? 0) + dir));
  const ii: GenInput = dir > 0 ? { ...i, intensity: Math.min(3, i.intensity + 1) as 1 | 2 | 3, experience: Math.min(3, i.experience + 1) as 1 | 2 | 3, energy: i.energy === "erschoepft" ? "normal" : i.energy } : i;
  const ok = (e: Exercise) => e.id !== cur.ex.id && !taken.has(e.id) && !hardExclusion(e, ii) && e.roles.includes(cur.role);
  const step = (e: Exercise) => (e.int - cur.ex.int) * 2 + (e.lvl - cur.ex.lvl);
  const curated = DETAILS[cur.ex.id]?.[dir > 0 ? "harder" : "easier"];
  let ex = curated ? EXERCISES.find((e) => e.id === curated && ok(e)) : undefined;
  if (!ex) {
    const cands = EXERCISES.filter((e) => ok(e) && e.regions.some((g) => cur.ex.regions.includes(g)) && (dir > 0 ? step(e) > 0 : step(e) < 0 || (step(e) === 0 && e.risk < cur.ex.risk)))
      .map((e) => ({ e, d: Math.abs(step(e)), r: e.regions.filter((g) => cur.ex.regions.includes(g)).length, c: e.cat === cur.ex.cat ? 1 : 0 }))
      .sort((a, b) => a.d - b.d || b.c - a.c || b.r - a.r);
    const best = cands.filter((x) => x.d === cands[0]?.d && x.c === cands[0]?.c);
    ex = best.length ? best[(seed >>> 0) % best.length].e : undefined;
  }
  if (ex) {
    const secs = itemSecs(ex);
    const pos = cur.pos && ex.pos.includes(cur.pos) ? cur.pos : posOf(ex, i.posMode);
    return { ex, role: cur.role, secs, total: secs + cur.transition, transition: cur.transition, why: [dir > 0 ? "schwerere Variante" : "leichtere Variante"], pos, level };
  }
  const raw = dir > 0 ? Math.min(cur.secs + 20, cur.secs * 1.25) : Math.max(15, cur.secs * 0.75);
  const secs = Math.max(15, Math.round(raw / 5) * 5);
  const adjCue = level === 0 ? undefined : level > 0 ? (HARDER_CUE[cur.ex.cat] ?? "Etwas langsamer und kontrollierter, mehr Spannung.") : EASIER_CUE;
  return { ...cur, secs, total: secs + cur.transition, why: [dir > 0 ? "länger und intensiver" : "kürzer und sanfter"], level, adjCue };
}

export function fmt(secs: number) {
  const m = Math.floor(secs / 60); const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Sechs Körperbereiche für die Vielfaltsregel V2 */
export const AREA_GROUPS: { label: string; regions: Region[] }[] = [
  { label: "Nacken und Schultern", regions: ["nacken", "schultern"] },
  { label: "Brustwirbelsäule und Rücken", regions: ["bws", "ruecken"] },
  { label: "Handgelenke", regions: ["handgelenke"] },
  { label: "Hüfte", regions: ["huefte"] },
  { label: "Beine", regions: ["beine"] },
  { label: "Sprunggelenke", regions: ["sprunggelenke"] },
];

/* ───────── Ergänzende Übungsinhalte (Datenmodell 15.1): Atmung, typische Fehler, Korrektur, Varianten ─────────
   Fachlicher Entwurf des Produktteams – vor Veröffentlichung durch Physiotherapie zu prüfen. */
export interface ExerciseDetail { breath: string; errors: string[]; fix: string; easier?: string; harder?: string }
const D = (breath: string, errors: string[], fix: string, easier?: string, harder?: string): ExerciseDetail => ({ breath, errors, fix, easier, harder });
const CALM = "Ruhig und gleichmäßig weiteratmen, nicht pressen.";
export const DETAILS: Record<string, ExerciseDetail> = {
  "EX-001": D(CALM, ["Zu schnelles Tempo", "Blick auf das Handy"], "Tempo so wählen, dass Sprechen leicht möglich ist.", "EX-037"),
  "EX-002": D(CALM, ["Oberkörper schwankt", "Knie zu hoch gerissen"], "Bauch leicht fest, Knie nur locker anheben.", "EX-037", "EX-005"),
  "EX-003": D("Beim Heben ausatmen, beim Senken einatmen.", ["Gewicht auf den Außenkanten", "Fersen fallen ab"], "Gewicht über den großen Zeh, langsam absenken.", "EX-037"),
  "EX-004": D("Beim Absenken einatmen, beim Aufrichten ausatmen.", ["Knie fallen nach innen", "Fersen heben ab", "Rücken rundet sich"], "Knie zeigen in Richtung Fußspitzen, Gewicht auf die ganze Sohle.", "EX-007", undefined),
  "EX-005": D(CALM, ["Rumpf kippt nach hinten", "Standbein knickt ein"], "Aufrecht bleiben, Hand am Tisch zur Sicherheit.", "EX-002"),
  "EX-006": D("Beim Anspannen ausatmen.", ["Luft anhalten", "Hohlkreuz"], "Atmung fließen lassen, Becken neutral.", undefined, "EX-004"),
  "EX-007": D("Beim Aufstehen ausatmen.", ["Schwung holen", "Knie fallen nach innen"], "Füße hüftbreit, langsam und ohne Schwung.", "EX-006", "EX-004"),
  "EX-008": D(CALM, ["Füße überkreuzen", "Zu große Schritte"], "Kleine Schritte, Füße parallel.", "EX-002"),
  "EX-009": D(CALM, ["Kopf schiebt nach vorn", "Arme schwingen aktiv mit"], "Kopf lang machen, nur die Schultern kreisen.", "EX-014", "EX-013"),
  "EX-010": D("In der Dehnung langsam ausatmen.", ["Schulter zieht mit hoch", "Kopf dreht statt neigt"], "Schulter aktiv sinken lassen, Blick bleibt vorn.", "EX-014"),
  "EX-011": D(CALM, ["Zu schnell", "Kinn hebt sich"], "Langsam drehen, Kinn bleibt waagerecht.", "EX-010"),
  "EX-012": D(CALM, ["Kinn senkt sich zur Brust", "Schultern ziehen hoch"], "Kinn waagerecht nach hinten schieben, wie ein Doppelkinn.", "EX-014"),
  "EX-013": D("Beim Zusammenziehen ausatmen.", ["Schultern ziehen zu den Ohren", "Hohlkreuz"], "Schulterblätter nach hinten-unten, Rippen bleiben unten.", "EX-009", "EX-024"),
  "EX-014": D("Beim Fallenlassen ausatmen.", ["Zu wenig lösen"], "Schultern wirklich fallen lassen."),
  "EX-015": D("In der Dehnung langsam ausatmen.", ["Ellbogen über Schulterhöhe", "Hohlkreuz"], "Ellbogen auf Schulterhöhe, Bauch leicht fest.", "EX-016"),
  "EX-016": D("Beim Öffnen einatmen.", ["Kopf drückt nach vorn", "Hohlkreuz"], "Hände nur locker am Kopf, Brustbein hebt sich.", "EX-013", "EX-015"),
  "EX-017": D("Beim Öffnen einatmen, beim Schließen ausatmen.", ["Becken dreht mit", "Arm wird über Schulterhöhe gerissen"], "Becken bleibt nach vorn, Bewegung aus der Brust.", "EX-018"),
  "EX-018": D("Beim Drehen ausatmen.", ["Becken dreht mit", "Zug an der Stuhllehne mit Schwung"], "Füße flach, Becken ruhig, sanft drehen.", "EX-016", "EX-017"),
  "EX-019": D("Rund beim Ausatmen, lang beim Einatmen.", ["Nur der Kopf bewegt sich"], "Bewegung aus der ganzen Wirbelsäule.", "EX-042", "EX-043"),
  "EX-020": D("Beim Strecken einatmen.", ["Hohlkreuz", "Schultern ziehen hoch"], "Rippen bleiben unten, Schultern weg von den Ohren.", "EX-016", "EX-022"),
  "EX-021": D("Beim Neigen ausatmen.", ["Oberkörper kippt nach vorn"], "Nur zur Seite neigen, wie zwischen zwei Glasscheiben.", "EX-018"),
  "EX-022": D(CALM, ["Rücken löst sich von der Wand", "Arme werden erzwungen"], "Nur so weit, wie Rücken und Arme an der Wand bleiben.", "EX-016"),
  "EX-023": D("Beim Absenken einatmen, beim Wegdrücken ausatmen.", ["Hüfte knickt ein", "Ellbogen weit seitlich"], "Körper gerade, Ellbogen schräg nach hinten.", "EX-016"),
  "EX-024": D("Beim Auseinanderziehen ausatmen.", ["Schultern ziehen hoch", "Band schnellt zurück"], "Schultern unten, langsam zurückführen.", "EX-013", "EX-025"),
  "EX-025": D("Beim Ziehen ausatmen.", ["Rumpf lehnt nach hinten", "Schultern ziehen hoch"], "Rumpf ruhig, Ellbogen nah am Körper.", "EX-024"),
  "EX-026": D(CALM, ["Ellbogen löst sich vom Körper"], "Handtuch zwischen Ellbogen und Körper klemmen.", "EX-013"),
  "EX-027": D("Beim Heben ausatmen.", ["Kreisen statt gerade heben", "Kopf schiebt vor"], "Gerade nach oben und unten, Kopf lang.", "EX-014"),
  "EX-028": D("Beim Heben ausatmen.", ["Über Schulterhöhe", "Schwung"], "Nur bis Schulterhöhe, langsam.", "EX-026"),
  "EX-029": D("In der Dehnung langsam ausatmen.", ["Hohlkreuz", "Schritt zu kurz"], "Becken aufrichten, Gesäß leicht anspannen.", "EX-030"),
  "EX-030": D("In der Dehnung langsam ausatmen.", ["Hohlkreuz"], "Becken aufrichten, aufrecht sitzen.", "EX-006", "EX-029"),
  "EX-031": D("Beim Vorneigen ausatmen.", ["Rücken rundet sich", "Knie durchgestreckt"], "Rücken lang, Knie locker.", "EX-032"),
  "EX-032": D("In der Dehnung langsam ausatmen.", ["Rücken rundet sich", "Knie wird durchgedrückt"], "Aus der Hüfte neigen, Knie locker.", undefined, "EX-031"),
  "EX-033": D("In der Dehnung langsam ausatmen.", ["Hohlkreuz", "Knie zeigt nach vorn"], "Knie zeigt nach unten, Becken aufrichten.", "EX-030"),
  "EX-034": D("In der Dehnung langsam ausatmen.", ["Rücken rundet sich"], "Mit langem Rücken neigen, nur bis zu angenehmem Zug.", "EX-006"),
  "EX-035": D(CALM, ["Oberkörper kreist mit"], "Oberkörper ruhig, nur das Becken bewegt sich.", "EX-019"),
  "EX-036": D(CALM, ["Zu schnell"], "Langsame, große Kreise.", "EX-037"),
  "EX-037": D(CALM, ["Nur kleine Bewegung"], "Ganzen Bewegungsumfang nutzen.", undefined, "EX-003"),
  "EX-038": D(CALM, ["Schultern ziehen hoch"], "Schultern locker, nur die Handgelenke bewegen.", "EX-040", "EX-039"),
  "EX-039": D("In der Dehnung langsam ausatmen.", ["Zu starker Zug", "Ellbogen gebeugt"], "Nur sanft ziehen, Arm lang.", "EX-038"),
  "EX-040": D(CALM, ["Faust zu fest"], "Locker schließen, weit öffnen.", undefined, "EX-038"),
  "EX-041": D(CALM, ["Hüfte kippt seitlich", "Luft anhalten"], "Becken waagerecht, Finger an der Stütze.", "EX-036"),
  "EX-042": D("Etwa 4 Sekunden ein, 6 Sekunden aus.", ["Zu tief einatmen", "Schultern heben sich"], "Ruhig in den Bauch atmen, Ausatmung länger."),
  "EX-043": D("Rund beim Ausatmen, lang beim Einatmen.", ["Handgelenke abgeknickt belastet", "Bewegung nur im Nacken"], "Hände unter den Schultern, Bewegung aus der ganzen Wirbelsäule.", "EX-019"),
  "EX-044": D(CALM, ["Zu schnell rollen", "Auf schmerzhaften Stellen verharren"], "Langsam rollen, Druck über die Arme dosieren.", "EX-032"),
  "EX-045": D("Beim Heben ausatmen, beim Senken einatmen.", ["Schultern ziehen hoch", "Über Schulterhöhe", "Schwung"], "Schultern tief, langsam und ohne Schwung.", "EX-009", "EX-049"),
  "EX-046": D("Beim Heben ausatmen.", ["Hohlkreuz", "Schwung aus dem Rücken"], "Rumpf ruhig, nur bis Schulterhöhe.", "EX-020", "EX-049"),
  "EX-047": D("Beim Ziehen ausatmen.", ["Rumpf lehnt nach hinten", "Ellbogen sinken ab"], "Ellbogen auf Schulterhöhe, Schulterblätter zusammen.", "EX-013", undefined),
  "EX-048": D("Beim Drücken ausatmen.", ["Schultern rollen nach vorn", "Band schnellt zurück"], "Schultern hinten-unten, langsam zurückführen.", "EX-023", undefined),
  "EX-049": D("Beim Drücken ausatmen.", ["Hohlkreuz", "Schultern zu den Ohren"], "Rippen unten, Schultern weg von den Ohren.", "EX-045", undefined),
  "EX-050": D("Beim Beugen ausatmen.", ["Ellbogen wandern nach vorn", "Handgelenke knicken ab"], "Ellbogen am Körper, Handgelenke gerade.", "EX-040", undefined),
  "EX-051": D("Ruhig weiteratmen, nicht pressen.", ["Knie vor den Zehen", "Luft anhalten"], "Knie über den Fersen, nur bis zum angenehmen Winkel.", "EX-007", undefined),
  "EX-052": D("Beim Hochdrücken ausatmen.", ["Vorderes Knie fällt nach innen", "Oberkörper kippt vor"], "Knie zeigt zu den Zehen, aufrecht bleiben.", "EX-029", undefined),
  "EX-053": D("Beim Strecken ausatmen.", ["Hohlkreuz", "Bein zu hoch"], "Nur so weit, wie das Becken ruhig bleibt.", "EX-006", "EX-052"),
  "EX-054": D("Ruhig weiteratmen, nicht pressen.", ["Hüfte knickt ein", "Schultern zu den Ohren"], "Körper gerade, Bauch und Gesäß leicht fest.", "EX-023", undefined),
  "EX-055": D("Beim Absenken einatmen, beim Aufrichten ausatmen.", ["Knie fallen nach innen", "Rücken rundet sich"], "Knie zu den Zehen, Rücken lang.", "EX-004", undefined),
  "EX-056": D("Beim Heben ausatmen.", ["Hüfte kippt seitlich", "Zu schnell absenken"], "Becken waagerecht, langsam senken.", "EX-003", undefined),
  "EX-057": D("Beim Drücken ausatmen, nicht pressen.", ["Luft anhalten", "Schultern ziehen hoch"], "Weiteratmen, Schultern tief.", undefined, "EX-048"),
  "EX-058": D(CALM, ["Zurücklehnen", "Bein fällt schnell ab"], "Aufrecht bleiben, langsam absenken.", undefined, "EX-007"),
  "EX-059": D("Während der Spannung ruhig weiteratmen.", ["Luft anhalten", "Rundrücken"], "Aufrecht sitzen, nur sanft anspannen.", undefined, "EX-054"),
  "EX-060": D("Beim Senken ausatmen.", ["Kopf schiebt nach vorn", "Hohlkreuz"], "Hals lang, Kinn leicht zurück.", undefined, "EX-013"),
  "EX-061": D(CALM, ["Blick bleibt auf dem Handy"], "Wirklich weit wegschauen, etwa durchs Fenster."),
  "EX-062": D(CALM, ["Zu viel Kraft"], "Locker und genau tippen."),
  "EX-063": D(CALM, ["Zurücklehnen", "Füße stampfen"], "Aufrecht sitzen, leise und gleichmäßig.", undefined, "EX-002"),
  "EX-064": D("4 s ein, 4 s halten, 4 s aus, 4 s halten.", ["Luft stark anhalten", "Schultern heben sich"], "Haltephasen locker, ohne Druck.", "EX-042"),
  "EX-065": D("Beim Drehen ausatmen.", ["Becken dreht mit", "Schwung"], "Becken bleibt vorn, Bewegung aus der Brust.", undefined, "EX-017"),
  "EX-066": D("Beim Neigen ausatmen.", ["Oberkörper kippt nach vorn", "Gesäß hebt ab"], "Beide Sitzbeinhöcker bleiben am Stuhl.", "EX-019", "EX-021"),
  "EX-067": D(CALM, ["Oberkörper schwingt mit", "Zu großer Schwung zu Beginn"], "Rumpf ruhig, Bewegung langsam steigern.", "EX-035"),
  "EX-068": D(CALM, ["Becken kippt seitlich", "Zu großer Schwung"], "Rumpf ruhig, locker pendeln.", "EX-035"),
  "EX-069": D("In der Dehnung langsam ausatmen.", ["Ferse hebt ab", "Fuß zeigt nach außen"], "Ferse am Boden, Fußspitze zeigt nach vorn.", "EX-036"),
  "EX-070": D(CALM, ["Schultern ziehen hoch", "Zu große Kreise"], "Schultern tief, kleine ruhige Kreise.", "EX-009", "EX-045"),
  "EX-071": D("In der Dehnung langsam ausatmen.", ["Schulter zieht hoch", "Zu starker Zug"], "Schulter sinken lassen, nur sanft neigen.", "EX-010"),
  "EX-072": D("Beim Öffnen einatmen.", ["Hohlkreuz", "Kopf schiebt nach vorn"], "Rippen unten, Hals lang.", "EX-013", "EX-015"),
  "EX-073": D("Beim Zurückneigen einatmen.", ["Zu weit nach hinten", "Kopf fällt in den Nacken"], "Nur sanft, Blick bleibt nach vorn oben.", "EX-019"),
  "EX-074": D(CALM, ["Luft anhalten", "Finger klammern am Tisch"], "Nur leicht abstützen, ruhig atmen.", undefined, "EX-079"),
  "EX-075": D(CALM, ["Zu schnelle Kopfbewegung", "Standbein knickt ein"], "Langsam drehen, Knie leicht gebeugt.", "EX-041"),
  "EX-076": D("Beim Heben ausatmen.", ["Oberkörper neigt zur Seite", "Fuß dreht nach außen"], "Oberkörper aufrecht, Fußspitze nach vorn.", "EX-006", "EX-052"),
  "EX-077": D(CALM, ["Rundrücken", "Zu schnell"], "Aufrecht, kontrolliertes Tempo.", "EX-002"),
  "EX-078": D(CALM, ["Hüfte knickt ab", "Zehen krallen"], "Körper bleibt eine Linie, Bewegung aus den Sprunggelenken.", undefined, "EX-074"),
  "EX-079": D(CALM, ["Blick auf die Füße", "Zu große Schritte"], "Blick nach vorn, kleine Schritte, Stütze in Reichweite.", "EX-074"),
  "EX-080": D("In der Dehnung langsam ausatmen.", ["Handflächen lösen sich", "Zu starker Zug"], "Nur bis zu angenehmem Zug.", "EX-040"),
  "EX-081": D(CALM, ["Zu viel Kraft"], "Locker und fließend bewegen."),
  "EX-082": D(CALM, ["Ellbogen wandern vom Körper"], "Ellbogen bleiben am Körper.", undefined, "EX-083"),
  "EX-083": D("Beim Heben ausatmen.", ["Unterarme heben ab", "Zu schweres Gewicht"], "Leichtes Gewicht, Unterarme bleiben liegen.", "EX-082"),
  "EX-084": D(CALM, ["Schultern ziehen hoch"], "Schultern locker, nur die Hände bewegen."),
  "EX-085": D("Gleichmäßig weiteratmen; sprechen sollte noch in kurzen Sätzen möglich sein.", ["Zu schnell gestartet", "Geländer losgelassen"], "Tempo so wählen, dass kurze Sätze möglich bleiben.", "EX-001", undefined),
  "EX-086": D("Beim Hochsteigen ausatmen.", ["Nur Fußspitze auf der Stufe", "Knie fällt nach innen"], "Ganzer Fuß auf der Stufe, Knie über den Zehen.", "EX-005", undefined),
  "EX-087": D("Kräftig und gleichmäßig atmen, nicht pressen.", ["Oberkörper lehnt zurück", "Zu kurzer Armschwung"], "Aufrecht, Arme aktiv mitnehmen.", "EX-002", undefined),
  "EX-088": D("Gleichmäßig weiteratmen.", ["Schultern ziehen hoch", "Knie fallen nach innen"], "Schultern locker, Knie zeigen nach außen.", "EX-008", undefined),
  "EX-089": D("Bei jedem Schlag kurz ausatmen.", ["Arm wird durchgeschlagen", "Schultern verkrampfen"], "Arm nicht ganz strecken, Schultern locker.", "EX-009", undefined),
  "EX-090": D("Beim Absenken ein-, beim Strecken ausatmen.", ["Knie fallen nach innen", "Fersen heben ab"], "Kontrolliert trotz Tempo, Knie zu den Zehen.", "EX-004", undefined),
  "EX-091": D("Beim Anspannen einatmen, beim Lösen lang ausatmen.", ["Zu starke Spannung", "Luft lange anhalten"], "Nur mittlere Spannung, beim Lösen bewusst nachspüren."),
  "EX-092": D("Ruhig und natürlich atmen.", ["Gedanken schweifen ab"], "Freundlich zum nächsten Körperteil zurückkehren."),
  "EX-093": D("Zwei Atemzüge ein durch die Nase, einen langen aus durch den Mund.", ["Zu kräftig einatmen", "Ausatmung zu kurz"], "Ausatmung deutlich länger als die Einatmung.", "EX-042"),
  "EX-094": D(CALM, ["Zu wild schütteln"], "Locker und angenehm, kein Kraftaufwand.", undefined, "EX-087"),
  "EX-095": D("Beim Absenken ein-, beim Aufrichten ausatmen.", ["Rücken rundet sich", "Knie fallen nach innen"], "Brust aufrecht, Knie zu den Zehen.", "EX-055", undefined),
  "EX-096": D("Beim Aufrichten ausatmen.", ["Rundrücken", "Gewicht weit vom Körper"], "Rücken lang, Kettlebell nah am Körper.", "EX-031", undefined),
  "EX-097": D(CALM, ["Oberkörper kippt zur Seite", "Schulter zieht hoch"], "Aufrecht, Schultern auf gleicher Höhe.", "EX-001", undefined),
  "EX-098": D("Ruhig weiteratmen, nicht pressen.", ["Füße verlieren den Boden", "Schultern sacken schmerzhaft durch"], "Nur so viel Gewicht abgeben, wie es angenehm ist.", "EX-020", "EX-099"),
  "EX-099": D("Beim Ziehen ausatmen.", ["Arme beugen sich", "Schwung"], "Arme lang, Bewegung nur aus den Schulterblättern.", "EX-098", undefined),
  "EX-100": D(CALM, ["Knie fallen nach innen", "Oberkörper schwankt"], "Knie zeigen nach außen, Band bleibt gespannt.", "EX-008", undefined),
  "EX-101": D("Beim Öffnen ausatmen.", ["Rumpf lehnt zurück", "Füße heben ab"], "Aufrecht, Füße bleiben am Boden.", "EX-006", "EX-100"),
  "EX-102": D("Beim Öffnen ausatmen.", ["Ellbogen lösen sich vom Körper"], "Ellbogen bleiben am Körper.", "EX-013", "EX-026"),
  "EX-103": D("Beim Absenken ein-, beim Hochdrücken ausatmen.", ["Vorderes Knie fällt nach innen", "Oberkörper kippt weit vor"], "Knie zeigt zu den Zehen, Oberkörper aufrecht.", "EX-052"),
  "EX-104": D("Beim Absenken ein-, beim Aufstehen ausatmen.", ["Fallen lassen statt kontrolliert setzen", "Knie fällt nach innen"], "Langsam setzen, Knie bleibt über dem Fuß.", "EX-007"),
  "EX-105": D("Beim Absenken ein-, beim Wegdrücken ausatmen.", ["Hüfte hängt durch", "Ellbogen weit seitlich"], "Bauch und Gesäß fest, Ellbogen etwa 45° zum Körper.", "EX-023", "EX-106"),
  "EX-106": D("Beim Absenken ein-, beim Hochdrücken ausatmen.", ["Hüfte knickt ein", "Kopf hängt"], "Körper von Kopf bis Fuß gerade, Blick zum Boden.", "EX-105"),
  "EX-107": D("Beim Absenken ein-, beim Hochdrücken ausatmen.", ["Schultern ziehen zu den Ohren", "Zu tief abgesenkt"], "Schultern tief, nur bis zum rechten Winkel.", "EX-023"),
  "EX-108": D("Beim Vorneigen ein-, beim Aufrichten ausatmen.", ["Rücken rundet sich", "Hüfte dreht auf"], "Hüfte bleibt waagerecht, Rücken lang.", "EX-053"),
  "EX-109": D("Beim Absprung ausatmen.", ["Harte, laute Landung", "Knie fallen nach innen"], "Leise landen, Knie über den Füßen.", "EX-090"),
  "EX-110": D("Gleichmäßig weiteratmen.", ["Hüfte hängt im Stütz durch", "Zu hastig"], "Kurz sauber im Stütz ankommen, dann zurück.", "EX-090"),
  "EX-111": D("Gleichmäßig und kräftig atmen.", ["Hüfte wippt hoch", "Schultern hinter den Händen"], "Schultern über den Händen, Becken ruhig.", "EX-002"),
  "EX-112": D("Ruhig weiteratmen, nicht pressen.", ["Knie vor den Zehen", "Luft anhalten"], "Füße weit genug vor, Knie über den Fersen.", "EX-051"),
  "EX-113": D("Beim Hochdrücken ausatmen.", ["Vorderes Knie fällt nach innen", "Oberkörper kippt"], "Rumpf fest, Knie über dem Fuß.", "EX-052"),
  "EX-114": D("Ruhig weiteratmen, nicht pressen.", ["Hüfte hängt durch", "Gesäß ragt hoch"], "Becken leicht einrollen, Körper gerade.", "EX-054", "EX-115"),
  "EX-115": D("Ruhig weiteratmen.", ["Hüfte sackt ab", "Schulter zieht zum Ohr"], "Hüfte hoch, Schulter weg vom Ohr.", "EX-054"),
  "EX-116": D("Beim Strecken ausatmen.", ["Hohlkreuz oben", "Knie fallen nach innen"], "Rippen unten, Knie zu den Zehen.", "EX-055"),
  "EX-117": D("Beim Aufrichten ausatmen.", ["Rundrücken", "Zug aus den Armen"], "Arme lang, die Hüfte macht die Arbeit.", "EX-031"),
  "EX-118": D("Oben kurz und kräftig ausatmen.", ["Aus den Armen heben", "Kniebeuge statt Hüftbeuge"], "Hüfte nach hinten schieben, Arme locker.", "EX-096"),
  "EX-119": D("Beim Ablassen gleichmäßig ausatmen.", ["Fallenlassen", "Schultern sacken ein"], "Schulterblätter aktiv nach unten, langsam ablassen.", "EX-099"),
  "EX-120": D("Kräftig atmen, nicht pressen.", ["Nur Fußspitzen auf der Stufe", "Geländer losgelassen"], "Ganzer Fuß auf die Stufe, Hand am Geländer.", "EX-085"),
  "EX-121": D("Gleichmäßig weiteratmen.", ["Harte Landung", "Schultern verkrampfen"], "Auf den Fußballen leise landen.", "EX-088"),
  "EX-122": D("Während der Spannung weiteratmen, nicht pressen.", ["Luft anhalten", "Schultern ziehen hoch"], "Atmung fließen lassen, Schultern tief.", "EX-057"),
  "EX-123": D("Beim Absenken ein-, beim Aufrichten ausatmen.", ["Zu schnell", "Knie fallen nach innen"], "Zählen hilft: drei – eins – drei.", "EX-004", "EX-103"),
  "EX-124": D("Beim Strecken einatmen.", ["Bewegung nur im Nacken", "Hohlkreuz statt Brust"], "Rippen unten, Bewegung aus der Brustwirbelsäule.", "EX-016"),
  "EX-125": D("Beim Aufdrehen ein-, beim Einfädeln ausatmen.", ["Becken dreht stark mit", "Zu schnell"], "Becken ruhig, Bewegung aus der Brust.", "EX-017"),
  "EX-126": D("Ruhig in den Bauch atmen.", ["Fersen heben ab", "Rücken rundet stark"], "Füße weiter, Zehen etwas nach außen.", "EX-004"),
  "EX-127": D("Beim Verlagern ausatmen.", ["Knie fällt nach innen", "Ferse hebt ab"], "Knie über dem Fuß, ganze Sohle am Boden.", "EX-008"),
  "EX-128": D("In der Dehnung langsam ausatmen.", ["Rundrücken", "Knie unter Spannung"], "Knie liegt locker, aus der Hüfte neigen.", "EX-034"),
  "EX-129": D("In der Dehnung langsam ausatmen.", ["Rücken rundet sich", "Standbein überstreckt"], "Becken nach vorn kippen, Standbein locker.", "EX-032"),
  "EX-130": D("In der Dehnung langsam ausatmen.", ["Rundrücken", "Kopf hängt"], "Rücken lang, Kopf zwischen den Armen.", "EX-020"),
  "EX-131": D("In der Dehnung langsam ausatmen.", ["Hohlkreuz", "Oberkörper kippt vor"], "Becken einrollen, aufrecht bleiben.", "EX-029"),
  "EX-132": D("Ruhig und gleichmäßig weiteratmen, nicht pressen.", ["Kopf fällt in den Nacken", "Zu schnell"], "Nur der vordere Halbkreis, langsam.", "EX-011"),
  "EX-133": D("In der Dehnung langsam ausatmen.", ["Zu viel Druck", "Ellbogen gebeugt"], "Nur sanft belasten, Arme lang.", "EX-039"),
  "EX-134": D("In der Dehnung langsam ausatmen.", ["Federn", "Geländer losgelassen"], "Ruhig halten, Hand am Geländer.", "EX-069"),
  "EX-135": D("Lang ausatmen, Nacken locker.", ["Knie durchgestreckt", "Zu schnell aufgerichtet"], "Knie weich, langsam aufrollen.", "EX-031"),
  "EX-136": D("In die gedehnte Seite einatmen.", ["Oberkörper kippt nach vorn"], "Wie zwischen zwei Glasscheiben bleiben.", "EX-021"),
  "EX-137": D("Beim Einrollen aus-, beim Aufrichten einatmen.", ["Nur aus der Hüfte gebeugt"], "Jeden Wirbel einzeln bewegen.", "EX-019"),
  "EX-138": D("Ruhig und gleichmäßig weiteratmen, nicht pressen.", ["Oberkörper dreht mit", "Zu schnell"], "Langsam, der Rumpf bleibt ruhig.", "EX-070"),
};

/** Eigene Routine aus einer festen Übungsliste (Reihenfolge wie gewählt). Rollen: erste = Einstieg, letzte = Ausklang. */
export function buildCustomRoutine(ids: string[], mode: PosMode): Routine {
  const list = ids.map((id) => EXERCISES.find((e) => e.id === id)).filter((e): e is Exercise => !!e);
  let prevPos: Pos | null = null;
  const items: Item[] = list.map((ex, idx) => {
    const flex = ex.pos.includes("S") && ex.pos.includes("St");
    const p: Pos = flex && prevPos ? prevPos : posOf(ex, mode);
    const prev = list[idx - 1];
    const transition = idx === 0 ? 0 : p !== prevPos ? 10 : ex.req.some((r) => !prev.req.includes(r)) && ex.req.length ? 15 : 5;
    prevPos = p;
    const secs = itemSecs(ex);
    const role: Role = list.length > 2 && idx === 0 ? "ein" : list.length > 2 && idx === list.length - 1 ? "aus" : "haupt";
    return { ex, role, secs, total: secs + transition, transition, why: ["eigene Pause"], pos: p };
  });
  const totalSecs = items.reduce((a, b) => a + b.total, 0);
  return { items, totalSecs, targetSecs: totalSecs, notes: [], excludedCount: 0 };
}
