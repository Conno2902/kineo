// Prüft die Auslieferungskette (GitHub Actions): Firmen-Spiegel, Web, Android, OTA, iOS.
// Start: node --experimental-strip-types qa/delivery-check.ts
//
// Die Workflows sind YAML; hier wird strukturell per Text geprüft, damit keine
// Abhängigkeit auf einen YAML-Parser nötig ist. Jede Prüfung nennt die Regel,
// die sie absichert – so liest sich ein Fehler als Anweisung.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };
const WF = ".github/workflows";
const read = (name: string) => (existsSync(join(WF, name)) ? readFileSync(join(WF, name), "utf8") : "");

// ---------------------------------------------------------------------------
// Firmen-Spiegel (firma-sync.yml): nur von Hand, nie bei jedem Push.
// Der Power-Platform-Git ist ein Spiegel der Firmen-Ausgabe, kein zweites Zuhause.
// ---------------------------------------------------------------------------
const firma = read("firma-sync.yml");
ok(firma.length > 0, "firma-sync.yml existiert");
ok(/^\s*workflow_dispatch:/m.test(firma), "firma-sync: läuft nur per workflow_dispatch");
ok(!/^\s*push:/m.test(firma), "firma-sync: kein push-Trigger (Spiegel läuft nie automatisch)");
for (const ex of ["android/", "ios/", ".github/", "supabase/", "tools/voice/"]) {
  ok(firma.includes(`--exclude=${ex}`) || firma.includes(`--exclude '${ex}'`) || firma.includes(`--exclude "${ex}"`),
    `firma-sync: schließt ${ex} vom Spiegel aus`);
}
ok(firma.includes("secrets.POWERPLATFORM_GIT_URL"), "firma-sync: Ziel-URL kommt aus dem Secret POWERPLATFORM_GIT_URL");
// Eine echte Repository-Kennung ist eine GUID; die Vorlage im Kommentar nutzt <id>.
ok(!/appframework\/git\/repositories\/[0-9a-f]{8}-/.test(firma), "firma-sync: keine echte Repo-URL (GUID) im Workflow");

// ---------------------------------------------------------------------------
// Verify (verify.yml): Node aus .nvmrc, keine feste Versionsangabe.
// ---------------------------------------------------------------------------
const verify = read("verify.yml");
ok(verify.includes("node-version-file: .nvmrc"), "verify: Node-Version aus .nvmrc");
ok(existsSync(".nvmrc") && /^22\s*$/.test(readFileSync(".nvmrc", "utf8")), ".nvmrc = 22");

console.log(fails ? `${fails} Fehler` : "Auslieferung: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
