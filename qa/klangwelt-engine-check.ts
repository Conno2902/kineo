// Prüft die Klangwelt-Wiedergabe (src/lib/klangwelt.ts) mit einem nachgebildeten AudioContext (4-fache Geschwindigkeit):
// Start → Zeigen → Wahl → Ausklingen, natürliches Ende, Stil „Kurz“, Wechsel-Schluss, Stopp. Aufruf: bun qa/klangwelt-engine-check.ts
const SPEED = 4;
const T0 = performance.now();
const now = () => ((performance.now() - T0) / 1000) * SPEED;
type Started = { key: string; at: number; stopped: boolean; ctx: number };
const started: Started[] = [];
let ctxId = 0;
class Param { value = 0; setTargetAtTime(v: number) { this.value = v; return this; } setValueAtTime(v: number) { this.value = v; return this; } linearRampToValueAtTime(v: number) { this.value = v; return this; } cancelScheduledValues() { return this; } }
class Node { connected: Node[] = []; connect(n: Node) { this.connected.push(n); return n; } disconnect() { this.connected = []; } }
class Gain extends Node { gain = new Param(); }
class Src extends Node {
  buffer: { key: string } | null = null; detune = new Param(); playbackRate = new Param(); onended: (() => void) | null = null; rec?: Started;
  start(at: number) { this.rec = { key: this.buffer?.key ?? "?", at, stopped: false, ctx: ctxId }; started.push(this.rec); }
  stop() { if (this.rec) this.rec.stopped = true; }
}
class Biquad extends Node { type = "lowpass"; frequency = new Param(); Q = new Param(); }
class Panner extends Node { panningModel = "HRTF"; distanceModel = "inverse"; refDistance = 1; rolloffFactor = 1; maxDistance = 100; positionX = new Param(); positionY = new Param(); positionZ = new Param(); }
class Stereo extends Node { pan = new Param(); }
class Conv extends Node { buffer: unknown = null; }
class FakeCtx {
  state = "running"; destination = new Node();
  get currentTime() { return now(); }
  createGain() { return new Gain(); } createBufferSource() { return new Src(); } createBiquadFilter() { return new Biquad(); }
  createPanner() { return new Panner(); } createStereoPanner() { return new Stereo(); } createConvolver() { return new Conv(); }
  createWaveShaper() { return Object.assign(new Node(), { curve: null as unknown, oversample: "none" }); }
  decodeAudioData(a: ArrayBuffer & { key?: string }, ok: (b: unknown) => void) { ok({ key: a.key, duration: 2 }); return undefined; }
}
const g = globalThis as unknown as Record<string, unknown>;
g.window = globalThis;
g.document = { hidden: false, addEventListener: () => undefined };
g.fetch = async (u: string) => ({ arrayBuffer: async () => Object.assign(new ArrayBuffer(4), { key: String(u).split("/").pop()?.replace(".m4a", "") }) });

const { kwPreload, kwStart, kwFocus, kwPick, kwStop, kwRunning, kwCadence, kwOnNote } = await import("../src/lib/klangwelt");
const sleep = (audioSecs: number) => new Promise((r) => setTimeout(r, (audioSecs / SPEED) * 1000));
let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("✗", m); } else console.log("✓", m); };

const c = new FakeCtx() as unknown as AudioContext;
const out = new Node() as unknown as AudioNode;
ok(await kwPreload(c), "alle Klänge geladen");

