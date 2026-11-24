// Technik-Wissen für die Studio-Übungen (Welle 7 „Inhalt“): Atmung und typische Fehler je Bewegungsmuster,
// übungsgenaue Hinweise für die häufigsten Übungen, leichtere/schwerere Alternativen und eine Dosierungs-Orientierung.
// Fachlicher Entwurf nach gängiger Trainerpraxis (NSCA/ACSM-Lehrmaterial) – vor Veröffentlichung fachlich prüfen lassen.
import { GYM, type GEquip, type GymEx, type Pattern } from "@/data/gym";
import { getLang } from "@/i18n";

type Pair = [string, string];
/** Ein typischer Fehler mit der Korrektur – je Deutsch und Englisch. */
export interface Fix { wrong: Pair; right: Pair }
const F = (wDe: string, rDe: string, wEn: string, rEn: string): Fix => ({ wrong: [wDe, wEn], right: [rDe, rEn] });
const L = () => (getLang() === "en" ? 1 : 0);

/** Atmung je Bewegungsmuster. */
export const BREATH: Record<Pattern, Pair> = {
  knie: ["Oben einatmen und den Rumpf fest machen, beim Hochdrücken ausatmen.", "Breathe in and brace at the top, exhale as you drive up."],
  huefte: ["Vor dem Zug einatmen und den Bauch fest machen, oben ausatmen.", "Breathe in and brace before you pull, exhale at the top."],
  ausfall: ["Beim Absenken einatmen, beim Hochdrücken ausatmen.", "Inhale on the way down, exhale as you push up."],
  druck_h: ["Beim Absenken einatmen, beim Drücken ausatmen.", "Inhale as you lower, exhale as you press."],
  druck_v: ["Vor dem Drücken einatmen und den Rumpf fest machen, oben ausatmen.", "Breathe in and brace before the press, exhale at the top."],
  zug_v: ["Beim Ziehen ausatmen, beim Nachgeben einatmen.", "Exhale as you pull, inhale as you return."],
  zug_h: ["Beim Ziehen ausatmen, beim Nachgeben einatmen.", "Exhale as you pull, inhale as you return."],
  arm_bi: ["Beim Beugen ausatmen, beim Senken einatmen.", "Exhale as you curl, inhale as you lower."],
  arm_tri: ["Beim Strecken ausatmen, beim Zurückbeugen einatmen.", "Exhale as you extend, inhale as you bend back."],
  schulter: ["Beim Heben ausatmen, beim Senken einatmen.", "Exhale as you raise, inhale as you lower."],
  wade: ["Beim Hochdrücken ausatmen, beim Absenken einatmen.", "Exhale as you rise, inhale as you lower."],
  core: ["Gleichmäßig weiteratmen – nie die Luft anhalten.", "Keep breathing evenly – never hold your breath."],
  tragen: ["Kurz und ruhig atmen, der Rumpf bleibt fest.", "Take short, calm breaths and keep the trunk braced."],
  kondition: ["Rhythmisch atmen. Geht Sprechen gar nicht mehr, kurz Tempo herausnehmen.", "Breathe rhythmically. If you can't speak at all, ease off briefly."],
  mobil: ["Lang ausatmen und dabei etwas tiefer in die Position sinken.", "Exhale slowly and sink a little deeper into the position."],
};

