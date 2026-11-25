// Welle 13 – Satz-Takt im Studio: zählt Wiederholungen im Tempo der Übung (z. B. 2 s runter · 1 s halten · 1,5 s hoch).
// Startet mit „Los“ nach der Satzpause oder per Tipp. Ab dem ersten Antippen zählst du selbst (jeder Tipp = eine Wiederholung);
// der Takt läuft als Hilfe weiter. Nur selbst gezählte Wiederholungen werden in den Satz übernommen.
import { useCallback, useEffect, useRef, useState } from "react";
import { gymRepSecs, pacerState, type GymTempo } from "@/data/gym-flow";

export interface Pacer {
  on: boolean; running: boolean; rep: number; done: number; word: string; wordEn: string; seg: number; segs: number; frac: number;
  repSecs: number; tapped: boolean; start: () => void; stop: () => void; tap: () => void;
}

/** `tempo` = null → kein Takt (Halten, eigenes Tempo, Aufwärmsatz). `autoAt` = Startzeitpunkt (ms) aus der Satz-Uhr. */
export function useSetPacer(tempo: GymTempo | null, resetKey: string, autoAt: number | null, onBeat?: (e: { kind: "seg" | "rep"; rep: number; word: string }) => void): Pacer {
  const [startAt, setStartAt] = useState<number | null>(null);
  const [taps, setTaps] = useState(0);
  const [tapped, setTapped] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const beatRef = useRef(onBeat);
  useEffect(() => { beatRef.current = onBeat; });
  /* Neuer Satz bzw. Seite: zurücksetzen; „Los“ aus der Satzpause startet automatisch */
  useEffect(() => { setStartAt(null); setTaps(0); setTapped(false); }, [resetKey]);
  useEffect(() => { if (tempo && autoAt != null) setStartAt(autoAt); }, [autoAt, tempo]);
  const running = !!tempo && startAt != null;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [running]);
  const secs = running ? Math.max(0, (now - (startAt ?? now)) / 1000) : 0;
  const st = tempo ? pacerState(tempo, secs) : { rep: 1, seg: 0, frac: 0, word: "", wordEn: "" };
  const last = useRef({ rep: 0, seg: -1 });
  useEffect(() => {
    if (!running) { last.current = { rep: 0, seg: -1 }; return; }
    if (st.rep !== last.current.rep) { if (last.current.rep > 0 && !tapped) beatRef.current?.({ kind: "rep", rep: st.rep - 1, word: st.word }); last.current = { rep: st.rep, seg: st.seg }; return; }
    if (st.seg !== last.current.seg) { last.current = { rep: st.rep, seg: st.seg }; beatRef.current?.({ kind: "seg", rep: st.rep, word: st.word }); }
  }, [running, st.rep, st.seg, st.word, tapped]);
  const start = useCallback(() => { setStartAt(Date.now()); setTaps(0); setTapped(false); }, []);
  const stop = useCallback(() => setStartAt(null), []);
  const tap = useCallback(() => {
    setTapped(true); setTaps((n) => n + 1);
    if (startAt == null) setStartAt(Date.now());
  }, [startAt]);
  return {
    on: !!tempo, running, rep: tapped ? taps : st.rep, done: tapped ? taps : running ? st.rep - 1 : 0, word: st.word, wordEn: st.wordEn, seg: st.seg, segs: tempo?.segs.length ?? 0, frac: st.frac,
    repSecs: tempo ? gymRepSecs(tempo) : 0, tapped, start, stop, tap,
  };
}
