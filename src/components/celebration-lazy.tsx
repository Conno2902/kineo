// Abschluss-Feier erst bei Bedarf laden: Die 3D-Bibliothek gehört nicht ins Startpaket.
// Vorladen beim Start eines Players: preloadCelebration() aus "@/lib/celebration-preload".
import { lazy, Suspense } from "react";
import type { Celebration3DProps } from "@/components/celebration-3d";

const Impl = lazy(() => import("@/components/celebration-3d").then((m) => ({ default: m.Celebration3D })));

export function Celebration3D(props: Celebration3DProps) {
  if (!props.open) return null;
  return <Suspense fallback={null}><Impl {...props} /></Suspense>;
}
