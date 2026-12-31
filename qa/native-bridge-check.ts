// Prüft die native Hülle: Brücken zu Capacitor-Plugins liegen gesammelt in src/lib/native/,
// werden nur dynamisch geladen und verhalten sich im Browser als stille No-ops.
// Start: node --experimental-strip-types qa/native-bridge-check.ts
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };
const src = (p: string) => (existsSync(p) ? readFileSync(p, "utf8") : "");

// ---------------------------------------------------------------------------
// 1) Kein statischer Import von @capacitor/* oder @capawesome/* außerhalb src/lib/native/.
//    Der Browser-Build darf die Plugins nicht mitschleppen; platform.ts bleibt frei davon.
// ---------------------------------------------------------------------------
const offenders: string[] = [];
const walk = (dir: string) => {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(ts|tsx)$/.test(e)) continue;
    if (p.replace(/\\/g, "/").startsWith("src/lib/native/")) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m = /^\s*import\s+(?!type\b)[^;]*?\s+from\s+["']((@capacitor|@capawesome|@capacitor-community|@capgo)\/[^"']+)["']/.exec(line);
      if (m) offenders.push(`${p}: ${line.trim()}`);
    }
  }
};
walk("src");
ok(offenders.length === 0, `kein statischer Plugin-Import außerhalb src/lib/native/:\n  ${offenders.join("\n  ")}`);

