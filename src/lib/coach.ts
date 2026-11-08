import { getLang } from "@/i18n";

// Sprachansagen (Web Speech API) und Signaltöne (Web Audio) für den Player. Alles lokal im Browser.

let ctx: AudioContext | null = null;
/** Signaltöne mischen sich mit laufender Musik (z. B. Spotify), statt sie anzuhalten – wo der Browser das unterstützt (Safari ab iOS 17). */
function mixWithMusic() {
  try { const n = navigator as unknown as { audioSession?: { type: string } }; if (n.audioSession && n.audioSession.type !== "ambient") n.audioSession.type = "ambient"; } catch { /* nicht unterstützt */ }
}
export function beep(freq = 880, ms = 140, vol = 0.08) {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) mixWithMusic();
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
const voices: Record<string, SpeechSynthesisVoice | null> = {};
function voiceFor(lang: "de" | "en") {
  if (voices[lang]) return voices[lang];
  const vs = window.speechSynthesis.getVoices();
  const main = lang === "de" ? "de-DE" : "en-GB";
  voices[lang] = vs.find((v) => v.lang === main && /natural|neural|online/i.test(v.name)) ?? vs.find((v) => v.lang.startsWith(lang) && /natural|neural|online/i.test(v.name)) ?? vs.find((v) => v.lang.startsWith(lang)) ?? null;
  return voices[lang];
}
export function speak(text: string) {
  if (!speechSupported()) return;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const lang = getLang();
  u.lang = lang === "de" ? "de-DE" : "en-GB"; u.rate = 1.02; u.pitch = 1;
  const v = voiceFor(lang); if (v) u.voice = v;
  s.speak(u);
}
export function stopSpeaking() { if (speechSupported()) window.speechSynthesis.cancel(); }
