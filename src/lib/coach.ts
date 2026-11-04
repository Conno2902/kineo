// Sprachansagen (Web Speech API) und Signaltöne (Web Audio) für den Player. Alles lokal im Browser.

let ctx: AudioContext | null = null;
export function beep(freq = 880, ms = 140, vol = 0.08) {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch { /* Audio nicht verfügbar */ }
}

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
let voice: SpeechSynthesisVoice | null | undefined;
function germanVoice() {
  if (voice !== undefined && voice !== null) return voice;
  const vs = window.speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === "de-DE" && /natural|neural|online/i.test(v.name)) ?? vs.find((v) => v.lang.startsWith("de")) ?? null;
  return voice;
}
export function speak(text: string) {
  if (!speechSupported()) return;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE"; u.rate = 1.02; u.pitch = 1;
  const v = germanVoice(); if (v) u.voice = v;
  s.speak(u);
}
export function stopSpeaking() { if (speechSupported()) window.speechSynthesis.cancel(); }
