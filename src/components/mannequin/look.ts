// Aussehen der 3D-Figur: Materialien und Lichtstärken für „Premium“ (matte Studiofigur ohne Gesicht) und „Klassisch“.
// Gemeinsam genutzt von der Bewegungsansicht und den vorgerenderten Standbildern – beide sehen dadurch gleich aus.
import * as THREE from "three";
import type { FigLook } from "@/lib/figure";
import type { RigMats } from "./rig";
import { knitNormal, ribNormal, skinNormal } from "./textures";

export const ACCENT_HEX = "#f2a23a";

export interface LookLights {
  key: number;
  /** Gegenlicht in Markenfarbe (hinten links) */
  rim: number;
  /** kühles Gegenlicht (hinten rechts) */
  rim2: number;
  rim2Color: number;
  /** Kantenlicht von oben hinten (nur Premium) */
  top: number;
  /** Höhe der Gegenlichter: flacher = mehr Silhouette, weniger Licht auf dem Boden */
  rimY: number;
  rim2Y: number;
  hemi: number;
  envIntensity: number;
}

export const LOOK_LIGHTS: Record<FigLook, LookLights> = {
  klassisch: { key: 2.3, rim: 2.2, rim2: 0.9, rim2Color: 0x7fb6ff, top: 0, rimY: 2.6, rim2Y: 1.8, hemi: 1, envIntensity: 0.55 },
  premium: { key: 1.5, rim: 4.4, rim2: 3.4, rim2Color: 0x8cc4ff, top: 0.5, rimY: 1.0, rim2Y: 0.85, hemi: 0.95, envIntensity: 0.6 },
};

/** Materialien der Figur. `track` registriert Texturen/Materialien zum späteren Aufräumen. */
export function figureMaterials(look: FigLook, track: <T extends { dispose: () => void }>(x: T) => T): RigMats {
  const accent = new THREE.Color(ACCENT_HEX);
  const knit = track(knitNormal()); knit.repeat.set(10, 18);
  const rib = track(ribNormal()); rib.repeat.set(6, 10);
  const sole = track(new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5, emissive: accent, emissiveIntensity: look === "premium" ? 0.3 : 0.15 }));
  if (look === "premium") {
    // Matter, hellgrauer „Ton“ ohne Poren; Kleidung in Graphit, Stoffglanz (Sheen) fängt das Gegenlicht an den Kanten
    const clay = track(new THREE.MeshPhysicalMaterial({ color: 0xc5c8ce, roughness: 0.6, metalness: 0, sheen: 0.4, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.75 }));
    const shirt = track(new THREE.MeshPhysicalMaterial({ normalMap: knit, normalScale: new THREE.Vector2(0.35, 0.35), color: 0x2b3039, roughness: 0.78, sheen: 1, sheenColor: new THREE.Color(0x9aa6b8), sheenRoughness: 0.5 }));
    const pants = track(new THREE.MeshPhysicalMaterial({ normalMap: rib, normalScale: new THREE.Vector2(0.3, 0.3), color: 0x1c2027, roughness: 0.72, sheen: 1, sheenColor: new THREE.Color(0x7f8ca2), sheenRoughness: 0.45 }));
    const shoe = track(new THREE.MeshPhysicalMaterial({ color: 0x2a2f37, roughness: 0.48, clearcoat: 0.45, clearcoatRoughness: 0.35 }));
    return { skin: clay, shirt, pants, shoe, sole, hair: clay, eye: clay };
  }
  const pores = track(skinNormal()); pores.repeat.set(3, 6);
  const skin = track(new THREE.MeshPhysicalMaterial({ normalMap: pores, normalScale: new THREE.Vector2(0.18, 0.18), color: 0xc89474, roughness: 0.52, metalness: 0, sheen: 0.45, sheenColor: new THREE.Color(0xff9a80), sheenRoughness: 0.5, clearcoat: 0.08, clearcoatRoughness: 0.6 }));
  const shirt = track(new THREE.MeshPhysicalMaterial({ normalMap: knit, normalScale: new THREE.Vector2(0.45, 0.45), color: 0xe6e9ee, roughness: 0.82, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.7 }));
  const pants = track(new THREE.MeshPhysicalMaterial({ normalMap: rib, normalScale: new THREE.Vector2(0.35, 0.35), color: 0x2f3746, roughness: 0.7, sheen: 0.8, sheenColor: new THREE.Color(0x9fb3d1), sheenRoughness: 0.45 }));
  const shoe = track(new THREE.MeshPhysicalMaterial({ color: 0xf4f5f7, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 }));
  const hair = track(new THREE.MeshPhysicalMaterial({ color: 0x2b211b, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(0x8a6a50), sheenRoughness: 0.3 }));
  const eye = track(new THREE.MeshPhysicalMaterial({ color: 0x15171c, roughness: 0.05, clearcoat: 1 }));
  return { skin, shirt, pants, shoe, sole, hair, eye };
}
