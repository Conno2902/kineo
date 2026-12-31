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
// Alle Workflows: YAML-Fallen, die GitHub erst beim Push meldet (Lauf „0s, failure").
//   • Doppelpunkt + Leerzeichen in einem unquoted Skalar (`name: Build (für: x)`)
//   • `secrets.` in einem `if:` (dort nicht erlaubt; über env prüfen)
// ---------------------------------------------------------------------------
import { readdirSync } from "node:fs";
for (const f of readdirSync(WF).filter((n) => /\.ya?ml$/.test(n))) {
  const lines = read(f).split("\n");
  lines.forEach((line, i) => {
    const m = /^(\s*-?\s*)(name|description|group):\s+(.*)$/.exec(line);
    if (m) {
      const v = m[3].trim();
      const quoted = /^(["']).*\1$/.test(v);
      ok(quoted || !/:\s/.test(v), `${f}:${i + 1}: unquoted Wert mit „: “ → in Anführungszeichen setzen: ${v}`);
    }
    if (/^\s*if:/.test(line)) ok(!/secrets\./.test(line), `${f}:${i + 1}: secrets.* in if: nicht erlaubt (über env prüfen)`);
  });
}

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
// Android (android.yml): signiertes APK + AAB bei Tag v*, Keystore nur aus Secrets.
// ---------------------------------------------------------------------------
const android = read("android.yml");
ok(android.length > 0, "android.yml existiert");
ok(/tags:\s*\[\s*["']v\*["']\s*\]/.test(android), "android: läuft bei Tag v*");
ok(/workflow_dispatch/.test(android), "android: auch von Hand startbar");
ok(/actions\/setup-java@v4/.test(android) && /java-version:\s*['"]?21/.test(android), "android: JDK 21");
ok(/bundleRelease/.test(android) && /assembleRelease/.test(android), "android: baut AAB und APK");
for (const s of ["ANDROID_KEYSTORE_B64", "ANDROID_KEYSTORE_PASSWORD", "ANDROID_KEY_ALIAS", "ANDROID_KEY_PASSWORD"]) {
  ok(new RegExp(`secrets\\.${s}`).test(android), `android: Secret ${s} wird genutzt`);
}
ok(/softprops\/action-gh-release@v2/.test(android), "android: lädt APK/AAB als GitHub-Release hoch");
ok(/cap sync android/.test(android), "android: kopiert dist/ in die Hülle");
ok(/KINEO_VERSION_CODE/.test(android), "android: setzt KINEO_VERSION_CODE");
// build.gradle: Release-Signatur aus Env/keystore.properties, Version aus package.json
const gradle = readFileSync("android/app/build.gradle", "utf8");
ok(/KINEO_KEYSTORE_FILE/.test(gradle) && /KINEO_KEYSTORE_PASSWORD/.test(gradle), "build.gradle: Signatur aus KINEO_KEYSTORE_* Umgebungsvariablen");
ok(/keystore\.properties/.test(gradle), "build.gradle: lokal auch über android/keystore.properties");
ok(/KINEO_VERSION_CODE/.test(gradle) && /KINEO_VERSION_NAME/.test(gradle), "build.gradle: versionCode/versionName aus Umgebung");
ok(!/versionCode\s+1\s*$/m.test(gradle), "build.gradle: versionCode ist nicht mehr fest 1");
// Klartext wäre eine Groovy-Zuweisung `storePassword "geheim"` / `keyPassword 'geheim'` – nicht der Property-Name in getProperty(...).
ok(!/^\s*(storePassword|keyPassword)\s*=?\s*["'][^"']+["']\s*$/m.test(gradle), "build.gradle: kein Klartext-Passwort");
ok(existsSync("tools/native/make-keystore.ps1"), "tools/native/make-keystore.ps1 existiert");
ok(existsSync("tools/native/version-code.mjs"), "tools/native/version-code.mjs existiert");
const gi = readFileSync(".gitignore", "utf8");
ok(/android\/keystore\.properties/.test(gi) && /\*\.jks/.test(gi), ".gitignore: keystore.properties und *.jks ausgeschlossen");

// ---------------------------------------------------------------------------
// Verify (verify.yml): Node aus .nvmrc, keine feste Versionsangabe.
// ---------------------------------------------------------------------------
const verify = read("verify.yml");
ok(verify.includes("node-version-file: .nvmrc"), "verify: Node-Version aus .nvmrc");
ok(existsSync(".nvmrc") && /^22\s*$/.test(readFileSync(".nvmrc", "utf8")), ".nvmrc = 22");

console.log(fails ? `${fails} Fehler` : "Auslieferung: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
