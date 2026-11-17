// Einstellungs-Abgleich zwischen Geräten (mergeShared) mit simuliertem localStorage zweier Geräte prüfen.
const mk = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), m }; };
const A = mk(), B = mk();
const G = globalThis as unknown as Record<string, unknown>;
G.window = { dispatchEvent: () => true, addEventListener: () => {} };
G.document = { documentElement: { setAttribute() {}, removeAttribute() {}, style: { setProperty() {} }, classList: { toggle() {} } } };
let cur = A; G.localStorage = new Proxy({}, { get: (_t, k) => (cur as unknown as Record<string | symbol, unknown>)[k] });
const { mergeShared } = await import("../src/lib/onedrive-sync");
let fails = 0; const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FEHLER:", m); } };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Gerät A: Stimme aus, eigene Pausenzeiten → erster Abgleich (kein Stand in der OneDrive)
cur = A; A.setItem("movelet:voice", "0"); A.setItem("movelet:slotLen", "10"); A.setItem("movelet:outlookEvents", JSON.stringify({ x: "1" }));
let doc = mergeShared(undefined).out;
ok(doc.values["movelet:voice"] === "0", "A lädt Stimme hoch");
await sleep(5);
// Gerät B (neu, eigene abweichende Werte): übernimmt Stand aus der OneDrive, Kalender-Zuordnungen werden vereinigt
cur = B; B.setItem("movelet:voice", "1"); B.setItem("movelet:gymEvents", JSON.stringify({ y: "2" }));
let r = mergeShared(doc); doc = r.out;
ok(B.getItem("movelet:voice") === "0" && B.getItem("movelet:slotLen") === "10", "B übernimmt Einstellungen von A");
ok(r.applied.includes("movelet:voice"), "B meldet übernommene Werte");
ok(JSON.parse(B.getItem("movelet:outlookEvents")!).x === "1" && doc.maps!["movelet:gymEvents"].y === "2", "Zuordnungen vereinigt");
await sleep(5);
// B ändert Töne, A ändert gleichzeitig die Pausenlänge → beide Änderungen bleiben erhalten
B.setItem("movelet:sound", "0"); r = mergeShared(doc); doc = r.out;
await sleep(5);
cur = A; A.setItem("movelet:slotLen", "15"); r = mergeShared(doc); doc = r.out;
ok(A.getItem("movelet:sound") === "0", "A übernimmt Töne-Änderung von B");
ok(A.getItem("movelet:slotLen") === "15" && doc.values["movelet:slotLen"] === "15", "A behält eigene Änderung");
await sleep(5);
cur = B; r = mergeShared(doc);
ok(B.getItem("movelet:slotLen") === "15" && B.getItem("movelet:sound") === "0", "B bekommt A's Änderung, behält eigene");
// Unverändert → kein neuer Zeitstempel
const again = mergeShared(r.out);
ok(again.out.at === r.out.at && again.applied.length === 0, "kein unnötiger neuer Stand");
console.log(fails ? `${fails} Fehler` : "Sync-Einstellungen: alle Prüfungen ok");