/** Typische Fehler je Bewegungsmuster – gelten, solange es für die Übung keine eigenen gibt. */
export const PATTERN_FIXES: Record<Pattern, Fix[]> = {
  knie: [
    F("Knie fallen nach innen", "Knie über die Zehen nach außen schieben", "Knees cave in", "Push the knees out over the toes"),
    F("Fersen heben ab", "Gewicht auf dem ganzen Fuß halten", "Heels lift off", "Keep your weight on the whole foot"),
    F("Rücken rundet sich unten", "Nur so tief, wie der Rücken neutral bleibt", "Lower back rounds at the bottom", "Only go as deep as your back stays neutral"),
  ],
  huefte: [
    F("Runder Rücken", "Brust raus, Rücken lang, Gewicht nah am Körper", "Rounded back", "Chest up, long spine, weight close"),
    F("Bewegung kommt aus den Knien", "Hüfte nach hinten schieben, Knie nur leicht beugen", "Movement comes from the knees", "Push the hips back, knees only slightly bent"),
    F("Oben ins Hohlkreuz lehnen", "Oben das Gesäß anspannen statt zurückzulehnen", "Leaning back into an arch at the top", "Squeeze the glutes instead of leaning back"),
  ],
  ausfall: [
    F("Vorderes Knie kippt nach innen", "Knie über dem zweiten Zeh halten", "Front knee caves in", "Keep the knee over the second toe"),
    F("Oberkörper fällt nach vorn", "Aufrecht bleiben, Blick nach vorn", "Torso falls forward", "Stay tall, eyes forward"),
    F("Schritt zu kurz", "So weit treten, dass beide Knie etwa 90° haben", "Step too short", "Step far enough for both knees to reach about 90°"),
  ],
  druck_h: [
    F("Ellbogen weit abgespreizt", "Ellbogen etwa 45° zum Körper", "Elbows flared wide", "Elbows at about 45° to the body"),
    F("Gewicht prallt von der Brust", "Kontrolliert absenken, kurz berühren oder knapp davor stoppen", "Bouncing the weight off the chest", "Lower under control, touch lightly or stop just above"),
    F("Schultern rollen nach vorn", "Schulterblätter zusammen und nach unten halten", "Shoulders roll forward", "Keep the shoulder blades back and down"),
  ],
  druck_v: [
    F("Hohlkreuz beim Drücken", "Gesäß und Bauch fest, Rippen unten", "Arching the lower back", "Squeeze glutes and abs, ribs down"),
    F("Gewicht weit vor dem Kopf", "Senkrecht über die Körpermitte drücken", "Weight drifts in front of the head", "Press straight up over your midline"),
    F("Schwung aus den Beinen", "Beine ruhig, nur die Arme arbeiten (außer beim Push Press)", "Using leg drive", "Legs still, only the arms work (except push press)"),
  ],
  zug_v: [
    F("Schwung aus dem Körper", "Ruhig ziehen, ohne zu pendeln", "Swinging the body", "Pull smoothly without swinging"),
    F("Nur mit den Armen ziehen", "Erst Schulterblätter nach unten, dann Ellbogen zur Hüfte", "Pulling with the arms only", "Shoulder blades down first, then elbows to the hips"),
    F("Halbe Bewegung", "Unten wieder ganz lang werden", "Half reps", "Return to a full stretch at the bottom"),
  ],
  zug_h: [
    F("Rücken rundet sich", "Rücken neutral, Brust raus", "Rounded back", "Neutral back, chest up"),
    F("Schultern ziehen zu den Ohren", "Schultern tief, Ellbogen nach hinten führen", "Shoulders shrug up", "Shoulders down, drive the elbows back"),
    F("Ruckartig mit Schwung", "Am Ende kurz halten, langsam nachgeben", "Jerking with momentum", "Pause at the end, return slowly"),
  ],
  arm_bi: [
    F("Schwung aus dem Rücken", "Oberkörper ruhig – lieber leichteres Gewicht", "Swinging from the back", "Keep the torso still – go lighter if needed"),
    F("Ellbogen wandern nach vorn", "Ellbogen bleiben seitlich am Körper", "Elbows drift forward", "Keep the elbows at your sides"),
    F("Unten nicht ganz strecken", "Kontrolliert bis fast gestreckt ablassen", "Not extending at the bottom", "Lower under control to almost straight"),
  ],
  arm_tri: [
    F("Oberarme bewegen sich mit", "Oberarme fixieren, nur die Unterarme bewegen", "Upper arms move", "Fix the upper arms, move only the forearms"),
    F("Nicht ganz gestreckt", "Am Ende kurz voll strecken", "Not locking out", "Briefly reach full extension"),
    F("Zu schwer, die Schulter drückt mit", "Gewicht wählen, das sauber geht", "Too heavy, the shoulder takes over", "Pick a weight you can move cleanly"),
  ],
  schulter: [
    F("Mit Schwung gehoben", "Langsam heben, oben kurz halten", "Lifting with momentum", "Raise slowly, pause at the top"),
    F("Schultern ziehen hoch", "Schultern tief, nur bis etwa Schulterhöhe", "Shrugging the shoulders", "Shoulders down, only to about shoulder height"),
    F("Zu schweres Gewicht", "Leichter wählen – hier zählt saubere Ausführung", "Weight too heavy", "Go lighter – clean form matters most here"),
  ],
  wade: [
    F("Wippen statt voller Bewegung", "Unten dehnen, oben eine Sekunde halten", "Bouncing instead of full range", "Stretch at the bottom, hold one second at the top"),
    F("Zu schnell", "Langsam ablassen", "Too fast", "Lower slowly"),
    F("Knie arbeiten mit", "Knie ruhig halten", "Knees bend along", "Keep the knees still"),
  ],
  core: [
    F("Hohlkreuz oder Becken sackt ab", "Bauch leicht fest, Becken neutral", "Arched back or sagging hips", "Light brace, neutral pelvis"),
    F("Luft anhalten", "Ruhig weiteratmen", "Holding your breath", "Keep breathing calmly"),
    F("Zug aus Nacken oder Hüftbeugern", "Kinn leicht eingezogen, Bewegung aus dem Rumpf", "Pulling with the neck or hip flexors", "Chin slightly tucked, move from the trunk"),
  ],
  tragen: [
    F("Oberkörper kippt zur Seite", "Aufrecht bleiben, Rumpf fest", "Torso leans to the side", "Stay upright, trunk braced"),
    F("Schultern hängen nach vorn", "Schultern tief und hinten", "Shoulders slump forward", "Shoulders down and back"),
    F("Hastige Schritte", "Kurze, kontrollierte Schritte", "Rushed steps", "Short, controlled steps"),
  ],
  kondition: [
    F("Zu schnell gestartet", "Die erste Hälfte etwas ruhiger als gefühlt möglich", "Starting too fast", "Take the first half a little easier than you feel you could"),
    F("Technik bröckelt", "Tempo raus, saubere Bewegung zuerst", "Form breaks down", "Slow down, clean movement first"),
    F("Pausen nicht genutzt", "In den Pausen wirklich locker werden und ruhig atmen", "Not using the rests", "Really relax and breathe calmly in the rests"),
  ],
  mobil: [
    F("In den Schmerz gedrückt", "Ziehen ja, Schmerz nein", "Pushing into pain", "Tension yes, pain no"),
    F("Wippen", "Ruhig halten oder langsam bewegen", "Bouncing", "Hold still or move slowly"),
    F("Luft anhalten", "Lang ausatmen", "Holding your breath", "Exhale slowly"),
  ],
};

