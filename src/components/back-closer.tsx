// Unsichtbarer Helfer in Fenstern und Blättern: „Zurück“ am Handy löst deren Schließen-Knopf aus
// (wird nur eingehängt, solange das Fenster offen ist).
import { useRef, type RefObject } from "react";
import { useBackClose } from "@/lib/back-close";

export function BackCloser({ target }: { target: RefObject<HTMLButtonElement | null> }) {
  useBackClose(true, () => target.current?.click());
  return null;
}

/** Für Rückfragen: „Zurück“ wirkt wie der sichtbare „Abbrechen“-Knopf (ohne eigenen Knopf – der Fokus bleibt beim Abbrechen). */
export function BackCancel({ container, cancel }: { container: string; cancel: string }) {
  const anchor = useRef<HTMLSpanElement>(null);
  useBackClose(true, () => anchor.current?.closest(container)?.querySelector<HTMLButtonElement>(cancel)?.click());
  return <span ref={anchor} hidden />;
}
