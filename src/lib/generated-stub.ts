// Ersatz für `generated/` in der Web-Ausgabe (siehe vite.config.ts).
//
// Warum: `generated/` ist der typisierte Microsoft-Connector-Client. In der
// Web-Ausgabe gibt es keinen Host, der ihn bedient. Er wird zwar nur per
// dynamic import hinter IS_FIRMA geladen und nie ausgeführt – aber Vite legt
// dafür trotzdem eigene Chunks (rund 190 kB plus 80 kB SDK) ins Web-Paket.
// Die gehören nicht in eine öffentlich ausgelieferte Web-Ausgabe: sie sind
// toter Ballast und Microsoft-Code, den niemand dort braucht.
//
// Diese Datei antwortet auf jeden Zugriff mit einem klaren Fehler, damit ein
// versehentlicher Aufruf im Web-Build sofort auffällt statt still zu scheitern.
const message =
  "M365-Verbindungen (generated/) sind nur in der Firmen-Ausgabe verfügbar. " +
  "In der Web-Ausgabe läuft Kineo ohne Microsoft-365-Anbindung.";

function unavailable(): never {
  throw new Error(message);
}

/** Jeder Service-Zugriff endet hier. */
function serviceStub(): Record<string, unknown> {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "then") return undefined; // kein Promise-Verhalten vortäuschen
        if (prop === "__esModule") return true;
        // Jede Methode (z. B. MyProfile_V2, GetFileContent) wirft beim Aufruf.
        return () => unavailable();
      },
    },
  );
}

export const OneDriveforBusinessService = serviceStub();
export const Office365OutlookService = serviceStub();
export const Office365UsersService = serviceStub();
export const MicrosoftTeamsService = serviceStub();

export default { __kineoStub: true, reason: message };