/** Übungsgenaue Hinweise für die häufigsten Übungen (ersetzen die Muster-Fehler, Tipp kommt dazu). */
const EX_TECH: Record<string, { fixes: Fix[]; tip?: Pair }> = {
  "G-01": { fixes: [
    F("Oberkörper kippt weit nach vorn", "Ellbogen unter die Stange, Brust hoch", "Torso tips far forward", "Elbows under the bar, chest up"),
    F("Knie fallen nach innen", "Knie über die Zehen nach außen schieben", "Knees cave in", "Push the knees out over the toes"),
  ], tip: ["Stange auf dem oberen Trapez, Hände eng – das macht den oberen Rücken fest.", "Bar on the upper traps, hands close – that locks in your upper back."] },
  "G-02": { fixes: [
    F("Ellbogen sinken ab", "Ellbogen hoch, die Stange liegt auf den Schultern", "Elbows drop", "Elbows high, the bar rests on the shoulders"),
    F("Oberkörper fällt nach vorn", "Aufrecht bleiben, langsamer ablassen", "Torso falls forward", "Stay upright, lower more slowly"),
  ] },
  "G-03": { fixes: [
    F("Hantel weit weg vom Körper", "Gewicht eng an der Brust halten", "Dumbbell far from the body", "Hold the weight tight to the chest"),
    F("Fersen heben ab", "Gewicht auf dem ganzen Fuß", "Heels lift off", "Weight on the whole foot"),
  ], tip: ["Die Ellbogen schieben die Knie unten sanft nach außen.", "At the bottom, let the elbows gently push the knees out."] },
  "G-04": { fixes: [
    F("Gesäß hebt unten vom Polster ab", "Nur so tief, wie das Becken liegen bleibt", "Hips lift off the pad at the bottom", "Only go as deep as your pelvis stays down"),
    F("Knie oben durchgestreckt", "Oben leicht gebeugt lassen", "Locking the knees at the top", "Keep a slight bend at the top"),
  ] },
  "G-05": { fixes: [
    F("Fersen lösen sich", "Aus der ganzen Sohle drücken", "Heels come up", "Drive through the whole foot"),
    F("Zu schnell nach unten", "Zwei Sekunden ablassen", "Dropping too fast", "Take two seconds on the way down"),
  ] },
  "G-07": { fixes: [
    F("Stange weit vor den Schienbeinen", "Stange über dem Mittelfuß, nah am Körper", "Bar far in front of the shins", "Bar over midfoot, close to the body"),
    F("Hüfte schießt zuerst hoch", "Hüfte und Schultern steigen gleichzeitig", "Hips shoot up first", "Hips and shoulders rise together"),
  ], tip: ["Vor dem Zug: Arme lang, Lat fest, das Spiel aus der Stange ziehen.", "Before the pull: long arms, tight lats, take the slack out of the bar."] },
  "G-08": { fixes: [
    F("Knie beugen zu stark – es wird eine Kniebeuge", "Knie leicht gebeugt fixieren, Hüfte nach hinten", "Too much knee bend – it turns into a squat", "Fix a soft knee bend, push the hips back"),
    F("Rücken rundet sich am Ende", "Nur bis zur Dehnung der Beinrückseite", "Back rounds at the end", "Only go down until the hamstrings stretch"),
  ] },
  "G-09": { fixes: [
    F("Hanteln schwingen vor den Beinen", "Hanteln an den Oberschenkeln entlangführen", "Dumbbells swing in front of the legs", "Slide the dumbbells along your thighs"),
    F("Rücken rundet sich am Ende", "Nur bis zur Dehnung der Beinrückseite", "Back rounds at the end", "Only go down until the hamstrings stretch"),
  ] },
  "G-10": { fixes: [
    F("Hohlkreuz oben", "Kinn zur Brust, Rippen unten, Becken einrollen", "Arching at the top", "Chin tucked, ribs down, tuck the pelvis"),
    F("Füße zu weit weg oder zu nah", "Oben stehen die Unterschenkel senkrecht", "Feet too far or too close", "At the top your shins are vertical"),
  ] },
  "G-11": { fixes: [
    F("Kniebeuge statt Hüftbewegung", "Hüfte nach hinten schieben, Knie nur leicht beugen", "Squatting instead of hinging", "Push the hips back, knees only slightly bent"),
    F("Die Arme heben die Kugel", "Der Schwung kommt aus der Hüfte, die Arme bleiben locker", "Lifting the bell with the arms", "Power comes from the hips, arms stay loose"),
  ] },
  "G-12": { fixes: [
    F("Hüfte hebt vom Polster ab", "Hüfte bleibt am Polster", "Hips lift off the pad", "Keep the hips on the pad"),
    F("Gewicht fällt zurück", "Zurück langsamer als hin", "Letting the weight drop back", "Return slower than you curl"),
  ] },
  "G-14": { fixes: [
    F("Vorderes Knie fällt nach innen", "Knie über dem Fuß halten", "Front knee caves in", "Keep the knee over the foot"),
    F("Hinterer Fuß trägt zu viel", "Gewicht vorn, hinten nur Balance", "Back foot carries too much", "Weight on the front leg, the back foot only balances"),
  ] },
  "G-15": { fixes: [
    F("Hinteres Knie schlägt auf", "Knapp über dem Boden stoppen", "Back knee slams down", "Stop just above the floor"),
    F("Schritte zu kurz", "Lange Schritte, aufrecht bleiben", "Steps too short", "Long steps, stay tall"),
  ] },
  "G-16": { fixes: [
    F("Abstoßen mit dem unteren Fuß", "Nur das obere Bein drückt dich hoch", "Pushing off with the lower foot", "Only the top leg lifts you"),
    F("Knie fällt nach innen", "Knie über dem Fuß halten", "Knee caves in", "Keep the knee over the foot"),
  ] },
  "G-18": { fixes: [
    F("Gesäß hebt von der Bank ab", "Gesäß bleibt liegen, Füße fest am Boden", "Hips lift off the bench", "Hips stay down, feet planted"),
    F("Stange prallt von der Brust", "Kontrolliert absenken, kurz berühren", "Bouncing the bar off the chest", "Lower under control, touch lightly"),
  ], tip: ["Schulterblätter vor dem Abheben zusammen und nach unten – das ist deine stabile Basis.", "Pull the shoulder blades back and down before unracking – that's your stable base."] },
  "G-19": { fixes: [
    F("Hanteln stoßen oben zusammen", "Oben über den Schultern stoppen", "Dumbbells clash at the top", "Stop above the shoulders"),
    F("Ellbogen weit abgespreizt", "Ellbogen etwa 45° zum Körper", "Elbows flared wide", "Elbows at about 45° to the body"),
  ] },
  "G-20": { fixes: [
    F("Bank zu steil eingestellt", "30–45° reichen", "Bench set too steep", "30–45° is enough"),
    F("Ellbogen weit abgespreizt", "Ellbogen etwa 45° zum Körper", "Elbows flared wide", "Elbows at about 45° to the body"),
  ] },
  "G-21": { fixes: [
    F("Schultern lösen sich vom Polster", "Schulterblätter am Polster lassen", "Shoulders come off the pad", "Keep the shoulder blades on the pad"),
    F("Griffe zu hoch eingestellt", "Griffe etwa auf Brusthöhe", "Handles set too high", "Handles at about chest height"),
  ] },
  "G-22": { fixes: [
    F("Hüfte hängt durch", "Gesäß und Bauch fest – der Körper ist ein Brett", "Hips sag", "Squeeze glutes and abs – your body is a plank"),
    F("Ellbogen weit seitlich", "Ellbogen schräg nach hinten, etwa 45°", "Elbows flared out", "Elbows angled back, about 45°"),
  ] },
  "G-23": { fixes: [
    F("Zu tief, die Schulter kippt nach vorn", "Nur bis die Oberarme etwa waagerecht sind", "Too deep, the shoulder rolls forward", "Only until the upper arms are about level"),
    F("Schultern ziehen zu den Ohren", "Schultern tief halten", "Shoulders shrug up", "Keep the shoulders down"),
  ] },
  "G-24": { fixes: [
    F("Arme beugen und strecken – es wird ein Drücken", "Ellbogenwinkel bleibt gleich", "Bending and straightening the arms – it becomes a press", "Keep the elbow angle fixed"),
    F("Zu weit nach hinten", "Nur bis zu einer leichten Dehnung", "Opening too far back", "Only to a light stretch"),
  ] },
  "G-25": { fixes: [
    F("Hohlkreuz", "Gesäß und Bauch fest, Rippen unten", "Arching the back", "Squeeze glutes and abs, ribs down"),
    F("Kopf bleibt im Weg", "Kopf kurz zurück, oben wieder unter die Stange", "Head stays in the way", "Pull the head back briefly, then under the bar at the top"),
  ] },
  "G-26": { fixes: [
    F("Hanteln weit vor dem Kopf", "Oben über den Schultern zusammenführen", "Dumbbells far in front of the head", "Bring them up over the shoulders"),
    F("Hohlkreuz", "Rücken an die Lehne, Bauch fest", "Arching the back", "Back against the bench, abs braced"),
  ] },
  "G-27": { fixes: [
    F("Sitz zu tief oder zu hoch", "Griffe starten etwa auf Schulterhöhe", "Seat too low or too high", "Handles start at about shoulder height"),
    F("Oben die Ellbogen durchschlagen", "Fast strecken, Spannung halten", "Snapping the elbows at the top", "Almost straighten, keep tension"),
  ] },
  "G-29": { fixes: [
    F("Halbe Wiederholungen", "Unten ganz lang hängen, oben Kinn über die Stange", "Half reps", "Hang long at the bottom, chin over the bar at the top"),
    F("Schwung aus den Beinen", "Ruhig ziehen, Beine leicht vor dem Körper", "Kicking with the legs", "Pull smoothly, legs slightly in front"),
  ], tip: ["Noch keine ganze Wiederholung? Negativ-Klimmzüge oder Unterstützung mit Band bauen sie auf.", "Not a full rep yet? Negatives or band-assisted pull-ups build it up."] },
  "G-30": { fixes: [
    F("Zurücklehnen mit Schwung", "Nur leicht zurück, der Oberkörper bleibt ruhig", "Leaning back with momentum", "Only lean back slightly, torso stays still"),
    F("Stange hinter den Kopf", "Vor dem Kopf zur oberen Brust ziehen", "Pulling behind the neck", "Pull in front of the head to the upper chest"),
  ] },
  "G-31": { fixes: [
    F("Zu viel Unterstützung", "So wenig wie möglich – aber jede Wiederholung sauber", "Too much assistance", "As little as possible – but every rep clean"),
    F("Schultern ziehen hoch", "Schulterblätter zuerst nach unten", "Shoulders shrug up", "Shoulder blades down first"),
  ] },
  "G-32": { fixes: [
    F("Oberkörper richtet sich auf", "Den Winkel des Oberkörpers halten", "Torso rises up", "Hold your torso angle"),
    F("Rücken rundet sich", "Rücken neutral, Bauch fest", "Back rounds", "Neutral back, abs braced"),
  ] },
  "G-33": { fixes: [
    F("Rumpf dreht auf", "Schultern parallel zum Boden halten", "Torso rotates open", "Keep the shoulders parallel to the floor"),
    F("Ellbogen zieht nach außen", "Ellbogen zur Hüfte führen", "Elbow flares out", "Drive the elbow towards the hip"),
  ] },
  "G-34": { fixes: [
    F("Oberkörper schwingt mit", "Oberkörper fast ruhig, nur leicht mitgehen", "Torso swings", "Keep the torso almost still"),
    F("Schultern ziehen zu den Ohren", "Schultern tief, Ellbogen nach hinten", "Shoulders shrug", "Shoulders down, elbows back"),
  ] },
  "G-35": { fixes: [
    F("Brust löst sich vom Polster", "Brust bleibt am Polster", "Chest leaves the pad", "Keep the chest on the pad"),
    F("Ruckartig gezogen", "Am Ende kurz halten", "Jerky pulls", "Pause briefly at the end"),
  ] },
  "G-36": { fixes: [
    F("Zu schwer, Zug aus dem Rücken", "Leichtes Gewicht, Ellbogen hoch", "Too heavy, pulling with the back", "Light weight, elbows high"),
    F("Seil zu tief gezogen", "Seil Richtung Stirn, Hände nach außen", "Pulling the rope too low", "Rope towards the forehead, hands apart"),
  ] },
  "G-37": { fixes: [
    F("Schwung aus dem Rücken", "Oberkörper ruhig – lieber leichteres Gewicht", "Swinging from the back", "Keep the torso still – go lighter if needed"),
    F("Ellbogen wandern nach vorn", "Ellbogen bleiben seitlich am Körper", "Elbows drift forward", "Keep the elbows at your sides"),
  ] },
  "G-39": { fixes: [
    F("Ellbogen wandern", "Ellbogen am Körper festhalten", "Elbows wander", "Pin the elbows to your sides"),
    F("Oberkörper drückt mit", "Aufrecht stehen, nur die Unterarme bewegen", "Leaning in with the torso", "Stand tall, move only the forearms"),
  ] },
  "G-41": { fixes: [
    F("Mit Schwung gehoben", "Langsam heben, oben kurz halten", "Swinging the weights up", "Raise slowly, pause at the top"),
    F("Hände höher als Ellbogen", "Die Ellbogen führen die Bewegung", "Hands higher than elbows", "Let the elbows lead"),
  ] },
  "G-43": { fixes: [
    F("Wippen in der Mitte", "Ganz unten dehnen, ganz oben halten", "Bouncing mid-range", "Full stretch at the bottom, hold at the top"),
    F("Zu schnell", "Langsam ablassen", "Too fast", "Lower slowly"),
  ] },
  "G-44": { fixes: [
    F("Hüfte hängt durch oder steht zu hoch", "Eine Linie von Kopf bis Ferse", "Hips sag or pike up", "One line from head to heel"),
    F("Luft anhalten", "Ruhig weiteratmen", "Holding your breath", "Keep breathing calmly"),
  ], tip: ["Gesäß leicht anspannen und die Ellbogen gedanklich zu den Füßen ziehen – so wird der Stütz intensiver.", "Squeeze the glutes lightly and think of pulling the elbows towards your feet – it makes the plank harder."] },
  "G-45": { fixes: [
    F("Hüfte sinkt ab", "Hüfte hoch – eine gerade Linie", "Hips drop", "Hips up – one straight line"),
    F("Ellbogen nicht unter der Schulter", "Ellbogen genau unter die Schulter", "Elbow not under the shoulder", "Elbow right under the shoulder"),
  ] },
  "G-46": { fixes: [
    F("Rumpf dreht mit", "Rumpf ruhig, dem Zug widerstehen", "Torso rotates", "Keep the trunk still, resist the pull"),
    F("Arme beugen", "Arme lang nach vorn strecken und halten", "Bending the arms", "Press the arms straight out and hold"),
  ] },
  "G-47": { fixes: [
    F("Ganzer Körper schwingt", "Kurz ruhig hängen, dann ohne Schwung heben", "Whole body swings", "Hang still briefly, then lift without swinging"),
    F("Nur die Beine heben", "Becken einrollen, Knie zur Brust", "Only lifting the legs", "Curl the pelvis, knees to the chest"),
  ] },
  "G-48": { fixes: [
    F("Hohlkreuz beim Ausrollen", "Nur so weit, wie der Rücken neutral bleibt", "Arching as you roll out", "Only as far as your back stays neutral"),
    F("Zurück mit der Hüfte zuerst", "Aus dem Bauch zurückrollen", "Hips lead on the way back", "Roll back from the abs"),
  ] },
  "G-49": { fixes: [
    F("Unterer Rücken hebt vom Boden ab", "Unterer Rücken bleibt am Boden", "Lower back lifts off the floor", "Keep the lower back on the floor"),
    F("Zu schnell", "Arm und Bein langsam strecken, ausatmen", "Too fast", "Extend arm and leg slowly while exhaling"),
  ] },
  "G-51": { fixes: [
    F("Schultern hängen nach vorn", "Schultern tief und hinten, aufrecht gehen", "Shoulders slump forward", "Shoulders down and back, walk tall"),
    F("Griff öffnet sich", "Fest greifen, kürzere Strecke wählen", "Grip opens", "Grip hard, choose a shorter distance"),
  ] },
  "G-53": { fixes: [
    F("Arme ziehen zuerst", "Reihenfolge: Beine – Oberkörper – Arme", "Pulling with the arms first", "Order: legs – body – arms"),
    F("Klappe ganz offen", "Stufe 4–6 reicht meist", "Damper wide open", "Setting 4–6 is usually enough"),
  ] },
  "G-63": { fixes: [
    F("Hohlkreuz im Stütz", "Im Stütz kurz Bauch fest", "Arching in the plank", "Brace briefly in the plank"),
    F("Harte Landung", "Weich in die Knie federn", "Landing hard", "Land softly through the knees"),
  ] },
  "G-65": { fixes: [
    F("Knie fallen nach innen", "Knie nach außen in Richtung Zehen", "Knees cave in", "Knees out towards the toes"),
    F("Hüfte startet zu tief", "Wie beim Kreuzheben: Schienbeine fast senkrecht", "Hips start too low", "Like a deadlift: shins almost vertical"),
  ] },
  "G-73": { fixes: [
    F("Gesäß hebt von der Bank ab", "Gesäß bleibt liegen, Füße fest", "Hips lift off the bench", "Hips stay down, feet planted"),
    F("Stange zum Hals", "Stange zur oberen Brust führen", "Bar drifts towards the neck", "Lower the bar to the upper chest"),
  ] },
  "G-74": { fixes: [
    F("Griff zu eng", "Etwa schulterbreit greifen", "Grip too narrow", "Grip about shoulder width"),
    F("Ellbogen weit seitlich", "Ellbogen nah am Körper", "Elbows flared", "Elbows close to the body"),
  ] },
  "G-77": { fixes: [
    F("Hohlkreuz", "Rücken an die Lehne, Bauch fest", "Arching the back", "Back against the bench, abs braced"),
    F("Drehung mit Schwung", "Drehen und drücken in einer ruhigen Bewegung", "Rotating with momentum", "Rotate and press in one smooth motion"),
  ] },
  "G-82": { fixes: [
    F("Rücken rundet sich", "Brust raus, Rücken neutral", "Back rounds", "Chest up, neutral back"),
    F("Oberkörper richtet sich auf", "Winkel halten, nur die Arme ziehen", "Torso rises", "Hold the angle, only the arms pull"),
  ] },
  "G-85": { fixes: [
    F("Rücken rundet sich", "Rücken neutral, Bauch fest", "Back rounds", "Neutral back, abs braced"),
    F("Schultern ziehen hoch", "Ellbogen nach hinten zur Hüfte", "Shoulders shrug", "Elbows back towards the hips"),
  ] },
  "G-86": { fixes: [
    F("Schwung aus dem Rücken", "Oberkörper ruhig", "Swinging from the back", "Keep the torso still"),
    F("Ellbogen wandern nach vorn", "Ellbogen am Körper, Daumen zeigen nach oben", "Elbows drift forward", "Elbows at your sides, thumbs up"),
  ] },
  "G-153": { fixes: [
    F("Füße direkt unter der Stange", "Füße etwas vor die Stange stellen", "Feet right under the bar", "Place the feet slightly in front of the bar"),
    F("Knie fallen nach innen", "Knie über die Zehen schieben", "Knees cave in", "Push the knees over the toes"),
  ] },
  "G-158": { fixes: [
    F("Vorderes Knie kippt nach innen", "Knie über dem zweiten Zeh", "Front knee caves in", "Knee over the second toe"),
    F("Oberkörper fällt nach vorn", "Aufrecht bleiben", "Torso falls forward", "Stay tall"),
  ] },
  "G-163": { fixes: [
    F("Absenken zu schnell", "Drei bis fünf Sekunden nach unten", "Lowering too fast", "Take three to five seconds down"),
    F("Unten durchhängen", "Unten Schultern aktiv halten", "Dropping into the bottom", "Keep the shoulders active at the bottom"),
  ] },
  "G-164": { fixes: [
    F("Hüfte hängt durch", "Körper gerade wie im Stütz", "Hips sag", "Body straight like a plank"),
    F("Nur bis zur Hälfte", "Brust bis an die Stange", "Only halfway", "Chest all the way to the bar"),
  ] },
  "G-232": { fixes: [
    F("Ferse hebt ab", "Ganze Sohle am Boden, notfalls auf eine Box sitzen", "Heel lifts", "Whole foot down – sit to a box if needed"),
    F("Knie fällt nach innen", "Knie über dem Fuß", "Knee caves in", "Knee over the foot"),
  ] },
  "G-240": { fixes: [
    F("Hüfte geknickt", "Gerade Linie von Knie bis Kopf", "Bent at the hips", "Straight line from knee to head"),
    F("Ellbogen weit seitlich", "Ellbogen etwa 45° zum Körper", "Elbows flared out", "Elbows at about 45°"),
  ] },
  "G-309": { fixes: [
    F("Knie fallen nach innen", "Knie über die Zehen nach außen schieben", "Knees cave in", "Push the knees out over the toes"),
    F("Fersen heben ab", "Gewicht auf dem ganzen Fuß", "Heels lift off", "Weight on the whole foot"),
  ] },
  "G-310": { fixes: [
    F("Hinteres Knie schlägt auf", "Knapp über dem Boden stoppen", "Back knee slams down", "Stop just above the floor"),
    F("Vorderes Knie kippt nach innen", "Knie über dem zweiten Zeh", "Front knee caves in", "Knee over the second toe"),
  ] },
};

