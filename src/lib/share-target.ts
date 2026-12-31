// Geteilter Inhalt (Web Share Target): Android/Chrome schickt beim Teilen
// ?shareTitle=…&shareText=…&shareUrl=… an die App (siehe manifest.webmanifest › share_target).
//
// Der Inhalt wird NICHT gespeichert und nicht protokolliert – er wird genau einmal gelesen,
// aus der Adresse entfernt und als Frage an „Frag Kineo“ gegeben.
export interface SharedContent {
  title: string;
  text: string;
  url: string;
}

/** Liest geteilten Inhalt aus der Adresse. `null`, wenn nichts (Brauchbares) geteilt wurde. */
export function readShared(): SharedContent | null {
  try {
    const p = new URLSearchParams(window.location.search);
    const title = (p.get("shareTitle") ?? "").trim().slice(0, 200);
    const text = (p.get("shareText") ?? "").trim().slice(0, 2000);
    const url = (p.get("shareUrl") ?? "").trim().slice(0, 2000);
    if (!title && !text && !url) return null;
    return { title, text, url };
  } catch {
    return null;
  }
}

/** Entfernt die Teilen-Parameter aus der Adresse, damit ein Neuladen sie nicht erneut auslöst. */
export function clearShared(): void {
  try {
    const u = new URL(window.location.href);
    u.searchParams.delete("shareTitle");
    u.searchParams.delete("shareText");
    u.searchParams.delete("shareUrl");
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch { /* nicht änderbar */ }
}

/** Macht aus dem geteilten Inhalt eine Frage an „Frag Kineo“ (rein, prüfbar). */
export function sharedQuestion(s: SharedContent): string {
  const body = [s.text, s.title].filter(Boolean).join(" – ").trim();
  const onlyUrl = !body && s.url;
  if (onlyUrl) return s.url;
  return body.slice(0, 300);
}
