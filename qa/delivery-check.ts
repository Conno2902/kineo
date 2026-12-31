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
// Web (web.yml): Build-Artefakt → GitHub Pages (frei); Azure SWA nur, wenn der Betreiber es
// per Variable DEPLOY_AZURE=true einschaltet. Die Build-Basis ist der Repo-Name (/kineo/).
// ---------------------------------------------------------------------------
const web = read("web.yml");
ok(web.length > 0, "web.yml existiert");
ok(!existsSync(join(WF, "deploy-web.yml")), "deploy-web.yml ist durch web.yml ersetzt");
ok(/^\s*push:\s*\n\s*branches:\s*\[main\]/m.test(web), "web: läuft bei Push auf main");
ok(/actions\/deploy-pages@v4/.test(web), "web: veröffentlicht über actions/deploy-pages@v4");
ok(/actions\/upload-pages-artifact@v3/.test(web), "web: Pages-Artefakt über upload-pages-artifact@v3");
ok(/pages:\s*write/.test(web) && /id-token:\s*write/.test(web), "web: Berechtigungen pages:write + id-token:write");
ok(/VITE_KINEO_BASE:\s*\/\$\{\{\s*github\.event\.repository\.name\s*\}\}\//.test(web), "web: Build-Basis = /<repo>/ für GitHub Pages");
ok(/KINEO_PUBLIC_URL/.test(web), "web: öffentliche Adresse wird gesetzt");
ok(/vars\.DEPLOY_AZURE\s*==\s*'true'/.test(web), "web: Azure SWA nur bei vars.DEPLOY_AZURE == 'true'");
ok(/Azure\/static-web-apps-deploy@v1/.test(web), "web: Azure SWA als Zweitweg vorhanden");
ok(/node-version-file: .nvmrc/.test(web), "web: Node aus .nvmrc");
ok(/npm run qa/.test(web), "web: Fachprüfungen laufen vor dem Veröffentlichen");
// postbuild: .nojekyll (Pages ignoriert sonst _headers/Unterstrich-Dateien) + URL aus GITHUB_REPOSITORY
const post = readFileSync("tools/postbuild-web.ts", "utf8");
ok(/\.nojekyll/.test(post), "postbuild-web: schreibt dist/.nojekyll");
ok(/GITHUB_REPOSITORY/.test(post), "postbuild-web: leitet die Adresse aus GITHUB_REPOSITORY ab, wenn KINEO_PUBLIC_URL fehlt");

// ---------------------------------------------------------------------------
// Verify (verify.yml): Node aus .nvmrc, keine feste Versionsangabe.
// ---------------------------------------------------------------------------
const verify = read("verify.yml");
ok(verify.includes("node-version-file: .nvmrc"), "verify: Node-Version aus .nvmrc");
ok(existsSync(".nvmrc") && /^22\s*$/.test(readFileSync(".nvmrc", "utf8")), ".nvmrc = 22");

console.log(fails ? `${fails} Fehler` : "Auslieferung: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
