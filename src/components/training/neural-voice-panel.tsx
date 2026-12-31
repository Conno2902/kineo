// Stimm-Engine im Gerät: neuronale Stimme (Piper) wählen, einmalig herunterladen, Probe hören.
// Der Download passiert nur auf ausdrücklichen Knopfdruck; ohne Download spricht die Gerätestimme.
import { useCallback, useEffect, useState } from "react";
import { Check, Download, Loader2, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/movelet-ui";
import { useConfirm } from "@/hooks/use-confirm";
import { t } from "@/i18n";
import { speak, stopSpeaking } from "@/lib/coach";
import {
  NEURAL_VOICES, downloadVoice, getEnginePref, getNeuralVoice, neuralSupported,
  notifyNeuralChange, refreshNeuralReady, removeVoice, setEnginePref, setNeuralVoice,
  storageQuotaMb,
} from "@/lib/voice-engine";

const SAMPLE = "Satz zwei. Zweiundsechzig Komma fünf Kilo, acht bis zehn Wiederholungen. Los geht's, du schaffst das!";

export function NeuralVoicePanel() {
  const confirm = useConfirm();
  const [engine, setEngine] = useState(getEnginePref);
  const [voiceId, setVoiceId] = useState(() => getNeuralVoice().id);
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [quota, setQuota] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setChecking(true);
    const ok = await refreshNeuralReady();
    setReady(ok);
    setChecking(false);
    notifyNeuralChange();
  }, []);

  useEffect(() => { void refresh(); void storageQuotaMb().then(setQuota); }, [refresh]);

  if (!neuralSupported()) return null;

  const voice = NEURAL_VOICES.find((v) => v.id === voiceId) ?? NEURAL_VOICES[0];

  const chooseEngine = (v: "neural" | "device") => {
    setEngine(v); setEnginePref(v); stopSpeaking();
    void refresh();
  };

  const chooseVoice = (id: string) => {
    setVoiceId(id); setNeuralVoice(id); setReady(false);
    void refresh().then(() => {
      if (getEnginePref() === "neural") window.setTimeout(() => speak(t(SAMPLE)), 80);
    });
  };

  const load = async () => {
    setError(null); setBusy(voice.id); setProgress(0);
    try {
      await downloadVoice(voice.id, (f) => setProgress(f));
      await refresh();
      setEngine("neural"); setEnginePref("neural");
      window.setTimeout(() => speak(t(SAMPLE)), 80);
    } catch {
      setError(t("Der Download hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal."));
    } finally { setBusy(null); setProgress(0); }
  };

  const remove = async () => {
    const yes = await confirm({
      title: t("Stimme löschen?"),
      description: t("Die {n} MB werden vom Gerät entfernt. Du kannst die Stimme jederzeit wieder laden.", { n: voice.mb }),
      confirmLabel: t("Löschen"), cancelLabel: t("Behalten"),
    });
    if (!yes) return;
    await removeVoice(voice.id);
    await refresh();
  };

  const probe = () => { stopSpeaking(); window.setTimeout(() => speak(t(SAMPLE)), 60); };

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-sunken p-3">
      <div>
        <Label className="text-sm">{t("Stimmqualität")}</Label>
        <p className="mt-0.5 text-xs text-foreground/70">{t("Die neuronale Stimme klingt auf jedem Gerät gleich gut und läuft offline. Sie wird einmalig geladen und bleibt auf dem Gerät.")}</p>
      </div>
      <Segmented label={t("Stimme kommt aus")} hideLabel value={engine} onChange={(v) => chooseEngine(v as "neural" | "device")}
        options={[{ value: "neural", label: t("Im Gerät (natürlich)") }, { value: "device", label: t("Gerätestimme") }]} />

      {engine === "neural" && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="nv-voice" className="text-sm">{t("Stimme")}</Label>
            <div className="grid gap-1.5">
              {NEURAL_VOICES.map((v) => (
                <button key={v.id} type="button" aria-pressed={v.id === voiceId} onClick={() => chooseVoice(v.id)}
                  className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring ${v.id === voiceId ? "border-primary bg-glass" : "border-line hover:bg-glass"}`}>
                  <span className="mt-0.5 shrink-0 text-primary" aria-hidden="true">{v.id === voiceId ? <Check className="size-4" /> : <span className="block size-4" />}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{v.name} <span className="text-xs font-normal text-foreground/60">· {v.mb} MB · {v.licence}</span></span>
                    <span className="block text-xs text-foreground/70">{t(v.desc)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-danger-fg" role="alert">{error}</p>}

          {busy ? (
            <div className="space-y-1.5" role="status" aria-live="polite">
              <p className="flex items-center gap-2 text-xs text-foreground/80"><Loader2 className="size-3.5 animate-spin" aria-hidden="true" />{t("Stimme wird geladen … {p} %", { p: Math.round(progress * 100) })}</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-track"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            </div>
          ) : ready ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs text-foreground/80"><Check className="size-3.5 text-primary" aria-hidden="true" />{t("Auf diesem Gerät gespeichert.")}</span>
              <Button variant="outline" className="h-11" onClick={probe}><Play aria-hidden="true" />{t("Probe")}</Button>
              <Button variant="ghost" className="h-11 text-foreground/75" onClick={() => void remove()}><Trash2 aria-hidden="true" />{t("Löschen")}</Button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Button className="h-11" disabled={checking} onClick={() => void load()}><Download aria-hidden="true" />{t("Stimme laden ({n} MB)", { n: voice.mb })}</Button>
              <p className="text-xs text-foreground/70">{t("Einmalig, danach funktioniert sie ohne Netz. {q}", { q: quota ? t("Speicher frei: etwa {n} GB", { n: Math.round(quota / 1024) }) : "" })}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
