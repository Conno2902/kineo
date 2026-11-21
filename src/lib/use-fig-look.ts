// Aktuelles Aussehen der 3D-Figur als React-Zustand – aktualisiert sich sofort beim Umschalten (auch aus anderen Tabs).
import { useSyncExternalStore } from "react";
import { figLook, type FigLook } from "@/lib/figure";

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === "kineo:figLook") cb(); };
  window.addEventListener("kineo:figlook", cb);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener("kineo:figlook", cb); window.removeEventListener("storage", onStorage); };
}

export function useFigLook(): FigLook {
  return useSyncExternalStore(subscribe, figLook, () => "premium");
}
