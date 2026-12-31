// Englische Texte nur bei Bedarf laden: die Tabelle ist ~300 kB und wurde bisher
// immer geladen – auch von deutschen Nutzern. Sie kommt jetzt per dynamic import,
// sobald die Sprache „en" ist (beim Start oder beim Umschalten).
//
// t() bleibt synchron: solange die Tabelle nicht da ist, liefert sie den deutschen Text.
// Wer auf den englischen Text angewiesen ist (Index, Zeichnen), hängt sich mit
// onUiEnLoaded() ein und wird benachrichtigt, sobald die Tabelle da ist.

let TABLE: Record<string, string> = {};
let loaded = false;
let loading: Promise<void> | null = null;

const subs = new Set<() => void>();

/** Die geladenen englischen Texte (leer, solange nicht geladen). */
export function uiEnTable(): Record<string, string> {
  return TABLE;
}

export function uiEnReady(): boolean {
  return loaded;
}

/** Lädt die Tabelle einmalig. Mehrfachaufrufe teilen sich denselben Vorgang. */
export function loadUiEn(): Promise<void> {
  if (loaded) return Promise.resolve();
  if (!loading) {
    loading = import("./ui-en")
      .then((m) => { TABLE = m.UI_EN; loaded = true; subs.forEach((fn) => { try { fn(); } catch { /* egal */ } }); })
      .catch(() => { /* Tabelle fehlt – deutscher Text bleibt */ })
      .finally(() => { loading = null; });
  }
  return loading;
}

/** Meldet sich an: fn läuft sofort, wenn die Tabelle schon da ist, sonst nach dem Laden. */
export function onUiEnLoaded(fn: () => void): void {
  if (loaded) { fn(); return; }
  subs.add(fn);
}
