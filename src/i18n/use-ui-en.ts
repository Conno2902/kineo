// React-Hook: neu rendern, sobald die englische Tabelle nachgeladen ist.
// Die Tabelle kommt per dynamic import; Komponenten, die t() beim Rendern nutzen,
// sollen danach einmal neu zeichnen.
import { useEffect, useState } from "react";
import { onUiEnLoaded, uiEnReady } from "./ui-en-lazy";

export function useUiEnLoaded(): boolean {
  const [ready, setReady] = useState(uiEnReady);
  useEffect(() => {
    if (ready) return;
    let alive = true;
    onUiEnLoaded(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [ready]);
  return ready;
}
