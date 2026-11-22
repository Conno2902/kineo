// Gewähltes Kapitel einer langen Seite (für die Sitzung gemerkt). Touren und Verknüpfungen öffnen ein Kapitel per Ereignis.
import { useCallback, useEffect, useState } from "react";

export const CHAPTER_EVENT = "kineo:chapter";
/** Öffnet z. B. openChapter("fs", "jahr") – das Kapitel „Jahr“ im Fortschritt. */
export function openChapter(name: string, id: string): void {
  /* Auch merken – ist der Bereich noch nicht aufgebaut, öffnet er beim ersten Anzeigen gleich das richtige Kapitel */
  try { sessionStorage.setItem(`kineo:chapter:${name}`, id); } catch { /* egal */ }
  window.dispatchEvent(new CustomEvent(CHAPTER_EVENT, { detail: `${name}:${id}` }));
}

export function useChapter<T extends string>(name: string, ids: readonly T[], fallback: T): [T, (v: T) => void] {
  const key = `kineo:chapter:${name}`;
  const [v, setV] = useState<T>(() => {
    try { const s = sessionStorage.getItem(key) as T | null; return s && ids.includes(s) ? s : fallback; } catch { return fallback; }
  });
  const set = useCallback((x: T) => { setV(x); try { sessionStorage.setItem(key, x); } catch { /* egal */ } }, [key]);
  useEffect(() => {
    const h = (e: Event) => {
      const [n, id] = String((e as CustomEvent<string>).detail ?? "").split(":");
      if (n === name && ids.includes(id as T)) set(id as T);
    };
    window.addEventListener(CHAPTER_EVENT, h);
    return () => window.removeEventListener(CHAPTER_EVENT, h);
  }, [name, ids, set]);
  return [v, set];
}
