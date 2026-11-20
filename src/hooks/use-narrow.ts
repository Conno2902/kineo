import { useEffect, useState } from "react";

/** true, solange das Fenster schmaler als `px` ist (Standard 640 = Handy hochkant). */
export function useNarrow(px = 640): boolean {
  const q = `(max-width: ${px - 1}px)`;
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mql = window.matchMedia(q);
    const on = () => setNarrow(mql.matches);
    on();
    mql.addEventListener("change", on);
    return () => mql.removeEventListener("change", on);
  }, [q]);
  return narrow;
}
