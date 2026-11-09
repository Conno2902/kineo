// Bewegte Ebenen je Motto (Licht, Dunst, Raster). Nur transform/opacity werden animiert, damit es auch am Handy flüssig bleibt.
import type { BMotto, SMotto } from "@/lib/appearance";

const WITH_LAYERS = new Set<string>(["aurora", "graphit", "arena", "outdoor", "lab"]);

export function MottoLayers({ m }: { m: BMotto | SMotto }) {
  if (!WITH_LAYERS.has(m)) return null;
  return (
    <span className={`mv-mo mv-mo-${m}`}>
      <i className="mv-mo-a" /><i className="mv-mo-b" /><i className="mv-mo-c" />
    </span>
  );
}
