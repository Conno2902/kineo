// Bewegte Hintergrund-Ebenen je Motto. Nur transform/opacity werden animiert, damit es auch am Handy flüssig bleibt.
import type { BMotto, SMotto } from "@/lib/appearance";

const ECG = "M0 100 H260 l20 -10 l20 10 H360 l14 30 l22 -110 l24 150 l18 -70 H520 l26 -18 l26 18 H860 l20 -10 l20 10 H960 l14 30 l22 -110 l24 150 l18 -70 H1120 l26 -18 l26 18 H1200";

export function MottoLayers({ m }: { m: BMotto | SMotto }) {
  if (m === "tageslicht" || m === "nachtgym") return null;
  return (
    <span className={`mv-mo mv-mo-${m}`}>
      <i className="mv-mo-a" /><i className="mv-mo-b" /><i className="mv-mo-c" />
      {m === "zen" && (
        <svg className="mv-mo-enso" viewBox="0 0 200 200">
          <path d="M100 18c45 0 82 37 82 82s-37 82-82 82-82-37-82-82c0-30 16-56 40-70" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
        </svg>
      )}
      {m === "puls" && (
        <svg className="mv-mo-ecg" viewBox="0 0 1200 200" preserveAspectRatio="none">
          <path className="base" d={ECG} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d={ECG} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" pathLength="1000" />
        </svg>
      )}
    </span>
  );
}