// 1) Begrüßung mit Zeigen und Wahl
ctxId = 1; kwStart(c, out, { mode: "3d", full: true });
ok(kwRunning(), "Begrüßung läuft");
await sleep(5); kwFocus("buero"); await sleep(5); kwFocus("studio"); await sleep(4);
const before = started.filter((s) => s.ctx === 1).length;
ok(before > 25, `Noten gespielt (${before})`);
const tPick = now(); kwPick(c, out, "studio", "3d");
ok(!kwRunning(), "nach Wahl keine neuen Takte");
const future = started.filter((s) => s.ctx === 1 && s.at > tPick + 0.02 && s.at < tPick + 0.6 && !s.stopped);
ok(future.some((s) => s.key === "dr-dum") && future.some((s) => s.key === "hp-d3"), "Schluss Studio erklingt (Trommel + Handpan-Grundton)");
const late = started.filter((s) => s.ctx === 1 && s.at > tPick + 0.7 && !s.stopped);
ok(late.length === 0, "geplante Takte nach der Wahl abgesagt");
kwStop(1.4); // Splash schließt kurz nach der Wahl – Schluss darf ausklingen
await sleep(6);
ok(started.filter((s) => s.ctx === 1 && s.at > tPick + 1 && !s.stopped).length === 0, "danach Ruhe (nichts Neues nach dem Schluss)");

// 2) Natürliches Ende ohne Eingriff (≈ 33 s + Ausklang)
ctxId = 2; const t2 = now(); kwStart(c, out, { mode: "stereo", full: true });
await sleep(36);
const n2 = started.filter((s) => s.ctx === 2);
ok(n2.length > 120, `ganzes Stück gespielt (${n2.length} Noten)`);
ok(Math.max(...n2.map((s) => s.at)) - t2 < 35, "endet von selbst nach ≈ 33 s");
await sleep(5);
ok(!kwRunning(), "Sitzung beendet");

// 3) Stil „Kurz“: nur Auftakt
ctxId = 3; kwStart(c, out, { mode: "3d", full: false }); await sleep(6);
const n3 = started.filter((s) => s.ctx === 3).map((s) => s.key);
ok(n3.length === 7 && n3.includes("hp-e4"), `Kurz = nur Motiv (${n3.length} Noten)`);

// 4) Wechsel in der App und Stopp
ctxId = 4; kwCadence(c, out, "buero", "3d", 0.7);
const n4 = started.filter((s) => s.ctx === 4).map((s) => s.key);
ok(n4.join(",") === "hp-d4,hp-fs4,hp-a4,ka-a5,ka-d6", "Wechsel-Schluss Büro");
ctxId = 5; kwStart(c, out, { mode: "3d", full: true }); await sleep(3); kwStop(0.5);
const cnt = started.filter((s) => s.ctx === 5).length; await sleep(4);
ok(started.filter((s) => s.ctx === 5).length === cnt && !kwRunning(), "Stopp beendet sofort");

// 5) Mitlesen für die Licht-Effekte der Begrüßung: jede Note meldet Ebene, Stärke und Vorlauf
const seen: { layer: string; v: number; inS: number; inst: string }[] = [];
const off = kwOnNote((layer, v, inst, inS) => { seen.push({ layer, v, inS, inst }); });
ctxId = 6; kwCadence(c, out, "studio", "3d", 0.7);
ok(seen.length === started.filter((s) => s.ctx === 6).length && seen.length > 0, `jede Note wird gemeldet (${seen.length})`);
ok(seen.some((e) => e.layer === "studio" && e.inst === "dr") && seen.some((e) => e.layer === "mitte" && e.inst === "hp"), "Ebenen und Instrumente stimmen (Trommel rechts, Handpan Mitte)");
ok(seen.every((e) => e.v > 0 && e.v <= 1 && e.inS >= 0 && e.inS < 4), "Stärke 0–1, Vorlauf passt");
off(); const n6 = seen.length; ctxId = 7; kwCadence(c, out, "buero", "3d", 0.7);
ok(seen.length === n6, "nach dem Abmelden keine Meldungen mehr");
const throwing = kwOnNote(() => { throw new Error("Anzeige kaputt"); });
ctxId = 8; kwCadence(c, out, "buero", "3d", 0.7); throwing();
ok(started.filter((s) => s.ctx === 8).length === 5, "ein Fehler in der Anzeige stört den Klang nicht");

console.log(fails ? `${fails} Fehler` : "Klangwelt-Wiedergabe: alle Prüfungen bestanden");
process.exit(fails ? 1 : 0);