/** Dosierung zur Orientierung – angelehnt an ACSM 2009 und Schoenfeld et al. 2017/2021 (Muskelaufbau über weite Wiederholungsbereiche). */
export function doseHint(ex: GymEx): string {
  const en = L() === 1;
  if (ex.pattern === "mobil") return en ? "1–2 × 30–60 s per side, breathe calmly" : "1–2 × 30–60 s je Seite, ruhig atmen";
  if (ex.pattern === "kondition") return en ? "Intervals, e.g. 6–10 × 20–40 s brisk with equal rest" : "Intervalle, z. B. 6–10 × 20–40 s zügig, gleich lange Pause";
  if (ex.unit === "sek") return en ? "2–4 × 20–45 s hold" : "2–4 × 20–45 s halten";
  if (ex.unit === "m") return en ? "3–5 × 20–40 m" : "3–5 × 20–40 m";
  if (ex.compound && ex.unit === "kg") return en ? "Strength 3–5 × 3–6 · Muscle 3–4 × 6–12 · Fitness 2–3 × 12–15" : "Kraft 3–5 × 3–6 · Muskelaufbau 3–4 × 6–12 · Fitness 2–3 × 12–15";
  return en ? "Muscle 2–4 × 10–15 · Fitness 2–3 × 12–20" : "Muskelaufbau 2–4 × 10–15 · Fitness 2–3 × 12–20";
}

