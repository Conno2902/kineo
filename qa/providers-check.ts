// Verbindungen (Strava / Garmin): Zustand, Intensität, Umwandlung, Datei-Import.
// Start: npm run qa
import { stravaIntensity, stravaToBalance, providerState, disconnect, parseTcx, parseGarminCsv, parseGarminJson } from "../src/lib/providers";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log("FEHLER:", msg); } };

// 1) Intensität: Herzfrequenz und RPE wirken, bleibt zwischen 0,85 und 1,25.
ok(stravaIntensity({ average_heartrate: 170 }) === 1.25, "hohe Herzfrequenz → 1,25");
ok(stravaIntensity({ average_heartrate: 150 }) === 1.15, "mittlere Herzfrequenz → 1,15");
ok(stravaIntensity({ average_heartrate: 130 }) === 1.0, "normale Herzfrequenz → 1,0");
ok(stravaIntensity({ average_heartrate: 100 }) === 0.9, "niedrige Herzfrequenz → 0,9");
ok(stravaIntensity({ perceived_exertion: 9 }) <= 1.25 && stravaIntensity({ perceived_exertion: 9 }) >= 0.85, "RPE bleibt im Band");
ok(stravaIntensity({ perceived_exertion: 2 }) < stravaIntensity({ perceived_exertion: 9 }), "härteres RPE → höhere Intensität");
ok(stravaIntensity({ type: "Walk" }) === 0.85, "Gehen → 0,85");
ok(stravaIntensity({ type: "Run" }) === 1.05, "Laufen ohne HF → 1,05");

// 2) Umwandlung: Minuten aus Bewegungszeit, Name, Quelle.
const list = stravaToBalance([
  { id: 1, name: "Morgenlauf", type: "Run", start_date: "2026-12-27T07:00:00Z", distance: 8000, moving_time: 2700, elapsed_time: 3000, average_heartrate: 150 },
  { id: 2, name: "Rad", type: "Ride", start_date: "2026-12-26T17:00:00Z", distance: 20000, moving_time: 3600, elapsed_time: 4000 },
]);
ok(list.length === 2, "zwei Aktivitäten umgewandelt");
ok(list[0].minutes === 45, "Bewegungszeit in Minuten");
ok(list[0].source === "strava", "Quelle gesetzt");
ok(list[0].name.includes("Run"), "Name enthält Sportart");
ok(list[1].intensity === 1.05, "Rad ohne HF → 1,05");

// 3) Zustand ohne Verbindung: nicht verbunden, kein Fehler.
const store: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => (k in store ? store[k] : null),
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
ok(providerState("strava").connected === false, "ohne Verbindung: nicht verbunden");
ok(providerState("garmin").connected === false, "Garmin ohne Verbindung: nicht verbunden");

// 4) Abgelaufener Zugriff gilt als nicht verbunden (expired).
store["kineo:providers"] = JSON.stringify({ strava: { access: "x", refresh: "y", exp: Date.now() - 1000 } });
ok(providerState("strava").connected === false && providerState("strava").error === "expired", "abgelaufen → nicht verbunden");
store["kineo:providers"] = JSON.stringify({ strava: { access: "x", refresh: "y", exp: Date.now() + 3600_000, account: "Testläufer" } });
ok(providerState("strava").connected === true && providerState("strava").account === "Testläufer", "gültig → verbunden mit Kontoname");

// 5) Trennen entfernt den Anbieter, andere bleiben.
store["kineo:providers"] = JSON.stringify({ strava: { access: "x", refresh: "y", exp: Date.now() + 3600_000 }, garmin: { token: "t", account: "G" } });
disconnect("strava");
ok(providerState("strava").connected === false, "Strava getrennt");
ok(providerState("garmin").connected === true, "Garmin bleibt verbunden");

// 6) TCX (Garmin-Export): Dauer aus Laps, Start aus Id, Sportart im Namen.
const tcx = `<?xml version="1.0"?><TrainingCenterDatabase><Activities><Activity Sport="Running"><Id>2026-12-27T07:00:00Z</Id>
<Lap StartTime="2026-12-27T07:00:00Z"><TotalTimeSeconds>1800</TotalTimeSeconds><AverageHeartRateBpm><Value>152</Value></AverageHeartRateBpm></Lap>
<Lap StartTime="2026-12-27T07:30:00Z"><TotalTimeSeconds>900</TotalTimeSeconds></Lap></Activity>
<Activity Sport="Biking"><Id>2026-12-26T17:00:00Z</Id><Lap><TotalTimeSeconds>3600</TotalTimeSeconds></Lap></Activity>
</Activities></TrainingCenterDatabase>`;
const tcxList = parseTcx(tcx);
ok(tcxList.length === 2, "TCX: zwei Aktivitäten");
ok(tcxList[0].minutes === 45, "TCX: Dauer 30 + 15 = 45 Minuten");
ok(tcxList[0].source === "garmin", "TCX: Quelle garmin");
ok(tcxList[0].name.includes("Running"), "TCX: Sportart im Namen");
ok((tcxList[0].intensity ?? 0) > 1, "TCX: Herzfrequenz erhöht die Intensität");
ok(tcxList[1].minutes === 60, "TCX: Radfahren 60 Minuten");

// 7) CSV (Garmin Connect): Kopfzeile tolerant, Zeitformate Dauer.
const csv = `Datum;Aktivität;Zeit\n27.12.2026 07:00;Morgenlauf;00:45:00\n26.12.2026 17:00;Radfahren;60\n`;
const csvList = parseGarminCsv(csv);
ok(csvList.length === 2, "CSV: zwei Aktivitäten");
ok(csvList[0].minutes === 45, "CSV: hh:mm:ss in Minuten");
ok(csvList[1].minutes === 60, "CSV: Minuten direkt");

// 8) JSON (Liste oder { activities }).
const json = JSON.stringify({ activities: [{ start_date: "2026-12-27T07:00:00Z", moving_time: 2700, type: "Run", name: "Lauf", average_heartrate: 150 }] });
const jsonList = parseGarminJson(json);
ok(jsonList.length === 1 && jsonList[0].minutes === 45, "JSON: Minuten aus moving_time");
ok(jsonList[0].source === "garmin", "JSON: Quelle garmin");
ok(parseGarminJson("[]").length === 0, "JSON leer: keine Einträge");

// 9) Unbekannter Inhalt ergibt keine Einträge (kein Absturz).
ok(parseGarminCsv("nur\nMüll").length === 0, "CSV ohne Datum/Zeit: leer");
ok(parseTcx("<xml></xml>").length === 0, "TCX ohne Aktivität: leer");

console.log(fails ? `${fails} Fehler` : "Verbindungen (Strava/Garmin): alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
