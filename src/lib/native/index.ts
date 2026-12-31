// Fassade der nativen Hülle (Capacitor). Einzige Stelle, an der Plugins angefasst werden.
//
// Regeln (qa/native-bridge-check.ts):
//   • Plugins nur per dynamic import – der Browser-Build bleibt schlank.
//   • Jede Funktion ist im Browser ein stiller No-op oder nutzt die Browser-API.
//   • Ob die Hülle läuft, entscheidet IS_NATIVE aus platform.ts – sonst niemand.
export { IS_NATIVE, NATIVE_OS } from "@/lib/platform";
export { scheduleExact, cancelScheduled, notifyNow, numId } from "./notifications";
export type { ScheduleOutcome } from "./notifications";
export { keepAwake } from "./keep-awake";
export { impact, vibratePattern, hapticsAvailable } from "./haptics";
export type { ImpactStyle } from "./haptics";
export { setBadge } from "./badge";
export { ensureAudioSession, releaseAudioSession } from "./audio-session";
