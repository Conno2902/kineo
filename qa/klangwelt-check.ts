// Prüft die Klangwelt-Partitur (src/lib/klangwelt-score.ts) und schreibt auf Wunsch die Notenliste für die Hörprobe.
//   bun qa/klangwelt-check.ts            → Prüfungen
//   bun qa/klangwelt-check.ts --dump DIR → zusätzlich DIR/events-demo.json und DIR/events-natur.json
//   danach: python3 tools/sound/klangwelt.py --preview DIR/events-demo.json DIR/demo.wav
import { existsSync, writeFileSync } from "node:fs";
import { BAR, BARS, INST_GAIN, LAYOUT, SAMPLE_KEYS, TAIL, bar, brightness, cadence, instOf, intro, newState, outro, rng, type Focus, type Note, type Side } from "../src/lib/klangwelt-score";

let fails = 0;
const ok = (cond: boolean, msg: string) => { if (!cond) { fails++; console.log("✗", msg); } };

// 1) Jede Note hat eine Datei
for (const k of SAMPLE_KEYS) ok(existsSync(`src/assets/sound/kw/${k}.m4a`), `Datei fehlt: ${k}.m4a`);
ok(existsSync("src/assets/sound/kw/ir-raum.m4a"), "Datei fehlt: ir-raum.m4a");
const all: Note[] = [...intro(), ...outro(), ...cadence("buero"), ...cadence("studio")];

// 2) Takte: im Takt, sinnvolle Dichte, keine Doppelanschläge, Stärke 0–1 – für viele Zufallsläufe und alle Blickrichtungen
const foci: Focus[] = [null, "buero", "studio"];
for (let seed = 1; seed <= 300; seed++) {
  const r = rng(seed); const st = newState();
  for (let i = 0; i < BARS; i++) {
    const f = foci[(seed + i) % 3];
    const ns = bar(i, f, r, st); all.push(...ns);
    ok(ns.every((n) => n.t >= -0.01 && n.t < BAR), `Note außerhalb des Takts (seed ${seed}, Takt ${i})`);
    ok(ns.length >= 5 && ns.length <= 20, `Dichte ${ns.length} (seed ${seed}, Takt ${i}, ${f})`);
    ok(ns.every((n) => n.v > 0 && n.v <= 1), "Stärke außerhalb 0–1");
    for (let a = 0; a < ns.length; a++) for (let b = a + 1; b < ns.length; b++)
      ok(!(ns[a].s === ns[b].s && Math.abs(ns[a].t - ns[b].t) < 0.06), `Doppelanschlag ${ns[a].s} (seed ${seed}, Takt ${i})`);
  }
}
ok(all.every((n) => SAMPLE_KEYS.includes(n.s)), "unbekannter Klang in der Partitur");

// 3) Motiv A–D–E im Auftakt, aufsteigend; Schlüsse kurz
const mot = intro().filter((n) => n.layer === "mitte").map((n) => n.s);
ok(mot.join(",").includes("hp-a3,hp-d4,hp-e4"), "Kineo-Motiv A–D–E fehlt im Auftakt");
for (const s of ["buero", "studio"] as Side[]) ok(Math.max(...cadence(s).map((n) => n.t)) <= 0.6, `Schluss ${s} zu lang`);

// 4) Endet von selbst, nicht zu lang
const total = BAR * (BARS + 1) + TAIL;
ok(total <= 40, `Begrüßung zu lang: ${total.toFixed(1)} s`);

// 5) Raum: Büro links, Studio rechts, gewählter Bereich vorn und am lautesten
ok(LAYOUT.none.buero.az < 0 && LAYOUT.none.studio.az > 0, "Büro links / Studio rechts vertauscht");
ok(LAYOUT.buero.buero.g > LAYOUT.buero.studio.g && LAYOUT.studio.studio.g > LAYOUT.studio.buero.g, "gewählter Bereich nicht vorn");

console.log(fails ? `${fails} Fehler` : `Klangwelt-Partitur ok – ${SAMPLE_KEYS.length} Klänge, Begrüßung ${total.toFixed(1)} s, ${all.length} Noten geprüft`);

// ───────── Notenliste für die Hörprobe (gleiche Logik wie im Browser, 3D vereinfacht auf Stereo) ─────────
const dumpAt = process.argv.indexOf("--dump");
if (dumpAt > 0) {
  const dir = process.argv[dumpAt + 1] ?? "/tmp/kw";
  type Out = { t: number; s: string; g: number; az: number; d: number; lp: number };
  const place = (n: Note, f: Focus, t0: number, gain = 1): Out => {
    const L = LAYOUT[f ?? "none"][n.layer];
    const dist = 1 / (1 + 0.55 * Math.max(0, L.d - 1));
    return { t: +(t0 + n.t).toFixed(4), s: n.s, g: +(n.v * INST_GAIN[instOf(n.s)] * L.g * dist * gain).toFixed(4), az: L.az, d: 1, lp: Math.round(brightness(n.v)) };
  };
  const run = (timeline: [number, Focus][], pickAt: number | null, pickSide: Side) => {
    const r = rng(7); const st = newState(); const ev: Out[] = [];
    const focusAt = (t: number) => { let f: Focus = null; for (const [a, x] of timeline) if (t >= a) f = x; return f; };
    for (const n of intro()) ev.push(place(n, null, 0));
    let i = 0; let t = BAR;
    for (; i < BARS; i++, t += BAR) {
      if (pickAt !== null && t > pickAt) break;
      const f = focusAt(t - 0.5);
      for (const n of bar(i, f, r, st)) { if (pickAt !== null && t + n.t > pickAt) continue; ev.push(place(n, f, t)); }
    }
    if (pickAt !== null) for (const n of cadence(pickSide)) ev.push(place(n, pickSide, pickAt + 0.03));
    else for (const n of outro()) ev.push(place(n, null, t));
    const end = pickAt !== null ? pickAt + 3.2 : t + TAIL - 1.2;
    return { events: ev, wet: 0.32, fades: [[end, end + (pickAt !== null ? 1.6 : 1.2)]] };
  };
  writeFileSync(`${dir}/events-demo.json`, JSON.stringify(run([[0, null], [6.35, "buero"], [13.35, "studio"]], 20.65, "studio")));
  writeFileSync(`${dir}/events-natur.json`, JSON.stringify(run([[0, null]], null, "studio")));
  console.log(`Notenlisten → ${dir}`);
}
if (fails) process.exit(1);
