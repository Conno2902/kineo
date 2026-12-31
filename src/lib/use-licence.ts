// React-Anbindung des Lizenzmodells: prüft beim Start den gespeicherten Schlüssel gegen den
// öffentlichen Schlüssel aus kineo-web.json. Ist dort keiner eingetragen, bleibt alles frei.
import { useEffect, useSyncExternalStore } from "react";
import { webConfig } from "@/lib/platform";
import { getLicence, licenceEnabled, refreshLicence, subscribeLicence, type LicenceState } from "@/lib/licence";

export interface LicenceApi {
  state: LicenceState;
  /** Ist ein Lizenzmodell eingeschaltet (publicKey in kineo-web.json)? */
  enabled: boolean;
  /** Zusatzfunktionen frei? Ohne Modell immer true. */
  pro: boolean;
}

let publicKey: string | undefined;
let enabledNow = false;

/** Lädt den öffentlichen Schlüssel und prüft den gespeicherten Lizenzschlüssel. */
export async function initLicence(): Promise<void> {
  const c = await webConfig();
  publicKey = c.licence?.publicKey?.trim() || undefined;
  enabledNow = licenceEnabled(publicKey);
  await refreshLicence(publicKey);
}

/** Nach dem Einfügen/Löschen eines Schlüssels neu prüfen. */
export async function recheckLicence(): Promise<void> {
  await refreshLicence(publicKey);
}

export const licencePublicKey = (): string | undefined => publicKey;

export function useLicence(): LicenceApi {
  const state = useSyncExternalStore(subscribeLicence, getLicence, () => getLicence());
  useEffect(() => { if (!publicKey) void initLicence(); }, []);
  // Ohne eingeschaltetes Modell sind alle Funktionen frei.
  return { state, enabled: enabledNow, pro: !enabledNow || state.tier === "pro" };
}