// Auch innerhalb von src/lib/native/ nur dynamisch: `await import("@capacitor/…")`.
// Ausnahme: `import type` (wird vom Compiler entfernt).
if (existsSync("src/lib/native")) {
  for (const e of readdirSync("src/lib/native")) {
    const t = src(join("src/lib/native", e));
    const staticImports = t.split("\n").filter((l) => /^\s*import\s+(?!type\b)[^;]*?\s+from\s+["'](@capacitor|@capawesome|@capacitor-community|@capgo)\//.test(l));
    ok(staticImports.length === 0, `src/lib/native/${e}: Plugins nur per dynamic import (gefunden: ${staticImports.join(" | ")})`);
  }
}

// ---------------------------------------------------------------------------
// 2) Fassade: src/lib/native/index.ts exportiert die Brücken mit den vereinbarten Namen.
// ---------------------------------------------------------------------------
const idx = src("src/lib/native/index.ts");
ok(idx.length > 0, "src/lib/native/index.ts existiert");
for (const name of ["scheduleExact", "cancelScheduled", "notifyNow", "keepAwake", "impact", "setBadge"]) {
  ok(new RegExp(`\\b${name}\\b`).test(idx), `Fassade exportiert ${name}`);
}

// ---------------------------------------------------------------------------
// 3) Erinnerungen: exakt, wenn erlaubt – sonst ehrlich "inexact", nie Absturz.
//    Android 14+ verweigert SCHEDULE_EXACT_ALARM standardmäßig.
// ---------------------------------------------------------------------------
const notif = src("src/lib/native/notifications.ts");
ok(notif.length > 0, "src/lib/native/notifications.ts existiert");
ok(/checkExactNotificationSetting/.test(notif), "notifications: fragt die Exakt-Einstellung ab");
ok(/isExactNotification:\s*false/.test(notif), "notifications: plant bei Verweigerung ausdrücklich inexakt");
ok(/"inexact"/.test(notif) && /"exact"/.test(notif) && /"denied"/.test(notif), "notifications: liefert exact | inexact | denied");
ok(!existsSync("src/lib/reminders-native.ts"), "alte reminders-native.ts ist durch src/lib/native/notifications.ts ersetzt");
const rem = src("src/lib/reminders.ts");
ok(!/navigator\.product|product === "Capacitor"/.test(rem), "reminders.ts erkennt die Hülle nur über IS_NATIVE");
ok(/@\/lib\/native/.test(rem), "reminders.ts nutzt die Fassade @/lib/native");
ok(/abweichen|ungefähr|nicht auf die Minute/.test(rem), "reminders.ts erklärt die inexakte Erinnerung dem Nutzer");

// ---------------------------------------------------------------------------
// 4) Haptik und Wachhalten laufen über die Fassade (nativ Haptics/KeepAwake, sonst Browser-API).
// ---------------------------------------------------------------------------
ok(/@\/lib\/native/.test(src("src/lib/motion-tokens.ts")), "motion-tokens.ts: Haptik über die Fassade");
ok(/@\/lib\/native/.test(src("src/lib/tempo.ts")), "tempo.ts: Takt-Haptik über die Fassade");
ok(/@\/lib\/native/.test(src("src/lib/wake-lock.ts")), "wake-lock.ts: Wachhalten über die Fassade");

// ---------------------------------------------------------------------------
// 5) Audio-Session: Ansagen laufen bei gesperrtem Bildschirm weiter.
//    iOS braucht UIBackgroundModes=audio, Android den Media-Playback-Vordergrunddienst.
// ---------------------------------------------------------------------------
const audio = src("src/lib/native/audio-session.ts");
ok(audio.length > 0, "src/lib/native/audio-session.ts existiert");
ok(/ensureAudioSession/.test(audio) && /releaseAudioSession/.test(audio), "audio-session: ensure/release vorhanden");
ok(/\bensureAudioSession\b/.test(idx) && /\breleaseAudioSession\b/.test(idx), "Fassade exportiert ensureAudioSession/releaseAudioSession");
const plist = src("ios/App/App/Info.plist");
ok(/<key>UIBackgroundModes<\/key>\s*<array>[\s\S]*?<string>audio<\/string>/.test(plist), "Info.plist: UIBackgroundModes enthält audio");
const manifest = src("android/app/src/main/AndroidManifest.xml");
ok(/android\.permission\.FOREGROUND_SERVICE"/.test(manifest), "AndroidManifest: FOREGROUND_SERVICE");
ok(/android\.permission\.FOREGROUND_SERVICE_MEDIA_PLAYBACK"/.test(manifest), "AndroidManifest: FOREGROUND_SERVICE_MEDIA_PLAYBACK");
const coach = src("src/lib/coach.ts");
ok(/ensureAudioSession/.test(coach), "coach.ts: fordert die Audio-Session vor dem Sprechen an");
ok(/releaseAudioSession/.test(coach), "coach.ts: gibt die Audio-Session beim Stoppen frei");

// ---------------------------------------------------------------------------
// 5b) iOS-Projekt: Zweck-Texte (Apple lehnt ohne ab), Anzeigename, keine offene Transportsicherheit.
//     Capacitor 9 nutzt Swift Package Manager (kein Podfile); cap sync ios braucht Symlinks → macOS-Runner.
// ---------------------------------------------------------------------------
ok(/<key>CFBundleDisplayName<\/key>\s*<string>Kineo<\/string>/.test(plist), "Info.plist: Anzeigename Kineo");
for (const key of ["NSHealthShareUsageDescription", "NSHealthUpdateUsageDescription", "NSMicrophoneUsageDescription", "NSCameraUsageDescription"]) {
  const m = new RegExp(`<key>${key}</key>\\s*<string>([^<]{20,})</string>`).exec(plist);
  ok(!!m, `Info.plist: ${key} mit erklärendem Text (≥ 20 Zeichen)`);
  if (m) ok(/[äöüß]|Kineo|Übung|Einheit|Pause/.test(m[1]), `Info.plist: ${key} ist deutsch formuliert`);
}
ok(/<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/.test(plist), "Info.plist: ITSAppUsesNonExemptEncryption=false (nur HTTPS, keine Export-Erklärung nötig)");
ok(!/NSAllowsArbitraryLoads<\/key>\s*<true\/>/.test(plist), "Info.plist: keine beliebigen Klartext-Verbindungen");
ok(existsSync("tools/native/ios-complete.sh"), "tools/native/ios-complete.sh existiert (macOS-Runner: cap sync ios)");
const iosSh = src("tools/native/ios-complete.sh");
ok(/cap sync ios/.test(iosSh), "ios-complete.sh: führt cap sync ios aus");
ok(!/pod install/.test(iosSh), "ios-complete.sh: kein CocoaPods (Capacitor 9 = SPM)");

// ---------------------------------------------------------------------------
// 6) package.json hat die Plugins in passender Hauptversion (Capacitor 9).
// ---------------------------------------------------------------------------
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { dependencies: Record<string, string> };
for (const dep of ["@capacitor/haptics", "@capacitor-community/keep-awake", "@capawesome/capacitor-badge", "@capgo/capacitor-native-audio"]) {
  ok(/^\^?9\./.test(pkg.dependencies[dep] ?? ""), `${dep} in Version 9.x (ist ${pkg.dependencies[dep] ?? "fehlt"})`);
}

console.log(fails ? `${fails} Fehler` : "Native Hülle: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
