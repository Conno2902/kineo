import { useEffect, useState } from "react";
import { spotifyConnected } from "@/lib/spotify";

/** Ist Spotify auf diesem Gerät verbunden? Aktualisiert sich bei An-/Abmeldung (auch aus anderem Fenster). */
export function useSpotifyState() {
  const [connected, setConnected] = useState(spotifyConnected);
  useEffect(() => { const f = () => setConnected(spotifyConnected()); window.addEventListener("kineo-spotify", f); window.addEventListener("storage", f); return () => { window.removeEventListener("kineo-spotify", f); window.removeEventListener("storage", f); }; }, []);
  return connected;
}
