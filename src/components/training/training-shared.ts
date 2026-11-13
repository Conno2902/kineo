// Gemeinsame Helfer für Trainingsbereich und Fokus-Player.
import { beep, speak, type SpeakMode, type SpeakOpts } from "@/lib/coach";
import { t, getLang } from "@/i18n";
import { setSoundPrefs, soundPrefs } from "@/lib/splash-sound";
import { gById, type GymEx } from "@/data/gym";
import type { WItem, Workout } from "@/lib/gym-gen";

export const ACTIVE_KEY = "movelet:gymActive";
export interface Active { w: Workout; idx: number; startedAt: number }
export const readActive = (): Active | null => { try { const a = JSON.parse(localStorage.getItem(ACTIVE_KEY) ?? "null"); return a && a.w && Array.isArray(a.w.items) ? a : null; } catch { return null; } };

export const gName = (ex?: GymEx) => (ex ? (getLang() === "en" ? ex.en : ex.de) : "");
export const gCue = (ex?: GymEx) => (ex ? (getLang() === "en" ? ex.cueEn : ex.cueDe) : "");
export const mmss = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, "0")}`;

/* Rückmeldung: Vibration, Töne, Coach-Stimme – jeweils abschaltbar */
const pref = (k: string, def: "1" | "0") => { try { return (localStorage.getItem(k) ?? def) !== "0"; } catch { return def === "1"; } };
/** Signaltöne wirklich hörbar? Player-Schalter UND zentrale Klangwelt (Hauptschalter + „Timer-Signale“). */
export const soundOn = () => { if (!pref("movelet:sound", "1")) return false; const p = soundPrefs(); return p.on && p.signals; };
/** Töne im Player an/aus – beim Einschalten werden auch Hauptschalter und Timer-Signale freigegeben, damit „an“ immer hörbar ist. */
export const setSoundOn = (v: boolean) => { setPref("movelet:sound", v); if (v) { const p = soundPrefs(); if (!p.on || !p.signals) setSoundPrefs({ on: true, signals: true }); } };
export const coachOn = () => pref("movelet:gymCoach", "1");
export const setPref = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? "1" : "0"); } catch { /* voll */ } };
export const vibrate = (p: number | number[]) => { if (!pref("movelet:haptics", "1")) return; try { navigator.vibrate?.(p); } catch { /* nicht unterstützt */ } };
export const sound = (f: number, ms: number) => { if (soundOn()) beep(f, ms); };
export const say = (text: string, mode: SpeakMode | SpeakOpts = "interrupt") => { if (coachOn()) speak(text, mode); };
/** Wie viel der Coach spricht: knapp = nur Ansagen, normal = plus Technik und Ausblick, viel = plus Motivation und Wissen. */
export type Talk = "knapp" | "normal" | "viel";
export const TALK_KEY = "kineo:coachTalk";
export const talkLevel = (): Talk => { try { const v = localStorage.getItem(TALK_KEY); return v === "knapp" || v === "viel" ? v : "normal"; } catch { return "normal"; } };
export const setTalkLevel = (v: Talk) => { try { localStorage.setItem(TALK_KEY, v); } catch { /* voll */ } };

export const itemEx = (it: WItem) => (it.kind === "timed" ? (it.exIds[0] ? gById(it.exIds[0]) : undefined) : gById(it.exId));
export function itemLabel(it: WItem) {
  if (it.kind === "sets") return gName(gById(it.exId));
  if (it.kind === "timed") return it.title;
  return `${it.runM} m + ${gName(gById(it.exId))}`;
}
export function itemDetail(it: WItem) {
  if (it.kind === "sets") {
    const w = it.sets.filter((s) => !s.warm).length; const ex = gById(it.exId);
    return ex?.unit === "sek" ? t("{s} × {lo}–{hi} s", { s: w, lo: it.lo, hi: it.hi }) : t("{s} × {lo}–{hi} Wdh. · Pause {p}", { s: w, lo: it.lo, hi: it.hi, p: mmss(it.rest) }) + (it.suggestKg ? ` · ${it.suggestKg} kg` : "");
  }
  if (it.kind === "timed") {
    const n = new Set(it.exIds).size;
    if (n > 1 && it.rounds > 1) { const laps = Math.ceil(it.rounds / Math.max(1, it.exIds.length)); return t("{n} Übungen · {l}× · {w} s / {p} s", { n, l: laps, w: it.workSec, p: it.restSec }); }
    if (n > 1) return t("{n} Übungen · {m}", { n, m: mmss(it.workSec) });
    return it.rounds > 1 ? t("{r} × {w} s / {p} s", { r: it.rounds, w: it.workSec, p: it.restSec }) : mmss(it.workSec);
  }
  return `${it.amount} ${it.unit}${it.load ? ` · ${it.load}` : ""}`;
}
/** Ist ein Abschnitt erledigt? */
export const itemDone = (it: WItem) => (it.kind === "sets" ? it.sets.every((s) => s.done) : it.kind === "station" ? !!it.done : false);
