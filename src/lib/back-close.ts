// Zurück-Taste am Handy (Android, auch als installierte Web-App): schließt das oberste Fenster, Blatt oder den Player,
// statt die App zu verlassen. Technik: CloseWatcher des Browsers („Schließen-Anfrage“) – ohne Einträge im Browser-Verlauf,
// daher ohne Nebenwirkungen im Firmen-Player oder in anderen Rahmen. Wo der Browser das nicht kennt (iPhone, ältere Browser),
// bleibt alles wie bisher. Nur auf Touch-Geräten aktiv: Am Rechner schließt Esc wie gewohnt – ohne doppelte Auslösung.
//
// Prinzip: Alle offenen Ebenen bilden einen Stapel. Nur die oberste Ebene lauscht auf „Zurück“ – so schließt jeder
// Tipper genau eine Ebene, auch wenn eine Ebene beim Schließen erst eine Rückfrage öffnet. Die Reiter-Ebene
// („zurück zum Start“) liegt immer ganz unten.
import { useEffect, useRef } from "react";

interface CloseWatcherLike { onclose: ((e: Event) => void) | null; destroy(): void }
type CloseWatcherCtor = new () => CloseWatcherLike;

const ctor = (): CloseWatcherCtor | undefined => {
  if (typeof window === "undefined") return undefined;
  const c = (window as unknown as { CloseWatcher?: CloseWatcherCtor }).CloseWatcher;
  return typeof c === "function" ? c : undefined;
};

/** Gerät mit Touch als Hauptbedienung und Browser mit Schließen-Anfragen (Android-Zurück, Wischgeste)? */
export function backCloseSupported(): boolean {
  try { return !!ctor() && window.matchMedia("(pointer: coarse)").matches; } catch { return false; }
}

interface Layer { fire: () => void; w: CloseWatcherLike | null }
const stack: Layer[] = [];
let timer = 0;

const disarm = (l: Layer) => { const w = l.w; l.w = null; try { w?.destroy(); } catch { /* bereits beendet */ } };
const arm = (l: Layer) => {
  if (l.w) return;
  const C = ctor(); if (!C) return;
  try {
    const w = new C();
    l.w = w;
    w.onclose = () => {
      if (l.w === w) l.w = null;
      try { l.fire(); } catch { /* Schließen darf die App nie anhalten */ }
      /* Bleibt die Ebene offen (z. B. Player zeigt die Rückfrage), lauscht sie nach dem nächsten Zeichnen wieder */
      window.clearTimeout(timer); timer = window.setTimeout(sync, 90);
    };
  } catch { l.w = null; }
};
/** Genau eine Ebene lauscht: die oberste. */
function sync() {
  const top = stack[stack.length - 1];
  for (const l of stack) if (l !== top) disarm(l);
  if (top) arm(top);
}

/**
 * Solange `active` gilt, schließt „Zurück“ diese Ebene über `onBack` (zuletzt geöffnete Ebene zuerst).
 * `base: true` für die unterste Ebene (Reiter) – sie liegt immer unter allen Fenstern.
 */
export function useBackClose(active: boolean, onBack: () => void, opts: { base?: boolean } = {}): void {
  const cb = useRef(onBack);
  useEffect(() => { cb.current = onBack; });
  const base = !!opts.base;
  useEffect(() => {
    if (!active || !backCloseSupported()) return;
    const l: Layer = { fire: () => cb.current(), w: null };
    if (base) stack.unshift(l); else stack.push(l);
    sync();
    return () => {
      disarm(l);
      const k = stack.indexOf(l); if (k >= 0) stack.splice(k, 1);
      sync();
    };
  }, [active, base]);
}

/** Unterste Ebene: „Zurück“ auf einem anderen Reiter führt zum Start des Bereichs – erst dort verlässt „Zurück“ die App. */
export function useBackToStart(enabled: boolean, onHome: () => void): void {
  useBackClose(enabled, onHome, { base: true });
}
