// Eigener Name ohne Anmeldung: nur für die Begrüßung und Anrede („Frag Kineo“).
// Bleibt auf dem Gerät, wird nie synchronisiert und nie an Server geschickt – im Geräte-Sync
// steht er nicht, weil „movelet:name“ kein geteilter Schlüssel ist.
import { useEffect, useState } from "react";

const KEY = "kineo:name";
const EVT = "kineo:name-changed";

export function localName(): string {
  try { return (localStorage.getItem(KEY) ?? "").trim().slice(0, 40); } catch { return ""; }
}

export function setLocalName(v: string): void {
  const n = v.trim().slice(0, 40);
  try {
    if (n) localStorage.setItem(KEY, n); else localStorage.removeItem(KEY);
    window.dispatchEvent(new CustomEvent(EVT));
  } catch { /* voll oder gesperrt */ }
}

/** Reaktiver Zugriff: folgt Änderungen in anderen Tabs/Fenstern. */
export function useLocalName(): [string, (v: string) => void] {
  const [n, setN] = useState(localName);
  useEffect(() => {
    const h = () => setN(localName());
    window.addEventListener(EVT, h);
    window.addEventListener("storage", h);
    return () => { window.removeEventListener(EVT, h); window.removeEventListener("storage", h); };
  }, []);
  return [n, setLocalName];
}
