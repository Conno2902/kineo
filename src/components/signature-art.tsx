// Bewegungs-Signatur (Welle 6): Bild der Einheit – baut sich beim Abschluss in ~1,7 s auf, als kleines Vorschaubild im Verlauf,
// als PNG (1080 × 1080) zum Teilen oder Sichern. Bei „Bewegung reduzieren“ sofort fertig gezeichnet.
import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildSignature, drawSignature, type SigInput, type SigModel } from "@/lib/signature";
import { prefersReduced } from "@/lib/motion";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";

const keyOf = (i: SigInput) => `${i.seed}|${i.world}|${i.minutes}|${i.intensity.toFixed(2)}|${i.hour}|${i.parts.map((p) => `${p.key}:${p.weight.toFixed(1)}`).join(",")}`;

export function SignatureArt({ input, size = 200, animate = true, className, label }: { input: SigInput; size?: number; animate?: boolean; className?: string; label?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  /* Modell nur neu bauen, wenn sich die Einheit ändert (Eingabe-Objekte sind oft bei jedem Rendern neu) */
  const k = keyOf(input);
  const cache = useRef<{ k: string; m: SigModel } | null>(null);
  if (!cache.current || cache.current.k !== k) cache.current = { k, m: buildSignature(input) };
  const model = cache.current.m;
  useEffect(() => {
    /* reine Anzeige-Fläche (als „non-drawing“ markiert) – hier wird nur das Bild der Einheit gemalt */
    const all = document.querySelectorAll<HTMLCanvasElement>('canvas[data-aether-canvas-purpose="non-drawing"]');
    let at = -1; all.forEach((c, k) => { if (box.current?.contains(c)) at = k; });
    const cv = all.item(at); if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(size * dpr), H = W;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    if (!animate || prefersReduced()) { drawSignature(ctx, W, H, model, 1); return; }
    let raf = 0; const t0 = performance.now(); const dur = 1700;
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / dur); const e = 1 - (1 - p) ** 3;
      drawSignature(ctx, W, H, model, e);
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [model, size, animate]);
  return (
    <span ref={box} className={cn("block shrink-0", className)} style={{ width: size, height: size }}>
      <canvas data-aether-canvas-purpose="non-drawing" role="img" aria-label={label ?? t("Bewegungs-Signatur")} style={{ width: size, height: size }} className="block size-full rounded-[inherit]" />
    </span>
  );
}

/** PNG der Signatur mit Unterzeile (1080 × 1080). */
async function signaturePng(box: HTMLElement, input: SigInput, caption: string): Promise<Blob> {
  /* versteckte Export-Fläche der Karte (als „non-drawing“ markiert) */
  const all = document.querySelectorAll<HTMLCanvasElement>('canvas[data-aether-canvas-purpose="non-drawing"]');
  let at = -1; all.forEach((c, k) => { if (box.contains(c) && c.hidden) at = k; });
  const cv = all.item(at); if (!cv) throw new Error("Export canvas missing");
  const S = 1080; cv.width = S; cv.height = S;
  const ctx = cv.getContext("2d"); if (!ctx) throw new Error("Canvas 2D unavailable");
  drawSignature(ctx, S, S, buildSignature(input), 1);
  ctx.save();
  const g = ctx.createLinearGradient(0, S * 0.78, 0, S); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.65)");
  ctx.fillStyle = g; ctx.fillRect(0, S * 0.78, S, S * 0.22);
  ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.font = "600 40px 'Geist Variable', system-ui, sans-serif"; ctx.textBaseline = "alphabetic";
  ctx.fillText("KINEO", 64, S - 108);
  ctx.fillStyle = "rgba(255,255,255,.78)"; ctx.font = "400 32px 'Geist Variable', system-ui, sans-serif";
  ctx.fillText(caption, 64, S - 60, S - 128);
  ctx.restore();
  const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
  cv.width = 1; cv.height = 1;
  if (!blob) throw new Error("PNG export failed");
  return blob;
}

export function SignatureCard({ input, legend, caption, className }: {
  input: SigInput; legend: { label: string; hue: number }[]; caption: string; className?: string;
}) {
  const card = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const date = new Date(input.seed);
  const file = `kineo-signatur-${Number.isNaN(date.getTime()) ? "heute" : date.toISOString().slice(0, 10)}.png`;
  const save = async () => {
    const box = card.current; if (!box) return;
    setBusy(true); setMsg("");
    try {
      const blob = await signaturePng(box, input, caption);
      const f = new File([blob], file, { type: "image/png" });
      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [f] })) {
        try { await navigator.share({ files: [f], title: t("Meine Bewegungs-Signatur") }); setMsg(t("Geteilt.")); return; }
        catch (e) { if (e instanceof DOMException && e.name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setMsg(t("Bild gespeichert."));
    } catch { setMsg(t("Das Bild konnte nicht erstellt werden.")); }
    finally { setBusy(false); }
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  return (
    <section ref={card} className={cn("mv-sig flex items-center gap-4 rounded-2xl border border-line bg-sunken p-3 text-left", className)} aria-label={t("Bewegungs-Signatur")}>
      <SignatureArt input={input} size={112} label={t("Bewegungs-Signatur dieser Einheit: {list}", { list: legend.map((l) => l.label).join(", ") })} />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground/70">{t("Deine Bewegungs-Signatur")}</p>
        <p className="mt-0.5 text-xs leading-snug text-foreground/75">{t("Jede Einheit malt ihr eigenes Bild – Farben sind deine Körperbereiche.")}</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1" aria-label={t("Legende")}>
          {legend.slice(0, 4).map((l) => (
            <li key={l.label} className="flex items-center gap-1 text-xs font-medium"><span className="size-2.5 rounded-full" style={{ background: `hsl(${l.hue} 85% 60%)` }} aria-hidden="true" />{l.label}</li>
          ))}
        </ul>
        <Button variant="outline" size="sm" className="mt-2 h-10 rounded-xl" onClick={() => void save()} disabled={busy}>
          {canShare ? <Share2 aria-hidden="true" /> : <Download aria-hidden="true" />}{canShare ? t("Teilen") : t("Als Bild sichern")}
        </Button>
        {msg && <p className="mt-1 text-[11px] text-foreground/70" role="status">{msg}</p>}
      </div>
      <canvas data-aether-canvas-purpose="non-drawing" width={1} height={1} hidden aria-hidden="true" />
    </section>
  );
}
