// Wissenshappen (Welle 10): Einstellung „In Pausen zeigen“ und ein Hook, der auf neue Entdeckungen hört.
import { useEffect, useState } from "react";
import { seenBites } from "@/data/knowledge";

const OFF_KEY = "kineo:wissen:aus";
/** Wissenshappen in den Übergängen zeigen? (Standard: ja) */
export function bitesOn(): boolean { try { return localStorage.getItem(OFF_KEY) !== "1"; } catch { return true; } }
export function setBitesOn(on: boolean) { try { localStorage.setItem(OFF_KEY, on ? "0" : "1"); } catch { /* ohne Speicher */ } }

/** Entdeckte Happen, aktualisiert sich bei jeder neuen Entdeckung (auch aus einem anderen Tab) */
export function useSeenBites() {
  const [seen, setSeen] = useState<Record<string, string>>(() => seenBites());
  useEffect(() => {
    const f = () => setSeen(seenBites());
    window.addEventListener("kineo:wissen", f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener("kineo:wissen", f); window.removeEventListener("storage", f); };
  }, []);
  return seen;
}