const usable = (g: GymEx, eq?: GEquip[]) => !eq || g.equip.every((x) => x === "koerper" || eq.includes(x));

/** Leichtere und schwerere Alternativen: gleiches Bewegungsmuster, möglichst gleicher Hauptmuskel, im eigenen Studio machbar. */
export function alternatives(ex: GymEx, equipment?: GEquip[], n = 2): { easier: GymEx[]; harder: GymEx[] } {
  const pool = GYM.filter((g) => g.id !== ex.id && g.pattern === ex.pattern && usable(g, equipment));
  const score = (g: GymEx) => (g.muscles[0] === ex.muscles[0] ? 4 : 0) + g.muscles.filter((m) => ex.muscles.includes(m)).length * 2 + (g.compound === ex.compound ? 1 : 0) + (g.equip[0] === ex.equip[0] ? 1 : 0);
  const pick = (f: (g: GymEx) => boolean, near: (g: GymEx) => number) => pool.filter(f).sort((a, b) => score(b) - score(a) || near(a) - near(b) || a.id.localeCompare(b.id)).slice(0, n);
  return {
    easier: pick((g) => g.lvl < ex.lvl, (g) => ex.lvl - g.lvl),
    harder: pick((g) => g.lvl > ex.lvl, (g) => g.lvl - ex.lvl),
  };
}

