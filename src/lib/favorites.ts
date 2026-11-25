// Welle 14 „Dein Rhythmus“ – Lieblingsübungen (Herz) für Büro (EX-…) und Studio (G-…) in einer Liste (Geräte-Sync wie bisher).
// „Mein Programm“ = die zuletzt gemerkten Lieblingsübungen eines Bereichs, höchstens 8, in der Reihenfolge des Merkens.

/** Ids für „Mein Programm“: nur ein Bereich (Präfix), nur passende Übungen, die neuesten `max` – älteste zuerst. */
export function myProgramIds(favorites: string[], ok: (id: string) => boolean, prefix: "EX-" | "G-", max = 8): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of [...favorites].reverse()) {
    if (!id.startsWith(prefix) || seen.has(id) || !ok(id)) continue;
    seen.add(id); out.push(id);
    if (out.length >= max) break;
  }
  return out.reverse();
}

/** Herz umschalten: entfernt bzw. hängt hinten an (neueste zuletzt). */
export const toggleFavIn = (favorites: string[], id: string): string[] => (favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id]);