export interface Technique { breath: string; fixes: { wrong: string; right: string }[]; tip?: string; dose: string; specific: boolean; easier: GymEx[]; harder: GymEx[] }

/** Alles für die Technik-Karte einer Übung in der aktuellen Sprache. */
export function technique(ex: GymEx, equipment?: GEquip[]): Technique {
  const l = L(); const own = EX_TECH[ex.id];
  const fixes = (own?.fixes ?? PATTERN_FIXES[ex.pattern]).map((f) => ({ wrong: f.wrong[l], right: f.right[l] }));
  return { breath: BREATH[ex.pattern][l], fixes, tip: own?.tip?.[l], dose: doseHint(ex), specific: !!own, ...alternatives(ex, equipment) };
}

/** Ein Technik-Hinweis für die Satzpause – wechselt von Satz zu Satz (k), damit er nicht langweilig wird. */
export function techTip(ex: GymEx, k: number): string {
  const tq = technique(ex);
  const pool = [...(tq.tip ? [tq.tip] : []), ...tq.fixes.map((f) => f.right + "."), tq.breath];
  return pool[((k % pool.length) + pool.length) % pool.length];
}

/** Für Prüfskripte: welche Übungen übungsgenaue Hinweise haben. */
export const TECH_SPECIFIC_IDS = Object.keys(EX_TECH);
